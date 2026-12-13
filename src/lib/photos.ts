import { supabase } from "@/lib/supabase";

function encode(
  image: ImageBitmap | HTMLImageElement,
  side: number,
  quality: number,
) {
  const scale = Math.min(1, side / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("encode"))),
      "image/jpeg",
      quality,
    ),
  );
}

async function resize(file: File) {
  const url = URL.createObjectURL(file);
  let image: ImageBitmap | HTMLImageElement | undefined;
  try {
    try {
      image = await createImageBitmap(file);
    } catch {
      const img = new Image();
      img.src = url;
      await img.decode();
      image = img;
    }
    return await Promise.all([
      encode(image, 1600, 0.82),
      encode(image, 480, 0.74),
    ]);
  } finally {
    URL.revokeObjectURL(url);
    if (image && "close" in image) image.close();
  }
}

export async function uploadPhotos(
  files: File[],
  owner: string | null,
): Promise<string[]> {
  const uploaded: string[] = [];
  if (!supabase || !owner) return uploaded;
  const bucket = supabase.storage.from("photos");
  for (const file of files) {
    try {
      const [full, small] = await resize(file);
      const path = owner + "/" + crypto.randomUUID();
      const options = {
        contentType: "image/jpeg",
        cacheControl: "31536000",
        upsert: false,
      };
      const preview = await bucket.upload(path + ".thumb.jpg", small, options);
      if (preview.error) continue;
      const result = await bucket.upload(path + ".jpg", full, options);
      if (!result.error)
        uploaded.push(bucket.getPublicUrl(path + ".jpg").data.publicUrl);
    } catch {
      /* The form reports partial uploads and preserves successful files. */
    }
  }
  return uploaded;
}
