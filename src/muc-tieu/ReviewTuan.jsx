/* =============================================================================
   REVIEW CUỐI TUẦN (chép từ muc-tieu/ReviewTuan.jsx của Riyi Nihongo, quyết định 7.92;
   khoá Tiếng Trung cơ bản, 18.95)
   =============================================================================
   Tổng kết một tuần (thứ Hai → Chủ nhật), xem được tuần này và tối đa 9 tuần trước (nhật ký
   giữ 70 ngày). Số liệu từ nhật ký (muc-tieu/tongKetCoBan.js):
     - ngày thắp sáng mặt trời, phút học, số câu đã làm, tỉ lệ đúng, số bài học xong, số câu
       ôn tập — mỗi số so với tuần trước
     - biểu đồ phút học từng ngày, tuần này so với tuần trước
     - đúng / sai theo từng nhóm (Pinyin, Từ vựng, Ngữ pháp, Chữ Hán...)
     - số mục đang chờ ôn (từng làm sai), nút sang Ôn tập
   Chỉ tài khoản đã đăng nhập.
   ============================================================================= */

import { useState } from "react";

import { useNguoiDung } from "../nguoi-dung/NguoiDung.jsx";
import { SO_NGAY_GIU, chuoiNgay, congNgay, dauTuan, docNgay } from "../nguoi-dung/nhatKy.js";
import BieuDoTuan from "../thanh-phan/BieuDoTuan.jsx";
import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import { kieu } from "../luyen-tap/tienIch.js";
import { NutQuayLai } from "../hoc-ngay/giaoDien.jsx";
import { CanDangNhap } from "./MucTieu.jsx";
import { NHOM_CAU_CB, tongKetTuanCB } from "./tongKetCoBan.js";

const SO_TUAN_LUI = Math.floor(SO_NGAY_GIU / 7) - 1;

/** "2026-11-09" → "9/11" */
const ngayNgan = (s) => `${Number(s.slice(8, 10))}/${Number(s.slice(5, 7))}`;

function OSo({ nhan, giaTri, truoc, donVi = "", phanTram = false }) {
  const chenh = truoc === null || giaTri === null ? null : giaTri - truoc;
  const hien = (v) => (v === null ? "—" : phanTram ? `${Math.round(v * 100)}%` : `${v}${donVi}`);
  return (
    <div className="border-vien bg-nen-noi flex flex-col gap-0.5 rounded-[var(--bo-goc)] border px-3 py-2.5">
      <span className="text-chu-mo text-[length:var(--co-chu-latin-nho)]">{nhan}</span>
      <span className="text-[length:1.375rem] leading-tight font-extrabold tabular-nums">{hien(giaTri)}</span>
      {chenh !== null && (
        <span className="text-chu-mo text-[length:0.75rem] tabular-nums">
          {chenh === 0
            ? "bằng tuần trước"
            : `${chenh > 0 ? "▲" : "▼"} ${phanTram ? `${Math.abs(Math.round(chenh * 100))}%` : `${Math.abs(chenh)}${donVi}`} so với tuần trước`}
        </span>
      )}
    </div>
  );
}

export default function ReviewTuan({ quayLai, moOn }) {
  const nd = useNguoiDung();
  const [lui, setLui] = useState(0); // 0 = tuần này, 1 = tuần trước...
  if (!nd.daDangNhap) {
    return (
      <CanDangNhap
        tieuDe="Đăng nhập để xem Review cuối tuần"
        moTa="Mỗi tuần app tổng kết số phút học, số câu đã làm, tỉ lệ đúng và so sánh với tuần trước."
        quayLai={quayLai}
      />
    );
  }
  const homNay = chuoiNgay();
  const dau = congNgay(dauTuan(homNay), -7 * lui);
  const kq = tongKetTuanCB(nd.nhatKy, dau);
  const truoc = tongKetTuanCB(nd.nhatKy, congNgay(dau, -7));
  const soNgayDaQua = lui === 0 ? Math.round((docNgay(homNay) - docNgay(dau)) / 86400000) + 1 : 7;
  const choOn = Object.values(nd.coBan.onTap).filter((v) => v.m === 0).length;
  const coSoLieu = kq.soCau > 0 || kq.phut > 0;

  return (
    <section className="flex flex-col gap-4">
      <NutQuayLai onClick={quayLai} nhan="Quay lại" />
      <h1 className="m-0 text-[length:1.375rem] leading-tight font-extrabold">Review cuối tuần</h1>

      {/* Chọn tuần */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          className={kieu.nutPhu}
          disabled={lui >= SO_TUAN_LUI}
          onClick={() => setLui((n) => n + 1)}
          aria-label="Tuần trước"
        >
          <BieuTuong ten="truoc" co={16} />
        </button>
        <p className="m-0 text-center font-bold">
          {lui === 0 ? "Tuần này" : lui === 1 ? "Tuần trước" : `${lui} tuần trước`}
          <span className="text-chu-mo block text-[length:var(--co-chu-latin-nho)] font-normal">
            {ngayNgan(dau)} – {ngayNgan(congNgay(dau, 6))}
          </span>
        </p>
        <button
          type="button"
          className={kieu.nutPhu}
          disabled={lui === 0}
          onClick={() => setLui((n) => n - 1)}
          aria-label="Tuần sau"
        >
          <BieuTuong ten="sau" co={16} />
        </button>
      </div>

      {!coSoLieu && (
        <p className={`${kieu.khung} ${kieu.chuNho}`}>
          Tuần này chưa có số liệu. Học bài hôm nay, ôn tập hoặc luyện thêm thì số liệu sẽ hiện ở đây.
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <OSo nhan="Ngày thắp sáng mặt trời" giaTri={kq.soNgayDat} truoc={truoc.soNgayDat} donVi="/7" />
        <OSo nhan="Thời gian học" giaTri={kq.phut} truoc={truoc.phut} donVi=" phút" />
        <OSo nhan="Số câu đã làm" giaTri={kq.soCau} truoc={truoc.soCau} />
        <OSo nhan="Tỉ lệ đúng" giaTri={kq.tiLeDung} truoc={truoc.tiLeDung} phanTram />
        <OSo nhan="Bài học xong" giaTri={kq.soBaiXong} truoc={truoc.soBaiXong} />
        <OSo nhan="Câu ôn tập" giaTri={kq.soCauOn} truoc={truoc.soCauOn} />
      </div>

      <div className={kieu.khung}>
        <p className={kieu.nhanTieuDe}>Phút học từng ngày</p>
        <BieuDoTuan
          tuanNay={kq.cacNgay.map((n) => n.phut)}
          tuanTruoc={truoc.cacNgay.map((n) => n.phut)}
          donVi="phút"
          soNgayDaQua={soNgayDaQua}
        />
      </div>

      <div className={kieu.khung}>
        <p className={kieu.nhanTieuDe}>Đúng / sai theo từng phần</p>
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {Object.entries(NHOM_CAU_CB)
            .filter(([n]) => kq.theoNhom[n].dung + kq.theoNhom[n].sai > 0)
            .map(([n, ten]) => {
              const { dung, sai } = kq.theoNhom[n];
              const tl = dung / (dung + sai);
              return (
                <li key={n} className="flex flex-col gap-1">
                  <div className="flex justify-between text-[length:var(--co-chu-latin-nho)]">
                    <span className="font-bold">{ten}</span>
                    <span className="tabular-nums">
                      đúng {dung} · sai {sai} · {Math.round(tl * 100)}%
                    </span>
                  </div>
                  <div className="bg-nen-phu h-2 overflow-hidden rounded-full" aria-hidden="true">
                    <div className="bg-nhan h-full rounded-full" style={{ width: `${tl * 100}%` }} />
                  </div>
                </li>
              );
            })}
          {Object.keys(NHOM_CAU_CB).every((n) => kq.theoNhom[n].dung + kq.theoNhom[n].sai === 0) && (
            <li className={kieu.chuNho}>Chưa làm câu nào trong tuần.</li>
          )}
        </ul>
      </div>

      <div className={`${kieu.khung} items-center text-center`}>
        <BieuTuong ten="on-tap" co={28} className="text-nhan-chu" />
        <p className="m-0 font-bold">
          {choOn > 0 ? `${choOn} mục bạn vừa làm sai đang chờ ôn lại` : "Không có mục nào vừa làm sai"}
        </p>
        <p className={kieu.chuNho}>Các từ, chữ Hán, ngữ pháp làm sai sẽ được hỏi lại theo lịch, càng nhớ thì càng giãn ra.</p>
        {moOn && (
          <button type="button" className={`${kieu.nutChinh} w-full`} onClick={moOn}>
            Sang Ôn tập
            <BieuTuong ten="sau" co={18} />
          </button>
        )}
      </div>
    </section>
  );
}
