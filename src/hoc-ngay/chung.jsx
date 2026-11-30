/* =============================================================================
   PHẦN DÙNG CHUNG CỦA LUỒNG HỌC HẰNG NGÀY (chép từ nhat/chung.jsx của Riyi Nihongo)
   =============================================================================

   - useTaiDuLieu: tải một file dữ liệu, trả về {du, loi}.
   - DangTai, LoiTai: thông báo trạng thái.
   - Cấp đang học trên máy này (PINYIN, HSK1…HSK4), nhớ trong localStorage.
   ============================================================================= */

import { useEffect, useState } from "react";

export function useTaiDuLieu(ham) {
  // Ghi kèm hàm đã tải: đổi cấp (đổi hàm) thì dữ liệu cũ không còn khớp, coi như
  // đang tải, tránh hiện nhầm nội dung cấp trước trong chốc lát
  const [kq, setKq] = useState({ ham: null, du: null, loi: false });
  useEffect(() => {
    let conSong = true;
    ham()
      .then((d) => conSong && setKq({ ham, du: d, loi: false }))
      .catch(() => conSong && setKq({ ham, du: null, loi: true }));
    return () => {
      conSong = false;
    };
  }, [ham]);
  return kq.ham === ham ? { du: kq.du, loi: kq.loi } : { du: null, loi: false };
}

/**
 * Đang tải: vẽ sẵn vài khung xám đúng hình các thẻ (quyết định 7.52), để màn hình
 * không trống trơn và không nhảy bố cục khi dữ liệu về. Chữ "Đang tải …" vẫn có
 * cho trình đọc màn hình.
 */
export function DangTai({ ten, soKhung = 3 }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3">
      <span className="sr-only">Đang tải {ten}...</span>
      {Array.from({ length: soKhung }, (_, i) => (
        <div key={i} className="bg-nen-phu h-20 animate-pulse rounded-[var(--bo-goc)]" aria-hidden="true" />
      ))}
    </div>
  );
}

/** Tiêu đề đầu mỗi tab (tên tab + một dòng mô tả), như TieuDeTab của Riyi Nihongo. */
export function TieuDeTab({ tieuDe, moTa }) {
  return (
    <div>
      <h1 className="m-0 text-[length:1.375rem] leading-tight font-extrabold">{tieuDe}</h1>
      {moTa && (
        <p className="text-chu-mo mt-1.5 mb-0 text-[length:var(--co-chu-latin-nho)] leading-relaxed">{moTa}</p>
      )}
    </div>
  );
}

/** Hàng nút chọn khoá / cấp: Pinyin · HSK 1 · HSK 2 · HSK 3 · HSK 4 (như ChonCap của Nihongo). */
export function ChonCap({ cap, doi }) {
  return (
    <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="Chọn cấp độ">
      {CAC_KHOA.map((c) => (
        <button
          key={c}
          type="button"
          aria-pressed={cap === c}
          aria-label={TEN_DAY_KHOA[c] ?? c}
          onClick={() => doi(c)}
          className={`rounded-[var(--bo-goc-tron)] border px-1 py-2 text-[length:var(--co-chu-latin-nho)] font-bold ${
            cap === c ? "border-nhan bg-nhan-nhat text-nhan-chu" : "border-vien"
          }`}
        >
          {TEN_KHOA[c]}
        </button>
      ))}
    </div>
  );
}

export function LoiTai({ ten }) {
  return (
    <p className="text-sai text-[length:var(--co-chu-latin-nho)]">
      Không tải được {ten}. Hãy kiểm tra mạng rồi mở lại màn này.
    </p>
  );
}

/* -----------------------------------------------------------------------------
   CẤP ĐANG HỌC (PINYIN → HSK 4) — dùng chung cho các màn, nhớ trên máy
   ----------------------------------------------------------------------------- */
export const KHOA_CAP = "riyi-trung-co-ban-cap";
const SU_KIEN_CAP = "riyi-trung-co-ban-doi-cap";
export const CAC_CAP = ["HSK1", "HSK2", "HSK3", "HSK4"];
// Khoá học = khoá Pinyin (Bài 0) + 4 cấp HSK
export const CAC_KHOA = ["PINYIN", ...CAC_CAP];
export const TEN_KHOA = { PINYIN: "Pinyin", HSK1: "HSK 1", HSK2: "HSK 2", HSK3: "HSK 3", HSK4: "HSK 4" };
export const TEN_DAY_KHOA = { PINYIN: "Pinyin", HSK1: "HSK 1", HSK2: "HSK 2", HSK3: "HSK 3", HSK4: "HSK 4" };

export function docCap() {
  try {
    const c = localStorage.getItem(KHOA_CAP);
    return CAC_KHOA.includes(c) ? c : "HSK1";
  } catch {
    return "HSK1";
  }
}

export function useCapDangHoc() {
  const [cap, setCap] = useState(docCap);
  useEffect(() => {
    const nghe = () => setCap(docCap());
    window.addEventListener(SU_KIEN_CAP, nghe);
    return () => window.removeEventListener(SU_KIEN_CAP, nghe);
  }, []);
  const doi = (moi) => {
    try {
      localStorage.setItem(KHOA_CAP, moi);
    } catch {
      /* máy chặn lưu trữ: vẫn đổi được trong phiên này */
    }
    setCap(moi);
    window.dispatchEvent(new Event(SU_KIEN_CAP));
  };
  return [cap, doi];
}
