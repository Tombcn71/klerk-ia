const SIZE = 192;

/** Cuts the middle square out of a picture and shrinks it in the browser. Returns a JPEG data URL, or null if it is not a picture. */
export async function smallPhoto(file: File): Promise<string | null> {
  const image = await createImageBitmap(file).catch(() => null);
  if (!image) return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const side = Math.min(image.width, image.height);
  ctx.fillStyle = "#fff"; // JPEG has no transparency
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}
