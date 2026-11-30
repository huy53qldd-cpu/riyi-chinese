/* =============================================================================
   MÀN CHÀO LẦN ĐẦU (chép từ Riyi Nihongo, quyết định 7.106 mục 3; áp dụng 18.95, 18.96)
   =============================================================================
   Người mới vào khoá Tiếng Trung cơ bản lần đầu trên máy này (chưa đăng nhập, chưa từng chọn
   khoá) được hỏi "Bạn đã biết pinyin chưa?" thay vì bị đưa thẳng vào HSK 1 bài 1. Ba lựa chọn:
     - "Tôi mới bắt đầu"                   → khoá Pinyin
     - "Tôi đã biết pinyin"                → HSK 1, bài 1
     - "Tôi đã học rồi, kiểm tra giúp tôi" → bài xác nhận trình độ (XacNhanTrinhDo.jsx)
   và nút nhỏ "Tôi đã có tài khoản" cho người quay lại bằng máy mới. Hỏi MỘT lần cho mỗi máy
   (cờ trong localStorage); sau đó đổi khoá bằng nút "Đổi trình độ" ở trang chủ.
   ============================================================================= */

import { useState } from "react";

import Logo from "../thanh-phan/Logo.jsx";
import { useLopLichSu } from "../thanh-phan/lichSu.js";
import { kieu } from "../luyen-tap/tienIch.js";
import { NutMoiDangNhap } from "../nguoi-dung/NhacDangNhap.jsx";
import { KHOA_CAP, useCapDangHoc } from "./chung.jsx";
import { OLuaChon } from "./giaoDien.jsx";
import XacNhanTrinhDo from "./XacNhanTrinhDo.jsx";

const KHOA_DA_CHAO = "riyi-trung-co-ban-da-chao";

/** Máy này cần hiện màn chào không: chưa chào lần nào và chưa từng chọn khoá. */
export function canManChao() {
  try {
    return localStorage.getItem(KHOA_DA_CHAO) === null && localStorage.getItem(KHOA_CAP) === null;
  } catch {
    return false; // máy chặn lưu trữ: không hỏi (sẽ hỏi lại mỗi lần mở, rất phiền)
  }
}

function ghiDaChao() {
  try {
    localStorage.setItem(KHOA_DA_CHAO, "1");
  } catch {
    // bỏ qua
  }
}

export default function ManChao({ xong }) {
  const [, doiCap] = useCapDangHoc();
  const [lamBai, setLamBai] = useState(false);
  useLopLichSu(lamBai, () => setLamBai(false));

  const chon = (cap) => {
    doiCap(cap);
    ghiDaChao();
    xong();
  };

  if (lamBai) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 pt-6 pb-10">
        <XacNhanTrinhDo quayLai={() => setLamBai(false)} chon={(kq) => chon(kq.cap)} />
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-4 px-5 pt-8 pb-10">
      <header className="flex flex-col items-center gap-1 pb-2 text-center">
        <Logo rong={72} />
        <h1 className="text-nhan-chu m-0 mt-1 text-[length:1.5rem] leading-tight font-extrabold">Chào mừng đến Tiếng Trung cơ bản</h1>
        <p className={`${kieu.chuNho} m-0`}>Học tiếng Trung mỗi ngày một chút, theo chuẩn HSK.</p>
      </header>

      <h2 className="m-0 text-[length:var(--co-chu-latin)] font-bold">Bạn đã biết pinyin chưa?</h2>

      <OLuaChon
        bieuTuong="nguoi-moi"
        lon
        tieuDe="Tôi mới bắt đầu"
        moTa="Học từ thanh điệu và cách đọc pinyin"
        onClick={() => chon("PINYIN")}
      />
      <OLuaChon
        bieuTuong="hoc-ngay"
        lon
        tieuDe="Tôi đã biết pinyin"
        moTa="Bắt đầu từ HSK 1, bài 1"
        onClick={() => chon("HSK1")}
      />
      <OLuaChon
        bieuTuong="kiem-tra"
        lon
        tieuDe="Tôi đã học rồi, kiểm tra giúp tôi"
        moTa="Làm bài xác nhận trình độ (khoảng 5–15 phút), app đề xuất khoá phù hợp"
        onClick={() => {
          setLamBai(true);
          window.scrollTo(0, 0);
        }}
      />

      <div className="mt-2 flex flex-col items-center gap-1 text-center">
        <p className={`${kieu.chuNho} m-0`}>Đã có tài khoản Riyi?</p>
        <NutMoiDangNhap nhan="Đăng nhập" className={kieu.nutPhu} />
      </div>
    </main>
  );
}
