/* =============================================================================
   CHỌN TRÌNH ĐỘ (chép từ Riyi Nihongo, quyết định 7.21, bài xác nhận 7.95)
   =============================================================================
   Dùng ở hai chỗ:
     - Trang chủ, NGAY SAU KHI ĐĂNG NHẬP lần đầu (tài khoản mới, moDau = true):
       chọn một khoá là bắt đầu luôn, không hỏi lại.
     - Nút "Đổi trình độ" trên trang chủ: đã đăng nhập mà đổi khoá thì hỏi lại trước, vì
       bài hằng ngày bắt đầu lại từ bài đầu của khoá mới (mất tiến trình).
   Khách: đổi khoá trên máy, không có tiến trình nên không hỏi.
   Người chưa chắc trình độ: nút "Làm bài xác nhận trình độ" (XacNhanTrinhDo.jsx);
   làm xong, đồng ý thì bắt đầu đúng từ bài app đề xuất.
   ============================================================================= */

import { useState } from "react";

import { useNguoiDung } from "../nguoi-dung/NguoiDung.jsx";
import HopThoaiXacNhan from "../thanh-phan/HopThoaiXacNhan.jsx";
import { useLopLichSu } from "../thanh-phan/lichSu.js";
import { kieu } from "../luyen-tap/tienIch.js";
import { CAC_KHOA, TEN_DAY_KHOA, useCapDangHoc } from "./chung.jsx";
import { OLuaChon } from "./giaoDien.jsx";
import { BAI_CUA_CAP, capCuaBai, soBaiHien } from "./hocNgay.js";
import XacNhanTrinhDo from "./XacNhanTrinhDo.jsx";

export const MO_TA_CAP = {
  PINYIN: "Cho người mới hoàn toàn: thanh điệu và cách đọc pinyin",
  HSK1: "Sơ cấp: chào hỏi và hội thoại đơn giản hằng ngày",
  HSK2: "Sơ cấp nâng cao: hội thoại và đoạn văn ngắn về đời sống",
  HSK3: "Trung cấp: bài khoá dài hơn, đọc hiểu và diễn đạt ý",
  HSK4: "Trung cấp nâng cao: bài đọc dài, nhiều chủ đề",
  HSK5: "Cao cấp: 1600 từ mới theo chủ đề, chữ Hán và câu ví dụ",
  HSK6: "Cao cấp: 1800 từ mới theo chủ đề, chữ Hán và câu ví dụ",
};

// Nhãn trình độ cạnh tên khoá
export const BAC_CAP = {
  PINYIN: "Nhập môn",
  HSK1: "Sơ cấp",
  HSK2: "Sơ cấp",
  HSK3: "Trung cấp",
  HSK4: "Trung cấp",
  HSK5: "Cao cấp",
  HSK6: "Cao cấp",
};

/** Khoá đang học và số bài (khách: khoá chọn trên máy, chưa có số bài). */
export function useTrinhDo() {
  const nd = useNguoiDung();
  const [capMay, doiCapMay] = useCapDangHoc();
  const soBai = nd.daDangNhap ? nd.coBan.hocNgay?.bai : null;
  return { nd, cap: soBai ? capCuaBai(soBai) : capMay, soBai, doiCapMay };
}

/** "HSK 1 · bài 1–15", "Pinyin · bài 1–2" */
function tieuDeKhoa(c) {
  const [dau, cuoi] = BAI_CUA_CAP[c];
  return `${TEN_DAY_KHOA[c] ?? c} · bài ${soBaiHien(dau)}–${soBaiHien(cuoi)}`;
}

/**
 * @param {() => void} xong     gọi sau khi đã đổi khoá
 * @param {() => void} quayLai  bấm lại đúng khoá đang học (không đổi gì)
 * @param {boolean}    moDau    lần đầu sau khi đăng nhập: không đánh dấu khoá cũ, không hỏi lại
 */
export default function ChonTrinhDo({ xong, quayLai, moDau = false }) {
  const { nd, cap, soBai, doiCapMay } = useTrinhDo();
  // hoi = { cap, bai? } đang chờ xác nhận đổi
  const [hoi, setHoi] = useState(null);
  const [lamBai, setLamBai] = useState(false);
  useLopLichSu(lamBai, () => setLamBai(false));

  const doi = (c, bai = null) => {
    if (nd.daDangNhap) nd.coBan.chonTrinhDo(c, bai);
    doiCapMay(c);
    setHoi(null);
    setLamBai(false);
    xong(c);
  };
  const chon = (c, bai = null) => {
    // Chưa có tiến độ (tài khoản mới) hoặc là khách: đổi luôn, không có gì để mất
    if (moDau || !nd.daDangNhap || !nd.coBan.hocNgay) return doi(c, bai);
    if (c === cap && !bai) return quayLai();
    setHoi({ cap: c, bai });
  };

  if (lamBai) {
    return (
      <XacNhanTrinhDo
        quayLai={() => setLamBai(false)}
        // Đã đồng ý ngay trong màn kết quả, nên đổi luôn, không hỏi lại lần nữa
        chon={(kq) => doi(kq.cap, kq.bai)}
      />
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <h1 className="m-0 text-[length:1.375rem] leading-tight font-extrabold">
        {moDau ? "Chọn trình độ để bắt đầu" : "Đổi trình độ"}
      </h1>
      <p className={kieu.chuNho}>
        {moDau
          ? "Chọn khoá bạn muốn học. Bài hằng ngày sẽ bắt đầu từ bài đầu của khoá đó. Sau này muốn đổi thì bấm Đổi trình độ ở trang chủ."
          : "Chọn khoá bạn muốn học. Bài hằng ngày sẽ bắt đầu lại từ bài đầu của khoá đó."}
      </p>
      {/* Người chưa chắc trình độ (7.95) */}
      <OLuaChon
        bieuTuong="kiem-tra"
        tieuDe="Chưa chắc trình độ của mình?"
        moTa="Làm bài xác nhận trình độ (khoảng 5–15 phút), app sẽ đề xuất bài bắt đầu phù hợp"
        onClick={() => {
          setLamBai(true);
          window.scrollTo(0, 0);
        }}
      />
      {CAC_KHOA.map((c) => (
        <OLuaChon
          key={c}
          tieuDe={tieuDeKhoa(c)}
          nhanTieuDe={BAC_CAP[c]}
          moTa={MO_TA_CAP[c]}
          // Khoá đang học: viền nhấn và nhãn chữ "Đang học", không dùng biểu tượng (7.40)
          dangChon={!moDau && c === cap}
          nhanPhu={!moDau && c === cap ? "Đang học" : null}
          onClick={() => chon(c)}
        />
      ))}
      {hoi && (
        <HopThoaiXacNhan
          tieuDe={`Đổi sang ${TEN_DAY_KHOA[hoi.cap] ?? hoi.cap}?`}
          noiDung={
            <p className="m-0 leading-relaxed">
              Đổi trình độ sẽ mất tiến trình đang học. Bài hằng ngày sẽ bắt đầu lại từ bài{" "}
              {soBaiHien(hoi.bai ?? BAI_CUA_CAP[hoi.cap][0])} của {TEN_DAY_KHOA[hoi.cap] ?? `cấp ${hoi.cap}`}, tiến độ
              của bài {soBai ? soBaiHien(soBai) : ""} sẽ không được giữ.
            </p>
          }
          nutXacNhan="Đổi"
          nutHuy="Giữ nguyên"
          khiHuy={() => setHoi(null)}
          khiXacNhan={() => doi(hoi.cap, hoi.bai)}
        />
      )}
    </section>
  );
}
