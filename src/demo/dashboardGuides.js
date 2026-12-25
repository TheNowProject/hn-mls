// @ts-check

// Guides shown under “Báo cáo, tin tức và hướng dẫn”. They describe how the HNRE demo itself
// works (identifiers, representation, sharing, processing milestones); they are illustrative
// demo content written for this prototype, not news, policy or legal advice, and quote nobody.

export const GUIDE_SOURCE = 'Nhóm sản phẩm HNRE'
export const GUIDE_DATE = '2026-12-01'

export const DASHBOARD_GUIDES = Object.freeze([
  {
    id: 'doc-ho-so',
    audience: 'buyer',
    type: 'Hướng dẫn',
    title: 'Đọc Mã định danh BĐS, Mã rao bán và Mã định danh giao dịch trong hồ sơ',
    summary: 'Ba định danh tách Bất động sản, Tin bán và Giao dịch để không gộp nhầm bản ghi.',
    body: [
      'Mã định danh BĐS là định danh bền vững của Bất động sản, giữ nguyên qua mọi lần rao bán và chuyển nhượng.',
      'Mã rao bán là định danh của một lần chào bán. Lần rao bán mới tạo Mã rao bán mới, không ghi đè Tin bán cũ.',
      'Mã định danh giao dịch được tạo khi Môi giới khai báo giao dịch đã công chứng. Người mua chỉ thấy hồ sơ giao dịch khi được ghi nhận là bên mua của Mã định danh giao dịch đó.',
    ],
  },
  {
    id: 'doc-nctt',
    audience: 'all',
    type: 'Hướng dẫn',
    title: 'Cách đọc Báo cáo NCTT',
    summary: 'Phân biệt giá chào với giá giao dịch, và chỉ so đơn giá giữa các tin cùng loại hình có diện tích.',
    body: [
      'Báo cáo NCTT do Môi giới lập từ các tin so sánh được chọn thủ công. Mỗi tin ghi rõ đang dùng giá chào, giá chào cuối hay giá giao dịch.',
      'Đơn giá/m² chỉ tính cho tin cùng loại hình với Bất động sản chủ thể và có diện tích. Các loại diện tích khác nhau không được cộng gộp.',
      'Khoảng giá đề xuất là ý kiến của Môi giới tại ngày lập, không phải giá thẩm định. Mỗi lần xuất bản là một phiên bản riêng, có bản trực tuyến và bản PDF.',
    ],
  },
  {
    id: 'chuan-bi-giao-dich',
    audience: 'buyer',
    type: 'Hướng dẫn',
    title: 'Chuẩn bị giao dịch: từ công chứng đến sang tên',
    summary: 'Sau khai báo, hồ sơ đi qua các bước của Cổng dịch vụ công quốc gia và Cơ quan Thuế; HNRE chỉ ghi nhận trạng thái nhận được.',
    body: [
      'Môi giới khai báo hợp đồng đã công chứng và HNRE tạo Mã định danh giao dịch. Hồ sơ giao dịch hiển thị cho Người mua có cùng định danh bên mua.',
      'Các bước của Cổng dịch vụ công quốc gia được cập nhật khi HNRE nhận sự kiện từ cơ quan xử lý. Thời gian xử lý thực tế phụ thuộc cơ quan, HNRE không cam kết thời hạn.',
      'Khi hoàn thành sang tên, Người mua nhận thông báo và việc cần làm “Nhận Giấy chứng nhận tại VPĐKĐĐ”.',
    ],
  },
  {
    id: 'quyen-dai-dien',
    audience: 'seller',
    type: 'Hướng dẫn',
    title: 'Quyền đại diện và nội dung chia sẻ',
    summary: 'Kiểm tra Môi giới, phạm vi và thời hạn trước khi xác nhận; chọn nhóm dữ liệu Tin bán được chia sẻ.',
    body: [
      'Môi giới gửi đề nghị quyền đại diện cho Bất động sản. Chỉ tài khoản Người bán của hồ sơ mới xác nhận được; trang tổng quan chỉ mở đúng màn hình để bạn tự kiểm tra và xác nhận.',
      'Khi quyền đại diện được xác nhận, HNRE khởi tạo Tin bán với Mã rao bán riêng. Bạn chọn nhóm dữ liệu được chia sẻ trước khi Môi giới phát hành lên HouseNow.',
      'Định danh, thông tin Bất động sản và thông tin Môi giới là nhóm bắt buộc; giá chào và nội dung, hình ảnh có thể ẩn.',
    ],
  },
  {
    id: 'chuan-bi-tin-ban',
    audience: 'seller',
    type: 'Hướng dẫn',
    title: 'Chuẩn bị Tin bán trước khi đăng',
    summary: 'Tin bán chỉ được phát hành sau khi quyền đại diện và phạm vi chia sẻ đã được xác nhận.',
    body: [
      'Kiểm tra tên tài sản, Mã định danh BĐS, loại hình và giá chào trong Tin bán đã khởi tạo.',
      'Muốn thay đổi giá chào sau khi Tin bán đã tạo, gửi yêu cầu chỉnh sửa. Giá hiện tại vẫn được dùng cho đến khi Sàn áp dụng yêu cầu.',
      'Lượt xem trên kênh đăng chỉ hiển thị khi HNRE nhận được dữ liệu từ kênh đó; HouseNow chưa gửi dữ liệu lượt xem về HNRE.',
    ],
  },
  {
    id: 'giai-doan-ho-so',
    audience: 'seller',
    type: 'Hướng dẫn',
    title: 'Hồ sơ theo từng giai đoạn',
    summary: 'Đại diện → Tin bán → phát hành → khai báo giao dịch → Cổng dịch vụ công quốc gia → Thuế → Cổng dịch vụ công quốc gia; mỗi giai đoạn có người phụ trách riêng.',
    body: [
      'Giai đoạn đại diện và Tin bán: Người bán xác nhận, Môi giới phát hành.',
      'Giai đoạn giao dịch: Môi giới khai báo hợp đồng đã công chứng; HNRE đối soát với nguồn dữ liệu và chuyển hồ sơ sang Cổng dịch vụ công quốc gia.',
      'Giai đoạn xử lý: nghĩa vụ tài chính do Người bán thực hiện ngoài HNRE theo thông báo của Cơ quan Thuế; VPĐKĐĐ trả kết quả sang tên.',
    ],
  },
].map((guide) => Object.freeze({ ...guide, source: GUIDE_SOURCE, date: GUIDE_DATE, illustrative: true, thumbnail: `/assets/dashboard/${guide.id}.webp` })))

export function guidesFor(roleId) {
  return DASHBOARD_GUIDES.filter(({ audience }) => audience === 'all' || audience === roleId)
}
