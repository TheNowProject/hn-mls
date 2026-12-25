import {
  PRIMARY_DECLARATION_PAYLOAD,
  PRIMARY_HOUSENOW_PUBLICATION_PAYLOAD,
  PRIMARY_LISTING_SHARING_PAYLOAD,
  PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
} from '../../demo/v5Data.js'
import { V5_ACTIONS } from '../../demo/v5Journey.js'

export const VMLS_TUTORIAL_ACTIONS = Object.freeze({
  CONTINUE_TO_LAND_REGISTRY_RESULT: 'VMLS_TUTORIAL_CONTINUE_TO_LAND_REGISTRY_RESULT',
  OPEN_PROPERTY_HISTORY: 'VMLS_TUTORIAL_OPEN_PROPERTY_HISTORY',
  COMPLETE: 'VMLS_TUTORIAL_COMPLETE',
})

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    Object.values(value).forEach(deepFreeze)
  }
  return value
}

export const VMLS_TUTORIAL_DOCUMENT = deepFreeze({
  href: '/assets/demos/vmls/hop-dong-chuyen-nhuong-mau.pdf',
  fileName: 'hop-dong-chuyen-nhuong-mau.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 835,
})

export const VMLS_TUTORIAL_DECLARATION_PAYLOAD = deepFreeze({
  ...PRIMARY_DECLARATION_PAYLOAD,
  documents: {
    transferContract: {
      fileName: VMLS_TUTORIAL_DOCUMENT.fileName,
      mimeType: VMLS_TUTORIAL_DOCUMENT.mimeType,
      sizeBytes: VMLS_TUTORIAL_DOCUMENT.sizeBytes,
    },
  },
})

const REPRESENTATION_REQUEST_ACTION = {
  type: V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
  actor: 'agent',
  payload: PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
}

const REPRESENTATION_CONFIRMATION_ACTION = {
  type: V5_ACTIONS.CONFIRM_REPRESENTATION,
  actor: 'seller',
  payload: { accepted: true },
}

const LISTING_SHARING_ACTION = {
  type: V5_ACTIONS.CONFIRM_LISTING_SHARING,
  actor: 'seller',
  payload: PRIMARY_LISTING_SHARING_PAYLOAD,
}

const HOUSENOW_PUBLICATION_ACTION = {
  type: V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW,
  actor: 'agent',
  payload: PRIMARY_HOUSENOW_PUBLICATION_PAYLOAD,
}

const TRANSACTION_DECLARATION_ACTION = {
  type: V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
  actor: 'agent',
  payload: VMLS_TUTORIAL_DECLARATION_PAYLOAD,
}

const EXTERNAL_PROCESSING_ACTION = {
  type: V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING,
  actor: 'vmls',
  payload: {},
}

const BASE_ACTION_PREFIX = [
  REPRESENTATION_REQUEST_ACTION,
  REPRESENTATION_CONFIRMATION_ACTION,
  LISTING_SHARING_ACTION,
  HOUSENOW_PUBLICATION_ACTION,
  TRANSACTION_DECLARATION_ACTION,
]

function prerequisiteActions(baseCount, externalEventCount = 0) {
  return [
    ...BASE_ACTION_PREFIX.slice(0, baseCount),
    ...Array.from({ length: externalEventCount }, () => EXTERNAL_PROCESSING_ACTION),
  ]
}

export const VMLS_TUTORIAL_STEPS = deepFreeze([
  {
    id: 'request-representation',
    step: 1,
    actor: 'agent',
    prerequisiteActions: prerequisiteActions(0),
    screen: 'Môi giới · Thiết lập quyền đại diện',
    target: 'request-seller-confirmation',
    expectedAction: {
      type: V5_ACTIONS.REQUEST_SELLER_CONFIRMATION,
      actor: 'agent',
    },
    annotations: [
      {
        target: 'vmls-request-actor',
        selector: '[data-guide-slot="workspace-heading"] .v5-eyebrow',
        title: 'Tác nhân là Môi giới',
        body: 'Yêu cầu quyền đại diện bắt đầu từ tài khoản Môi giới thuộc Sàn được nhận biết trong hồ sơ.',
      },
      {
        target: 'vmls-request-property',
        selector: '[data-testid="object-npid"]',
        title: 'Bất động sản đã có Mã định danh BĐS',
        body: 'Quyền đại diện được đề nghị cho một Bất động sản đã có định danh; ở thời điểm này chưa có Tin bán hay Mã rao bán.',
      },
      {
        target: 'vmls-request-scope',
        selector: '[data-guide-slot="representation-request-details"]',
        title: 'Phạm vi và thời hạn',
        body: 'Đề nghị ghi rõ phạm vi đại diện cùng ngày hiệu lực và ngày hết hạn để Người bán kiểm tra.',
      },
      {
        target: 'vmls-request-parties',
        selector: '[data-guide-slot="representation-request-parties"]',
        title: 'Các bên trong đề nghị',
        body: 'Người bán, Môi giới và Sàn được nhận biết riêng trước khi yêu cầu được gửi.',
      },
    ],
    cta: {
      mode: 'target',
      selector: '[data-guide-slot="representation-request-cta"]',
      title: 'Gửi yêu cầu đến Người bán',
      body: 'Gửi phạm vi và thời hạn đại diện để Người bán xem xét.',
      next: 'Chuyển sang tài khoản Người bán để xác nhận quyền đại diện.',
    },
  },
  {
    id: 'confirm-representation',
    step: 2,
    actor: 'seller',
    prerequisiteActions: prerequisiteActions(1),
    screen: 'Người bán · Xác nhận quyền đại diện',
    target: 'confirm-representation',
    expectedAction: {
      type: V5_ACTIONS.CONFIRM_REPRESENTATION,
      actor: 'seller',
    },
    gate: {
      target: 'confirm-representation-consent',
      annotationTarget: 'vmls-confirm-review',
      mode: 'target',
      selector: '[data-guide-slot="representation-confirmation-consent"] input',
      title: 'Xác nhận đã kiểm tra thông tin',
      body: 'Tick checkbox để ghi nhận Người bán đã rà soát Bất động sản, Môi giới, phạm vi và thời hạn.',
      next: 'Vòng vàng chuyển sang nút Xác nhận quyền đại diện.',
    },
    annotations: [
      {
        target: 'vmls-confirm-request',
        selector: '[data-guide-slot="representation-confirmation-details"]',
        title: 'Yêu cầu đang chờ xác nhận',
        body: 'Người bán kiểm tra đúng Bất động sản, Môi giới, phạm vi và thời hạn của đề nghị.',
      },
      {
        target: 'vmls-confirm-identity',
        selector: '[data-testid="object-npid"]',
        title: 'Mã định danh BĐS giữ nguyên',
        body: 'Bất động sản đã tồn tại trước yêu cầu; xác nhận quyền đại diện không tạo một Property mới.',
      },
      {
        target: 'vmls-confirm-review',
        selector: '[data-guide-slot="representation-confirmation-consent"] > span',
        title: 'Xác nhận sau khi kiểm tra',
        body: 'Checkbox ghi nhận Người bán đã rà soát các thông tin cốt lõi trước khi chấp thuận.',
      },
      {
        target: 'vmls-confirm-lifecycle',
        selector: '[data-guide-slot="listing-lifecycle"]',
        title: 'Mã rao bán chưa được cấp',
        body: 'Trong trạng thái chờ, HNRE chưa khởi tạo Tin bán; Mã rao bán chỉ xuất hiện sau xác nhận này.',
      },
    ],
    cta: {
      mode: 'target',
      selector: '[data-guide-slot="representation-confirmation-cta"]',
      title: 'Xác nhận quyền đại diện',
      body: 'Chấp thuận đề nghị và cho phép HNRE khởi tạo Tin bán ở trạng thái Đã khởi tạo.',
      next: 'Người bán chọn chính xác những nhóm thông tin được phép chia sẻ.',
    },
  },
  {
    id: 'confirm-listing-sharing',
    step: 3,
    actor: 'seller',
    prerequisiteActions: prerequisiteActions(2),
    screen: 'Người bán · Xác nhận thông tin chia sẻ',
    target: 'confirm-listing-sharing',
    expectedAction: {
      type: V5_ACTIONS.CONFIRM_LISTING_SHARING,
      actor: 'seller',
    },
    gate: {
      target: 'confirm-listing-sharing-consent',
      annotationTarget: 'vmls-sharing-review',
      mode: 'target',
      selector: '[data-guide-slot="listing-sharing-consent"] input',
      title: 'Xác nhận đã kiểm tra phạm vi chia sẻ',
      body: 'Tick checkbox sau khi rà soát đúng các nhóm dữ liệu sẽ được chia sẻ lên HouseNow.',
      next: 'Vòng vàng chuyển sang nút Xác nhận thông tin chia sẻ.',
    },
    annotations: [
      {
        target: 'vmls-sharing-plid',
        selector: '[data-guide-slot="dossier-identities"]',
        title: 'Chuỗi định danh: Mã định danh BĐS → Mã rao bán',
        body: 'Mã định danh BĐS tiếp tục nhận biết Bất động sản; Mã rao bán mới nhận biết Tin bán vừa được khởi tạo và Mã định danh giao dịch vẫn chưa có.',
      },
      {
        target: 'vmls-sharing-listing',
        selector: '[data-guide-slot="listing-created"]',
        title: 'Chưa phát hành ra HouseNow',
        body: 'Khởi tạo Mã rao bán không đồng nghĩa Tin bán đã được công khai hoặc HouseNow đã tiếp nhận.',
      },
      {
        target: 'vmls-sharing-groups',
        selector: '[data-guide-slot="listing-sharing-groups"]',
        title: 'Nhóm dữ liệu được chia sẻ',
        body: 'Định danh, thông tin Bất động sản và thông tin Môi giới là nhóm bắt buộc; giá và nội dung là lựa chọn của Người bán.',
      },
      {
        target: 'vmls-sharing-review',
        selector: '[data-guide-slot="listing-sharing-consent"] > span',
        title: 'Phạm vi công khai có chủ đích',
        body: 'Người bán xác nhận đúng allowlist trước khi Môi giới có thể phát hành Tin bán.',
      },
    ],
    cta: {
      mode: 'target',
      selector: '[data-guide-slot="listing-sharing-cta"]',
      title: 'Xác nhận thông tin chia sẻ',
      body: 'Lưu phạm vi dữ liệu mà Người bán cho phép dùng khi đăng Tin bán.',
      next: 'Quay lại tài khoản Môi giới để phát hành Tin bán lên HouseNow.',
    },
  },
  {
    id: 'publish-listing',
    step: 4,
    actor: 'agent',
    prerequisiteActions: prerequisiteActions(3),
    screen: 'Môi giới · Đăng Tin bán',
    target: 'publish-to-housenow',
    expectedAction: {
      type: V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW,
      actor: 'agent',
    },
    annotations: [
      {
        target: 'vmls-publish-lifecycle',
        selector: '[data-guide-slot="listing-lifecycle"]',
        title: 'Các gate trước phát hành đã hoàn tất',
        body: 'Quyền đại diện, Mã rao bán và phạm vi chia sẻ đều đã được ghi nhận trước thao tác của Môi giới.',
      },
      {
        target: 'vmls-publish-listing',
        selector: '[data-guide-slot="listing-created"]',
        title: 'Tin bán đang chờ phát hành',
        body: 'Tin bán vẫn là record HNRE độc lập và chưa có acknowledgement từ kênh HouseNow.',
      },
      {
        target: 'vmls-publish-sharing',
        selector: '[data-guide-slot="listing-sharing"]',
        title: 'Phạm vi đã được Người bán xác nhận',
        body: 'Môi giới chỉ được phát hành các nhóm dữ liệu nằm trong phạm vi đã chấp thuận.',
      },
      {
        target: 'vmls-publish-channel',
        selector: '[data-guide-slot="listing-publication-details"] > div:nth-child(2)',
        title: 'Kênh nhận là HouseNow',
        body: 'HNRE sẽ ghi acknowledgement và snapshot nguồn riêng, không nhập HouseNow Listing ID với Mã rao bán.',
      },
    ],
    cta: {
      mode: 'target',
      selector: '[data-guide-slot="listing-publication-cta"]',
      title: 'Đăng Tin bán lên HouseNow',
      body: 'Phát hành Tin bán theo phạm vi Người bán đã xác nhận.',
      next: 'Snapshot HouseNow xuất hiện và form khai báo giao dịch được mở.',
    },
  },
  {
    id: 'declare-transaction',
    step: 5,
    actor: 'agent',
    prerequisiteActions: prerequisiteActions(4),
    screen: 'Môi giới · Khai báo giao dịch',
    target: 'submit-transaction-declaration',
    expectedAction: {
      type: V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION,
      actor: 'agent',
    },
    annotations: [
      {
        target: 'vmls-declare-source',
        selector: '[data-guide-slot="listing-housenow-snapshot"]',
        title: 'Tin bán đã khớp HouseNow',
        body: 'Snapshot giữ external Listing ID, phiên bản nguồn và thời điểm HNRE tiếp nhận tách biệt với Mã rao bán.',
      },
      {
        target: 'vmls-declare-identities',
        selector: '[data-guide-slot="dossier-identities"]',
        title: 'Mã định danh giao dịch chưa được cấp',
        body: 'Khai báo tham chiếu đúng Mã định danh BĐS và Mã rao bán; Mã định danh giao dịch chỉ được tạo khi submit giao dịch hợp lệ.',
      },
      {
        target: 'vmls-declare-facts',
        selector: '[data-guide-slot="transaction-declaration-details"]',
        title: 'Thông tin giao dịch đã công chứng',
        body: 'Môi giới khai báo Người mua, giá trị, hợp đồng và văn phòng công chứng chọn theo phường.',
      },
      {
        target: 'vmls-declare-documents',
        selector: '[data-guide-slot="transaction-declaration-documents"] .v5-document-preset > span',
        title: 'Tài liệu giao dịch',
        body: 'Hợp đồng chuyển nhượng đã công chứng là bắt buộc; HNRE chỉ giữ metadata của PDF, không lưu nội dung file.',
      },
    ],
    cta: {
      mode: 'target',
      selector: '[data-guide-slot="transaction-declaration-cta"]',
      title: 'Khai báo và chuyển hồ sơ sang Cổng dịch vụ công quốc gia',
      body: 'Xác nhận khai báo tạo Mã định danh giao dịch cùng hồ sơ bàn giao Cổng dịch vụ công quốc gia trong một chuyển trạng thái.',
      next: 'Vận hành HNRE nhận tiến độ từ Cổng dịch vụ công quốc gia và Cơ quan Thuế.',
    },
  },
  {
    id: 'sync-tax-status',
    step: 6,
    actor: 'vmls',
    prerequisiteActions: prerequisiteActions(5),
    screen: 'Vận hành HNRE · Đồng bộ tiến độ',
    target: 'advance-processing',
    expectedAction: {
      type: V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING,
      actor: 'vmls',
    },
    annotations: [
      {
        target: 'vmls-sync-ptid',
        selector: '[data-guide-slot="dossier-identities"]',
        title: 'Chuỗi Mã định danh BĐS → Mã rao bán → Mã định danh giao dịch',
        body: 'Ba định danh liên kết Bất động sản, Tin bán và Giao dịch nhưng vẫn giữ vai trò riêng trong hồ sơ.',
      },
      {
        target: 'vmls-sync-declaration',
        selector: '[data-guide-slot="transaction-declaration-summary"]',
        title: 'Nguồn khai báo của Môi giới',
        body: 'Khai báo đã chuyển hồ sơ sang Cổng dịch vụ công quốc gia; dữ liệu này vẫn được giữ riêng với từng bản tin trạng thái từ nguồn.',
      },
      {
        target: 'vmls-sync-route',
        selector: '[data-guide-slot="processing-route"]',
        title: 'Tuyến Cổng dịch vụ công quốc gia → Thuế',
        body: 'Hồ sơ đã chuyển sang Cổng dịch vụ công quốc gia; Cơ quan Thuế chỉ mở khi Cổng dịch vụ công quốc gia gửi Phiếu chuyển thông tin ở bước 10.',
      },
      {
        target: 'vmls-sync-next-event',
        selector: '[data-guide-slot="external-sync-next"]',
        title: 'Bản tin tiếp theo',
        body: 'Mỗi lần đồng bộ nhận đúng event kế tiếp trong chuỗi đã cấu hình; người vận hành không chọn tùy ý trạng thái.',
      },
    ],
    cta: {
      mode: 'target',
      selector: '[data-guide-slot="external-sync-cta"]',
      title: 'Đồng bộ tiến độ đến bước 12',
      body: 'Nhận các bước tiếp nhận, niêm yết, gửi Phiếu chuyển sang Thuế và chờ công dân thực hiện nghĩa vụ tài chính.',
      next: 'Tài khoản Người bán nhận thông báo và việc cần thực hiện ngoài HNRE.',
    },
  },
  {
    id: 'seller-financial-obligation',
    step: 7,
    actor: 'seller',
    prerequisiteActions: prerequisiteActions(5, 4),
    screen: 'Người bán · Nghĩa vụ tài chính',
    target: 'seller-tax-next',
    expectedAction: {
      type: VMLS_TUTORIAL_ACTIONS.CONTINUE_TO_LAND_REGISTRY_RESULT,
      actor: 'seller',
    },
    annotations: [
      {
        target: 'vmls-seller-tax-status',
        selector: '[data-guide-slot="processing-tax"]',
        title: 'Thuế yêu cầu thực hiện nghĩa vụ tài chính',
        body: 'Trạng thái đến từ hệ thống nguồn và không khẳng định số tiền hoặc chủ thể chịu từng khoản.',
      },
      {
        target: 'vmls-seller-obligations',
        selector: '[data-guide-slot="processing-obligations"]',
        title: 'Hai nghĩa vụ được theo dõi riêng',
        body: 'Thuế TNCN và lệ phí trước bạ là hai dòng trạng thái độc lập trong hồ sơ.',
      },
      {
        target: 'vmls-seller-notification',
        selector: '[data-testid="role-inbox"] .v5-inbox-grid > div:first-child .v5-inbox-item.is-unread',
        title: 'Thông báo dành riêng cho Người bán',
        body: 'Message cho biết cơ quan Thuế đã phát hành thông báo mà không hiển thị số tiền hay phân bổ trách nhiệm pháp lý.',
      },
      {
        target: 'vmls-seller-work',
        selector: '[data-testid="role-inbox"] .v5-work-item:last-child',
        title: 'Việc cần làm ngoài HNRE',
        body: 'Người bán làm theo hướng dẫn của cơ quan Thuế; mở notification chỉ đánh dấu đã đọc, không tự hoàn tất nghĩa vụ.',
      },
    ],
    cta: {
      mode: 'coachmark',
      selector: '[data-guide-slot="workspace-current-status"]',
      title: 'Tiếp tục đến kết quả sang tên',
      body: 'Sau khi hoàn thành nghĩa vụ tài chính, hồ sơ quay lại VPĐKĐĐ để in GCN và trả kết quả.',
      next: 'Tài khoản Người mua hiển thị kết quả đã sẵn sàng để nhận tại VPĐKĐĐ.',
      actionLabel: 'Tiếp tục xử lý liên cơ quan',
    },
  },
  {
    id: 'buyer-land-registry-result',
    step: 8,
    actor: 'buyer',
    prerequisiteActions: prerequisiteActions(5, 6),
    screen: 'Người mua · Kết quả VPĐKĐĐ',
    target: 'open-property-history',
    expectedAction: {
      type: VMLS_TUTORIAL_ACTIONS.OPEN_PROPERTY_HISTORY,
      actor: 'buyer',
    },
    annotations: [
      {
        target: 'vmls-buyer-transaction',
        selector: '[data-testid="object-ptid"]',
        title: 'Giao dịch đã hoàn thành sang tên',
        body: 'Mã định danh giao dịch đã đi hết chuỗi xử lý và liên kết kết quả với đúng tài khoản Người mua được khai báo.',
      },
      {
        target: 'vmls-buyer-land-status',
        selector: '[data-guide-slot="processing-land-registry"]',
        title: 'VPĐKĐĐ đã hoàn thành xử lý',
        body: 'Trạng thái cho biết thủ tục sang tên đã hoàn thành; đây không phải xác nhận Người mua đã nhận Giấy chứng nhận.',
      },
      {
        target: 'vmls-buyer-timeline',
        selector: '[data-guide-slot="processing-timeline"] > li:last-child',
        title: 'Đủ 17 bước giải quyết hồ sơ',
        body: 'Quy trình đi từ tiếp nhận tại VPĐKĐĐ, qua Thông báo thuế và nghĩa vụ tài chính ở bước 11–12, đến trả kết quả ở bước 17.',
      },
      {
        target: 'vmls-buyer-notification',
        selector: '[data-testid="role-inbox"] .v5-inbox-grid > div:first-child .v5-inbox-item.is-unread',
        title: 'Kết quả đã sẵn sàng',
        body: 'Notification dành riêng cho Người mua hướng dẫn đến VPĐKĐĐ để nhận Giấy chứng nhận.',
      },
      {
        target: 'vmls-buyer-work',
        selector: '[data-testid="role-inbox"] .v5-work-item',
        title: 'Nhận Giấy chứng nhận tại VPĐKĐĐ',
        body: 'Work item nhắc việc nhận kết quả; chưa có hành động xác nhận đã nhận Giấy chứng nhận.',
      },
    ],
    cta: {
      mode: 'target',
      selector: '[data-guide-slot="property-history-tab"]',
      title: 'Mở Lịch sử BĐS',
      body: 'Mở hồ sơ lịch sử gắn với Mã định danh BĐS để xem các lần chuyển nhượng, biện pháp bảo đảm và khoản vay tách biệt với Mã định danh giao dịch hiện tại.',
      next: 'Xem lịch sử Bất động sản và nguồn gốc của từng bản ghi.',
    },
  },
  {
    id: 'buyer-property-history',
    step: 9,
    actor: 'buyer',
    prerequisiteActions: prerequisiteActions(5, 6),
    screen: 'Người mua · Lịch sử Bất động sản',
    workspaceView: 'property-history',
    target: 'buyer-complete',
    expectedAction: {
      type: VMLS_TUTORIAL_ACTIONS.COMPLETE,
      actor: 'buyer',
    },
    annotations: [
      {
        target: 'vmls-history-npid',
        selector: '[data-guide-slot="property-history-npid"]',
        title: 'Lịch sử gắn với Mã định danh BĐS',
        body: 'Các bản ghi mô tả lịch sử của Bất động sản bền vững, không phải lịch sử của một Tin bán, Mã định danh giao dịch hay Closing Record.',
      },
      {
        target: 'vmls-history-transfers',
        selector: '[data-guide-slot="property-history-transfers"] > header',
        title: 'Mua bán và chuyển nhượng',
        body: 'Hai bản ghi dữ liệu lần lượt đại diện cho một mua bán và một chuyển nhượng, với hợp đồng, thời điểm, các bên và tổ chức công chứng riêng.',
      },
      {
        target: 'vmls-history-security',
        selector: '[data-guide-slot="property-history-security-interests"] > header',
        title: 'Biện pháp bảo đảm',
        body: 'Một đăng ký thế chấp đang hiệu lực liên kết tới đúng khoản vay, nhưng vẫn giữ mã nguồn riêng.',
      },
      {
        target: 'vmls-history-loans',
        selector: '[data-guide-slot="property-history-loans"] > header',
        title: 'Khoản vay thế chấp',
        body: 'Một khoản vay thế chấp đang hiệu lực giữ dư nợ, điều khoản, mốc giải ngân và provenance độc lập.',
      },
      {
        target: 'vmls-history-provenance',
        selector: '[data-guide-slot="property-history-provenance"]',
        title: 'Nguồn gốc từng bản ghi',
        body: 'Mỗi record giữ khóa nguồn cùng thời điểm nguồn cập nhật và HNRE tiếp nhận để hành trình dữ liệu có thể truy vết.',
      },
    ],
    cta: {
      mode: 'coachmark',
      selector: '[data-guide-slot="property-history-tab"]',
      title: 'Hoàn tất hành trình HNRE',
      body: 'Người mua đã xem kết quả sang tên và lịch sử Bất động sản trong projection được phép.',
      next: 'Màn hoàn tất tutorial HNRE.',
      actionLabel: 'Hoàn tất hướng dẫn',
    },
  },
])

export const VMLS_TUTORIAL_CHAPTER = deepFreeze({
  id: 'vmls',
  label: 'HNRE',
  fullLabel: 'Hành trình giao dịch HNRE',
  steps: VMLS_TUTORIAL_STEPS,
})

export const VMLS_TUTORIAL_CHAPTERS = Object.freeze([VMLS_TUTORIAL_CHAPTER])
export const VMLS_TUTORIAL_STEP_COUNT = VMLS_TUTORIAL_STEPS.length

function isValidVmlsTutorialStep(step) {
  return Number.isInteger(step) && step >= 1 && step <= VMLS_TUTORIAL_STEP_COUNT
}

export function normalizeVmlsTutorialStep(step) {
  return isValidVmlsTutorialStep(step) ? step : 1
}

export function getVmlsTutorialStep(step) {
  return VMLS_TUTORIAL_STEPS[normalizeVmlsTutorialStep(step) - 1]
}

export function parseVmlsTutorialLocation(search = '') {
  const params = new URLSearchParams(search)
  const entries = [...params.entries()]
  if (entries.length !== 1 || entries[0][0] !== 'step') return { step: 1 }

  const rawStep = entries[0][1]
  if (!/^[1-9]\d*$/.test(rawStep)) return { step: 1 }
  const step = rawStep === null || rawStep.trim() === '' ? Number.NaN : Number(rawStep)
  return { step: normalizeVmlsTutorialStep(step) }
}

export function buildVmlsTutorialSearch(step) {
  return `?step=${normalizeVmlsTutorialStep(step)}`
}

export function getNextVmlsTutorialPosition(step) {
  if (!isValidVmlsTutorialStep(step)) return null
  return step < VMLS_TUTORIAL_STEP_COUNT ? { step: step + 1 } : null
}

export function getPreviousVmlsTutorialPosition(step) {
  if (!isValidVmlsTutorialStep(step)) return null
  return step > 1 ? { step: step - 1 } : null
}

export function isExpectedVmlsTutorialAction(step, action) {
  if (!isValidVmlsTutorialStep(step)) return false
  const expected = getVmlsTutorialStep(step).expectedAction
  return Boolean(
    action
    && action.type === expected.type
    && action.actor === expected.actor,
  )
}

export function resolveVmlsTutorialAction(step, actionTarget) {
  if (!isValidVmlsTutorialStep(step)) return null
  const current = getVmlsTutorialStep(step)
  if (actionTarget !== current.target) return null

  const next = getNextVmlsTutorialPosition(current.step)
  return next
    ? { completed: false, position: next }
    : { completed: true, position: { step: current.step } }
}

export const VMLS_TUTORIAL_EXPECTED_PAYLOADS = deepFreeze({
  [V5_ACTIONS.REQUEST_SELLER_CONFIRMATION]: PRIMARY_REPRESENTATION_REQUEST_PAYLOAD,
  [V5_ACTIONS.CONFIRM_REPRESENTATION]: { accepted: true },
  [V5_ACTIONS.CONFIRM_LISTING_SHARING]: PRIMARY_LISTING_SHARING_PAYLOAD,
  [V5_ACTIONS.PUBLISH_LISTING_TO_HOUSENOW]: PRIMARY_HOUSENOW_PUBLICATION_PAYLOAD,
  [V5_ACTIONS.SUBMIT_TRANSACTION_DECLARATION]: VMLS_TUTORIAL_DECLARATION_PAYLOAD,
  [V5_ACTIONS.ADVANCE_EXTERNAL_PROCESSING]: {},
})
