# JavaScript

The script starts by itself when it loads. Controls work through their markup, so most projects only ever call `notify`.

```js
import { init, notify, setTheme } from '@rimlit/ui';
```

With a script tag, the same functions are in `window.Rimlit`.

## Functions

### `notify(region, message)`

Shows a short message at the bottom of the window and announces it to screen readers. A new message replaces the current one. The message is shown as plain text, never as HTML.

```js
notify(document.querySelector('.rimlit'), 'Saved');
```

### `setTheme(region, theme)`

Sets the theme of a region to `'light'`, `'dark'` or `'system'`. Anything else is ignored.

```js
setTheme(document.querySelector('.rimlit'), 'dark');
```

### `init(scope?)`

Sets up all Rimlit controls in `scope`, or in the whole document. This happens by itself, also for elements added later, so you rarely need it. Calling it again does no harm. It helps when you need added controls to be ready immediately, and not a moment later.

## Event

`rl-themechange` is sent by a region when its theme was changed by a theme switch, a theme rocker or `setTheme`. It bubbles. `event.detail.theme` holds the new value.

It is not sent when the device changes its theme, or when your own code changes `data-theme`.

## Attributes

| Attribute | On | Effect |
| --- | --- | --- |
| `data-rl-theme` | button | Switches the region between light and dark |
| `data-rl-theme="light"`, `data-rl-theme="dark"` | button | Chooses this theme for the region. If it is chosen already, the region follows the device again |
| `data-rl-toggle` | button | Switches `aria-pressed` |
| `data-rl-burger` | button in `rl-nav` | Opens and closes the links |
| `data-rl-open="id"` | button | Opens the dialog with this ID |
| `data-rl-close` | button in a dialog | Closes the dialog |

Tabs need no attribute of their own. The script recognises `role="tablist"` with the class `rl-tabs`.

Controls that are `disabled`, `hidden` or have `aria-disabled="true"` do nothing.

## React to changes

Rimlit changes standard attributes, so listen for the normal events of the element. Rimlit always acts first, so your handler sees the new state:

```js
button.addEventListener('click', () => {
  console.log(button.getAttribute('aria-pressed')); // The new value
});
```

This also works for tabs. Choosing a tab with the arrow keys sends a `click`, just like the mouse.

To take over a control completely, leave its `data-rl-` attribute out and set the state attributes yourself. The styles only depend on those: `aria-pressed` for toggles, `aria-expanded` for the menu button. Tabs are the exception, see [Frameworks](frameworks.md#who-owns-the-state).

## Good to know

- **Server:** importing the module where there is no document does nothing and causes no error.
- **Loaded twice:** if two parts of a page each load Rimlit, they share one instance.
- **Content security policy:** Rimlit adds no inline styles or scripts and loads nothing from other servers.
- **TypeScript:** types are included, also for `rl-themechange` in `addEventListener`.
- **Stopping events:** `stopPropagation()` in your handlers does not affect Rimlit. Neither does `preventDefault()`. To switch a control off, use `disabled` or `aria-disabled="true"`.
- **Shadow DOM:** Rimlit does not work inside a shadow root.
