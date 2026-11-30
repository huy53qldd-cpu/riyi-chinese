/* =============================================================================
   NỘI DUNG CỦA BÀI ĐỂ HỌC: TỪ VỰNG, NGỮ PHÁP, CHỮ HÁN (luồng Học hằng ngày)
   =============================================================================
   Thay cho PhanTuVung / TheNguPhap (nhat/TabBaiHoc.jsx) và ChiTietKanji (nhat/TabKanjiN5.jsx)
   của Riyi Nihongo. Dữ liệu lấy từ hsk{N}/bai-K.json (public/du-lieu/hoc-ngay).

   Thứ tự hiển thị: tiếng Trung (có pinyin) → tiếng Việt. Khoá này dành cho người chưa biết
   tiếng Nhật nên không có dòng tiếng Nhật (quyết định 18.95).
   ============================================================================= */

import { useState } from "react";

import KhungTapViet from "../thanh-phan/KhungTapViet.jsx";
import NutLoa from "../thanh-phan/NutLoa.jsx";
import VanBanPha from "../thanh-phan/VanBanPha.jsx";
import { kieu } from "../luyen-tap/tienIch.js";
import ChuHanCoPinyin, { CauCoNghia } from "./ChuHanCoPinyin.jsx";
import { NutQuayLai } from "./giaoDien.jsx";

/** Danh sách từ vựng của bài: chữ + pinyin, nút loa (chỉ hiện khi có ghi âm), loại từ, nghĩa, ví dụ. */
export function PhanTuVung({ tuVung }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {tuVung.map((t) => (
        <li key={t.id} className={`${kieu.khung} gap-1.5`}>
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <ChuHanCoPinyin chu={t.trung} pinyin={t.pinyin} coRieng="1.75rem" />
            </div>
            <NutLoa noiDung={t.trung} anKhiChuaCoAm co={40} />
          </div>
          <p className="m-0 text-[length:var(--co-chu-latin)] leading-snug">
            {t.loai && <span className="text-chu-mo">{t.loai} · </span>}
            <span className="font-semibold">{t.viet}</span>
          </p>
          {t.viDu?.trung && (
            <div className="border-vien border-t pt-1.5">
              <CauCoNghia
                trung={t.viDu.trung}
                pinyin={t.viDu.pinyin}
                viet={t.viDu.viet}
                ghiChuBienDieu={t.viDu.ghiChuBienDieu}
                coRieng="1.125rem"
              />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Thẻ một mẫu ngữ pháp: tên, mẫu câu, nghĩa, giải thích và các ví dụ có pinyin. */
export function TheNguPhap({ n, so }) {
  return (
    <article className={kieu.khung}>
      <p className={kieu.nhanTieuDe}>Mẫu {so}</p>
      <h2 className="m-0 text-[length:var(--co-chu-latin)] leading-snug font-bold">
        <VanBanPha noiDung={n.ten?.viet ?? n.nghia} />
      </h2>
      {n.mau && (
        <p className="bg-nhan-nhat m-0 rounded-[var(--bo-goc-nho)] px-3 py-2 text-[length:var(--co-chu-latin)] leading-relaxed font-semibold">
          <VanBanPha noiDung={n.mau} />
        </p>
      )}
      {n.giaiThich && (
        <p className="m-0 text-[length:var(--co-chu-latin-nho)] leading-relaxed whitespace-pre-line">
          <VanBanPha noiDung={n.giaiThich} />
        </p>
      )}
      <div className="flex flex-col gap-2.5">
        {(n.viDu ?? []).map((v, i) => (
          <div key={i} className="border-vien border-t pt-2">
            <CauCoNghia trung={v.trung} pinyin={v.pinyin} viet={v.viet} ghiChuBienDieu={v.ghiChuBienDieu} coRieng="1.25rem" />
          </div>
        ))}
      </div>
    </article>
  );
}

/** Ô một chữ Hán trong lưới của phần Chữ Hán: chữ to, pinyin, âm Hán Việt, nghĩa. */
export function OChuHan({ k, daViet, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={daViet ? `${k.chu}, đã viết đúng` : undefined}
      className="border-vien bg-nen-noi active:bg-nhan-nhat relative flex aspect-square w-full flex-col items-center justify-center rounded-[var(--bo-goc)] border"
    >
      <span lang="zh-CN" className="font-trung text-[length:1.75rem] leading-none">
        {k.chu}
      </span>
      <span className="text-nhan-chu mt-1 max-w-full truncate px-1 text-[length:0.75rem] font-semibold">{k.pinyin?.[0] ?? ""}</span>
      <span className="text-chu-mo max-w-full truncate px-1 text-[length:0.75rem] font-semibold">{k.hanViet?.[0] ?? ""}</span>
      {/* Nghĩa tiếng Việt nhỏ dưới âm Hán Việt (quyết định 7.106, mục 24) */}
      {k.nghiaViet && <span className="text-chu-mo max-w-full truncate px-1 text-[length:0.6875rem] leading-tight">{k.nghiaViet}</span>}
      {daViet && (
        <span className="bg-dung text-chu-tren-logo absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full text-[0.75rem] leading-none font-extrabold">
          ✓
        </span>
      )}
    </button>
  );
}

/**
 * Chi tiết một chữ Hán: chữ to có pinyin, nút loa, âm Hán Việt, nghĩa, số nét, bộ thủ, các từ ví
 * dụ, và khung tập viết (xem mẫu, viết thử). Tập viết ở đây không bắt buộc và không ghi tiến độ.
 */
export function ChiTietChu({ k, sau, moChu, quayLai }) {
  const [dangViet, setDangViet] = useState(false);
  return (
    <section className="flex flex-col gap-4">
      <NutQuayLai onClick={quayLai} nhan="Danh sách chữ" />
      <div className={`${kieu.khung} items-center text-center`}>
        <ChuHanCoPinyin chu={k.chu} pinyin={[k.pinyin?.join(" / ") ?? ""]} coRieng="4rem" className="text-center" />
        <NutLoa noiDung={k.chu} anKhiChuaCoAm co={40} />
        <p className="m-0 text-[length:var(--co-chu-latin)] font-bold">{k.nghiaViet}</p>
        <p className={kieu.chuNho}>
          {k.hanViet?.length > 0 && <>Hán Việt: {k.hanViet.join(", ")} · </>}
          {k.soNet} nét
          {k.boThu && (
            <>
              {" · bộ "}
              <span lang="zh-CN" className="font-trung">
                {k.boThu}
              </span>
              {k.boThuPinyin?.[0] && ` (${k.boThuPinyin[0]})`}
            </>
          )}
        </p>
      </div>

      {k.viDu?.length > 0 && (
        <div className={kieu.khung}>
          <p className={kieu.nhanTieuDe}>Từ có chữ này</p>
          {k.viDu.map((v) => (
            <div key={v.trung} className="border-vien flex items-center gap-3 border-t pt-2 first:border-t-0 first:pt-0">
              <div className="min-w-0 flex-1">
                <CauCoNghia trung={v.trung} pinyin={v.pinyin} viet={v.viet} coRieng="1.375rem" />
              </div>
              <NutLoa noiDung={v.trung} anKhiChuaCoAm co={36} />
            </div>
          ))}
        </div>
      )}

      <div className={kieu.khung}>
        <p className={kieu.nhanTieuDe}>Tập viết</p>
        {dangViet ? (
          <KhungTapViet chu={k.chu} ngonNgu="trung" />
        ) : (
          <button type="button" className={kieu.nutPhu} onClick={() => setDangViet(true)}>
            Xem mẫu và viết thử
          </button>
        )}
      </div>

      {sau && (
        <button type="button" className={kieu.nutChinh} onClick={() => moChu(sau.chu)}>
          Chữ tiếp theo: <span lang="zh-CN" className="font-trung">{sau.chu}</span>
        </button>
      )}
    </section>
  );
}
