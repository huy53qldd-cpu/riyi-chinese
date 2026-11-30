/* =============================================================================
   GÕ PINYIN SỐ THANH (câu gõ của Ôn tập, quyết định 18.96, mục 4)
   =============================================================================
   Thay cho on-tap/romaji.js (gõ romaji → kana) của Riyi Nihongo.

   Người học gõ pinyin kèm SỐ THANH ngay sau mỗi âm tiết:
       ni3hao3   →  ô xem trước hiện  nǐhǎo
       lv4       →  lǜ            (v = ü; cũng nhận "u:" và "ü")
       ma5, ma   →  thanh nhẹ (số 5, số 0 hoặc không ghi số đều là thanh nhẹ)

   CHẤM: khớp cả chữ cái lẫn thanh điệu; bỏ qua hoa / thường, dấu cách, dấu nối, dấu nháy.
   Sai thanh là sai ("ni2hao3" không đúng "nǐ hǎo").
   Thanh nhẹ: đáp án thanh nhẹ ghi "ma5" hay "ma" đều đúng; đáp án thanh 1–4 mà người học
   không ghi số (hoặc ghi 5) thì sai.
   ============================================================================= */

import { danhDauThanh, tachThanh } from "../am-thanh/dauThanh.js";

/** Chuẩn hoá chữ người học gõ: chữ thường, u: / ü → v, chỉ giữ chữ cái a–z, số và dấu cách. */
function lamSachGo(s) {
  return String(s ?? "")
    .toLowerCase()
    .replace(/u:/g, "v")
    .replace(/ü/g, "v")
    .replace(/[^a-z0-9\s]/g, "");
}

/**
 * Chữ hiện ở ô xem trước: số thanh 1–4 đổi thành dấu thanh đặt trên âm tiết đứng ngay trước nó
 * (ni3 → nǐ); số 5 và 0 (thanh nhẹ) bỏ đi; v → ü. Dấu cách giữ nguyên.
 */
export function xemTruocGo(go) {
  let ra = "";
  let dem = ""; // âm tiết đang gõ dở (chưa có số thanh)
  for (const c of lamSachGo(go)) {
    if (c >= "1" && c <= "4") {
      ra += danhDauThanh(dem.replace(/v/g, "ü"), Number(c));
      dem = "";
    } else if (c === "5" || c === "0") {
      ra += dem.replace(/v/g, "ü");
      dem = "";
    } else if (/\s/.test(c)) {
      ra += dem.replace(/v/g, "ü") + " ";
      dem = "";
    } else if (/[0-9]/.test(c)) {
      // số khác (6–9): bỏ qua
    } else {
      dem += c;
    }
  }
  return (ra + dem.replace(/v/g, "ü")).trim();
}

/** Dạng so sánh của chữ người học gõ: chữ cái + số thanh 1–4, bỏ số 5 / 0 (thanh nhẹ). */
function dangSoSanhGo(go) {
  return lamSachGo(go).replace(/[\s05]/g, "");
}

/**
 * Dạng so sánh của đáp án có dấu thanh. `dapAn` là chuỗi ("nǐ hǎo", "nǐhǎo") hoặc mảng âm tiết
 * (["nǐ", "hǎo"]). Mỗi âm tiết tách bằng tachThanh: chữ cái gốc + số thanh (thanh nhẹ không số).
 */
function dangSoSanhDapAn(dapAn) {
  const dsAm = Array.isArray(dapAn) ? dapAn : String(dapAn ?? "").split(/[\s'’\-·]+/);
  return dsAm
    .filter(Boolean)
    .map((a) => {
      const { am, thanh } = tachThanh(a);
      return am.replace(/[^a-z]/g, "") + (thanh >= 1 && thanh <= 4 ? thanh : "");
    })
    .join("");
}

/**
 * Người học gõ `go` có khớp đáp án `dapAn` không. `dapAn` có thể là một đáp án hoặc mảng các
 * đáp án chấp nhận được (chữ chung nhiều cách đọc).
 */
export function khopPinyin(go, dapAn) {
  const g = dangSoSanhGo(go);
  if (!g) return false;
  const cacDapAn = Array.isArray(dapAn) && dapAn.some(Array.isArray) ? dapAn : [dapAn];
  return cacDapAn.some((d) => dangSoSanhDapAn(d) === g);
}
