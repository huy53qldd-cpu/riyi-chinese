/* =============================================================================
   HỌC TỪ VỰNG BẰNG THẺ (chép từ nhat/TheGhiNho.jsx của Riyi Nihongo, quyết định 7.54;
   khoá Tiếng Trung cơ bản, furigana → pinyin)
   =============================================================================
   Mở từ nút "Học bằng thẻ" ở mục Từ vựng của trang bài (tab Bài học):
     - Mặt trước: từ tiếng Trung (chưa có pinyin và nghĩa).
     - Bấm vào thẻ: hiện pinyin (ruby trên chữ Hán), nghĩa tiếng Việt, từ loại và nút loa.
     - Người học tự chấm: "Chưa nhớ" / "Đã nhớ" rồi sang thẻ sau.
     - Hết lượt: báo số từ đã nhớ, cho ôn lại các từ chưa nhớ hoặc học lại từ đầu.
   Không lưu kết quả lên tài khoản (chỉ là cách ôn, không tính tiến độ).
   Nút Back của điện thoại đóng chế độ thẻ, về danh sách từ.
   tuVung = [{ trung, pinyin[], viet, loai }].
   ============================================================================= */

import { useEffect, useRef, useState } from "react";

import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import NutLoa from "../thanh-phan/NutLoa.jsx";
import VanBanPha from "../thanh-phan/VanBanPha.jsx";
import { useLopLichSu } from "../thanh-phan/lichSu.js";
import { NGON_NGU } from "../am-thanh/phatAm.js";
import { kieu } from "../luyen-tap/tienIch.js";
import ChuHanCoPinyin from "./ChuHanCoPinyin.jsx";

export default function TheGhiNho({ tuVung, dong }) {
  const [ds, setDs] = useState(tuVung);
  const [viTri, setViTri] = useState(0);
  const [lat, setLat] = useState(false);
  const [chuaNho, setChuaNho] = useState([]);
  const dau = useRef(null);
  useLopLichSu(true, dong);

  // Mở chế độ thẻ, sang thẻ mới: đưa thẻ lên ngay dưới thanh đầu trang
  useEffect(() => {
    dau.current?.scrollIntoView({ block: "start" });
  }, [viTri, ds]);

  const batDau = (moi) => {
    setDs(moi);
    setViTri(0);
    setLat(false);
    setChuaNho([]);
  };
  const cham = (nho) => {
    if (!nho) setChuaNho((s) => [...s, ds[viTri]]);
    setViTri((n) => n + 1);
    setLat(false);
  };

  const het = viTri >= ds.length;
  const t = ds[viTri];
  return (
    <div
      ref={dau}
      className={`${kieu.khung} gap-3`}
      style={{ scrollMarginTop: "calc(var(--cao-thanh-dau) + 1rem)" }}
    >
      <div className="flex items-center gap-2">
        <p className={`${kieu.nhanTieuDe} m-0 flex-1`}>
          Học bằng thẻ{!het && ` · ${viTri + 1}/${ds.length}`}
        </p>
        <button type="button" className={kieu.nutPhu} onClick={dong}>
          Đóng
        </button>
      </div>

      {!het ? (
        <>
          <div className="relative">
            <button
              type="button"
              onClick={() => setLat((x) => !x)}
              aria-label={lat ? "Úp thẻ lại" : "Lật thẻ xem nghĩa"}
              className="border-vien-o bg-nen active:bg-nen-phu flex min-h-56 w-full flex-col items-center justify-center gap-2 rounded-[var(--bo-goc)] border-2 px-4 py-6 text-center transition-colors"
            >
              {lat ? (
                <>
                  <ChuHanCoPinyin chu={t.trung} pinyin={t.pinyin} coRieng="2rem" className="font-bold" />
                  <span className="text-[length:1.125rem] font-semibold">
                    <VanBanPha noiDung={String(t.viet)} />
                  </span>
                  {t.loai && <span className="text-chu-mo text-[length:0.75rem]">{t.loai}</span>}
                </>
              ) : (
                <>
                  <span lang="zh-CN" className="font-trung text-[length:2.5rem] leading-tight font-bold">
                    {t.trung}
                  </span>
                  <span className="text-chu-mo text-[length:var(--co-chu-latin-nho)]">Bấm để xem nghĩa</span>
                </>
              )}
            </button>
            {/* Nút loa đặt cạnh thẻ, không lồng nút trong nút */}
            {lat && (
              <NutLoa noiDung={t.trung} ngonNgu={NGON_NGU.TRUNG} anKhiChuaCoAm className="absolute top-3 right-3" />
            )}
          </div>
          {lat ? (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={kieu.nutPhu} onClick={() => cham(false)}>
                Chưa nhớ
              </button>
              <button type="button" className={kieu.nutChinh} onClick={() => cham(true)}>
                <BieuTuong ten="dau-dung" co={18} />
                Đã nhớ
              </button>
            </div>
          ) : null /* Chưa lật: bấm vào thẻ để lật */}
        </>
      ) : (
        <div className="flex flex-col items-center gap-3 py-2 text-center">
          <p className="m-0 text-[length:1.375rem] leading-tight font-extrabold">
            Đã nhớ {ds.length - chuaNho.length}/{ds.length} từ
          </p>
          <div className="flex w-full flex-col gap-2">
            {chuaNho.length > 0 && (
              <button type="button" className={kieu.nutChinh} onClick={() => batDau(chuaNho)}>
                <BieuTuong ten="lam-lai" co={18} />
                Ôn lại {chuaNho.length} từ chưa nhớ
              </button>
            )}
            <button type="button" className={kieu.nutPhu} onClick={() => batDau(tuVung)}>
              Học lại từ đầu
            </button>
            <button type="button" className={kieu.nutPhu} onClick={dong}>
              Về danh sách từ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
