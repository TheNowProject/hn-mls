export const CHAPTERS = [
  {
    id: 'listing',
    label: 'Listing',
    fullLabel: 'Create & activate a listing',
    steps: [
      {
        id: 'listing-add',
        target: 'listing-add',
        screen: 'Matrix · My Listings',
        annotations: [
          {
            target: 'listing-dashboard-scope',
            title: 'My Listings',
            body: 'Không gian làm việc tập hợp các Listing do môi giới này phụ trách.',
          },
          {
            target: 'listing-dashboard-inventory',
            title: 'Danh sách Listing',
            body: 'Mỗi dòng là một market offering có MLS #, trạng thái và giá; Listing không đồng nghĩa với Property.',
          },
          {
            target: 'listing-dashboard-watch',
            title: 'News & Market Watch',
            body: 'Các tín hiệu vận hành và biến động thị trường giúp môi giới nhận ra việc cần chú ý.',
          },
        ],
        cta: {
          title: 'Tạo Listing mới',
          body: 'Add Listing khởi tạo một market offering mới cho Property.',
          next: 'Màn chọn loại Residential và nguồn Property/tax record.',
        },
      },
      {
        id: 'listing-resolve-tax',
        target: 'listing-resolve-tax',
        screen: 'Matrix · Add a New Property',
        annotations: [
          {
            target: 'listing-tax-source',
            title: 'Nguồn khởi tạo',
            body: 'Có thể lấy dữ liệu từ Listing cũ, Realist Tax hoặc bắt đầu trống; màn này đang dùng Realist Tax.',
          },
          {
            target: 'listing-property-type',
            title: 'Loại Property',
            body: 'Residential quyết định bộ trường và quy tắc nhập của form tiếp theo.',
          },
          {
            target: 'listing-tax-criteria',
            title: 'Tiêu chí Tax Search',
            body: 'County kết hợp với Tax ID, địa chỉ hoặc họ chủ sở hữu để tìm Property candidate.',
          },
          {
            target: 'listing-tax-candidate',
            title: 'Property candidate',
            body: 'Địa chỉ đã khớp chính xác với record tại Tarrant County và sẵn sàng để prefill.',
          },
        ],
        cta: {
          title: 'Đối chiếu Property',
          body: 'Resolve Tax Record dùng candidate này để điền trước dữ liệu.',
          next: 'Form Residential gồm Property, Listing Agreement và các trường Listing.',
        },
      },
      {
        id: 'listing-complete-form',
        target: 'listing-complete-form',
        screen: 'Matrix · Residential Listing Input',
        annotations: [
          {
            target: 'listing-form-sections',
            title: 'Các nhóm dữ liệu',
            body: 'Form chia dữ liệu thành Property Info, Location, Rooms, Financial, Agent/Office, Status và các nhóm liên quan.',
          },
          {
            target: 'listing-form-property',
            title: 'Thông tin Property',
            body: 'Loại tài sản và địa chỉ mô tả tài sản bền vững, tách khỏi một lần chào bán.',
          },
          {
            target: 'listing-form-agreement',
            title: 'Listing Agreement',
            body: 'Cơ sở đại diện gồm loại thỏa thuận, Seller và thời hạn; đây không phải bản thân Listing.',
          },
          {
            target: 'listing-form-readiness',
            title: 'Độ đầy đủ của hồ sơ',
            body: 'Nguồn Property và 24/24 trường bắt buộc đã sẵn sàng; bước còn lại là chữ ký Seller.',
          },
        ],
        cta: {
          title: 'Chuyển sang ký điện tử',
          body: 'Continue to e-sign chuyển bộ dữ liệu đã rà soát sang quy trình ký.',
          next: 'Remine mở Listing Agreement và danh sách người nhận.',
        },
      },
      {
        id: 'listing-send-sign',
        target: 'listing-send-sign',
        screen: 'Remine · Send for signatures',
        annotations: [
          {
            target: 'listing-sign-status',
            title: 'Gói tài liệu sẵn sàng',
            body: 'Listing Agreement của Property này đang ở trạng thái Ready to send.',
          },
          {
            target: 'listing-sign-document',
            title: 'Bản Listing Agreement',
            body: 'Bản xem trước ghi Seller, Broker, Property và giá niêm yết trước khi ký.',
          },
          {
            target: 'listing-sign-seller',
            title: 'Người cần ký',
            body: 'Seller nhận secure link và là người phải ký Listing Agreement.',
          },
          {
            target: 'listing-sign-agent',
            title: 'Người nhận bản sao',
            body: 'Listing agent nhận bản sao hoàn tất; họ không thay Seller ký.',
          },
        ],
        cta: {
          title: 'Gửi yêu cầu ký',
          body: 'Send for signature gửi secure link cho Seller.',
          next: 'Matrix mở lại Listing đã ký để kiểm tra validation.',
        },
      },
      {
        id: 'listing-submit-active',
        target: 'listing-submit-active',
        screen: 'Matrix · Status & Validation',
        annotations: [
          {
            target: 'listing-active-status',
            title: 'Trạng thái dự kiến: Active',
            body: 'Active nghĩa là Listing đã vượt quy tắc nhập và sẵn sàng hiển thị trong phạm vi được phép.',
          },
          {
            target: 'listing-active-summary',
            title: 'Listing sắp phát hành',
            body: 'Tóm tắt Property, giá và đặc điểm của market offering chuẩn bị kích hoạt.',
          },
          {
            target: 'listing-active-validation',
            title: 'Validation successful',
            body: 'Matrix đã kiểm tra identity, trường bắt buộc, chữ ký, ảnh và public remarks.',
          },
          {
            target: 'listing-active-agent',
            title: 'Người chịu trách nhiệm',
            body: 'Listing agent và brokerage chịu trách nhiệm cho Listing này.',
          },
        ],
        cta: {
          title: 'Kích hoạt Listing',
          body: 'Submit Active chuyển Listing sang trạng thái Active.',
          next: 'Màn hoàn tất Listing, sau đó có thể sang Property History.',
        },
      },
    ],
  },
  {
    id: 'history',
    label: 'History',
    fullLabel: 'Property & transaction history',
    completion: {
      mode: 'next-chapter',
      notice: 'History complete',
    },
    steps: [
      {
        id: 'history-search',
        target: 'history-search',
        screen: 'Matrix · Global Search',
        annotations: [
          {
            target: 'history-search-scope',
            title: 'Matrix Global Search',
            body: 'Tìm đồng thời theo địa chỉ đầy đủ, MLS # hoặc shorthand ngay trên thanh chung của Matrix.',
          },
          {
            target: 'history-search-address',
            title: 'Địa chỉ cần tra cứu',
            body: 'Một địa chỉ đầy đủ xác định Property cần tra cứu mà không phải tách riêng từng trường.',
          },
          {
            target: 'history-search-filters',
            title: 'Phạm vi kết quả',
            body: 'Residential · All giữ mọi trạng thái để không bỏ sót các Listing cũ.',
          },
          {
            target: 'history-search-saved',
            title: 'Recent Searches',
            body: 'Matrix cho phép mở lại những truy vấn gần đây từ ngay cạnh ô tìm kiếm.',
          },
        ],
        cta: {
          title: 'Tìm theo địa chỉ',
          body: 'Search address chạy truy vấn cho Property này.',
          next: 'Bảng bốn MLS records — các Listing khác nhau gắn với cùng Property.',
        },
      },
      {
        id: 'history-open-result',
        target: 'history-open-result',
        screen: 'Matrix · Search Results',
        annotations: [
          {
            target: 'history-results-view',
            title: 'Chế độ hiển thị',
            body: 'Có thể chuyển giữa Criteria, Map và Results; hiện đang xem bảng Results.',
          },
          {
            target: 'history-results-count',
            title: 'Số lượng và display',
            body: '1–4 of 4 là số record; Agent Single Line là dạng bảng đang dùng.',
          },
          {
            target: 'history-results-columns',
            title: 'Cấu trúc kết quả',
            body: 'Mỗi dòng có MLS #, trạng thái, địa chỉ, ngày, đặc điểm và giá của một Listing.',
          },
          {
            target: 'history-results-active',
            title: 'Listing hiện tại',
            body: 'Record mới nhất đang Active; các record còn lại là những lần Closed hoặc Expired trước đó.',
          },
        ],
        cta: {
          title: 'Mở Listing Active',
          body: 'Chọn địa chỉ ở dòng Active để mở record hiện tại.',
          next: 'Agent Full detail với Photos và các tab Listing, Tax, History.',
        },
      },
      {
        id: 'history-open-history',
        target: 'history-open-history',
        screen: 'Matrix · Listing Detail / Photos',
        annotations: [
          {
            target: 'history-detail-property',
            title: 'Property đang xem',
            body: 'Địa chỉ là context chung để đối chiếu Listing, Tax, Photos và History.',
          },
          {
            target: 'history-detail-photos-tab',
            title: 'Photos đang mở',
            body: 'Projection hiện tại là ảnh của Listing đang xem.',
          },
          {
            target: 'history-detail-listing',
            title: 'Listing hiện tại',
            body: 'MLS #, Active và list price thuộc Listing đang mở, không phải lịch sử toàn Property.',
          },
          {
            target: 'history-detail-gallery',
            title: 'Bộ ảnh Listing',
            body: 'Mười ảnh hỗ trợ kiểm tra Listing hiện tại trước khi chuyển sang lịch sử.',
          },
        ],
        cta: {
          title: 'Mở History',
          body: 'Tab History chuyển từ ảnh sang chuỗi Listing theo thời gian.',
          next: 'Matrix History với các Listing events của Property.',
        },
      },
      {
        id: 'history-open-public-records',
        target: 'history-open-public-records',
        screen: 'Matrix · Property History / MLS Records',
        annotations: [
          {
            target: 'history-matrix-tab',
            title: 'History đang mở',
            body: 'Matrix đang hiển thị lịch sử của Property thay cho ảnh hoặc dữ liệu Tax.',
          },
          {
            target: 'history-matrix-current',
            title: 'Listing hiện tại',
            body: 'Dải này giữ MLS #, trạng thái và giá của Listing đang được dùng làm điểm vào.',
          },
          {
            target: 'history-matrix-records',
            title: 'Listing History from MLS',
            body: 'Mỗi MLS record giữ riêng chuỗi status, giá và DOM; lần đăng lại không ghi đè Listing cũ.',
          },
          {
            target: 'history-matrix-public-preview',
            title: 'Public Records',
            body: 'Sale, mortgage và foreclosure records nằm tiếp bên dưới, tách khỏi Listing history.',
          },
        ],
        cta: {
          title: 'Mở Public Records',
          body: 'Sale History from Public Records đưa bạn đến các record cấp Property.',
          next: 'Sale, mortgage và foreclosure history trong cùng màn Matrix.',
        },
      },
      {
        id: 'history-open-cma',
        target: 'history-open-cma',
        screen: 'Matrix · Property History / Public Records',
        annotations: [
          {
            target: 'history-public-sale',
            title: 'Sale History',
            body: 'Các lần chuyển nhượng từ public record được trình bày riêng với lịch sử Listing trong MLS.',
          },
          {
            target: 'history-public-mortgage',
            title: 'Mortgage History',
            body: 'RESALE gắn với lần mua; REFI là khoản tái cấp vốn độc lập và không đồng nghĩa có giao dịch bán.',
          },
          {
            target: 'history-public-foreclosure',
            title: 'Foreclosure History',
            body: 'Hồ sơ foreclosure trong lịch sử đã kết thúc; đây không phải cảnh báo đang còn hiệu lực.',
          },
          {
            target: 'history-public-source',
            title: 'Nguồn public record',
            body: 'Nguồn và ngày cập nhật giúp phân biệt dữ liệu cấp Property với Listing do môi giới nhập.',
          },
        ],
        cta: {
          title: 'Tạo CMA từ Property này',
          body: 'CMA trong action bar bắt đầu phân tích so sánh cho Property đang xem.',
          next: 'Cloud CMA · Recent Reports để tạo comparative market analysis.',
        },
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
        screen: 'Cloud CMA · Recent Reports',
        annotations: [
          {
            target: 'cma-product-nav',
            title: 'Điều hướng Cloud CMA',
            body: 'Thanh này chuyển giữa CMA, Buyer Tour, Property report và các dạng presentation khác.',
          },
          {
            target: 'cma-recent-report',
            title: 'Recent Reports',
            body: 'Mỗi thẻ là một report đã tạo, kèm địa chỉ, nguồn Matrix, lượt xem và lối vào PDF hoặc Live.',
          },
        ],
        cta: {
          title: 'Tạo CMA mới',
          body: 'Create New Report bắt đầu một comparative market analysis mới.',
          next: 'Criteria · Create CMA Report để thiết lập Subject Property.',
        },
      },
      {
        id: 'cma-fetch-listings',
        target: 'cma-fetch-listings',
        screen: 'Cloud CMA · Criteria',
        annotations: [
          {
            target: 'cma-criteria-progress',
            title: 'Tiến trình CMA',
            body: 'Criteria là bước đầu; tiếp theo là review Listings, Customize và Publish.',
          },
          {
            target: 'cma-subject-property',
            title: 'Subject Property',
            body: 'Đây là Property cần phân tích; địa chỉ, giá, đặc điểm và người nhận tạo ngữ cảnh cho report.',
          },
          {
            target: 'cma-exact-listings',
            title: 'Exact Listings',
            body: 'Nhập MLS number khi môi giới đã có sẵn các Listing muốn dùng làm comparable.',
          },
          {
            target: 'cma-quick-search',
            title: 'Quick Search',
            body: 'Hệ thống tìm theo số lượng, bán kính và thời gian; môi giới vẫn review từng comparable.',
          },
        ],
        cta: {
          title: 'Tìm comparable',
          body: 'Fetch Listings lấy các Listing theo tiêu chí đã chọn.',
          next: 'Review Comparable Listings với map, include/exclude và adjustments.',
        },
      },
      {
        id: 'cma-review-comps',
        target: 'cma-review-comps',
        screen: 'Cloud CMA · Comparable Listings',
        annotations: [
          {
            target: 'cma-listings-progress',
            title: 'Bước Listings',
            body: 'Criteria đã hoàn tất; màn này dùng để review và chốt tập comparable.',
          },
          {
            target: 'cma-comparable-map',
            title: 'Bản đồ comparable',
            body: 'Ngôi sao là Subject Property; các pin còn lại thể hiện vị trí và giá để kiểm tra proximity.',
          },
          {
            target: 'cma-comparable-row',
            title: 'Comparable Listing',
            body: 'Mỗi dòng cho biết ảnh, trạng thái, giá, inclusion và adjustment để môi giới quyết định giữ hay loại.',
          },
          {
            target: 'cma-comparable-summary',
            title: 'Tóm tắt tập comp',
            body: 'Khu vực này tổng hợp trạng thái, low–median–average–high và số Listing included hoặc excluded.',
          },
        ],
        cta: {
          title: 'Chốt tập comparable',
          body: 'Continue xác nhận tập comparable đã được review.',
          next: 'Customize CMA để chọn theme, chapter và thứ tự page.',
        },
      },
      {
        id: 'cma-publish',
        target: 'cma-publish',
        screen: 'Cloud CMA · Customize',
        annotations: [
          {
            target: 'cma-customize-progress',
            title: 'Bước Customize',
            body: 'Criteria và Listings đã hoàn tất; giờ cấu hình cách report được trình bày.',
          },
          {
            target: 'cma-report-theme',
            title: 'Theme báo cáo',
            body: 'Chọn phong cách trình bày, cover và font; report hiện dùng Modern Slate.',
          },
          {
            target: 'cma-page-library',
            title: 'Page Library',
            body: 'Kho nội dung bổ sung gồm các trang về Agent, Analysis và Closing.',
          },
          {
            target: 'cma-selected-pages',
            title: 'Selected pages',
            body: 'Đây là các trang sẽ xuất bản và thứ tự xuất hiện trong presentation.',
          },
        ],
        cta: {
          title: 'Xuất bản CMA',
          body: 'Publish dựng report từ Subject Property, comparable và bố cục đã chọn.',
          next: 'Publish CMA với report ở trạng thái sẵn sàng chia sẻ.',
        },
      },
      {
        id: 'cma-view-live',
        target: 'cma-view-live',
        screen: 'Cloud CMA · Publish',
        annotations: [
          {
            target: 'cma-publish-progress',
            title: 'Bước Publish',
            body: 'Ba bước chuẩn bị đã hoàn tất; đây là trạng thái đầu ra cuối cùng của CMA.',
          },
          {
            target: 'cma-report-ready',
            title: 'Report ready',
            body: 'Report đã được dựng từ Subject Property, comparable và cấu hình presentation.',
          },
          {
            target: 'cma-sharing-options',
            title: 'Kênh chia sẻ',
            body: 'Môi giới có thể gửi email hoặc sao chép link PDF và Live cho khách hàng.',
          },
          {
            target: 'cma-report-preview',
            title: 'Bản xem trước',
            body: 'Kiểm tra cover, suggested range và thống kê giá trước khi mở bản Live.',
          },
        ],
        cta: {
          title: 'Mở CMA Live',
          body: 'View Live mở đầu ra trực tuyến dành cho khách hàng.',
          next: 'Màn hoàn tất chapter CMA.',
        },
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

  if (chapter.completion?.mode === 'next-chapter') {
    const position = getNextPosition(chapter.id, step)
    if (position) {
      return {
        completed: false,
        position,
        notice: chapter.completion.notice,
      }
    }
  }

  return {
    completed: true,
    position: { chapter: chapter.id, step },
  }
}
