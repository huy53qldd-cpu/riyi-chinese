/* =============================================================================
   TẢI DỮ LIỆU CỦA LUỒNG "HỌC HẰNG NGÀY" (khoá Tiếng Trung cơ bản, quyết định 18.95)
   =============================================================================
   Dữ liệu tĩnh nằm ở public/du-lieu/hoc-ngay/ (do cong-cu/dung-hoc-ngay-co-ban.py dựng):
     giao-trinh-hsk{N}.json   toàn bộ bài của cấp (bản gọn) — như giao-trinh-n5.json của Nihongo
     hsk{N}/bai-K.json        một bài đầy đủ (K = số bài toàn lộ trình)
     chu-han-hsk{N}.json      chữ Hán của cấp
     chu-gan-giong.json       chữ gần giống nhau
     nghe-hsk{N}.json         câu nghe (chỉ HSK 1, 2, 4)
     doc-hsk{N}.json          câu đọc hiểu
     pinyin.json              khoá Pinyin (Bài 0)
   Mỗi hàm tải trả về MỘT hàm cố định theo cấp (cùng cấp → cùng hàm), vì useTaiDuLieu
   so sánh hàm để biết khi nào phải tải lại.
   ============================================================================= */

import { taiDanhSachAmTiet } from "../am-thanh/phatAm.js";

const GOC = `${import.meta.env.BASE_URL}du-lieu/hoc-ngay/`;

const boNho = new Map();
function taiJson(ten) {
  if (!boNho.has(ten)) {
    boNho.set(
      ten,
      fetch(`${GOC}${ten}`, { cache: "no-cache" }).then((r) => {
        if (!r.ok) throw new Error("khong-tai-duoc");
        return r.json();
      }),
    );
  }
  return boNho.get(ten).catch((e) => {
    boNho.delete(ten); // lỗi mạng: lần sau tải lại
    throw e;
  });
}

export const CAC_CAP_HSK = ["HSK1", "HSK2", "HSK3", "HSK4", "HSK5", "HSK6"];
// Cấp có file bài nghe (HSK 3: quyết định 18.96; HSK 5, 6 chưa có: 18.99)
const CAP_CO_NGHE = ["HSK1", "HSK2", "HSK4"];
const soCap = (cap) => Number(String(cap).slice(3));

const lamTheoCap = (tao) => Object.fromEntries(CAC_CAP_HSK.map((c) => [c, tao(c)]));

/** Toàn bộ bài của cấp (bản gọn): { baiHoc: [...] }. */
export const TAI_GIAO_TRINH = lamTheoCap((c) => () => taiJson(`giao-trinh-hsk${soCap(c)}.json`));
/** Chữ Hán của cấp: { danhSach: [...] }. */
export const TAI_CHU_HAN = lamTheoCap((c) => () => taiJson(`chu-han-hsk${soCap(c)}.json`));
/** Câu đọc hiểu của cấp: { mondai: [...] }. */
export const TAI_DOC = lamTheoCap((c) => () => taiJson(`doc-hsk${soCap(c)}.json`));
/** Câu nghe của cấp: { cau: [...] }. Cấp không có file nghe thì trả về rỗng. */
export const TAI_NGHE = lamTheoCap((c) =>
  CAP_CO_NGHE.includes(c) ? () => taiJson(`nghe-hsk${soCap(c)}.json`) : () => Promise.resolve({ cau: [] }),
);
/** Chữ gần giống nhau: { giong: { chữ: [chữ...] } }. */
export const taiChuGanGiong = () => taiJson("chu-gan-giong.json");
/** Khoá Pinyin (Bài 0): hai buổi, dùng cho BaiKhong.jsx. */
export const taiPinyinKhoa = () => taiJson("pinyin.json");
/** Danh sách âm tiết có ghi âm đã tải xong (câu kiểm tra Pinyin chỉ hỏi âm có tiếng). */
export const taiAmTietSanSang = () => taiDanhSachAmTiet().then(() => true);

// Cấp dưới liền kề, để bài đầu cấp lấy thêm câu ngữ pháp ôn lại; HSK 1 không có
export const CAP_TRUOC = { HSK2: "HSK1", HSK3: "HSK2", HSK4: "HSK3" };

// Hàm tải một bài: nhớ theo (cấp, bài) để luôn trả về cùng một hàm
const hamBai = new Map();
export function hamTaiBai(cap, soBai) {
  const khoa = `${cap}-${soBai}`;
  if (!hamBai.has(khoa)) hamBai.set(khoa, () => taiJson(`hsk${soCap(cap)}/bai-${soBai}.json`));
  return hamBai.get(khoa);
}
