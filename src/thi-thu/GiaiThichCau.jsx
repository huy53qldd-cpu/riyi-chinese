/* =============================================================================
   KHUNG GIẢI THÍCH MỘT CÂU THI THỬ (chép từ Riyi Nihongo, quyết định 18.95)
   =============================================================================
   Hiện ở màn xem chi tiết một câu sau khi nộp phần, đúng hay sai đều hiện.
   Thứ tự: Tóm tắt bài đọc → Nghĩa câu → Cách làm → từng lựa chọn (Đúng / Sai +
   lý do) → Ghi nhớ. Dữ liệu từ giai-thich.json của đề (xem duLieuThiThu.js);
   đề chưa có file thì GiaiThichCau không vẽ gì (gt = null), không báo lỗi.
   Chữ tiếng Việt xen chữ Hán được VanBanPha gắn đúng lang và font.
   ============================================================================= */

import VanBanPha from "../thanh-phan/VanBanPha.jsx";
import { kieu } from "../luyen-tap/tienIch.js";

/**
 * @param {{dich?: string, cachLam?: string, chon?: string[], ghiNho?: string, tomTat?: string}|null} gt
 * @param {Array<[string, string]>} luaChon  các lựa chọn của câu: [mã, nhãn hiện], cùng thứ tự với gt.chon
 * @param {string} dapAn  mã đáp án đúng
 * @param {string|undefined} chon  mã người học chọn
 */
export default function GiaiThichCau({ gt, luaChon = [], dapAn, chon }) {
  if (!gt) return null;
  return (
    <div className="border-vien flex flex-col gap-2.5 border-t pt-3 text-[length:var(--co-chu-latin-nho)] leading-relaxed">
      <p className={kieu.nhanTieuDe}>Giải thích</p>
      {gt.tomTat && <Dong nhan="Tóm tắt bài đọc" chu={gt.tomTat} />}
      {gt.dich && <Dong nhan="Nghĩa" chu={gt.dich} />}
      {gt.cachLam && <Dong nhan="Cách làm" chu={gt.cachLam} />}
      {gt.chon?.length > 0 && luaChon.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {gt.chon.map((lyDo, i) => {
            const lc = luaChon[i];
            if (!lc) return null;
            const laDung = lc[0] === dapAn;
            const laChon = lc[0] === chon;
            if (!lyDo && !laDung) return null;
            return (
              <li key={i} className="flex gap-2">
                <span
                  className={`shrink-0 font-extrabold ${laDung ? "text-dung" : laChon ? "text-sai" : "text-chu-mo"}`}
                >
                  {lc[1]}
                </span>
                <span className="min-w-0">
                  <span className={`font-bold ${laDung ? "text-dung" : "text-sai"}`}>
                    {laDung ? "Đúng" : "Sai"}
                    {laChon ? " (bạn chọn)" : ""}
                    {lyDo ? ": " : "."}
                  </span>
                  {lyDo && <VanBanPha noiDung={lyDo} />}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {gt.ghiNho && (
        <p className="bg-nen-phu m-0 rounded-[var(--bo-goc-nho)] px-3 py-2 whitespace-pre-line">
          <strong>Ghi nhớ: </strong>
          <VanBanPha noiDung={gt.ghiNho} />
        </p>
      )}
    </div>
  );
}

function Dong({ nhan, chu }) {
  return (
    <p className="m-0 whitespace-pre-line">
      <strong>{nhan}: </strong>
      <VanBanPha noiDung={chu} />
    </p>
  );
}
