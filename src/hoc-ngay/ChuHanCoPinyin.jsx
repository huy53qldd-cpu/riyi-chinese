/* =============================================================================
   CHỮ TRUNG CÓ PINYIN DÙNG CHUNG CHO CÁC MÀN HỌC / LUYỆN TẬP HẰNG NGÀY
   =============================================================================
   Thay cho ChuNhat (furigana) của Riyi Nihongo. Một chỗ duy nhất quyết định cách vẽ chữ
   Trung của luồng này, luôn qua thành phần ChuTrung có sẵn (lang="zh-CN", font Noto Sans SC,
   pinyin ruby ở phía trên, thanh điệu gốc).

   - Có mảng pinyin (từng chữ, dấu câu để trống) → ChuTrung có pinyin ruby.
   - Không có pinyin (đề chỉ hiện chữ, hoặc đề trộn tiếng Việt như câu "sắp xếp đoạn") → vẽ chữ
     thường nhưng VẪN gắn lang="zh-CN" cho từng đoạn chữ Hán (qua VanBanPha).
   Pinyin ẩn / hiện ở màn Luyện tập do lớp .khong-furigana (index.css), không do thành phần này.
   ============================================================================= */

import ChuTrung, { ghepAmTiet } from "../thanh-phan/ChuTrung.jsx";
import VanBanPha from "../thanh-phan/VanBanPha.jsx";

/**
 * @param {string} chu       Chữ Trung (có thể kèm dấu câu)
 * @param {string[]} [pinyin]  pinyin TỪNG CHỮ, cùng độ dài với `chu` (dấu câu để "")
 * @param {string} coRieng   cỡ chữ (chuỗi CSS)
 */
export default function ChuHanCoPinyin({ chu, pinyin = null, coRieng = "1.25rem", className = "" }) {
  if (pinyin?.length) {
    return <ChuTrung amTiet={ghepAmTiet(String(chu), pinyin)} coRieng={coRieng} className={className} />;
  }
  return (
    <p lang="zh-CN" className={`font-trung m-0 leading-[1.5] whitespace-pre-line ${className}`} style={{ fontSize: coRieng }}>
      <VanBanPha noiDung={String(chu)} />
    </p>
  );
}

/** Câu / từ Trung có pinyin kèm dòng nghĩa tiếng Việt: dùng ở khung nhận xét và màn học. */
export function CauCoNghia({ trung, pinyin, viet, nguoi = "", ghiChuBienDieu = null, coRieng = "1.25rem" }) {
  return (
    <div className="flex flex-col gap-0.5">
      {nguoi && <span className="text-chu-mo text-[length:var(--co-chu-latin-nho)] font-bold">{nguoi}</span>}
      <ChuHanCoPinyin chu={trung} pinyin={pinyin} coRieng={coRieng} />
      {viet && <span className="text-[length:var(--co-chu-latin-nho)] leading-snug">→ {viet}</span>}
      {ghiChuBienDieu && (
        <span className="text-chu-mo text-[length:var(--co-chu-latin-nho)] leading-snug italic">
          <VanBanPha noiDung={ghiChuBienDieu} />
        </span>
      )}
    </div>
  );
}
