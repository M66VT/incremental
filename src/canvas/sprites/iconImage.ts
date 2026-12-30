/** Menu icons as images that a canvas can draw. An icon not decoded yet simply draws nothing. */
const images = new Map<string, HTMLImageElement>();

export function getIconImage(url: string): HTMLImageElement {
  let image = images.get(url);
  if (!image) {
    image = new Image();
    image.src = url;
    images.set(url, image);
  }
  return image;
}
