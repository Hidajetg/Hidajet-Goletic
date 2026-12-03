/**
 * Take ownership of files while the Android/iOS picker still grants read access.
 * Store independent File objects, not short-lived content:// provider references.
 * HEIC/HEIF photographs are converted to portable JPEGs for every upload surface.
 */
export async function capturePickedFiles(
  selection: FileList | File[] | null | undefined,
): Promise<{files: File[]; errors: string[]}> {
  const originals = Array.from(selection ?? []);
  const files: File[] = [];
  const errors: string[] = [];
  for (const original of originals) {
    try {
      const bytes = await original.arrayBuffer();
      if (!bytes.byteLength) throw new Error("Empty file");
      const readable = new File([bytes], original.name, {
        type: original.type, lastModified: original.lastModified,
      });
      const header = new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 12));
      const brand = String.fromCharCode(...header.slice(8, 12));
      const iso = String.fromCharCode(...header.slice(4, 8)) === "ftyp";
      let heic = /\.hei[cf]$/i.test(readable.name) || /^image\/hei[cf](?:-sequence)?$/i.test(readable.type);
      if (!heic && iso && brand !== "avif" && brand !== "avis") {
        const { isHeic } = await import("heic-to");
        heic = await isHeic(readable);
      }
      const tiff = (header[0] === 0x49 && header[1] === 0x49 && header[2] === 42 && header[3] === 0) ||
        (header[0] === 0x4d && header[1] === 0x4d && header[2] === 0 && header[3] === 42);
      if (heic) {
        const { heicTo } = await import("heic-to");
        const output = await heicTo({blob: readable, type:"image/jpeg", quality:0.9});
        if (!output.size) throw new Error("HEIC conversion returned no image");
        files.push(new File([output], readable.name.replace(/\.[^.]+$/, "")+".jpg", {
          type:"image/jpeg", lastModified: readable.lastModified,
        }));
      } else if (tiff || /\.tiff?$/i.test(readable.name) || /^image\/tiff/i.test(readable.type)) {
        const utif = await import("utif");
        const pages = utif.decode(bytes);
        const dimension = (tag: unknown) => Array.isArray(tag) || ArrayBuffer.isView(tag) ? Number((tag as ArrayLike<number>)[0]) : Number(tag);
        const page = pages.find(item => dimension(item.t256) > 0 && dimension(item.t257) > 0);
        if (!page) throw new Error("TIFF contains no readable image");
        const width = dimension(page.t256), height = dimension(page.t257);
        if (width * height > 60_000_000) throw new Error("TIFF image too large");
        utif.decodeImage(bytes, page);
        const canvas = document.createElement("canvas");
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("TIFF conversion unavailable");
        const image = ctx.createImageData(width, height);
        image.data.set(utif.toRGBA8(page));
        ctx.putImageData(image, 0, 0);
        const output = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b?.size ? resolve(b) : reject(new Error("TIFF conversion failed")), "image/png"));
        canvas.width = canvas.height = 0;
        files.push(new File([output], readable.name.replace(/\.[^.]+$/, "")+".png", {type:"image/png", lastModified:readable.lastModified}));
      } else {
        files.push(readable);
      }
    } catch (error) {
      errors.push(original.name + ": " + (error instanceof Error ? error.message : String(error)));
    }
  }
  return {files,errors};
}

export async function capturePickedFile(
  selection: FileList | File[] | null | undefined,
): Promise<File | null> {
  const result = await capturePickedFiles(selection);
  if (result.errors.length) throw new Error(result.errors.join("\n"));
  return result.files[0] ?? null;
}
