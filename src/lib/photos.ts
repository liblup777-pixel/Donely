import { isSupabaseConfigured, supabase } from "@/lib/supabase";

const MAX_SIDE = 1600;
const QUALITY = 0.82;
const BUCKET = "photos";

/**
 * Downscale a photo in the browser before uploading. A 4–8 MB phone picture
 * becomes a few hundred kilobytes, which keeps listings fast and the storage
 * bucket small.
 */
async function compress(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) return file;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", QUALITY)
    );
    return blob ?? file;
  } catch {
    return file;
  }
}

function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("read_failed"));
    reader.onerror = () => reject(reader.error ?? new Error("read_failed"));
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads photos to Supabase Storage and returns public URLs.
 * If storage is unavailable the file is inlined as a data URL so posting an ad
 * never silently loses the picture.
 */
export async function uploadPhotos(
  files: File[],
  ownerId: string | null
): Promise<string[]> {
  const urls: string[] = [];

  for (const file of files) {
    const blob = await compress(file);

    if (isSupabaseConfigured && supabase && ownerId) {
      const ext = blob.type === "image/png" ? "png" : "jpg";
      const path = `${ownerId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
        contentType: blob.type || "image/jpeg",
        cacheControl: "31536000",
        upsert: false,
      });

      if (!error) {
        const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
        if (data.publicUrl) {
          urls.push(data.publicUrl);
          continue;
        }
      }
    }

    try {
      urls.push(await fileToDataUrl(blob));
    } catch {
      // skip an unreadable file
    }
  }

  return urls;
}
