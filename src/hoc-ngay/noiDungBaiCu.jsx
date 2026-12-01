/* =============================================================================
   NỘI DUNG BÀI HIỆN CÓ CỦA KHOÁ TIẾNG TRUNG CƠ BẢN, DÙNG LẠI CHO LUỒNG MỚI (quyết định 18.95,
   18.96 mục 7)
   =============================================================================
   Khung 6 buổi cũ (co-ban/BaiHocCoBan.jsx) đã bỏ; nhưng các THÀNH PHẦN HIỂN THỊ của nó (bài khoá
   có âm thanh, từ vựng, ngữ pháp, chữ Hán + tập viết, bài tập sách, luyện thêm, văn hoá) vẫn
   dùng được. File này gom chúng thành các MỤC của trang bài (tab Bài học) và của ô "Luyện thêm":

     MUC_CUA_CAP(capSo)     danh sách mục của một cấp (HSK 1 khác HSK 2–4 vì dữ liệu khác)
     useBaiCu(capSo, so)    tải bài cũ co-ban/hsk{N}/bai-XX.json + bảng Hán Việt
     NoiDungMuc             hiện một mục
     LuyenThemBai           ô "Luyện thêm" ở trang chủ: bài tập sách + luyện thêm của một bài

   Mọi thành phần cũ cần biết cấp (CapCtx), nên mọi thứ ở đây bọc trong CapCtx.Provider.
   Không có nút "Hoàn thành buổi" và thanh 6 buổi (bỏ theo 18.95).
   ============================================================================= */

import { useEffect, useState } from "react";

import { LuyenThemThanh } from "../co-ban/BaiKhong.jsx";
import {
  BuoiChuNguPhap,
  BuoiHoiThoai,
  BuoiLuyenTap,
  BuoiOnTap,
  BuoiPhatAm,
  BuoiTuVung,
} from "../co-ban/BaiHocCoBan.jsx";
import {
  BuoiBaiKhoaCap4,
  BuoiLuyenTapCap4,
  BuoiNguPhapCap4,
  BuoiOnTapCap4,
  BuoiTuVungCap4,
} from "../co-ban/BuoiCap4.jsx";
import { BuoiChuHanCap4 } from "../co-ban/HocTheoPhan.jsx";
import { CapCtx } from "../co-ban/ThanhPhanChung.jsx";
import { taiBai, taiHanViet } from "../co-ban/duLieuCoBan.js";
import { kieu } from "../luyen-tap/tienIch.js";
import { DangTai, LoiTai } from "./chung.jsx";
import { NutQuayLai } from "./giaoDien.jsx";

/** Số cấp từ mã cấp: "HSK2" → 2. */
export const soCapHsk = (cap) => Number(String(cap).slice(3));

/**
 * Cấp có bài dựng từ giáo trình (co-ban/hsk{N}/). HSK 5, 6 chỉ có từ vựng và chữ Hán (quyết định
 * 18.99): không có bài khoá, bài tập sách nên không có ô "Luyện thêm".
 */
export const coGiaoTrinh = (cap) => soCapHsk(cap) <= 4;

/**
 * Các mục của trang bài. HSK 1 dùng dữ liệu kiểu cũ (chữ Hán và ngữ pháp chung một mục, có mục
 * Phát âm); HSK 2–4 tách Ngữ pháp và Chữ Hán. `ma` là khoá nội bộ, `ten` hiện trên nút chọn mục.
 */
export function mucCuaCap(capSo) {
  return capSo === 1
    ? [
        { ma: "tu", ten: "Từ vựng" },
        { ma: "np", ten: "Ngữ pháp & chữ Hán" },
        { ma: "ht", ten: "Hội thoại" },
        { ma: "pa", ten: "Phát âm" },
        { ma: "bt", ten: "Bài tập" },
        { ma: "dh", ten: "Đọc hiểu" },
        { ma: "vh", ten: "Ôn & văn hoá" },
      ]
    : [
        { ma: "tu", ten: "Từ vựng" },
        { ma: "np", ten: "Ngữ pháp" },
        { ma: "ch", ten: "Chữ Hán" },
        { ma: "ht", ten: "Bài khoá" },
        { ma: "bt", ten: "Bài tập" },
        { ma: "dh", ten: "Đọc hiểu" },
        { ma: "vh", ten: "Ôn & văn hoá" },
      ];
}

/** Tải bài cũ (hsk{N}/bai-XX.json) và bảng Hán Việt. soTrongCap = số bài trong cấp (1, 2, ...). */
export function useBaiCu(capSo, soTrongCap) {
  const [kq, setKq] = useState({ khoa: "", bai: null, loi: false });
  const [hanViet, setHanViet] = useState({});
  const khoa = `${capSo}-${soTrongCap}`;
  useEffect(() => {
    let conSong = true;
    taiBai(capSo, soTrongCap).then(
      (b) => conSong && setKq({ khoa, bai: b, loi: false }),
      () => conSong && setKq({ khoa, bai: null, loi: true }),
    );
    taiHanViet().then((h) => conSong && setHanViet(h));
    return () => {
      conSong = false;
    };
  }, [capSo, soTrongCap, khoa]);
  // Đổi bài thì dữ liệu của bài trước không còn khớp: coi như đang tải
  const khop = kq.khoa === khoa;
  return { bai: khop ? kq.bai : null, loi: khop && kq.loi, hanViet };
}

/** Một mục của trang bài (trừ "Đọc hiểu", do trang bài tự làm vì dùng dữ liệu luồng mới). */
export function NoiDungMuc({ capSo, bai, hanViet, muc }) {
  return (
    <CapCtx.Provider value={capSo}>
      {capSo === 1 ? (
        <>
          {muc === "tu" && <BuoiTuVung bai={bai} hanViet={hanViet} />}
          {muc === "np" && <BuoiChuNguPhap bai={bai} />}
          {muc === "ht" && <BuoiHoiThoai bai={bai} />}
          {muc === "pa" && <BuoiPhatAm bai={bai} />}
          {muc === "bt" && <BuoiLuyenTap bai={bai} />}
          {muc === "vh" && <BuoiOnTap bai={bai} />}
        </>
      ) : (
        <>
          {muc === "tu" && <BuoiTuVungCap4 bai={bai} hanViet={hanViet} />}
          {muc === "np" && <BuoiNguPhapCap4 bai={bai} />}
          {muc === "ch" && <BuoiChuHanCap4 bai={bai} hanViet={hanViet} anKiemTra />}
          {muc === "ht" && <BuoiBaiKhoaCap4 bai={bai} tu={1} den={99} />}
          {muc === "bt" && <BuoiLuyenTapCap4 bai={bai} />}
          {muc === "vh" && <BuoiOnTapCap4 bai={bai} />}
        </>
      )}
    </CapCtx.Provider>
  );
}

/**
 * Ô "Luyện thêm" ở trang chủ (quyết định 18.96, mục 7): bài tập sách + luyện thêm của một bài
 * (HSK 1, 4: baiTap + luyenTap; HSK 2: baiTapSach + luyenThem; HSK 3: luyenTap...).
 * Làm tự do, kết quả không lưu. `soTrongCap` = số bài trong cấp.
 */
export function LuyenThemBai({ cap, soTrongCap, tieuDeBai, quayLai }) {
  const capSo = soCapHsk(cap);
  const { bai, loi, hanViet } = useBaiCu(capSo, soTrongCap);
  return (
    <section className="flex flex-col gap-4">
      <NutQuayLai onClick={quayLai} nhan="Trang chủ" />
      <div className={kieu.khung}>
        <p className={kieu.nhanTieuDe}>Luyện thêm</p>
        <p className="m-0 text-[length:var(--co-chu-latin)] font-bold">{tieuDeBai}</p>
        <p className={kieu.chuNho}>
          Bài tập của sách và bài tập thêm theo bài hôm nay. Không bắt buộc, kết quả không lưu.
        </p>
      </div>
      {loi ? (
        <LoiTai ten="bài tập" />
      ) : !bai ? (
        <DangTai ten="bài tập" />
      ) : (
        <NoiDungMuc capSo={capSo} bai={bai} hanViet={hanViet} muc="bt" />
      )}
    </section>
  );
}

/** Luyện thêm của khoá Pinyin: trò chơi nghe chọn thanh có sẵn trong Bài 0. */
export function LuyenThemPinyin({ baiPinyin, quayLai }) {
  return (
    <section className="flex flex-col gap-4">
      <NutQuayLai onClick={quayLai} nhan="Trang chủ" />
      <div className={kieu.khung}>
        <p className={kieu.nhanTieuDe}>Luyện thêm</p>
        <p className={kieu.chuNho}>Nghe và phân biệt thanh điệu thêm nhiều lượt. Không bắt buộc, kết quả không lưu.</p>
      </div>
      <LuyenThemThanh bai={baiPinyin} />
    </section>
  );
}
