import { regionOf, select, setAttribute } from './regions.js';

export type Theme = 'light' | 'dark' | 'system';

declare global {
  interface GlobalEventHandlersEventMap {
    'rl-themechange': CustomEvent<{ theme: Theme }>;
  }
}

const SWITCH = '[data-rl-theme]';

const deviceTheme = () => matchMedia('(prefers-color-scheme: dark)');

/** Follows the same rules as `color-scheme` in tokens.css. */
function isDark(region: HTMLElement): boolean {
  for (let current: HTMLElement | null | undefined = region; current;
    current = current.parentElement && regionOf(current.parentElement)) {
    const { theme } = current.dataset;
    if (theme === 'light' || theme === 'dark') return theme === 'dark';
    if (theme === 'system') break;
  }
  return deviceTheme().matches;
}

/** Without `slide`, the switches jump to their place. A page that loads should not start with a movement. */
export function syncThemeSwitches(scope: Document | Element, slide = true): void {
  for (const button of select(scope, SWITCH)) {
    const region = regionOf(button);
    if (!region) continue;
    setAttribute(button, 'role', 'switch');
    setAttribute(button, 'aria-checked', String(isDark(region)));
    if (slide) continue;
    for (const animation of button.getAnimations({ subtree: true })) if (animation instanceof CSSTransition) animation.finish();
  }
}

export function setTheme(region: HTMLElement, theme: Theme): void {
  if (theme !== 'light' && theme !== 'dark' && theme !== 'system') return;
  if (region.dataset.theme === theme) return;
  region.dataset.theme = theme;
  syncThemeSwitches(region);
  region.dispatchEvent(new CustomEvent('rl-themechange', { bubbles: true, detail: { theme } }));
}

export function toggleTheme(region: HTMLElement): void {
  setTheme(region, isDark(region) ? 'light' : 'dark');
}

export function watchDeviceTheme(): void {
  deviceTheme().addEventListener('change', () => syncThemeSwitches(document));
}
