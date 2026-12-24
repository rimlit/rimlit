import { findById, regionOf } from './regions.js';

export function openDialog(region: HTMLElement, control: HTMLElement): void {
  const dialog = findById(region, control.dataset.rlOpen);
  if (!dialog?.matches('dialog:not([open])')) return;
  // The browser returns focus to this element later. Safari does not focus a button on click.
  if (document.activeElement !== control) control.focus({ preventScroll: true });
  (dialog as HTMLDialogElement).showModal();
}

export function closeDialogOf(control: HTMLElement): void {
  const dialog = control.closest('dialog');
  if (dialog && regionOf(dialog) === regionOf(control)) dialog.close();
}

/** Other dialogs belong to the application, and so does the decision when `closedby` says so. */
const CLOSES_OUTSIDE = '.rl-dialog[open]:not([closedby="none"], [closedby="closerequest"])';

/** A click on the backdrop has the dialog as its target, but lies outside its box. */
function backdropDialog(event: MouseEvent): HTMLDialogElement | null {
  const dialog = event.target;
  if (!(dialog instanceof HTMLDialogElement) || !dialog.matches(CLOSES_OUTSIDE)) return null;
  const box = dialog.getBoundingClientRect();
  const outside = event.clientX < box.left || event.clientX > box.right ||
    event.clientY < box.top || event.clientY > box.bottom;
  return outside ? dialog : null;
}

let pressed: HTMLDialogElement | null = null;

export function rememberBackdropPress(event: PointerEvent): void {
  pressed = backdropDialog(event);
}

/**
 * Closes the dialog only if the press also started on the backdrop. Selecting text and
 * letting go outside produces a click there too, and must not close it. Like Escape, this asks
 * the application first, with the event `cancel`. Safari before 18.4 cannot ask.
 */
export function closeDialogOnBackdrop(event: MouseEvent): void {
  const dialog = backdropDialog(event);
  if (!dialog || dialog !== pressed) return;
  if (dialog.requestClose) dialog.requestClose();
  else dialog.close();
}
