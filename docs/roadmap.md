# Roadmap

Ideas, not promises. The order may change.

## Components

Rimlit first serves tools and data applications. [Decision record 5](adr/0005-scope-and-browsers.md) explains this and the limits of the script. Each list is in order of priority.

### 0.2.0: show and manage records

The example [Fieldbook](../examples/fieldbook/index.html) grows with this list. A component is finished when it works there with 500 entries, on a phone and with the keyboard alone.

1. **Compact size,** for pages with a lot of data. Controls keep their depth, information such as table rows stays flat
2. **Table:** sticky header, columns of numbers, scrolling on phones
3. **Menu of actions,** for a table row or the account. Later also the base for popovers
4. **Status badges,** such as paid, overdue or draft
5. **Pagination,** and buttons that show the current page
6. **Details of a record, empty state, placeholder while loading**
7. **Page frame with a sidebar** that folds away on phones
8. **Sorting and selecting in a table:** sort buttons and "select all". The application sorts the data

### 0.3.0: filter and refine

1. **Popover,** for example with filters
2. **Segmented control, filter chips, breadcrumb**
3. **Date range** from two linked date fields
4. **Drawer** at the side, based on the dialog
5. **Short message with "Undo", and kinds of alerts**
6. **Form sections, and a tile for a single number**
7. **Tooltip**
8. **Range with two thumbs**

### 0.4.0: richer input

1. **Searchable select,** for lists that are too long for a dropdown
2. **Multi-select,** built on it
3. **File drop area,** based on the file field
4. **Stepper,** which shows the steps of a longer form

### Not planned

- A calendar of our own, until a real project needs it
- Charts, spreadsheet-like grids and rich text editors. Specialised libraries do these better

## Other work

- Tests with people who use assistive technology
- Tests with Vue and Svelte
- A Rimlit design system in Claude, generated from this repository, so that the code stays the only source

## Later packages

Rimlit may grow into a family: `@rimlit/icons`, `@rimlit/themes` and a design tool. When a second package is started, this repository can become a workspace with several packages. [Decision record 1](adr/0001-rimlit-foundation.md) explains why it is not one yet.
