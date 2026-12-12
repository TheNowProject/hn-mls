// @ts-check

// HouseNow tin đăng a Môi giới posts without an NPID. They stay on HouseNow only and never reach
// HNRE; a posting with a linkable NPID is kept in its HNRE case instead (SYNC_HOUSENOW_POSTING).
export const HOUSENOW_POSTINGS_STORAGE_KEY = 'hnre:housenow-postings:2026-12:v1'

// Postings saved while storage denies writes; they last for this tab.
let unsaved = []

/** @returns {{ id: string, content: Record<string, unknown>, postedAt: string }[]} */
export function loadHouseNowPostings() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(HOUSENOW_POSTINGS_STORAGE_KEY) ?? '[]')
    const saved = Array.isArray(stored) ? stored.filter((item) => typeof item?.id === 'string' && item.content) : []
    return [...saved, ...unsaved]
  } catch {
    return unsaved
  }
}

/** Saves a posting and returns its HouseNow listing code. @param {Record<string, unknown>} content */
export function saveHouseNowPosting(content) {
  const postings = loadHouseNowPostings()
  const posting = { id: `HN-LST-8${String(1001 + postings.length).padStart(4, '0')}`, content, postedAt: new Date().toISOString() }
  try {
    window.localStorage.setItem(HOUSENOW_POSTINGS_STORAGE_KEY, JSON.stringify([...postings, posting]))
  } catch {
    unsaved = [...unsaved, posting]
  }
  return posting.id
}

export function clearHouseNowPostings() {
  unsaved = []
  try {
    window.localStorage.removeItem(HOUSENOW_POSTINGS_STORAGE_KEY)
  } catch {
    // Nothing stored.
  }
}
