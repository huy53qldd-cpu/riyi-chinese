/* =============================================================================
   CÁC TAB CỦA KHOÁ "TIẾNG TRUNG CƠ BẢN" (thanh dưới kiểu Riyi Nihongo, quyết định 7.28, 18.95)
   =============================================================================
   Thanh dưới: Trang chủ · Bài học · Ôn tập · Thi thử · Tra cứu.
   Khai báo tab ở ĐÚNG MỘT CHỖ này; việc "tab nào mở màn nào" nằm ở banDoMan.jsx.
   Khác danhSachTab.jsx (thanh dưới của khoá cho người biết tiếng Nhật, giữ nguyên).
   ============================================================================= */

import { BookOpen, History, House, Search } from "lucide-react";

import { IconThiThu } from "../thanh-phan/danhSachTab.jsx";

export const TAB_CB = {
  TRANG_CHU: "cb-trang-chu",
  BAI_HOC: "cb-bai-hoc",
  ON_TAP: "cb-on-tap",
  THI_THU: "cb-thi-thu",
  TRA_CUU: "cb-tra-cuu",
};

// Biểu tượng Lucide nhận width / height như các biểu tượng vẽ tay trong danhSachTab.jsx
const tuLucide = (Hinh) =>
  function BieuTuongTab({ width, height, ...khac }) {
    return <Hinh width={width} height={height} strokeWidth={1.8} aria-hidden="true" focusable="false" {...khac} />;
  };

/** Năm tab của thanh dưới, đúng thứ tự hiển thị. nhan = chữ dưới biểu tượng, phải NGẮN. */
export const TAB_THANH_DUOI_CB = [
  { ma: TAB_CB.TRANG_CHU, nhan: "Trang chủ", Icon: tuLucide(House) },
  { ma: TAB_CB.BAI_HOC, nhan: "Bài học", Icon: tuLucide(BookOpen) },
  { ma: TAB_CB.ON_TAP, nhan: "Ôn tập", Icon: tuLucide(History) },
  { ma: TAB_CB.THI_THU, nhan: "Thi thử", Icon: IconThiThu },
  { ma: TAB_CB.TRA_CUU, nhan: "Tra cứu", Icon: tuLucide(Search) },
];
