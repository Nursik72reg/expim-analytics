import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

// getByTestId ищет по маркерам интерфейса
configure({ testIdAttribute: 'data-marker' });

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});
