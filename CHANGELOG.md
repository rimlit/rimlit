# Changelog

Notable changes to `@rimlit/ui`. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and versions follow [Semantic Versioning](https://semver.org/). Before 1.0.0, a minor version may contain breaking changes.

## [0.3.0] - 2026-12-29

### Added

- **A segmented control for choosing one of a few equal options,** such as "Day / Week / Month" or "°C / °F". A raised plate slides to the chosen one. It is made of ordinary radio buttons, so forms and the keyboard work without the script. Use the class `rl-segments`.
- **A theme rocker for system, light and dark.** It works like a light switch with a third position: press the sun or the moon, and press the same side again to follow the device. Use the class `rl-theme-rocker`. The theme switch stays as it is.
- **`data-rl-theme="light"` and `data-rl-theme="dark"`** on a button choose that theme. Without a value, the attribute still switches between the two.

### Changed

- **A fixed theme needs `data-theme`.** If your page only sets `color-scheme` on a region, and the device is set to the other theme, cards, buttons, fields and switches lose their light edges and look flat. The colours stay right. Set `data-theme="light"` or `data-theme="dark"` on the region.
- **Browsers report the colour of a surface as `color(srgb …)`,** no longer as `rgb(…)`. The colour is the same. You only notice it if your own script or test reads `getComputedStyle(…).backgroundColor`.
- **The colour in a colour field no longer looks flat.** Its edges are round like those of a button, softer in the dark theme. The middle still shows exactly the chosen colour. In the dark theme, the lower edge of the hollow around it catches a little light.
- **A few fades take up to a tenth of a second longer:** unticking a checkbox, turning off a switch, and the shadow of the selected tab. Links in the navigation now fade back when the pointer leaves them.

### Fixed

- **Edges no longer light up while the theme changes,** for example on cards, buttons, tabs, fields and switches. In Chrome on phones, surfaces also no longer change before their edges do. At rest, everything looks as before.
- **Everything fades when the theme changes.** Sliders, progress bars, headings, avatars, alerts, ticks and file buttons changed at once, and stood out on a page that was still fading. In Safari, text in wells and in the navigation no longer comes late.

## [0.2.0] - 2026-12-24

### Added

- **A compact size for tools and pages with a lot of data.** Add the class `rl-compact` to the region or to a part of it. Buttons, fields, dropdowns and tabs are then all 36 px high, and text, spacing, corners and shadows follow. On touch screens, controls keep their size. Nothing changes without the class.

### Changed

- **Checkboxes, radio buttons, switches and the theme switch are easier to find in the dark theme.** Their lower edge now catches a little light.
- **Switches, ticked checkboxes, radio buttons, sliders and progress bars look round in the dark theme,** no longer flat. They are a little lighter towards the light and darker away from it. The light theme stays as it was.

### Fixed

- **Text and ticks on some accents of your own could hardly be seen,** for example on `#378b59`. They are now always white or dark, never a mixture of both.
- **Tabs and menu buttons outside a region** are left alone. Their attributes were changed before.
- **Tabs can be reached with the keyboard** after the selected one is disabled or hidden. The first available tab takes over.
- **A click outside a dialog** no longer closes dialogs without the class `rl-dialog`. For the others it respects `closedby`, and an application can prevent it in the event `cancel`, as it can with Escape.

## [0.1.0] - 2026-12-24

The first version.

### Added

- **Surfaces and text:** cards, wells, headings, links, badges, avatars and icons.
- **Actions:** buttons in several weights, toggle buttons and a theme switch.
- **Forms:** text, dropdown, file and colour fields, checkboxes, radio buttons, switches and sliders, with labels and error messages.
- **Navigation:** a navbar that folds on narrow screens, tabs and an accordion.
- **Feedback:** progress bars, a status ring, alerts, dialogs and short messages.
- **Layout:** stacks, rows and grids.
- **Light and dark theme,** following the device or chosen. One accent colour, corner radius and shadow depth change everything.
- **A small optional script** with `init`, `setTheme` and `notify`, as an ES module with types and as a script tag.
- **The Inter font,** with a second stylesheet that leaves it out.

[0.3.0]: https://github.com/rimlit/rimlit/releases/tag/v0.3.0
[0.2.0]: https://github.com/rimlit/rimlit/releases/tag/v0.2.0
[0.1.0]: https://github.com/rimlit/rimlit/releases/tag/v0.1.0
