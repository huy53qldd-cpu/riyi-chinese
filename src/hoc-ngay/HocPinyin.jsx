/* =============================================================================
   KHOÁ PINYIN — MÀN HỌC MỘT BÀI (quyết định 18.96, mục 1)
   =============================================================================
   Thay cho bang-chu/HocKana.jsx của Riyi Nihongo. Dùng cho Học tập hằng ngày (bài hôm nay):
     1. Nội dung bài: màn Bài 0 có sẵn (co-ban/BaiKhong.jsx), buổi 1 = Thanh điệu, buổi 2 = Pinyin.
     2. 5 câu kiểm tra, phải đúng cả 5 (như 7.87); câu sai thì thêm câu khác.
   `ghiXong()` gọi khi làm đúng đủ 5 câu.
   ============================================================================= */

import { useState } from "react";

import BaiKhong from "../co-ban/BaiKhong.jsx";
import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import { kieu } from "../luyen-tap/tienIch.js";
import { useNguoiDung } from "../nguoi-dung/NguoiDung.jsx";
import CauTracNghiem from "./CauTracNghiem.jsx";
import { NutQuayLai } from "./giaoDien.jsx";
import { SO_CAU_KIEM_TRA_PINYIN as SO_CAU_KIEM_TRA } from "./hocNgay.js";
import { cauKiemTraPinyin } from "./baiPinyin.js";

/**
 * 5 câu kiểm tra của bài Pinyin, phải đúng cả 5. `daXong` = bài đã xong trước đó (chỉ hiện
 * lời báo và nút làm lại).
 */
export function KiemTraPinyin({ bai, cacBai, daXong, ghiXong, sauKhiXong, khiTraLoi }) {
  const nd = useNguoiDung();
  const [luot, setLuot] = useState(() => ({
    ds: Array.from({ length: SO_CAU_KIEM_TRA }, (_, i) => cauKiemTraPinyin(bai, cacBai, i)).filter(Boolean),
    lan: SO_CAU_KIEM_TRA,
  }));
  const [viTri, setViTri] = useState(0);
  const [soDung, setSoDung] = useState(0);
  const [ketQua, setKetQua] = useState(null);
  const [lamLai, setLamLai] = useState(false);
  const canDung = Math.min(SO_CAU_KIEM_TRA, luot.ds.length);

  if (daXong && !lamLai && soDung === 0) {
    return (
      <div className="flex flex-col gap-3">
        <div className={`${kieu.khung} border-dung`}>
          <p className="text-dung m-0 font-bold">Bạn đã hoàn thành bài này.</p>
        </div>
        {sauKhiXong}
        <button type="button" className={kieu.nutPhu} onClick={() => setLamLai(true)}>
          <BieuTuong ten="lam-lai" co={16} />
          Làm lại câu kiểm tra
        </button>
      </div>
    );
  }
  if (!luot.ds.length) return null;
  if (soDung >= canDung) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-dung m-0 text-center font-bold">
          Đúng {canDung}/{canDung} câu · Hoàn thành bài!
        </p>
        {sauKhiXong}
      </div>
    );
  }
  const cau = luot.ds[viTri % luot.ds.length];
  return (
    <div className="flex flex-col gap-3">
      <p className={`${kieu.nhanTieuDe} m-0`}>
        Câu kiểm tra · đã đúng {soDung}/{canDung}
      </p>
      <CauTracNghiem
        key={`${viTri}-${cau.id}`}
        cau={cau}
        nhan={`Câu ${viTri + 1}`}
        traLoi={(dung) => {
          setKetQua(dung);
          khiTraLoi?.();
          nd.coBan.ghiKetQua("py", dung);
          if (dung) {
            const moi = soDung + 1;
            setSoDung(moi);
            if (moi >= canDung && !daXong) ghiXong?.();
          } else {
            setLuot((l) => {
              const c = cauKiemTraPinyin(bai, cacBai, l.lan);
              return { ds: c ? [...l.ds, c] : l.ds, lan: l.lan + 1 };
            });
          }
        }}
      />
      {ketQua !== null && soDung < canDung && (
        <button
          type="button"
          className={kieu.nutChinh}
          onClick={() => {
            setViTri((n) => n + 1);
            setKetQua(null);
          }}
        >
          {ketQua ? "Câu tiếp theo" : "Làm câu khác"}
          <BieuTuong ten="sau" co={18} />
        </button>
      )}
    </div>
  );
}

/** Toàn bộ một bài: nội dung (Bài 0) → câu kiểm tra. */
export default function HocPinyin({ bai, cacBai, daXong, ghiXong, sauKhiXong, quayLai, nhanQuayLai, khiTraLoi }) {
  return (
    <section className="flex flex-col gap-4">
      {quayLai && <NutQuayLai onClick={quayLai} nhan={nhanQuayLai} />}
      <div className={kieu.khung}>
        <p className={kieu.nhanTieuDe}>Pinyin · Bài {bai.soHien}</p>
        <p className="m-0 text-[length:1.5rem] font-bold">{bai.tieuDe}</p>
        <p className="text-nhan-chu m-0 text-[length:var(--co-chu-latin)] font-bold">{bai.tieuDeViet}</p>
        <p className={kieu.chuNho}>
          Đọc và nghe nội dung bài, rồi trả lời đúng {SO_CAU_KIEM_TRA} câu kiểm tra để hoàn thành bài.
        </p>
      </div>
      <BaiKhong bai={bai.du} buoi={bai.buoi} />
      <KiemTraPinyin bai={bai} cacBai={cacBai} daXong={daXong} ghiXong={ghiXong} sauKhiXong={sauKhiXong} khiTraLoi={khiTraLoi} />
    </section>
  );
}
