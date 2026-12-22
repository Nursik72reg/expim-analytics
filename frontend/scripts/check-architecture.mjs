// Проверка зависимостей между слоями фронтенда (см. README.md). Запуск: npm run lint:arch
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
/** Слой может импортировать только те, что правее. */
const LAYERS = ['app', 'pages', 'api', 'shared'];

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return walk(full);
    return /\.(ts|tsx)$/.test(e.name) && !e.name.endsWith('.d.ts') ? [full] : [];
  });
}

const errors = [];
const files = walk(SRC);

for (const file of files) {
  const rel = path.relative(SRC, file);
  const from = rel.split(path.sep);
  if (!LAYERS.includes(from[0])) continue;
  const source = fs.readFileSync(file, 'utf8');

  for (const m of source.matchAll(/import\s+(type\s+)?[^'"]*?['"]([^'"]+)['"]/g)) {
    const [, typeOnly, spec] = m;
    const target = spec.startsWith('@/')
      ? path.join(SRC, spec.slice(2))
      : spec.startsWith('.')
        ? path.resolve(path.dirname(file), spec)
        : null;
    if (!target || !target.startsWith(SRC + path.sep)) continue;
    const to = path.relative(SRC, target).split(path.sep);

    if (from[0] === to[0]) {
      if (from[0] === 'pages' && from[1] !== to[1])
        errors.push(`${rel}: страницы не импортируют друг друга (${spec})`);
      else if (spec.startsWith('@/') && (from[0] !== 'pages' || from[1] === to[1])) {
        errors.push(`${rel}: внутри слоя используйте относительный путь (${spec})`);
      }
      continue;
    }
    if (spec.startsWith('.')) errors.push(`${rel}: между слоями импорт через @/ (${spec})`);
    // shared может знать типы данных API, но не вызывать его
    if (from[0] === 'shared' && to[0] === 'api' && typeOnly) continue;
    if (LAYERS.indexOf(to[0]) < LAYERS.indexOf(from[0])) {
      errors.push(`${rel}: слой ${from[0]} не может импортировать ${to[0]} (${spec})`);
    }
  }
}

if (errors.length) {
  console.error(`Нарушения архитектуры (${errors.length}):\n` + errors.map((e) => `  ${e}`).join('\n'));
  process.exit(1);
}
console.log(`Архитектура в порядке: проверено файлов — ${files.length}`);
