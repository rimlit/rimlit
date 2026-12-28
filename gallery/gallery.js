/* Gallery-only controls. Never needed in consuming projects. */
(() => {
  'use strict';
  const root = document.body;
  const $ = selector => document.querySelector(selector);
  const samples = [...document.querySelectorAll('.example')];
  const search = $('#search');

  for (const card of samples) {
    // Capture original markup before anyone edits the live controls.
    const html = [...card.querySelectorAll('[data-example]')].map(({ innerHTML }) => {
      const indent = Math.min(...innerHTML.match(/^ +(?=\S)/gm).map(spaces => spaces.length));
      return innerHTML.replace(new RegExp(`^ {${indent}}`, 'gm'), '').trim();
    }).join('\n\n');
    const js = document.getElementById('demo-' + card.id)?.textContent.trim();
    const source = js ? html + '\n\n<script>\n' + js + '\n</' + 'script>' : html;
    const title = card.querySelector('h2').textContent;
    card.querySelector('.inspect').addEventListener('click', () => {
      $('#source-title').textContent = title;
      $('#sample-code code').textContent = source;
      $('#sample-code').scrollTop = 0;
    });
  }

  function filter() {
    const words = search.value.trim().toLowerCase().split(/\s+/);
    let count = 0;
    for (const card of samples) {
      const searchable = (card.querySelector('h2').textContent + ' ' + card.dataset.keywords).toLowerCase();
      card.hidden = !words.every(word => searchable.includes(word));
      if (!card.hidden) count++;
    }
    $('#empty').hidden = count !== 0;
  }
  search.addEventListener('input', filter);
  $('#clear').addEventListener('click', () => {
    search.value = '';
    filter();
    search.focus();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey ||
        event.target.closest('input,select,textarea,[contenteditable]') ||
        document.querySelector('dialog[open]') || $('#library').hidden) return;
    event.preventDefault();
    search.focus();
  });
  $('.mast .rl-brand').addEventListener('click', event => {
    // With a modifier key the link opens elsewhere, as every link does.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // The brand leads back to the start: all components, from the top.
    event.preventDefault();
    $('#tab-library').click();
    search.value = '';
    filter();
    window.scrollTo(0, 0);
  });
  // In a project, the page itself says which link is the current one.
  $('#nav-links').addEventListener('click', event => {
    const link = event.target.closest('a:not(.rl-button)');
    if (!link) return;
    for (const other of $('#nav-links').querySelectorAll('a')) other.removeAttribute('aria-current');
    link.setAttribute('aria-current', 'page');
  });
  $('#navbar').addEventListener('click', event => { if (event.target.closest('a')) event.preventDefault(); });

  async function copy(button) {
    const target = document.getElementById(button.dataset.copy);
    const text = target.textContent;
    const original = button.innerHTML;
    if (button.dataset.busy) return;
    button.dataset.busy = 'true';
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(text);
      button.textContent = 'Copied';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(target);
      selection.removeAllRanges();
      selection.addRange(range);
      let copied = false;
      try { copied = document.execCommand('copy'); } catch {}
      if (copied) selection.removeAllRanges();
      button.textContent = copied ? 'Copied' : 'Selected · Ctrl/Cmd+C';
    }
    setTimeout(() => {
      button.innerHTML = original;
      delete button.dataset.busy;
    }, 1900);
  }
  document.querySelectorAll('[data-copy]').forEach(button =>
    button.addEventListener('click', () => copy(button)));

  const round = $('#round');
  const depth = $('#depth');
  const compact = $('#compact');
  const custom = $('#custom-accent');
  const chosen = () => $('input[name="accent"]:checked');
  const hasCustom = () => custom.style.getPropertyValue('--swatch') !== '';

  // A colour input only takes #rrggbb.
  const hexOf = element => '#' + getComputedStyle(element).backgroundColor.match(/\d+/g).slice(0, 3)
    .map(part => Number(part).toString(16).padStart(2, '0')).join('');

  function useCustom() {
    if (chosen()) chosen().checked = false;
    custom.style.setProperty('--swatch', custom.value);
  }

  function customize() {
    const accent = chosen()?.value ?? custom.value;
    const radius = Number(round.value) / 16 + 'rem';
    const amount = Number(depth.value) / 100;
    $('#round-val').value = round.value + ' px';
    $('#depth-val').value = depth.value + '%';
    root.style.setProperty('--rl-accent', accent);
    root.style.setProperty('--rl-radius', radius);
    root.style.setProperty('--rl-depth', amount);
    $('.sample').classList.toggle('rl-compact', compact.checked);
    $('#theme-code code').textContent = [
      '.rimlit {', '  --rl-accent: ' + accent + ';',
      '  --rl-radius: ' + radius + ';', '  --rl-depth: ' + amount + ';', '}',
      ...compact.checked ? ['/* Compact size: add the class rl-compact to the region, or to a part of it. */'] : []
    ].join('\n');
  }
  custom.addEventListener('input', useCustom);
  custom.addEventListener('click', () => {
    // The first choice starts from the current accent. Later, a click brings the custom colour back.
    if (!hasCustom()) custom.value = hexOf(chosen());
    else { useCustom(); customize(); }
  });
  $('.edit-controls').addEventListener('input', customize);
  $('#reset-theme').addEventListener('click', () => {
    round.value = round.defaultValue;
    depth.value = depth.defaultValue;
    compact.checked = false;
    for (const choice of document.querySelectorAll('input[name="accent"]')) choice.checked = choice.defaultChecked;
    custom.style.removeProperty('--swatch');
    customize();
  });
  customize();
  filter();
})();
