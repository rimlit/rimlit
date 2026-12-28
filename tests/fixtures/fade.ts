import { expect, type Page } from '@playwright/test';

/** Every movement stands still at the same moment, so that it can be measured. */
export const freeze = (page: Page, time: number) =>
  page.evaluate(moment => document.getAnimations().forEach(animation => { animation.pause(); animation.currentTime = moment; }), time);
export const finish = (page: Page) => page.evaluate(() => document.getAnimations().forEach(animation => animation.finish()));

/**
 * Chromium shows pictures while a page is blocked, if something still moves on another thread. This changes the
 * theme, blocks the page in the middle of the change, and returns every picture that reached the screen, as PNG
 * in base64. `change` has to end in `rl-themechange`.
 */
export async function picturesWhileBusy(page: Page, change: () => Promise<void>): Promise<string[]> {
  const pictures: string[] = [];
  const browser = await page.context().newCDPSession(page);
  browser.on('Page.screencastFrame', ({ data, sessionId }) => {
    if (data !== pictures.at(-1)) pictures.push(data);
    void browser.send('Page.screencastFrameAck', { sessionId });
  });
  await browser.send('Page.startScreencast', { format: 'png' });
  await expect.poll(() => pictures.length).toBeGreaterThan(0);
  await page.evaluate(() => document.addEventListener('rl-themechange', () => {
    let frames = 0;
    const block = () => {
      if (++frames < 4) return void requestAnimationFrame(block);
      for (const end = performance.now() + 250; performance.now() < end;);
      document.body.dataset.blocked = '';
    };
    requestAnimationFrame(block);
  }));
  await change();
  await expect(page.locator('body')).toHaveAttribute('data-blocked');
  await page.waitForFunction(() => document.getAnimations().length === 0);
  await page.waitForTimeout(100);
  await browser.send('Page.stopScreencast');
  return pictures;
}
