/* =============================================================================
   HỌC VÀ LUYỆN TẬP HẰNG NGÀY — LOGIC (khoá "Tiếng Trung cơ bản", quyết định 18.95, 18.96)
   =============================================================================
   Chép từ src/hoc-ngay/hocNgay.js của Riyi Nihongo (quyết định 6.1), giữ nguyên các con số
   và luật; phần riêng tiếng Nhật đổi sang tiếng Trung theo tai-lieu/CHUYEN-NIHONGO-PHAN-2.md.

   Tiến độ lưu trên Firestore ở trường `hocNgayCoBan` (chỉ tài khoản đã đăng nhập):
     {
       bai:   7,                 // mã bài đang học (xem ĐÁNH SỐ BÀI bên dưới)
       ngay:  "2026-10-26",      // ngày cuối cùng mở bài này
       xong:  "2026-10-26",      // ngày học xong phần Học (đạt 100%), "" = chưa
       hoc:   ["tv", "np"],      // phần Học đã trả lời ĐÚNG câu kiểm tra
       luyen: { tv: [...], np: [...], kj: [...], nghe: [...], doc: [...] }
                                 // mã các câu Luyện tập đã làm ĐÚNG
     }
   Luôn ghi ĐỦ mọi khoá (mảng rỗng, chuỗi rỗng): Firestore ghi kiểu gộp (merge),
   khoá nào bị bỏ đi thì bản cũ trên máy chủ vẫn còn.

   ĐÁNH SỐ BÀI TOÀN LỘ TRÌNH:
     HSK 1 = bài 1–15, HSK 2 = 16–30, HSK 3 = 31–48, HSK 4 = 49–68.
     HSK 5 = bài 69–148, HSK 6 = 149–238 (quyết định 18.99). Mã LƯU TRỮ của hai cấp này là
     501–580 và 601–690, để không đụng mã 201–202 của khoá Pinyin đã lưu; hiện cho người học
     phải đổi qua soBaiHien.
     Khoá Pinyin (Bài 0, như khoá Bảng chữ cái của Nihongo): 2 bài, mã nội bộ 201–202
     (người học thấy "Bài 1–2"), học xong thì sang bài 1 của HSK 1.

   LUẬT GIAO BÀI (chủ dự án chốt):
     - Mỗi ngày một bài. Học xong (phần Học 100%) thì SANG NGÀY HÔM SAU mới giao
       bài tiếp theo. Chưa xong thì hôm sau vẫn giữ bài cũ và phần đã làm.
     - Chọn trình độ: bắt đầu lại từ bài đầu của cấp đó.
     - Khách: không lưu gì trên máy chủ, luôn là bài đầu của cấp đang chọn.
   ============================================================================= */

import { pinyinGanGiong } from "./pinyinGanGiong.js";

// Bài đầu, bài cuối của từng cấp. PINYIN = khoá Pinyin (Bài 0 cũ): 2 bài, mã nội bộ 201–202.
export const BAI_CUA_CAP = {
  HSK1: [1, 15],
  HSK2: [16, 30],
  HSK3: [31, 48],
  HSK4: [49, 68],
  HSK5: [501, 580],
  HSK6: [601, 690],
  PINYIN: [201, 202],
};
// Thứ tự các cấp của lộ trình (khoá Pinyin đứng trước HSK 1, không nằm trong mảng này)
const LO_TRINH = ["HSK1", "HSK2", "HSK3", "HSK4", "HSK5", "HSK6"];
// Số bài người học thấy ở bài đầu của cấp có mã lưu khác số hiển thị
const SO_HIEN_DAU = { PINYIN: 1, HSK5: 69, HSK6: 149 };

const capCoBai = (bai) => Object.keys(BAI_CUA_CAP).find((c) => bai >= BAI_CUA_CAP[c][0] && bai <= BAI_CUA_CAP[c][1]);

/** Mã bài có thật không (bài của một cấp HSK hoặc của khoá Pinyin). */
export function laBaiHopLe(bai) {
  return Boolean(capCoBai(bai));
}

/** Bài kế tiếp trong lộ trình; hết lộ trình thì null. */
export function baiTiepTheo(bai) {
  const cap = capCoBai(bai);
  if (!cap) return null;
  if (bai < BAI_CUA_CAP[cap][1]) return bai + 1;
  if (cap === "PINYIN") return BAI_CUA_CAP.HSK1[0];
  const sau = LO_TRINH[LO_TRINH.indexOf(cap) + 1];
  return sau ? BAI_CUA_CAP[sau][0] : null;
}

/** Số bài người học thấy: bài Pinyin 201 → 1, bài HSK 5 mã 501 → 69. */
export function soBaiHien(bai) {
  const cap = capCoBai(bai);
  return SO_HIEN_DAU[cap] ? bai - BAI_CUA_CAP[cap][0] + SO_HIEN_DAU[cap] : bai;
}

export const PHAN_HOC = ["tv", "np", "kj"];
// Phần Học của bài Pinyin: một phần "py"
export const PHAN_HOC_PINYIN = ["py"];
export const PHAN_LUYEN = ["tv", "np", "kj", "nghe", "doc"];

export function capCuaBai(bai) {
  return capCoBai(bai) ?? "HSK1";
}

export function baiDauCuaCap(cap) {
  return (BAI_CUA_CAP[cap] ?? BAI_CUA_CAP.HSK1)[0];
}

/** Tiến độ mới tinh, bắt đầu ở `bai`. */
export function hocNgayMoi(bai, ngay) {
  return {
    bai,
    ngay,
    xong: "",
    hoc: [],
    luyen: Object.fromEntries(PHAN_LUYEN.map((p) => [p, []])),
  };
}

/** Giữ lại phần hợp lệ của dữ liệu đọc từ Firestore; sai hỏng thì trả về null. */
export function chuanHoaHocNgay(thu) {
  const bai = Math.round(Number(thu?.bai));
  if (!laBaiHopLe(bai)) return null;
  const ds = (x) => (Array.isArray(x) ? x.filter((v) => typeof v === "string") : []);
  const ngay = typeof thu.ngay === "string" ? thu.ngay : "";
  const hn = {
    bai,
    ngay,
    xong: typeof thu.xong === "string" ? thu.xong : "",
    hoc: ds(thu.hoc).filter((p) => PHAN_HOC.includes(p) || PHAN_HOC_PINYIN.includes(p)),
    luyen: Object.fromEntries(PHAN_LUYEN.map((p) => [p, ds(thu.luyen?.[p])])),
  };
  // Tài khoản mới chưa chọn trình độ (quyết định 7.21): chọn xong thì mất cờ này
  if (thu.chuaChonCap === true) hn.chuaChonCap = true;
  return hn;
}

/**
 * Luật sang ngày. Trả về CHÍNH đối tượng cũ nếu không có gì đổi (để khỏi ghi
 * lên Firestore vô ích).
 */
export function sangNgay(hn, homNay) {
  if (hn.ngay === homNay) return hn;
  // Học xong từ một ngày TRƯỚC hôm nay → giao bài tiếp theo
  const sau = baiTiepTheo(hn.bai);
  if (hn.xong && hn.xong < homNay && sau) return hocNgayMoi(sau, homNay);
  return { ...hn, ngay: homNay };
}

/* -----------------------------------------------------------------------------
   NỘI DUNG CỦA BÀI HÔM NAY
   ----------------------------------------------------------------------------- */

// Từ chỉ gồm chữ Hán (không có dấu câu, chữ Latin): chỉ những từ này mới hỏi "chọn pinyin"
const TOAN_HAN = /^[一-鿿㐀-䶿]+$/;

/** Pinyin của cả từ thành một chuỗi: ["gōng","jiāo","chē"] → "gōng jiāo chē". */
export function docPinyin(py) {
  return (py ?? []).filter(Boolean).join(" ");
}

/**
 * Chữ Hán của bài: các chữ trong bài.chuHan, lấy chi tiết (pinyin, Hán Việt, nghĩa, ví dụ) từ
 * danh sách chữ của cấp (chu-han-hsk{N}.json). Giữ thứ tự của bài. Chữ không có trong
 * danh sách thì bỏ (không đoán).
 */
export function chuCuaBai(bai, danhSachChu) {
  const theoChu = new Map(danhSachChu.map((k) => [k.chu, k]));
  return (bai.chuHan ?? []).map((c) => theoChu.get(c)).filter(Boolean);
}

/** Các phần Học có nội dung (bài không có ngữ pháp thì bỏ phần Ngữ pháp, như bài không có kanji ở Nihongo). */
export function phanHocCo(noiDung) {
  return PHAN_HOC.filter((p) => (p === "np" ? noiDung.coNguPhap : p === "kj" ? noiDung.chu.length > 0 : true));
}

/** % phần Học: số phần đã trả lời đúng / số phần có nội dung. */
export function phanTramHoc(hn, noiDung) {
  const co = phanHocCo(noiDung);
  if (!hn || co.length === 0) return 0;
  return Math.round((co.filter((p) => hn.hoc.includes(p)).length / co.length) * 100);
}

/* -----------------------------------------------------------------------------
   TẠO CÂU HỎI TRẮC NGHIỆM
   Xáo trộn CỐ ĐỊNH theo một "hạt giống" (chuỗi), để mở lại vẫn ra cùng câu,
   cùng thứ tự đáp án; muốn đổi câu thì đổi hạt giống.
   ----------------------------------------------------------------------------- */

function soTuChuoi(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Bộ sinh số ngẫu nhiên có hạt giống (mulberry32). */
export function ngauNhien(hat) {
  let a = soTuChuoi(String(hat));
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function xao(mang, hat) {
  const r = ngauNhien(hat);
  const ra = [...mang];
  for (let i = ra.length - 1; i > 0; i -= 1) {
    const j = Math.floor(r() * (i + 1));
    [ra[i], ra[j]] = [ra[j], ra[i]];
  }
  return ra;
}

/**
 * Nghĩa tiếng Việt dùng trong câu trắc nghiệm: bỏ phần ngoặc có chữ Hán, vì ví dụ trong
 * ngoặc thường chứa chính chữ / từ đang hỏi và lộ đáp án. Màn học vẫn hiện đủ nghĩa.
 */
const NGOAC_CO_CHU_HAN = /\s*[（(][^()（）]*[一-鿿㐀-䶿][^()（）]*[)）]/g;
export function nghiaTracNghiem(s) {
  return String(s ?? "").replace(NGOAC_CO_CHU_HAN, "").trim();
}

/**
 * Một câu 4 lựa chọn: đáp án đúng + 3 lựa chọn sai (khác nhau, khác đáp án).
 * Lựa chọn sai lấy từ `cacBac` (các bậc ưu tiên, mỗi bậc xáo riêng; bậc đầu thiếu
 * thì bù bằng bậc sau), hoặc từ `nguonSai` nếu chỉ có một bậc. Không đủ thì null.
 * `pyTheo` = bảng chữ Trung → mảng pinyin (từng chữ), để các lựa chọn là chữ Trung có pinyin.
 * `them` = các trường thêm của câu (dePinyin, tuGiai...).
 */
function taoCau({ id, de, kieuDe, dung, kieuChon, nguonSai = [], cacBac = [nguonSai], pyTheo = null, hat, giaiThich, them = {} }) {
  const sai = [
    ...new Set(cacBac.flatMap((ds, i) => xao(ds, `${hat}-sai${i ? i : ""}`)).filter((x) => x && x !== dung)),
  ].slice(0, 3);
  if (sai.length < 3) return null;
  const chon = xao([dung, ...sai], `${hat}-chon`);
  const cau = { id, de, kieuDe, chon, kieuChon, dung: chon.indexOf(dung), giaiThich, ...them };
  if (pyTheo) cau.chonPinyin = chon.map((c) => pyTheo.get(c) ?? null);
  return cau;
}

/** Bảng "chữ Trung → pinyin từng chữ" của một danh sách từ. */
const bangPinyin = (ds) => new Map(ds.filter((x) => x.trung && x.pinyin).map((x) => [x.trung, x.pinyin]));

/** Hai từ có chung ít nhất một chữ Hán không. */
function chungChu(a, b) {
  return (a.trung.match(/[一-鿿㐀-䶿]/g) ?? []).some((c) => b.trung.includes(c));
}

/**
 * Thông tin của từ hiện ở khung nhận xét SAU khi trả lời (có pinyin, quyết định 18.95):
 * chữ + pinyin, loại từ, nghĩa, câu ví dụ có pinyin. Chỉ dùng dữ liệu có sẵn của từ.
 */
export function tuGiaiCuaTu(t) {
  return {
    trung: t.trung,
    pinyin: t.pinyin,
    loai: t.loai ?? "",
    viet: t.viet,
    viDu: t.viDu?.trung
      ? { trung: t.viDu.trung, pinyin: t.viDu.pinyin, viet: t.viDu.viet, ghiChuBienDieu: t.viDu.ghiChuBienDieu }
      : null,
  };
}

// kieuDe / kieuChon:
//   "trung"     chữ Trung ngắn, có pinyin (ChuTrung)
//   "trung-dai" câu / đoạn Trung dài, cỡ chữ nhỏ hơn
//   "viet"      tiếng Việt, có thể xen chữ Trung
//   "chu-han"   một chữ Hán đứng riêng, vẽ thật to
//   "pinyin"    pinyin (chữ Latin có dấu thanh)
//   "am-tiet"   (chỉ kieuDe) nghe một âm tiết pinyin, bấm loa để nghe (khoá Pinyin)

/**
 * Từ vựng: nhìn từ tiếng Trung, chọn nghĩa. `nguon` = mọi từ để lấy lựa chọn sai.
 * Lựa chọn sai ưu tiên nghĩa của từ CÙNG LOẠI (động từ với động từ...), để không
 * loại được nhờ kiểu nghĩa khác hẳn (quyết định 7.76).
 */
export function cauTuVung(t, nguon, hat) {
  const nghia = (ds) => ds.map((x) => nghiaTracNghiem(x.viet));
  return taoCau({
    id: `${t.id}-nghia`,
    de: t.trung,
    kieuDe: "trung",
    dung: nghiaTracNghiem(t.viet),
    kieuChon: "viet",
    cacBac: [nghia(nguon.filter((x) => t.loai && x.loai === t.loai)), nghia(nguon)],
    hat,
    giaiThich: null,
    them: { dePinyin: t.pinyin, tuGiai: tuGiaiCuaTu(t) },
  });
}

/**
 * Từ vựng: nhìn nghĩa tiếng Việt, chọn từ tiếng Trung (quyết định 7.59). Lựa chọn sai
 * ưu tiên (7.76): cùng loại từ và có chung chữ Hán (mặt chữ dễ nhầm) → cùng loại, dài gần
 * bằng → cùng loại → bất kỳ.
 */
export function cauTuNguoc(t, nguon, hat) {
  // Bỏ từ trùng nghĩa hoặc trùng mặt chữ, để chỉ có một đáp án đúng
  const khac = nguon.filter((x) => x.viet !== t.viet && x.trung !== t.trung);
  const cungLoai = khac.filter((x) => t.loai && x.loai === t.loai);
  const dai = [...t.trung].length;
  return taoCau({
    id: `${t.id}-nguoc`,
    de: nghiaTracNghiem(t.viet),
    kieuDe: "viet",
    dung: t.trung,
    kieuChon: "trung",
    cacBac: [
      cungLoai.filter((x) => chungChu(t, x)),
      cungLoai.filter((x) => Math.abs([...x.trung].length - dai) <= 1),
      cungLoai,
      khac,
    ].map((ds) => ds.map((x) => x.trung)),
    pyTheo: bangPinyin([t, ...nguon]),
    hat,
    giaiThich: null,
    them: { tuGiai: tuGiaiCuaTu(t) },
  });
}

/**
 * Câu "nhìn chữ, chọn pinyin". `muc` = { id, trung, pinyin[], loai?, viet }. Lựa chọn sai theo
 * kiểu đề thi (quyết định 18.96, mục 2): pinyin GẦN GIỐNG đáp án, chỉ khác thanh điệu hoặc
 * âm dễ nhầm zh/z, ch/c, sh/s, an/ang, en/eng, in/ing, ü/u, n/l (pinyinGanGiong.js), bố trí
 * 2×2 như Nihongo. Từ quá ngắn không đủ 3 cách gần giống thì bù bằng pinyin của từ khác CÙNG
 * SỐ ÂM TIẾT.
 */
export function cauChonPinyin(muc, nguon, hat) {
  const dung = docPinyin(muc.pinyin);
  if (!dung) return null;
  const soAm = muc.pinyin.filter(Boolean).length;
  const khac = nguon.filter((x) => x.pinyin?.length && docPinyin(x.pinyin) !== dung);
  const cungSoAm = khac.filter((x) => x.pinyin.filter(Boolean).length === soAm);
  const cungLoai = cungSoAm.filter((x) => muc.loai && x.loai === muc.loai);
  const c = taoCau({
    id: muc.id,
    de: muc.trung,
    kieuDe: "trung",
    dung,
    kieuChon: "pinyin",
    cacBac: [pinyinGanGiong(muc.pinyin, hat), cungLoai.map((x) => docPinyin(x.pinyin)), cungSoAm.map((x) => docPinyin(x.pinyin)), khac.map((x) => docPinyin(x.pinyin))],
    hat,
    giaiThich: null,
    // dePinyin KHÔNG có: đề chỉ hiện chữ, vì đáp án chính là pinyin
    them: { tuGiai: tuGiaiCuaTu(muc) },
  });
  return c;
}

/** Từ vựng: nhìn từ (không pinyin), chọn pinyin (quyết định 7.59). */
export function cauCachDoc(t, nguon, hat) {
  return cauChonPinyin({ ...t, id: `${t.id}-doc` }, nguon, hat);
}

/** `n` phần tử của `ds` bắt đầu từ vị trí `tu`, hết thì quay lại đầu (không lặp trong một lượt). */
function layVong(ds, tu, n) {
  return Array.from({ length: Math.min(n, ds.length) }, (_, i) => ds[(tu + i) % ds.length]);
}

/**
 * Phần Từ vựng của Luyện tập (quyết định 7.61): 30 câu, mỗi dạng 10 câu:
 *   10 câu nhìn từ chọn nghĩa, 10 câu nhìn nghĩa chọn từ, 10 câu chọn pinyin.
 * Mỗi dạng dùng các từ khác nhau; bài ít từ thì dạng sau dùng lại từ của dạng
 * trước. Câu chọn pinyin chỉ dùng từ toàn chữ Hán, ưu tiên từ có đủ 3 pinyin gần giống.
 * Trả về cả danh sách từ đã dùng cho câu chọn pinyin, để phần Chữ Hán tránh hỏi lại.
 */
export const SO_CAU_MOI_DANG_TU = 10;
function cauTuVungLuyen(bai, nguon, hat) {
  const n = SO_CAU_MOI_DANG_TU;
  const tu = xao(bai.tuVung, `${hat}-tu`);
  const coHan = tu.filter((t) => TOAN_HAN.test(t.trung) && t.pinyin?.filter(Boolean).length);
  const duGanGiong = (t) => pinyinGanGiong(t.pinyin, `${hat}-doc-${t.id}`).length >= 3;
  const choDoc = [...coHan.filter(duGanGiong), ...coHan.filter((t) => !duGanGiong(t))].slice(0, n);
  const con = [...tu.filter((t) => !choDoc.includes(t)), ...choDoc];
  const cau = [
    ...layVong(con, 0, n).map((t) => cauTuVung(t, nguon, `${hat}-${t.id}`)),
    ...layVong(con, n, n).map((t) => cauTuNguoc(t, nguon, `${hat}-nguoc-${t.id}`)),
    ...choDoc.map((t) => cauCachDoc(t, nguon, `${hat}-doc-${t.id}`)),
  ].filter(Boolean);
  return { cau, daHoiDoc: new Set(choDoc.map((t) => t.trung)) };
}

/**
 * Số bài toàn lộ trình của một từ theo mã ("hsk3-05-07" → bài 5 của HSK 3 → 35).
 * Mã từ chỉ ghi số bài TRONG CẤP nên phải cộng bài đầu của cấp.
 */
function baiCuaTu(t) {
  const m = String(t.id).match(/^hsk(\d)-(\d+)-/);
  if (!m) return 0;
  return BAI_CUA_CAP[`HSK${m[1]}`][0] + Number(m[2]) - 1;
}

/**
 * Phần Chữ Hán của Luyện tập (quyết định 7.61), tối đa 20 câu:
 *   - Chọn chữ gần giống nhau: đề tiếng Việt (nghĩa + âm Hán Việt + pinyin), chọn 1
 *     trong 4 chữ trông gần giống (bảng chu-gan-giong.json). Mỗi chữ của bài một câu, tối đa 10.
 *   - Chọn pinyin: đề là một từ có chứa chữ của bài (không pinyin). Số câu = 20 trừ số câu
 *     chọn chữ (bài ít chữ thì phần này nhiều hơn 10). Từ lấy lần lượt theo từng chữ, ưu tiên:
 *     từ của bài → từ ví dụ của chữ → từ các bài trước cùng cấp → từ các bài sau cùng cấp.
 *     Bỏ mọi từ đã hỏi pinyin ở phần Từ vựng.
 */
export const SO_CAU_CHU_HAN = 20;
const SO_CAU_CHU_GIONG = 10;
function cauChuHanLuyen(bai, chuBai, tuCapDo, chuCapDo, chuGanGiong, daHoiDoc, hat) {
  const chu = xao(chuBai, `${hat}-chu`);

  const giong = chu
    .slice(0, SO_CAU_CHU_GIONG)
    .map((k) => cauChuGanGiong(k, chuGanGiong?.[k.chu] ?? [], chuCapDo, `${hat}-giong-${k.chu}`))
    .filter(Boolean);

  const tuBai = bai.tuVung;
  const tuTruoc = tuCapDo.filter((t) => baiCuaTu(t) < bai.so);
  const tuSau = tuCapDo.filter((t) => baiCuaTu(t) > bai.so);
  const hopLeHoi = (t) => TOAN_HAN.test(t.trung) && t.pinyin?.filter(Boolean).length;
  const ungVien = new Map(
    chu.map((k) => {
      const co = (t) => t.trung.includes(k.chu);
      const viDu = (k.viDu ?? [])
        .map((v, i) => ({ id: `chv-${k.chu}-${i}`, trung: v.trung, pinyin: v.pinyin, viet: v.viet }))
        .filter(hopLeHoi);
      return [
        k.chu,
        [
          ...tuBai.filter(co),
          ...viDu,
          ...xao(tuTruoc.filter(co), `${hat}-truoc-${k.chu}`),
          ...xao(tuSau.filter(co), `${hat}-sau-${k.chu}`),
        ].filter((t) => hopLeHoi(t) && !daHoiDoc.has(t.trung)),
      ];
    }),
  );
  // Lấy lần lượt: mỗi vòng mỗi chữ một từ, bỏ từ đã lấy (trùng mặt chữ)
  const canDoc = SO_CAU_CHU_HAN - giong.length;
  const daLay = new Set();
  const chon = [];
  while (chon.length < canDoc) {
    let them = false;
    for (const k of chu) {
      if (chon.length >= canDoc) break;
      const t = (ungVien.get(k.chu) ?? []).find((x) => !daLay.has(x.trung));
      if (!t) continue;
      daLay.add(t.trung);
      // chuOn: làm sai câu này thì chữ đó vào lịch ôn (quyết định 7.90)
      chon.push({ ...t, chuOn: k.chu });
      them = true;
    }
    if (!them) break;
  }
  const nguonDoc = [...tuBai, ...tuCapDo];
  const doc = chon
    .map((t) => {
      const c = cauChonPinyin({ ...t, id: `kjd-${t.trung}` }, nguonDoc, `${hat}-kjd-${t.id}`);
      return c && { ...c, chuOn: t.chuOn };
    })
    .filter(Boolean);
  return [...doc, ...giong];
}

/**
 * Câu chọn chữ gần giống nhau. Lựa chọn sai lấy 3 chữ giống nhất trong bảng
 * (chu-gan-giong.json); thiếu thì lấy chữ cùng cấp có số nét gần bằng.
 */
function cauChuGanGiong(k, giong, chuCapDo, hat) {
  const du = giong.length >= 3 ? [] : chuCapDo.filter((x) => x.chu !== k.chu && Math.abs(x.soNet - k.soNet) <= 1);
  const sai = [...giong, ...xao(du, `${hat}-du`).map((x) => x.chu)].filter((c) => c !== k.chu).slice(0, 3);
  if (sai.length < 3) return null;
  const chon = xao([k.chu, ...sai], `${hat}-chon`);
  const hv = k.hanViet?.length ? ` · Hán Việt: ${k.hanViet[0]}` : "";
  const py = k.pinyin?.length ? ` · pinyin: ${k.pinyin.join(", ")}` : "";
  return {
    id: `kjg-${k.chu}`,
    de: `${nghiaTracNghiem(k.nghiaViet)}${hv}${py}`,
    kieuDe: "viet",
    chon,
    kieuChon: "chu-han",
    dung: chon.indexOf(k.chu),
    giaiThich: `Pinyin: ${k.pinyin?.join(", ") || "—"}. Hán Việt: ${k.hanViet?.join(", ") || "—"}. ${k.soNet} nét.`,
  };
}

/**
 * Luyện nghe (quyết định 7.76): bài nghe của sách, nghe file âm thanh rồi chọn đáp án; chỉ cấp
 * có file nghe (HSK 1, 2, 4; HSK 3 không có phần này, quyết định 18.96). Giữ thứ tự sách (các
 * câu của một đoạn nói liền nhau). Trả lời xong hiện lời trong băng (`loiNghe`) và giải thích.
 * `amThanh` giữ nguyên đường dẫn trong dữ liệu; màn hình tự ghép tiền tố của app.
 */
export function cauNgheHieu(ds) {
  return ds.map((c) => ({
    id: c.id,
    de: c.de,
    dePinyin: c.dePinyin,
    kieuDe: "trung-dai",
    chon: c.chon,
    chonPinyin: c.chonPinyin,
    kieuChon: "trung",
    dung: c.dung,
    giaiThich: c.giaiThich,
    nhan: `Luyện nghe · ${c.phan}`,
    amThanh: c.amThanh,
    nghe: { nhom: c.nhom, huongDan: c.huongDan, huongDanViet: c.huongDanViet },
    loiNghe: { script: c.script, kichBan: c.kichBan ?? null },
  }));
}

/** Chữ Hán: nhìn chữ, chọn nghĩa. */
export function cauChuHan(k, nguon, hat) {
  const hv = k.hanViet?.length ? ` Hán Việt: ${k.hanViet.join(", ")}.` : "";
  return taoCau({
    id: `kj-${k.chu}`,
    de: k.chu,
    kieuDe: "chu-han",
    dung: nghiaTracNghiem(k.nghiaViet),
    kieuChon: "viet",
    nguonSai: nguon.map((x) => nghiaTracNghiem(x.nghiaViet)),
    hat,
    giaiThich: `Pinyin: ${k.pinyin?.join(", ") || "—"}.${hv} ${k.soNet} nét.`,
  });
}

/** Mức ưu tiên khi chọn câu ngữ pháp: câu của chính bài trước, câu `luyen-tu-sinh` sau, câu ôn lại cuối. */
function hangUuTien(c) {
  return c.nhan ? 2 : c.nguon === "luyen-tu-sinh" ? 1 : 0;
}

/**
 * Xáo cố định nhưng GIỮ ưu tiên: câu khác "luyen-tu-sinh" đứng trước, rồi tới câu
 * "luyen-tu-sinh" (quyết định giao việc bước 2), câu ôn lại bài trước đứng cuối.
 */
export function xaoUuTien(ds, hat) {
  return [0, 1, 2].flatMap((h) =>
    xao(
      ds.filter((c) => hangUuTien(c) === h),
      `${hat}-uu${h}`,
    ),
  );
}

/**
 * Ngữ pháp: dùng nguyên câu bài tập có sẵn của bài (đã có đáp án, giải thích). Trường `nguon`
 * ("sach-bai-tap", "luyen-them", "luyen-tu-sinh", "mo-rong") giữ lại để chọn câu theo ưu tiên.
 */
export function cauNguPhap(b) {
  return {
    id: b.id,
    de: b.de,
    dePinyin: b.dePinyin,
    kieuDe: "trung-dai",
    chon: b.chon,
    chonPinyin: b.chonPinyin,
    kieuChon: "trung",
    dung: b.dung,
    giaiThich: b.giaiThich,
    ghiChuBienDieu: b.ghiChuBienDieu,
    nguon: b.nguon,
    cauTruc: null,
  };
}

/**
 * Phần Ngữ pháp của Luyện tập (quyết định 7.62): mọi bài tập của bài hôm nay, câu khác
 * "luyen-tu-sinh" đứng trước; thiếu 15 câu thì lấy thêm bài tập của các bài TRƯỚC cùng cấp để ôn
 * lại (câu ôn có nhãn "Ôn lại bài N"). Bài đầu của cấp không có bài trước thì lấy từ những bài
 * cuối của cấp dưới liền kề; vẫn thiếu (HSK 1 bài 1-2 không có ngữ pháp) thì chịu ít câu.
 */
export const SO_CAU_NGU_PHAP = 15;
const SO_BAI_CUOI_CAP_TRUOC = 5;
function cauNguPhapLuyen(bai, cacBaiCap, hat, cacBaiCapTruoc = []) {
  if (!bai.nguPhap?.length) return [];
  const homNay = xaoUuTien(bai.baiTap.map((b) => cauNguPhap(b)), `${hat}-np`);
  const thieu = SO_CAU_NGU_PHAP - homNay.length;
  if (thieu <= 0) return homNay;
  const lamCauOn = (b) => b.baiTap.map((bt) => ({ ...cauNguPhap(bt), nhan: `Ôn lại bài ${soBaiHien(b.so)}` }));
  const on = xao(cacBaiCap.filter((b) => b.so < bai.so).flatMap(lamCauOn), `${hat}-on-np`).slice(0, thieu);
  // Vẫn thiếu (bài đầu cấp) thì lấy thêm từ những bài CUỐI của cấp trước
  const conThieu = thieu - on.length;
  if (conThieu <= 0 || !cacBaiCapTruoc.length) return [...homNay, ...on];
  const cuoi = [...cacBaiCapTruoc].sort((a, b) => a.so - b.so).slice(-SO_BAI_CUOI_CAP_TRUOC).flatMap(lamCauOn);
  return [...homNay, ...on, ...xao(cuoi, `${hat}-on-np-truoc`).slice(0, conThieu)];
}

/** Luyện đọc: đọc một câu của bài khoá, chọn nghĩa tiếng Việt. */
export function cauDoc(c, i, bai, cacCau, hat) {
  return taoCau({
    id: `${bai.id ?? `bai-${bai.so}`}-doc-${i}`,
    de: c.trung,
    kieuDe: "trung",
    dung: c.viet,
    kieuChon: "viet",
    nguonSai: cacCau.map((x) => x.viet),
    hat,
    // Giải thích: câu có pinyin (người nói nếu có) và nghĩa tiếng Việt
    giaiThich: null,
    them: { dePinyin: c.pinyin, cauGiai: { nguoi: c.nguoi ?? "", trung: c.trung, pinyin: c.pinyin, viet: c.viet, ghiChuBienDieu: c.ghiChuBienDieu } },
  });
}

/**
 * Câu hỏi của các bài đọc hiểu (doc-hsk{N}.json): mỗi câu mang theo đoạn văn (`doanVan`, có thể
 * rỗng) để hiện phía trên đề, và `chiTiet` để hiện tóm tắt / lời dịch sau khi trả lời.
 * Giữ nguyên thứ tự (các câu của cùng một đoạn văn đứng liền nhau).
 */
export function cauDocHieu(cacMondai) {
  return cacMondai.flatMap((m) =>
    m.cauHoi.map((c) => ({
      id: c.id,
      de: c.de,
      dePinyin: c.dePinyin,
      kieuDe: "trung-dai",
      chon: c.chon,
      chonPinyin: c.chonPinyin,
      kieuChon: "trung",
      dung: c.dung,
      giaiThich: c.giaiThich,
      ghiChuBienDieu: c.ghiChuBienDieu,
      doanVan: m.doanVan ?? [],
      huongDan: m.huongDan,
      nhan: `Đọc hiểu · ${m.nhanSach ?? "Bài đọc"}`,
      chiTiet: m.dichViet || m.tomTat ? { tomTat: m.tomTat, dichViet: m.dichViet } : null,
    })),
  );
}

/**
 * Toàn bộ câu Luyện tập của bài, theo từng phần.
 * `tuCapDo` = mọi từ của cả cấp, dùng thêm lựa chọn sai khi bài có ít từ.
 * `chuGanGiong` = bảng chữ gần giống nhau (chu-gan-giong.json).
 * `cacBaiCap` = mọi bài của cấp, để lấy bài tập ngữ pháp ôn lại.
 * `ngheBai` = câu luyện nghe của bài (chỉ cấp có file bài nghe; cấp không có thì rỗng).
 */
export function cauLuyenTap(
  bai,
  noiDung,
  tuCapDo,
  chuCapDo,
  cauHoiThoaiCapDo,
  chuGanGiong,
  cacBaiCap = [],
  docHieuBai = [],
  ngheBai = [],
  cacBaiCapTruoc = [],
) {
  const hat = `luyen-${bai.so}`;
  const nguonTu = [...bai.tuVung, ...tuCapDo];
  let cauKhoa = (bai.hoiThoai ?? []).flatMap((h) => h.cau);
  // Bài chưa có bài khoá (HSK 5, 6, quyết định 18.99): đọc câu ví dụ của các từ trong bài,
  // bỏ câu quá ngắn (cảm thán một hai chữ) vì không có gì để đọc hiểu
  if (!cauKhoa.length) {
    cauKhoa = bai.tuVung
      .map((t) => t.viDu)
      .filter((v) => (v?.trung?.match(/[一-鿿㐀-䶿]/g)?.length ?? 0) >= 5);
  }
  // Bỏ các câu trùng mặt chữ (hai người cùng nói "你好！") để không hỏi hai lần cùng một câu
  const cauDocDuoc = cauKhoa.filter((c, i) => cauKhoa.findIndex((x) => x.trung === c.trung) === i);
  const tuVung = cauTuVungLuyen(bai, nguonTu, hat);
  return {
    tv: tuVung.cau,
    np: cauNguPhapLuyen(bai, cacBaiCap, hat, cacBaiCapTruoc),
    kj: cauChuHanLuyen(bai, noiDung.chu, tuCapDo, chuCapDo, chuGanGiong, tuVung.daHoiDoc, hat),
    nghe: cauNgheHieu(ngheBai),
    // Có bài đọc hiểu thì dùng nó thay cho câu bài khoá
    doc: docHieuBai.length
      ? cauDocHieu(docHieuBai)
      : cauDocDuoc
          .map((c, i) => cauDoc(c, i, bai, [...cauKhoa, ...cauHoiThoaiCapDo], `${hat}-doc-${i}`))
          .filter(Boolean),
  };
}

/* -----------------------------------------------------------------------------
   SỐ CÂU LUYỆN TẬP MỖI PHẦN (quyết định 6.4, sửa ở 7.59 và 7.61)
   Mỗi phần lấy đúng số câu theo CHIA_CAU (phần nào ít câu hơn thì lấy hết,
   KHÔNG dồn số dư sang phần khác). Câu được chọn CỐ ĐỊNH theo bài (hạt giống),
   mở lại vẫn là các câu đó nên tiến độ không lệch.
   Phần Từ vựng và Chữ Hán giữ nguyên thứ tự các dạng câu, không xáo.
   ----------------------------------------------------------------------------- */
// Từ vựng, Ngữ pháp, Chữ Hán bớt SO_CAU_CHUYEN câu: số câu này chuyển sang câu
// kiểm tra của phần Học (quyết định 7.87): 30→26, 15→11, 20→16
const CHIA_CAU = {
  tv: 3 * SO_CAU_MOI_DANG_TU - 4,
  np: SO_CAU_NGU_PHAP - 4,
  kj: SO_CAU_CHU_HAN - 4,
  doc: 6,
};
const GIU_THU_TU = ["tv", "kj"];

/* -----------------------------------------------------------------------------
   CÂU KIỂM TRA CỦA PHẦN HỌC (quyết định 7.87)
   Mỗi phần Học có SO_CAU_KIEM_TRA câu, phải làm ĐÚNG hết. 4 câu chuyển từ phần
   tương ứng của Luyện tập (Luyện tập bớt đúng 4 câu đó), các câu còn lại và các câu
   thay cho câu làm sai thì tạo mới bằng cauKiemTra.
   ----------------------------------------------------------------------------- */
// Quyết định 7.106 (mục 6): mỗi phần Học phải đúng 20 câu. Số câu chuyển từ Luyện tập vẫn là 4;
// các câu còn lại tạo mới. Phần ít nội dung không đủ 20 câu khác nhau thì chỉ cần đúng hết số câu có.
export const SO_CAU_KIEM_TRA = 20;
// Bài Pinyin vẫn 5 câu (như bài Bảng chữ cái của Nihongo, mỗi bài chỉ có một buổi ngắn)
export const SO_CAU_KIEM_TRA_PINYIN = 5;
const SO_CAU_CHUYEN = 4;

/** Chọn 4 câu chuyển sang phần Học: rải đều qua các dạng câu (ngữ pháp: ưu tiên câu của chính bài, câu khác luyen-tu-sinh trước). */
function chonCauChuyen(p, ds) {
  if (p === "np") {
    const cuaBai = ds.filter((c) => !c.nhan);
    return [...cuaBai, ...ds.filter((c) => c.nhan)].slice(0, SO_CAU_CHUYEN);
  }
  if (ds.length <= SO_CAU_CHUYEN) return ds;
  const buoc = ds.length / SO_CAU_CHUYEN;
  return Array.from({ length: SO_CAU_CHUYEN }, (_, i) => ds[Math.floor(i * buoc)]);
}

/** Tách toàn bộ câu Luyện tập thành { hoc: câu chuyển sang phần Học, luyen: phần còn lại }. */
export function tachCauHoc(tatCa) {
  const hoc = {};
  const luyen = { ...tatCa };
  for (const p of PHAN_HOC) {
    const ds = tatCa[p] ?? [];
    const chon = chonCauChuyen(p, ds);
    const bo = new Set(chon);
    hoc[p] = chon;
    luyen[p] = ds.filter((c) => !bo.has(c));
  }
  return { hoc, luyen };
}

export function gioiHanCau(cau, cacPhan, hat) {
  return Object.fromEntries(
    cacPhan.map((p) => {
      // Bài đọc hiểu, bài nghe: lấy HẾT, giữ thứ tự (các câu của một đoạn văn /
      // đoạn nói đứng liền nhau)
      const layHet = p === "nghe" || (p === "doc" && cau.doc[0]?.doanVan);
      if (layHet) return [p, cau[p]];
      // Ngữ pháp: giữ ưu tiên câu khác luyen-tu-sinh; Từ vựng, Chữ Hán: giữ thứ tự dạng câu
      const ds = GIU_THU_TU.includes(p) ? cau[p] : p === "np" ? xaoUuTien(cau[p], `${hat}-${p}`) : xao(cau[p], `${hat}-${p}`);
      return [p, ds.slice(0, CHIA_CAU[p])];
    }),
  );
}

/** Một câu kiểm tra cho phần Học. `lan` tăng mỗi lần làm sai / cần câu mới, để ra câu khác. */
export function cauKiemTra(phan, bai, noiDung, tuCapDo, chuCapDo, lan) {
  const hat = `hoc-${bai.so}-${phan}-${lan}`;
  if (phan === "tv") {
    const t = xao(bai.tuVung, hat)[0];
    return t && cauTuVung(t, [...bai.tuVung, ...tuCapDo], hat);
  }
  if (phan === "np") {
    // Lần lượt theo thứ tự ưu tiên (câu khác luyen-tu-sinh trước), không bốc ngẫu nhiên:
    // bài có hơn 20 câu vẫn đủ 20 câu khác nhau
    const ds = xaoUuTien(bai.baiTap.map((b) => cauNguPhap(b)), `hoc-${bai.so}-np`);
    return ds.length ? ds[lan % ds.length] : null;
  }
  const k = xao(noiDung.chu, hat)[0];
  return k && cauChuHan(k, [...noiDung.chu, ...chuCapDo], hat);
}
