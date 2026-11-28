/* =============================================================================
   KHOÁ "TIẾNG TRUNG CƠ BẢN" — BẢN ĐỒ LỘ TRÌNH (Phase 1, quyết định 18.70)
   =============================================================================

   Màn đầu của khoá 2: 3 chặng, mỗi bài là một trạm trên đường đi, có số buổi
   đã xong. Bấm bài đã có dữ liệu thì mở bài học 6 buổi; bài chưa có thì hiện
   "Sắp có".
   ============================================================================= */

import { useEffect, useState } from "react";

import ChuTrung from "../thanh-phan/ChuTrung.jsx";
import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import CaiDat from "../man-hinh/CaiDat.jsx";
import { useNguoiDung } from "../nguoi-dung/NguoiDung.jsx";
import BaiHocCoBan from "./BaiHocCoBan.jsx";
import { CAC_CAP, cacBuoiCuaCap, docCapDaChon, docTienDo, ghiCapDaChon, maBai, taiMucLuc } from "./duLieuCoBan.js";

/** Dòng mô tả dưới tiêu đề, theo cấp. */
const MO_TA_CAP = {
  1: "HSK 1 · theo giáo trình HSK标准教程 1 · mỗi bài 6 buổi",
  2: "HSK 2 · theo giáo trình 新HSK教程 2 (HSK 3.0) · 15 bài, mỗi bài 6 buổi",
  3: "HSK 3 · theo khung giáo trình 新HSK教程 3 · 18 bài, mỗi bài 6 buổi",
  4: "HSK 4 · theo giáo trình HSK标准教程 4 · 20 bài, mỗi bài 6 buổi",
};

const amTietTen = (bai) => Array.from(bai.trung).map((chu, i) => ({ chu, pinyin: bai.pinyin?.[i] ?? "" }));

export default function ManCoBan({ thoatKhoa }) {
  const nd = useNguoiDung();
  const uid = nd.daDangNhap ? nd.nguoi?.uid : null;
  const [cap, setCap] = useState(docCapDaChon);
  // Kết quả tải mục lục kèm cấp của nó: đổi cấp thì kết quả cũ không còn hiện
  const [taiXong, setTaiXong] = useState({ cap: null, mucLuc: null, loi: false });
  const mucLuc = taiXong.cap === cap ? taiXong.mucLuc : null;
  const loi = taiXong.cap === cap && taiXong.loi;
  const [tienDo, setTienDo] = useState({});
  const [baiDangMo, setBaiDangMo] = useState(null);
  const [moCaiDat, setMoCaiDat] = useState(false);

  useEffect(() => {
    let conSong = true;
    taiMucLuc(cap).then(
      (m) => conSong && setTaiXong({ cap, mucLuc: m, loi: false }),
      () => conSong && setTaiXong({ cap, mucLuc: null, loi: true }),
    );
    return () => {
      conSong = false;
    };
  }, [cap]);

  function chonCap(c) {
    setCap(c);
    ghiCapDaChon(c);
  }

  useEffect(() => {
    let conSong = true;
    docTienDo(uid).then((t) => conSong && setTienDo(t));
    return () => {
      conSong = false;
    };
  }, [uid]);

  if (moCaiDat) return <CaiDat quayLai={() => setMoCaiDat(false)} thoatKhoa={thoatKhoa} />;

  if (baiDangMo != null) {
    return (
      <BaiHocCoBan
        cap={cap}
        soBai={baiDangMo}
        uid={uid}
        tienDo={tienDo}
        capNhatTienDo={setTienDo}
        quayLai={() => setBaiDangMo(null)}
      />
    );
  }

  const baiTheoSo = new Map((mucLuc?.bai ?? []).map((b) => [b.so, b]));
  const soXong = (so) => (tienDo[maBai(so, cap)] ?? []).length;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 pt-4 pb-10">
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={thoatKhoa}
          className="text-chu-mo inline-flex items-center gap-1 text-[length:var(--co-chu-latin-nho)]"
        >
          <BieuTuong ten="quay-lai" co={18} /> Khoá học
        </button>
        <button
          type="button"
          onClick={() => setMoCaiDat(true)}
          aria-label="Cài đặt"
          className="border-vien text-chu-mo flex h-10 w-10 items-center justify-center rounded-full border"
        >
          <BieuTuong ten="cai-dat" co={20} />
        </button>
      </header>

      <h1 className="mt-4 mb-1 text-[length:1.5rem] font-bold">Tiếng Trung cơ bản</h1>
      {/* Chọn cấp: cấp chưa có dữ liệu thì mờ, không bấm được */}
      <nav className="-mx-5 mt-3 mb-3 flex gap-2 overflow-x-auto px-5 pb-1" aria-label="Chọn cấp HSK">
        {CAC_CAP.map((c) => (
          <button
            key={c.cap}
            type="button"
            disabled={!c.daCo}
            onClick={() => chonCap(c.cap)}
            aria-current={cap === c.cap ? "true" : undefined}
            className={`shrink-0 rounded-[var(--bo-goc-tron)] border px-4 py-1.5 whitespace-nowrap ${
              cap === c.cap ? "border-nhan bg-nhan-nhat border-2 font-bold" : "border-vien bg-nen-noi"
            } ${c.daCo ? "" : "opacity-50"}`}
          >
            HSK {c.cap}
            {!c.daCo && <span className="text-chu-mo ml-1.5 text-[length:0.75rem]">Sắp có</span>}
          </button>
        ))}
      </nav>
      <p className="text-chu-mo m-0 text-[length:var(--co-chu-latin-nho)]">
        {MO_TA_CAP[cap]}
        {!uid && " · chế độ khách: tiến độ chỉ lưu trên máy này"}
      </p>

      {loi && <p className="text-sai mt-6">Không tải được lộ trình. Hãy kiểm tra mạng rồi mở lại.</p>}
      {!mucLuc && !loi && <p className="text-chu-mo mt-6">Đang tải lộ trình…</p>}

      {mucLuc?.chang.map((chang) => (
        <section key={chang.ten} className="mt-7">
          <h2 className="m-0 mb-3 text-[length:var(--co-chu-latin)] font-bold">{chang.ten}</h2>
          <ol className="relative m-0 flex list-none flex-col gap-3 p-0">
            {/* Đường nối các trạm */}
            <span aria-hidden="true" className="bg-vien absolute top-6 bottom-6 left-[1.45rem] w-0.5" />
            {chang.bai.map((so) => {
              const bai = baiTheoSo.get(so);
              if (!bai) return null;
              const xong = soXong(so);
              const hetBai = xong >= bai.soBuoi;
              return (
                <li key={so} className="relative">
                  <button
                    type="button"
                    disabled={!bai.daCo}
                    onClick={() => setBaiDangMo(so)}
                    className={`border-vien bg-nen-noi flex w-full items-center gap-3 rounded-[var(--bo-goc)] border p-3 text-left transition-colors ${bai.daCo ? "hover:border-nhan active:border-nhan" : "opacity-60"}`}
                  >
                    <span
                      className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 font-bold ${hetBai ? "nut-hoan-thanh" : xong > 0 ? "border-nhan text-nhan-chu bg-nen-noi" : "border-vien bg-nen-noi"}`}
                    >
                      {hetBai ? "✓" : so}
                    </span>
                    <span className="min-w-0 flex-1">
                      {bai.trung ? (
                        <ChuTrung amTiet={amTietTen(bai)} />
                      ) : null}
                      <span className="block text-[length:var(--co-chu-latin-nho)] leading-snug">
                        {so > 0 ? `Bài ${so}: ` : ""}
                        {bai.viet}
                      </span>
                    </span>
                    <span className="text-chu-mo shrink-0 text-[length:var(--co-chu-latin-nho)] tabular-nums">
                      {bai.daCo ? `${xong}/${bai.soBuoi}` : "Sắp có"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      ))}

      <p className="text-chu-mo mt-8 text-[length:var(--co-chu-latin-nho)] leading-relaxed">
        Mỗi bài gồm: {cacBuoiCuaCap(cap).map((b) => b.ten.toLowerCase()).join(" · ")}. Làm xong buổi nào thì bấm “Hoàn thành
        buổi” để đánh dấu.
      </p>
    </main>
  );
}
