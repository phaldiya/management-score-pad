import { describe, expect, it } from 'vitest';

import { createImagePdf } from './imagePdf.ts';

const JPEG = new Uint8Array([0xff, 0xd8, 0x00, 0x80, 0xfe, 0xff, 0xd9]);
const PAGE = { jpeg: JPEG, pixelWidth: 30, pixelHeight: 60, width: 595, height: 842 };

/** One character per byte, so positions in the text are positions in the file. */
async function readBytes(pdf: Blob) {
  return Buffer.from(await pdf.arrayBuffer()).toString('latin1');
}

describe('createImagePdf', () => {
  it('is a PDF with one page of the requested size', async () => {
    const pdf = createImagePdf(PAGE, 'Scores');
    const file = await readBytes(pdf);
    expect(pdf.type).toBe('application/pdf');
    expect(file.startsWith('%PDF-1.4\n')).toBe(true);
    expect(file.endsWith('%%EOF\n')).toBe(true);
    expect(file).toContain('/Count 1');
    expect(file).toContain('/MediaBox [0 0 595 842]');
    expect(file).toContain('/Width 30 /Height 60');
  });

  it('keeps the picture unchanged', async () => {
    const file = await readBytes(createImagePdf(PAGE, 'Scores'));
    const picture = Buffer.from(JPEG).toString('latin1');
    expect(file).toContain(`/Length ${JPEG.length} >>\nstream\n${picture}\nendstream`);
  });

  it('lists the exact position of every object', async () => {
    const file = await readBytes(createImagePdf(PAGE, 'Scores'));
    const indexStart = Number(file.match(/startxref\n(\d+)/)?.[1]);
    expect(file.slice(indexStart, indexStart + 4)).toBe('xref');

    const offsets = [...file.slice(indexStart).matchAll(/^(\d{10}) 00000 n $/gm)].map((match) => Number(match[1]));
    expect(offsets).toHaveLength(6);
    offsets.forEach((offset, i) => {
      expect(file.slice(offset).startsWith(`${i + 1} 0 obj\n`)).toBe(true);
    });
  });

  it('writes the title so that brackets and other alphabets are safe', async () => {
    const file = await readBytes(createImagePdf(PAGE, 'A) अ'));
    expect(file).toContain('/Title <feff0041002900200905>');
  });
});
