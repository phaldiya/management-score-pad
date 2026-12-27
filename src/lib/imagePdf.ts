interface JpegPage {
  jpeg: Uint8Array<ArrayBuffer>;
  pixelWidth: number;
  pixelHeight: number;
  /** Page size in points, 72 to the inch. */
  width: number;
  height: number;
}

/** PDF strings are only plain text in Latin letters, so any title is written as UTF-16 in hex. */
function pdfText(text: string): string {
  const units = Array.from({ length: text.length }, (_, i) => text.charCodeAt(i).toString(16).padStart(4, '0'));
  return `<feff${units.join('')}>`;
}

/** Wraps one picture in a one-page PDF. A picture keeps names in every alphabet, which PDF's built-in fonts can't. */
export function createImagePdf(page: JpegPage, title: string): Blob {
  const encoder = new TextEncoder();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const offsets: number[] = [];
  let length = 0;

  const write = (part: string | Uint8Array<ArrayBuffer>) => {
    const bytes = typeof part === 'string' ? encoder.encode(part) : part;
    parts.push(bytes);
    length += bytes.length;
  };
  const writeObject = (...body: (string | Uint8Array<ArrayBuffer>)[]) => {
    offsets.push(length);
    write(`${offsets.length} 0 obj\n`);
    body.forEach(write);
    write('\nendobj\n');
  };

  const { jpeg, pixelWidth, pixelHeight, width, height } = page;
  const drawPicture = `q ${width} 0 0 ${height} 0 0 cm /Picture Do Q`;

  write('%PDF-1.4\n');
  writeObject('<< /Type /Catalog /Pages 2 0 R >>');
  writeObject('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  writeObject(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}]`,
    ' /Resources << /XObject << /Picture 5 0 R >> >> /Contents 4 0 R >>',
  );
  writeObject(`<< /Length ${drawPicture.length} >>\nstream\n${drawPicture}\nendstream`);
  writeObject(
    `<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight}`,
    ` /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
    jpeg,
    '\nendstream',
  );
  writeObject(`<< /Title ${pdfText(title)} >>`);

  const indexStart = length;
  write(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n`);
  for (const offset of offsets) write(`${String(offset).padStart(10, '0')} 00000 n \n`);
  write(`trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${indexStart}\n%%EOF\n`);

  return new Blob(parts, { type: 'application/pdf' });
}
