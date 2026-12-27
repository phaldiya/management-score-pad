/** Touch devices get the share sheet. Computers download, because their share menus are rarely what people expect. */
export function canShareFiles(type: string): boolean {
  if (typeof navigator.canShare !== 'function' || !window.matchMedia('(pointer: coarse)').matches) return false;
  return navigator.canShare({ files: [new File([], `file.${type.split('/')[1]}`, { type })] });
}

function downloadFile(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.download = file.name;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function shareOrDownload(content: Blob, fileName: string): Promise<void> {
  const file = new File([content], fileName, { type: content.type });
  if (canShareFiles(file.type)) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      const closedByPlayer = error instanceof DOMException && error.name === 'AbortError';
      if (closedByPlayer) return;
    }
  }
  downloadFile(file);
}

export function todayForFileName(): string {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
}
