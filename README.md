<img src="https://raw.githubusercontent.com/rimlit/rimlit/main/gallery/favicon.svg" width="64" height="64" alt="The Rimlit icon: the letter r in Braille">

# Rimlit

**Interfaces you can feel.**

Rimlit is a small component library with soft, tactile surfaces: light falls from the top left, raised parts catch it, pressed parts sink in. It is plain CSS with a small optional script, so it works with any framework or none.

![The Rimlit gallery with buttons, fields, switches, tabs and cards, half in the light and half in the dark theme](https://raw.githubusercontent.com/rimlit/rimlit/main/docs/images/gallery.png)

Try every setting in the [online gallery](https://rimlit.github.io/rimlit/).

> **An early version.** Before 1.0.0, a new 0.x version may change names or the look. The [changelog](https://github.com/rimlit/rimlit/blob/main/CHANGELOG.md) says what.

- **Any project.** Works from two tags in an HTML page, or from any bundler and framework.
- **No dependencies.** About 9.1 KB of CSS and 2.9 KB of JavaScript, minified and compressed. The two optional font files add 226 KB.
- **Native elements.** Real buttons, inputs, dialogs and details, with keyboard support and screen reader semantics.
- **Light and dark.** Follows the device by default, or a theme you choose.
- **Adaptable.** One accent colour, corner radius and shadow depth change everything.

## Use it

With a bundler:

```sh
npm install @rimlit/ui
```

```js
import '@rimlit/ui/rimlit.css';
import '@rimlit/ui';
```

In a plain HTML page, with the files from the folder `dist/` of the package:

```html
<link rel="stylesheet" href="./rimlit.css">
<script src="./rimlit.global.js" defer></script>

<main class="rimlit">
  <section class="rl-card rl-stack">
    <h1 class="rl-heading">Settings</h1>
    <label class="rl-field">
      <span>Display name</span>
      <input class="rl-control" name="name">
    </label>
    <button class="rl-button rl-primary" type="button">Save</button>
  </section>
</main>
```

Everything inside an element with the class `rimlit` is styled. Everything outside it is left alone.

## Make it yours

```css
.rimlit {
  --rl-accent: #60aeff;
  --rl-radius: 1.25rem;
  --rl-depth: .8;
}
```

## Documentation

| Guide | Contents |
| --- | --- |
| [Getting started](https://github.com/rimlit/rimlit/blob/main/docs/getting-started.md) | Installation, with and without a bundler |
| [Components](https://github.com/rimlit/rimlit/blob/main/docs/components.md) | Markup for every component |
| [Theming](https://github.com/rimlit/rimlit/blob/main/docs/theming.md) | Colours, shape, depth, light and dark |
| [JavaScript](https://github.com/rimlit/rimlit/blob/main/docs/javascript-api.md) | The three functions and the event |
| [Frameworks](https://github.com/rimlit/rimlit/blob/main/docs/frameworks.md) | React, Vue, Svelte and server rendering |
| [Accessibility](https://github.com/rimlit/rimlit/blob/main/docs/accessibility.md) | What is covered, and the known limits |

[docs/README.md](https://github.com/rimlit/rimlit/blob/main/docs/README.md) also lists the guides for working on Rimlit itself. To report a problem or propose a change, see [Contributing](https://github.com/rimlit/rimlit/blob/main/CONTRIBUTING.md).

## Browsers

- **Tested with every change:** the current engines of Chrome and Edge, Firefox and Safari.
- **Should also work:** Chrome and Edge 127, Firefox 128, Safari 17.5, and everything newer (July 2024 onwards). We try these oldest versions before a release. For Safari we only have a similar test version of its engine, not the real browser.

Known differences:

- A progress bar without a value stands still in Chrome and Edge before 148. Firefox and Safari move it in all these versions.
- A click outside a dialog asks your application first in Chrome and Edge from 134, Firefox from 139 and Safari from 18.4. Older versions close the dialog at once.
- The open list of a dropdown has the Rimlit look in Chrome and Edge from 135 and Safari from 27. Elsewhere it is the browser's own.

## Licence

Rimlit is [MIT licensed](https://github.com/rimlit/rimlit/blob/main/LICENSE). The included [Inter](https://rsms.me/inter/) font has its own licence, the SIL Open Font License 1.1, which is in the package next to the font files.
