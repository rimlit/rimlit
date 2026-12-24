/** A region is an element with the class `rimlit`. It owns every Rimlit control inside it. */
export const REGION = '.rimlit';

export function regionOf(element: Element): HTMLElement | null {
  return element.closest<HTMLElement>(REGION);
}

/** Like `querySelectorAll`, but includes the scope itself. */
export function select(scope: Document | Element, selector: string): HTMLElement[] {
  const found = [...scope.querySelectorAll<HTMLElement>(selector)];
  if (scope instanceof HTMLElement && scope.matches(selector)) found.unshift(scope);
  return found;
}

/** Looks up an ID, but only accepts an element of the same region. */
export function findById(region: HTMLElement, id: string | null | undefined): HTMLElement | null {
  const element = id ? region.ownerDocument.getElementById(id) : null;
  return element && regionOf(element) === region ? element : null;
}

/** Leaves correct attributes alone, so that server-rendered markup stays as frameworks expect it. */
export function setAttribute(element: Element, name: string, value: string): void {
  if (element.getAttribute(name) !== value) element.setAttribute(name, value);
}
