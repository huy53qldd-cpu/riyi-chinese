/* =============================================================================
   LỊCH ÔN TẬP NGẮT QUÃNG — PHẦN LƯU TRỮ (khoá Tiếng Trung cơ bản)
   =============================================================================
   Chép phần cần thiết từ on-tap/onTap.js của Riyi Nihongo (quyết định 7.73, 7.90).
   Màn Ôn tập (OnTapHomNay, câu gõ pinyin số thanh...) do bước sau làm; ở bước này chỉ có
   phần GHI: làm SAI một câu ở Học / Luyện tập thì mục đó vào lịch ôn, lưu trên Firestore ở
   trường MỚI `onTapCoBan` (không đụng trường `onTap` nếu sau này Phần 1 có):

       onTapCoBan: {
         "hsk1-03-07":     { m: 2, h: "2026-11-10" },   // từ vựng: mã của từ
         "kj-hsk1-人":     { m: 0, h: "2026-11-04" },   // chữ Hán: kj-<cấp>-<chữ>
         "hsk2-02-bt5":    { m: 0, h: "2026-11-04" },   // câu bài tập ngữ pháp
       }
         m  số lần làm đúng liên tiếp (0 = mới vào hoặc vừa làm sai)
         h  ngày đến hạn ôn, theo giờ máy người học

   LỊCH ÔN (giữ như Nihongo): vào lịch thì hôm sau ôn lần đầu. Làm đúng thì lần ôn sau cách
   3 → 7 → 14 → 30 → 60 → 120 ngày. Làm sai thì về mức 0, ôn lại sau 1 ngày.
   ============================================================================= */

import { congNgay } from "../nguoi-dung/nhatKy.js";
import { BAI_CUA_CAP } from "./hocNgay.js";

// Khoảng cách (ngày) tới lần ôn sau, theo số lần đúng liên tiếp m
const KHOANG = [1, 3, 7, 14, 30, 60, 120];
const LA_NGAY = /^\d{4}-\d{2}-\d{2}$/;

/** Mã ôn tập của một chữ Hán: "kj-hsk1-人". */
export function maChuHan(cap, chu) {
  return `kj-${cap.toLowerCase()}-${chu}`;
}

/** Cấp của một mã ôn tập ("hsk1-01-07" → "HSK1", "kj-hsk4-力" → "HSK4"); không rõ thì null. */
export function capCuaMa(ma) {
  const cap = (ma.startsWith("kj-") ? ma.slice(3) : ma).slice(0, 4).toUpperCase();
  return cap in BAI_CUA_CAP && cap !== "PINYIN" ? cap : null;
}

/** Giữ lại các mục hợp lệ của dữ liệu đọc từ Firestore. */
export function chuanHoaOnTap(thu) {
  if (!thu || typeof thu !== "object") return {};
  return Object.fromEntries(
    Object.entries(thu).filter(
      ([ma, v]) => capCuaMa(ma) && Number.isInteger(v?.m) && v.m >= 0 && typeof v.h === "string" && LA_NGAY.test(v.h),
    ),
  );
}

// Mỗi ngày ôn tối đa 30 câu (quyết định 18.96); số câu đã ôn trong ngày đếm ở nhatKy[ngày].onTap
export const SO_CAU_MOI_NGAY = 30;

/** Số câu ôn tập đến hạn hôm nay mà người học còn được ôn (hiện ở trang chủ). */
export function soCauOnHomNay(onTap, nhatKyHomNay, homNay) {
  const den = Object.values(onTap).filter((m) => m.h <= homNay).length;
  return Math.min(den, Math.max(0, SO_CAU_MOI_NGAY - (nhatKyHomNay?.onTap ?? 0)));
}

/** Mục vừa vào lịch: hôm sau ôn lần đầu. */
export function mucMoi(homNay) {
  return { m: 0, h: congNgay(homNay, KHOANG[0]) };
}

/** Lịch mới của một mục sau khi trả lời một câu ôn (dùng ở bước sau, khi có màn Ôn tập). */
export function sauKhiTraLoi(muc, dung, homNay) {
  const m = dung ? (muc?.m ?? 0) + 1 : 0;
  return { m, h: congNgay(homNay, KHOANG[Math.min(m, KHOANG.length - 1)]) };
}

/**
 * Mã ôn tập của một câu vừa làm SAI ở Học / Luyện tập (quyết định 7.90); không ứng với mục
 * nào (câu đọc, nghe, khoá Pinyin) thì null.
 *   "hsk1-03-07-nghia" | "-nguoc" | "-doc" → từ "hsk1-03-07"
 *   "hsk2-02-bt1"                          → câu ngữ pháp
 *   "kj-人", "kjg-人", câu có chuOn         → chữ Hán của cấp
 */
export function maOnCuaCau(cau, cap) {
  if (!cau?.id || !cap || cap === "PINYIN") return null;
  const id = String(cau.id);
  const tu = id.match(/^(hsk[1-6]-\d+-\d+)-(nghia|nguoc|doc)$/);
  if (tu) return tu[1];
  if (/^hsk[1-6]-\d+-bt\d+$/.test(id)) return id;
  const chu = id.match(/^kjg?-(.)$/u);
  if (chu) return maChuHan(cap, chu[1]);
  if (cau.chuOn) return maChuHan(cap, cau.chuOn);
  return null;
}
