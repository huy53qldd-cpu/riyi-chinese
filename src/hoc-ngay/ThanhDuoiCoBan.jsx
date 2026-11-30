/* =============================================================================
   THANH ĐIỀU HƯỚNG DƯỚI CỦA KHOÁ TIẾNG TRUNG CƠ BẢN (chép từ Riyi Nihongo, quyết định 7.28)
   =============================================================================
   Trang chủ + 4 tab, đặt ở đáy màn hình để ngón cái với tới được khi cầm điện thoại một tay.
   Danh sách tab lấy từ tabCoBan.jsx. doiTab(ma) nhận cả TAB_CB.TRANG_CHU.
   ============================================================================= */

import { TAB_THANH_DUOI_CB } from "./tabCoBan.jsx";

export default function ThanhDuoiCoBan({ tabDangMo, doiTab }) {
  return (
    <nav
      aria-label="Điều hướng chính"
      className="bg-nen-noi border-vien fixed inset-x-0 bottom-0 z-40 border-t"
      style={{
        // padding-bottom cộng thêm vùng an toàn của iPhone có thanh gạt dưới,
        // nếu không nút sẽ bị thanh đó che mất.
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <ul className="m-0 flex list-none items-stretch p-0">
        {TAB_THANH_DUOI_CB.map((tab) => {
          const dangMo = tab.ma === tabDangMo;
          return (
            <li key={tab.ma} className="flex-1">
              <button
                type="button"
                onClick={() => doiTab(tab.ma)}
                // aria-current cho trình đọc màn hình biết đang ở tab nào
                aria-current={dangMo ? "page" : undefined}
                className={`active:bg-nen-phu flex w-full flex-col items-center justify-center gap-1 bg-transparent px-1 pt-2 pb-1.5 transition-colors ${
                  dangMo ? "text-nhan-chu" : "text-chu-mo"
                }`}
                style={{ minHeight: "var(--cao-thanh-duoi)" }}
              >
                <tab.Icon width="1.5rem" height="1.5rem" />
                <span className="text-[0.75rem] leading-tight font-semibold whitespace-nowrap">{tab.nhan}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
