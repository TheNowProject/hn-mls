// HouseNow's apartment-posting choices, shared by the posting form and the Người bán's edit form on HNRE.

const DIRECTIONS = ['Đông', 'Tây', 'Nam', 'Bắc', 'Đông Bắc', 'Đông Nam', 'Tây Bắc', 'Tây Nam']
const BALCONY_DIRECTIONS = [...DIRECTIONS, 'ĐB-TB', 'ĐB-ĐN', 'ĐN-TN', 'TB-TN', 'TB-ĐN', 'TN-ĐB']

export const SHEETS = {
  mainEntranceDirection: { title: 'Hướng cửa chính', options: DIRECTIONS, required: false },
  balconyDirection: { title: 'Hướng ban công', options: BALCONY_DIRECTIONS, required: true, message: 'Bạn cần nhập hướng ban công' },
  handoverStatus: { title: 'Tình trạng bất động sản', options: ['Đã bàn giao', 'Chưa bàn giao'], required: true, message: 'Bạn cần nhập tình trạng BĐS' },
  paperworkStatus: { title: 'Giấy tờ pháp lý', options: ['Văn bản thỏa thuận', 'Hợp đồng mua bán', 'Đã có sổ'], required: true, message: 'Bạn cần nhập giấy tờ pháp lý' },
  furnishedStatus: { title: 'Nội thất', options: ['Bàn giao thô', 'Cơ bản', 'Đầy đủ'], required: true, message: 'Bạn cần nhập tình trạng nội thất' },
}
export const BEDROOM_OPTIONS = ['Studio', '1', '2', '3', '4', '4+']
export const BATHROOM_OPTIONS = ['1', '2', '3', '4+']

/** @param {string} value one of BEDROOM_OPTIONS */
export function bedroomFields(value) {
  return {
    bedroomLabel: value === 'Studio' ? 'Studio' : `${value} PN`,
    bedrooms: value === 'Studio' ? 0 : Number.parseInt(value, 10),
  }
}
