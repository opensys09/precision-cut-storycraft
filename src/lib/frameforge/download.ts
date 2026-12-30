function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function deliverJson(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const file = new File([blob], filename, { type: blob.type });
  const canShare = typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] });
  if (canShare && matchMedia("(pointer: coarse)").matches) {
    void navigator.share({ files: [file], title: filename }).catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "AbortError") return;
      downloadBlob(blob, filename);
    });
    return;
  }
  downloadBlob(blob, filename);
}
