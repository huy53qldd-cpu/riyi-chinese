/* =============================================================================
   MẢNH GIAO DIỆN DÙNG CHUNG CHO TRANG CHỦ, HỌC VÀ LUYỆN TẬP HẰNG NGÀY
   (chép nguyên từ Riyi Nihongo)
   Màu lấy từ tokens.css qua class Tailwind (nhan, dung, vien...), không ghi mã màu.
   ============================================================================= */

import { useId } from "react";

import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import { kieu } from "../luyen-tap/tienIch.js";

/** Ngôi sao lấp lánh 4 cánh, tâm (x, y), bán kính r. */
const sao4 = (x, y, r) =>
  `M${x},${y - r} Q${x},${y} ${x + r},${y} Q${x},${y} ${x},${y + r} Q${x},${y} ${x - r},${y} Q${x},${y} ${x},${y - r} Z`;

/** Cao hiển thị của dấu V (px); nhô lên khỏi mép trên nút 40% chiều cao này. */
const CAO_DAU_XONG = 88;

/**
 * Dấu V "đã xong 100%" (quyết định 7.100, theo ảnh mẫu của chủ dự án): nét cọ màu
 * cam logo (cam đậm ở đáy → cam logo → vàng cam ở đầu nhọn), quầng sáng cam, bóng
 * đổ sang phải và vài đốm lấp lánh. Đặt trong khung `relative` của nút, ở góc
 * trên phải, nhô lên khỏi mép trên 40% chiều cao. Hiệu ứng ở index.css (.dau-xong).
 */
export function DauXong({ nhan = "Đã hoàn thành" }) {
  const id = `dau-xong-${useId().replace(/:/g, "")}`;
  return (
    <span
      className="dau-xong pointer-events-none absolute right-3"
      style={{ top: -CAO_DAU_XONG * 0.4 }}
      role="img"
      aria-label={nhan}
    >
      <svg viewBox="0 0 110 110" width={CAO_DAU_XONG} height={CAO_DAU_XONG} aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0.1" y1="1" x2="0.9" y2="0">
            <stop offset="0" stopColor="var(--cam-dau-xong)" />
            <stop offset="0.38" stopColor="var(--giua-dau-xong)" />
            <stop offset="1" stopColor="var(--vang-dau-xong)" />
          </linearGradient>
        </defs>
        {/* Nét cọ: chân ngắn dày, chân dài thon dần tới đầu nhọn trên phải */}
        <path
          d="M12,62 Q15,52 25,57 L42,77 Q62,38 90,7 Q98,1 100,8 Q74,46 51,97 Q44,109 35,100 Q24,83 12,62 Z"
          fill={`url(#${id})`}
        />
        {/* Vệt sáng dọc chân dài cho có khối */}
        <path
          d="M45,88 Q64,50 92,11"
          fill="none"
          stroke="var(--vang-sang-dau-xong)"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* Đốm lấp lánh */}
        <path className="dau-xong-sao" d={sao4(64, 22, 8)} fill="var(--vang-sang-dau-xong)" />
        <path className="dau-xong-sao dau-xong-sao-2" d={sao4(16, 36, 6)} fill="var(--vang-sang-dau-xong)" />
        <path className="dau-xong-sao dau-xong-sao-3" d={sao4(88, 50, 5)} fill="var(--vang-sang-dau-xong)" />
      </svg>
    </span>
  );
}

/** Thanh tiến độ %, kèm số % ở bên phải. `trenNen`: nằm trên thẻ nổi bật (theo màu chữ thẻ). */
export function ThanhPhanTram({ phanTram, nhan, trenNen = false }) {
  const p = Math.max(0, Math.min(100, Math.round(phanTram)));
  return (
    <div className="flex items-center gap-2" aria-label={nhan ? `${nhan}: ${p}%` : `${p}%`}>
      <div className={`h-2 flex-1 overflow-hidden rounded-full ${trenNen ? "bg-chu-tren-nhan/25" : "bg-nen-phu"}`}>
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${trenNen ? "bg-chu-tren-nhan" : "bg-nhan"}`}
          style={{ width: `${p}%` }}
        />
      </div>
      <span
        className={`w-10 shrink-0 text-right text-[length:var(--co-chu-latin-nho)] font-bold ${trenNen ? "" : "text-nhan-chu"}`}
      >
        {p}%
      </span>
    </div>
  );
}

/** Nút "← Quay lại" ở đầu mỗi màn con. */
export function NutQuayLai({ onClick, nhan = "Quay lại" }) {
  return (
    <div>
      <button type="button" onClick={onClick} className={kieu.nutPhu}>
        <BieuTuong ten="quay-lai" co={16} />
        {nhan}
      </button>
    </div>
  );
}

/**
 * Một ô lựa chọn lớn: biểu tượng, tiêu đề, dòng mô tả, thêm phần dưới (thanh %...).
 * `daXong` hiện dấu tích; `nhanPhu` là nhãn nhỏ bên phải (ví dụ "Đang chuẩn bị").
 * `nhanTieuDe` là nhãn tròn ngay sau tiêu đề (ví dụ "Trung cấp"); `lon` cho biểu
 * tượng to hơn (các ô ở trang chủ). `noiBat`: tô nền màu nút, chữ sáng (hai ô
 * Học / Luyện tập hằng ngày ở trang chủ, quyết định 7.20).
 */
export function OLuaChon({
  bieuTuong,
  tieuDe,
  moTa,
  onClick,
  daXong,
  nhanPhu,
  nhanTieuDe,
  children,
  nho = false,
  lon = false,
  noiBat = false,
  cam = false,
  dangChon = false,
  dauXongLon = false,
  chiXem = false,
}) {
  // Thẻ tô nền (xanh hoặc cam): chữ và biểu tượng có bóng đổ
  const toNen = noiBat || cam;
  // `chiXem`: ô chỉ để đọc (không bấm được, không mũi tên) — quyết định 7.106, mục 20
  const Khung = chiXem ? "div" : "button";
  const nut = (
    <Khung
      {...(chiXem ? {} : { type: "button", onClick })}
      className={`flex w-full flex-col gap-2 rounded-[var(--bo-goc)] text-left ${
        toNen
          ? `${cam ? "the-cam" : "the-noi-bat"} transition-[filter] active:brightness-95`
          : chiXem
            ? "bg-nen-noi border-vien border"
            : `bg-nen-noi hover:border-nhan active:border-nhan active:bg-nen-phu transition-colors ${
                dangChon ? "border-nhan border-2" : "border-vien border"
              }`
      } ${nho ? "p-3" : "p-4"}`}
    >
      <div className="flex items-center gap-3">
        {bieuTuong && (
          <span
            className={`bong-icon flex shrink-0 items-center justify-center rounded-full ${
              toNen ? "bg-white/20" : "bg-nhan-nhat text-nhan-chu"
            } ${lon ? "h-12 w-12" : "h-10 w-10"}`}
          >
            <BieuTuong ten={bieuTuong} co={lon ? 24 : 20} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="bong-chu flex flex-wrap items-center gap-x-2 gap-y-1 text-[length:var(--co-chu-latin)] leading-snug font-bold">
            {tieuDe}
            {nhanTieuDe && <NhanTron>{nhanTieuDe}</NhanTron>}
          </div>
          {moTa && (
            <div
              className={`mt-0.5 text-[length:var(--co-chu-latin-nho)] leading-snug ${toNen ? "opacity-90" : "text-chu-mo"}`}
            >
              {moTa}
            </div>
          )}
        </div>
        {dauXongLon ? (
          // Chừa chỗ cho dấu V lớn ở góc trên phải (vẽ bên ngoài nút, 7.100)
          <span className="w-14 shrink-0" />
        ) : daXong ? (
          <span className={`shrink-0 ${toNen ? "" : "text-dung"}`} aria-label="Đã xong">
            <BieuTuong ten="da-hoc" co={22} />
          </span>
        ) : nhanPhu ? (
          <span
            className={`shrink-0 rounded-[var(--bo-goc-tron)] px-2.5 py-1 text-[0.75rem] font-bold whitespace-nowrap ${
              dangChon ? "bg-nhan-nhat text-nhan-chu" : "bg-nen-phu text-chu-mo"
            }`}
          >
            {nhanPhu}
          </span>
        ) : chiXem ? null : (
          <span className={`shrink-0 ${toNen ? "" : "text-nhan-chu"}`} aria-hidden="true">
            <BieuTuong ten="sau" co={20} />
          </span>
        )}
      </div>
      {children}
    </Khung>
  );
  if (!dauXongLon) return nut;
  // Xong 100%: dấu V lớn nhô lên khỏi mép trên (mt-8 chừa chỗ cho phần nhô)
  return (
    <div className="relative mt-8">
      {nut}
      <DauXong />
    </div>
  );
}

/**
 * Màn chúc mừng khi học / luyện tập xong bài hôm nay (quyết định 7.50): hình
 * pháo giấy, tiêu đề, chuỗi ngày học (nếu đã đăng nhập), rồi các nút đi tiếp.
 */
export function ChucMung({ tieuDe, moTa, chuoi = 0, children }) {
  return (
    <div className={`${kieu.khung} hieu-ung-dung items-center gap-3 py-6 text-center`}>
      <span className="bg-nhan-nhat text-nhan-chu flex h-16 w-16 items-center justify-center rounded-full">
        <BieuTuong ten="chuc-mung" co={32} />
      </span>
      <p className="m-0 text-[length:1.375rem] leading-tight font-extrabold">{tieuDe}</p>
      {moTa && <p className={kieu.chuNho}>{moTa}</p>}
      {chuoi > 0 && (
        <p className="text-nhan-chu m-0 flex items-center gap-1.5 font-bold">
          <BieuTuong ten="chuoi" co={18} />
          {chuoi} ngày học liên tiếp
        </p>
      )}
      <div className="mt-1 flex w-full flex-col gap-2">{children}</div>
    </div>
  );
}

/** Nhãn tròn nhỏ nền nhấn nhạt ("Trung cấp", "40% hoàn thành"). */
export function NhanTron({ children }) {
  return (
    <span className="bg-nhan-nhat text-nhan-chu shrink-0 rounded-[var(--bo-goc-tron)] px-2.5 py-0.5 text-[0.75rem] font-bold whitespace-nowrap">
      {children}
    </span>
  );
}
