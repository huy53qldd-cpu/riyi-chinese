/* =============================================================================
   ĐOẠN VĂN CỦA CÂU ĐỌC HIỂU (chép từ Riyi Nihongo, quyết định 7.63)
   =============================================================================

   Hiện phía trên đề của câu hỏi đọc hiểu (hocNgay.js, cauDocHieu). Mỗi mục là:
     { loai: "van", nguoi?: "刘明", trung: "...", pinyin: [...], ghiChuBienDieu? }
   một lời thoại hoặc một đoạn văn (xuống dòng giữ nguyên). Chữ Trung vẽ bằng ChuTrung
   (lang="zh-CN"); pinyin bị ẩn nếu màn đang ở lớp .khong-furigana (Luyện tập).
   Dữ liệu hiện chưa có đoạn dạng bảng như đề JLPT.
   ============================================================================= */

import ChuHanCoPinyin from "./ChuHanCoPinyin.jsx";

const CO_CHU = "1.125rem";

export default function DoanVan({ huongDan, doan }) {
  return (
    <div className="bg-nen-phu flex flex-col gap-3 rounded-[var(--bo-goc)] p-3.5">
      {huongDan && <p className="text-chu-mo m-0 text-[length:var(--co-chu-latin-nho)] leading-snug">{huongDan}</p>}
      {doan.map((d, i) => (
        <div key={i} className="flex flex-col gap-0.5">
          {d.nguoi && <span className="text-chu-mo text-[length:var(--co-chu-latin-nho)] font-bold">{d.nguoi}</span>}
          <ChuHanCoPinyin chu={d.trung} pinyin={d.pinyin} coRieng={CO_CHU} className="[overflow-wrap:anywhere]" />
        </div>
      ))}
    </div>
  );
}
