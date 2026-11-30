/* =============================================================================
   MÀN "ĐANG CHUẨN BỊ"
   =============================================================================
   Giữ chỗ cho các màn của khoá Tiếng Trung cơ bản chưa làm xong (Bài học, Ôn tập, Thi thử,
   Tra cứu, Review cuối tuần, Mục tiêu...). Màn thật sẽ thay vào ở banDoMan.jsx.
   ============================================================================= */

import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import { kieu } from "../luyen-tap/tienIch.js";
import { NutQuayLai } from "./giaoDien.jsx";

/**
 * @param {string} tieuDe   tên màn, ví dụ "Ôn tập"
 * @param {string} [moTa]   một dòng nói màn này sẽ có gì
 * @param {() => void} [quayLai]  có thì hiện nút "Trang chủ" ở đầu
 */
export default function DangChuanBi({ tieuDe, moTa = null, quayLai = null }) {
  return (
    <section className="flex flex-col gap-4">
      {quayLai && <NutQuayLai onClick={quayLai} nhan="Trang chủ" />}
      <div className={`${kieu.khung} items-center py-8 text-center`}>
        <BieuTuong ten="dong-ho" co={28} className="text-nhan-chu" />
        <p className="m-0 text-[length:1.25rem] font-bold">{tieuDe}</p>
        <p className={kieu.chuNho}>{moTa ?? "Phần này đang được chuẩn bị, sẽ có trong bản cập nhật sau."}</p>
      </div>
    </section>
  );
}
