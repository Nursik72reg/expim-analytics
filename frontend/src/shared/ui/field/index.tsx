import styles from './styles.module.css';

type TProps = {
  label: string;
  error?: string;
  marker?: string;
  children: React.ReactNode;
};

/** Подпись поля формы и сообщение об ошибке под ним. */
export function Field({ label, error, marker, children }: TProps) {
  return (
    <label className={error ? `${styles.field} ${styles.invalid}` : styles.field} data-marker={marker}>
      <span className={styles.label}>{label}</span>
      {children}
      {error && <span className={styles.error}>{error}</span>}
    </label>
  );
}
