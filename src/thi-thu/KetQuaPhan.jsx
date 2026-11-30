/* =============================================================================
   KẾT QUẢ MỘT PHẦN THI THỬ (sau khi nộp phần) — theo KetQuaPhan của Nihongo
   =============================================================================
   Gồm: vòng tròn số câu đúng, ba thẻ đúng / sai / bỏ qua, lưới câu theo từng
   nhóm (bấm vào một câu để xem đáp án và giải thích). Câu viết tự do không chấm
   nên không tính vào vòng tròn và ba thẻ, chỉ bấm vào để xem bài mình viết.
   Giữ NGUYÊN cách vẽ câu của đề HSK (CauHoiThi.jsx, chế độ xemLai).
   ============================================================================= */

import { useState } from "react";

import { NutQuayLai } from "../hoc-ngay/giaoDien.jsx";
import { kieu } from "../luyen-tap/tienIch.js";
import VanBanPha from "../thanh-phan/VanBanPha.jsx";
import NhomCau from "./CauHoiThi.jsx";
import GiaiThichCau from "./GiaiThichCau.jsx";
import { cacLuaChonCau, chamPhan, coCham, daTraLoi, giaiThichCau, traLoiDung } from "./duLieuThiThu.js";

const BAN_KINH = 50;
const CHU_VI = 2 * Math.PI * BAN_KINH;

/** Vòng tròn tiến độ kèm số câu đúng ở giữa. */
function VongDiem({ dung, tong }) {
  const tyLe = tong ? dung / tong : 0;
  return (
    <div className="relative mx-auto h-36 w-36">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={BAN_KINH} fill="none" stroke="var(--vien)" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={BAN_KINH}
          fill="none"
          stroke="var(--dung)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={CHU_VI}
          strokeDashoffset={CHU_VI * (1 - tyLe)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-dung text-[length:2rem] leading-none font-bold">{dung}</span>
        <span className="text-chu-mo text-[length:var(--co-chu-latin-nho)]">/ {tong} câu</span>
      </div>
    </div>
  );
}

/** Thẻ thống kê: viền trên màu, nhãn, số. */
function TheThongKe({ mau, nhan, so, ky }) {
  return (
    <div
      className={`border-vien bg-nen-noi flex flex-col items-center gap-1 rounded-[var(--bo-goc-nho)] border-2 border-t-4 p-3 ${mau}`}
    >
      <span className="text-[length:1.25rem] leading-none font-bold" aria-hidden="true">
        {ky}
      </span>
      <span className="text-center text-[length:var(--co-chu-latin-nho)]">{nhan}</span>
      <span className="text-[length:1.25rem] font-bold">{so}</span>
    </div>
  );
}

/**
 * @param {object} de         nội dung de.json
 * @param {object} phan       phần đang xem
 * @param {object} traLoi     đáp án của người làm (cả đề)
 * @param {object} giaiThich  nội dung giai-thich.json của đề (null nếu chưa có)
 */
export default function KetQuaPhan({ maDe, de, phan, traLoi, phu, giaiThich = null, quayLai }) {
  const [xem, setXem] = useState(null); // { nhom, cau } đang xem chi tiết

  if (xem) {
    return (
      <ChiTietCau
        maDe={maDe}
        de={de}
        phan={phan}
        nhom={xem.nhom}
        cau={xem.cau}
        traLoi={traLoi}
        phu={phu}
        gt={giaiThichCau(giaiThich, phan.ma, xem.cau.so)}
        quayLai={() => setXem(null)}
      />
    );
  }

  const kq = chamPhan(phan, traLoi);

  return (
    <section className="flex flex-col gap-4">
      <NutQuayLai onClick={quayLai} nhan="Danh sách phần" />
      <div className={`${kieu.khung} gap-5`}>
        <p className="text-nhan-chu m-0 text-center text-[length:1.125rem] font-bold">
          Điểm số của bạn · {phan.tenViet}
        </p>
        <VongDiem dung={kq.dung} tong={kq.soCau} />
        <div className="grid grid-cols-3 gap-2">
          <TheThongKe mau="border-dung text-dung" ky="✓" nhan="Số câu đúng" so={kq.dung} />
          <TheThongKe mau="border-sai text-sai" ky="✗" nhan="Số câu sai" so={kq.sai} />
          <TheThongKe mau="border-vien text-chu-mo" ky="–" nhan="Bỏ qua" so={kq.boQua} />
        </div>
        {kq.khongCham > 0 && (
          <p className={kieu.chuNho}>
            {kq.khongCham} câu viết tự do không chấm điểm. Bấm vào câu đó để xem lại bài bạn viết.
          </p>
        )}
      </div>

      {phan.nhom.map((nhom, i) => (
        <div key={`${i}-${nhom.tieuDe}`} className={`${kieu.khung} gap-3`}>
          <p className="bg-chu-mo text-nen-noi m-0 rounded-[var(--bo-goc-nho)] px-3 py-2 text-center text-[length:var(--co-chu-latin-nho)]">
            <VanBanPha noiDung={nhom.tieuDe} />
            {` · câu ${nhom.cau[0].so}${nhom.cau.length > 1 ? `–${nhom.cau[nhom.cau.length - 1].so}` : ""}`}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {nhom.cau.map((cau) => {
              const gt = traLoi[cau.so];
              const cham = coCham(nhom, cau);
              const lam = daTraLoi(gt);
              const dung = cham && traLoiDung(nhom, cau, gt);
              return (
                <button
                  key={cau.so}
                  type="button"
                  onClick={() => setXem({ nhom, cau })}
                  className="border-vien bg-nen-noi flex items-center gap-2 rounded-[var(--bo-goc-nho)] border px-2 py-2 text-left"
                >
                  <span className="bg-nen-phu flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-bold">
                    {cau.so}
                  </span>
                  <span
                    className={`font-bold ${!lam || !cham ? "text-chu-mo" : dung ? "text-dung" : "text-sai"}`}
                  >
                    {!cham ? (lam ? "đã viết" : "—") : !lam ? "—" : dung ? "✓ Đúng" : "✗ Sai"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}

/** Chi tiết một câu: câu hỏi vẽ như đề (đáp án đúng viền xanh ✓, chọn sai ✗), lời thoại, giải thích. */
function ChiTietCau({ maDe, de, phan, nhom, cau, traLoi, phu, gt, quayLai }) {
  const gtCuaBan = traLoi[cau.so];
  const chonMa = typeof gtCuaBan === "string" ? gtCuaBan : undefined;
  return (
    <section className="flex flex-col gap-4">
      <NutQuayLai onClick={quayLai} nhan="Danh sách câu" />
      <article className={`${kieu.khung} gap-4`}>
        <NhomCau
          maDe={maDe}
          phanMa={phan.ma}
          nhom={nhom}
          traLoi={traLoi}
          chon={() => {}}
          xemLai
          loiNghe={de.loiNghe}
          phu={phu}
          chiCau={cau.so}
        />
        {gt && <GiaiThichCau gt={gt} luaChon={cacLuaChonCau(nhom, cau)} dapAn={cau.dapAn} chon={chonMa} />}
      </article>
    </section>
  );
}
