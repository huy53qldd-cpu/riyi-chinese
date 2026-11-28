/* =============================================================================
   KHOÁ "TIẾNG TRUNG CƠ BẢN" (PHẦN 2) — DỮ LIỆU VÀ TIẾN ĐỘ (quyết định 18.64–18.70)
   =============================================================================

   Dữ liệu tĩnh do cong-cu/dung-bai-co-ban.py dựng:
     du-lieu/co-ban/hsk1/muc-luc.json     15 bài + Bài 0, chia 3 chặng
     du-lieu/co-ban/hsk1/bai-XX.json      nội dung một bài (6 buổi)
     du-lieu/co-ban/hsk1/am/<mã>.mp3      âm thanh sách (chỉ ở máy chủ dự án, 18.68)
     du-lieu/co-ban/hsk1/hinh/bai-XX/     ảnh minh hoạ
     du-lieu/co-ban/hsk4/...              cùng cấu trúc cho HSK 4: 20 bài, 4 chặng (18.76)
     du-lieu/han-viet.json                âm Hán Việt (CC BY 4.0, 18.66)

   Tiến độ: buổi nào đã xong của bài nào.
     - Đã đăng nhập: Firestore nguoiDung/{uid}.coBan = { "hsk1-01": [1, 2, 3] }
     - Khách: chỉ lưu trên máy này (localStorage), không đồng bộ.
   ============================================================================= */

import { layDichVu } from "../firebase/khoiTao.js";

const GOC_CHUNG = `${import.meta.env.BASE_URL}du-lieu/co-ban/`;
const KHOA_MAY = "riyi-co-ban-tien-do";
const KHOA_CAP = "riyi-co-ban-cap";

/** Thư mục dữ liệu của một cấp: du-lieu/co-ban/hsk1/, hsk4/ (quyết định 18.76). */
const goc = (cap) => `${GOC_CHUNG}hsk${cap}/`;

/** Các cấp hiện trên nút chọn cấp. daCo = đã có dữ liệu; chưa có thì nút mờ, ghi "Sắp có". */
export const CAC_CAP = [
  { cap: 1, daCo: true },
  { cap: 2, daCo: true },
  { cap: 3, daCo: true },
  { cap: 4, daCo: true },
];

/** Cấp đang chọn nhớ trên máy (mặc định HSK 1). Trình duyệt chặn lưu thì vẫn chạy bình thường. */
export function docCapDaChon() {
  try {
    const cap = Number(localStorage.getItem(KHOA_CAP));
    return CAC_CAP.some((c) => c.cap === cap && c.daCo) ? cap : 1;
  } catch {
    return 1;
  }
}

export function ghiCapDaChon(cap) {
  try {
    localStorage.setItem(KHOA_CAP, String(cap));
  } catch {
    /* bỏ qua */
  }
}

/** 6 buổi của mỗi bài HSK 1 (quyết định 18.65). */
export const CAC_BUOI = [
  { so: 1, ten: "Hội thoại", moTa: "Nghe và đọc hội thoại của bài" },
  { so: 2, ten: "Phát âm", moTa: "Pinyin, thanh điệu, đọc theo" },
  { so: 3, ten: "Từ vựng", moTa: "Từ mới và từ bổ sung HSK 2025" },
  { so: 4, ten: "Chữ Hán & ngữ pháp", moTa: "Nét, chữ, tập viết, mẫu câu" },
  { so: 5, ten: "Luyện tập", moTa: "Bài tập nghe, đọc, phát âm" },
  { so: 6, ten: "Ôn tập", moTa: "Kiểm tra nhanh, vận dụng, văn hoá" },
];

/** 6 buổi của bài HSK 4 và HSK 2: học từng phần kiểu Riyi Nihongo (quyết định 18.88; mỗi bài cũng
    ghi lại trong trường "buoi" của file bài, app ưu tiên trường đó). */
export const CAC_BUOI_CAP4 = [
  { so: 1, ten: "Từ vựng", moTa: "Từ mới của bài, nghĩa theo ngữ cảnh, nhãn HSK 2025, câu kiểm tra" },
  { so: 2, ten: "Ngữ pháp", moTa: "Các điểm ngữ pháp, câu tự luyện, so sánh từ gần nghĩa, câu kiểm tra" },
  { so: 3, ten: "Chữ Hán", moTa: "Chữ HSK 4 mới của bài, tập viết, câu kiểm tra" },
  { so: 4, ten: "Bài khoá", moTa: "Khởi động, nghe và đọc năm bài khoá" },
  { so: 5, ten: "Luyện tập", moTa: "Bài tập sách bài tập, chọn từ điền, trả lời, kể lại" },
  { so: 6, ten: "Ôn tập", moTa: "Kiểm tra nhanh nghĩa, mở rộng từ, vận dụng, văn hoá" },
];
/** HSK 3 (khung 新HSK教程3, quyết định 18.89): cùng thứ tự. */
export const CAC_BUOI_CAP3 = [
  { so: 1, ten: "Từ vựng", moTa: "Từ mới của bài, nghĩa theo ngữ cảnh, nhãn HSK 2025, câu kiểm tra" },
  { so: 2, ten: "Ngữ pháp", moTa: "Các điểm ngữ pháp, câu tự luyện, câu kiểm tra" },
  { so: 3, ten: "Chữ Hán", moTa: "Chữ HSK 3 mới của bài, chữ dễ nhầm, chữ đa âm, tập viết, câu kiểm tra" },
  { so: 4, ten: "Bài khoá", moTa: "Đọc bốn bài khoá, câu hỏi đọc hiểu" },
  { so: 5, ten: "Luyện tập", moTa: "Chọn từ điền, nối câu, đọc hiểu, trả lời câu hỏi dạng đề HSK 3" },
  { so: 6, ten: "Ôn tập", moTa: "Kiểm tra nhanh nghĩa, từ hay đi cùng nhau, đóng vai, văn hoá" },
];
export const CAC_BUOI_CAP2 = [
  { so: 1, ten: "Từ vựng", moTa: "Từ mới của bài, nghĩa theo ngữ cảnh, nhãn HSK 2025, câu kiểm tra" },
  { so: 2, ten: "Ngữ pháp", moTa: "Điểm ngữ pháp của bài, ví dụ, hoàn thành hội thoại, câu kiểm tra" },
  { so: 3, ten: "Chữ Hán", moTa: "Chữ HSK 2 mới của bài, tập viết, câu kiểm tra" },
  { so: 4, ten: "Bài khoá", moTa: "Khởi động, nghe và đọc bốn bài khoá, câu hỏi nghe hiểu" },
  { so: 5, ten: "Luyện tập", moTa: "Sách bài tập, chọn từ điền, trả lời câu hỏi, tả tranh" },
  { so: 6, ten: "Ôn tập", moTa: "Kiểm tra nhanh nghĩa, đóng vai, văn hoá" },
];
export const cacBuoiCuaCap = (cap) => (cap === 4 ? CAC_BUOI_CAP4 : cap === 2 ? CAC_BUOI_CAP2 : cap === 3 ? CAC_BUOI_CAP3 : CAC_BUOI);

export const duongDanCoBan = (cap, tep) => `${goc(cap)}${tep}`;
export const duongDanAm = (cap, ma) => `${goc(cap)}am/${ma}.mp3`;
export const duongDanHinh = (cap, bai, ten) => `${goc(cap)}hinh/bai-${String(bai).padStart(2, "0")}/${ten}.webp`;
/** Tiền tố thư mục cho phần hiển thị câu hỏi của Thi thử (xem duLieuThiThu.duongDan). */
export const thuMucBaiTap = (cap) => goc(cap);

const boDem = new Map();
async function taiJson(duong) {
  if (!boDem.has(duong)) {
    boDem.set(
      duong,
      fetch(duong, { cache: "no-cache" }).then((r) => {
        if (!r.ok) throw new Error("khong-tai-duoc");
        return r.json();
      }),
    );
  }
  try {
    return await boDem.get(duong);
  } catch (e) {
    boDem.delete(duong); // lỗi mạng: lần sau tải lại
    throw e;
  }
}

export const taiMucLuc = (cap = 1) => taiJson(duongDanCoBan(cap, "muc-luc.json"));
export const taiBai = (cap, so) => taiJson(duongDanCoBan(cap, `bai-${String(so).padStart(2, "0")}.json`));

/** Âm Hán Việt: { "学": { am: "học", canKiemTra: true, meoNho } }. Lỗi thì trả rỗng. */
export async function taiHanViet() {
  try {
    return (await taiJson(`${import.meta.env.BASE_URL}du-lieu/han-viet.json`)).chu;
  } catch {
    return {};
  }
}

/** Âm Hán Việt của cả từ, ví dụ 学生 → "học sinh". Thiếu chữ nào thì bỏ trống cả từ. */
export function hanVietCuaTu(tu, bang) {
  const am = Array.from(tu).map((c) => bang[c]?.am);
  return am.every(Boolean) ? am.join(" ") : null;
}

/* ---------------------------------------------------------------------------
   TIẾN ĐỘ
   --------------------------------------------------------------------------- */
/** Mã tiến độ: hsk1-01 (giữ nguyên mã cũ), hsk4-01. */
export const maBai = (so, cap = 1) => `hsk${cap}-${String(so).padStart(2, "0")}`;

function docMay() {
  try {
    return JSON.parse(localStorage.getItem(KHOA_MAY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

export async function docTienDo(uid) {
  if (!uid) return docMay();
  try {
    const [{ db }, { doc, getDoc }] = await Promise.all([layDichVu(), import("firebase/firestore")]);
    const anh = await getDoc(doc(db, "nguoiDung", uid));
    return anh.exists() ? (anh.data().coBan ?? {}) : {};
  } catch {
    return {};
  }
}

/**
 * Đánh dấu một buổi đã xong. Trả về tiến độ mới (luôn cập nhật được trên màn
 * hình; lưu lên tài khoản lỗi thì thôi, lần sau làm lại buổi đó sẽ lưu tiếp).
 */
export async function ghiXongBuoi(uid, tienDo, soBai, soBuoi, cap = 1) {
  const ma = maBai(soBai, cap);
  const cu = tienDo[ma] ?? [];
  if (cu.includes(soBuoi)) return tienDo;
  const moi = { ...tienDo, [ma]: [...cu, soBuoi].sort((a, b) => a - b) };
  if (!uid) {
    try {
      localStorage.setItem(KHOA_MAY, JSON.stringify(moi));
    } catch {
      /* trình duyệt chặn lưu: vẫn hiện trên màn hình */
    }
    return moi;
  }
  try {
    const [{ db }, { doc, setDoc }] = await Promise.all([layDichVu(), import("firebase/firestore")]);
    await setDoc(doc(db, "nguoiDung", uid), { coBan: { [ma]: moi[ma] } }, { merge: true });
  } catch {
    /* mất mạng: bỏ qua */
  }
  return moi;
}
