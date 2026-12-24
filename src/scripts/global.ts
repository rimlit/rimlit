import * as Rimlit from './index.js';

declare global {
  interface Window {
    Rimlit: typeof Rimlit;
  }
}

if (typeof window !== 'undefined') window.Rimlit = Rimlit;
