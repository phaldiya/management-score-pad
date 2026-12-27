export function bitsFor(maxValue: number): number {
  return maxValue.toString(2).length;
}

export class BitWriter {
  private readonly bits: number[] = [];

  write(value: number, width: number): void {
    if (!Number.isInteger(value) || value < 0 || value >= 2 ** width) {
      throw new RangeError(`${value} does not fit in ${width} bits`);
    }
    for (let shift = width - 1; shift >= 0; shift--) {
      this.bits.push((value >> shift) & 1);
    }
  }

  toBytes(): Uint8Array {
    const bytes = new Uint8Array(Math.ceil(this.bits.length / 8));
    this.bits.forEach((bit, i) => {
      bytes[i >> 3] |= bit << (7 - (i & 7));
    });
    return bytes;
  }
}

export class BitReader {
  private position = 0;
  private readonly bytes: Uint8Array;

  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
  }

  read(width: number): number {
    if (this.position + width > this.bytes.length * 8) {
      throw new RangeError('Unexpected end of data');
    }
    let value = 0;
    for (let i = 0; i < width; i++, this.position++) {
      value = (value << 1) | ((this.bytes[this.position >> 3] >> (7 - (this.position & 7))) & 1);
    }
    return value;
  }
}
