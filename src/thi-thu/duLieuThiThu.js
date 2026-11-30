/* =============================================================================
   THI THỬ HSK — DỮ LIỆU VÀ CHẤM ĐIỂM (quyết định 18.59, 18.95, 18.96)
   =============================================================================

   Đề nằm ở public/du-lieu/thi-thu/<MÃ>/ (de.json, hinh/, nghe.mp3), do công cụ
   cong-cu/dung-de-thi.py dựng từ PDF + MP3 gốc. Danh sách đề ở
   public/du-lieu/thi-thu/danh-sach.json.

   Thi thử chạy theo luồng của Riyi Nihongo: bài làm chỉ nằm trong bộ nhớ khi
   đang thi, thoát ra giữa chừng thì làm lại từ đầu (app hỏi lại trước khi thoát,
   xem hoc-ngay/chanThoat.jsx). Nộp xong cả đề mới lưu điểm (ketQuaThiThu.js).
   ============================================================================= */

const GOC = `${import.meta.env.BASE_URL}du-lieu/thi-thu/`;

/** Đường dẫn một file của đề (ảnh, file nghe). */
export function duongDan(ma, tep) {
  // Khoá Tiếng Trung cơ bản dùng lại phần hiển thị câu hỏi, truyền cả thư mục (có "/" cuối)
  if (ma.endsWith("/")) return `${ma}${tep}`;
  return `${GOC}${ma}/${tep}`;
}

export async function taiDanhSachDe() {
  const r = await fetch(`${GOC}danh-sach.json`, { cache: "no-cache" });
  if (!r.ok) throw new Error("khong-tai-duoc");
  return (await r.json()).de;
}

export async function taiDe(ma, version) {
  const r = await fetch(`${GOC}${ma}/de.json?v=${version}`);
  if (!r.ok) throw new Error("khong-tai-duoc");
  return r.json();
}

/**
 * Bản cũ từng lưu bài làm dở vào localStorage (khoá "riyi-thi-thu-<MÃ>").
 * Luồng mới không còn dùng, nên dọn các khoá đó cho máy người dùng nhẹ.
 */
export function donBaiLamDoCu() {
  try {
    for (const k of Object.keys(localStorage)) {
      if (/^riyi-thi-thu-H\d+$/.test(k)) localStorage.removeItem(k);
    }
  } catch {
    // bộ nhớ bị chặn: bỏ qua
  }
}

/** "Đề số N": số thứ tự của đề trong cấp (theo thứ tự trong danh-sach.json). */
export function soDeTrongCap(ds, de) {
  return ds.filter((d) => d.cap === de.cap).findIndex((d) => d.ma === de.ma) + 1;
}

/* -----------------------------------------------------------------------------
   Giải thích từng câu (file riêng của mỗi đề, chưa có thì trả về null, không báo lỗi)
     public/du-lieu/thi-thu/<MÃ>/giai-thich.json
   Mỗi câu: { cachLam, chon: [lý do từng lựa chọn theo thứ tự A, B, C... hoặc
   ✓, ✗], dich, ghiNho, tomTat? }. Chấp nhận hai cách xếp (giống Nihongo):
     { "cau": { "<mã phần>": { "<số câu>": {...} } } }   hoặc
     { "<mã phần>": { "<số câu>": {...} } }
   ----------------------------------------------------------------------------- */
const boNhoGiaiThich = new Map();

export function taiGiaiThich(ma) {
  if (!boNhoGiaiThich.has(ma)) {
    boNhoGiaiThich.set(
      ma,
      fetch(`${GOC}${ma}/giai-thich.json`)
        .then((r) =>
          r.ok && (r.headers.get("content-type") ?? "").includes("json") ? r.json() : null,
        )
        .catch(() => {
          boNhoGiaiThich.delete(ma); // lỗi mạng: lần sau thử lại
          return null;
        }),
    );
  }
  return boNhoGiaiThich.get(ma);
}

/** Giải thích một câu: object hoặc null. */
export function giaiThichCau(gt, phanMa, so) {
  const cau = gt?.cau?.[phanMa]?.[so] ?? gt?.[phanMa]?.[so] ?? null;
  return cau && typeof cau === "object" ? cau : null;
}

/** Các lựa chọn của một câu theo thứ tự: [[mã, nhãn hiện]], để ghép với `chon[]` của giải thích. */
export function cacLuaChonCau(nhom, cau) {
  if (["dung-sai-hinh", "dung-sai-hinh-chu", "dung-sai-cau"].includes(nhom.kieu)) {
    return [
      ["dung", "✓"],
      ["sai", "✗"],
    ];
  }
  if (nhom.kieu === "chon-hinh") return ["A", "B", "C"].map((m) => [m, m]);
  const ds =
    cau.luaChon ??
    nhom.luaChon ??
    (nhom.doanVan ?? []).find((d) => d.tu <= cau.so && cau.so <= d.den)?.luaChon ??
    [];
  return ds.map((l) => [l.ma, l.ma]);
}

/* -----------------------------------------------------------------------------
   CHẤM ĐIỂM (quyết định 18.59, 18.61)
   - Mỗi phần Nghe / Đọc quy về thang `diemMoiPhan` của đề (100) theo tỉ lệ câu
     đúng (HSK 1: 20 câu → mỗi câu 5 điểm, y như trước).
   - TỔNG ĐIỂM CHỈ TÍNH NGHE + ĐỌC (thang 200), đạt khi ≥ 120 (60%). Phần Viết
     (HSK 3–6) chấm riêng những câu chấm được (sắp xếp câu, điền chữ), KHÔNG
     cộng vào tổng; câu viết tự do không chấm.
   ----------------------------------------------------------------------------- */
const BO_DAU = /[\s，。？！、；：,.?!;:“”"'‘’…—《》（）()]/g;

/** Câu này có chấm tự động được không (viết tự do thì không). */
export function coCham(nhom, cau) {
  return cau.dapAn != null && !["viet-hinh", "viet-van", "viet-tom-tat"].includes(nhom.kieu);
}

/** Câu sắp xếp từ: các mảnh đã bấm ghép thành câu. */
export function cauDaXep(cau, gt) {
  return Array.isArray(gt) ? gt.map((i) => cau.manh[i]).join("") : "";
}

/** Câu trả lời có đúng không. */
export function traLoiDung(nhom, cau, gt) {
  if (gt == null || gt === "" || (Array.isArray(gt) && gt.length === 0)) return false;
  if (nhom.kieu === "sap-xep-tu") {
    if (gt.length !== cau.manh.length) return false;
    const xep = cauDaXep(cau, gt).replace(BO_DAU, "");
    return cau.dapAn.some((d) => d.replace(BO_DAU, "") === xep);
  }
  if (nhom.kieu === "dien-chu") return String(gt).trim() === cau.dapAn;
  return gt === cau.dapAn;
}

/** Câu đã có trả lời chưa (kể cả câu viết tự do). */
export function daTraLoi(gt) {
  return !(gt == null || gt === "" || (Array.isArray(gt) && gt.length === 0));
}

/** Điểm tối đa của đề: Nghe + Đọc, mỗi phần `diemMoiPhan` (mặc định 100). */
export function diemToiDaDe(de) {
  return 2 * (de.diemMoiPhan ?? 100);
}

export function chamDiem(de, traLoi) {
  const ra = { phan: {}, tong: 0, tongToiDa: 0 };
  for (const phan of de.phan) {
    let dung = 0;
    let soCau = 0;
    let khongCham = 0;
    for (const nhom of phan.nhom) {
      for (const cau of nhom.cau) {
        if (!coCham(nhom, cau)) {
          khongCham += 1;
          continue;
        }
        soCau += 1;
        if (traLoiDung(nhom, cau, traLoi[cau.so])) dung += 1;
      }
    }
    const toiDa = de.diemMoiPhan ?? 100;
    const diem = soCau ? Math.round((dung / soCau) * toiDa) : 0;
    ra.phan[phan.ma] = { dung, soCau, khongCham, diem, diemToiDa: toiDa };
    if (phan.ma === "nghe" || phan.ma === "doc") {
      ra.tong += diem;
      ra.tongToiDa += toiDa;
    }
  }
  ra.dat = ra.tong >= (de.diemDat ?? 120);
  return ra;
}

/** Kết quả một phần: số đúng / sai / bỏ qua trong các câu chấm được, số câu viết tự do không chấm. */
export function chamPhan(phan, traLoi) {
  let dung = 0;
  let sai = 0;
  let boQua = 0;
  let khongCham = 0;
  for (const nhom of phan.nhom) {
    for (const cau of nhom.cau) {
      if (!coCham(nhom, cau)) khongCham += 1;
      else if (!daTraLoi(traLoi[cau.so])) boQua += 1;
      else if (traLoiDung(nhom, cau, traLoi[cau.so])) dung += 1;
      else sai += 1;
    }
  }
  return { dung, sai, boQua, khongCham, soCau: dung + sai + boQua };
}

/** Số câu chưa làm trong một phần (kể cả câu viết). */
export function soCauBoTrong(phan, traLoi) {
  return phan.nhom.reduce((t, n) => t + n.cau.filter((c) => !daTraLoi(traLoi[c.so])).length, 0);
}

/** Số câu của một phần (kể cả câu viết). */
export function soCauPhan(phan) {
  return phan.nhom.reduce((t, n) => t + n.cau.length, 0);
}
