/* =============================================================================
   TAB BÀI HỌC — GIÁO TRÌNH TIẾNG TRUNG CƠ BẢN (chép từ nhat/TabBaiHoc.jsx của Riyi Nihongo,
   quyết định 2.2, 3.2, 7.70; áp dụng cho khoá này ở 18.95, 18.96 mục 7)
   =============================================================================
   Danh sách bài theo cấp (Pinyin, HSK 1 15 bài, HSK 2 15 bài, HSK 3 18 bài, HSK 4 20 bài,
   HSK 5 80 bài, HSK 6 90 bài) → bấm vào một bài để xem trang bài. HSK 5, 6 chỉ có hai mục Từ vựng
   và Chữ Hán (18.99). Trang bài của HSK 1–4 hiện NỘI DUNG BÀI HIỆN CÓ, xếp thành các mục:
     Mục tiêu (đầu trang) · Từ vựng · Ngữ pháp · (Chữ Hán) · Hội thoại / Bài khoá · Phát âm
     (HSK 1) · Bài tập (sách bài tập, luyện thêm) · Đọc hiểu · Ôn & văn hoá
   Nội dung từng mục dùng lại thành phần cũ của khoá (hoc-ngay/noiDungBaiCu.jsx); không có thanh
   6 buổi và nút "Hoàn thành buổi" nữa. Nút "Học bằng thẻ" ở mục Từ vựng, ô "Luyện tập bài này"
   mở hoc-ngay/LuyenMotBai.jsx (luyện tự do, kết quả không lưu).
   Khoá Pinyin: danh sách 2 bài, mỗi bài mở màn Bài 0 (co-ban/BaiKhong.jsx) kèm trò chơi
   nghe chọn thanh.
   Xem ở đây không tính tiến độ; tiến độ đi theo Học tập hằng ngày.
   ============================================================================= */

import { useMemo, useRef, useState } from "react";

import BaiKhong, { LuyenThemThanh } from "../co-ban/BaiKhong.jsx";
import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import VanBanPha from "../thanh-phan/VanBanPha.jsx";
import { useLopLichSu } from "../thanh-phan/lichSu.js";
import { kieu } from "../luyen-tap/tienIch.js";
import { useNguoiDung } from "../nguoi-dung/NguoiDung.jsx";
import CauTracNghiem from "./CauTracNghiem.jsx";
import ChuHanCoPinyin from "./ChuHanCoPinyin.jsx";
import { ChonCap, DangTai, LoiTai, TieuDeTab, useCapDangHoc, useTaiDuLieu } from "./chung.jsx";
import { OLuaChon } from "./giaoDien.jsx";
import { capCuaBai, cauDocHieu, chuCuaBai, soBaiHien } from "./hocNgay.js";
import LuyenMotBai from "./LuyenMotBai.jsx";
import { cacBaiPinyin } from "./baiPinyin.js";
import { ChiTietChu, OChuHan, PhanTuVung } from "./noiDungBai.jsx";
import { NoiDungMuc, coGiaoTrinh, mucCuaCap, soCapHsk, useBaiCu } from "./noiDungBaiCu.jsx";
import TheGhiNho from "./TheGhiNho.jsx";
import { TAI_CHU_HAN, TAI_DOC, TAI_GIAO_TRINH, hamTaiBai, taiPinyinKhoa } from "./taiHocNgay.js";

const MO_TA_CAP = {
  HSK1: "15 bài (bài 1–15) từ con số 0 đến trình độ HSK 1. Mỗi bài có bài khoá có âm thanh, từ vựng, ngữ pháp, chữ Hán và bài tập.",
  HSK2: "15 bài (bài 16–30) lên trình độ HSK 2. Mỗi bài có bài khoá, từ vựng, ngữ pháp, chữ Hán, sách bài tập và luyện thêm.",
  HSK3: "18 bài (bài 31–48) lên trình độ HSK 3. Mỗi bài có bài khoá, từ vựng, ngữ pháp, chữ Hán và bài tập.",
  HSK4: "20 bài (bài 49–68) lên trình độ HSK 4. Mỗi bài có bài khoá có âm thanh, từ vựng, ngữ pháp, chữ Hán và bài tập.",
  HSK5: "80 bài (bài 69–148) lên trình độ HSK 5. Mỗi bài 20 từ theo chủ đề, có chữ Hán và câu ví dụ.",
  HSK6: "90 bài (bài 149–238) lên trình độ HSK 6. Mỗi bài 20 từ theo chủ đề, có chữ Hán và câu ví dụ.",
};

export default function TabBaiHoc() {
  const [cap, doiCap] = useCapDangHoc();
  // Khoá Pinyin (Bài 0) có màn riêng
  if (cap === "PINYIN") return <TabBaiPinyin doiCap={doiCap} />;
  return <TabGiaoTrinh cap={cap} doiCap={doiCap} />;
}

/** "xong" | "dang" | null: trạng thái bài `so` theo tiến độ học hằng ngày của tài khoản. */
function trangThaiBai(nd, so) {
  const hn = nd.coBan.hocNgay;
  if (!nd.daDangNhap || !hn || capCuaBai(hn.bai) === "PINYIN") return null; // chưa đăng nhập, hoặc đang ở khoá Pinyin
  if (so < hn.bai) return "xong";
  if (so === hn.bai) return hn.xong ? "xong" : "dang";
  return null;
}

/** Một dòng của danh sách bài: số bài (hoặc dấu tích), tên bài tiếng Trung có pinyin, nghĩa Việt. */
function DongBai({ so, tieuDe, tieuDeViet, tt, onClick, soHien }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-label={tt === "xong" ? `Bài ${soHien}, đã xong` : tt === "dang" ? `Bài ${soHien}, đang học` : undefined}
        className={`bg-nen-noi active:bg-nhan-nhat relative flex w-full items-center gap-3 rounded-[var(--bo-goc)] px-4 py-3 text-left shadow-[0_1px_3px_var(--bong)] ${
          tt === "dang" ? "border-nhan border-2" : "border-vien border"
        }`}
      >
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[length:var(--co-chu-latin)] font-extrabold tabular-nums ${
            tt === "xong" ? "bg-logo-xanh text-chu-tren-logo" : "bg-nhan-nhat text-nhan-chu"
          }`}
        >
          {tt === "xong" ? <BieuTuong ten="dau-dung" co={20} className="stroke-[3]" /> : soHien}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          {tieuDe}
          <span className="text-chu-mo text-[length:var(--co-chu-latin-nho)] leading-snug">{tieuDeViet}</span>
        </span>
        {tt === "dang" && (
          <span className="bg-nhan-nhat text-nhan-chu shrink-0 rounded-[var(--bo-goc-tron)] px-2.5 py-0.5 text-[0.75rem] font-bold whitespace-nowrap">
            Đang học
          </span>
        )}
        <BieuTuong ten="sau" className="text-chu-mo shrink-0" />
      </button>
    </li>
  );
}

function TabGiaoTrinh({ cap, doiCap }) {
  const nd = useNguoiDung();
  const { du, loi } = useTaiDuLieu(TAI_GIAO_TRINH[cap]);
  const [soBai, setSoBai] = useState(null);
  // Nút Back của điện thoại: đóng bài đang xem, về danh sách bài (7.26)
  useLopLichSu(soBai !== null, () => setSoBai(null));

  if (loi) return <LoiTai ten="giáo trình" />;
  if (!du) return <DangTai ten="giáo trình" />;

  const bai = du.cap === cap ? du.baiHoc.find((b) => b.so === soBai) : null;
  if (bai) {
    const sau = du.baiHoc.find((b) => b.so === soBai + 1);
    return (
      <ChiTietBaiDay
        key={bai.so}
        cap={cap}
        baiGon={bai}
        quayLai={() => setSoBai(null)}
        baiSau={sau}
        moBai={(so) => {
          setSoBai(so);
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <TieuDeTab tieuDe="Bài học" moTa={MO_TA_CAP[cap]} />
      <ChonCap
        cap={cap}
        doi={(c) => {
          setSoBai(null);
          doiCap(c);
        }}
      />
      <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
        {du.baiHoc.map((b) => (
          <DongBai
            key={b.so}
            so={b.so}
            soHien={soBaiHien(b.so)}
            // Trạng thái theo lộ trình học hằng ngày: chỉ người đã đăng nhập có. Bài trước bài
            // đang học = đã xong; bài đang học có viền xanh.
            tt={trangThaiBai(nd, b.so)}
            tieuDe={<ChuHanCoPinyin chu={b.tieuDe.trung} pinyin={b.tieuDe.pinyin} coRieng="1.125rem" className="font-bold" />}
            tieuDeViet={b.tieuDeViet}
            onClick={() => {
              setSoBai(b.so);
              window.scrollTo(0, 0);
            }}
          />
        ))}
      </ol>
    </section>
  );
}

/* -----------------------------------------------------------------------------
   KHOÁ PINYIN: danh sách 2 bài → một bài (xem lại, luyện thêm). Xem ở đây không tính tiến độ;
   tiến độ đi theo Học tập hằng ngày.
   ----------------------------------------------------------------------------- */
function TabBaiPinyin({ doiCap }) {
  const { du, loi } = useTaiDuLieu(taiPinyinKhoa);
  const [so, setSo] = useState(null);
  useLopLichSu(so !== null, () => setSo(null));
  const cacBai = useMemo(() => (du ? cacBaiPinyin(du) : []), [du]);
  if (loi) return <LoiTai ten="bài Pinyin" />;
  if (!du) return <DangTai ten="bài Pinyin" />;

  const bai = cacBai.find((b) => b.so === so);
  if (bai) {
    const sau = cacBai.find((b) => b.so === so + 1);
    return (
      <section className="flex flex-col gap-4">
        <div>
          <button type="button" onClick={() => setSo(null)} className={kieu.nutPhu}>
            <BieuTuong ten="quay-lai" co={16} />
            Danh sách bài
          </button>
        </div>
        <div className={kieu.khung}>
          <p className={kieu.nhanTieuDe}>Pinyin · Bài {bai.soHien}</p>
          <p className="m-0 text-[length:1.5rem] font-bold">{bai.tieuDe}</p>
          <p className="text-nhan-chu m-0 text-[length:var(--co-chu-latin)] font-bold">{bai.tieuDeViet}</p>
        </div>
        <BaiKhong key={bai.so} bai={bai.du} buoi={bai.buoi} />
        {/* Bài 1 đã có trò chơi nghe chọn thanh ngay trong bài; bài 2 thì thêm ở đây */}
        {bai.buoi !== 1 && <LuyenThemThanh bai={bai.du} />}
        {sau && (
          <button
            type="button"
            className={`${kieu.nutChinh} mt-2`}
            onClick={() => {
              setSo(sau.so);
              window.scrollTo(0, 0);
            }}
          >
            Bài {sau.soHien}: {sau.tieuDeViet}
            <BieuTuong ten="sau" co={18} />
          </button>
        )}
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <TieuDeTab
        tieuDe="Bài học"
        moTa="2 bài cho người mới bắt đầu: thanh điệu, và pinyin (âm đầu, vần). Học xong thì sang HSK 1."
      />
      <ChonCap cap="PINYIN" doi={doiCap} />
      <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
        {cacBai.map((b) => (
          <DongBai
            key={b.so}
            so={b.so}
            soHien={b.soHien}
            tt={null}
            tieuDe={<span className="font-bold">{b.tieuDe}</span>}
            tieuDeViet={b.tieuDeViet}
            onClick={() => {
              setSo(b.so);
              window.scrollTo(0, 0);
            }}
          />
        ))}
      </ol>
    </section>
  );
}

/* -----------------------------------------------------------------------------
   CHI TIẾT MỘT BÀI
   ----------------------------------------------------------------------------- */

/**
 * Tải bản đầy đủ của bài (có mục tiêu, từ vựng có câu ví dụ) rồi mới hiện trang bài. Cấp có
 * giáo trình thì tải thêm bài cũ (co-ban/) để hiện bài khoá, bài tập sách.
 */
function ChiTietBaiDay({ cap, baiGon, ...props }) {
  const Tai = coGiaoTrinh(cap) ? TaiBaiGiaoTrinh : TaiBaiTuVung;
  return <Tai cap={cap} baiGon={baiGon} {...props} />;
}

function TaiBaiGiaoTrinh({ cap, baiGon, ...props }) {
  const day = useTaiDuLieu(hamTaiBai(cap, baiGon.so));
  const capSo = soCapHsk(cap);
  const cu = useBaiCu(capSo, baiGon.baiTrongCap);
  if (day.loi || cu.loi) return <LoiTai ten="bài học" />;
  if (!day.du || !cu.bai) return <DangTai ten="bài học" />;
  return <ChiTietBai cap={cap} capSo={capSo} bai={day.du} baiCu={cu.bai} hanViet={cu.hanViet} {...props} />;
}

/** HSK 5, 6 (quyết định 18.99): bài chỉ có từ vựng và chữ Hán. */
function TaiBaiTuVung({ cap, baiGon, ...props }) {
  const day = useTaiDuLieu(hamTaiBai(cap, baiGon.so));
  const chu = useTaiDuLieu(TAI_CHU_HAN[cap]);
  if (day.loi || chu.loi) return <LoiTai ten="bài học" />;
  if (!day.du || !chu.du) return <DangTai ten="bài học" />;
  return <ChiTietBai cap={cap} bai={day.du} chu={chuCuaBai(day.du, chu.du.danhSach)} {...props} />;
}

const MUC_TU_VUNG = [
  { ma: "tu", ten: "Từ vựng" },
  { ma: "ch", ten: "Chữ Hán" },
];

/** Mục Chữ Hán của bài HSK 5, 6: lưới chữ, bấm một chữ xem chi tiết và tập viết. */
function PhanChuHan({ chu }) {
  const [mo, setMo] = useState(null);
  useLopLichSu(mo !== null, () => setMo(null));
  const i = chu.findIndex((k) => k.chu === mo);
  if (i >= 0) {
    return <ChiTietChu key={mo} k={chu[i]} sau={chu[i + 1]} moChu={setMo} quayLai={() => setMo(null)} />;
  }
  if (!chu.length) return <p className={kieu.chuNho}>Bài này không có chữ Hán mới của cấp.</p>;
  return (
    <ul className="m-0 grid list-none grid-cols-4 gap-2 p-0 sm:grid-cols-5">
      {chu.map((k) => (
        <li key={k.chu}>
          <OChuHan k={k} onClick={() => setMo(k.chu)} />
        </li>
      ))}
    </ul>
  );
}

/**
 * Mục Đọc hiểu của trang bài: các đoạn đọc hiểu của bài này, bấm đáp án là chấm ngay, có giải
 * thích. Bài nào, cấp nào cũng làm được; kết quả không lưu.
 */
function PhanDocHieu({ cap, soBai }) {
  const dh = useTaiDuLieu(TAI_DOC[cap]);
  if (dh.loi) return <LoiTai ten="bài đọc hiểu" />;
  if (!dh.du) return <DangTai ten="bài đọc hiểu" />;
  const cau = cauDocHieu(dh.du.mondai.filter((m) => m.bai === soBai));
  if (!cau.length) return <p className={kieu.chuNho}>Bài này chưa có bài đọc hiểu.</p>;
  return (
    <div className="flex flex-col gap-4">
      <p className={kieu.chuNho}>Bấm vào đáp án bạn chọn, app chấm ngay. Kết quả không lưu. Có {cau.length} câu.</p>
      {cau.map((c) => (
        <CauTracNghiem key={c.id} cau={c} nhan={c.nhan} />
      ))}
    </div>
  );
}

/** `baiCu` = bài giáo trình (HSK 1–4); `chu` = chữ Hán của bài (HSK 5, 6, không có baiCu). */
function ChiTietBai({ cap, capSo, bai, baiCu, hanViet, chu, quayLai, baiSau, moBai }) {
  const cacMuc = useMemo(() => (baiCu ? mucCuaCap(capSo) : MUC_TU_VUNG), [baiCu, capSo]);
  const [muc, setMuc] = useState("tu");
  const moc = useRef(null);
  // Học từ vựng bằng thẻ (quyết định 7.54)
  const [hocThe, setHocThe] = useState(false);
  // Luyện tập bài này (quyết định 7.70): luyện tự do, kết quả không lưu
  const [dangLuyen, setDangLuyen] = useState(false);
  useLopLichSu(dangLuyen, () => setDangLuyen(false));
  if (dangLuyen) {
    return (
      <LuyenMotBai
        cap={cap}
        soBai={bai.so}
        quayLai={() => setDangLuyen(false)}
        nhanQuayLai={`Bài ${soBaiHien(bai.so)}`}
      />
    );
  }
  // Hàng chọn mục được ghim khi cuộn (7.36). Đổi mục lúc đang cuộn sâu thì đưa đầu mục mới lên
  // ngay dưới hàng đó, không bắt cuộn ngược lên.
  const chonMuc = (ma) => {
    setMuc(ma);
    setHocThe(false);
    const o = moc.current;
    if (o && o.getBoundingClientRect().top < 80) o.scrollIntoView({ block: "start" });
  };
  return (
    <section className="flex flex-col gap-4">
      <div>
        <button type="button" onClick={quayLai} className={kieu.nutPhu}>
          <BieuTuong ten="quay-lai" co={16} />
          Danh sách bài
        </button>
      </div>

      <div className={kieu.khung}>
        <p className={kieu.nhanTieuDe}>Bài {soBaiHien(bai.so)}</p>
        <ChuHanCoPinyin chu={bai.tieuDe.trung} pinyin={bai.tieuDe.pinyin} coRieng="1.5rem" className="font-bold" />
        <p className="text-nhan-chu m-0 text-[length:var(--co-chu-latin)] font-bold">{bai.tieuDeViet}</p>
        {bai.mucTieu?.length > 0 && (
          <>
            <p className={`${kieu.nhanTieuDe} mt-2`}>Mục tiêu</p>
            <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-[length:var(--co-chu-latin-nho)] leading-relaxed">
              {bai.mucTieu.map((m) => (
                <li key={m}>
                  <VanBanPha noiDung={m} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <OLuaChon
        bieuTuong="luyen-tap"
        tieuDe="Luyện tập bài này"
        moTa={
          baiCu
            ? "Từ vựng, ngữ pháp, chữ Hán, nghe, đọc và tập viết chữ Hán. Kết quả không lưu."
            : "Từ vựng, chữ Hán, đọc câu ví dụ và tập viết chữ Hán. Kết quả không lưu."
        }
        onClick={() => {
          setDangLuyen(true);
          window.scrollTo(0, 0);
        }}
      />

      {/* Chọn mục của bài */}
      <div
        ref={moc}
        className="-mb-4"
        style={{ scrollMarginTop: "calc(var(--cao-thanh-dau) + env(safe-area-inset-top))" }}
        aria-hidden="true"
      />
      {/* Thanh trượt ngang (quyết định 7.98c): chữ không bị chật trên màn hẹp */}
      <div
        className="bg-nen thanh-truot-ngang sticky z-20 -mx-5 flex gap-1.5 overflow-x-auto px-5 py-2"
        style={{ top: "calc(var(--cao-thanh-dau) + env(safe-area-inset-top))" }}
        role="tablist"
        aria-label="Các mục của bài"
      >
        {cacMuc.map((m) => (
          <button
            key={m.ma}
            type="button"
            role="tab"
            aria-selected={muc === m.ma}
            onClick={() => chonMuc(m.ma)}
            className={`shrink-0 rounded-[var(--bo-goc-tron)] border px-4 py-2 text-[length:var(--co-chu-latin-nho)] font-bold whitespace-nowrap ${
              muc === m.ma ? "border-nhan bg-nhan-nhat text-nhan-chu" : "border-vien"
            }`}
          >
            {m.ten}
          </button>
        ))}
      </div>

      {muc === "tu" &&
        (hocThe ? (
          <TheGhiNho tuVung={bai.tuVung} dong={() => setHocThe(false)} />
        ) : (
          <>
            <div className="flex items-center gap-2">
              <p className={`${kieu.chuNho} flex-1`}>{bai.tuVung.length} từ để học bằng thẻ lật.</p>
              <button type="button" className={kieu.nutPhu} onClick={() => setHocThe(true)}>
                <BieuTuong ten="the-ghi-nho" co={16} />
                Học bằng thẻ
              </button>
            </div>
            {baiCu ? (
              <NoiDungMuc capSo={capSo} bai={baiCu} hanViet={hanViet} muc="tu" />
            ) : (
              <PhanTuVung tuVung={bai.tuVung} />
            )}
          </>
        ))}
      {!baiCu ? (
        muc === "ch" && <PhanChuHan key={bai.so} chu={chu} />
      ) : muc === "dh" ? (
        <PhanDocHieu key={bai.so} cap={cap} soBai={bai.so} />
      ) : (
        muc !== "tu" && <NoiDungMuc key={`${bai.so}-${muc}`} capSo={capSo} bai={baiCu} hanViet={hanViet} muc={muc} />
      )}

      {baiSau && (
        <button type="button" onClick={() => moBai(baiSau.so)} className={`${kieu.nutChinh} mt-2`}>
          Bài {soBaiHien(baiSau.so)}: {baiSau.tieuDeViet}
          <BieuTuong ten="sau" co={18} />
        </button>
      )}
    </section>
  );
}
