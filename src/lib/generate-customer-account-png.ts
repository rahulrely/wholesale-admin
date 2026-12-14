export async function generateCustomerAccountPng(
  element: HTMLElement,
): Promise<Blob> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    throw new Error("PNG generation is only available in the browser.");
  }
  if (document.fonts?.ready) await document.fonts.ready;
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  const { toPng } = await import("html-to-image");
  const dataUrl = await toPng(element, {
    pixelRatio: 3,
    backgroundColor: "#ffffff",
    cacheBust: true,
    width: 650,
  });
  const response = await fetch(dataUrl);
  if (!response.ok) throw new Error("The credentials image could not be prepared.");
  return response.blob();
}

export function downloadCustomerAccountPng(blob: Blob, fileName: string) {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.style.position = "fixed";
  anchor.style.left = "-10000px";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}
