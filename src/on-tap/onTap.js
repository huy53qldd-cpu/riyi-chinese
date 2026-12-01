/* =============================================================================
   ÔN TẬP NGẮT QUÃNG — TẠO CÂU (khoá Tiếng Trung cơ bản, quyết định 18.95, 18.96)
   =============================================================================
   Chép từ on-tap/onTap.js của Riyi Nihongo (quyết định 7.73, 7.90, 7.98a). Phần LƯU lịch ôn
   (mã mục, mức, khoảng cách ngày) nằm ở hoc-ngay/lichOn.js; file này lo phần chọn mục đến
   hạn và TẠO CÂU HỎI.

   Chỉ các mục người học từng làm SAI mới vào lịch: từ vựng ("hsk1-03-07"), chữ Hán
   ("kj-hsk1-人") và câu bài tập ngữ pháp ("hsk2-02-bt5"). Mỗi ngày tối đa SO_CAU_MOI_NGAY
   (30) câu. Lần ôn đầu là TRẮC NGHIỆM, từ lần thứ hai là câu GÕ PINYIN (số thanh, ví dụ
   ni3hao3, xem hoc-ngay/pinyinGo.js).

   Câu hỏi tạo mới mỗi lần ôn, dạng câu đổi theo ngày (cố định trong một ngày, mở lại vẫn ra
   cùng câu):
     - Từ vựng: nhìn từ chọn nghĩa / nhìn nghĩa chọn từ / nhìn từ chọn pinyin;
                lần 2 trở đi: nhìn chữ Hán (hoặc nghĩa) gõ pinyin.
     - Chữ Hán: nhìn nghĩa chọn chữ gần giống / chọn pinyin của một từ có chữ đó;
                lần 2 trở đi: gõ pinyin của một từ có chữ đó.
     - Ngữ pháp: hỏi lại đúng câu bài tập đã sai (luôn trắc nghiệm).
   ============================================================================= */

import {
  BAI_CUA_CAP,
  cauCachDoc,
  cauChonPinyin,
  cauChuHan,
  cauNguPhap,
  cauTuNguoc,
  cauTuVung,
  nghiaTracNghiem,
  soBaiHien,
  xao,
} from "../hoc-ngay/hocNgay.js";
import { SO_CAU_MOI_NGAY, capCuaMa } from "../hoc-ngay/lichOn.js";

export { SO_CAU_MOI_NGAY, capCuaMa };

// Từ chỉ gồm chữ Hán: chỉ những từ này mới hỏi "gõ pinyin" và "chọn pinyin"
const TOAN_HAN = /^[一-鿿㐀-䶿]+$/;

const TEN_CAP = { HSK1: "HSK 1", HSK2: "HSK 2", HSK3: "HSK 3", HSK4: "HSK 4", HSK5: "HSK 5", HSK6: "HSK 6" };

/** Số câu còn được ôn hôm nay. */
export function soCauConLai(nhatKyHomNay) {
  return Math.max(0, SO_CAU_MOI_NGAY - (nhatKyHomNay?.onTap ?? 0));
}

/**
 * Mã các mục đến hạn hôm nay, quá hạn lâu nhất trước; cùng ngày hạn thì trộn từ vựng với
 * chữ Hán (cố định trong ngày). Lấy tối đa `toiDa` mục.
 */
export function maDenHan(onTap, homNay, toiDa) {
  const den = Object.keys(onTap).filter((ma) => onTap[ma].h <= homNay);
  const thuTu = new Map(xao(den, `on-${homNay}`).map((ma, i) => [ma, i]));
  return den
    .sort((a, b) => onTap[a].h.localeCompare(onTap[b].h) || thuTu.get(a) - thuTu.get(b))
    .slice(0, toiDa);
}

/** Ngày đến hạn gần nhất SAU hôm nay (để báo "lần ôn tiếp theo"), không có thì null. */
export function ngayOnTiep(onTap, homNay) {
  let gan = null;
  for (const { h } of Object.values(onTap)) if (h > homNay && (!gan || h < gan)) gan = h;
  return gan;
}

/**
 * Gom dữ liệu một cấp để tạo câu ôn: tra từ theo mã, chữ Hán theo chữ, câu bài tập theo mã, và
 * danh sách cả cấp để lấy lựa chọn sai. `giaoTrinh` = giao-trinh-hsk{N}.json, `chuHan` = chu-han-hsk{N}.json.
 */
export function duLieuCap(giaoTrinh, chuHan) {
  const tuCapDo = giaoTrinh.baiHoc.flatMap((b) => b.tuVung);
  return {
    tu: new Map(tuCapDo.map((t) => [t.id, t])),
    chu: new Map(chuHan.danhSach.map((k) => [k.chu, k])),
    // Câu bài tập ngữ pháp theo mã, kèm bài chứa nó (7.90: ôn lại đúng câu đã sai)
    baiTap: new Map(giaoTrinh.baiHoc.flatMap((b) => b.baiTap.map((bt) => [bt.id, { bt, bai: b }]))),
    tuCapDo,
    chuCapDo: chuHan.danhSach,
  };
}

/** Một từ có hỏi được bằng pinyin không: toàn chữ Hán, số âm tiết khớp số chữ. */
const hoiDuocPinyin = (t) =>
  Boolean(t?.trung) && TOAN_HAN.test(t.trung) && t.pinyin?.filter(Boolean).length === [...t.trung].length;

/** Từ ví dụ của một chữ Hán để hỏi pinyin: có chữ đó, toàn chữ Hán, pinyin đủ. */
function viDuHoiPinyin(k, hat) {
  const ds = (k.viDu ?? []).filter((v) => hoiDuocPinyin(v));
  return xao(ds, `${hat}-vd`)[0] ?? null;
}

/**
 * Một câu ôn cho mã `ma`. `duLieu` = { HSK1: duLieuCap(...), ... } của các cấp có mục cần ôn.
 * Mục không còn trong dữ liệu thì null.
 */
export function cauOnTap(ma, duLieu, homNay, muc = null) {
  const cap = capCuaMa(ma);
  const d = cap && duLieu[cap];
  if (!d) return null;
  const hat = `on-${ma}-${homNay}`;
  // Lần ôn đầu (mức 0) là trắc nghiệm, từ lần thứ hai là câu gõ (quyết định 7.98a)
  const go = (muc?.m ?? 0) >= 1;

  // Ngữ pháp: hỏi lại đúng câu bài tập đã sai (7.90), luôn trắc nghiệm
  if (/-bt\d+$/.test(ma)) {
    const x = d.baiTap.get(ma);
    if (!x) return null;
    return { ...cauNguPhap(x.bt), id: ma, nhan: `Ngữ pháp · ${TEN_CAP[cap]} bài ${soBaiHien(x.bai.so)}` };
  }

  if (ma.startsWith("kj-")) {
    const k = d.chu.get(ma.slice(ma.indexOf("-", 3) + 1));
    if (!k) return null;
    const nhan = `Chữ Hán · ${TEN_CAP[cap]}`;
    const vd = viDuHoiPinyin(k, hat);
    // Câu gõ: nhìn một từ có chữ đó (không pinyin), gõ pinyin
    if (go && vd) {
      return {
        id: ma,
        loai: "go",
        hoi: "Gõ pinyin của từ này (ghi số thanh sau mỗi âm tiết, ví dụ ni3hao3):",
        de: vd.trung,
        kieuDe: "trung",
        dapAn: vd.pinyin.filter(Boolean),
        hien: { trung: vd.trung, pinyin: vd.pinyin, viet: vd.viet },
        nhan,
      };
    }
    const nguonDoc = d.tuCapDo.filter(hoiDuocPinyin);
    const cach = [
      () => cauChuHan(k, d.chuCapDo, hat),
      () => (vd ? cauChonPinyin({ id: ma, trung: vd.trung, pinyin: vd.pinyin, viet: vd.viet }, nguonDoc, hat) : null),
    ];
    for (const tao of xao(cach, `${hat}-dang`)) {
      const c = tao();
      if (c) return { ...c, id: ma, nhan };
    }
    return null;
  }

  // Từ vựng
  const t = d.tu.get(ma);
  if (!t) return null;
  // Mã từ ghi số bài TRONG CẤP; HSK 5, 6 hiện số bài toàn lộ trình như các màn khác (18.99)
  const trongCap = Number(ma.split("-")[1]);
  const soBai = trongCap && (cap === "HSK5" || cap === "HSK6") ? soBaiHien(BAI_CUA_CAP[cap][0] + trongCap - 1) : trongCap;
  const nhan = `Từ vựng · ${TEN_CAP[cap]} bài ${soBai || ""}`;
  if (go && hoiDuocPinyin(t)) {
    // Nhìn chữ Hán hoặc nhìn nghĩa, gõ pinyin (đổi dạng theo ngày)
    const nhinChu = xao(["chu", "nghia"], `${hat}-go`)[0] === "chu";
    return {
      id: ma,
      loai: "go",
      hoi: nhinChu
        ? "Gõ pinyin của từ này (ghi số thanh sau mỗi âm tiết, ví dụ ni3hao3):"
        : "Từ tiếng Trung nào có nghĩa này? Gõ pinyin (ghi số thanh, ví dụ ni3hao3):",
      de: nhinChu ? t.trung : nghiaTracNghiem(t.viet),
      kieuDe: nhinChu ? "trung" : "viet",
      dapAn: t.pinyin.filter(Boolean),
      hien: { trung: t.trung, pinyin: t.pinyin, viet: t.viet },
      nhan,
    };
  }
  const cach = [
    () => cauTuVung(t, d.tuCapDo, hat),
    () => cauTuNguoc(t, d.tuCapDo, hat),
    () => (hoiDuocPinyin(t) ? cauCachDoc(t, d.tuCapDo, hat) : null),
  ];
  for (const tao of xao(cach, `${hat}-dang`)) {
    const c = tao();
    if (c) return { ...c, id: ma, nhan };
  }
  return null;
}
