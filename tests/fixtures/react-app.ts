import { createElement as h, useState } from 'react';

/** The markup documented in docs/frameworks.md. */
export function App() {
  const [extra, setExtra] = useState(false);
  // A remembered theme is set on the region before React starts.
  return h('main', { className: 'rimlit', suppressHydrationWarning: true },
    h('nav', { className: 'rl-nav', 'aria-label': 'Main' },
      h('a', { className: 'rl-brand', href: '#top' }, 'Fieldbook'),
      h('button', {
        type: 'button', className: 'rl-burger', 'data-rl-burger': '', 'aria-label': 'Menu',
        'aria-controls': 'links', 'aria-expanded': false,
      }, '='),
      h('div', { className: 'rl-links', id: 'links' }, h('a', { href: '#work' }, 'Work')),
      // The server cannot know the theme of the device, so React is told to accept a difference here.
      h('button', {
        type: 'button', className: 'rl-theme', 'data-rl-theme': '', role: 'switch',
        'aria-checked': false, 'aria-label': 'Dark mode', suppressHydrationWarning: true,
      }),
      // Neither can it know a theme that the browser remembers.
      h('div', { className: 'rl-theme-rocker', role: 'group', 'aria-label': 'Theme' },
        ...(['light', 'dark'] as const).map(theme => h('button', {
          key: theme, type: 'button', 'data-rl-theme': theme, 'aria-pressed': false,
          'aria-label': theme === 'light' ? 'Light' : 'Dark', suppressHydrationWarning: true,
        })))),
    h('div', { className: 'rl-tabs', role: 'tablist', 'aria-label': 'Account' },
      h('button', { type: 'button', role: 'tab', id: 'one', 'aria-controls': 'p1', 'aria-selected': true }, 'One'),
      h('button', { type: 'button', role: 'tab', id: 'two', 'aria-controls': 'p2', 'aria-selected': false, tabIndex: -1 }, 'Two')),
    h('div', { role: 'tabpanel', id: 'p1', 'aria-labelledby': 'one' }, 'First'),
    h('div', { role: 'tabpanel', id: 'p2', 'aria-labelledby': 'two', hidden: true }, 'Second'),
    h('button', { type: 'button', className: 'rl-button', 'data-rl-toggle': '', 'aria-pressed': false }, 'Like'),
    h('button', { type: 'button', className: 'rl-button', onClick: () => setExtra(true) }, 'Add'),
    extra && h('button', { type: 'button', className: 'rl-button', 'data-rl-toggle': '' }, 'Added'));
}
