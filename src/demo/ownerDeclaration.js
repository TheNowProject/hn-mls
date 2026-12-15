// @ts-check

// Khai báo giao dịch của Người bán from an external signal. A notary office declaring a transaction
// on the 357 system, or a transfer result from the land registration office (VPĐKĐĐ), arrives for a
// property that never had a Tin bán on HNRE. The signal only notifies the seller and prefills the
// form: HNRE holds no declared transaction until the seller confirms and submits one.
// Both sources are simulated in the browser; there is no live 357 or VPĐKĐĐ connection, and both
// signals arrive preloaded so the seller can start without Vận hành syncing them first.

export const OWNER_DECLARATION_STORAGE_KEY = 'hnre:owner-declarations:2026-12:v3'

export const DECLARATION_STATUS = Object.freeze({
  pending: 'Chờ khai báo',
  declared: 'Đã khai báo',
  disputed: 'Đã phản hồi sai thông tin',
})

export const OWNER_DECLARATION_ACTIONS = Object.freeze({
  MARK_READ: 'MARK_READ',
  SUBMIT_DECLARATION: 'SUBMIT_DECLARATION',
  REPORT_MISMATCH: 'REPORT_MISMATCH',
  RESET: 'RESET',
})

/** The seller account each signal is addressed to: the transferor, not the new owner. */
const SELLER_USERNAME = 'nguoiban'

export const TRANSACTION_SIGNALS = Object.freeze([
  {
    id: 'TH-357-HN-0701',
    source: 'vpcc357',
    sourceLabel: 'Đồng bộ từ Hệ thống thông tin về Nhà ở và Thị trường BĐS',
    scenario: 'Tình huống A',
    scenarioTitle: 'VPCC đã khai báo giao dịch',
    sourceRecordId: 'GD-HN-2026-111701',
    sourceOrganization: 'Văn phòng công chứng Hoàng Mai',
    sourceDate: '2026-11-17',
    sourceDateLabel: 'Ngày công chứng',
    sellerUsername: SELLER_USERNAME,
    property: {
      id: 'NPID-HN-10701',
      label: 'Nhà riêng 4 tầng ngõ 105 Tân Mai',
      type: 'Nhà riêng',
      address: 'Số 18 ngõ 105 Tân Mai, phường Tương Mai, Hà Nội',
      area: '42 m²',
    },
    prefill: {
      transactionDate: '2026-11-17',
      transactionValue: 6_850_000_000,
      buyerName: 'Lê Minh Khôi',
    },
    notification: {
      title: 'Có giao dịch cần xác nhận',
      action: 'Xác nhận và khai giao dịch',
    },
  },
  {
    id: 'TH-VPDK-HN-0702',
    source: 'vpdkdd',
    sourceLabel: 'Kết quả sang tên từ VPĐKĐĐ',
    scenario: 'Tình huống B',
    scenarioTitle: 'Có kết quả sang tên từ VPĐKĐĐ',
    sourceRecordId: 'VPDK-HN-2026-112404',
    sourceOrganization: 'Văn phòng đăng ký đất đai Hà Nội – Chi nhánh Cầu Giấy',
    sourceDate: '2026-11-24',
    sourceDateLabel: 'Ngày trả kết quả sang tên',
    sellerUsername: SELLER_USERNAME,
    property: {
      id: 'NPID-HN-10702',
      label: 'Căn hộ 12A08 tòa N02 Dịch Vọng',
      type: 'Căn hộ chung cư',
      address: 'Căn 12A08 tòa N02, phố Trần Quý Kiên, phường Cầu Giấy, Hà Nội',
      area: '86 m²',
    },
    // The registration result names the new owner but not the price or the contract date.
    prefill: {
      buyerName: 'Đặng Thu Phương',
    },
    notification: {
      title: 'Kết quả sang tên cần khai giao dịch',
      action: 'Khai thông tin giao dịch',
    },
  },
].map((signal) => Object.freeze(signal)))

/** Brokers with an HNRE membership the seller can pick. Phone numbers stay masked. */
export const HNRE_BROKERS = Object.freeze([
  { id: 'HV-MG-0208', name: 'Phạm Quang Minh', phone: '09•• ••• 208', brokerage: 'Sàn giao dịch bất động sản Hưng Thịnh Phát' },
  { id: 'HV-MG-0315', name: 'Lê Thu Trang', phone: '09•• ••• 315', brokerage: 'Sàn bất động sản Thăng Long Home' },
  { id: 'HV-MG-0427', name: 'Hoàng Đức Anh', phone: '08•• ••• 427', brokerage: 'Môi giới độc lập' },
].map((broker) => Object.freeze(broker)))

/** @param {string} id */
export function signalById(id) {
  return TRANSACTION_SIGNALS.find((signal) => signal.id === id) ?? null
}

// When each preloaded signal reached HNRE: the morning after its source record.
const PRELOADED_AT = Object.freeze({
  'TH-357-HN-0701': '2026-11-18T02:15:00.000Z',
  'TH-VPDK-HN-0702': '2026-11-25T03:40:00.000Z',
})

/** The starting state, and the state a reset returns to: both invitations waiting, unread. */
export function createOwnerDeclarationState() {
  return {
    version: 1,
    signals: Object.fromEntries(TRANSACTION_SIGNALS.map((signal) => [
      signal.id,
      { status: DECLARATION_STATUS.pending, receivedAt: PRELOADED_AT[signal.id], readAt: null, declaration: null, feedback: null },
    ])),
  }
}

/** Whether nothing has happened since the starting state, so a reset would change nothing. */
export function isInitialOwnerDeclarationState(state) {
  return JSON.stringify(state) === JSON.stringify(createOwnerDeclarationState())
}

function normalize(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLocaleLowerCase('vi')
}

/** HNRE brokers whose name, member code or brokerage contains the query. */
export function searchBrokers(query) {
  const needle = normalize(query).trim()
  if (!needle) return []
  return HNRE_BROKERS.filter((broker) => normalize(`${broker.name} ${broker.id} ${broker.brokerage}`).includes(needle))
}

/** Today's date in Hà Nội, as YYYY-MM-DD. */
export function todayIso() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())
}

/**
 * Checks a seller declaration and returns it cleaned, or the first error in reading order.
 * `viaBroker` must be answered explicitly: the form has no default choice.
 */
export function validateDeclaration(input) {
  const transactionDate = String(input?.transactionDate ?? '')
  const value = Number(input?.transactionValue)
  const buyerName = String(input?.buyerName ?? '').trim()
  const buyerPhone = String(input?.buyerPhone ?? '').trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(transactionDate) || Number.isNaN(Date.parse(transactionDate))) return { error: 'Nhập thời điểm giao dịch.' }
  if (transactionDate > todayIso()) return { error: 'Thời điểm giao dịch không thể ở tương lai.' }
  if (!Number.isSafeInteger(value) || value <= 0) return { error: 'Nhập giá trị giao dịch lớn hơn 0 đồng.' }
  if (!buyerName) return { error: 'Nhập họ tên bên mua.' }
  if (buyerPhone && !/^0\d{9}$/.test(buyerPhone.replace(/\s/g, ''))) return { error: 'Số điện thoại bên mua gồm 10 chữ số, bắt đầu bằng 0.' }
  if (input?.viaBroker !== true && input?.viaBroker !== false) return { error: 'Chọn giao dịch có hoặc không thông qua môi giới.' }
  let broker = null
  if (input.viaBroker) {
    const listed = input.broker?.memberId ? HNRE_BROKERS.find(({ id }) => id === input.broker.memberId) : null
    if (listed) {
      broker = { kind: 'hnre', memberId: listed.id, name: listed.name, phone: listed.phone, brokerage: listed.brokerage }
    } else {
      const name = String(input.broker?.name ?? '').trim()
      const phone = String(input.broker?.phone ?? '').replace(/\s/g, '')
      if (!name) return { error: 'Chọn môi giới trên HNRE hoặc nhập tên môi giới.' }
      if (!/^0\d{9}$/.test(phone)) return { error: 'Số điện thoại môi giới gồm 10 chữ số, bắt đầu bằng 0.' }
      broker = { kind: 'manual', memberId: null, name, phone, brokerage: String(input.broker?.brokerage ?? '').trim() || null }
    }
  }
  if (input?.attested !== true) return { error: 'Đánh dấu xác nhận thông tin khai báo trước khi gửi.' }
  return {
    declaration: {
      transactionDate,
      transactionValue: value,
      buyerName,
      buyerPhone: buyerPhone.replace(/\s/g, '') || null,
      viaBroker: input.viaBroker,
      broker,
      // A seller's word about a broker is not the broker's own confirmation.
      brokerConfirmed: false,
      editedFromSource: Array.isArray(input.editedFromSource) ? input.editedFromSource.filter((field) => typeof field === 'string') : [],
    },
  }
}

function receiptId(signal) {
  return `KB-${signal.id.slice(3)}`
}

/**
 * @param {ReturnType<typeof createOwnerDeclarationState>} state
 * @param {{ type: string, payload?: any, at?: string }} action
 */
export function ownerDeclarationReducer(state, action) {
  const at = action.at ?? new Date().toISOString()
  if (action.type === OWNER_DECLARATION_ACTIONS.RESET) {
    return isInitialOwnerDeclarationState(state) ? state : createOwnerDeclarationState()
  }
  const signal = signalById(action.payload?.signalId)
  if (!signal) return state
  const current = state.signals[signal.id] ?? null
  const put = (record) => ({ ...state, signals: { ...state.signals, [signal.id]: record } })

  switch (action.type) {
    case OWNER_DECLARATION_ACTIONS.MARK_READ:
      return current && !current.readAt ? put({ ...current, readAt: at }) : state
    case OWNER_DECLARATION_ACTIONS.SUBMIT_DECLARATION: {
      if (current?.status !== DECLARATION_STATUS.pending || action.payload?.sellerConfirmed !== true) return state
      const result = validateDeclaration(action.payload)
      if (!result.declaration) return state
      return put({
        ...current,
        status: DECLARATION_STATUS.declared,
        readAt: current.readAt ?? at,
        declaration: { ...result.declaration, receiptId: receiptId(signal), submittedAt: at },
      })
    }
    case OWNER_DECLARATION_ACTIONS.REPORT_MISMATCH: {
      if (current?.status !== DECLARATION_STATUS.pending) return state
      const reason = String(action.payload?.reason ?? '').trim()
      if (!reason) return state
      return put({ ...current, status: DECLARATION_STATUS.disputed, readAt: current.readAt ?? at, feedback: { reason, note: String(action.payload?.note ?? '').trim() || null, sentAt: at } })
    }
    default:
      return state
  }
}

/** Notifications of the signed-in account, in the shape the workspace inbox renders. */
export function declarationNotifications(state, account) {
  if (!account) return []
  return TRANSACTION_SIGNALS
    .filter((signal) => signal.sellerUsername === account.username && state.signals[signal.id])
    .map((signal) => {
      const record = state.signals[signal.id]
      const body = signal.source === 'vpcc357'
        ? `Có thông tin giao dịch liên quan đến bất động sản tại ${signal.property.address} được đồng bộ từ Hệ thống thông tin về Nhà ở và Thị trường BĐS. Vui lòng xác nhận và bổ sung thông tin giao dịch.`
        : `HNRE đã nhận được kết quả sang tên liên quan đến bất động sản tại ${signal.property.address}. Vui lòng khai thông tin giao dịch để bổ sung hồ sơ.`
      return {
        id: `NOTI-${signal.id}`,
        declarationSignalId: signal.id,
        title: signal.notification.title,
        body,
        actionLabel: record.status === DECLARATION_STATUS.pending ? signal.notification.action : 'Xem khai báo',
        statusLabel: record.status,
        sourceLabel: signal.sourceLabel,
        createdAt: record.receivedAt,
        readAt: record.readAt,
      }
    })
}

export function serializeOwnerDeclarationState(state) {
  return JSON.stringify(state)
}

/** Restores stored state, dropping unknown signals and malformed records. */
export function restoreOwnerDeclarationState(serialized) {
  try {
    const value = JSON.parse(serialized ?? '')
    if (value?.version !== 1 || typeof value.signals !== 'object' || !value.signals) return createOwnerDeclarationState()
    const signals = Object.fromEntries(Object.entries(value.signals).filter(([id, record]) => (
      signalById(id) && Object.values(DECLARATION_STATUS).includes(record?.status) && typeof record.receivedAt === 'string'
    )))
    return { version: 1, signals }
  } catch {
    return createOwnerDeclarationState()
  }
}
