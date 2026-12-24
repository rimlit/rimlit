# Getting started

Rimlit has two parts:

- **The stylesheet** gives every component its look. It is all you need for cards, buttons, form fields and other native controls.
- **The script** adds behaviour to menus, tabs, toggle buttons, theme switches, dialogs and short messages. It starts by itself.

## With a bundler

> `@rimlit/ui` is not on npm yet. Until the first release, use [this repository](#from-this-repository).

```sh
npm install @rimlit/ui
```

```js
import '@rimlit/ui/rimlit.css';
import '@rimlit/ui';
```

Then put the class `rimlit` on the page, or on the part of it that should use Rimlit:

```html
<body class="rimlit">
  <button type="button" class="rl-button rl-primary">Save</button>
</body>
```

Vite, webpack, Next.js and similar tools handle the font files on their own. With esbuild, add `--loader:.woff2=file`.

## With two tags

Copy `rimlit.css`, `rimlit.global.js` and the folder `fonts/` from the package into one folder of your site.

```html
<link rel="stylesheet" href="./rimlit.css">
<script src="./rimlit.global.js" defer></script>
```

The functions are then available as `window.Rimlit`, for example `Rimlit.notify(document.querySelector('.rimlit'), 'Saved')`.

[examples/plain-html](../examples/plain-html/index.html) is a complete page of this kind.

## From this repository

You need [Node.js](https://nodejs.org) 24 or newer.

```sh
npm ci
npm run build
```

This creates `dist/` with all the files. Afterwards, `gallery/index.html` and the pages in `examples/` open with a double-click.

To try the package in another project before it is published, run `npm pack` here and install the resulting file there:

```sh
npm install ../rimlit/rimlit-ui-0.1.0.tgz
```

## What the package contains

| Import | Contents |
| --- | --- |
| `@rimlit/ui` | The script as an ES module, with TypeScript types |
| `@rimlit/ui/rimlit.css` | All styles, including the Inter font |
| `@rimlit/ui/rimlit.no-font.css` | All styles, without loading a font |
| `@rimlit/ui/rimlit.global.js` | The script for a plain script tag |
| `@rimlit/ui/fonts/*` | The font files and their licence |

`rimlit.no-font.css` uses Inter if your page already loads it, and the system font otherwise. To use another font, see [Theming](theming.md#font).

## Several regions

You can use the class `rimlit` more than once on a page. Each of these regions has its own theme and its own controls: a button only opens dialogs and tab panels in its own region.
