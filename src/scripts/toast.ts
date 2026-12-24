import { regionOf } from './regions.js';

/** Time to mount an empty live region first, so that screen readers announce the text. */
const ANNOUNCE_DELAY = 30;
const VISIBLE_TIME = 3000;
const FADE_TIME = 400;

interface Toast {
  element: HTMLElement;
  timer?: ReturnType<typeof setTimeout>;
}

const toasts = new WeakMap<HTMLElement, Toast>();
/** The toasts that can be seen right now, each with its region. */
const visible = new Map<HTMLElement, HTMLElement>();

function createToast(region: HTMLElement): Toast {
  const element = region.ownerDocument.createElement('div');
  element.className = 'rl-toast';
  element.setAttribute('role', 'status');
  element.setAttribute('aria-atomic', 'true');
  return { element };
}

/**
 * A modal dialog covers everything outside it and hides it from screen readers. While one is
 * open, the toast has to be inside it. Focus tells which of several dialogs is in front.
 */
function hostFor(region: HTMLElement): HTMLElement {
  const focused = region.ownerDocument.activeElement?.closest<HTMLDialogElement>('dialog:modal');
  if (focused && regionOf(focused)) return focused;
  const open = [...region.ownerDocument.querySelectorAll<HTMLDialogElement>('dialog:modal')];
  return open.reverse().find(dialog => regionOf(dialog)) ?? region;
}

function place(element: HTMLElement, region: HTMLElement): void {
  const host = hostFor(region);
  if (element.parentNode === host) return;
  host.append(element);
  if (host === region) return;
  host.addEventListener('close', () => {
    if (element.parentNode === host) place(element, region);
  }, { once: true });
}

/** Brings visible messages to the front after a dialog has opened. */
export function placeVisibleToasts(): void {
  for (const [element, region] of visible) place(element, region);
}

export function notify(region: HTMLElement, message: string): void {
  const toast = toasts.get(region) ?? createToast(region);
  toasts.set(region, toast);
  const { element } = toast;
  const later = (action: () => void, delay: number) => { toast.timer = setTimeout(action, delay); };

  const show = () => {
    // Screen readers ignore a text that stays the same, so a repeated message gets an invisible difference.
    element.textContent = element.textContent === String(message) ? `${message}\u00a0` : String(message);
    element.setAttribute('data-visible', '');
    visible.set(element, region);
    later(() => {
      element.removeAttribute('data-visible');
      visible.delete(element);
      later(() => { element.textContent = ''; }, FADE_TIME);
    }, VISIBLE_TIME);
  };

  clearTimeout(toast.timer);
  if (visible.has(element) && element.parentNode === hostFor(region)) {
    show();
    return;
  }
  element.textContent = '';
  place(element, region);
  later(show, ANNOUNCE_DELAY);
}
