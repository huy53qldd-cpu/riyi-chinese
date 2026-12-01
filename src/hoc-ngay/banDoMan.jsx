/* =============================================================================
   BẢN ĐỒ MÀN HÌNH CỦA KHOÁ TIẾNG TRUNG CƠ BẢN — MỘT CHỖ DUY NHẤT CẦN SỬA KHI GẮN MÀN MỚI
   =============================================================================
   Làm xong màn nào thì thay đúng một dòng ở đây, KHÔNG phải sửa TrangChu.jsx hay KhungCoBan.jsx.

   1. MAN_THEO_TAB   tab của thanh dưới (trừ Trang chủ) → màn.
        Mỗi màn là một hàm nhận { veTrangChu } và trả về nội dung (đã nằm trong khung có thanh đầu
        và thanh dưới, màn không cần tự vẽ chúng).
        Thi thử: src/thi-thu/ThiThu.jsx (dùng chung với Phần 1).
   2. MAN_PHU        các màn con mở từ ô ở Trang chủ → màn.
        Mỗi màn nhận { veTrangChu, du, tienDo, khach, soCauOn, moMan }:
          du       = bài hôm nay (useBaiHomNay), tienDo = tiến độ phiên (hoc, luyen, xong)
          moMan(t) = mở màn phụ khác ("on-tap", "review", "muc-tieu", "luyen-them", "luyen-pinyin")
   ============================================================================= */

import OnTapHomNay from "../on-tap/OnTapHomNay.jsx";
import ThiThu from "../thi-thu/ThiThu.jsx";
import MucTieu from "../muc-tieu/MucTieu.jsx";
import ReviewTuan from "../muc-tieu/ReviewTuan.jsx";
import { phanTramHoc, soBaiHien } from "./hocNgay.js";
import { LuyenThemBai, LuyenThemPinyin, coGiaoTrinh } from "./noiDungBaiCu.jsx";
import TabBaiHoc from "./TabBaiHoc.jsx";
import TabTraCuu from "./TabTraCuu.jsx";
import { TAB_CB } from "./tabCoBan.jsx";

export const MAN_THEO_TAB = {
  [TAB_CB.BAI_HOC]: () => <TabBaiHoc />,
  [TAB_CB.ON_TAP]: ({ veTrangChu }) => <OnTapHomNay veTrangChu={veTrangChu} />,
  // Thi thử dùng chung với Phần 1; khung Phần 2 đã có KhungChanThoat nên truyền khungNgoai
  [TAB_CB.THI_THU]: () => <ThiThu khungNgoai />,
  [TAB_CB.TRA_CUU]: () => <TabTraCuu />,
};

/** % phần Học của bài hôm nay (khoá Pinyin chỉ có một phần "py"). */
const phanTramHocBai = (du, tienDo) =>
  du.laPinyin ? (tienDo.hoc.includes("py") ? 100 : 0) : phanTramHoc(tienDo, du.noiDung);

export const MAN_PHU = {
  "on-tap": ({ veTrangChu }) => <OnTapHomNay veTrangChu={veTrangChu} coNutQuayLai />,
  review: ({ veTrangChu, moMan }) => <ReviewTuan quayLai={veTrangChu} moOn={() => moMan("on-tap")} />,
  "muc-tieu": ({ veTrangChu, du, tienDo, soCauOn, moMan }) => (
    <MucTieu
      quayLai={veTrangChu}
      phanTramHoc={phanTramHocBai(du, tienDo)}
      soCauOn={soCauOn}
      moHoc={() => moMan("hoc")}
      moOn={() => moMan("on-tap")}
      moLuyenThem={
        du.laPinyin
          ? () => moMan("luyen-pinyin")
          : du.cap && coGiaoTrinh(du.cap)
            ? () => moMan("luyen-them")
            : undefined
      }
      moReview={() => moMan("review")}
    />
  ),
  // Luyện thêm (quyết định 18.96, mục 7): bài tập sách + luyện thêm của bài hôm nay
  "luyen-them": ({ veTrangChu, du }) =>
    du.bai ? (
      <LuyenThemBai
        cap={du.cap}
        soTrongCap={du.bai.baiTrongCap}
        tieuDeBai={`Bài ${soBaiHien(du.bai.so)} · ${du.bai.tieuDeViet}`}
        quayLai={veTrangChu}
      />
    ) : null,
  // Luyện thêm của khoá Pinyin: trò chơi nghe chọn thanh có sẵn trong Bài 0
  "luyen-pinyin": ({ veTrangChu, du }) => (
    <LuyenThemPinyin baiPinyin={du.cacBaiPinyin?.[0]?.du} quayLai={veTrangChu} />
  ),
};
