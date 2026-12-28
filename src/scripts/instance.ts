import { BURGER, closeBurgersOnClick, closeBurgersOnEscape, syncBurger, toggleBurger } from './burger.js';
import { closeDialogOf, closeDialogOnBackdrop, openDialog, rememberBackdropPress } from './dialog.js';
import { REGION, regionOf, select } from './regions.js';
import { isEnabled, moveTabWithKeyboard, selectTab, syncPanel, syncTabs, TAB, TABLIST } from './tabs.js';
import { pressThemeButton, setTheme, syncThemeSwitches, watchDeviceTheme, type Theme } from './theme.js';
import { notify, placeVisibleToasts } from './toast.js';

export interface Rimlit {
  /**
   * Sets up the regions and controls in `scope`, the whole document by default. This happens
   * by itself when Rimlit loads and when elements are added, so it is rarely needed.
   */
  init(scope?: Document | Element): void;
  /** Changes the theme of a region. `system` follows the device setting. */
  setTheme(region: HTMLElement, theme: Theme): void;
  /** Shows a short message at the bottom of the window and announces it to screen readers. */
  notify(region: HTMLElement, message: string): void;
}

const CONTROL = '[data-rl-theme], [data-rl-toggle], [data-rl-burger], [data-rl-open], [data-rl-close], [role="tab"]';

const started = new WeakSet<HTMLElement>();

function onClick(event: MouseEvent): void {
  const region = event.currentTarget as HTMLElement;
  const target = event.target as Element;
  if (regionOf(target) !== region) return;
  if (target.matches('dialog[open]')) {
    closeDialogOnBackdrop(event);
    return;
  }
  const control = target.closest<HTMLElement>(CONTROL);
  if (!control || regionOf(control) !== region || !isEnabled(control)) return;
  if (control.matches('[data-rl-theme]')) pressThemeButton(region, control);
  else if (control.matches('[data-rl-toggle]')) {
    control.setAttribute('aria-pressed', String(control.getAttribute('aria-pressed') !== 'true'));
  } else if (control.matches('[data-rl-burger]')) toggleBurger(control);
  else if (control.matches('[data-rl-open]')) openDialog(region, control);
  else if (control.matches('[data-rl-close]')) closeDialogOf(control);
  else selectTab(control);
}

function onKeydown(event: KeyboardEvent): void {
  const region = event.currentTarget as HTMLElement;
  const target = event.target as Element;
  if (regionOf(target) !== region || event.altKey || event.ctrlKey || event.metaKey) return;
  moveTabWithKeyboard(event, target);
}

/**
 * Listeners use the capture phase, so they run before the handlers of the application. Those
 * see the new state, and cannot get in the way by stopping the event or replacing its target.
 */
function listen(region: HTMLElement): void {
  if (started.has(region)) return;
  started.add(region);
  region.addEventListener('pointerdown', rememberBackdropPress, true);
  region.addEventListener('click', onClick, true);
  region.addEventListener('keydown', onKeydown, true);
}

function setUp(scope: Document | Element): void {
  for (const region of select(scope, REGION)) listen(region);
  syncThemeSwitches(scope, false);
  for (const toggle of select(scope, '[data-rl-toggle]:not([aria-pressed])')) {
    if (regionOf(toggle)) toggle.setAttribute('aria-pressed', 'false');
  }
  for (const button of select(scope, BURGER)) syncBurger(button);
  for (const list of select(scope, TABLIST)) syncTabs(list);
  for (const panel of select(scope, '[role="tabpanel"]')) syncPanel(panel);
}

function init(scope: Document | Element = document): void {
  const region = 'closest' in scope ? regionOf(scope) : null;
  setUp(region ?? scope);
}

/** Sets up elements that are added later, and follows changes that the application makes. */
function watchDocument(): void {
  new MutationObserver(records => {
    for (const { type, target, addedNodes, attributeName } of records) {
      if (type === 'attributes') {
        const element = target as HTMLElement;
        if (attributeName === 'open') {
          if (element.matches('dialog:modal')) placeVisibleToasts();
        } else if (attributeName === 'data-theme' || attributeName === 'class') {
          if (!element.matches(REGION)) continue;
          if (attributeName === 'data-theme') syncThemeSwitches(element);
          else if (!started.has(element)) setUp(element);
        } else if (element.matches(`${TABLIST} > ${TAB}`)) {
          syncTabs(element.parentElement!); // The selected tab may have been disabled or hidden.
        }
        continue;
      }
      for (const node of addedNodes) if (node instanceof Element && node.isConnected) setUp(node);
      if (target instanceof HTMLElement && target.matches(TABLIST)) syncTabs(target);
    }
  }).observe(document, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['data-theme', 'class', 'open', 'disabled', 'aria-disabled', 'hidden'],
  });
}

function start(): Rimlit {
  document.addEventListener('click', event => {
    if (event.target instanceof Element) closeBurgersOnClick(event.target);
  }, true);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.isComposing) closeBurgersOnEscape();
  }, true);
  watchDeviceTheme();
  watchDocument();
  setUp(document);
  return { init, setTheme, notify };
}

const KEY = Symbol.for('@rimlit/ui');

/**
 * Returns the one instance of this document. Loading Rimlit again, in any combination of
 * script tag and module, returns the first instance. Two would undo each other's clicks.
 */
export function getInstance(): Rimlit {
  if (typeof document === 'undefined') return { init() {}, setTheme() {}, notify() {} };
  const holder = document as Document & { [KEY]?: Rimlit };
  return holder[KEY] ??= start();
}
