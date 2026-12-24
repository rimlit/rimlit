import type * as Rimlit from '../src/scripts/index.js';

declare global {
  interface Window {
    Rimlit: typeof Rimlit;
  }
}
