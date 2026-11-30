/* =============================================================================
   TIẾN ĐỘ CỦA KHÁCH, LƯU TRÊN MÁY (chép từ Riyi Nihongo, quyết định 7.106 mục 4a)
   =============================================================================
   Khách vẫn học được bài đầu của cấp đang chọn; các phần đã làm ĐÚNG được nhớ trong
   localStorage theo từng cấp, nên tải lại trang hay đóng app mở lại vẫn còn. Khi khách
   đăng nhập tài khoản MỚI thì tiến độ của cấp đang chọn được chuyển lên tài khoản
   (NguoiDung.jsx dùng docTienDoKhach, coTienDoKhach) rồi xoá khỏi máy.
   Dạng lưu: { HSK1: { hoc: ["tv"], xong: false, luyen: { tv: [...], ... } }, PINYIN: {...} }
   KHOÁ RIÊNG của khoá Tiếng Trung cơ bản, không đụng tới dữ liệu khách của phần khác.
   localStorage có thể bị chặn nên mọi thao tác bọc try, hỏng thì coi như chưa có gì.
   ============================================================================= */

const KHOA = "riyi-trung-co-ban-khach-tien-do";
const PHAN_LUYEN = ["tv", "np", "kj", "nghe", "doc"];

export const tienDoKhachTrong = () => ({ hoc: [], xong: false, luyen: Object.fromEntries(PHAN_LUYEN.map((p) => [p, []])) });

function docTatCa() {
  try {
    const v = JSON.parse(localStorage.getItem(KHOA));
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

const laDanhSach = (x) => (Array.isArray(x) ? x.filter((v) => typeof v === "string") : []);

/** Tiến độ đã nhớ của cấp `cap` (luôn đủ khoá). */
export function docTienDoKhach(cap) {
  const t = docTatCa()[cap];
  return {
    hoc: laDanhSach(t?.hoc),
    xong: t?.xong === true, // đã xong mọi phần Học của bài đầu cấp
    luyen: Object.fromEntries(PHAN_LUYEN.map((p) => [p, laDanhSach(t?.luyen?.[p])])),
  };
}

export function ghiTienDoKhach(cap, tienDo) {
  try {
    localStorage.setItem(KHOA, JSON.stringify({ ...docTatCa(), [cap]: tienDo }));
  } catch {
    // máy chặn lưu trữ: vẫn dùng được trong lần mở này
  }
}

/** Có tiến độ nào của cấp này không (để biết có gì để chuyển lên tài khoản). */
export function coTienDoKhach(cap) {
  const t = docTienDoKhach(cap);
  return t.hoc.length > 0 || PHAN_LUYEN.some((p) => t.luyen[p].length > 0);
}

export function xoaTienDoKhach() {
  try {
    localStorage.removeItem(KHOA);
  } catch {
    // bỏ qua
  }
}
