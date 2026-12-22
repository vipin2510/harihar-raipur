// Read an image file and downscale it to a small JPEG data-URL (demo storage).
export function readPhoto(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const sc = Math.min(1, 360 / Math.max(img.width, img.height));
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.width * sc);
        cv.height = Math.round(img.height * sc);
        cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height);
        resolve(cv.toDataURL('image/jpeg', 0.6));
      };
      img.onerror = () => resolve(null);
      img.src = fr.result as string;
    };
    fr.onerror = () => resolve(null);
    fr.readAsDataURL(file);
  });
}
