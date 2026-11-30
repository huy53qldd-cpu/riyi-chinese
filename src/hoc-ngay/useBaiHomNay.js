/* =============================================================================
   BÀI HÔM NAY — dữ liệu dùng chung cho các màn Học / Luyện tập hằng ngày
   (chép từ Riyi Nihongo, đổi sang dữ liệu khoá Tiếng Trung cơ bản)
   =============================================================================
   Đã đăng nhập: bài lấy từ tiến độ `hocNgayCoBan` (NguoiDung.jsx, nd.coBan.hocNgay).
   Khách: luôn là bài đầu của cấp đang chọn trên máy, không lưu gì lên máy chủ.
   useDuLieuBai(cap, soBai): tải dữ liệu của một bài bất kỳ (LuyenMotBai.jsx dùng).
   ============================================================================= */

import { useMemo } from "react";

import { useNguoiDung } from "../nguoi-dung/NguoiDung.jsx";
import { cacBaiPinyin } from "./baiPinyin.js";
import { useCapDangHoc, useTaiDuLieu } from "./chung.jsx";
import { baiDauCuaCap, capCuaBai, chuCuaBai } from "./hocNgay.js";
import {
  CAP_TRUOC,
  TAI_CHU_HAN,
  TAI_DOC,
  TAI_GIAO_TRINH,
  TAI_NGHE,
  hamTaiBai,
  taiAmTietSanSang,
  taiChuGanGiong,
  taiPinyinKhoa,
} from "./taiHocNgay.js";

// Hàm rỗng CỐ ĐỊNH (cùng một hàm mỗi lần) cho chỗ không cần dữ liệu, để giữ nguyên số hook
const khongCoGiaoTrinh = () => Promise.resolve({ baiHoc: [] });
const khongCoChu = () => Promise.resolve({ danhSach: [] });
const khongCoGiong = () => Promise.resolve({ giong: {} });
const khongCoDoc = () => Promise.resolve({ mondai: [] });
const khongCoNghe = () => Promise.resolve({ cau: [] });
const khongCoKhoaPinyin = () => Promise.resolve(null);
const khongCoAmTiet = () => Promise.resolve(true);

export function useBaiHomNay() {
  const nd = useNguoiDung();
  const [capMay, doiCapMay] = useCapDangHoc();
  const khach = !nd.daDangNhap;
  const hn = nd.coBan.hocNgay;
  // Đã đăng nhập nhưng chưa có tiến độ khoá này (lần đầu, chưa chọn trình độ): chờ chọn
  const choTienDo = nd.daDangNhap && !hn;
  const soBai = khach ? baiDauCuaCap(capMay) : hn?.bai;
  const cap = khach ? capMay : soBai ? capCuaBai(soBai) : capMay;
  const du = useDuLieuBai(cap, soBai);

  return {
    nd,
    khach,
    cap,
    soBai,
    doiCapMay,
    hn: khach ? null : hn,
    ...du,
    dangTai: choTienDo || nd.trangThai === "dang-kiem-tra" || du.dangTai,
  };
}

/**
 * Dữ liệu để học / luyện MỘT bài bất kỳ (cấp `cap`, bài `soBai`): dùng cho bài hôm nay và
 * cho Luyện tập một bài ở tab Bài học (quyết định 7.66, 7.70, chọn bài nào cũng được).
 */
export function useDuLieuBai(cap, soBai) {
  const laPinyin = cap === "PINYIN";
  // Khoá Pinyin: chỉ cần pinyin.json và danh sách âm tiết có ghi âm; các file kia thay bằng hàm rỗng
  const gt = useTaiDuLieu(laPinyin ? khongCoGiaoTrinh : TAI_GIAO_TRINH[cap]);
  const chu = useTaiDuLieu(laPinyin ? khongCoChu : TAI_CHU_HAN[cap]);
  const giong = useTaiDuLieu(laPinyin ? khongCoGiong : taiChuGanGiong);
  const docHieu = useTaiDuLieu(laPinyin ? khongCoDoc : TAI_DOC[cap]);
  const nghe = useTaiDuLieu(laPinyin ? khongCoNghe : TAI_NGHE[cap]);
  const truoc = useTaiDuLieu(TAI_GIAO_TRINH[CAP_TRUOC[cap]] ?? khongCoGiaoTrinh);
  const py = useTaiDuLieu(laPinyin ? taiPinyinKhoa : khongCoKhoaPinyin);
  const amTiet = useTaiDuLieu(laPinyin ? taiAmTietSanSang : khongCoAmTiet);
  // Bản ĐẦY ĐỦ của bài (có câu ví dụ, mục tiêu); gt.du chỉ là bản gọn của cả cấp
  const day = useTaiDuLieu(laPinyin || !soBai ? khongCoGiaoTrinh : hamTaiBai(cap, soBai));

  const kq = useMemo(() => {
    if (laPinyin) {
      if (!py.du || !amTiet.du || !soBai) return null;
      const cacBai = cacBaiPinyin(py.du);
      const bai = cacBai.find((b) => b.so === soBai);
      return bai ? { cap, laPinyin: true, bai, cacBaiPinyin: cacBai } : null;
    }
    if (!gt.du || !chu.du || !giong.du || !docHieu.du || !nghe.du || !truoc.du || !day.du || !soBai) return null;
    const bai = day.du.so === soBai ? day.du : null;
    if (!bai) return null;
    const chuCuaBaiNay = chuCuaBai(bai, chu.du.danhSach);
    // Nguồn lựa chọn sai: từ / chữ / câu bài khoá của cả cấp
    const tuCapDo = gt.du.baiHoc.flatMap((b) => b.tuVung);
    const cauHoiThoaiCapDo = gt.du.baiHoc.flatMap((b) => (b.hoiThoai ?? []).flatMap((h) => h.cau));
    return {
      cap,
      bai,
      // Bài không có ngữ pháp (HSK 1 bài 1, 2) thì bỏ phần Ngữ pháp, như Nihongo bỏ phần Kanji khi bài không có kanji
      noiDung: { chu: chuCuaBaiNay, coNguPhap: bai.nguPhap.length > 0 && bai.baiTap.length > 0 },
      tuCapDo,
      chuCapDo: chu.du.danhSach,
      cauHoiThoaiCapDo,
      chuGanGiong: giong.du.giong,
      cacBaiCap: gt.du.baiHoc,
      // Bài của cấp dưới liền kề, để bài đầu cấp lấy thêm câu ngữ pháp ôn lại
      cacBaiCapTruoc: truoc.du?.baiHoc ?? [],
      // Bài đọc hiểu của bài (rỗng = dùng câu bài khoá)
      docHieuBai: docHieu.du.mondai.filter((m) => m.bai === soBai),
      // Câu luyện nghe của bài (rỗng = bài không có phần Luyện nghe)
      ngheBai: nghe.du.cau.filter((c) => c.bai === soBai),
    };
  }, [laPinyin, py.du, amTiet.du, day.du, cap, gt.du, chu.du, giong.du, docHieu.du, nghe.du, truoc.du, soBai]);

  const loi = gt.loi || chu.loi || giong.loi || docHieu.loi || nghe.loi || py.loi || day.loi;
  return { loi, dangTai: !kq && !loi, ...kq };
}
