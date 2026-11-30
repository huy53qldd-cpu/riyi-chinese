/* =============================================================================
   KHOÁ "TIẾNG TRUNG CƠ BẢN" — HỌC TỪNG PHẦN KIỂU RIYI NIHONGO (quyết định 18.88)
   =============================================================================

   HSK 2 và HSK 4 học theo thứ tự: Từ vựng → Ngữ pháp → Chữ Hán → Bài khoá →
   Luyện tập → Ôn tập. Cuối mỗi phần Từ vựng, Ngữ pháp, Chữ Hán có 5 câu kiểm tra,
   phải ĐÚNG ĐỦ 5 câu mới hoàn thành được buổi (giống Học tập hằng ngày của
   Nihongo, quyết định 7.87 bên đó): câu sai thì hiện đáp án rồi làm câu khác thay.

     KiemTraBuoi        khung 5 câu kiểm tra, báo onDat() khi đúng đủ 5 câu
     cauHoiTuVung       câu hỏi: từ → nghĩa, nghĩa → từ
     cauHoiNguPhap      câu hỏi: câu ví dụ của điểm ngữ pháp → nghĩa
     cauHoiChuHan       câu hỏi: chữ → pinyin, chữ → nghĩa
     BuoiChuHanCap4     buổi Chữ Hán: thẻ từng chữ mới của bài + tập viết
   ============================================================================= */

import { useEffect, useMemo, useState } from "react";

import ChuTrung from "../thanh-phan/ChuTrung.jsx";
import KhungTapViet from "../thanh-phan/KhungTapViet.jsx";
import VanBanPha from "../thanh-phan/VanBanPha.jsx";
import { taiChuHan } from "../du-lieu/taiDuLieu.js";
import { tronNgauNhien } from "../luyen-tap/tienIch.js";
import { Cau, Muc, useCap } from "./ThanhPhanChung.jsx";

const CHU_NHO = "text-[length:var(--co-chu-latin-nho)]";
export const SO_CAU_KIEM_TRA = 5;

/* ---------------------------------------------------------------------------
   NGÂN HÀNG CÂU HỎI
   Mỗi câu: { ma, de: {trung,pinyin} | {viet} | {chu}, hoi, luaChon: [{trung,pinyin}|{viet}|{pinyin}], dung }
   "dung" là chỉ số lựa chọn đúng.
   --------------------------------------------------------------------------- */

/** Lấy 3 lựa chọn sai khác nhau (khác đáp án đúng, khác nhau theo khoá). */
function boSai(ds, dung, khoa) {
  const da = new Set([khoa(dung)]);
  const ra = [];
  for (const x of tronNgauNhien(ds)) {
    if (ra.length >= 3) break;
    const k = khoa(x);
    if (!k || da.has(k)) continue;
    da.add(k);
    ra.push(x);
  }
  return ra;
}

function taoCau(ma, de, hoi, dung, sai) {
  const luaChon = tronNgauNhien([dung, ...sai]);
  return { ma, de, hoi, luaChon, dung: luaChon.indexOf(dung) };
}

/** Từ vựng: từ mới + từ bổ sung. Nửa câu hỏi nghĩa, nửa câu hỏi từ. */
export function cauHoiTuVung(bai) {
  const tu = [...bai.hoiThoai.flatMap((h) => h.tuMoi), ...(bai.tuBoSung2025 ?? [])].filter((t) => t.viet);
  if (tu.length < 4) return [];
  const ra = [];
  tu.forEach((t, i) => {
    const sai = boSai(tu, t, (x) => x.viet);
    if (sai.length < 3) return;
    if (i % 2 === 0) {
      ra.push(taoCau(`tv-${i}`, { trung: t.trung, pinyin: t.pinyin }, "Từ này nghĩa là gì?", { viet: t.viet }, sai.map((x) => ({ viet: x.viet }))));
    } else {
      ra.push(
        taoCau(
          `tv-${i}`,
          { viet: t.viet },
          "Chọn từ tiếng Trung đúng nghĩa này",
          { trung: t.trung, pinyin: t.pinyin },
          sai.map((x) => ({ trung: x.trung, pinyin: x.pinyin })),
        ),
      );
    }
  });
  return ra;
}

/** Ngữ pháp: câu ví dụ của các điểm ngữ pháp → chọn nghĩa đúng (nghĩa sai lấy từ ví dụ khác). */
export function cauHoiNguPhap(bai) {
  const vd = (bai.nguPhap ?? []).flatMap((g) => (g.viDu ?? []).map((v) => ({ ...v, diem: g.ten?.viet })));
  const coNghia = vd.filter((v) => v.viet && v.trung && v.trung.length <= 40);
  if (coNghia.length < 4) return [];
  return coNghia
    .map((v, i) => {
      const sai = boSai(coNghia, v, (x) => x.viet);
      if (sai.length < 3) return null;
      return taoCau(
        `np-${i}`,
        { trung: v.trung, pinyin: v.pinyin },
        v.diem ? `Câu này nghĩa là gì? (điểm ngữ pháp: ${v.diem})` : "Câu này nghĩa là gì?",
        { viet: v.viet },
        sai.map((x) => ({ viet: x.viet })),
      );
    })
    .filter(Boolean);
}

const pinyinChinh = (c) => (c.amDoc?.pinyin?.find((p) => p.chinh) ?? c.amDoc?.pinyin?.[0])?.am ?? "";
const nghiaChu = (c) => c.nghia?.viet ?? "";

/** Chữ Hán: chữ của bài → chọn pinyin (không hiện pinyin trên chữ) hoặc chọn nghĩa.
    Lựa chọn sai lấy từ chữ khác cùng cấp. */
export function cauHoiChuHan(chuBai, chuCap) {
  if (chuBai.length === 0 || chuCap.length < 4) return [];
  const ra = [];
  chuBai.forEach((c, i) => {
    const py = pinyinChinh(c);
    const saiPy = boSai(chuCap, c, pinyinChinh);
    if (py && saiPy.length === 3) {
      ra.push(taoCau(`ch-py-${i}`, { chu: c.gianThe }, "Chữ này đọc là gì?", { pinyin: py }, saiPy.map((x) => ({ pinyin: pinyinChinh(x) }))));
    }
    const saiNghia = boSai(chuCap, c, nghiaChu);
    if (nghiaChu(c) && saiNghia.length === 3) {
      ra.push(
        taoCau(
          `ch-ng-${i}`,
          { trung: c.gianThe, pinyin: [py] },
          "Chữ này nghĩa là gì?",
          { viet: nghiaChu(c) },
          saiNghia.map((x) => ({ viet: nghiaChu(x) })),
        ),
      );
    }
  });
  return ra;
}

/* ---------------------------------------------------------------------------
   KHUNG 5 CÂU KIỂM TRA
   --------------------------------------------------------------------------- */
function NoiDung({ x }) {
  if (x.trung) return <Cau c={x} />;
  if (x.chu)
    return (
      <span lang="zh-CN" className="font-trung text-[length:2.6rem] leading-none">
        {x.chu}
      </span>
    );
  if (x.pinyin) return <span className="text-[length:1.15rem]">{x.pinyin}</span>;
  return <VanBanPha noiDung={x.viet} />;
}

export function KiemTraBuoi({ nganHang, onDat, daDat }) {
  // Thứ tự câu: trộn một lần; hết ngân hàng thì trộn lại từ đầu
  const [thuTu, setThuTu] = useState(() => tronNgauNhien(nganHang));
  const [vi, setVi] = useState(0);
  const [soDung, setSoDung] = useState(0);
  const [chon, setChon] = useState(null);

  const khongCoCau = nganHang.length === 0;
  useEffect(() => {
    if (khongCoCau && !daDat) onDat(); // bài không đủ dữ liệu để hỏi: không chặn người học
  }, [khongCoCau, daDat, onDat]);
  if (khongCoCau) return null;

  const xong = soDung >= SO_CAU_KIEM_TRA || daDat;
  const c = thuTu[vi % thuTu.length];

  function traLoi(i) {
    if (chon != null) return;
    setChon(i);
    if (i === c.dung) {
      const moi = soDung + 1;
      setSoDung(moi);
      if (moi >= SO_CAU_KIEM_TRA) onDat();
    }
  }
  function cauTiep() {
    setChon(null);
    const tiep = vi + 1;
    if (tiep % thuTu.length === 0) setThuTu(tronNgauNhien(nganHang));
    setVi(tiep);
  }

  return (
    <Muc
      tieuDe="Kiểm tra cuối phần"
      phu={xong ? "Đã đúng đủ 5 câu. Bấm “Hoàn thành buổi” để sang buổi tiếp." : `Làm đúng ${SO_CAU_KIEM_TRA} câu để hoàn thành buổi. Câu sai sẽ có câu khác thay.`}
    >
      {xong ? (
        <p className="text-dung m-0 font-bold">✓ Đúng {SO_CAU_KIEM_TRA}/{SO_CAU_KIEM_TRA}</p>
      ) : (
        <>
          <p className={`text-chu-mo m-0 ${CHU_NHO}`}>
            Đã đúng {soDung}/{SO_CAU_KIEM_TRA}
          </p>
          <p className="m-0 font-semibold">{c.hoi}</p>
          <div className="flex justify-center py-1">
            <NoiDung x={c.de} />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {c.luaChon.map((lc, i) => {
              const vien =
                chon == null ? "border-vien" : i === c.dung ? "border-dung border-2" : chon === i ? "border-sai border-2" : "border-vien";
              return (
                <button
                  key={i}
                  type="button"
                  disabled={chon != null}
                  onClick={() => traLoi(i)}
                  className={`bg-nen-noi flex items-center gap-2 rounded-[var(--bo-goc-nho)] border px-3 py-2 text-left ${CHU_NHO} disabled:opacity-100 ${vien}`}
                >
                  {chon != null && i === c.dung ? "✓ " : chon === i ? "✗ " : ""}
                  <NoiDung x={lc} />
                </button>
              );
            })}
          </div>
          {chon != null && (
            <div className="flex items-center justify-between gap-3">
              <p className={`m-0 ${CHU_NHO} ${chon === c.dung ? "text-dung" : "text-sai"}`}>
                {chon === c.dung ? "Đúng rồi." : "Chưa đúng. Đáp án đúng có dấu ✓."}
              </p>
              <button
                type="button"
                onClick={cauTiep}
                className="border-nhan shrink-0 rounded-[var(--bo-goc-tron)] border-2 px-4 py-1.5 font-bold"
              >
                Câu tiếp
              </button>
            </div>
          )}
        </>
      )}
    </Muc>
  );
}

/* ---------------------------------------------------------------------------
   BUỔI CHỮ HÁN (HSK 2, HSK 4)
   --------------------------------------------------------------------------- */
function TheChu({ c, tu, hanViet }) {
  const [dangViet, setDangViet] = useState(false);
  const py = pinyinChinh(c);
  const hv = hanViet[c.gianThe]?.am ?? c.amDoc?.amHanViet?.find((a) => a.chinh)?.am;
  return (
    <div className="border-vien flex flex-col gap-2 border-t pt-3 first:border-t-0 first:pt-0">
      <div className="flex items-center gap-3">
        <ChuTrung amTiet={[{ chu: c.gianThe, pinyin: py }]} co="the" />
        <div className="min-w-0 flex-1">
          <p className="m-0 font-semibold">
            <VanBanPha noiDung={nghiaChu(c)} />
          </p>
          <p className={`text-chu-mo m-0 ${CHU_NHO}`}>
            {hv && <>Hán Việt: {hv} · </>}
            {c.soNet} nét
            {c.boThu && (
              <>
                {" "}
                · bộ{" "}
                <span lang="zh-CN" className="font-trung">
                  {c.boThu}
                </span>
                {c.boThuPinyin?.[0] && ` (${c.boThuPinyin[0]})`}
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDangViet(!dangViet)}
          className={`border-vien shrink-0 rounded-[var(--bo-goc-tron)] border px-3 py-1.5 ${CHU_NHO}`}
        >
          {dangViet ? "Đóng" : "Tập viết"}
        </button>
      </div>
      {tu && tu.trung !== c.gianThe && (
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-chu-mo ${CHU_NHO}`}>Trong bài:</span>
          <Cau c={tu} />
          <span className={CHU_NHO}>{tu.viet}</span>
        </div>
      )}
      {dangViet && (
        <div className="flex justify-center">
          <KhungTapViet idChu={c.id} chu={c.gianThe} ngonNgu="trung" />
        </div>
      )}
    </div>
  );
}

/** Chữ hình gần giống nhau, dễ viết nhầm (HSK 3). */
function ChuHinhGan({ ds }) {
  return (
    <Muc tieuDe="Chữ dễ nhầm" phu="Những chữ trông gần giống nhau">
      {ds.map((x) => (
        <div key={x.chu.map((c) => c.trung).join()} className="border-vien flex flex-col gap-2 border-t pt-3 first:border-t-0 first:pt-0">
          <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
            {x.chu.map((c) => (
              <div key={c.trung} className="flex items-end gap-2">
                <Cau c={c} co="the" />
                <span className={CHU_NHO}>
                  <VanBanPha noiDung={c.viet} />
                </span>
              </div>
            ))}
          </div>
          <p className={`m-0 leading-relaxed ${CHU_NHO}`}>
            <VanBanPha noiDung={x.phanBiet} />
          </p>
          {x.viDu.map((v) => (
            <div key={v.trung} className="flex flex-wrap items-center gap-x-3">
              <Cau c={v} />
              <span className={`text-chu-mo ${CHU_NHO}`}>
                <VanBanPha noiDung={v.viet} />
              </span>
            </div>
          ))}
        </div>
      ))}
    </Muc>
  );
}

/** Chữ đa âm: một chữ, nhiều cách đọc theo nghĩa (HSK 3). */
function ChuDaAm({ ds }) {
  return (
    <Muc tieuDe="Chữ đa âm" phu="Một chữ có nhiều cách đọc, đọc theo nghĩa">
      {ds.map((x) => (
        <div key={x.chu} className="border-vien flex items-start gap-4 border-t pt-3 first:border-t-0 first:pt-0">
          <span lang="zh-CN" className="font-trung text-[length:2.4rem] leading-none">
            {x.chu}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            {x.am.map((a) => (
              <div key={a.pinyin}>
                <p className="m-0">
                  <b>{a.pinyin}</b>{" "}
                  <span className={CHU_NHO}>
                    <VanBanPha noiDung={a.viet} />
                  </span>
                </p>
                <div className="flex flex-wrap items-center gap-x-3">
                  <Cau c={a.viDu} />
                  <span className={`text-chu-mo ${CHU_NHO}`}>
                    <VanBanPha noiDung={a.viDu.viet} />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </Muc>
  );
}

// anKiemTra = chỉ xem nội dung (tab Bài học), không hiện 5 câu kiểm tra cuối phần
export function BuoiChuHanCap4({ bai, hanViet, daDat, onDat, anKiemTra = false }) {
  const cap = useCap();
  const [chuCap, setChuCap] = useState(null);
  const [loi, setLoi] = useState(false);

  useEffect(() => {
    taiChuHan()
      .then((ds) => setChuCap(ds.filter((c) => c.capHsk === cap)))
      .catch(() => setLoi(true));
  }, [cap]);

  const theoChu = useMemo(() => Object.fromEntries((chuCap ?? []).map((c) => [c.gianThe, c])), [chuCap]);
  const ds = (bai.chuHanBai ?? []).filter((x) => theoChu[x.chu]);
  const nganHang = useMemo(
    () => (chuCap ? cauHoiChuHan(ds.map((x) => theoChu[x.chu]), chuCap) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chuCap, bai],
  );

  if (loi) return <p className="text-sai">Không tải được dữ liệu chữ Hán. Hãy kiểm tra mạng rồi mở lại.</p>;
  if (!chuCap) return <p className="text-chu-mo">Đang tải chữ Hán…</p>;

  return (
    <div className="flex flex-col gap-4">
      <p className={`text-chu-mo m-0 leading-relaxed ${CHU_NHO}`}>
        {ds.length} chữ HSK {cap} (đại cương 2025) lần đầu xuất hiện trong từ mới của bài này. Bấm “Tập viết” để viết
        thử bằng ngón tay.
      </p>
      {bai.chuHanSach?.hinhGan?.length > 0 && <ChuHinhGan ds={bai.chuHanSach.hinhGan} />}
      {bai.chuHanSach?.daAm?.length > 0 && <ChuDaAm ds={bai.chuHanSach.daAm} />}
      <Muc tieuDe={`Chữ mới của bài (${ds.length})`}>
        {ds.map((x) => (
          <TheChu key={x.chu} c={theoChu[x.chu]} tu={x.tu} hanViet={hanViet} />
        ))}
      </Muc>
      {!anKiemTra && <KiemTraBuoi key={`ch-${bai.bai}`} nganHang={nganHang} daDat={daDat} onDat={onDat} />}
    </div>
  );
}
