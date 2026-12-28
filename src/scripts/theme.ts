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

/** The theme that a half of a rocker stands for. A switch has none, or `true` if React wrote it. */
function ownTheme(button: HTMLElement): 'light' | 'dark' | null {
  const { rlTheme } = button.dataset;
  return rlTheme === 'light' || rlTheme === 'dark' ? rlTheme : null;
}

/** Without `slide`, the switches jump to their place. A page that loads should not start with a movement. */
export function syncThemeSwitches(scope: Document | Element, slide = true): void {
  const moved = new Set<Element>();
  for (const button of select(scope, SWITCH)) {
    const region = regionOf(button);
    if (!region) continue;
    const theme = ownTheme(button);
    if (theme) setAttribute(button, 'aria-pressed', String(region.dataset.theme === theme));
    else {
      setAttribute(button, 'role', 'switch');
      setAttribute(button, 'aria-checked', String(isDark(region)));
    }
    moved.add(button.closest('.rl-theme-rocker') ?? button);
  }
  if (slide) return;
  for (const element of moved) {
    for (const animation of element.getAnimations({ subtree: true })) if (animation instanceof CSSTransition) animation.finish();
  }
}

export function setTheme(region: HTMLElement, theme: Theme): void {
  if (theme !== 'light' && theme !== 'dark' && theme !== 'system') return;
  if (region.dataset.theme === theme) return;
  region.dataset.theme = theme;
  syncThemeSwitches(region);
  region.dispatchEvent(new CustomEvent('rl-themechange', { bubbles: true, detail: { theme } }));
}

/** A second press on the same half of a rocker lets go of it, and the device decides again. */
export function pressThemeButton(region: HTMLElement, button: HTMLElement): void {
  const theme = ownTheme(button);
  if (theme) setTheme(region, region.dataset.theme === theme ? 'system' : theme);
  else setTheme(region, isDark(region) ? 'light' : 'dark');
}

export function watchDeviceTheme(): void {
  deviceTheme().addEventListener('change', () => syncThemeSwitches(document));
}
