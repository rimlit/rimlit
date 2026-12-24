# 3. Dropdown list and active field

Date: 2026-12-23
Status: accepted 2026-12-23

## Context

The open list of a dropdown had the look of the browser: square, with a blue row. The active field had a strong outline in the text colour, also after a click with the mouse. Both stood out from the soft look.

## Decision

- **The list stays native and is only styled**, with `appearance: base-select`. The browser keeps handling the keyboard, typing, screen readers and forms, and no script is needed.
- **Browsers that cannot style it show their own list.** On 2026-12-23 that is Firefox, and versions before Chrome 135, Edge 135 and Safari 27.
- **Phones and tablets keep the list of the system**, which is made for touch.
- **The active field gets a fine line in the accent colour with a soft glow**, and in the error colour if it is invalid. The line reaches 3:1 with any accent on the default surfaces. A row chosen with the keyboard gets the same line.
- **The strong outline stays** for the more-contrast and forced-colours modes, and for all other controls. Those normally only show it when someone uses the keyboard.

## Alternatives

- **A list built with a script:** it would look the same in every browser. It would also need its own keyboard, screen reader and form handling, more markup, and a different element in every project.
- **Only a glow around the active field:** quieter, but too faint for some people.
- **Only a line, or a grey line:** clear, but without the soft character.

## Consequences

Firefox users see a plainer list. When Firefox supports `appearance: base-select`, it gets the Rimlit look without a change. The tests of the list then need to include it.
