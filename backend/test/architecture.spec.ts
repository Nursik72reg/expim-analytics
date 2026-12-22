import * as fs from 'fs';
import * as path from 'path';

/**
 * Правила архитектуры, проверяемые автоматически. Если тест упал — нарушена
 * граница модуля; чинить нужно код, а не тест.
 */
const SRC = path.resolve(__dirname, '..', 'src');
const MODULES = path.join(SRC, 'modules');

/** Кто от кого может зависеть. Циклов нет; sales не знает про inventory — только событие. */
const ALLOWED_DEPENDENCIES: Record<string, string[]> = {
  catalog: [],
  sales: ['catalog'],
  inventory: ['catalog', 'sales'],
  integrations: ['catalog', 'sales'],
  reporting: ['inventory'],
};

/** Каждая таблица принадлежит одному модулю: писать в неё может только он. */
const OWNED_TABLES: Record<string, string[]> = {
  catalog: ['products', 'marketplace_skus'],
  sales: ['sales', 'sale_expenses', 'returns'],
  inventory: ['purchases', 'cogs_allocations'],
  integrations: ['import_runs', 'raw_events'],
  reporting: [],
};
const ALL_TABLES = Object.values(OWNED_TABLES).flat();
/** Общий справочник: читать и присоединять products может любой модуль. */
const SHARED_READ_TABLES = ['products'];
/** Модель чтения: единственный модуль, которому можно соединять чужие таблицы. */
const READ_MODEL = 'reporting';

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full) : full.endsWith('.ts') ? [full] : [];
  });
}

function imports(file: string): string[] {
  const source = fs.readFileSync(file, 'utf8');
  return [...source.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
}

const rel = (file: string) => path.relative(SRC, file);
const moduleOf = (file: string) => {
  const parts = path.relative(MODULES, file).split(path.sep);
  return parts[0].startsWith('..') ? null : parts[0];
};

const moduleNames = fs.readdirSync(MODULES);
const moduleFiles = walk(MODULES);

describe('Архитектура: границы модулей', () => {
  it('все модули описаны в правилах', () => {
    expect(moduleNames.sort()).toEqual(Object.keys(ALLOWED_DEPENDENCIES).sort());
    expect(moduleNames.sort()).toEqual(Object.keys(OWNED_TABLES).sort());
  });

  it('у каждого модуля есть публичный интерфейс index.ts', () => {
    for (const name of moduleNames) {
      expect(fs.existsSync(path.join(MODULES, name, 'index.ts'))).toBe(true);
    }
  });

  it('модуль импортирует другой модуль только через его index.ts и только разрешённый', () => {
    const violations: string[] = [];
    for (const file of moduleFiles) {
      const from = moduleOf(file)!;
      for (const spec of imports(file).filter((s) => s.startsWith('.'))) {
        const target = path.resolve(path.dirname(file), spec);
        const to = moduleOf(target);
        if (!to || to === from) continue;
        if (target !== path.join(MODULES, to)) {
          violations.push(`${rel(file)}: импорт внутренностей модуля ${to} (${spec})`);
        } else if (!ALLOWED_DEPENDENCIES[from].includes(to)) {
          violations.push(`${rel(file)}: модулю ${from} нельзя зависеть от ${to}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('shared не зависит от модулей', () => {
    const violations = walk(path.join(SRC, 'shared')).filter((file) =>
      imports(file).some((s) => s.startsWith('.') && moduleOf(path.resolve(path.dirname(file), s))),
    );
    expect(violations.map(rel)).toEqual([]);
  });
});

describe('Архитектура: чистота domain', () => {
  const domainFiles = moduleFiles.filter((f) => f.includes(`${path.sep}domain${path.sep}`));
  const allowedShared = ['types', 'money'].map((n) => path.join(SRC, 'shared', n));

  it('domain есть там, где есть расчёты', () => {
    for (const name of ['inventory', 'sales', 'reporting']) {
      expect(domainFiles.some((f) => moduleOf(f) === name)).toBe(true);
    }
  });

  it('domain не импортирует NestJS, базу и другие слои', () => {
    const violations: string[] = [];
    for (const file of domainFiles) {
      const domainDir = path.join(MODULES, moduleOf(file)!, 'domain');
      for (const spec of imports(file)) {
        if (!spec.startsWith('.')) {
          violations.push(`${rel(file)}: внешний пакет ${spec}`);
          continue;
        }
        const target = path.resolve(path.dirname(file), spec);
        if (!target.startsWith(domainDir + path.sep) && !allowedShared.includes(target)) {
          violations.push(`${rel(file)}: выход за пределы domain (${spec})`);
        }
      }
    }
    expect(violations).toEqual([]);
  });
});

describe('Архитектура: владение таблицами', () => {
  /** SQL модуля: его *.ts и файлы backend/sql, которые он читает через readSql(). */
  function sqlOf(name: string): string {
    const sources = moduleFiles.filter((f) => moduleOf(f) === name).map((f) => fs.readFileSync(f, 'utf8'));
    const sqlFiles = sources.flatMap((s) => [...s.matchAll(/readSql\('([^']+)'\)/g)].map((m) => m[1]));
    const sqlDir = path.resolve(SRC, '..', 'sql');
    return [...sources, ...sqlFiles.map((f) => fs.readFileSync(path.join(sqlDir, f), 'utf8'))].join('\n');
  }

  it('модуль пишет только в свои таблицы', () => {
    const violations: string[] = [];
    for (const name of moduleNames) {
      const writes = sqlOf(name).matchAll(
        /\b(?:INSERT(?:\s+OR\s+\w+)?\s+INTO|UPDATE|DELETE\s+FROM)\s+(\w+)/gi,
      );
      for (const [, table] of writes) {
        if (ALL_TABLES.includes(table) && !OWNED_TABLES[name].includes(table)) {
          violations.push(`${name} пишет в ${table}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('чужие таблицы читает только модель чтения (reporting); справочник товаров — общий', () => {
    const violations: string[] = [];
    for (const name of moduleNames.filter((n) => n !== READ_MODEL)) {
      const allowed = [...OWNED_TABLES[name], ...SHARED_READ_TABLES];
      for (const [, table] of sqlOf(name).matchAll(/\b(?:FROM|JOIN)\s+(\w+)/gi)) {
        if (ALL_TABLES.includes(table) && !allowed.includes(table)) {
          violations.push(`${name} читает ${table}`);
        }
      }
    }
    expect([...new Set(violations)]).toEqual([]);
  });

  it('каждая таблица из миграций закреплена за модулем', () => {
    const migrations = fs
      .readdirSync(path.resolve(SRC, '..', 'migrations'))
      .map((f) => fs.readFileSync(path.resolve(SRC, '..', 'migrations', f), 'utf8'))
      .join('\n');
    const tables = [...migrations.matchAll(/CREATE TABLE (\w+)/g)].map((m) => m[1]);
    expect(tables.sort()).toEqual([...ALL_TABLES].sort());
  });
});
