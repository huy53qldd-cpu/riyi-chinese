/* =============================================================================
   THI THỬ HSK — LƯU ĐIỂM LÊN TÀI KHOẢN (quyết định 18.59, 18.95)
   =============================================================================

   nguoiDung/{uid}.thiThu.<MÃ ĐỀ> = {
     lanCuoi: { nghe, doc, tong, dat, luc, viet? },  lần nộp gần nhất   (có từ trước)
     cao:     { ... }                                lần có tổng điểm cao nhất
     soLan:   số lần đã nộp
     lich:    [ { n, t, m, p:[nghe, doc] }, ... ]    LỊCH SỬ từng lần, cho biểu đồ
   }
   `lich` là trường MỚI nằm trong mục thiThu.<MÃ> (luật firestore.rules chỉ giới
   hạn khoá ngoài cùng nên không cần sửa). n = ngày "yyyy-mm-dd", t = tổng điểm,
   m = điểm tối đa của đề (200), p = điểm Nghe, Đọc. Dữ liệu cũ (chưa có `lich`)
   vẫn đọc được: lần gần nhất `lanCuoi` được dùng làm một điểm của biểu đồ, và
   khi ghi lần đầu sau nâng cấp thì điểm cũ đó được chép vào `lich`.
   Chế độ khách không lưu lên tài khoản; chỉ nhớ "lần trước" trên máy.
   ============================================================================= */

import { layDichVu } from "../firebase/khoiTao.js";

const KHOA_KHACH = "riyi-thi-thu-lan-cuoi";
const SO_LAN_GIU = 40;

/** Ngày hôm nay dạng "yyyy-mm-dd" theo giờ máy. */
function homNay() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Điểm thi thử đã lưu của một người: { "<MÃ>": {lanCuoi, cao, soLan, lich?} }. */
export async function docKetQuaThiThu(uid) {
  if (!uid) return {};
  try {
    const [{ db }, { doc, getDoc }] = await Promise.all([layDichVu(), import("firebase/firestore")]);
    const anh = await getDoc(doc(db, "nguoiDung", uid));
    return anh.exists() ? (anh.data().thiThu ?? {}) : {};
  } catch {
    return {};
  }
}

/** Lịch sử các lần làm của một đề (cũ → mới), kể cả dữ liệu cũ chưa có `lich`. */
export function lichSuCuaDe(mucDe) {
  if (!mucDe) return [];
  if (Array.isArray(mucDe.lich) && mucDe.lich.length) return mucDe.lich;
  const l = mucDe.lanCuoi;
  if (!l || typeof l.tong !== "number") return [];
  return [{ n: (l.luc ?? "").slice(0, 10) || homNay(), t: l.tong, m: 200, p: [l.nghe ?? 0, l.doc ?? 0] }];
}

/**
 * Lưu điểm một lần nộp. `cu` là mục đã lưu trước đó của đề này (nếu có), để giữ
 * lại lần cao nhất và lịch sử. `diem` = { nghe, doc, tong, dat, luc, viet? };
 * `toiDa` = điểm tối đa của đề.
 * @returns {Promise<false | object>} false nếu không lưu được, ngược lại là mục mới của đề
 */
export async function ghiKetQuaThiThu(uid, ma, diem, cu, toiDa = 200) {
  if (!uid) return false;
  const lan = { n: homNay(), t: diem.tong, m: toiDa, p: [diem.nghe, diem.doc] };
  const lich = [...lichSuCuaDe(cu), lan].slice(-SO_LAN_GIU);
  const cao = !cu?.cao || diem.tong >= cu.cao.tong ? diem : cu.cao;
  const soLan = (cu?.soLan ?? (cu?.lanCuoi ? 1 : 0)) + 1;
  try {
    const [{ db }, { doc, setDoc }] = await Promise.all([layDichVu(), import("firebase/firestore")]);
    // Ghi cả số lần cụ thể (không dùng increment) để khớp với bản `lich` vừa tính
    await setDoc(
      doc(db, "nguoiDung", uid),
      { thiThu: { [ma]: { lanCuoi: diem, cao, soLan, lich } } },
      { merge: true },
    );
    return { lanCuoi: diem, cao, soLan, lich };
  } catch {
    return false;
  }
}

/* -----------------------------------------------------------------------------
   Khách: chỉ nhớ "lần trước" của từng đề trên máy này (giống Nihongo)
   ----------------------------------------------------------------------------- */
export function docLanCuoiKhach() {
  try {
    return JSON.parse(localStorage.getItem(KHOA_KHACH)) ?? {};
  } catch {
    return {};
  }
}

export function luuLanCuoiKhach(ma, diem) {
  try {
    localStorage.setItem(
      KHOA_KHACH,
      JSON.stringify({ ...docLanCuoiKhach(), [ma]: { ...diem, ngay: homNay() } }),
    );
  } catch {
    // máy chặn lưu trữ: bỏ qua, chỉ là tiện ích
  }
}
