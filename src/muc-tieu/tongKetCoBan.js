/* =============================================================================
   TỔNG KẾT TUẦN CỦA KHOÁ TIẾNG TRUNG CƠ BẢN (Review cuối tuần, quyết định 7.92, 18.95)
   =============================================================================
   Chép từ nguoi-dung/nhatKy.js của Riyi Nihongo (hàm tongKetTuan, NHOM_CAU). Khác ở chỗ số
   câu đúng / sai lấy từ trường RIÊNG của khoá này trong nhật ký ngày:

       nhatKy["2026-11-30"] = {
         cbDung: { tv: 12, np: 5, on: 8 },   // nhóm câu → số câu làm đúng
         cbSai:  { kj: 2 },                  // nhóm câu → số câu làm sai
         onTap:  8,                          // số câu ôn tập đã làm
         giay, dat, baiXong: [...]           // dùng chung với phần còn lại của app
       }
   Nên số câu đúng / sai KHÔNG lẫn với Phần 1 (Phần 1 ghi ở ngay.dung / ngay.sai). Thời gian
   học, ngày thắp sáng mặt trời và bài xong là số liệu chung của cả app (một người học một
   ngày chỉ có một mặt trời).
   ============================================================================= */

import { NGAY_TRONG, cacNgayTrongTuan } from "../nguoi-dung/nhatKy.js";

/** Nhóm câu trả lời của khoá này, đúng thứ tự hiển thị. */
export const NHOM_CAU_CB = {
  py: "Pinyin",
  tv: "Từ vựng",
  np: "Ngữ pháp",
  kj: "Chữ Hán",
  nghe: "Nghe",
  doc: "Đọc",
  on: "Ôn tập",
};

/**
 * Tổng hợp một tuần (thứ Hai → Chủ nhật) bắt đầu từ `ngayDau`.
 * @returns {{
 *   cacNgay: Array<{ngay, phut, dung, sai, dat, bai}>,
 *   phut, soCau, soLanDung, soLanSai, tiLeDung (null nếu chưa làm câu nào),
 *   soNgayDat, soBaiXong, soCauOn,
 *   theoNhom: { [nhom]: { dung, sai } }
 * }}
 */
export function tongKetTuanCB(nhatKy, ngayDau) {
  let giay = 0;
  let soLanDung = 0;
  let soLanSai = 0;
  let soNgayDat = 0;
  let soBaiXong = 0;
  let soCauOn = 0;
  const theoNhom = Object.fromEntries(Object.keys(NHOM_CAU_CB).map((n) => [n, { dung: 0, sai: 0 }]));

  const cacNgay = cacNgayTrongTuan(ngayDau).map((ngay) => {
    const d = nhatKy[ngay] ?? NGAY_TRONG();
    let dung = 0;
    let sai = 0;
    for (const n of Object.keys(NHOM_CAU_CB)) {
      const a = Number(d.cbDung?.[n]) || 0;
      const b = Number(d.cbSai?.[n]) || 0;
      theoNhom[n].dung += a;
      theoNhom[n].sai += b;
      dung += a;
      sai += b;
    }
    giay += d.giay ?? 0;
    soLanDung += dung;
    soLanSai += sai;
    soCauOn += d.onTap ?? 0;
    soBaiXong += d.baiXong?.length ?? 0;
    if (d.dat) soNgayDat += 1;
    return { ngay, phut: Math.floor((d.giay ?? 0) / 60), dung, sai, dat: Boolean(d.dat), bai: d.baiXong ?? [] };
  });

  const tong = soLanDung + soLanSai;
  return {
    cacNgay,
    phut: Math.floor(giay / 60),
    soCau: tong,
    soLanDung,
    soLanSai,
    tiLeDung: tong > 0 ? soLanDung / tong : null,
    soNgayDat,
    soBaiXong,
    soCauOn,
    theoNhom,
  };
}
