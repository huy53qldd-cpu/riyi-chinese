/* =============================================================================
   MỘT CÂU GÕ PINYIN (Ôn tập, quyết định 7.98a, 18.96 mục 4)
   =============================================================================
   Chép từ on-tap/CauGo.jsx của Riyi Nihongo; gõ romaji → kana đổi thành gõ PINYIN SỐ THANH.

   cau = { id, loai: "go", de, kieuDe ("trung" | "viet"), hoi, dapAn (mảng âm tiết có dấu
           thanh, hoặc mảng các đáp án chấp nhận), hien: { trung, pinyin[], viet },
           giaiThich?, nhan? }
   Người học gõ "ni3hao3"; ô xem trước hiện chữ pinyin có dấu app đã đổi ("nǐhǎo"). Bấm
   "Kiểm tra" (hoặc Enter) thì chấm: khớp cả chữ cái lẫn thanh điệu, sai thanh là sai. Sai thì
   hiện đáp án đúng.
   ============================================================================= */

import { useState } from "react";

import { phatAmBao } from "../am-thanh/amBao.js";
import { kieu } from "../luyen-tap/tienIch.js";
import ChuHanCoPinyin from "../hoc-ngay/ChuHanCoPinyin.jsx";
import { khopPinyin, xemTruocGo } from "../hoc-ngay/pinyinGo.js";
import VanBanPha from "../thanh-phan/VanBanPha.jsx";

/** Đáp án hiện lại dạng chữ: "nǐ hǎo" (mảng đáp án chấp nhận thì lấy cái đầu). */
function chuDapAn(dapAn) {
  const mot = Array.isArray(dapAn) && dapAn.some(Array.isArray) ? dapAn[0] : dapAn;
  return (Array.isArray(mot) ? mot : [mot]).join(" ");
}

export default function CauGo({ cau, nhan, traLoi }) {
  const [go, setGo] = useState("");
  const [ketQua, setKetQua] = useState(null); // null | true | false
  const xemTruoc = xemTruocGo(go);

  const kiemTra = () => {
    if (ketQua !== null || !xemTruoc) return;
    const dung = khopPinyin(go, cau.dapAn);
    phatAmBao(dung);
    setKetQua(dung);
    traLoi?.(dung);
  };

  return (
    <article className={kieu.khung}>
      {nhan && <p className={kieu.nhanTieuDe}>{nhan}</p>}
      <p className={kieu.chuNho}>{cau.hoi}</p>
      <div className="py-1">
        {cau.kieuDe === "trung" ? (
          <ChuHanCoPinyin chu={cau.de} coRieng="2rem" className="font-bold" />
        ) : (
          <span className="text-[length:1.25rem] leading-snug font-bold">
            <VanBanPha noiDung={String(cau.de)} />
          </span>
        )}
      </div>
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          kiemTra();
        }}
      >
        <input
          type="text"
          value={go}
          onChange={(e) => setGo(e.target.value)}
          disabled={ketQua !== null}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Gõ pinyin kèm số thanh"
          placeholder="Gõ pinyin kèm số thanh, ví dụ: ni3hao3"
          className={`bg-nen-noi rounded-[var(--bo-goc)] border-2 px-4 py-3 text-[length:1.125rem] outline-none ${
            ketQua === null ? "border-vien-o focus:border-nhan" : ketQua ? "border-dung" : "border-sai"
          }`}
        />
        <p className="m-0 min-h-[1.75rem] text-[length:1.25rem] tracking-wide" aria-live="polite">
          {xemTruoc}
        </p>
        {ketQua === null && (
          <>
            <p className={kieu.chuNho}>
              Số 1–4 là bốn thanh, số 5 (hoặc không ghi số) là thanh nhẹ, chữ v là ü. Sai thanh là sai.
            </p>
            <button type="submit" className={kieu.nutChinh} disabled={!xemTruoc}>
              Kiểm tra
            </button>
          </>
        )}
      </form>
      {ketQua !== null && (
        <div
          className={`rounded-[var(--bo-goc)] border px-4 py-3 ${
            ketQua ? "border-dung bg-dung-nhat" : "border-sai bg-sai-nhat"
          }`}
        >
          <p className={`m-0 font-bold ${ketQua ? "text-dung" : "text-sai"}`}>{ketQua ? "Chính xác!" : "Chưa đúng"}</p>
          <div className="hien-furigana mt-1 flex flex-col gap-0.5">
            <span className="text-[length:var(--co-chu-latin-nho)]">Đáp án: {chuDapAn(cau.dapAn)}</span>
            {cau.hien && (
              <>
                <ChuHanCoPinyin chu={cau.hien.trung} pinyin={cau.hien.pinyin} coRieng="1.5rem" className="font-bold" />
                {cau.hien.viet && (
                  <span className="text-[length:var(--co-chu-latin-nho)] leading-snug">
                    → <VanBanPha noiDung={String(cau.hien.viet)} />
                  </span>
                )}
              </>
            )}
          </div>
          {cau.giaiThich && (
            <p className="m-0 mt-2 text-[length:var(--co-chu-latin-nho)] leading-relaxed whitespace-pre-line">
              <VanBanPha noiDung={String(cau.giaiThich)} />
            </p>
          )}
        </div>
      )}
    </article>
  );
}
