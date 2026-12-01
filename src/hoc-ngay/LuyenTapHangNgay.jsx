/* =============================================================================
   LUYỆN TẬP HẰNG NGÀY (khoá Tiếng Trung cơ bản; chép từ Riyi Nihongo, quyết định 6.1)
   =============================================================================
   Năm phần, câu hỏi tạo từ BÀI HÔM NAY (hoc-ngay/hocNgay.js, cauLuyenTap):
     Từ vựng (30 câu: chọn nghĩa, chọn từ, chọn pinyin, quyết định 7.61),
     Ngữ pháp (15 câu: bài tập của bài, thiếu thì ôn bài trước cùng cấp, 7.62),
     Chữ Hán (20 câu: chọn pinyin, chọn chữ gần giống nhau, 7.61),
     Luyện nghe (bài nghe của sách, nghe file âm thanh rồi chọn đáp án; chỉ HSK 1, 2, 4),
     Luyện đọc (câu bài khoá, chọn nghĩa; hoặc bài đọc hiểu có đoạn văn nếu bài có).
   Số câu từng phần: CHIA_CAU trong hocNgay.js (tv 26 / np 11 / kj 16 / doc 6, vì 4 câu mỗi phần
   Từ vựng / Ngữ pháp / Chữ Hán chuyển sang câu kiểm tra của phần Học).
   Màn Luyện tập ẨN pinyin trên đề và đáp án (lớp CSS khong-furigana, như Nihongo ẩn furigana,
   7.59), trừ HSK 1 như N5 (7.94); phần giải thích sau khi trả lời luôn có pinyin.
   % = số câu đã làm ĐÚNG / tổng số câu. Chỉ làm đúng mới được tính.
   Bài không có câu nghe thì không có phần Luyện nghe. Khách: làm được, không %.
   Dẫn đường (quyết định 7.29): phần đánh số, nút "Bắt đầu luyện tập" / "Luyện
   tiếp" mở phần chưa xong đầu tiên, xong một phần thì có nút sang phần sau.
   ============================================================================= */

import { useMemo, useState } from "react";

import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import { useCuonLenDau, useLopLichSu } from "../thanh-phan/lichSu.js";
import { kieu } from "../luyen-tap/tienIch.js";
import CauTracNghiem from "./CauTracNghiem.jsx";
import ChuHanCoPinyin from "./ChuHanCoPinyin.jsx";
import { ChucMung, NutQuayLai, OLuaChon, ThanhPhanTram } from "./giaoDien.jsx";
import { useNguoiDung } from "../nguoi-dung/NguoiDung.jsx";
import { PHAN_LUYEN, cauLuyenTap, gioiHanCau, soBaiHien, tachCauHoc } from "./hocNgay.js";
import { maOnCuaCau } from "./lichOn.js";

const PHAN = {
  tv: { ten: "Từ vựng", moTa: "Chọn nghĩa, chọn từ, chọn pinyin", bieuTuong: "tu-vung" },
  np: { ten: "Ngữ pháp", moTa: "Bài tập trắc nghiệm của bài", bieuTuong: "ngu-phap" },
  kj: { ten: "Chữ Hán", moTa: "Chọn pinyin, chọn chữ đúng", bieuTuong: "chu-han" },
  nghe: { ten: "Luyện nghe", moTa: "Nghe hội thoại, chọn đáp án", bieuTuong: "nghe" },
  doc: { ten: "Luyện đọc", moTa: "Đọc câu của bài khoá, chọn nghĩa", bieuTuong: "chon-nghia" },
};

/** Câu hỏi theo phần (số câu mỗi phần: CHIA_CAU, quyết định 7.61). Bỏ phần không có câu nào. */
export function useCauLuyenTap(du) {
  const tatCa = useMemo(
    () =>
      cauLuyenTap(
        du.bai,
        du.noiDung,
        du.tuCapDo,
        du.chuCapDo,
        du.cauHoiThoaiCapDo,
        du.chuGanGiong,
        du.cacBaiCap,
        du.docHieuBai,
        du.ngheBai,
        du.cacBaiCapTruoc,
      ),
    [
      du.bai,
      du.noiDung,
      du.tuCapDo,
      du.chuCapDo,
      du.cauHoiThoaiCapDo,
      du.chuGanGiong,
      du.cacBaiCap,
      du.docHieuBai,
      du.ngheBai,
      du.cacBaiCapTruoc,
    ],
  );
  // 4 câu mỗi phần Từ vựng / Ngữ pháp / Chữ Hán chuyển sang câu kiểm tra của phần Học (7.87)
  const tach = useMemo(() => tachCauHoc(tatCa), [tatCa]);
  const cacPhan = PHAN_LUYEN.filter((p) => tach.luyen[p].length > 0);
  const khoaPhan = cacPhan.join(",");
  const cau = useMemo(
    () => gioiHanCau(tach.luyen, khoaPhan ? khoaPhan.split(",") : [], `gioi-han-${du.bai.so}`),
    [tach, khoaPhan, du.bai.so],
  );
  return { cau, cacPhan, cauHoc: tach.hoc };
}

/** Dòng mô tả của một phần: phần Đọc đổi theo loại câu bài đang có. */
function moTaPhan(p, du) {
  if (p === "doc") {
    if (du.docHieuBai?.some((m) => m.doanVan?.length)) return "Đọc đoạn văn, trả lời câu hỏi";
    // Bài chưa có bài khoá (HSK 5, 6): câu đọc là câu ví dụ của từ
    if (!du.bai.hoiThoai?.length) return "Đọc câu ví dụ, chọn nghĩa";
  }
  return PHAN[p].moTa;
}

/** Pinyin khi làm bài Luyện tập: chỉ HSK 1 có (như N5 có furigana, quyết định 7.94). */
export function lopPinyin(cap) {
  return cap === "HSK1" ? "" : "khong-furigana";
}

/** % Luyện tập: câu đã đúng (còn nằm trong bộ câu hiện tại) / tổng số câu. */
export function phanTramLuyen(luyen, cau, cacPhan) {
  let dung = 0;
  let tong = 0;
  for (const p of cacPhan) {
    const ids = new Set(luyen[p] ?? []);
    tong += cau[p].length;
    dung += cau[p].filter((c) => ids.has(c.id)).length;
  }
  return { dung, tong, phanTram: tong ? (dung / tong) * 100 : 0 };
}

/**
 * `tuDo` = luyện tự do một bài bất kỳ từ tab Bài học (quyết định 7.66, 7.70): kết quả
 * chỉ nhớ trong phiên, không hỏi lại khi thoát, không chúc mừng "xong bài hôm nay".
 * `dau` / `them` = mục thêm đầu / cuối danh sách phần (LuyenMotBai.jsx gắn nút về
 * bài và Tập viết chữ Hán); không hiện khi đang làm một phần.
 */
export default function LuyenTapHangNgay({
  du,
  khach,
  luyen,
  ghiDung,
  veTrangChu,
  tuDo = false,
  dau = null,
  them = null,
}) {
  const [phan, setPhan] = useState(null);
  const { cau, cacPhan } = useCauLuyenTap(du);
  const tong = phanTramLuyen(luyen, cau, cacPhan);
  // Luyện tập là phần làm thêm nên không hỏi lại khi thoát (quyết định 7.89); tiến độ của
  // khách cũng được nhớ trên máy (7.106, mục 4a) nên không còn hộp thoại riêng cho khách
  const lop = lopPinyin(du.cap);
  // Nút Back của điện thoại: đang làm một phần thì về danh sách phần (7.26)
  useLopLichSu(phan !== null, () => setPhan(null));
  useCuonLenDau(phan);

  const soDung = (p) => {
    const ids = new Set(luyen[p] ?? []);
    return cau[p].filter((c) => ids.has(c.id)).length;
  };
  const conLai = cacPhan.filter((p) => soDung(p) < cau[p].length);

  if (phan) {
    const i = cacPhan.indexOf(phan);
    const sau = conLai.find((p) => cacPhan.indexOf(p) > i) ?? conLai.find((p) => p !== phan) ?? null;
    return (
      <ChayPhan
        key={phan}
        ten={PHAN[phan].ten}
        nhom={phan}
        cacCau={cau[phan]}
        daDung={luyen[phan] ?? []}
        ghiDung={(id) => ghiDung(phan, id)}
        quayLai={() => setPhan(null)}
        sau={sau && { ten: PHAN[sau].ten, mo: () => setPhan(sau) }}
        veTrangChu={veTrangChu}
        tuDo={tuDo}
        lop={lop}
        cap={du.cap}
      />
    );
  }

  return (
    <section className={`${lop} flex flex-col gap-4`}>
      {dau}
      <div className={kieu.khung}>
        <p className={kieu.nhanTieuDe}>
          {tuDo ? "Luyện tập" : "Luyện thêm"} · Bài {soBaiHien(du.bai.so)}
        </p>
        {/* Tiếng Trung trước, tiếng Việt sau, như trang Học (quyết định 7.32) */}
        <ChuHanCoPinyin chu={du.bai.tieuDe.trung} pinyin={du.bai.tieuDe.pinyin} coRieng="1.375rem" className="font-bold" />
        <p className="text-nhan-chu m-0 text-[length:var(--co-chu-latin)] font-bold">{du.bai.tieuDeViet}</p>
        {/* Khách: nhắc đăng nhập chỉ còn ở dải trên cùng (quyết định 7.20) */}
        {!khach && (
          <>
            <ThanhPhanTram phanTram={tong.phanTram} nhan="Đã làm đúng" />
            <p className={kieu.chuNho}>
              Đã làm đúng {tong.dung}/{tong.tong} câu.{" "}
              {tuDo
                ? "Luyện tự do: kết quả không lưu, không tính vào Luyện tập hằng ngày."
                : "Chỉ câu làm đúng mới được tính."}
            </p>
          </>
        )}
        {/* Phần làm thêm, không bắt buộc để sang bài mới (quyết định 7.89) */}
        {!tuDo && (
          <p className={kieu.chuNho}>
            Đây là phần làm thêm, không bắt buộc để sang bài mới. Làm thêm giúp bạn nhớ bài lâu hơn.
          </p>
        )}
        {conLai.length > 0 && (
          <button type="button" className={`${kieu.nutChinh} mt-1`} onClick={() => setPhan(conLai[0])}>
            {conLai.length === cacPhan.length ? "Bắt đầu luyện tập" : `Luyện tiếp: ${PHAN[conLai[0]].ten}`}
            <BieuTuong ten="sau" co={18} />
          </button>
        )}
      </div>
      {!tuDo && conLai.length === 0 && cacPhan.length > 0 && <XongLuyen veTrangChu={veTrangChu} />}
      {cacPhan.map((p, i) => {
        const dung = soDung(p);
        return (
          <OLuaChon
            key={p}
            bieuTuong={PHAN[p].bieuTuong}
            tieuDe={`${i + 1}. ${PHAN[p].ten}`}
            moTa={`${moTaPhan(p, du)} · ${khach ? `${cau[p].length} câu` : `đúng ${dung}/${cau[p].length}`}`}
            daXong={!khach && dung === cau[p].length}
            onClick={() => setPhan(p)}
          />
        );
      })}
      {them}
    </section>
  );
}

/**
 * Làm lần lượt các câu CHƯA làm đúng của một phần. Hết lượt thì báo kết quả;
 * còn câu sai thì cho làm tiếp các câu đó. Đã đúng hết thì cho ôn lại cả phần
 * (lần ôn không đổi tiến độ).
 */
function ChayPhan({ ten, nhom, cacCau, daDung, ghiDung, quayLai, sau, veTrangChu, tuDo, lop, cap }) {
  const { coBan } = useNguoiDung();
  const tenKhu = tuDo ? "Các phần của bài" : "Luyện thêm";
  const conLai = () => {
    const ids = new Set(daDung);
    return cacCau.filter((c) => !ids.has(c.id));
  };
  const [luot, setLuot] = useState(() => {
    const ds = conLai();
    return { ds: ds.length ? ds : cacCau, on: ds.length === 0 };
  });
  const [viTri, setViTri] = useState(0);
  const [daTraLoi, setDaTraLoi] = useState(false);
  const [soDung, setSoDung] = useState(0);

  const batDau = (ds, on) => {
    setLuot({ ds, on });
    setViTri(0);
    setDaTraLoi(false);
    setSoDung(0);
  };

  const het = viTri >= luot.ds.length;
  // Sang câu mới thì đưa đề bài về đầu màn hình (quyết định 7.27)
  useCuonLenDau(`${luot.on}-${luot.ds.length}-${viTri}`);
  return (
    <section className={`${lop} flex flex-col gap-4`}>
      <NutQuayLai onClick={quayLai} nhan={tenKhu} />
      <h1 className="m-0 text-[length:1.375rem] leading-tight font-extrabold">
        {ten}
        {luot.on && <span className="text-chu-mo font-normal"> · ôn lại</span>}
      </h1>
      {!het ? (
        <>
          <p className={kieu.chuNho}>
            Câu {viTri + 1}/{luot.ds.length}
          </p>
          <CauTracNghiem
            key={`${luot.on}-${viTri}-${luot.ds[viTri].id}`}
            cau={luot.ds[viTri]}
            nhan={luot.ds[viTri].nhan}
            traLoi={(dung) => {
              setDaTraLoi(true);
              coBan.ghiKetQua(nhom, dung);
              if (dung) {
                setSoDung((n) => n + 1);
                if (!luot.on) ghiDung(luot.ds[viTri].id);
              } else {
                // Làm sai thì mục đó vào lịch ôn (quyết định 7.90)
                coBan.ghiSai(maOnCuaCau(luot.ds[viTri], cap));
              }
            }}
          />
          {daTraLoi && (
            <button
              type="button"
              className={kieu.nutChinh}
              onClick={() => {
                setViTri((n) => n + 1);
                setDaTraLoi(false);
              }}
            >
              {viTri + 1 < luot.ds.length ? "Câu tiếp theo" : "Xem kết quả"}
              <BieuTuong ten="sau" co={18} />
            </button>
          )}
        </>
      ) : !tuDo && !luot.on && soDung === luot.ds.length && !sau ? (
        // Làm đúng hết phần cuối cùng còn lại: xong cả Luyện tập hôm nay (7.50)
        <XongLuyen veTrangChu={veTrangChu} onLai={() => batDau(cacCau, true)} />
      ) : (
        <KetQua
          soDung={soDung}
          tong={luot.ds.length}
          conSai={!luot.on && soDung < luot.ds.length}
          lamTiep={() => batDau(conLai(), false)}
          onLai={() => batDau(cacCau, true)}
          quayLai={quayLai}
          sau={sau}
          tenKhu={tenKhu}
        />
      )}
    </section>
  );
}

/** Luyện tập xong cả bài hôm nay: màn chúc mừng (quyết định 7.50). */
function XongLuyen({ veTrangChu, onLai }) {
  const nd = useNguoiDung();
  return (
    <ChucMung
      tieuDe="Bạn đã luyện tập xong bài hôm nay!"
      moTa="Làm tốt lắm. Hẹn bạn ngày mai với bài mới."
      chuoi={nd.daDangNhap ? nd.tienDoHomNay.chuoi : 0}
    >
      {veTrangChu && (
        <button type="button" className={kieu.nutChinh} onClick={veTrangChu}>
          Về trang chủ
        </button>
      )}
      {onLai && (
        <button type="button" className={kieu.nutPhu} onClick={onLai}>
          <BieuTuong ten="lam-lai" co={16} />
          Ôn lại phần này
        </button>
      )}
    </ChucMung>
  );
}

function KetQua({ soDung, tong, conSai, lamTiep, onLai, quayLai, sau, tenKhu }) {
  return (
    <div className={`${kieu.khung} items-center text-center`}>
      <BieuTuong ten="ket-qua" co={28} className="text-nhan-chu" />
      <p className="m-0 text-[length:1.25rem] font-bold">
        Đúng {soDung}/{tong} câu
      </p>
      <div className="flex w-full flex-col gap-2">
        {conSai ? (
          <button type="button" className={kieu.nutChinh} onClick={lamTiep}>
            <BieuTuong ten="lam-lai" co={18} />
            Làm lại các câu chưa đúng
          </button>
        ) : sau ? (
          <button type="button" className={kieu.nutChinh} onClick={sau.mo}>
            Sang phần {sau.ten}
            <BieuTuong ten="sau" co={18} />
          </button>
        ) : (
          <button type="button" className={kieu.nutChinh} onClick={onLai}>
            <BieuTuong ten="lam-lai" co={18} />
            Ôn lại cả phần
          </button>
        )}
        {conSai && sau && (
          <button type="button" className={kieu.nutPhu} onClick={sau.mo}>
            Để sau, sang phần {sau.ten}
          </button>
        )}
        <button type="button" className={kieu.nutPhu} onClick={quayLai}>
          Về {tenKhu}
        </button>
      </div>
    </div>
  );
}
