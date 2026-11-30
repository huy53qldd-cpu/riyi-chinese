/* =============================================================================
   MỤC TIÊU HÔM NAY — THẮP SÁNG MẶT TRỜI (chép từ muc-tieu/MucTieu.jsx của Riyi Nihongo,
   quyết định 7.92, áp dụng cho khoá Tiếng Trung cơ bản ở 18.95)
   =============================================================================
   Mở từ dải "N ngày" ở trang chủ (chỉ tài khoản đã đăng nhập). Mục tiêu ngày: học xong phần
   Học của bài hôm nay → mặt trời sáng, chuỗi ngày cộng thêm một (NguoiDung.jsx, suaHomNay).
   Màn này cho thấy:
     - mặt trời hôm nay, chuỗi ngày liên tiếp
     - 7 mặt trời nhỏ của tuần (T2 → CN)
     - việc hôm nay: Học tập (bắt buộc cho mặt trời), Ôn tập, Luyện thêm
   ============================================================================= */

import { useNguoiDung } from "../nguoi-dung/NguoiDung.jsx";
import { cacNgayTrongTuan, chuoiNgay, dauTuan } from "../nguoi-dung/nhatKy.js";
import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import MatTroi from "../thanh-phan/MatTroi.jsx";
import { NutMoiDangNhap } from "../nguoi-dung/NhacDangNhap.jsx";
import { kieu } from "../luyen-tap/tienIch.js";
import { NutQuayLai, OLuaChon } from "../hoc-ngay/giaoDien.jsx";

const THU = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

/** Khung "cần đăng nhập" cho các màn chỉ dành cho tài khoản. */
export function CanDangNhap({ tieuDe, moTa, quayLai }) {
  return (
    <section className="flex flex-col gap-4">
      {quayLai && <NutQuayLai onClick={quayLai} nhan="Trang chủ" />}
      <div className={`${kieu.khung} items-center text-center`}>
        <BieuTuong ten="dang-nhap" co={28} className="text-nhan-chu" />
        <p className="m-0 font-bold">{tieuDe}</p>
        <p className={kieu.chuNho}>{moTa}</p>
        <NutMoiDangNhap nhan="Đăng nhập" className={kieu.nutChinh} />
      </div>
    </section>
  );
}

/**
 * `phanTramHoc` = % phần Học của bài hôm nay; `soCauOn` = số câu ôn còn lại hôm nay.
 * Các hàm mo… mở màn tương ứng.
 */
export default function MucTieu({ quayLai, phanTramHoc, soCauOn, moHoc, moOn, moLuyenThem, moReview }) {
  const nd = useNguoiDung();
  if (!nd.daDangNhap) {
    return (
      <CanDangNhap
        tieuDe="Đăng nhập để thắp sáng mặt trời mỗi ngày"
        moTa="Mỗi ngày học xong bài hôm nay, mặt trời sẽ sáng lên và chuỗi ngày học của bạn dài thêm."
        quayLai={quayLai}
      />
    );
  }
  const { dat, chuoi } = nd.tienDoHomNay;
  const homNay = chuoiNgay();
  const tuan = cacNgayTrongTuan(dauTuan(homNay));
  const soNgaySang = tuan.filter((n) => nd.nhatKy[n]?.dat).length;

  return (
    <section className="flex flex-col gap-4">
      <NutQuayLai onClick={quayLai} nhan="Trang chủ" />
      <div className={`${kieu.khung} items-center gap-3 py-6 text-center`}>
        <MatTroi dat={dat} lanVuaDat={nd.lanVuaDat} rong={136} />
        <h1 className="m-0 text-[length:1.25rem] leading-tight font-extrabold">
          {dat ? "Mặt trời hôm nay đã sáng!" : "Học xong bài hôm nay để thắp sáng mặt trời"}
        </h1>
        <p className="text-nhan-chu m-0 flex items-center gap-1.5 font-bold">
          <BieuTuong ten="chuoi" co={18} />
          {chuoi > 0 ? `${chuoi} ngày học liên tiếp` : "Chưa có chuỗi ngày học"}
        </p>
        <p className={kieu.chuNho}>
          {dat
            ? "Ngày mai quay lại học bài mới để giữ chuỗi nhé."
            : "Hoàn thành câu kiểm tra của từng phần trong bài hôm nay."}
        </p>
      </div>

      <div className={kieu.khung}>
        <p className={kieu.nhanTieuDe}>Tuần này · {soNgaySang}/7 ngày sáng</p>
        <ul className="m-0 grid list-none grid-cols-7 gap-1 p-0">
          {tuan.map((n, i) => (
            <li key={n} className="flex flex-col items-center gap-1">
              <MatTroi dat={Boolean(nd.nhatKy[n]?.dat)} rong={34} />
              <span
                className={`text-[length:0.75rem] font-bold ${n === homNay ? "text-nhan-chu" : "text-chu-mo"}`}
                aria-label={n === homNay ? `${THU[i]}, hôm nay` : THU[i]}
              >
                {THU[i]}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <p className={`${kieu.nhanTieuDe} m-0`}>Việc hôm nay</p>
      <OLuaChon
        noiBat
        bieuTuong="hoc-ngay"
        tieuDe="Học tập hằng ngày"
        moTa="Bắt buộc để thắp sáng mặt trời"
        nhanPhu={`${Math.round(phanTramHoc)}%`}
        daXong={phanTramHoc >= 100}
        onClick={moHoc}
      />
      <OLuaChon
        cam
        bieuTuong="on-tap"
        tieuDe="Ôn tập"
        moTa="Ôn lại các câu bạn từng làm sai"
        nhanPhu={soCauOn > 0 ? `${soCauOn} câu` : "Xong"}
        daXong={soCauOn === 0}
        onClick={moOn}
      />
      {moLuyenThem && (
        <OLuaChon
          noiBat
          bieuTuong="trac-nghiem"
          tieuDe="Luyện thêm"
          moTa="Không bắt buộc · bài tập sách và luyện thêm của bài hôm nay"
          onClick={moLuyenThem}
        />
      )}
      <OLuaChon cam bieuTuong="ket-qua" tieuDe="Review cuối tuần" moTa="Xem tuần này bạn đã học được những gì" onClick={moReview} />
    </section>
  );
}
