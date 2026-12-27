/** Touch devices get the share sheet. Computers download, because their share menus are rarely what people expect. */
export function canShareImages(): boolean {
  if (typeof navigator.canShare !== 'function' || !window.matchMedia('(pointer: coarse)').matches) return false;
  return navigator.canShare({ files: [new File([], 'image.png', { type: 'image/png' })] });
}

function downloadImage(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.download = file.name;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function shareOrDownloadImage(image: Blob, fileName: string): Promise<void> {
  const file = new File([image], fileName, { type: image.type });
  if (canShareImages()) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      const closedByPlayer = error instanceof DOMException && error.name === 'AbortError';
      if (closedByPlayer) return;
    }
  }
  downloadImage(file);
}
