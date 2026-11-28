/* =============================================================================
   KHOÁ "TIẾNG TRUNG CƠ BẢN" — THÀNH PHẦN DÙNG CHUNG CỦA CÁC BUỔI (HSK 1 và HSK 4)
   =============================================================================

   Tách ra từ BaiHocCoBan.jsx (quyết định 18.76) để buổi học của HSK 1 và HSK 4
   dùng chung, không chép lại:
     CapCtx / useCap     cấp đang học (1 hoặc 4): quyết định thư mục âm thanh, ảnh
     Cau, Muc            một câu tiếng Trung có pinyin; khung một mục
     DoanAm, Anh         âm thanh cả đoạn của sách, ảnh minh hoạ
     DanhSachTu          danh sách từ (pinyin, nghĩa, nút loa)
     NutKiemTra          nút Kiểm tra / Làm lại
     KhoiDong            khởi động ghép từ với ảnh
     KiemTraNhanh        trắc nghiệm nghĩa từ mới
   ============================================================================= */

import { createContext, useContext, useMemo, useState } from "react";

import ChuTrung from "../thanh-phan/ChuTrung.jsx";
import VanBanPha from "../thanh-phan/VanBanPha.jsx";
import NutLoa from "../thanh-phan/NutLoa.jsx";
import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import NhomCau from "../thi-thu/CauHoiThi.jsx";
import { tronNgauNhien } from "../luyen-tap/tienIch.js";
import { duongDanAm, duongDanHinh, hanVietCuaTu, thuMucBaiTap } from "./duLieuCoBan.js";

/** Cấp đang học. Mặc định 1 để HSK 1 chạy y như cũ nếu quên bọc. */
export const CapCtx = createContext(1);
export const useCap = () => useContext(CapCtx);

/** { trung, pinyin: [...] } → dạng ChuTrung dùng. */
export const amTiet = (c) => Array.from(c.trung).map((chu, i) => ({ chu, pinyin: c.pinyin?.[i] ?? "" }));

export function Cau({ c, co }) {
  return <ChuTrung amTiet={amTiet(c)} ghiChuBienDieu={c.ghiChuBienDieu} co={co} />;
}

export function Muc({ tieuDe, phu, children }) {
  return (
    <section className="border-vien bg-nen-noi flex flex-col gap-3 rounded-[var(--bo-goc)] border p-4">
      {tieuDe && (
        <header>
          <h3 className="m-0 text-[length:var(--co-chu-latin)] font-bold">
            <VanBanPha noiDung={tieuDe} />
          </h3>
          {phu && (
            <p className="text-chu-mo m-0 text-[length:var(--co-chu-latin-nho)]">
              <VanBanPha noiDung={phu} />
            </p>
          )}
        </header>
      )}
      {children}
    </section>
  );
}

/** Âm thanh cả đoạn của sách (hội thoại, bài nghe). */
export function DoanAm({ ma }) {
  const cap = useCap();
  if (!ma) return null;
  return (
    <audio controls preload="none" src={duongDanAm(cap, ma)} className="h-10 w-full">
      Trình duyệt không phát được âm thanh.
    </audio>
  );
}

export function Anh({ bai, ten, className = "" }) {
  const cap = useCap();
  if (!ten) return null;
  return (
    <img
      src={duongDanHinh(cap, bai, ten)}
      alt=""
      loading="lazy"
      className={`rounded-[var(--bo-goc-nho)] bg-white object-contain ${className}`}
    />
  );
}

/**
 * Danh sách từ. nhanCap = true (HSK 4): từ có nhãn "HSK n" theo đại cương 2025,
 * từ không có trong danh sách 2025 ghi nhỏ "ngoài HSK 2025".
 */
export function DanhSachTu({ ds, hanViet = null, nhanCap = false }) {
  if (!ds?.length) return null;
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {ds.map((t) => {
        const hv = hanViet ? hanVietCuaTu(t.trung, hanViet) : null;
        return (
          <li key={t.trung} className="border-vien flex items-center gap-3 border-t py-2 first:border-t-0">
            <div className="min-w-0 flex-1">
              <Cau c={t} />
              <p className="m-0 text-[length:var(--co-chu-latin-nho)] leading-snug">
                {t.tuLoai && <span className="text-chu-mo">{t.tuLoai} · </span>}
                {t.viet}
                {hv && <span className="text-chu-mo"> · Hán Việt: {hv}</span>}
                {t.boSung && <span className="text-chu-mo"> · {nhanCap ? "* " : ""}từ bổ sung của sách</span>}
                {nhanCap
                  ? t.capHsk
                    ? <span className="text-chu-mo"> · HSK {t.capHsk}</span>
                    : <span className="text-chu-mo text-[length:0.75rem]"> · ngoài HSK 2025</span>
                  : t.capHsk > 1 && <span className="text-chu-mo"> · HSK {t.capHsk}</span>}
              </p>
            </div>
            <NutLoa noiDung={t.trung} anKhiChuaCoAm co={36} />
          </li>
        );
      })}
    </ul>
  );
}

export function NutKiemTra({ xemLai, setXemLai, datLai, diem = null }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {xemLai ? (
        <>
          {diem && (
            <span className="font-bold">
              Đúng {diem[0]}/{diem[1]}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              datLai();
              setXemLai(false);
            }}
            className="border-vien inline-flex items-center gap-1 rounded-[var(--bo-goc-tron)] border px-4 py-2"
          >
            <BieuTuong ten="lam-lai" co={16} /> Làm lại
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setXemLai(true)}
          className="bg-nhan text-chu-tren-nhan inline-flex items-center gap-1 rounded-[var(--bo-goc-tron)] px-5 py-2 font-bold"
        >
          <BieuTuong ten="kiem-tra" co={16} /> Kiểm tra
        </button>
      )}
    </div>
  );
}

/** Khởi động của sách = ghép từ với ảnh A–F (tối đa 8 ảnh). */
export function KhoiDong({ bai, phu }) {
  const cap = useCap();
  const [traLoi, setTraLoi] = useState({});
  const [xemLai, setXemLai] = useState(false);
  const kd = bai.khoiDong;
  if (!kd) return null;
  const nhom = {
    tieuDe: "热身",
    kieu: "ghep-hinh",
    luaChon: kd.anh.map((ten, i) => ({ ma: "ABCDEFGH"[i], hinh: `bai-${String(bai.bai).padStart(2, "0")}/${ten}.webp` })),
    cau: kd.tu.map((t, i) => ({ so: i + 1, dong: [amTiet(t).map((a) => [a.chu, a.pinyin])], dapAn: t.dapAn })),
  };
  return (
    <Muc tieuDe="Khởi động" phu={phu}>
      <NhomCau
        maDe={thuMucBaiTap(cap)}
        phanMa="doc"
        nhom={nhom}
        traLoi={traLoi}
        chon={(so, gt) => setTraLoi((t) => ({ ...t, [so]: gt }))}
        xemLai={xemLai}
      />
      <NutKiemTra xemLai={xemLai} setXemLai={setXemLai} datLai={() => setTraLoi({})} />
    </Muc>
  );
}

/** Trắc nghiệm nghĩa: mỗi từ mới của bài, chọn nghĩa đúng trong 4 (nghĩa sai lấy từ các từ khác). */
export function KiemTraNhanh({ bai }) {
  const cauHoi = useMemo(() => {
    const tu = [...bai.hoiThoai.flatMap((h) => h.tuMoi), ...(bai.tuBoSung2025 ?? [])].filter((t) => t.viet);
    return tronNgauNhien(tu)
      .slice(0, 10)
      .map((t) => ({
        tu: t,
        luaChon: tronNgauNhien([t.viet, ...tronNgauNhien(tu.filter((x) => x.viet !== t.viet)).slice(0, 3).map((x) => x.viet)]),
      }));
  }, [bai]);
  const [chon, setChon] = useState({});
  const soDung = cauHoi.filter((c, i) => chon[i] === c.tu.viet).length;
  const xong = Object.keys(chon).length === cauHoi.length;

  return (
    <Muc tieuDe="Kiểm tra nhanh: chọn nghĩa đúng" phu={xong ? `Đúng ${soDung}/${cauHoi.length}` : `${cauHoi.length} câu`}>
      {cauHoi.map((c, i) => (
        <div key={c.tu.trung} className="border-vien flex flex-col gap-2 border-t pt-3 first:border-t-0 first:pt-0">
          <Cau c={c.tu} />
          <div className="grid grid-cols-2 gap-2">
            {c.luaChon.map((lc) => {
              const daChon = chon[i] != null;
              const dung = lc === c.tu.viet;
              const vien = !daChon ? "border-vien" : dung ? "border-dung border-2" : chon[i] === lc ? "border-sai border-2" : "border-vien";
              return (
                <button
                  key={lc}
                  type="button"
                  disabled={daChon}
                  onClick={() => setChon((t) => ({ ...t, [i]: lc }))}
                  className={`bg-nen-noi rounded-[var(--bo-goc-nho)] border px-3 py-2 text-left text-[length:var(--co-chu-latin-nho)] disabled:opacity-100 ${vien}`}
                >
                  {daChon && dung ? "✓ " : daChon && chon[i] === lc ? "✗ " : ""}
                  {lc}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </Muc>
  );
}
