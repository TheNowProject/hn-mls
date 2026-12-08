// @ts-check

// Knowledge articles for the public landing page. Every article is a guide written for this demo
// about how HNRE works; none reports news, policy, quotes, or press coverage. Pages in the
// `thong-tin` category back the footer links and are not listed among the articles.

export const ARTICLE_CATEGORIES = Object.freeze([
  { id: 'thi-truong', label: 'Thị trường' },
  { id: 'khu-vuc', label: 'Khu vực' },
  { id: 'huong-dan', label: 'Hướng dẫn' },
])

export const ARTICLE_AUTHOR = 'Nhóm biên soạn HNRE (bản demo)'
export const ARTICLE_DATE = '2026-08-20'
// Article photos are AI-generated illustrations, not captures of any property or source system.
const ARTICLE_IMAGE_CAPTION = 'Ảnh minh họa do AI tạo, không chụp Bất động sản nào trên HNRE.'

/**
 * @typedef {{
 *   id: string,
 *   category: string,
 *   title: string,
 *   summary: string,
 *   image?: { src: string, alt: string, caption: string },
 *   body: string[],
 *   links: { label: string, href: string }[],
 * }} PublicArticle
 */

/** @type {readonly PublicArticle[]} */
export const PUBLIC_ARTICLES = Object.freeze([
  {
    id: 'thi-truong-tren-hnre-dem-gi',
    category: 'thi-truong',
    title: 'Số liệu “Thị trường Hà Nội” được tính từ đâu',
    summary: 'Trang chủ đếm tin đăng bán đang hiển thị trên HouseNow theo loại hình, Quận/Huyện và khoảng giá chào, tại một thời điểm.',
    image: {
      src: '/assets/news/thi-truong.jpg',
      alt: 'Toàn cảnh khu dân cư Hà Nội với các tòa chung cư và nhà phố',
      caption: ARTICLE_IMAGE_CAPTION,
    },
    body: [
      'Khối Thị trường Hà Nội trên trang chủ dùng số kết quả mà trang tìm kiếm công khai của HouseNow hiển thị cho từng bộ lọc: loại hình, Quận/Huyện và khoảng giá chào. Ngày lấy số liệu ghi ngay dưới biểu đồ.',
      'Con số là số tin đăng bán, không phải số Bất động sản hay số giao dịch. Một căn nhà có thể được rao ở nhiều tin, và tin rao không chứng minh giao dịch đã xảy ra.',
      'Biểu đồ khoảng giá dùng giá chào trên tin đăng. Giá chào là mức người bán đưa ra, không phải giá giao dịch thành công. Một số tin chưa gắn Quận/Huyện nên chỉ được tính vào tổng.',
      'Số liệu này khác với Tin bán trên HNRE: Tin bán trên HNRE có PLID, nguồn và phiên bản, và chỉ gồm các tin đang ở trạng thái Đang bán. Trang chủ chưa vẽ xu hướng tăng giảm vì chưa có chuỗi số liệu theo thời gian.',
    ],
    links: [
      { label: 'Xem khối Thị trường Hà Nội', href: '#/?muc=thi-truong' },
      { label: 'Xem tất cả Tin bán', href: '#/tin-ban?trang-thai=dang-ban' },
    ],
  },
  {
    id: 'gia-chao-ban-va-gia-giao-dich',
    category: 'thi-truong',
    title: 'Giá chào bán và giá giao dịch là hai con số khác nhau',
    summary: 'Tin bán ghi giá người bán đưa ra; giá trị giao dịch chỉ xuất hiện khi giao dịch đã công chứng được khai báo.',
    image: {
      src: '/assets/news/gia-chao.jpg',
      alt: 'Hai người xem tài liệu nhà đất và tính toán bên bàn',
      caption: ARTICLE_IMAGE_CAPTION,
    },
    body: [
      'Trên HNRE, giá chào bán thuộc về Tin bán. Mỗi lần chào bán có PLID riêng, nên một Bất động sản rao bán lại sẽ có Tin bán mới thay vì ghi đè giá cũ.',
      'Giá trị giao dịch thuộc về Giao dịch. Môi giới khai báo giá trị này cùng hợp đồng đã công chứng, và HNRE đối soát với bản ghi nguồn. Giá trị giao dịch không hiển thị trên trang công khai.',
      'Vì vậy, khi so sánh hai con số, hãy xem nhãn đi kèm: “Giá chào” trên Tin bán khác với “Giá trị giao dịch” trong hồ sơ giao dịch mà chỉ các bên liên quan được xem.',
    ],
    links: [
      { label: 'Xem Tin bán đang chào', href: '#/tin-ban?trang-thai=dang-ban' },
    ],
  },
  {
    id: 'tra-cuu-theo-phuong-xa',
    category: 'khu-vuc',
    title: 'Tra cứu Tin bán theo Quận/Huyện và Phường/Xã',
    summary: 'Lọc Tin bán theo khu vực trên trang Tra cứu, và xem nguồn cung từng Quận/Huyện trên biểu đồ trang chủ.',
    image: {
      src: '/assets/news/pho-ha-noi.jpg',
      alt: 'Dãy nhà phố trên một con phố rợp cây ở Hà Nội',
      caption: ARTICLE_IMAGE_CAPTION,
    },
    body: [
      'Trang Tra cứu bất động sản có ô tìm kiếm theo NPID, PLID, tên hoặc địa điểm, cùng bộ lọc Phường/Xã. Tìm kiếm không phân biệt dấu, nên “Long Bien” và “Long Biên” cho cùng kết quả.',
      'Trên trang chủ, biểu đồ “Số tin đăng theo Quận/Huyện” cho biết mỗi khu vực đang có bao nhiêu tin đăng bán trên HouseNow. Khi chọn một Quận/Huyện, biểu đồ chuyển sang chia theo loại hình. Bấm vào một cột để mở đúng danh sách trên HouseNow.',
    ],
    links: [
      { label: 'Mở trang Tra cứu bất động sản', href: '#/tin-ban' },
      { label: 'Xem biểu đồ theo khu vực', href: '#/?muc=thi-truong' },
    ],
  },
  {
    id: 'vi-tri-cap-phuong-xa',
    category: 'khu-vuc',
    title: 'Vì sao vị trí công khai chỉ đến cấp Phường/Xã',
    summary: 'Trang công khai không hiển thị số nhà, thửa đất hay tọa độ; chỉ ghi Phường/Xã, Quận/Huyện và thành phố.',
    image: {
      src: '/assets/news/ngo-ha-noi.jpg',
      alt: 'Một con ngõ nhỏ trong khu dân cư Hà Nội',
      caption: ARTICLE_IMAGE_CAPTION,
    },
    body: [
      'Địa chỉ chi tiết và thông tin thửa đất thuộc nhóm dữ liệu cần được cấp quyền. Trang công khai của HNRE chỉ hiển thị khu vực ở cấp Phường/Xã để người mua biết Tin bán nằm ở đâu mà không lộ vị trí cụ thể.',
      'Khi kết nối với Môi giới đại diện, người mua có thể đề nghị xem nhà và nhận thông tin chi tiết theo phạm vi người bán đã đồng ý chia sẻ.',
    ],
    links: [
      { label: 'Tra cứu theo khu vực', href: '#/tin-ban' },
    ],
  },
  {
    id: 'npid-plid-ptid',
    category: 'huong-dan',
    title: 'NPID, PLID, PTID: ba mã định danh trên HNRE',
    summary: 'Một mã cho Bất động sản, một mã cho mỗi lần chào bán và một mã cho mỗi Giao dịch, để lịch sử không bị gộp hay ghi đè.',
    image: {
      src: '/assets/news/chia-khoa-ho-so.jpg',
      alt: 'Chùm chìa khóa nhà đặt trên bìa hồ sơ',
      caption: ARTICLE_IMAGE_CAPTION,
    },
    body: [
      'NPID là mã của Bất động sản. Mã này giữ nguyên qua mọi lần rao bán và chuyển nhượng, nên mọi Tin bán và Giao dịch của cùng một tài sản đều nối về một hồ sơ.',
      'PLID là mã của một Tin bán. Mỗi lần chào bán có PLID riêng; khi Bất động sản được rao bán lại, Tin bán mới có PLID mới và Tin bán cũ vẫn được giữ lại.',
      'PTID là mã điều phối của một Giao dịch, được tạo khi Môi giới khai báo giao dịch đã công chứng. PTID chỉ hiển thị cho các bên liên quan, không xuất hiện trên trang công khai.',
    ],
    links: [
      { label: 'Tra cứu theo NPID hoặc PLID', href: '#/tin-ban' },
    ],
  },
  {
    id: 'doc-nguon-du-lieu-tin-ban',
    category: 'huong-dan',
    title: 'Đọc phần “Nguồn dữ liệu” trên một Tin bán',
    summary: 'Mỗi Tin bán ghi rõ nguồn, mã bản ghi nguồn, phiên bản và thời điểm HNRE nhận dữ liệu.',
    image: {
      src: '/assets/news/xem-tin-online.jpg',
      alt: 'Người dùng xem ảnh căn hộ trên máy tính xách tay',
      caption: ARTICLE_IMAGE_CAPTION,
    },
    body: [
      'Ở cuối mỗi thẻ Tin bán có khối Nguồn dữ liệu. “Nguồn” cho biết hệ thống cung cấp Tin bán, ví dụ HouseNow. “Mã nguồn” là mã bản ghi bên hệ thống đó, giúp đối chiếu khi cần.',
      '“Phiên bản” cho biết bản dữ liệu nào đang được hiển thị, còn “Cập nhật” là thời điểm HNRE nhận bản ghi. Khi nguồn thay đổi, HNRE nhận phiên bản mới thay vì sửa lặng lẽ bản cũ.',
      'Trong bản demo, dữ liệu nguồn là ảnh chụp cấu hình sẵn, chưa kết nối trực tiếp với hệ thống bên ngoài.',
    ],
    links: [
      { label: 'Xem Tin bán có nguồn', href: '#/tin-ban?trang-thai=dang-ban' },
    ],
  },
  {
    id: 'nguoi-ban-xac-nhan-dai-dien',
    category: 'huong-dan',
    title: 'Người bán xác nhận quyền đại diện và thông tin chia sẻ',
    summary: 'Môi giới gửi yêu cầu đại diện; chỉ đúng Người bán của Bất động sản mới xác nhận được và chọn thông tin được chia sẻ.',
    image: {
      src: '/assets/news/moi-gioi-nguoi-ban.jpg',
      alt: 'Môi giới bắt tay chủ nhà trong phòng khách',
      caption: ARTICLE_IMAGE_CAPTION,
    },
    body: [
      'Môi giới tìm Bất động sản trên trang Tra cứu và gửi yêu cầu đại diện kèm phạm vi và thời hạn. Người bán nhận thông báo trong tài khoản của mình.',
      'Người bán kiểm tra Bất động sản, người đại diện, phạm vi và thời hạn rồi xác nhận. Sau đó Người bán chọn nhóm thông tin được chia sẻ trước khi Tin bán được đăng.',
      'Đây là hành trình sản phẩm trong bản demo HNRE, không phải quy trình pháp lý bắt buộc. Bạn có thể đi qua toàn bộ hành trình trong phần hướng dẫn tương tác.',
    ],
    links: [
      { label: 'Xem hướng dẫn hành trình', href: '/demo/vmls/' },
    ],
  },
  {
    id: 'gioi-thieu',
    category: 'thong-tin',
    title: 'Giới thiệu HNRE',
    summary: 'HNRE là bản demo của hạ tầng giao dịch Bất động sản Hà Nội.',
    body: [
      'HNRE nối Bất động sản, Tin bán và Giao dịch bằng các mã định danh riêng, giữ nguồn của từng bản ghi và cho mỗi bên xem đúng phần dữ liệu thuộc phạm vi của mình.',
      'Người chưa đăng nhập có thể tra cứu Tin bán công khai. Người bán, Người mua, Môi giới, Sàn môi giới và Vận hành HNRE dùng tài khoản được cấp sẵn trong bản demo; HNRE chưa mở tự đăng ký.',
    ],
    links: [
      { label: 'Tra cứu bất động sản', href: '#/tin-ban' },
      { label: 'Cổng ứng dụng dành cho Môi giới', href: '#/ung-dung' },
    ],
  },
  {
    id: 'nguon-du-lieu',
    category: 'thong-tin',
    title: 'Nguồn dữ liệu trong bản demo',
    summary: 'Tin bán lấy từ ảnh chụp dữ liệu HouseNow; các hệ thống liên thông khác phát lại sự kiện mẫu.',
    image: {
      src: '/assets/demo/357-homepage-2026-08-15.png',
      alt: 'Trang chủ Hệ thống thông tin về nhà ở và thị trường bất động sản',
      caption: 'Ảnh chụp trang chủ ngày 15/08/2026, dùng để minh họa nguồn bản ghi giao dịch được đối soát.',
    },
    body: [
      'Tin bán công khai trên HNRE đến từ ảnh chụp dữ liệu HouseNow được cấu hình sẵn cho bản demo, kèm mã bản ghi, phiên bản và thời điểm nhận.',
      'Các hệ thống liên thông như Cơ quan Thuế, Văn phòng đăng ký đất đai, VNeID và Văn phòng công chứng chỉ phát lại sự kiện hoặc bản ghi mẫu. Chủ đầu tư và Ngân hàng mới ở mức thiết kế, chưa vào luồng.',
      'Bản demo không gọi API của hệ thống bên ngoài và không chứa dữ liệu cá nhân thật.',
    ],
    links: [
      { label: 'Đọc phần “Nguồn dữ liệu” trên Tin bán', href: '#/kien-thuc/doc-nguon-du-lieu-tin-ban' },
    ],
  },
  {
    id: 'dieu-khoan-quyen-rieng-tu',
    category: 'thong-tin',
    title: 'Điều khoản và quyền riêng tư',
    summary: 'Bản demo chưa có điều khoản sử dụng chính thức; trang này mô tả cách bản demo xử lý dữ liệu.',
    body: [
      'HNRE hiện là bản demo và chưa ban hành điều khoản sử dụng hay chính sách quyền riêng tư chính thức.',
      'Trang công khai chỉ hiển thị trường dữ liệu được phép công khai: NPID, PLID, thông tin Tin bán và nguồn dữ liệu. Thông tin về các bên, hợp đồng, PTID, hồ sơ Thuế và trạng thái xử lý không xuất hiện trên trang công khai.',
      'Phiên đăng nhập và tiến độ hồ sơ demo được lưu trong trình duyệt của bạn và không gửi đến máy chủ.',
    ],
    links: [],
  },
].map((article) => Object.freeze(article)))

/** @param {string | null | undefined} id */
export function findArticle(id) {
  return PUBLIC_ARTICLES.find((article) => article.id === id) ?? null
}
