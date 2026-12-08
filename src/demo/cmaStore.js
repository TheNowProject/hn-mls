// @ts-check

// Client-side CMA report storage for the demo, kept apart from the V5 journey state so the
// journey's reset and schema versions do not touch saved reports.
export const CMA_STORAGE_KEY = 'hnre:nctt-reports:2026-12:v1'

/** @returns {any[]} */
export function loadReports() {
  try {
    const value = JSON.parse(window.localStorage.getItem(CMA_STORAGE_KEY) ?? 'null')
    return value?.version === 1 && Array.isArray(value.reports) ? value.reports : []
  } catch {
    return []
  }
}

/** @param {any[]} reports */
export function saveReports(reports) {
  try {
    window.localStorage.setItem(CMA_STORAGE_KEY, JSON.stringify({ version: 1, reports }))
  } catch {
    // The demo stays usable when storage is denied; reports then last for this page only.
  }
}

/** @param {any[]} reports */
export function nextReportId(reports) {
  const max = reports.reduce((highest, { id }) => Math.max(highest, Number(String(id).split('-').at(-1)) || 0), 0)
  return `NCTT-HN-${String(max + 1).padStart(4, '0')}`
}

/** Counts a Live opening of one published version in this browser. */
export function recordLiveView(reportId, version) {
  const reports = loadReports()
  const next = reports.map((report) => (report.id !== reportId ? report : {
    ...report,
    versions: report.versions.map((entry) => (entry.version === version ? { ...entry, liveViews: (entry.liveViews ?? 0) + 1 } : entry)),
  }))
  saveReports(next)
  return next
}
