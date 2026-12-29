# Theming

Rimlit is adjusted with CSS custom properties. Set them on `.rimlit` after loading the stylesheet:

```css
.rimlit {
  --rl-accent: #60aeff;
  --rl-radius: 1.25rem;
  --rl-depth: .8;
}
```

The Theme tab in the gallery lets you try values, including an accent colour of your own, and copy the result.

## Properties

| Property | Default | Meaning |
| --- | --- | --- |
| `--rl-accent` | light `#1d7f3b`, dark `#2daf55` | Primary button, the active field, and everything that is switched on |
| `--rl-radius` | `2rem` | Corners of cards. Fields and wells follow in proportion |
| `--rl-depth` | `1` | Strength of the shadows, from about `.35` to `1.45` |
| `--rl-gap` | `1.125rem` | Space in stacks, rows and grids |
| `--rl-font` | Inter, then the system font | Font family |
| `--rl-ease` | `cubic-bezier(.3, 0, .2, 1)` | Character of movements |
| `--rl-surface` | light `#e7e5e1`, dark `#1b1c21` | Background, and the colour of all surfaces |
| `--rl-high` | light `#eeece8`, dark `#24252a` | Slightly lighter surface: badges, alerts, selected tab, chosen segment, theme rocker, current row of a dropdown |
| `--rl-text` | light `#292627`, dark `#eeeff1` | Text |
| `--rl-muted` | light `#686461`, dark `#adaeb4` | Secondary text |
| `--rl-danger` | light `#be241f`, dark `#f7655e` | Errors |
| `--rl-rule` | translucent | Fine lines |
| `--rl-dim`, `--rl-light` | translucent | The dark and the light side of soft shadows |

The [compact size](components.md#compact-size) works with your values: it takes 70 % of `--rl-depth`, 69 % of `--rl-radius` and two thirds of `--rl-gap`. On touch screens, the depth stays as you set it. `--rl-radius` and `--rl-gap` have to be a single length for this.

These are optional and usually set on a single element:

| Property | Meaning |
| --- | --- |
| `--rl-on-accent` | Text on the accent colour. By default white or a dark brown, depending on how bright the accent is |
| `--rl-mark` | Colour of everything that shows a state (tick, switch, slider, progress), if it should differ from the accent |
| `--rl-on-mark` | The tick on that colour. Chosen like the text on the accent |
| `--rl-padding` | Padding of a card or dialog |
| `--rl-col` | Smallest column width of a grid. `16rem` by default |
| `--rl-size` | Diameter of a status ring. `7.75rem` by default |

Properties that are not listed here are internal and may change in any version.

### Choose an accent

One colour is enough. Rimlit works out the rest: readable text on it, the edge of the primary button, the line around the active field, and the soft shading of switches, ticks, sliders and progress bars. You can also set the accent on one element, and it applies to everything inside it.

It often looks better to use a deeper colour in the light theme and a brighter one in the dark theme. These six are made that way:

| Name | Value for `--rl-accent` |
| --- | --- |
| Coral | `light-dark(#d93b14, #f15d38)` |
| Amber | `light-dark(#fba307, #fbb136)` |
| Fern, the default | `light-dark(#1d7f3b, #2daf55)` |
| Lake | `light-dark(#226fb3, #489ce9)` |
| Iris | `light-dark(#7043c3, #9f80eb)` |
| Rose | `light-dark(#c2336f, #ea6294)` |

Coral is close to the error colour. If your accent is a red or an orange and errors should stand out more, set `--rl-danger` as well.

With a colour of your own, check that switches, ticks and sliders are visible enough on the light surface, and that the text on the primary button is easy to read. [Accessibility](accessibility.md#known-limits) says what to look for.

## Light and dark

`data-theme` on a region chooses its theme:

| `data-theme` | Result |
| --- | --- |
| not set | Follows the device. A region inside another region takes the theme around it |
| `system` | Follows the device |
| `light`, `dark` | Always this theme |

Following the device works without the script.

For a fixed theme, set `data-theme="light"` or `data-theme="dark"` on the region. `color-scheme` alone is not enough: the colours change, but the light edges still follow the device. If it is set to the other theme, cards, buttons, fields and switches look flat.

```html
<!-- Wrong: the light edges follow the device -->
<main class="rimlit" style="color-scheme: dark">…</main>

<!-- Right -->
<main class="rimlit" data-theme="dark">…</main>
```

To give a property different values in each theme, use the CSS function `light-dark()`:

```css
.rimlit {
  --rl-surface: light-dark(#e2e6ea, #15191d);
}
```

A rule for `.rimlit[data-theme="dark"]` is not enough, because the attribute is missing when the dark theme comes from the device.

The background and the shadows belong together. If you change `--rl-surface` a lot, adjust `--rl-dim` and `--rl-light` too.

### Remember the choice

Rimlit does not store anything. When the theme changes, the region sends the event `rl-themechange`, and you decide where to keep it:

```html
<body class="rimlit">
  <script>
    // Directly after the opening tag, so that the page never flashes in the wrong theme.
    document.body.dataset.theme = localStorage.getItem('theme') ?? 'system';
    document.body.addEventListener('rl-themechange', event => {
      if (event.target === document.body) localStorage.setItem('theme', event.detail.theme);
    });
  </script>
  <button type="button" class="rl-theme" data-rl-theme role="switch" aria-checked="false" aria-label="Dark mode"></button>
</body>
```

The theme switch only knows light and dark. With a [theme rocker](components.md#theme-rocker), people can also go back to the device setting, and the script above remembers that too, as `system`.

## Font

`rimlit.css` loads Inter in two weights, 400 and 600. To use your own font, load `rimlit.no-font.css` instead and name the font:

```css
.rimlit { --rl-font: "Source Sans 3", system-ui, sans-serif; }
```

## Your own styles

Rimlit's rules look like `.rimlit .rl-button`. To override one, use a selector that is at least as specific and comes later:

```css
.rimlit .rl-button.checkout { min-height: 3.5rem; }
```

If you use cascade layers and want your styles to win every time, import Rimlit into a layer:

```css
@import "@rimlit/ui/rimlit.css" layer(rimlit);
```

Unlayered styles then override Rimlit, including general rules such as a reset. Put the reset into an earlier layer.
