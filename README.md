<img src="gallery/favicon.svg" width="64" height="64" alt="The Rimlit icon: the letter r in Braille">

# Rimlit

**Interfaces you can feel.**

Rimlit is a small component library with soft, tactile surfaces: light falls from the top left, raised parts catch it, pressed parts sink in. It is plain CSS with a small optional script, so it works with any framework or none.

![The Rimlit gallery with buttons, fields, switches, tabs and cards, half in the light and half in the dark theme](docs/images/gallery.png)

Try every setting in the [online gallery](https://rimlit.github.io/rimlit/).

> **Not published yet.** `@rimlit/ui` is in development and not on npm. Until the first release, [build it from this repository](docs/getting-started.md#from-this-repository).

- **Any project.** Works from two tags in an HTML page, or from any bundler and framework.
- **No dependencies.** About 7 KB of CSS and 2.6 KB of JavaScript, minified and compressed. The two optional font files add 226 KB.
- **Native elements.** Real buttons, inputs, dialogs and details, with keyboard support and screen reader semantics.
- **Light and dark.** Follows the device by default, or a theme you choose.
- **Adaptable.** One accent colour, corner radius and shadow depth change everything.

## Use it

With a bundler, once the package is published:

```sh
npm install @rimlit/ui
```

```js
import '@rimlit/ui/rimlit.css';
import '@rimlit/ui';
```

In a plain HTML page:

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
| [Getting started](docs/getting-started.md) | Installation, with and without a bundler |
| [Components](docs/components.md) | Markup for every component |
| [Theming](docs/theming.md) | Colours, shape, depth, light and dark |
| [JavaScript](docs/javascript-api.md) | The three functions and the event |
| [Frameworks](docs/frameworks.md) | React, Vue, Svelte and server rendering |
| [Accessibility](docs/accessibility.md) | What is covered, and the known limits |

[docs/README.md](docs/README.md) also lists the guides for working on Rimlit itself. To report a problem or propose a change, see [Contributing](CONTRIBUTING.md).

## Browsers

Chrome and Edge 127, Firefox 128, Safari 17.5, and everything newer (July 2024 onwards). The open list of a dropdown has the Rimlit look in Chrome and Edge from 135 and Safari from 27. Elsewhere it is the browser's own.

## Licence

Rimlit is [MIT licensed](LICENSE). The included [Inter](https://rsms.me/inter/) font has its own licence, the SIL Open Font License 1.1, which is in the package next to the font files.
