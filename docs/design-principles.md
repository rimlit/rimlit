# Design principles

Rimlit should feel like a well-made physical object: calm, precise, pleasant to touch.

## 1. Light explains everything

One soft light shines from the top left. Raised parts are brighter there and cast a shadow to the bottom right. Sunk parts do the opposite. This also holds in right-to-left layouts, because the light does not move when the text direction changes.

On the dark surface, shadows hardly show. Switch thumbs, ticked checkboxes, radio dots, slider thumbs and progress bars are therefore shaded on their face as well, like small domes. The shading stays matte: a shiny spot would make them look like bubbles. A colour field is round only at its edges, in both themes, because its middle has to show exactly the colour that somebody chose.

## 2. Height has meaning

| Height | Used for |
| --- | --- |
| Raised | Things you can press, and cards that hold content |
| Level | Text, links, quiet buttons, rows of a table |
| Sunk | Things you fill in or slide, and buttons that are pressed |

Controls you can feel, information stays quiet. A list of 500 raised rows is hard to read and takes much more space than level ones.

Pressing a button makes it sink. Do not use a shadow only as decoration.

## 3. The rim makes it precise

A fine highlight on the edge separates a surface from its background and keeps soft shadows from looking blurry. It stays one pixel wide at every depth.

Small sunk controls (checkbox, radio button, switch, theme switch, theme rocker, colour field) have it too in the dark theme, on the lower edge where the light would fall. It never runs all around: that would be an outline, not light.

## 4. One surface, one accent

Page, cards and controls share the same surface colour. Light separates them, not colour. The accent colour is for the main action, for things that are switched on, and for the field you are in. If everything is accented, nothing is.

## 5. Motion follows the finger

Movements are short, 0.05 to 0.4 seconds, and answer an action. Pressing reacts at once. Only the status ring and a progress bar without a value keep moving, because they show ongoing activity. All movement stops when the device asks for reduced motion.

When the theme changes, everything fades together, and nothing lights up or changes ahead of the rest. A single wrong frame is enough to disturb the calm.

## 6. Native first

Use the element that the browser already provides and change its look. Add a script only for behaviour the browser lacks.

## 7. Beautiful must not mean unclear

Text is always easy to read, focus is always visible, and state is never shown by colour alone. Where the soft look is not enough for someone, the more-contrast and forced-colours modes take over. Limits are [documented openly](accessibility.md#known-limits).

## 8. Few settings, large effect

Accent, radius and depth change the whole library consistently. A new setting has to earn its place.

## Checking a design

- Does it look right in the light and the dark theme?
- In the normal and the compact size?
- With depth `.35` and `1.45`, and with all six gallery accents?
- With more contrast, and in forced colours?
- At 340 pixels width, with 200 % zoom, and right to left?
- While the theme changes, also on a phone?
- Can you tell what is raised, what is sunk, and what is on?
