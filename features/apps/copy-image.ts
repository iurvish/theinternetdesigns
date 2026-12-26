async function toPng(src: string): Promise<Blob> {
  const res = await fetch(src);
  if (!res.ok) throw new Error(`Image ${res.status}`);
  const bitmap = await createImageBitmap(await res.blob());
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("No PNG"))),
      "image/png",
    ),
  );
}

/**
 * Copies as PNG, the only image type every clipboard takes. Safari only allows
 * the write inside the click, so it gets the promise instead of an awaited
 * blob; Firefox refuses promises, hence the retry.
 */
export async function copyImage(src: string): Promise<boolean> {
  if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
    return false;
  }
  const png = toPng(src);
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
    return true;
  } catch {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": await png }),
      ]);
      return true;
    } catch {
      return false;
    }
  }
}
