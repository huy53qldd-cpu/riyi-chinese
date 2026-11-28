/* =============================================================================
   KHOÁ "TIẾNG TRUNG CƠ BẢN" — 6 BUỔI CỦA BÀI HSK 4 (quyết định 18.76)
   =============================================================================

   Thứ tự buổi (quyết định 18.88, học từng phần kiểu Riyi Nihongo):
   Buổi 1 Từ vựng        từ mới theo bài khoá, nghĩa theo ngữ cảnh, nhãn HSK 2025 (+ 5 câu kiểm tra)
   Buổi 2 Ngữ pháp       điểm ngữ pháp, câu tự luyện, so sánh từ gần nghĩa (+ 5 câu kiểm tra)
   Buổi 3 Chữ Hán        HocTheoPhan.jsx: chữ mới của bài, tập viết (+ 5 câu kiểm tra)
   Buổi 4 Bài khoá       khởi động, nghe và đọc mọi bài khoá
   Buổi 5 Luyện tập      bài tập sách bài tập, chọn từ điền, trả lời, kể lại
   Buổi 6 Ôn tập         kiểm tra nhanh nghĩa, mở rộng từ, vận dụng, văn hoá

   Dùng lại: ChuTrung (qua Cau), NhomCau của Thi thử (bài tập sách bài tập),
   DanhSachTu, DoanAm... trong ThanhPhanChung.jsx. Chữ Hán luôn có pinyin; riêng
   bài tập sách bài tập giữ đúng sách, không pinyin (như Thi thử).
   ============================================================================= */

import { Fragment, useState } from "react";

import ChuTrung, { ghepAmTiet } from "../thanh-phan/ChuTrung.jsx";
import VanBanPha from "../thanh-phan/VanBanPha.jsx";
import NutLoa from "../thanh-phan/NutLoa.jsx";
import NhomCau from "../thi-thu/CauHoiThi.jsx";
import { coCham, traLoiDung } from "../thi-thu/duLieuThiThu.js";
import {
  amTiet,
  Anh,
  Cau,
  DanhSachTu,
  DoanAm,
  KhoiDong,
  KiemTraNhanh,
  Muc,
  NutKiemTra,
  useCap,
} from "./ThanhPhanChung.jsx";
import { thuMucBaiTap } from "./duLieuCoBan.js";

const CHU_NHO = "text-[length:var(--co-chu-latin-nho)]";

/** Nút nhỏ viền mảnh (xem đáp án mẫu, xem bản dịch...). */
function NutPhu({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border-vien self-start rounded-[var(--bo-goc-tron)] border px-4 py-1.5 ${CHU_NHO}`}
    >
      {children}
    </button>
  );
}

/* ---------------------------------------------------------------------------
   BUỔI 1–2 · BÀI KHOÁ
   --------------------------------------------------------------------------- */

/** Tên người nói: chữ Hán có pinyin (tên riêng trong bài), hoặc chữ cái A/B. */
function TenNguoi({ c }) {
  if (!c.nguoi) return null;
  return (
    <div className="bg-nen-phu mt-1 flex h-fit min-w-[4.5rem] shrink-0 justify-center rounded-[var(--bo-goc-nho)] px-1.5 text-center">
      {c.nguoiPinyin ? (
        <ChuTrung amTiet={ghepAmTiet(c.nguoi, c.nguoiPinyin)} coRieng="0.95rem" />
      ) : (
        <span className="py-1 font-bold">{c.nguoi}</span>
      )}
    </div>
  );
}

/** Bài khoá dạng hội thoại: tên người nói, câu tiếng Trung, bản dịch Việt. */
function HoiThoaiCap4({ h }) {
  return (
    <div className="flex flex-col gap-3">
      {h.cau.map((c, i) => (
        <div key={i} className="flex gap-3">
          <TenNguoi c={c} />
          <div className="min-w-0">
            <Cau c={c} />
            <p className={`text-chu-mo m-0 ${CHU_NHO}`}>{c.viet}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Bài khoá dạng đoạn văn: các câu nối liền trong đoạn, xuống dòng theo dauDoan
 * (chỉ số câu bắt đầu đoạn mới). Bấm một câu để xem bản dịch của câu đó.
 */
function DoanVanCap4({ h }) {
  const [chon, setChon] = useState(null);
  const [tatCa, setTatCa] = useState(false);
  const dau = new Set(h.dauDoan ?? [0]);
  const doan = [];
  h.cau.forEach((c, i) => {
    if (dau.has(i) || doan.length === 0) doan.push([]);
    doan[doan.length - 1].push([c, i]);
  });

  return (
    <div className="flex flex-col gap-3">
      <p className={`text-chu-mo m-0 ${CHU_NHO}`}>Bấm một câu để xem bản dịch của câu đó.</p>
      {doan.map((d, k) => (
        <div key={k} className="flex flex-col gap-2">
          <div className="flex flex-wrap items-end gap-x-1">
            {d.map(([c, i]) => (
              <button
                key={i}
                type="button"
                onClick={() => setChon(chon === i ? null : i)}
                aria-pressed={chon === i}
                className={`rounded-[var(--bo-goc-nho)] px-1 text-left ${chon === i ? "bg-nhan-nhat" : ""}`}
              >
                <Cau c={c} />
              </button>
            ))}
          </div>
          {tatCa && <p className={`text-chu-mo m-0 ${CHU_NHO}`}>{d.map(([c]) => c.viet).join(" ")}</p>}
          {!tatCa && chon != null && d.some(([, i]) => i === chon) && (
            <p className={`bg-nen-phu m-0 rounded-[var(--bo-goc-nho)] px-3 py-2 ${CHU_NHO}`}>{h.cau[chon].viet}</p>
          )}
        </div>
      ))}
      <NutPhu onClick={() => setTatCa(!tatCa)}>{tatCa ? "Ẩn bản dịch cả đoạn" : "Xem bản dịch cả đoạn"}</NutPhu>
    </div>
  );
}

/**
 * Câu hỏi nghe hiểu của bài khoá (HSK 2, 新HSK教程): nghe hai lần rồi chọn đáp án
 * (bài đoạn văn: chọn 对 / 错). Bấm "Kiểm tra" để chấm.
 */
function CauHoiNghe({ ds, doanVan }) {
  const [chon, setChon] = useState({});
  const [xemLai, setXemLai] = useState(false);
  const soDung = ds.filter((c, i) => chon[i] === c.dapAn).length;
  const kieu = (c, i, ma) => {
    if (xemLai) {
      if (ma === c.dapAn) return "border-dung border-2";
      return chon[i] === ma ? "border-sai border-2" : "border-vien";
    }
    return chon[i] === ma ? "border-nhan bg-nhan-nhat border-2" : "border-vien";
  };
  return (
    <div className="bg-nen-phu flex flex-col gap-3 rounded-[var(--bo-goc)] p-3">
      <p className={`m-0 font-semibold ${CHU_NHO}`}>
        {doanVan
          ? "Nghe hai lần rồi chọn đáp án (đúng: 对, sai: 错); câu cuối có thể đọc bài để trả lời"
          : "Nghe hai lần, chọn đáp án đúng"}
      </p>
      {ds.map((c, i) => (
        <div key={i} className="flex flex-col gap-2">
          <div className="flex gap-2">
            <span className="w-6 shrink-0 pt-2 font-bold tabular-nums">{i + 1}.</span>
            <Cau c={c.hoi} />
          </div>
          <div className="flex flex-wrap gap-2 pl-8">
            {c.luaChon.map((l) => (
              <button
                key={l.ma}
                type="button"
                disabled={xemLai}
                onClick={() => setChon((x) => ({ ...x, [i]: l.ma }))}
                className={`bg-nen-noi flex items-end gap-1 rounded-[var(--bo-goc-nho)] border px-2 disabled:opacity-100 ${kieu(c, i, l.ma)}`}
              >
                {c.luaChon.length > 2 && <span className="pb-1 font-bold">{l.ma}</span>}
                {/* Ô đáp án: không lặp ghi chú biến điệu, cho gọn */}
                <Cau c={{ ...l, ghiChuBienDieu: null }} />
              </button>
            ))}
          </div>
        </div>
      ))}
      <NutKiemTra xemLai={xemLai} setXemLai={setXemLai} datLai={() => setChon({})} diem={[soDung, ds.length]} />
    </div>
  );
}

function BaiKhoa({ h }) {
  return (
    <Muc tieuDe={`Bài khoá ${h.so}`} phu={h.boiCanh ? `${h.boiCanh.viet} · ${h.boiCanh.trung}` : null}>
      <DoanAm ma={h.am} />
      {h.cauHoi?.length > 0 && <CauHoiNghe ds={h.cauHoi} doanVan={h.doanVan} />}
      {h.doanVan ? <DoanVanCap4 h={h} /> : <HoiThoaiCap4 h={h} />}
      <p className={`text-chu-mo m-0 font-semibold ${CHU_NHO}`}>Từ mới của bài khoá</p>
      <DanhSachTu ds={h.tuMoi} nhanCap />
      {h.tenRieng?.length > 0 && (
        <>
          <p className={`text-chu-mo m-0 font-semibold ${CHU_NHO}`}>Tên riêng</p>
          <DanhSachTu ds={h.tenRieng} />
        </>
      )}
    </Muc>
  );
}

/** Buổi 1 (bài khoá số 1–3, kèm khởi động) và buổi 2 (bài khoá số 4 trở đi). */
export function BuoiBaiKhoaCap4({ bai, tu, den }) {
  return (
    <div className="flex flex-col gap-4">
      {tu === 1 && <KhoiDong bai={bai} phu="Chọn ảnh hợp với từng từ." />}
      {bai.hoiThoai
        .filter((h) => h.so >= tu && h.so <= den)
        .map((h) => (
          <BaiKhoa key={h.so} h={h} />
        ))}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   BUỔI 3 · TỪ VỰNG
   --------------------------------------------------------------------------- */
export function BuoiTuVungCap4({ bai, hanViet }) {
  const cap = useCap();
  const tong = bai.hoiThoai.reduce((t, h) => t + h.tuMoi.length, 0);
  // Tên riêng gộp từ mọi bài khoá, bỏ tên lặp (một nhân vật có thể xuất hiện ở nhiều bài khoá)
  const tenRieng = [...new Map(bai.hoiThoai.flatMap((h) => h.tenRieng ?? []).map((t) => [t.trung, t])).values()];
  return (
    <div className="flex flex-col gap-4">
      <p className={`text-chu-mo m-0 leading-relaxed ${CHU_NHO}`}>
        {tong} từ mới. Nghĩa Việt theo ngữ cảnh của bài. Nhãn “HSK n” là cấp của từ trong đại cương HSK 2025; từ ghi
        “ngoài HSK 2025” là từ sách dạy nhưng đại cương mới không có. Dấu * là từ bổ sung của sách.
      </p>
      {bai.hoiThoai.map((h) => (
        <Muc key={h.so} tieuDe={`Bài khoá ${h.so} (${h.tuMoi.length} từ)`}>
          <DanhSachTu ds={h.tuMoi} hanViet={hanViet} nhanCap />
        </Muc>
      ))}
      {tenRieng.length > 0 && (
        <Muc tieuDe="Tên riêng">
          <DanhSachTu ds={tenRieng} />
        </Muc>
      )}
      {bai.tuPhu?.length > 0 && (
        <Muc
          tieuDe={`Từ khác trong bài (${bai.tuPhu.length})`}
          phu="Những từ ngoài danh sách HSK 1–3 có trong câu của bài. Chỉ cần hiểu khi đọc, không bắt buộc nhớ."
        >
          <DanhSachTu ds={bai.tuPhu} hanViet={hanViet} nhanCap />
        </Muc>
      )}
      {bai.tuBoSung2025?.length > 0 && (
        <Muc
          tieuDe={`Từ bổ sung HSK ${cap} bản 2025 (${bai.tuBoSung2025.length})`}
          phu="Sách không dạy những từ này nhưng đề thi HSK bản 2025 có."
        >
          <DanhSachTu ds={bai.tuBoSung2025} hanViet={hanViet} nhanCap />
        </Muc>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   BUỔI 4 · NGỮ PHÁP
   --------------------------------------------------------------------------- */

/** Một câu tự luyện: đề + gợi ý, nút xem đáp án mẫu. */
function LuyenMot({ m, so }) {
  const [xem, setXem] = useState(false);
  return (
    <div className="border-vien flex flex-col gap-2 border-t pt-3 first:border-t-0 first:pt-0">
      <div className="flex gap-2">
        <span className="w-6 shrink-0 pt-2 font-bold tabular-nums">{so}.</span>
        <div className="min-w-0">
          <Cau c={m.de} />
          {m.goiY && (
            <p className={`text-chu-mo m-0 ${CHU_NHO}`}>
              Gợi ý: <VanBanPha noiDung={m.goiY} />
            </p>
          )}
        </div>
      </div>
      <NutPhu onClick={() => setXem(!xem)}>{xem ? "Ẩn đáp án mẫu" : "Xem đáp án mẫu"}</NutPhu>
      {xem && (
        <div className="bg-nen-phu rounded-[var(--bo-goc-nho)] px-3 py-2">
          <Cau c={m.mau} />
          <p className={`text-chu-mo m-0 ${CHU_NHO}`}>{m.mau.viet}</p>
        </div>
      )}
    </div>
  );
}

function NguPhapMot({ g, so }) {
  return (
    <Muc tieuDe={`${so}. ${g.ten.viet}`} phu={g.ten.trung}>
      {g.mau && <p className="bg-nen-phu m-0 rounded-[var(--bo-goc-nho)] px-3 py-2 font-semibold">{g.mau}</p>}
      <p className="m-0 leading-relaxed">
        <VanBanPha noiDung={g.giaiThich} />
      </p>
      {g.viDu.map((v) => (
        <div key={v.trung}>
          <Cau c={v} />
          <p className={`text-chu-mo m-0 ${CHU_NHO}`}>{v.viet}</p>
        </div>
      ))}
      {g.luyen?.length > 0 && (
        <div className="flex flex-col gap-3">
          <p className="m-0 font-bold">Luyện</p>
          {g.luyen.map((m, i) => (
            <LuyenMot key={i} m={m} so={i + 1} />
          ))}
        </div>
      )}
    </Muc>
  );
}

/** So sánh hai từ gần nghĩa: giống, khác, bài tập đánh dấu ✓/✗ cho từng từ. */
function SoSanhBaiTap({ s }) {
  const [chon, setChon] = useState({});
  const [xemLai, setXemLai] = useState(false);
  const tong = s.baiTap.length * 2;
  const soDung = s.baiTap.reduce((t, it, i) => t + it.dapAn.filter((d, k) => chon[`${i}-${k}`] === d).length, 0);

  const kieuNut = (it, i, k, gt) => {
    const dang = chon[`${i}-${k}`];
    if (xemLai) {
      if (gt === it.dapAn[k]) return "border-dung border-2";
      return dang === gt ? "border-sai border-2" : "border-vien";
    }
    return dang === gt ? "border-nhan bg-nhan-nhat border-2" : "border-vien";
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 font-bold">Bài tập</p>
      <p className={`text-chu-mo m-0 ${CHU_NHO}`}>Với mỗi câu, chọn ✓ nếu từ điền vào ô trống được, ✗ nếu không.</p>
      {s.baiTap.map((it, i) => (
        <div key={i} className="border-vien flex flex-col gap-2 border-t pt-3 first:border-t-0 first:pt-0">
          <div className="flex gap-2">
            <span className="w-6 shrink-0 pt-2 font-bold tabular-nums">{i + 1}.</span>
            <Cau c={it.cau} />
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 pl-8">
            {s.tuCoPinyin.map((t, k) => (
              <div key={k} className="flex items-end gap-2">
                <Cau c={t} />
                {[
                  [true, "✓"],
                  [false, "✗"],
                ].map(([gt, nhan]) => (
                  <button
                    key={nhan}
                    type="button"
                    disabled={xemLai}
                    onClick={() => setChon((c) => ({ ...c, [`${i}-${k}`]: gt }))}
                    aria-label={`${t.trung}: ${gt ? "dùng được" : "không dùng được"}`}
                    className={`bg-nen-noi mb-1 h-9 w-9 rounded-[var(--bo-goc-nho)] border font-bold disabled:opacity-100 ${kieuNut(it, i, k, gt)}`}
                  >
                    {nhan}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
      <NutKiemTra xemLai={xemLai} setXemLai={setXemLai} datLai={() => setChon({})} diem={[soDung, tong]} />
    </div>
  );
}

function SoSanh({ s }) {
  return (
    <Muc tieuDe="So sánh từ gần nghĩa">
      <div className="flex flex-wrap items-end gap-x-4">
        {s.tuCoPinyin.map((t, k) => (
          <Fragment key={k}>
            {k > 0 && <span className="text-chu-mo pb-2">và</span>}
            <Cau c={t} co="the" />
          </Fragment>
        ))}
      </div>
      <p className="m-0 font-bold">Giống nhau</p>
      <p className="m-0 leading-relaxed">
        <VanBanPha noiDung={s.giong} />
      </p>
      {s.viDuGiong.map((v) => (
        <div key={v.trung}>
          <Cau c={v} />
          <p className={`text-chu-mo m-0 ${CHU_NHO}`}>{v.viet}</p>
        </div>
      ))}
      <p className="m-0 font-bold">Khác nhau</p>
      {s.khac.map((k, i) => (
        <div key={i} className="flex flex-col gap-1">
          <p className="m-0 leading-relaxed">
            {i + 1}. <VanBanPha noiDung={k.y} />
          </p>
          {k.viDu.map((v) => (
            <div key={v.trung}>
              <Cau c={v} />
              <p className={`text-chu-mo m-0 ${CHU_NHO}`}>{v.viet}</p>
            </div>
          ))}
        </div>
      ))}
      {s.baiTap?.length > 0 && <SoSanhBaiTap s={s} />}
    </Muc>
  );
}

export function BuoiNguPhapCap4({ bai }) {
  const nguPhap = bai.nguPhap ?? [];
  const soSanh = bai.soSanh ?? [];
  // Phần so sánh đi liền sau điểm ngữ pháp có số thứ tự trùng sauNguPhap; không khớp thì xếp cuối buổi
  const conLai = soSanh.filter((s) => !s.sauNguPhap || s.sauNguPhap > nguPhap.length);
  return (
    <div className="flex flex-col gap-4">
      {nguPhap.map((g, i) => (
        <Fragment key={i}>
          <NguPhapMot g={g} so={i + 1} />
          {soSanh
            .filter((s) => s.sauNguPhap === i + 1)
            .map((s, k) => (
              <SoSanh key={k} s={s} />
            ))}
        </Fragment>
      ))}
      {conLai.map((s, k) => (
        <SoSanh key={`cuoi-${k}`} s={s} />
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   BUỔI 5 · LUYỆN TẬP
   --------------------------------------------------------------------------- */

/**
 * Một phần bài tập sách bài tập (Nghe / Đọc / Viết), hiển thị bằng NhomCau của Thi thử.
 * Âm thanh phần nghe: mỗi nhóm có file riêng (nhom.am); nếu không chia theo nhóm thì liệt kê cả danh sách.
 */
function PhanBaiTapCap4({ phanMa, ten, phan }) {
  const cap = useCap();
  const [traLoi, setTraLoi] = useState({});
  const [xemLai, setXemLai] = useState(false);
  const chon = (so, gt) => setTraLoi((t) => ({ ...t, [so]: gt }));
  const cacCau = phan.nhom.flatMap((n) => n.cau.filter((c) => coCham(n, c)).map((c) => [n, c]));
  const soDung = cacCau.filter(([n, c]) => traLoiDung(n, c, traLoi[c.so])).length;
  const soChacChan = phan.nhom.flatMap((n) => n.cau).filter((c) => c.chacChan === false).length;
  const amChung = Array.isArray(phan.am) && !phan.nhom.some((n) => n.am) ? phan.am : [];
  const coCau = phan.nhom.some((n) => n.cau.length > 0);

  return (
    <Muc tieuDe={ten} phu={soChacChan ? `${soChacChan} câu có đáp án chưa chắc chắn (suy từ ảnh hoặc từ bản ghi âm).` : null}>
      {typeof phan.am === "string" && <DoanAm ma={phan.am} />}
      {amChung.map((a, i) => (
        <div key={a} className="flex flex-col gap-1">
          <p className={`text-chu-mo m-0 font-semibold ${CHU_NHO}`}>Phần nghe {i + 1}</p>
          <DoanAm ma={a} />
        </div>
      ))}
      {phan.nhom.map((n, i) => (
        <div key={i} className="flex flex-col gap-3">
          {n.am && (
            <div className="flex flex-col gap-1">
              {phan.nhom.length > 1 && (
                <p className={`text-chu-mo m-0 font-semibold ${CHU_NHO}`}>Phần nghe {i + 1}</p>
              )}
              <DoanAm ma={n.am} />
            </div>
          )}
          <NhomCau
            maDe={thuMucBaiTap(cap)}
            phanMa={phanMa}
            nhom={n}
            traLoi={traLoi}
            chon={chon}
            xemLai={xemLai}
            loiNghe={phan.loiNghe ?? {}}
          />
        </div>
      ))}
      {xemLai &&
        phan.nhom
          .flatMap((n) => n.cau)
          .filter((c) => c.lyDo)
          .map((c) => (
            <p key={c.so} className={`text-chu-mo m-0 ${CHU_NHO}`}>
              Câu {c.so}: {c.lyDo}
            </p>
          ))}
      {coCau && (
        <NutKiemTra
          xemLai={xemLai}
          setXemLai={setXemLai}
          datLai={() => setTraLoi({})}
          diem={cacCau.length ? [soDung, cacCau.length] : null}
        />
      )}
    </Muc>
  );
}

/** Thay chỗ trống "___" của câu bằng từ đã chọn (có pinyin); chưa chọn thì hiện ô trống. */
function amTietDien(c, tu) {
  const ds = amTiet(c);
  const vt = c.trung.indexOf("___");
  if (vt < 0) return ds;
  const chen = tu ? amTiet(tu) : [{ chu: "（　　）", pinyin: "" }];
  return [...ds.slice(0, vt), ...chen, ...ds.slice(vt + 3)];
}

/**
 * Chọn từ điền vào chỗ trống: bấm một câu (hoặc để máy tự nhảy tới ô trống kế tiếp),
 * bấm từ trong ô từ để điền; bấm "Kiểm tra" để chấm, sau đó hiện bản dịch.
 */
export function NhomDien({ nhom }) {
  const [dien, setDien] = useState({});
  const [dang, setDang] = useState(0);
  const [xemLai, setXemLai] = useState(false);
  const tuTheoChu = Object.fromEntries(nhom.tu.map((t) => [t.trung, t]));
  const soDung = nhom.cau.filter((c, i) => dien[i] === c.dapAn).length;

  function chenTu(t) {
    if (xemLai) return;
    const moi = { ...dien, [dang]: t.trung };
    setDien(moi);
    // Nhảy tới câu còn trống kế tiếp (vòng lại từ đầu nếu cần)
    const thuTu = nhom.cau.map((_, i) => (dang + 1 + i) % nhom.cau.length);
    const tiep = thuTu.find((i) => moi[i] == null);
    if (tiep != null) setDang(tiep);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="border-vien bg-nen-phu flex flex-wrap gap-2 rounded-[var(--bo-goc)] border p-3">
        {nhom.tu.map((t) => (
          <button
            key={t.trung}
            type="button"
            disabled={xemLai}
            onClick={() => chenTu(t)}
            className="border-vien bg-nen-noi enabled:hover:border-nhan rounded-[var(--bo-goc-nho)] border px-3 py-0.5 disabled:opacity-100"
          >
            <Cau c={t} />
          </button>
        ))}
      </div>
      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {nhom.cau.map((c, i) => {
          const dung = dien[i] === c.dapAn;
          const vien = xemLai
            ? dung
              ? "border-dung border-2"
              : "border-sai border-2"
            : dang === i
              ? "border-nhan bg-nhan-nhat border-2"
              : "border-vien";
          return (
            <li key={i} className={`bg-nen-noi flex flex-col gap-1 rounded-[var(--bo-goc)] border p-2 ${vien}`}>
              <div className="flex items-start gap-2">
                <span className="w-6 shrink-0 pt-2 font-bold tabular-nums">{i + 1}.</span>
                <button type="button" disabled={xemLai} onClick={() => setDang(i)} className="min-w-0 flex-1 text-left">
                  <ChuTrung amTiet={amTietDien(c, tuTheoChu[dien[i]])} />
                </button>
                {!xemLai && dien[i] != null && (
                  <button
                    type="button"
                    onClick={() => {
                      setDien((d) => ({ ...d, [i]: undefined }));
                      setDang(i);
                    }}
                    aria-label="Xoá từ đã điền"
                    className={`text-chu-mo shrink-0 px-2 pt-2 ${CHU_NHO}`}
                  >
                    Xoá
                  </button>
                )}
              </div>
              {xemLai && (
                <div className={`flex flex-col gap-1 pl-8 ${CHU_NHO}`}>
                  <p className={`m-0 font-bold ${dung ? "text-dung" : "text-sai"}`}>
                    {dung ? "✓ Đúng" : dien[i] == null ? "✗ Bỏ trống · đáp án: " : "✗ Chưa đúng · đáp án: "}
                    {!dung && <span lang="zh-CN" className="font-trung">{c.dapAn}</span>}
                  </p>
                  <p className="text-chu-mo m-0">{c.viet}</p>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <NutKiemTra
        xemLai={xemLai}
        setXemLai={setXemLai}
        datLai={() => {
          setDien({});
          setDang(0);
        }}
        diem={[soDung, nhom.cau.length]}
      />
    </div>
  );
}

function TraLoiMot({ c, so, bai }) {
  const [xem, setXem] = useState(false);
  return (
    <div className="border-vien flex flex-col gap-2 border-t pt-3 first:border-t-0 first:pt-0">
      <div className="flex gap-2">
        <span className="w-6 shrink-0 pt-2 font-bold tabular-nums">{so}.</span>
        <Cau c={c.hoi} />
      </div>
      {c.hinh && <Anh bai={bai} ten={c.hinh} className="max-h-56 w-full" />}
      {c.goiY && <p className={`text-chu-mo m-0 pl-8 ${CHU_NHO}`}>{c.goiY}</p>}
      <NutPhu onClick={() => setXem(!xem)}>{xem ? "Ẩn câu trả lời mẫu" : "Xem câu trả lời mẫu"}</NutPhu>
      {xem && (
        <div className="bg-nen-phu rounded-[var(--bo-goc-nho)] px-3 py-2">
          <Cau c={c.mau} />
          <p className={`text-chu-mo m-0 ${CHU_NHO}`}>{c.mau.viet}</p>
        </div>
      )}
    </div>
  );
}

/**
 * Nhóm câu chọn đáp án (luyện tập / luyện thêm, HSK 2): có thể kèm đoạn văn đọc hiểu.
 * Lựa chọn là câu tiếng Trung (có pinyin) hoặc chữ thường (nghĩa tiếng Việt, pinyin để chọn).
 * anPinyin: bài "chọn pinyin đúng" nên câu hỏi không hiện pinyin.
 * hinh / chung (sách bài tập): tranh hoặc câu A–F dùng chung cho cả nhóm, lựa chọn chỉ là chữ cái.
 */
function NhomChon({ l, bai }) {
  const [chon, setChon] = useState({});
  const [xemLai, setXemLai] = useState(false);
  const [dichDoan, setDichDoan] = useState(false);
  const soDung = l.cau.filter((c, i) => chon[i] === c.dapAn).length;
  const kieu = (c, i, ma) => {
    if (xemLai) {
      if (ma === c.dapAn) return "border-dung border-2";
      return chon[i] === ma ? "border-sai border-2" : "border-vien";
    }
    return chon[i] === ma ? "border-nhan bg-nhan-nhat border-2" : "border-vien";
  };
  return (
    <div className="flex flex-col gap-3">
      {l.doan?.length > 0 && (
        <div className="bg-nen-phu flex flex-col gap-2 rounded-[var(--bo-goc)] p-3">
          <div className="flex flex-wrap items-end gap-x-1">
            {l.doan.map((c, i) => (
              <Cau key={i} c={c} />
            ))}
          </div>
          {dichDoan && <p className={`text-chu-mo m-0 ${CHU_NHO}`}>{l.doan.map((c) => c.viet).join(" ")}</p>}
          <NutPhu onClick={() => setDichDoan(!dichDoan)}>{dichDoan ? "Ẩn bản dịch" : "Xem bản dịch đoạn văn"}</NutPhu>
        </div>
      )}
      {l.hinh?.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {l.hinh.map((ten, k) => (
            <figure key={ten} className="relative m-0">
              <Anh bai={bai} ten={ten} className="h-28 w-full object-contain" />
              <figcaption className="bg-nen-noi absolute top-1 left-1 rounded px-1.5 font-bold">
                {"ABCDEF"[k]}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      {l.chung?.length > 0 && (
        <ol className="bg-nen-phu m-0 flex list-none flex-col gap-1 rounded-[var(--bo-goc)] p-3">
          {l.chung.map((c, k) => (
            <li key={k} className="flex items-end gap-2">
              <span className="pb-0.5 font-bold">{"ABCDEF"[k]}</span>
              {/* danh sách lựa chọn: bỏ ghi chú biến điệu cho gọn, chữ cái thẳng hàng với câu */}
              <Cau c={{ ...c, ghiChuBienDieu: null }} />
            </li>
          ))}
        </ol>
      )}
      {l.cau.map((c, i) => (
        <div key={i} className="border-vien flex flex-col gap-2 border-t pt-3 first:border-t-0 first:pt-0">
          <div className="flex gap-2">
            <span className="w-6 shrink-0 pt-2 font-bold tabular-nums">{i + 1}.</span>
            {l.anPinyin ? (
              <span lang="zh-CN" className="font-trung pt-1 text-[length:1.5rem]">
                {c.hoi.trung}
              </span>
            ) : (
              <Cau c={c.hoi} />
            )}
          </div>
          <div className="flex flex-wrap gap-2 pl-8">
            {c.luaChon.map((x) => (
              <button
                key={x.ma}
                type="button"
                disabled={xemLai}
                onClick={() => setChon((t) => ({ ...t, [i]: x.ma }))}
                className={`bg-nen-noi flex items-end gap-1 rounded-[var(--bo-goc-nho)] border px-2 py-1 text-left disabled:opacity-100 ${kieu(c, i, x.ma)}`}
              >
                <span className="pb-0.5 font-bold">{x.ma}</span>
                {x.chu === x.ma ? null : x.trung ? (
                  <Cau c={{ ...x, ghiChuBienDieu: null }} />
                ) : /[㐀-鿿⺀-⿟]/.test(x.chu) ? (
                  // bộ phận chữ Hán (sách bài tập, phần viết): không có pinyin
                  <span lang="zh-CN" className="font-trung text-[length:1.5rem]">
                    {x.chu}
                  </span>
                ) : (
                  <span>{x.chu}</span>
                )}
              </button>
            ))}
          </div>
          {xemLai && c.viet && <p className={`text-chu-mo m-0 pl-8 ${CHU_NHO}`}>{c.viet}</p>}
        </div>
      ))}
      <NutKiemTra xemLai={xemLai} setXemLai={setXemLai} datLai={() => setChon({})} diem={[soDung, l.cau.length]} />
    </div>
  );
}

/** Một nhóm luyện tập bất kỳ loại, hiển thị theo đúng thứ tự (dùng cho phần Luyện thêm). */
function NhomLuyen({ l, bai }) {
  if (l.loai === "chon") return <NhomChon l={l} bai={bai} />;
  if (l.loai === "chon-tu-dien") return l.nhom.map((n, k) => <NhomDien key={k} nhom={n} />);
  if (l.loai === "tra-loi-tu-do")
    return (
      <>
        <p className={`text-chu-mo m-0 ${CHU_NHO}`}>Tự làm rồi bấm xem đáp án.</p>
        {l.cau.map((c, k) => (
          <TraLoiMot key={k} c={c} so={k + 1} bai={bai} />
        ))}
      </>
    );
  return null;
}

export function BuoiLuyenTapCap4({ bai }) {
  const bt = bai.baiTap ?? {};
  const luyen = bai.luyenTap ?? [];
  return (
    <div className="flex flex-col gap-4">
      {bt.nghe && <PhanBaiTapCap4 phanMa="nghe" ten="Sách bài tập: Nghe" phan={bt.nghe} />}
      {bt.doc && <PhanBaiTapCap4 phanMa="doc" ten="Sách bài tập: Đọc" phan={bt.doc} />}
      {bt.viet && <PhanBaiTapCap4 phanMa="viet" ten="Sách bài tập: Viết" phan={bt.viet} />}

      {luyen
        .filter((l) => l.loai === "chon-tu-dien")
        .map((l, i) => (
          <Muc key={`dien-${i}`} tieuDe="Chọn từ điền vào chỗ trống" phu={l.tieuDe}>
            {l.nhom.map((n, k) => (
              <NhomDien key={k} nhom={n} />
            ))}
          </Muc>
        ))}

      {luyen
        .filter((l) => l.loai === "tra-loi-tu-do")
        .map((l, i) => (
          <Muc key={`tl-${i}`} tieuDe="Trả lời câu hỏi" phu={`${l.tieuDe}. Tự trả lời thành tiếng rồi xem câu mẫu.`}>
            {l.cau.map((c, k) => (
              <TraLoiMot key={k} c={c} so={k + 1} bai={bai.bai} />
            ))}
          </Muc>
        ))}

      {luyen
        .filter((l) => l.loai === "chon")
        .map((l, i) => (
          <Muc key={`chon-${i}`} tieuDe="Chọn đáp án đúng" phu={l.tieuDe}>
            <NhomChon l={l} />
          </Muc>
        ))}

      {luyen
        .filter((l) => l.loai === "ke-lai")
        .map((l, i) => (
          <Muc key={`kl-${i}`} tieuDe="Kể lại" phu={`${l.tieuDe}. Nói tiếp từ câu mở đầu.`}>
            {l.cau.map((c, k) => (
              <div key={k} className="border-vien flex flex-col gap-1 border-t pt-3 first:border-t-0 first:pt-0">
                <p className={`text-chu-mo m-0 ${CHU_NHO}`}>{c.nhan}</p>
                <Cau c={c.cau} />
              </div>
            ))}
          </Muc>
        ))}

      {/* Sách bài tập 学练手册 (HSK 2, 18.87): đọc hiểu + viết của từng bài, giữ thứ tự của sách */}
      {bai.baiTapSach && (
        <>
          <h3 className="m-0 mt-2 text-[length:var(--co-chu-latin)] font-bold">Sách bài tập</h3>
          <p className={`text-chu-mo m-0 ${CHU_NHO}`}>
            Phần đọc và viết của sách bài tập đi kèm giáo trình. Nguồn: {bai.baiTapSach.nguon}.
          </p>
          {bai.baiTapSach.nhom.map((l, i) => (
            <Muc key={`sbt-${i}`} tieuDe={l.tieuDe}>
              <NhomLuyen l={l} bai={bai.bai} />
            </Muc>
          ))}
        </>
      )}

      {/* Luyện thêm (HSK 2): bài tập sách SayMei gắn theo điểm ngữ pháp, giữ thứ tự của sách */}
      {bai.luyenThem && (
        <>
          <h3 className="m-0 mt-2 text-[length:var(--co-chu-latin)] font-bold">Luyện thêm</h3>
          <p className={`text-chu-mo m-0 ${CHU_NHO}`}>Bài tập thêm theo ngữ pháp của bài. Nguồn: {bai.luyenThem.nguon}.</p>
          {bai.luyenThem.nhom.map((l, i) => (
            <Muc key={`them-${i}`} tieuDe={l.tieuDe}>
              <NhomLuyen l={l} bai={bai.bai} />
            </Muc>
          ))}
        </>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   BUỔI 6 · ÔN TẬP
   --------------------------------------------------------------------------- */
export function BuoiOnTapCap4({ bai }) {
  const mo = bai.moRong;
  return (
    <div className="flex flex-col gap-4">
      <KiemTraNhanh bai={bai} />

      {mo && (
        <Muc tieuDe={`Mở rộng từ: chữ ${mo.chu}`} phu="Các từ cùng có chữ này">
          <div className="flex items-center gap-4">
            <Cau c={mo.chuCoPinyin} co="the" />
            <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
              {mo.tu.map((t) => (
                <li key={t.trung} className="flex items-center gap-1">
                  <Cau c={t} />
                  <NutLoa noiDung={t.trung} anKhiChuaCoAm co={32} />
                </li>
              ))}
            </ul>
          </div>
          {mo.viDu.map((v) => (
            <div key={v.trung}>
              <Cau c={v} />
              <p className={`text-chu-mo m-0 ${CHU_NHO}`}>{v.viet}</p>
            </div>
          ))}
          {mo.baiTap && (
            <>
              <p className="m-0 font-bold">Bài tập: chọn từ điền</p>
              <NhomDien nhom={mo.baiTap} />
            </>
          )}
        </Muc>
      )}

      {bai.vanDung && (
        <Muc tieuDe={`Vận dụng: ${bai.vanDung.tieuDe}`} phu="Tự nói thành tiếng, thay bằng thông tin của bạn">
          {bai.vanDung.viDu.map((v, i) => (
            <div key={i}>
              <Cau c={v} />
              <p className={`text-chu-mo m-0 ${CHU_NHO}`}>{v.viet}</p>
            </div>
          ))}
          {bai.vanDung.cauTruc?.length > 0 && (
            <>
              <p className="m-0 font-bold">Mẫu câu gợi ý</p>
              {bai.vanDung.cauTruc.map((v) => (
                <div key={v.trung}>
                  <Cau c={v} />
                  <p className={`text-chu-mo m-0 ${CHU_NHO}`}>{v.viet}</p>
                </div>
              ))}
            </>
          )}
        </Muc>
      )}

      {bai.cumTu?.length > 0 && (
        <Muc tieuDe="Từ hay đi cùng nhau" phu="Học cả cụm để nói tự nhiên hơn">
          {bai.cumTu.map((c) => (
            <div key={c.trung} className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Cau c={c} />
              <span className={CHU_NHO}>
                <VanBanPha noiDung={c.viet} />
              </span>
            </div>
          ))}
        </Muc>
      )}

      {bai.vanHoa && (
        <Muc tieuDe={`Văn hoá: ${bai.vanHoa.tieuDe.viet}`} phu={bai.vanHoa.tieuDe.trung}>
          <p className="m-0 leading-relaxed">
            <VanBanPha noiDung={bai.vanHoa.noiDung} />
          </p>
          {bai.vanHoa.cau.map((c) => (
            <Cau key={c.trung} c={c} />
          ))}
        </Muc>
      )}
    </div>
  );
}
