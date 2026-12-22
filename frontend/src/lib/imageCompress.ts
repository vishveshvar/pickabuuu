// Compress an image File down to ~target bytes by iteratively shrinking & lowering quality.
export async function compressImage(file: File, targetBytes = 800 * 1024, maxDim = 1600): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Not an image");
  const bitmap = await createImageBitmap(file);
  let { width, height } = bitmap;
  const ratio = Math.min(1, maxDim / Math.max(width, height));
  width = Math.round(width * ratio);
  height = Math.round(height * ratio);

  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, width, height);

  let quality = 0.9;
  let blob: Blob = await new Promise((res) => canvas.toBlob((b) => res(b!), "image/jpeg", quality));
  while (blob.size > targetBytes && quality > 0.4) {
    quality -= 0.1;
    blob = await new Promise((res) => canvas.toBlob((b) => res(b!), "image/jpeg", quality));
  }
  // Final downscale pass if still over
  if (blob.size > targetBytes) {
    const c2 = document.createElement("canvas");
    c2.width = Math.round(width * 0.75);
    c2.height = Math.round(height * 0.75);
    c2.getContext("2d")!.drawImage(canvas, 0, 0, c2.width, c2.height);
    blob = await new Promise((res) => c2.toBlob((b) => res(b!), "image/jpeg", 0.7));
  }
  return blob;
}
