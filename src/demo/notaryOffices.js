// @ts-check

// Hà Nội notary offices for the declaration form, grouped by the ward (phường) after the
// 01/7/2025 reorganisation. SOURCE CLAIM: Replus, "Danh sách văn phòng công chứng Hà Nội theo khu
// vực (cập nhật phường mới)", 23/06/2026, https://replus.com.vn/van-phong-cong-chung-ha-noi/
// (49 offices, cross-checked there against the Sở Tư pháp Hà Nội list). `formerDistrict` is the
// pre-2025 quận the article groups each office under.

/** @type {ReadonlyArray<{ name: string, ward: string, address: string, formerDistrict: string }>} */
export const HANOI_NOTARY_OFFICES = Object.freeze([
  ['Văn phòng công chứng Nguyễn Tú', 'Cửa Nam', 'Số 98 phố Hai Bà Trưng', 'Hoàn Kiếm'],
  ['Văn phòng công chứng Hoàn Kiếm', 'Hoàn Kiếm', 'Số 74 phố Nguyễn Hữu Huân', 'Hoàn Kiếm'],
  ['Văn phòng công chứng Phước Đức', 'Cửa Nam', 'Số 81A Trần Quốc Toản', 'Hoàn Kiếm'],
  ['Văn phòng công chứng An Nhất Nam', 'Cửa Nam', 'Số 65 Trần Hưng Đạo', 'Hoàn Kiếm'],
  ['Văn phòng công chứng Trần Hằng', 'Ngọc Hà', 'Số 8 phố Vạn Phúc', 'Ba Đình'],
  ['Văn phòng công chứng Lạc Việt', 'Ngọc Hà', 'Số 49 Văn Cao', 'Ba Đình'],
  ['Văn phòng công chứng Nguyễn Hồng Vân', 'Giảng Võ', 'Số 26 Nguyễn Văn Ngọc', 'Ba Đình'],
  ['Văn phòng công chứng Nguyễn Huệ', 'Ô Chợ Dừa', 'Số 165 phố Giảng Võ', 'Đống Đa'],
  ['Văn phòng công chứng Nguyễn Trung Tín', 'Đống Đa', 'Số 148 phố Thái Hà', 'Đống Đa'],
  ['Văn phòng công chứng Hồng Hà', 'Láng', 'Số 11 ngõ 49 Huỳnh Thúc Kháng', 'Đống Đa'],
  ['Văn phòng công chứng Phạm Thu Hằng', 'Văn Miếu – Quốc Tử Giám', 'Tầng 2+3, số 41 Tôn Đức Thắng', 'Đống Đa'],
  ['Văn phòng công chứng Tuệ Tĩnh', 'Văn Miếu – Quốc Tử Giám', 'Số 260 Xã Đàn', 'Đống Đa'],
  ['Văn phòng công chứng Phan Xuân', 'Văn Miếu – Quốc Tử Giám', 'Số 196 Lê Duẩn', 'Hai Bà Trưng'],
  ['Văn phòng công chứng Nguyễn Hồng', 'Bạch Mai', 'Số 148 Kim Ngưu', 'Hai Bà Trưng'],
  ['Văn phòng công chứng Hai Bà Trưng', 'Vĩnh Tuy', 'Số 36 ngõ 61 Lạc Trung', 'Hai Bà Trưng'],
  ['Văn phòng công chứng Tràng An', 'Bạch Mai', 'Số 62 phố Võ Thị Sáu', 'Hai Bà Trưng'],
  ['Phòng công chứng số 4 thành phố Hà Nội', 'Yên Hòa', 'Tầng 1 nhà N4D, số 50 Lê Văn Lương', 'Thanh Xuân'],
  ['Văn phòng công chứng Đào và Đồng nghiệp', 'Khương Đình', 'Số 369 Nguyễn Trãi', 'Thanh Xuân'],
  ['Văn phòng công chứng Đông Đô', 'Thanh Xuân', 'Số 101 phố Ngụy Như Kon Tum', 'Thanh Xuân'],
  ['Văn phòng công chứng Bùi Phơn', 'Khương Đình', 'Tầng 1, số 393 Trường Chinh', 'Thanh Xuân'],
  ['Văn phòng công chứng Hà Nội', 'Yên Hòa', 'Số 238 phố Hoàng Ngân', 'Cầu Giấy'],
  ['Văn phòng công chứng Hoàng Giang Linh', 'Cầu Giấy', 'Số 33 ngõ 45 phố Trần Thái Tông', 'Cầu Giấy'],
  ['Văn phòng công chứng Phùng Quân', 'Yên Hòa', 'Số 199+201 phố Trung Kính', 'Cầu Giấy'],
  ['Văn phòng công chứng Hà Thành', 'Nghĩa Đô', 'Nhà B5, Làng Quốc tế Thăng Long, phố Trần Đăng Ninh', 'Cầu Giấy'],
  ['Văn phòng công chứng Nguyễn Đức Thịnh', 'Nghĩa Đô', 'Số 12 ngõ 168 Nguyễn Khánh Toàn', 'Cầu Giấy'],
  ['Văn phòng công chứng Chu Bích Hợp', 'Yên Hòa', 'Số 6A phố Vũ Phạm Hàm', 'Cầu Giấy'],
  ['Phòng công chứng số 3 thành phố Hà Nội', 'Cầu Giấy', 'Số 6 phố Duy Tân', 'Cầu Giấy'],
  ['Văn phòng công chứng Thủ Đô', 'Tây Hồ', 'Số 660 Lạc Long Quân', 'Tây Hồ'],
  ['Văn phòng công chứng Đàm Hoàng Hà', 'Nghĩa Đô', 'NV07 dự án Tây Hồ (Romantic Park), khu đô thị mới Tây Hồ Tây', 'Tây Hồ'],
  ['Văn phòng công chứng Nguyễn Khánh Công', 'Tây Hồ', 'Số 236 đường Võ Chí Công', 'Tây Hồ'],
  ['Phòng công chứng số 2 thành phố Hà Nội', 'Bồ Đề', 'Số 654 Nguyễn Văn Cừ', 'Long Biên'],
  ['Văn phòng công chứng Hùng Vương', 'Bồ Đề', 'Số 560 Nguyễn Văn Cừ (tòa Plaschem)', 'Long Biên'],
  ['Văn phòng công chứng Nguyễn Thị Trà Giang', 'Việt Hưng', 'Số 89 phố Trường Lâm', 'Long Biên'],
  ['Văn phòng công chứng Long Biên', 'Việt Hưng', 'Số 120 Ngô Gia Tự', 'Long Biên'],
  ['Phòng công chứng số 6 thành phố Hà Nội', 'Hoàng Mai', 'Số 18 Kim Đồng', 'Hoàng Mai'],
  ['Văn phòng công chứng Nguyễn Lâm', 'Vĩnh Hưng', 'Số 155 phố Dương Văn Bé', 'Hoàng Mai'],
  ['Văn phòng công chứng Nguyễn Thảo', 'Định Công', 'BT2 – Ô8 khu đô thị Bắc Linh Đàm', 'Hoàng Mai'],
  ['Phòng công chứng số 7 thành phố Hà Nội', 'Kiến Hưng', 'Khu đô thị Văn Phú (23 phố Hà Cầu)', 'Hà Đông'],
  ['Văn phòng công chứng Phạm Thu Nga', 'Hà Đông', 'Số 154 phố Nguyễn Văn Lộc', 'Hà Đông'],
  ['Văn phòng công chứng Nguyễn Tự', 'Kiến Hưng', 'Lô đất 27, liền kề 28, khu Hà Trì 4', 'Hà Đông'],
  ['Văn phòng công chứng Trần Hoàng Lân', 'Hà Đông', 'Thửa đất NO-03, LK01 khu đất dịch vụ Hà Trì', 'Hà Đông'],
  ['Văn phòng công chứng Mỹ Đình', 'Từ Liêm', 'Số 69 ngõ 21 Lê Đức Thọ', 'Nam Từ Liêm'],
  ['Văn phòng công chứng Từ Liêm', 'Từ Liêm', 'Số 24A nhà X1 khu liên cơ quan', 'Nam Từ Liêm'],
  ['Văn phòng công chứng Gia Khánh', 'Từ Liêm', 'E1 khu X1, đường Phạm Hùng', 'Nam Từ Liêm'],
  ['Văn phòng công chứng Lê Vinh Hoa', 'Đại Mỗ', 'Tầng 2 CT2, tòa nhà Bắc Hà C14, phố Tố Hữu', 'Nam Từ Liêm'],
  ['Văn phòng công chứng Trần Hiếu', 'Nghĩa Đô', 'Số 160 Hoàng Quốc Việt', 'Bắc Từ Liêm'],
  ['Văn phòng công chứng Bùi Bảo Chi', 'Nghĩa Đô', 'Số 463 Hoàng Quốc Việt', 'Bắc Từ Liêm'],
  ['Văn phòng công chứng Trần Minh Hương', 'Đông Ngạc', 'Tầng 1, số 136 Phạm Văn Đồng', 'Bắc Từ Liêm'],
  ['Văn phòng công chứng Nguyễn Liễu', 'Đông Ngạc', 'Ô 54, Block 08, khu đô thị Thành phố Giao Lưu', 'Bắc Từ Liêm'],
].map(([name, ward, address, formerDistrict]) => Object.freeze({ name, ward, address, formerDistrict })))

/** Wards that have at least one notary office, in Vietnamese alphabetical order. */
export const NOTARY_WARDS = Object.freeze(
  [...new Set(HANOI_NOTARY_OFFICES.map(({ ward }) => ward))].sort((left, right) => left.localeCompare(right, 'vi')),
)
