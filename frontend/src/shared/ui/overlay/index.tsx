import { useEffect } from 'react';
import styles from './styles.module.css';

type TProps = {
  kind: 'drawer' | 'modal';
  title: string;
  subtitle?: string;
  marker: string;
  onClose: () => void;
  children: React.ReactNode;
};

/** Боковая панель или модальное окно. Закрывается по Esc, крестику и клику по фону. */
export function Overlay({ kind, title, subtitle, marker, onClose, children }: TProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className={styles.overlay} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles[kind]} role="dialog" aria-modal="true" aria-label={title} data-marker={marker}>
        <div className={styles.head}>
          <div>
            <h2 className={styles.title}>{title}</h2>
            {subtitle && <div className={styles.subtitle}>{subtitle}</div>}
          </div>
          <button
            className="btn small"
            onClick={onClose}
            aria-label="Закрыть"
            data-marker={`${marker}/close`}
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
