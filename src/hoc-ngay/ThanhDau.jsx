/* =============================================================================
   THANH ĐẦU TRANG CỦA CÁC TRANG BÊN TRONG KHOÁ TIẾNG TRUNG CƠ BẢN
   (chép từ Riyi Nihongo, quyết định 7.33, 7.106 mục 11)
   =============================================================================

       [logo] Tiếng Trung cơ bản                      (⚙ Cài đặt)

   Bên trái là nút về Trang chủ của khoá (logo Riyi + tên khoá), bên phải là nút Cài đặt.
   Thanh GHIM ở đầu màn hình khi cuộn, nên ở cuối một trang dài vẫn về được ngay.
   Chiều cao: --cao-thanh-dau (tokens.css).
   ============================================================================= */

import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import Logo from "../thanh-phan/Logo.jsx";

/** Nút Cài đặt tròn (thay ảnh đại diện của Nihongo; Riyi Chinese chưa có ảnh đại diện). */
export function NutCaiDat({ moCaiDat, className = "" }) {
  return (
    <button
      type="button"
      onClick={moCaiDat}
      aria-label="Cài đặt"
      className={`border-vien text-chu-mo flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${className}`}
    >
      <BieuTuong ten="cai-dat" co={20} />
    </button>
  );
}

/** Nút về Trang chủ: logo nhỏ và tên khoá. */
export function NutTrangChu({ veTrangChu, className = "" }) {
  return (
    <button
      type="button"
      onClick={veTrangChu}
      aria-label="Về trang chủ"
      className={`flex min-w-0 items-center gap-2.5 text-left ${className}`}
    >
      <Logo rong={36} />
      <span className="text-nhan-chu min-w-0 truncate text-[length:1.125rem] leading-tight font-extrabold">Tiếng Trung cơ bản</span>
    </button>
  );
}

/**
 * @param {() => void} veTrangChu
 * @param {(() => void)|null} moCaiDat  null thì ẩn nút Cài đặt
 */
export default function ThanhDau({ veTrangChu, moCaiDat = null, className = "mb-5" }) {
  return (
    <header
      className={`border-vien bg-nen sticky top-0 z-30 -mx-5 -mt-4 flex items-center justify-between gap-3 border-b px-5 ${className}`}
      style={{
        minHeight: "calc(var(--cao-thanh-dau) + env(safe-area-inset-top))",
        paddingTop: "env(safe-area-inset-top)",
      }}
    >
      <NutTrangChu veTrangChu={veTrangChu} />
      {moCaiDat && <NutCaiDat moCaiDat={moCaiDat} />}
    </header>
  );
}
