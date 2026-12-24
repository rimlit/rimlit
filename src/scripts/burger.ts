import { regionOf, setAttribute } from './regions.js';

export const BURGER = '[data-rl-burger]';
const OPEN_BURGER = `.rimlit .rl-nav ${BURGER}[aria-expanded="true"]`;

export function setBurger(button: HTMLElement, open: boolean): void {
  const nav = button.closest('.rl-nav');
  const region = regionOf(button);
  if (nav && region && regionOf(nav) === region) setAttribute(button, 'aria-expanded', String(open));
}

export function toggleBurger(button: HTMLElement): void {
  setBurger(button, button.getAttribute('aria-expanded') !== 'true');
}

export function syncBurger(button: HTMLElement): void {
  setBurger(button, button.getAttribute('aria-expanded') === 'true');
}

/**
 * Closes open menus, and returns focus to the button unless the person is busy elsewhere.
 * This works for the whole document, because Safari does not focus a button on click.
 */
export function closeBurgersOnEscape(): void {
  const modal = [...document.querySelectorAll('dialog:modal')].at(-1);
  const focused = document.activeElement;
  for (const button of document.querySelectorAll<HTMLElement>(OPEN_BURGER)) {
    if (modal && !modal.contains(button)) continue; // Escape closes the dialog in front.
    setBurger(button, false);
    if (!focused || focused === document.body || button.closest('.rl-nav')?.contains(focused)) button.focus();
  }
}

/** Closes open menus after a click outside them, or on one of their links. */
export function closeBurgersOnClick(target: Element): void {
  for (const button of document.querySelectorAll<HTMLElement>(OPEN_BURGER)) {
    const nav = button.closest('.rl-nav');
    if (!nav?.contains(target) || target.closest('a[href]')) setBurger(button, false);
  }
}
