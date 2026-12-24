# 2. Accent and error colours

Date: 2026-12-23
Status: accepted 2026-12-23

## Context

The first six accents were not chosen deliberately. Coral, the default, had almost the same hue as the error colour. All six stayed below a contrast of 3:1 on the light surface, and their strength and brightness varied.

## Decision

- **Six new accents:** Coral, Amber, Fern, Lake, Iris and Rose. Each is a pair: deeper in the light theme, brighter in the dark one. The values are in [Theming](../theming.md#choose-an-accent).
- **Fern is the default.** It reaches 4:1 on the light and 6:1 on the dark surface, needs no special treatment, and is far from the error colour.
- **Amber stays bright.** On the light surface it only gets the soft lower edge that the primary button has. It reaches 1.6:1 there, which is a [documented limit](../accessibility.md#known-limits). The more-contrast mode makes it darker.
- **Text on the accent is chosen automatically**, white or dark. With a deep default in the light theme, a project that only sets a light accent would otherwise get white text on it.
- **The error colour is a warm red** with about the same brightness as Fern. It reaches at least 4.5:1 as text in both themes. It is close to Coral, which only matters in projects that use Coral: errors also have a border and a message, and `--rl-danger` can be changed.

## Alternatives

- **A darker colour for bright marks:** an amber with enough contrast on the light surface is brown.
- **A thin, dark line around bright marks:** it had enough contrast, but looked like a fault.
- **Small dark dots on bright marks:** they looked like eyes.
- **A crimson error colour, further from Coral:** it looked pink next to Fern in the dark theme, and too dark and cool in the light one.
- **Amber as the default:** it fits the name, but would make the known limit part of the first impression.

## Consequences

Green can be read as "success". Applications should show success with an icon or text as well, as they should with errors.
