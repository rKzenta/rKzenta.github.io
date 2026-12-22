const images = new Map<string, Promise<HTMLImageElement>>();

/** The picture at `src`, loaded once for everyone who asks. One that fails is forgotten, so the next ask tries again. */
export function loadImage(src: string) {
  let p = images.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => {
        images.delete(src);
        reject(new Error(`cannot load ${src}`));
      };
      img.src = src;
    });
    images.set(src, p);
  }
  return p;
}
