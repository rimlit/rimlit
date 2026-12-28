# Frameworks

Rimlit is not tied to a framework. It works on ordinary HTML, so you write the markup from [Components](components.md) in your templates. Load the stylesheet and the script once, where your application starts.

```js
import '@rimlit/ui/rimlit.css';
import '@rimlit/ui';
```

Elements that your framework adds later work without any further call.

## React

These rules keep server-rendered pages free of hydration warnings:

- Write the state that Rimlit would otherwise add: `aria-pressed`, `aria-expanded` and `aria-selected`, `tabIndex={-1}` on tabs that are not selected, and `hidden` on their panels.
- Add `suppressHydrationWarning` to theme switches. The server cannot know the theme of the device.
- If your page [remembers the theme](theming.md#remember-the-choice), add it to the region and to both halves of a theme rocker too. The server cannot know what the browser has stored.

```jsx
export function Header() {
  return (
    <nav className="rl-nav" aria-label="Main">
      <a className="rl-brand" href="/">Fieldbook</a>
      <button type="button" className="rl-burger" data-rl-burger aria-label="Menu"
        aria-controls="links" aria-expanded={false}>…</button>
      <div className="rl-links" id="links"><a href="/species">Species</a></div>
      <button type="button" className="rl-theme" data-rl-theme role="switch"
        aria-checked={false} aria-label="Dark mode" suppressHydrationWarning>…</button>
    </nav>
  );
}
```

```jsx
<div className="rl-tabs" role="tablist" aria-label="Account">
  <button type="button" role="tab" id="one" aria-controls="p1" aria-selected={true}>One</button>
  <button type="button" role="tab" id="two" aria-controls="p2" aria-selected={false} tabIndex={-1}>Two</button>
</div>
<div className="rl-panel" role="tabpanel" id="p1" aria-labelledby="one">First</div>
<div className="rl-panel" role="tabpanel" id="p2" aria-labelledby="two" hidden>Second</div>
```

In Next.js, import the stylesheet in the root layout and the script in a client component.

### Who owns the state?

Choose one for each control:

- **Rimlit:** use the `data-rl-` attribute and give the state attributes fixed values, as above. React leaves them alone as long as the values in your code do not change.
- **React:** leave the `data-rl-` attribute out and set the state from your own data. The styles follow the attributes.

```jsx
<button type="button" className="rl-button" aria-pressed={liked} onClick={() => setLiked(!liked)}>Like</button>
```

**Tabs** are shared: Rimlit always handles the keyboard and selects the tab. Your `onClick` runs right after it, also for the arrow keys, so keep your own state there:

```jsx
<button type="button" role="tab" aria-selected={tab === 'one'} tabIndex={tab === 'one' ? 0 : -1}
  onClick={() => setTab('one')}>One</button>
```

If you disable, hide or remove the selected tab, Rimlit selects the first available one without a click. Change your own state at the same time.

**Dialogs** work both ways: with `data-rl-open`, or with a ref and `showModal()`.

## Vue, Svelte, Angular and others

The same rules apply. State attributes with fixed values belong to Rimlit, attributes bound to your data belong to you. Do not mix both on one control.

## What has been tested

The automated tests cover plain HTML, and React 19 with server rendering and hydration. Other frameworks are expected to work, because Rimlit only relies on standard elements, but they are not tested yet.
