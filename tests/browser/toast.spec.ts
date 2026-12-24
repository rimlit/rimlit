import { expect, test, type Page } from '@playwright/test';
import { mount } from '../fixtures/mount.js';

/** Mounts a page whose timers only move when the test says so. */
async function mountWithStoppedClock(page: Page, html = ''): Promise<void> {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00') });
  await mount(page, html);
  await page.clock.pauseAt(new Date('2026-01-01T01:00:00'));
}

test('shows a message as a status and hides it again', async ({ page }) => {
  await mountWithStoppedClock(page);
  await page.evaluate(() => window.Rimlit.notify(document.body, 'Saved'));
  await expect(page.getByRole('status')).toHaveText('');
  await page.clock.runFor(50);
  await expect(page.getByRole('status')).toHaveText('Saved');
  await expect(page.getByRole('status')).toHaveAttribute('data-visible', '');
  await page.clock.runFor(3500);
  await expect(page.getByRole('status')).toHaveText('');
  await expect(page.getByRole('status')).not.toHaveAttribute('data-visible');
});

test('a second message replaces the first and gets its full time', async ({ page }) => {
  await mountWithStoppedClock(page);
  await page.evaluate(() => window.Rimlit.notify(document.body, 'First'));
  await page.clock.runFor(2500);
  await page.evaluate(() => window.Rimlit.notify(document.body, 'Second'));
  await page.clock.runFor(2500);
  await expect(page.getByRole('status')).toHaveText(['Second']);
});

test('a message is shown as text, never as markup', async ({ page }) => {
  await mount(page, '');
  await page.evaluate(() => window.Rimlit.notify(document.body, '<b>Bold</b>'));
  await expect(page.getByRole('status')).toHaveText('<b>Bold</b>');
});

const DIALOG = `
  <dialog class="rl-dialog" id="outer" aria-label="Outer">Outer
    <dialog class="rl-dialog" id="inner" aria-label="Inner">Inner</dialog>
  </dialog>`;

/** True if the toast is what a person sees at its own centre. */
const isOnTop = (page: Page) => page.locator('.rl-toast').evaluate(toast => {
  const { left, top, width, height } = toast.getBoundingClientRect();
  (toast as HTMLElement).style.pointerEvents = 'auto';
  const hit = document.elementFromPoint(left + width / 2, top + height / 2);
  (toast as HTMLElement).style.pointerEvents = '';
  return hit === toast;
});

test.describe('while a dialog is open', () => {
  test.beforeEach(async ({ page }) => {
    await mountWithStoppedClock(page, DIALOG);
    await page.evaluate(() => (document.querySelector('#outer') as HTMLDialogElement).showModal());
  });

  test('the message is on top and can be read by screen readers', async ({ page }) => {
    await page.evaluate(() => window.Rimlit.notify(document.body, 'Saved'));
    await page.clock.runFor(500);
    // Role queries skip content that a modal dialog makes inert.
    await expect(page.getByRole('dialog').getByRole('status')).toHaveText('Saved');
    expect(await isOnTop(page)).toBe(true);
  });

  test('the message appears above the innermost of two dialogs', async ({ page }) => {
    await page.evaluate(() => {
      (document.querySelector('#inner') as HTMLDialogElement).showModal();
      window.Rimlit.notify(document.body, 'Saved');
    });
    await page.clock.runFor(500);
    await expect(page.locator('#inner .rl-toast')).toHaveText('Saved');
    expect(await isOnTop(page)).toBe(true);
  });

  test('the message stays when the dialog closes', async ({ page }) => {
    await page.evaluate(() => window.Rimlit.notify(document.body, 'Saved'));
    await page.clock.runFor(500);
    await page.evaluate(() => (document.querySelector('#outer') as HTMLDialogElement).close());
    await expect(page.getByRole('status')).toHaveText(['Saved']);
    await expect(page.locator('.rl-toast')).toBeVisible();
    await page.clock.runFor(3500);
    await expect(page.getByRole('status')).toHaveText(['']);
  });

  test('a message sent by the button that closes the dialog is shown', async ({ page }) => {
    await page.evaluate(() => {
      window.Rimlit.notify(document.body, 'Applied');
      (document.querySelector('#outer') as HTMLDialogElement).close();
    });
    await page.clock.runFor(500);
    await expect(page.getByRole('status')).toHaveText(['Applied']);
    await expect(page.locator('.rl-toast')).toBeVisible();
  });

  test('messages before, during and after a dialog use one element', async ({ page }) => {
    await page.evaluate(() => {
      const dialog = document.querySelector('#outer') as HTMLDialogElement;
      window.Rimlit.notify(document.body, 'During');
      dialog.close();
      window.Rimlit.notify(document.body, 'After');
      dialog.showModal();
      window.Rimlit.notify(document.body, 'Again');
    });
    await page.clock.runFor(500);
    await expect(page.locator('.rl-toast')).toHaveText(['Again']);
    expect(await isOnTop(page)).toBe(true);
  });

  test('a message still shows if the application removes the dialog', async ({ page }) => {
    await page.evaluate(() => {
      window.Rimlit.notify(document.body, 'First');
      document.querySelector('#outer')!.remove();
      window.Rimlit.notify(document.body, 'Second');
    });
    await page.clock.runFor(500);
    await expect(page.getByRole('status')).toHaveText(['Second']);
  });
});

test('a visible message moves in front of a dialog that opens', async ({ page }) => {
  await mountWithStoppedClock(page, DIALOG);
  await page.evaluate(() => window.Rimlit.notify(document.body, 'Saved'));
  await page.clock.runFor(500);
  await page.evaluate(() => (document.querySelector('#outer') as HTMLDialogElement).showModal());
  await expect(page.locator('#outer .rl-toast')).toHaveText('Saved');
  expect(await isOnTop(page)).toBe(true);
});

for (const next of ['Second', 'First']) {
  test(`a new message never leaves an empty pill (First, then ${next})`, async ({ page }) => {
    await mountWithStoppedClock(page);
    await page.evaluate(() => window.Rimlit.notify(document.body, 'First'));
    await page.clock.runFor(500);
    const texts = await page.evaluate(message => {
      const toast = document.querySelector('.rl-toast')!;
      const before = toast.textContent;
      window.Rimlit.notify(document.body, message);
      return [before, toast.textContent];
    }, next);
    // Screen readers only announce text that differs from before.
    expect(texts[1]).not.toBe(texts[0]);
    expect(texts[1]!.trim()).toBe(next);
  });
}
