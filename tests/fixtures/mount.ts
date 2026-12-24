import type { Page, Response } from '@playwright/test';

export const ICON = '<svg class="rl-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6"/></svg>';

const GLOBAL = '<script src="/dist/rimlit.global.js"></script>';
const MODULE = '<script type="module" src="/dist/rimlit.js"></script>';

interface Options {
  /** Attributes of the body, which is the region. Pass `null` for a body that is not a region. */
  body?: string | null;
  /** The region has the compact size. */
  compact?: boolean;
  /** How Rimlit is loaded. `none` tests the styles alone. */
  load?: 'global' | 'global twice' | 'global and module' | 'none';
  head?: string;
}

/** Loads a page that contains the given markup and the built library. */
export async function mount(page: Page, html: string, options: Options = {}): Promise<void> {
  const { body = '', compact = false, load = 'global', head = '' } = options;
  const scripts = {
    global: GLOBAL,
    'global twice': GLOBAL + GLOBAL,
    'global and module': GLOBAL + MODULE,
    none: '',
  }[load];
  const region = body === null ? '' : `class="rimlit${compact ? ' rl-compact' : ''}" ${body}`;
  await page.route('**/mounted.html', route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Test</title>
      <link rel="stylesheet" href="/dist/rimlit.css"><style>body { margin: 0; padding: 24px; }</style>${head}</head>
      <body ${region}>${html}${scripts}</body></html>`,
  }));
  // Without this check, a page without styles fails its test in odd ways, or even passes it.
  const missing: string[] = [];
  const check = (response: Response) => {
    const { pathname } = new URL(response.url());
    if (pathname.startsWith('/dist/') && !response.ok()) missing.push(pathname);
  };
  page.on('response', check);
  await page.goto('/mounted.html');
  await page.evaluate(() => document.fonts.ready);
  page.off('response', check);
  if (missing.length) throw new Error(`Not found: ${missing.join(', ')}. Run \`npm run build\` first.`);
}
