// Only listing objects in our photos bucket have paired previews.
export function thumbnail(url: string) {
  return url.includes("/storage/v1/object/public/photos/")
    ? url.replace(/\.jpg$/, ".thumb.jpg")
    : url;
}
