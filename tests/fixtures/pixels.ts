import type { Locator, Page } from '@playwright/test';

export interface Pixel { x: number; y: number; r: number; g: number; b: number }
interface Area { x: number; y: number; width: number; height: number }

/** Reads what is actually on screen, one entry per CSS pixel, relative to the area. */
export async function pixels(page: Page, area: Area): Promise<Pixel[]> {
  return decode(page, (await page.screenshot({ clip: area, scale: 'css' })).toString('base64'));
}

/** A PNG file in base64 as image data that stays in the page. Large pictures take long to hand over. */
export const raster = (page: Page, image: string) => page.evaluateHandle(async source => {
  const picture = new Image();
  picture.src = `data:image/png;base64,${source}`;
  await picture.decode();
  const canvas = document.createElement('canvas');
  canvas.width = picture.width;
  canvas.height = picture.height;
  const context = canvas.getContext('2d')!;
  context.drawImage(picture, 0, 0);
  return context.getImageData(0, 0, picture.width, picture.height);
}, image);

/** The pixels of a PNG file in base64. */
export async function decode(page: Page, image: string): Promise<Pixel[]> {
  const { width, data } = await (await raster(page, image)).evaluate(picture => ({ width: picture.width, data: [...picture.data] }));
  return Array.from({ length: data.length / 4 }, (_, index) => ({
    x: index % width, y: Math.floor(index / width),
    r: data[index * 4]!, g: data[index * 4 + 1]!, b: data[index * 4 + 2]!,
  }));
}

export async function boxOf(locator: Locator): Promise<Area> {
  const box = (await locator.boundingBox())!;
  return { x: Math.round(box.x), y: Math.round(box.y), width: Math.round(box.width), height: Math.round(box.height) };
}

/**
 * Shows one element alone, starting on a whole pixel. Between two pixels, a one-pixel line is spread
 * over both and looks fainter than it is.
 */
export async function isolate(locator: Locator) {
  await locator.evaluate((element: HTMLElement) => {
    document.querySelectorAll<HTMLElement>('.rimlit *').forEach(other => { other.style.visibility = 'hidden'; });
    Object.assign(element.style, { visibility: 'visible', position: 'fixed', left: '40px', top: '40px' });
  });
  return boxOf(locator);
}

/** For tests of shapes: an accent that no other part of a page has, whatever the default is. */
export const ORANGE = '<style>.rimlit { --rl-accent: #ff5935; --rl-on-accent: #281713; }</style>';
export const isOrange = ({ r, g, b }: Pixel) => r > 200 && g < 130 && b < 100;
export const isDarkInk = ({ r, g, b }: Pixel) => r + g + b < 300;
export const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Any CSS colour as the browser paints it. */
export const painted = (page: Page, selector: string, property: string, pseudo?: string) => page.locator(selector).first().evaluate((element, [name, part]) => {
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  canvas.fillStyle = getComputedStyle(element, part).getPropertyValue(name!);
  canvas.fillRect(0, 0, 1, 1);
  const [r, g, b] = canvas.getImageData(0, 0, 1, 1).data;
  return { r: r!, g: g!, b: b! };
}, [property, pseudo]);

/** WCAG contrast ratio. */
export function contrast(a: Omit<Pixel, 'x' | 'y'>, b: Omit<Pixel, 'x' | 'y'>): number {
  const luminance = (colour: Omit<Pixel, 'x' | 'y'>) => {
    const [r, g, blue] = [colour.r, colour.g, colour.b].map(value => {
      const channel = value / 255;
      return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return .2126 * r + .7152 * g + .0722 * blue;
  };
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + .05) / (dark + .05);
}
