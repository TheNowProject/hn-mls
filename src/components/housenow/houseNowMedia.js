// Photos the Môi giới picked stay in this browser tab only (object URLs); a reload shows the
// HouseNow placeholder cover instead.
const PHOTOS = new Map()

export function rememberPhotos(listingId, photos, video = null) {
  if (listingId) PHOTOS.set(listingId, { photos: photos.map(({ src, name }) => ({ src, name })), video })
}

/** @returns {{ photos: { src: string, name: string }[], video: null | { src: string, name: string } }} */
export function rememberedMedia(listingId) {
  return PHOTOS.get(listingId) ?? { photos: [], video: null }
}
