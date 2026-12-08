// @ts-check

// Snapshot of public sale listings HouseNow shows for Hà Nội, read from the result count of each
// filtered search on housenow.com.vn (loại hình × Quận/Huyện × khoảng giá). Counts are listings, not
// transactions or distinct properties. Regenerate with .amp/in/orb-backup/hn/fetch.mjs.

export const HOUSENOW_CAPTURED_AT = "2026-12-08T14:24:17.968Z"
export const HOUSENOW_SITE = "https://www.housenow.com.vn"

/** Province totals per type include listings HouseNow has not tagged with a Quận/Huyện. */
export const HOUSENOW_TYPES = Object.freeze([
  {
    "slug": "can-ho-chung-cu",
    "label": "Căn hộ chung cư",
    "total": 8934
  },
  {
    "slug": "ban-nha-rieng-ngo-hem",
    "label": "Nhà trong ngõ, hẻm",
    "total": 1786
  },
  {
    "slug": "ban-nha-mat-pho-mat-tien",
    "label": "Nhà mặt phố",
    "total": 556
  },
  {
    "slug": "ban-nha-biet-thu-lien-ke",
    "label": "Biệt thự, liền kề",
    "total": 146
  },
  {
    "slug": "ban-shophouse-nha-pho-thuong-mai",
    "label": "Shophouse, nhà phố thương mại",
    "total": 11
  }
])

export const HOUSENOW_DISTRICTS = Object.freeze([
  {
    "slug": "ba-dinh",
    "label": "Ba Đình"
  },
  {
    "slug": "bac-tu-liem",
    "label": "Bắc Từ Liêm"
  },
  {
    "slug": "cau-giay",
    "label": "Cầu Giấy"
  },
  {
    "slug": "chuong-my",
    "label": "Chương Mỹ"
  },
  {
    "slug": "dan-phuong",
    "label": "Đan Phượng"
  },
  {
    "slug": "dong-anh",
    "label": "Đông Anh"
  },
  {
    "slug": "dong-da",
    "label": "Đống Đa"
  },
  {
    "slug": "gia-lam",
    "label": "Gia Lâm"
  },
  {
    "slug": "ha-dong",
    "label": "Hà Đông"
  },
  {
    "slug": "hai-ba-trung",
    "label": "Hai Bà Trưng"
  },
  {
    "slug": "hoai-duc",
    "label": "Hoài Đức"
  },
  {
    "slug": "hoan-kiem",
    "label": "Hoàn Kiếm"
  },
  {
    "slug": "hoang-mai",
    "label": "Hoàng Mai"
  },
  {
    "slug": "long-bien",
    "label": "Long Biên"
  },
  {
    "slug": "nam-tu-liem",
    "label": "Nam Từ Liêm"
  },
  {
    "slug": "quoc-oai",
    "label": "Quốc Oai"
  },
  {
    "slug": "tay-ho",
    "label": "Tây Hồ"
  },
  {
    "slug": "thach-that",
    "label": "Thạch Thất"
  },
  {
    "slug": "thanh-tri",
    "label": "Thanh Trì"
  },
  {
    "slug": "thanh-xuan",
    "label": "Thanh Xuân"
  },
  {
    "slug": "son-tay",
    "label": "Sơn Tây"
  }
])

/** Asking-price bands in tỷ đồng; each includes its lower bound and excludes its upper bound. */
export const HOUSENOW_PRICE_BANDS = Object.freeze([
  {
    "id": "duoi-3-ty",
    "label": "Dưới 3 tỷ",
    "min": 0,
    "max": 3
  },
  {
    "id": "3-5-ty",
    "label": "3–5 tỷ",
    "min": 3,
    "max": 5
  },
  {
    "id": "5-7-ty",
    "label": "5–7 tỷ",
    "min": 5,
    "max": 7
  },
  {
    "id": "7-10-ty",
    "label": "7–10 tỷ",
    "min": 7,
    "max": 10
  },
  {
    "id": "10-15-ty",
    "label": "10–15 tỷ",
    "min": 10,
    "max": 15
  },
  {
    "id": "15-30-ty",
    "label": "15–30 tỷ",
    "min": 15,
    "max": 30
  },
  {
    "id": "tu-30-ty",
    "label": "Từ 30 tỷ",
    "min": 30,
    "max": null
  }
])

/** [type slug, district slug, listings, listings per price band in HOUSENOW_PRICE_BANDS order] */
export const HOUSENOW_ROWS = Object.freeze(/** @type {[string, string, number, number[]][]} */ ([
  ["can-ho-chung-cu", "ba-dinh", 148, [0, 2, 2, 22, 55, 55, 12]],
  ["can-ho-chung-cu", "bac-tu-liem", 429, [10, 105, 99, 94, 61, 48, 12]],
  ["can-ho-chung-cu", "cau-giay", 1110, [1, 84, 216, 418, 290, 68, 33]],
  ["can-ho-chung-cu", "chuong-my", 1, [1, 0, 0, 0, 0, 0, 0]],
  ["can-ho-chung-cu", "dan-phuong", 65, [17, 45, 2, 1, 0, 0, 0]],
  ["can-ho-chung-cu", "dong-anh", 65, [5, 40, 8, 5, 2, 4, 1]],
  ["can-ho-chung-cu", "dong-da", 263, [3, 13, 19, 74, 89, 54, 11]],
  ["can-ho-chung-cu", "gia-lam", 593, [259, 276, 45, 8, 5, 0, 0]],
  ["can-ho-chung-cu", "ha-dong", 745, [45, 265, 267, 109, 43, 12, 4]],
  ["can-ho-chung-cu", "hai-ba-trung", 321, [0, 21, 74, 113, 63, 37, 13]],
  ["can-ho-chung-cu", "hoai-duc", 184, [11, 75, 52, 43, 3, 0, 0]],
  ["can-ho-chung-cu", "hoan-kiem", 14, [0, 0, 0, 3, 0, 1, 10]],
  ["can-ho-chung-cu", "hoang-mai", 1063, [60, 455, 378, 145, 21, 4, 0]],
  ["can-ho-chung-cu", "long-bien", 410, [18, 89, 151, 83, 43, 17, 9]],
  ["can-ho-chung-cu", "nam-tu-liem", 1798, [148, 554, 449, 404, 180, 44, 19]],
  ["can-ho-chung-cu", "quoc-oai", 1, [1, 0, 0, 0, 0, 0, 0]],
  ["can-ho-chung-cu", "tay-ho", 610, [0, 31, 51, 193, 119, 165, 51]],
  ["can-ho-chung-cu", "thach-that", 13, [10, 3, 0, 0, 0, 0, 0]],
  ["can-ho-chung-cu", "thanh-tri", 193, [10, 64, 98, 13, 8, 0, 0]],
  ["can-ho-chung-cu", "thanh-xuan", 867, [2, 45, 225, 377, 155, 59, 4]],
  ["ban-nha-rieng-ngo-hem", "ba-dinh", 125, [0, 3, 8, 35, 24, 45, 10]],
  ["ban-nha-rieng-ngo-hem", "bac-tu-liem", 152, [4, 10, 26, 49, 24, 30, 9]],
  ["ban-nha-rieng-ngo-hem", "cau-giay", 198, [1, 1, 9, 45, 68, 57, 17]],
  ["ban-nha-rieng-ngo-hem", "chuong-my", 7, [3, 3, 0, 1, 0, 0, 0]],
  ["ban-nha-rieng-ngo-hem", "dong-anh", 14, [0, 10, 3, 1, 0, 0, 0]],
  ["ban-nha-rieng-ngo-hem", "dong-da", 347, [1, 13, 22, 72, 100, 106, 33]],
  ["ban-nha-rieng-ngo-hem", "gia-lam", 5, [0, 2, 3, 0, 0, 0, 0]],
  ["ban-nha-rieng-ngo-hem", "ha-dong", 31, [3, 2, 4, 11, 8, 3, 0]],
  ["ban-nha-rieng-ngo-hem", "hai-ba-trung", 293, [2, 28, 37, 83, 73, 56, 14]],
  ["ban-nha-rieng-ngo-hem", "hoai-duc", 13, [0, 10, 3, 0, 0, 0, 0]],
  ["ban-nha-rieng-ngo-hem", "hoan-kiem", 8, [0, 3, 3, 1, 0, 0, 1]],
  ["ban-nha-rieng-ngo-hem", "hoang-mai", 180, [1, 8, 32, 49, 18, 66, 6]],
  ["ban-nha-rieng-ngo-hem", "long-bien", 154, [2, 1, 38, 44, 37, 29, 3]],
  ["ban-nha-rieng-ngo-hem", "nam-tu-liem", 69, [0, 7, 12, 22, 17, 8, 3]],
  ["ban-nha-rieng-ngo-hem", "quoc-oai", 3, [0, 3, 0, 0, 0, 0, 0]],
  ["ban-nha-rieng-ngo-hem", "son-tay", 1, [0, 0, 0, 0, 1, 0, 0]],
  ["ban-nha-rieng-ngo-hem", "tay-ho", 61, [1, 2, 1, 9, 14, 24, 10]],
  ["ban-nha-rieng-ngo-hem", "thach-that", 1, [0, 0, 1, 0, 0, 0, 0]],
  ["ban-nha-rieng-ngo-hem", "thanh-tri", 41, [2, 8, 13, 11, 7, 0, 0]],
  ["ban-nha-rieng-ngo-hem", "thanh-xuan", 77, [1, 2, 8, 15, 22, 27, 2]],
  ["ban-nha-mat-pho-mat-tien", "ba-dinh", 54, [0, 0, 1, 3, 4, 19, 27]],
  ["ban-nha-mat-pho-mat-tien", "bac-tu-liem", 33, [0, 0, 0, 1, 2, 18, 12]],
  ["ban-nha-mat-pho-mat-tien", "cau-giay", 60, [1, 0, 0, 2, 5, 17, 35]],
  ["ban-nha-mat-pho-mat-tien", "chuong-my", 2, [0, 2, 0, 0, 0, 0, 0]],
  ["ban-nha-mat-pho-mat-tien", "dong-anh", 4, [1, 0, 2, 0, 0, 1, 0]],
  ["ban-nha-mat-pho-mat-tien", "dong-da", 97, [0, 0, 0, 1, 11, 29, 56]],
  ["ban-nha-mat-pho-mat-tien", "gia-lam", 2, [0, 0, 0, 1, 0, 1, 0]],
  ["ban-nha-mat-pho-mat-tien", "ha-dong", 17, [0, 0, 1, 3, 6, 4, 3]],
  ["ban-nha-mat-pho-mat-tien", "hai-ba-trung", 85, [0, 0, 0, 5, 7, 19, 54]],
  ["ban-nha-mat-pho-mat-tien", "hoai-duc", 5, [0, 2, 0, 0, 3, 0, 0]],
  ["ban-nha-mat-pho-mat-tien", "hoan-kiem", 8, [1, 0, 0, 1, 0, 0, 6]],
  ["ban-nha-mat-pho-mat-tien", "hoang-mai", 67, [0, 0, 1, 6, 9, 47, 4]],
  ["ban-nha-mat-pho-mat-tien", "long-bien", 47, [1, 0, 0, 5, 10, 18, 13]],
  ["ban-nha-mat-pho-mat-tien", "nam-tu-liem", 19, [1, 0, 1, 3, 3, 6, 5]],
  ["ban-nha-mat-pho-mat-tien", "quoc-oai", 2, [0, 1, 0, 1, 0, 0, 0]],
  ["ban-nha-mat-pho-mat-tien", "tay-ho", 19, [0, 0, 0, 1, 1, 3, 14]],
  ["ban-nha-mat-pho-mat-tien", "thach-that", 1, [0, 0, 0, 0, 0, 0, 1]],
  ["ban-nha-mat-pho-mat-tien", "thanh-tri", 6, [0, 1, 2, 1, 0, 1, 1]],
  ["ban-nha-mat-pho-mat-tien", "thanh-xuan", 24, [0, 0, 0, 1, 3, 10, 10]],
  ["ban-nha-biet-thu-lien-ke", "ba-dinh", 7, [0, 0, 0, 0, 0, 0, 7]],
  ["ban-nha-biet-thu-lien-ke", "bac-tu-liem", 4, [0, 0, 0, 0, 0, 1, 3]],
  ["ban-nha-biet-thu-lien-ke", "cau-giay", 3, [0, 0, 0, 0, 0, 0, 3]],
  ["ban-nha-biet-thu-lien-ke", "dan-phuong", 9, [1, 0, 0, 0, 2, 6, 0]],
  ["ban-nha-biet-thu-lien-ke", "dong-anh", 4, [0, 0, 0, 0, 0, 4, 0]],
  ["ban-nha-biet-thu-lien-ke", "gia-lam", 2, [0, 0, 0, 0, 0, 1, 1]],
  ["ban-nha-biet-thu-lien-ke", "ha-dong", 29, [0, 0, 0, 0, 2, 14, 13]],
  ["ban-nha-biet-thu-lien-ke", "hai-ba-trung", 2, [0, 0, 0, 0, 0, 0, 2]],
  ["ban-nha-biet-thu-lien-ke", "hoai-duc", 24, [0, 0, 0, 0, 0, 15, 9]],
  ["ban-nha-biet-thu-lien-ke", "hoang-mai", 14, [0, 0, 0, 0, 0, 0, 14]],
  ["ban-nha-biet-thu-lien-ke", "long-bien", 13, [0, 0, 0, 0, 0, 1, 12]],
  ["ban-nha-biet-thu-lien-ke", "nam-tu-liem", 27, [0, 0, 0, 0, 1, 5, 21]],
  ["ban-nha-biet-thu-lien-ke", "quoc-oai", 1, [0, 0, 0, 0, 1, 0, 0]],
  ["ban-nha-biet-thu-lien-ke", "tay-ho", 5, [0, 0, 0, 0, 0, 0, 5]],
  ["ban-nha-biet-thu-lien-ke", "thanh-xuan", 1, [0, 0, 0, 0, 0, 0, 1]],
  ["ban-shophouse-nha-pho-thuong-mai", "dan-phuong", 1, [0, 0, 0, 0, 1, 0, 0]],
  ["ban-shophouse-nha-pho-thuong-mai", "dong-anh", 2, [0, 0, 0, 0, 2, 0, 0]],
  ["ban-shophouse-nha-pho-thuong-mai", "gia-lam", 1, [0, 0, 0, 0, 1, 0, 0]],
  ["ban-shophouse-nha-pho-thuong-mai", "ha-dong", 1, [0, 0, 0, 0, 1, 0, 0]],
  ["ban-shophouse-nha-pho-thuong-mai", "hoai-duc", 1, [0, 0, 0, 0, 1, 0, 0]],
  ["ban-shophouse-nha-pho-thuong-mai", "hoang-mai", 1, [0, 0, 0, 0, 0, 1, 0]],
  ["ban-shophouse-nha-pho-thuong-mai", "long-bien", 1, [0, 0, 0, 0, 0, 1, 0]],
  ["ban-shophouse-nha-pho-thuong-mai", "nam-tu-liem", 2, [0, 0, 0, 0, 1, 0, 1]],
  ["ban-shophouse-nha-pho-thuong-mai", "tay-ho", 1, [0, 0, 0, 0, 0, 0, 1]],
]))
