/** '2026-12-05' → '05.12.2026' */
export const formatDate = (iso: string) => iso.split('-').reverse().join('.');
