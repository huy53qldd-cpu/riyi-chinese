/* =============================================================================
   KHUNG CỦA KHOÁ "TIẾNG TRUNG CƠ BẢN" (Phần 2) — thay màn lộ trình 6 buổi (quyết định 18.95)
   =============================================================================
   Mở khi bấm ô "Tiếng Trung cơ bản" ở màn chọn khoá (App.jsx). Giữ tab đang mở:
     - Trang chủ (TrangChu.jsx): bài hôm nay, Học / Luyện tập hằng ngày, ...
     - Bài học · Ôn tập · Thi thử · Tra cứu: mỗi tab một màn, bản đồ ở banDoMan.jsx
       (hiện là "Đang chuẩn bị"; bước sau gắn màn thật vào MAN_THEO_TAB, không sửa file này)
   Cài đặt mở ngay trong khung này; "Đổi khoá học" trong Cài đặt về màn chọn khoá.
   Thư mục src/co-ban/ (lộ trình 6 buổi cũ) KHÔNG xoá: tab Bài học sau này dùng lại các thành
   phần hiển thị của nó.
   ============================================================================= */

import { useState } from "react";

import CaiDat from "../man-hinh/CaiDat.jsx";
import { KhungChanThoat } from "./chanThoat.jsx";
import { MAN_THEO_TAB } from "./banDoMan.jsx";
import { TAB_CB } from "./tabCoBan.jsx";
import ThanhDau from "./ThanhDau.jsx";
import ThanhDuoiCoBan from "./ThanhDuoiCoBan.jsx";
import TrangChu from "./TrangChu.jsx";

export default function KhungCoBan({ thoatKhoa }) {
  const [tab, setTab] = useState(TAB_CB.TRANG_CHU);
  const [moCaiDat, setMoCaiDat] = useState(false);

  if (moCaiDat) return <CaiDat quayLai={() => setMoCaiDat(false)} thoatKhoa={thoatKhoa} />;

  if (tab === TAB_CB.TRANG_CHU) {
    return <TrangChu thoatKhoa={thoatKhoa} moCaiDat={() => setMoCaiDat(true)} moTab={setTab} />;
  }

  const veTrangChu = () => setTab(TAB_CB.TRANG_CHU);
  const Man = MAN_THEO_TAB[tab];
  return (
    <KhungChanThoat back={veTrangChu}>
      {(chanThoat) => (
        <main
          className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 pt-4 pb-6"
          style={{ paddingBottom: "calc(var(--cao-thanh-duoi) + env(safe-area-inset-bottom) + 16px)" }}
        >
          <ThanhDau veTrangChu={chanThoat(veTrangChu)} moCaiDat={chanThoat(() => setMoCaiDat(true))} />
          {Man ? <Man veTrangChu={veTrangChu} /> : null}
          <ThanhDuoiCoBan tabDangMo={tab} doiTab={(t) => t !== tab && chanThoat(() => setTab(t))()} />
        </main>
      )}
    </KhungChanThoat>
  );
}
