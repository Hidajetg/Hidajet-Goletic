// Optimize only images embedded in the print sheets, not stored originals.
let printing = false;

async function decodeImage(image: HTMLImageElement) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      image.decode(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Image loading timed out")), 15000);
      }),
    ]);
  } finally { if (timer !== undefined) clearTimeout(timer); }
}

async function makePrintImage(source: string, limit: number, preserveAlpha: boolean) {
  // Loading a fresh CORS-enabled image allows drawing storage URLs on canvas.
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = source;
  await decodeImage(image);
  if (!image.naturalWidth || !image.naturalHeight) throw new Error("Invalid image");
  const scale = Math.min(1, limit / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = canvas.getContext("2d", { alpha: preserveAlpha });
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.imageSmoothingQuality = "high";
  if (!preserveAlpha) {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const output = preserveAlpha ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", 0.8);
  canvas.width = 1;
  canvas.height = 1;
  return output;
}

export async function printOptimizedRegiebericht(title: string, lang?: string) {
  if (printing) return;
  printing = true;
  const previousTitle = document.title;
  const changed: { image: HTMLImageElement; original: string }[] = [];
  let restored = false;
  const restore = () => {
    if (restored) return;
    restored = true;
    window.removeEventListener("afterprint", restore);
    for (const {image, original} of changed) image.src = original;
    document.title = previousTitle;
    printing = false;
  };
  try {
    const images = Array.from(document.querySelectorAll<HTMLImageElement>(".print-sheet img"));
    const cache = new Map<string, string>();
    for (const image of images) {
      // Existing optional decoration may be hidden by its error handler.
      if (getComputedStyle(image).display === "none") continue;
      const isPhoto = /^Foto(?:beilage)?\s/i.test(image.alt);
      const isLogo = image.alt === "Stone Boutique";
      try { await decodeImage(image); } catch (error) {
        if (!isPhoto && getComputedStyle(image).display === "none") continue;
        throw error;
      }
      const original = image.getAttribute("src") || image.src;
      const source = image.currentSrc || image.src;
      const limit = isPhoto ? 1600 : isLogo ? 500 : 1100;
      const key = source + ":" + limit + ":" + isPhoto;
      let optimized = cache.get(key);
      if (!optimized) {
        optimized = await makePrintImage(source, limit, !isPhoto);
        cache.set(key, optimized);
      }
      changed.push({image, original});
      image.src = optimized;
      await decodeImage(image);
    }
    document.title = title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-").replace(/\s+/g, " ").trim();
    window.addEventListener("afterprint", restore, { once: true });
    window.print();
  } catch (error) {
    restore();
    console.error("Regiebericht print preparation failed", error);
    const messages: Record<string,string> = {
      ba:"Priprema PDF-a nije uspjela. Provjeri jesu li sve fotografije učitane i pokušaj ponovo.",
      de:"PDF-Vorbereitung fehlgeschlagen. Prüfe, ob alle Fotos geladen sind, und versuche es erneut.",
      cz:"Příprava PDF se nezdařila. Zkontrolujte načtení fotografií a zkuste to znovu.",
      uz:"PDF tayyorlanmadi. Rasmlar yuklanganini tekshiring va qayta urinib ko‘ring.",
      en:"Could not prepare the PDF. Check that all photos have loaded and try again."
    };
    alert(messages[lang || "de"] || messages.de);
  }
}
