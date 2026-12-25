// @ts-check
import { HOUSING_MARKET_INFORMATION_SYSTEM_NAME } from './v5Data.js'

// Homepage portal catalog. Tiles introduce what HNRE covers; none of them route anywhere.
// A group with `roles` shows only to signed-in accounts with one of those roles.
export const APP_GROUPS = Object.freeze([
  {
    id: 'registry',
    label: 'Hồ sơ Bất động sản & định danh',
    filterLabel: 'Hồ sơ & định danh',
    apps: [
      { id: 'living-registry', icon: 'registry', name: 'Hồ sơ Bất động sản', description: 'Hồ sơ nối Bất động sản, Tin bán và Giao dịch bằng định danh thay vì gộp bản ghi.' },
      { id: 'npid', icon: 'fingerprint', name: 'Mã định danh BĐS', description: 'Mã định danh cho BĐS, được sử dụng để xác định BĐS cụ thể.' },
      { id: 'plid', icon: 'signpost', name: 'Mã rao bán', description: 'Mã định danh dành cho các lần đăng ký bán của một BĐS, không trùng lặp giữa các lần.' },
      { id: 'ptid', icon: 'handshake', name: 'Mã định danh giao dịch', description: 'Mã giao dịch BĐS, được khởi tạo khi khai báo giao dịch đã công chứng.' },
      { id: 'property-history', icon: 'history', name: 'Lịch sử Bất động sản', description: 'Lịch sử chuyển nhượng, thế chấp và khoản vay theo từng nguồn bản ghi riêng.' },
      { id: 'provenance', icon: 'database', name: 'Nguồn dữ liệu & dấu vết thay đổi', description: 'Mỗi bản ghi giữ nguồn, phiên bản, thời điểm nhận và nhật ký thao tác.' },
      { id: 'public-search', icon: 'search', name: 'Tra cứu Tin bán công khai', description: 'Tìm theo Mã định danh BĐS, Mã rao bán, tên hoặc địa điểm; chỉ hiển thị trường được phép công khai.' },
      { id: 'maps', icon: 'map', name: 'Bản đồ & thửa đất', description: 'Tra cứu lớp bản đồ và quan hệ giữa Bất động sản với thửa đất.' },
    ],
  },
  {
    id: 'listing',
    label: 'Đại diện & Tin bán',
    filterLabel: 'Đại diện & Tin bán',
    apps: [
      { id: 'representation', icon: 'shield', name: 'Quyền đại diện bán', description: 'Môi giới gửi yêu cầu với phạm vi, thời hạn; chỉ đúng Người bán mới xác nhận được.' },
      { id: 'listing-sharing', icon: 'eye', name: 'Xác nhận thông tin chia sẻ', description: 'Người bán chọn nhóm dữ liệu Tin bán được chia sẻ trước khi đăng.' },
      { id: 'housenow-publication', icon: 'broadcast', name: 'Đăng Tin bán lên HouseNow', description: 'Môi giới phát hành Tin bán; HNRE lưu xác nhận và ảnh chụp phiên bản từ HouseNow.' },
      { id: 'nctt-report', icon: 'chart', name: 'Báo cáo NCTT', description: 'Báo cáo nghiên cứu thị trường từ Tin bán được đại diện, xuất bản trực tuyến hoặc PDF.' },
      { id: 'represented-inventory', icon: 'stack', name: 'Nguồn hàng được đại diện', description: 'Tra cứu Tin bán còn hiệu lực đã xác nhận đại diện để mở hợp tác bán.' },
      { id: 'co-broker', icon: 'users', name: 'Đăng ký cùng bán', description: 'Ghi nhận Môi giới hợp tác trên một Mã rao bán mà không thay quyền đại diện gốc.' },
      { id: 'distribution', icon: 'share', name: 'Phân phối Tin bán đa kênh', description: 'Kiểm tra quyền, dữ liệu công khai và trạng thái gửi theo từng kênh.' },
      { id: 'seller-listing', icon: 'pencil', name: 'Tin bán của tôi', description: 'Người bán chọn dữ liệu công khai và gửi yêu cầu chỉnh sửa Tin bán đến Sàn.' },
      { id: 'showings', icon: 'calendar', name: 'Đặt lịch xem', description: 'Điều phối lịch xem và phản hồi sau buổi xem.' },
    ],
  },
  {
    id: 'transaction',
    label: 'Giao dịch & đối soát',
    filterLabel: 'Giao dịch',
    apps: [
      { id: 'declaration', icon: 'upload', name: 'Khai báo giao dịch đã công chứng', description: 'Môi giới khai báo Người mua, giá trị, hợp đồng và metadata tài liệu công chứng.' },
      { id: 'transaction-dossier', icon: 'folder', name: 'Hồ sơ giao dịch', description: 'Một hồ sơ cho mỗi Mã định danh giao dịch, mở theo đúng phạm vi của từng tài khoản.' },
      { id: 'reconciliation', icon: 'compare', name: `Đối soát nguồn ${HOUSING_MARKET_INFORMATION_SYSTEM_NAME}`, description: 'So từng trường giữa khai báo và bản ghi nguồn; nguồn không ghi đè khai báo.' },
      { id: 'processing', icon: 'route', name: 'Theo dõi tiến độ trên Cổng dịch vụ công quốc gia', description: 'Tiến độ 17 bước giải quyết hồ sơ, từ tiếp nhận, nghĩa vụ thuế đến trả kết quả sang tên.' },
      { id: 'buyer-handoff', icon: 'stamp', name: 'Khai báo Người mua & bàn giao VPCC', description: 'Kiểm tra mức sẵn sàng và chuyển hồ sơ đến hệ thống công chứng.' },
      { id: 'notary-readiness', icon: 'checklist', name: 'Sẵn sàng công chứng', description: 'Danh mục định danh và thông tin hợp đồng cần có trước khi công chứng.' },
      { id: 'shared-finance', icon: 'bank', name: 'Hồ sơ tài chính được chia sẻ', description: 'Ngân hàng xem đúng phần dữ liệu tài chính Người mua đã đồng ý chia sẻ.' },
      { id: 'contract-transfer', icon: 'buildings', name: 'Chuyển nhượng HĐMB', description: 'Chủ đầu tư tiếp nhận và xác nhận chuyển nhượng hợp đồng mua bán.' },
      { id: 'transaction-room', icon: 'door', name: 'Phòng tài liệu giao dịch', description: 'Không gian tài liệu và phối hợp giữa các bên trong giao dịch.' },
    ],
  },
  {
    id: 'training',
    label: 'Đào tạo & chứng chỉ',
    filterLabel: 'Đào tạo',
    roles: ['agent'],
    apps: [
      { id: 'training-centers', icon: 'chalkboard', name: 'Tra cứu cơ sở đào tạo môi giới', description: 'Danh sách cơ sở được phép đào tạo môi giới Bất động sản tại Hà Nội, kèm địa chỉ và khóa học.' },
      { id: 'exam-schedule', icon: 'exam', name: 'Lịch thi sát hạch chứng chỉ', description: 'Các kỳ thi sát hạch chứng chỉ hành nghề môi giới sắp tới, theo đơn vị tổ chức và địa điểm.' },
      { id: 'exam-registration', icon: 'student', name: 'Đăng ký dự thi sát hạch', description: 'Nộp hồ sơ dự thi và theo dõi trạng thái tiếp nhận của đơn vị tổ chức.' },
      { id: 'certificate-lookup', icon: 'certificate', name: 'Tra cứu chứng chỉ môi giới', description: 'Kiểm tra số chứng chỉ hành nghề, thời hạn và tình trạng hiệu lực của một Môi giới.' },
      { id: 'my-certificate', icon: 'seal', name: 'Chứng chỉ của tôi', description: 'Thông tin chứng chỉ hành nghề, ngày cấp, thời hạn và lịch sử gia hạn.' },
      { id: 'continuing-education', icon: 'book', name: 'Bồi dưỡng kiến thức định kỳ', description: 'Khóa cập nhật pháp luật và nghiệp vụ, kèm số giờ đã hoàn thành.' },
    ],
  },
  {
    id: 'operations',
    label: 'Công việc & vận hành',
    filterLabel: 'Vận hành',
    apps: [
      { id: 'work-queue', icon: 'list', name: 'Việc cần làm theo vai trò', description: 'Mỗi tài khoản thấy đúng việc, hồ sơ và trạng thái thuộc phạm vi của mình.' },
      { id: 'notifications', icon: 'bell', name: 'Thông báo', description: 'Hộp thư theo người nhận: yêu cầu xác nhận, nghĩa vụ Thuế, lấy Giấy chứng nhận.' },
      { id: 'brokerage-oversight', icon: 'storefront', name: 'Giám sát của Sàn', description: 'Sàn theo dõi quyền đại diện, Tin bán và hồ sơ giao dịch của Môi giới thuộc sàn.' },
      { id: 'source-sync', icon: 'sync', name: 'Điều phối nguồn & đồng bộ', description: 'Vận hành HNRE nhập bản ghi nguồn và nhận từng sự kiện xử lý bên ngoài.' },
      { id: 'audit-log', icon: 'log', name: 'Nhật ký xử lý', description: 'Đối chiếu mốc trạng thái, người thao tác và sự kiện tích hợp trên hồ sơ.' },
      { id: 'tutorial', icon: 'graduation', name: 'Hướng dẫn hành trình giao dịch', description: 'Chín bước có hướng dẫn qua cùng hành trình Phú Thượng, không ghi vào hồ sơ đang xử lý.' },
      { id: 'connections', icon: 'plug', name: 'Kết nối & nguồn dữ liệu', description: 'Xem nguồn, chiều dữ liệu và phạm vi trao đổi với từng hệ thống liên thông.' },
    ],
  },
])

// Systems outside HNRE. The demo only replays configured sample events or snapshots for them.
export const EXTERNAL_SYSTEMS = Object.freeze([
  { id: 'housing-market', icon: 'buildings', name: HOUSING_MARKET_INFORMATION_SYSTEM_NAME, description: 'Nguồn bản ghi giao dịch để đối soát.', mode: 'Đối soát bản ghi nguồn' },
  { id: 'tax', icon: 'receipt', name: 'Cơ quan Thuế', description: 'Nghĩa vụ tài chính của Giao dịch.', mode: 'Nhận sự kiện xử lý' },
  { id: 'land-registry', icon: 'map', name: 'Cổng dịch vụ công quốc gia', description: 'Đăng ký biến động và sang tên.', mode: 'Nhận sự kiện xử lý' },
  { id: 'housenow', icon: 'broadcast', name: 'HouseNow', description: 'Kênh đăng Tin bán của đối tác.', mode: 'Nhận phản hồi đăng tin' },
  { id: 'vneid', icon: 'idcard', name: 'VNeID', description: 'Định danh điện tử của công dân.', mode: 'Định danh điện tử' },
  { id: 'notary', icon: 'stamp', name: 'Văn phòng công chứng', description: 'Hợp đồng đã công chứng.', mode: 'Chỉ nhập metadata' },
  { id: 'developer', icon: 'buildings', name: 'Chủ đầu tư', description: 'Chuyển nhượng hợp đồng mua bán.', mode: 'Thiết kế, chưa vào luồng' },
  { id: 'bank', icon: 'bank', name: 'Ngân hàng', description: 'Hồ sơ tài chính được chia sẻ.', mode: 'Thiết kế, chưa vào luồng' },
])
