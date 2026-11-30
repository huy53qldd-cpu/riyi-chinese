/* =============================================================================
   CHẾ ĐỘ "CHỈ TRA CỨU" CỦA CÁC TAB CHỮ HÁN / TỪ VỰNG / NGỮ PHÁP
   =============================================================================
   Ba tab này (man-hinh/TabChuHan.jsx, TabTuVung.jsx, TabNguPhap.jsx) vốn thuộc khung Phần 1:
   có "bài hôm nay", nút "Bắt đầu học ngay", đổi mục tiêu cấp, đèn đã học / chưa học, nút
   "Đã học" ghi vào tiến độ Phần 1.

   Khoá Tiếng Trung cơ bản (Phần 2) dùng lại ba tab này trong tab Tra cứu (hoc-ngay/TabTraCuu.jsx)
   nhưng CHỈ ĐỂ TRA CỨU: bọc chúng trong <ChiTraCuu>. Trong vùng đó:
     - không có bài hôm nay, không có nút "Bắt đầu học ngay", không đổi mục tiêu cấp,
       bấm cấp HSK nào thì xem danh sách cấp đó;
     - không có đèn đã học / chưa học và nút "Đã học" (không đụng tiến độ Phần 1);
     - ẨN HẾT tiếng Nhật (quyết định 18.97): âm On/Kun, tự dạng Nhật, nghĩa/ví dụ Nhật, đối chiếu
       cấu trúc Nhật. Mỗi tab tự ẩn bằng useChiTraCuu(); ChuNhat và VanBanPha cũng tự bỏ phần Nhật
       trong vùng này để không sót.
   Ngoài vùng bọc (Phần 1) mọi thứ giữ nguyên.
   ============================================================================= */

import { createContext, useContext } from "react";

const ChiTraCuuCtx = createContext(false);

/** true khi đang nằm trong tab Tra cứu của Phần 2. */
export const useChiTraCuu = () => useContext(ChiTraCuuCtx);

// Dòng ghi chú có nhắc tới tiếng Nhật: chữ "Nhật", On/Kun, kanji, kana, furigana, hoặc đoạn {ja|...}
const MAU_DONG_TIENG_NHAT = /Nhật|\bOn\b|\bKun\b|kanji|kana|furigana|\{ja\||[぀-ヿ]/i;

/** Bỏ khỏi danh sách "Chưa kiểm tra" những dòng nhắc tiếng Nhật (chỉ dùng khi useChiTraCuu() là true). */
export function boDongTiengNhat(danhSach = []) {
  return danhSach.filter((dong) => !MAU_DONG_TIENG_NHAT.test(dong));
}

export function ChiTraCuu({ children }) {
  return <ChiTraCuuCtx.Provider value={true}>{children}</ChiTraCuuCtx.Provider>;
}
