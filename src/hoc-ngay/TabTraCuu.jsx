/* =============================================================================
   TAB TRA CỨU (chép từ nhat/TabTraCuu.jsx của Riyi Nihongo, quyết định 7.98b; khoá Tiếng
   Trung cơ bản, 18.95)
   =============================================================================
   Gộp Chữ Hán, Từ vựng, Ngữ pháp vào một tab của thanh dưới. Ba nút chuyển ở đầu tab; mỗi
   mục giữ ô tìm kiếm và hàng chọn cấp HSK 1–6 của nó. Mục đang xem nhớ trên máy (chỉ là tiện
   ích, trình duyệt chặn lưu thì thôi).
   Ba mục là các tab có sẵn của Riyi Nihongo-Trung (man-hinh/TabChuHan, TabTuVung, TabNguPhap)
   bọc trong <ChiTraCuu> (thanh-phan/chiTraCuu.jsx): chỉ tra cứu, không đụng tiến độ Phần 1.
   ============================================================================= */

import { BookText, Languages, ListChecks } from "lucide-react";
import { useState } from "react";

import TabChuHan from "../man-hinh/TabChuHan.jsx";
import TabNguPhap from "../man-hinh/TabNguPhap.jsx";
import TabTuVung from "../man-hinh/TabTuVung.jsx";
import { ChiTraCuu } from "../thanh-phan/chiTraCuu.jsx";

const KHOA = "riyi-trung-co-ban-tra-cuu-muc";

const MUC = [
  { ma: "chu-han", nhan: "Chữ Hán", Icon: Languages },
  { ma: "tu-vung", nhan: "Từ vựng", Icon: BookText },
  { ma: "ngu-phap", nhan: "Ngữ pháp", Icon: ListChecks },
];

function docMuc() {
  try {
    const m = localStorage.getItem(KHOA);
    return MUC.some((x) => x.ma === m) ? m : "tu-vung";
  } catch {
    return "tu-vung";
  }
}

export default function TabTraCuu() {
  const [muc, setMuc] = useState(docMuc);
  const chon = (m) => {
    setMuc(m);
    try {
      localStorage.setItem(KHOA, m);
    } catch {
      // không lưu được thì thôi
    }
  };
  return (
    <section className="flex flex-col gap-4">
      <div className="bg-nen-phu grid grid-cols-3 gap-1 rounded-[var(--bo-goc-tron)] p-1" role="tablist" aria-label="Tra cứu">
        {MUC.map((m) => (
          <button
            key={m.ma}
            type="button"
            role="tab"
            aria-selected={muc === m.ma}
            onClick={() => chon(m.ma)}
            className={`flex items-center justify-center gap-1.5 rounded-[var(--bo-goc-tron)] px-2 py-2 text-[length:var(--co-chu-latin-nho)] font-bold ${
              muc === m.ma ? "bg-nen-noi text-nhan-chu shadow-[0_1px_3px_var(--bong)]" : "text-chu-mo"
            }`}
          >
            <m.Icon width="1.125rem" height="1.125rem" aria-hidden="true" />
            {m.nhan}
          </button>
        ))}
      </div>
      <ChiTraCuu>{muc === "chu-han" ? <TabChuHan /> : muc === "ngu-phap" ? <TabNguPhap /> : <TabTuVung />}</ChiTraCuu>
    </section>
  );
}
