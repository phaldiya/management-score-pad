import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const PNG_COLOR_TYPE_OFFSET = 25;
const RGB_WITHOUT_TRANSPARENCY = 2;

describe('home screen icons', () => {
  // iPhones and iPads paint see-through areas black, and Android crops the icon to its own shape.
  it.each(['apple-touch-icon.png', 'pwa-maskable-512x512.png'])('%s has no see-through areas', (icon) => {
    const png = readFileSync(new URL(`../public/${icon}`, import.meta.url));
    expect(png[PNG_COLOR_TYPE_OFFSET]).toBe(RGB_WITHOUT_TRANSPARENCY);
  });
});
