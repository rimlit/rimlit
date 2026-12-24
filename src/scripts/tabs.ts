import { findById, regionOf, setAttribute } from './regions.js';

export const TABLIST = '.rl-tabs[role="tablist"]';
export const TAB = '[role="tab"]';

export function isEnabled(control: HTMLElement): boolean {
  return !control.matches(':disabled, [aria-disabled="true"], [hidden]');
}

function tabsOf(list: Element): HTMLElement[] {
  return [...list.querySelectorAll<HTMLElement>(`:scope > ${TAB}`)];
}

export function selectTab(tab: HTMLElement | undefined): void {
  const list = tab?.parentElement;
  if (!tab || !list?.matches(TABLIST) || !isEnabled(tab)) return;
  const region = regionOf(tab);
  for (const sibling of tabsOf(list)) {
    const selected = sibling === tab;
    const tabIndex = selected ? 0 : -1;
    setAttribute(sibling, 'aria-selected', String(selected));
    if (sibling.tabIndex !== tabIndex) sibling.tabIndex = tabIndex;
    const panel = region && findById(region, sibling.getAttribute('aria-controls'));
    if (panel) panel.hidden = !selected;
  }
}

/** Makes sure exactly one enabled tab is selected and only its panel is visible. */
export function syncTabs(list: HTMLElement): void {
  if (!regionOf(list)) return;
  const tabs = tabsOf(list).filter(isEnabled);
  selectTab(tabs.find(tab => tab.getAttribute('aria-selected') === 'true') ?? tabs[0]);
}

/** Shows or hides a panel that was added after its tabs. */
export function syncPanel(panel: HTMLElement): void {
  const region = panel.id ? regionOf(panel) : null;
  const tab = region?.querySelector<HTMLElement>(`${TAB}[aria-controls="${CSS.escape(panel.id)}"]`);
  if (tab?.parentElement?.matches(TABLIST)) syncTabs(tab.parentElement);
}

export function moveTabWithKeyboard(event: KeyboardEvent, target: Element): void {
  const tab = target.closest<HTMLElement>(TAB);
  const list = tab?.parentElement;
  if (!tab || !list?.matches(TABLIST)) return;
  const tabs = tabsOf(list).filter(isEnabled);
  const current = tabs.indexOf(tab);
  const forward = getComputedStyle(list).direction === 'rtl' ? -1 : 1;
  const next = {
    Home: 0,
    End: tabs.length - 1,
    ArrowLeft: current - forward,
    ArrowRight: current + forward,
  }[event.key];
  if (next === undefined || !tabs.length) return;
  event.preventDefault();
  const destination = tabs[(next + tabs.length) % tabs.length];
  destination?.click(); // Selects the tab, and lets the application react as it does to the mouse.
  destination?.focus();
}
