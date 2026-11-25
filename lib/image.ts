// Shrinks an uploaded photo and turns it into text (a data URL) so it fits in localStorage.
// Phone photos can be 5 MB+; this makes them around 50–150 KB.
export function fileToDataUrl(file: File, maxSize = 700): Promise<string> {
  return new Promise((resolve, reject) => {
    // Stop early if the file isn't a picture (e.g. a PDF)
    if (!file.type.startsWith("image/")) return reject(new Error("Please choose an image file."));
    // Step 1: read the file
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Couldn't read that file."));
    reader.onload = () => {
      // Step 2: load it as an image
      const img = new window.Image();
      img.onerror = () => reject(new Error("Couldn't open that image."));
      img.onload = () => {
        // Step 3: shrink so the longest side is at most maxSize pixels
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d")!;
        // White background (for transparent PNGs, since JPEG has no transparency)
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        // Step 4: save as a JPEG data URL (78% quality)
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      // Start step 2 by giving the image the file we just read
      img.src = reader.result as string;
    };
    // Start step 1
    reader.readAsDataURL(file);
  });
}
