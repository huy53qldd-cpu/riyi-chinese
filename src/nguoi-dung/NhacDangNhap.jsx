/* =============================================================================
   NHẮC ĐĂNG NHẬP (chỉ hiện khi đang ở chế độ khách) — chép từ Riyi Nihongo
   =============================================================================
   Dòng nhắc: "Bạn đang học ở chế độ khách: tiến độ chỉ lưu trên máy này." (tiến độ
   của khách được nhớ trên máy, quyết định 7.106 mục 4a). Chữ "Đăng nhập ngay" là một
   đường link gạch chân, màu nhấn, bấm vào sẽ mở bảng đăng nhập (Google hoặc email),
   cùng khối nút đăng nhập ở Cài đặt. Đã đăng nhập thì không hiện gì.

   Mục 14 (7.106): lời nhắc này chỉ để ở MỘT chỗ là dải trên trang chủ. Chỗ khác muốn
   mời đăng nhập thì dùng nút riêng, mở thẳng bảng đăng nhập bằng `batDauMo` (không
   hiện dòng nhắc) và `khiDong` (báo khi đóng bảng).
   ============================================================================= */

import { useState } from "react";

import { useNguoiDung } from "./NguoiDung.jsx";
import { useLopLichSu } from "../thanh-phan/lichSu.js";
import { NutDangNhap } from "../man-hinh/CaiDat.jsx";

/** Nút mời đăng nhập (không kèm dòng nhắc): bấm mở bảng đăng nhập. Đã đăng nhập thì không hiện. */
export function NutMoiDangNhap({ nhan = "Đăng nhập", className = "" }) {
  const nd = useNguoiDung();
  const [mo, setMo] = useState(false);
  if (nd.daDangNhap) return null;
  return (
    <>
      <button type="button" className={className} onClick={() => setMo(true)}>
        {nhan}
      </button>
      {mo && <NhacDangNhap batDauMo khiDong={() => setMo(false)} />}
    </>
  );
}

export default function NhacDangNhap({ className = "", batDauMo = false, khiDong = null }) {
  const nd = useNguoiDung();
  const [moBang, setMoBang] = useState(batDauMo);
  const dong = () => {
    setMoBang(false);
    khiDong?.();
  };
  // Nút Back của điện thoại đóng bảng đăng nhập (quyết định 7.26)
  useLopLichSu(moBang, dong);

  if (nd.daDangNhap) return null;

  return (
    <>
      {!batDauMo && (
        <span className={className}>
          Bạn đang học ở chế độ khách, tiến độ chỉ lưu trên máy này.{" "}
          <button
            type="button"
            onClick={() => setMoBang(true)}
            className="text-nhan-chu font-bold underline underline-offset-2"
          >
            Đăng nhập ngay
          </button>
        </span>
      )}

      {moBang && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Đăng nhập"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--mo-dan)] p-4 sm:items-center"
          onClick={dong}
        >
          <div
            className="border-vien bg-nen-noi flex max-h-[85vh] w-full max-w-sm flex-col gap-4 overflow-y-auto rounded-[var(--bo-goc-lon)] border p-5 shadow-[0_8px_30px_var(--bong)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="m-0 text-[length:var(--co-chu-latin)] font-bold">Đăng nhập</p>
              <button
                type="button"
                onClick={dong}
                aria-label="Đóng"
                className="text-chu-mo px-2 text-[length:var(--co-chu-latin)]"
              >
                ×
              </button>
            </div>
            <p className="text-chu-mo m-0 text-[length:var(--co-chu-latin-nho)] leading-relaxed">
              Đăng nhập để lưu tiến độ học, mục tiêu và luyện tập hằng ngày, và dùng được trên nhiều máy.
            </p>
            <NutDangNhap nd={nd} />
          </div>
        </div>
      )}
    </>
  );
}
