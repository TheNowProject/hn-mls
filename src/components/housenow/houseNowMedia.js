import { useEffect, useSyncExternalStore } from 'react'

// Photos and the video the Môi giới uploads on HouseNow, keyed by HouseNow listing code. The files
// are kept in IndexedDB so the same photos show on HouseNow and HNRE after reloads and sign-ins;
// the cache holds object URLs for this tab.
const DB_NAME = 'hnre:housenow-media:2026-12'
const STORE = 'media'
const EMPTY = Object.freeze({ photos: [], video: null })
const cache = new Map()
const loading = new Set()
const listeners = new Set()
let dbPromise = null

function notify() {
  for (const listener of listeners) listener()
}

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1)
      request.onupgradeneeded = () => request.result.createObjectStore(STORE)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    dbPromise.catch(() => { dbPromise = null })
  }
  return dbPromise
}

async function run(mode, operation) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const request = operation(db.transaction(STORE, mode).objectStore(STORE))
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

/** Keeps the listing's media: `photos` and `video` carry the picked `file` alongside its object URL. */
export function rememberPhotos(listingId, photos, video = null) {
  if (!listingId) return
  cache.set(listingId, {
    photos: photos.map(({ src, name }) => ({ src, name })),
    video: video ? { src: video.src, name: video.name } : null,
  })
  notify()
  const record = {
    photos: photos.filter(({ file }) => file).map(({ name, file }) => ({ name, file })),
    video: video?.file ? { name: video.name, file: video.file } : null,
  }
  run('readwrite', (store) => store.put(record, listingId)).catch(() => {
    // Without IndexedDB the media stays in this tab only.
  })
}

async function load(listingId) {
  loading.add(listingId)
  try {
    const record = await run('readonly', (store) => store.get(listingId))
    if (record && !cache.has(listingId)) {
      cache.set(listingId, {
        photos: record.photos.map(({ name, file }) => ({ name, src: URL.createObjectURL(file) })),
        video: record.video ? { name: record.video.name, src: URL.createObjectURL(record.video.file) } : null,
      })
      notify()
    }
  } catch {
    // No stored media: the listing shows HouseNow's placeholder cover.
  } finally {
    loading.delete(listingId)
  }
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** @returns {{ photos: { src: string, name: string }[], video: null | { src: string, name: string } }} */
export function useListingMedia(listingId) {
  const media = useSyncExternalStore(subscribe, () => cache.get(listingId) ?? EMPTY, () => EMPTY)
  useEffect(() => {
    if (listingId && !cache.has(listingId) && !loading.has(listingId) && typeof indexedDB !== 'undefined') load(listingId)
  }, [listingId])
  return media
}

export function clearListingMedia() {
  cache.clear()
  notify()
  run('readwrite', (store) => store.clear()).catch(() => {})
}
