export const CHAPTERS = [
  {
    id: 'listing',
    label: 'Listing',
    fullLabel: 'Create & activate a listing',
    steps: [
      {
        id: 'listing-add',
        target: 'listing-add',
        instruction: 'Chọn Add New Listing để bắt đầu hồ sơ đăng bán mới.',
      },
      {
        id: 'listing-resolve-tax',
        target: 'listing-resolve-tax',
        instruction: 'Chọn tax record phù hợp để điền trước thông tin Property.',
      },
      {
        id: 'listing-complete-form',
        target: 'listing-complete-form',
        instruction: 'Tiếp tục sau khi kiểm tra Listing Agreement và các trường bắt buộc.',
      },
      {
        id: 'listing-send-sign',
        target: 'listing-send-sign',
        instruction: 'Gửi bộ tài liệu Listing Agreement tới người bán để ký.',
      },
      {
        id: 'listing-submit-active',
        target: 'listing-submit-active',
        instruction: 'Validate dữ liệu rồi submit Listing sang trạng thái Active.',
      },
    ],
  },
  {
    id: 'history',
    label: 'History',
    fullLabel: 'Property & transaction history',
    steps: [
      {
        id: 'history-search',
        target: 'history-search',
        instruction: 'Tìm Property theo địa chỉ để xem các Listing đã tồn tại.',
      },
      {
        id: 'history-open-result',
        target: 'history-open-result',
        instruction: 'Mở Listing đang Active trong danh sách kết quả.',
      },
      {
        id: 'history-open-history',
        target: 'history-open-history',
        instruction: 'Mở tab History sau khi kiểm tra ảnh và thông tin Listing.',
      },
      {
        id: 'history-open-realist',
        target: 'history-open-realist',
        instruction: 'Mở Realist để xem sale, mortgage và foreclosure records.',
      },
    ],
  },
  {
    id: 'cma',
    label: 'CMA',
    fullLabel: 'Comparative market analysis',
    steps: [
      {
        id: 'cma-create-report',
        target: 'cma-create-report',
        instruction: 'Tạo CMA report mới cho Subject Property.',
      },
      {
        id: 'cma-fetch-listings',
        target: 'cma-fetch-listings',
        instruction: 'Tìm các comparable Listing theo proximity và khoảng thời gian.',
      },
      {
        id: 'cma-review-comps',
        target: 'cma-review-comps',
        instruction: 'Tiếp tục sau khi include, exclude và điều chỉnh tập comparable.',
      },
      {
        id: 'cma-publish',
        target: 'cma-publish',
        instruction: 'Publish sau khi chọn các chapter và bố cục báo cáo.',
      },
      {
        id: 'cma-view-live',
        target: 'cma-view-live',
        instruction: 'Mở bản Live để hoàn tất quy trình CMA.',
      },
    ],
  },
]

const FALLBACK_POSITION = Object.freeze({ chapter: 'listing', step: 1 })

export function getChapter(chapterId) {
  return CHAPTERS.find((chapter) => chapter.id === chapterId)
}

export function parseTutorialLocation(search = '') {
  const params = new URLSearchParams(search)
  const chapter = getChapter(params.get('chapter'))
  const step = Number(params.get('step'))

  if (!chapter || !Number.isInteger(step) || step < 1 || step > chapter.steps.length) {
    return { ...FALLBACK_POSITION }
  }

  return { chapter: chapter.id, step }
}

export function buildTutorialSearch(chapterId, step) {
  const chapter = getChapter(chapterId)
  if (!chapter || !Number.isInteger(step) || step < 1 || step > chapter.steps.length) {
    return '?chapter=listing&step=1'
  }

  return `?chapter=${chapter.id}&step=${step}`
}

export function getNextPosition(chapterId, step) {
  const chapterIndex = CHAPTERS.findIndex((chapter) => chapter.id === chapterId)
  if (chapterIndex === -1) return null

  const chapter = CHAPTERS[chapterIndex]
  if (step < chapter.steps.length) return { chapter: chapter.id, step: step + 1 }
  if (chapterIndex < CHAPTERS.length - 1) {
    return { chapter: CHAPTERS[chapterIndex + 1].id, step: 1 }
  }

  return null
}

export function getPreviousPosition(chapterId, step) {
  const chapterIndex = CHAPTERS.findIndex((chapter) => chapter.id === chapterId)
  if (chapterIndex === -1) return null
  if (step > 1) return { chapter: chapterId, step: step - 1 }
  if (chapterIndex > 0) {
    const previousChapter = CHAPTERS[chapterIndex - 1]
    return { chapter: previousChapter.id, step: previousChapter.steps.length }
  }

  return null
}

export function resolveTutorialAction(chapterId, step, actionTarget) {
  const chapter = getChapter(chapterId)
  const stepConfig = chapter?.steps[step - 1]

  if (!stepConfig || actionTarget !== stepConfig.target) return null

  if (step < chapter.steps.length) {
    return {
      completed: false,
      position: { chapter: chapter.id, step: step + 1 },
    }
  }

  return {
    completed: true,
    position: { chapter: chapter.id, step },
  }
}
