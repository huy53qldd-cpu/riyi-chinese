/* =============================================================================
   NÚT BACK CỦA ĐIỆN THOẠI / TRÌNH DUYỆT (chép từ Riyi Nihongo, quyết định 7.26)
   =============================================================================
   App không dùng thư viện điều hướng: màn nào đang mở chỉ là một biến trạng
   thái. Nên mỗi khi mở một "lớp" (màn con, bảng, hộp thoại) thì ghi thêm một
   mục vào lịch sử trình duyệt; bấm Back thì đóng lớp trên cùng thay vì thoát
   khỏi app. Ở trang chủ (không còn lớp nào) bấm Back mới thoát.

   Cách dùng trong một màn:
       useLopLichSu(dangMo, () => dong())
   - dangMo = true  → ghi một mục lịch sử
   - bấm Back       → gọi dong(). dong() trả về false nghĩa là CHƯA cho đóng
                      (ví dụ đang thi, phải hỏi lại trước): lớp được giữ nguyên.
   - đóng bằng nút trong app (dangMo = false, hoặc màn bị gỡ) → tự xoá mục
     lịch sử đã ghi, để lần Back sau không bị thừa một bước.
   ============================================================================= */

import { useEffect, useRef } from "react";

const ngan = []; // các lớp đang mở, lớp mới nhất ở cuối
let boQua = 0; // số lần popstate do chính app gây ra (khi tự xoá mục lịch sử)
let choLui = 0; // số mục lịch sử cần xoá, gom lại để lùi một lần
let henLui = null;
let daNghe = false;

function nghePopstate() {
  if (daNghe) return;
  daNghe = true;
  // Back chỉ đóng lớp, không được để trình duyệt tự kéo trang về vị trí cũ
  // (ví dụ đang thi bấm Back, hỏi lại rồi ở lại thì vẫn đúng chỗ đang làm)
  if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
  window.addEventListener("popstate", () => {
    if (boQua > 0) {
      boQua -= 1;
      return;
    }
    const lop = ngan.pop();
    if (!lop) return;
    lop.daDong = true;
    if (lop.dong() === false) {
      // Chưa cho đóng: ghi lại mục lịch sử vừa mất, giữ lớp
      lop.daDong = false;
      ngan.push(lop);
      window.history.pushState({ riyi: ngan.length }, "");
    }
  });
}

function moLop(dong) {
  nghePopstate();
  const lop = { dong, daDong: false };
  ngan.push(lop);
  window.history.pushState({ riyi: ngan.length }, "");
  return lop;
}

function dongLop(lop) {
  if (lop.daDong) return;
  lop.daDong = true;
  const i = ngan.indexOf(lop);
  if (i >= 0) ngan.splice(i, 1);
  // Nhiều lớp đóng cùng lúc (ví dụ về thẳng trang chủ): lùi một lần cho tất cả
  choLui += 1;
  if (henLui) return;
  henLui = setTimeout(() => {
    const k = choLui;
    choLui = 0;
    henLui = null;
    boQua += 1;
    window.history.go(-k);
  }, 0);
}

/** Ghi một mục lịch sử khi `dangMo`; bấm Back thì gọi `dong` (xem đầu file). */
export function useLopLichSu(dangMo, dong) {
  const ref = useRef(dong);
  useEffect(() => {
    ref.current = dong;
  });
  useEffect(() => {
    if (!dangMo) return undefined;
    const lop = moLop(() => ref.current());
    return () => dongLop(lop);
  }, [dangMo]);
}

/** Đổi màn (giá trị `khoa` đổi) thì cuộn về đầu trang (quyết định 7.27). */
export function useCuonLenDau(khoa) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [khoa]);
}
