/* =============================================================================
   MỘT CÂU TRẮC NGHIỆM 4 LỰA CHỌN (dùng cho Học và Luyện tập hằng ngày)
   =============================================================================
   Chép từ Riyi Nihongo, đổi phần chữ Nhật → chữ Trung có pinyin.

   cau = { id, de, dePinyin?, kieuDe, chon[], chonPinyin?[], kieuChon, dung, giaiThich?,
           tuGiai?, cauGiai?, doanVan?, huongDan?, chiTiet?, amThanh?, nghe?, loiNghe?,
           amTiet? }
     kieuDe / kieuChon:
       "trung"     chữ Trung ngắn (có pinyin nếu có dePinyin / chonPinyin)
       "trung-dai" câu / đoạn Trung dài (đề của câu ngữ pháp, đọc hiểu, nghe)
       "viet"      tiếng Việt, có thể xen chữ Trung
       "chu-han"   một chữ Hán đứng riêng, vẽ thật to
       "pinyin"    pinyin có dấu thanh (chữ Latin)
     kieuDe "am-tiet" (khoá Pinyin): đề là lời nhắc, kèm nút nghe âm tiết `amTiet` ("ma3").
     Câu Luyện nghe (quyết định 7.76): amThanh = đường dẫn file nghe; nghe = { nhom,
     huongDan, huongDanViet } hiện trong khung nghe phía trên đề; loiNghe = { script,
     kichBan } lời trong băng, hiện sau khi trả lời.
   Bấm một đáp án → chấm ngay, hiện đúng/sai và giải thích, gọi traLoi(dung).
   Muốn sang câu khác thì nơi gọi đổi `key` của thành phần này.
   Trả lời xong thì cuộn tới khung nhận xét (7.44).
   Pinyin trên ĐỀ và ĐÁP ÁN ẩn khi nơi gọi bọc trong lớp .khong-furigana (Luyện tập); khung
   nhận xét sau khi trả lời luôn có pinyin.
   ============================================================================= */

import { useEffect, useRef, useState } from "react";

import { NGON_NGU, phatAm } from "../am-thanh/phatAm.js";
import { phatAmBao } from "../am-thanh/amBao.js";
import { kieu } from "../luyen-tap/tienIch.js";
import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import TrinhPhatNghe from "../thanh-phan/TrinhPhatNghe.jsx";
import VanBanPha from "../thanh-phan/VanBanPha.jsx";
import ChuHanCoPinyin from "./ChuHanCoPinyin.jsx";
import { NhanXet, ODapAn, trangThaiO } from "./DapAn.jsx";
import DoanVan from "./DoanVan.jsx";

/** Đường dẫn file nghe trong dữ liệu ("du-lieu/co-ban/hsk1/am/...") → địa chỉ thật của app. */
const duongDanNghe = (p) => `${import.meta.env.BASE_URL}${String(p).replace(/^\//, "")}`;

/**
 * `lon` = đây là ĐỀ BÀI (quyết định 7.23: đề to hơn đáp án). Đề chữ Trung ngắn (một từ) vẽ
 * thật to; câu dài nhỏ hơn một chút để khỏi xuống quá nhiều dòng.
 */
function NoiDung({ chu, loai, pinyin = null, lon = false }) {
  if (loai === "chu-han") {
    // Một chữ Hán đứng riêng (đề của câu nhìn chữ chọn nghĩa, hoặc đáp án của câu chọn chữ gần giống)
    return (
      <span lang="zh-CN" className={`font-trung leading-tight ${lon ? "text-[length:3rem]" : "text-[length:2rem]"}`}>
        {chu}
      </span>
    );
  }
  if (loai === "trung-dai") {
    return <ChuHanCoPinyin chu={chu} pinyin={pinyin} coRieng="1.25rem" className="font-bold" />;
  }
  if (loai === "trung") {
    if (!lon) return <ChuHanCoPinyin chu={chu} pinyin={pinyin} coRieng="1.375rem" />;
    const soChu = [...String(chu)].length;
    return <ChuHanCoPinyin chu={chu} pinyin={pinyin} coRieng={soChu <= 8 ? "2rem" : "1.5rem"} className="font-bold" />;
  }
  if (loai === "pinyin") {
    // Đáp án là pinyin (câu chọn pinyin, chọn thanh): chữ Latin có dấu, to rõ để thấy dấu thanh
    return <span className="text-[length:1.25rem] leading-snug tracking-wide">{chu}</span>;
  }
  if (lon) {
    return (
      <span className="text-[length:1.25rem] leading-snug font-bold whitespace-pre-line">
        <VanBanPha noiDung={String(chu)} />
      </span>
    );
  }
  return <VanBanPha noiDung={String(chu)} />;
}

/**
 * Khung nghe của câu Luyện nghe (quyết định 7.76): tên bài luyện, lời hướng dẫn
 * (tiếng Trung → tiếng Việt) và trình phát file nghe. Không tự phát: người học bấm
 * phát, tua, nghe lại tùy ý.
 */
function KhungNghe({ amThanh, nghe }) {
  return (
    <div className="bg-nen-phu flex flex-col gap-2 rounded-[var(--bo-goc)] p-3.5">
      {nghe.nhom && (
        <p lang="zh-CN" className="font-trung text-chu-mo m-0 text-[length:0.875rem]">
          {nghe.nhom}
        </p>
      )}
      {nghe.huongDan && (
        <p lang="zh-CN" className="font-trung m-0 text-[length:1rem] font-semibold">
          {nghe.huongDan}
        </p>
      )}
      {nghe.huongDanViet && <p className={kieu.chuNho}>{nghe.huongDanViet}</p>}
      <TrinhPhatNghe src={duongDanNghe(amThanh)} />
    </div>
  );
}

/** Nút nghe một âm tiết pinyin (câu của khoá Pinyin). Tự phát một lần khi câu hiện ra. */
function NutNgheAmTiet({ amTiet }) {
  useEffect(() => {
    phatAm(amTiet, NGON_NGU.AM_TIET); // không được phát (máy chặn) thì người học bấm nút
  }, [amTiet]);
  return (
    <button
      type="button"
      onClick={() => phatAm(amTiet, NGON_NGU.AM_TIET)}
      className="border-nhan text-nhan-chu inline-flex items-center gap-2 self-start rounded-[var(--bo-goc-tron)] border-2 px-5 py-2 font-bold"
    >
      <BieuTuong ten="nghe" co={20} />
      Nghe âm tiết
    </button>
  );
}

export default function CauTracNghiem({ cau, traLoi, nhan }) {
  const [daChon, setDaChon] = useState(null);
  const xong = daChon !== null;
  const dung = daChon === cau.dung;
  const nhanXet = useRef(null);
  // Câu nghe mà đáp án chỉ là số 1, 2, 3... : hiện số như đề thi thay cho A–D (quyết định 7.106, mục 17)
  const dapAnLaSo = Boolean(cau.amThanh) && cau.chon.every((c, k) => String(c) === String(k + 1));

  // Trả lời xong: đưa khung nhận xét (và nút đi tiếp ngay dưới) vào màn hình
  useEffect(() => {
    if (!xong || !nhanXet.current) return;
    const giam = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    nhanXet.current.scrollIntoView({ behavior: giam ? "auto" : "smooth", block: "center" });
  }, [xong]);

  function chon(k) {
    if (xong) return;
    setDaChon(k);
    phatAmBao(k === cau.dung);
    traLoi?.(k === cau.dung);
  }

  return (
    <article className={kieu.khung}>
      {nhan && <p className={kieu.nhanTieuDe}>{nhan}</p>}
      {/* Câu đọc hiểu: đoạn văn nằm trên đề (quyết định 7.63) */}
      {cau.doanVan?.length > 0 && <DoanVan huongDan={cau.huongDan} doan={cau.doanVan} />}
      {cau.amThanh && <KhungNghe amThanh={cau.amThanh} nghe={cau.nghe ?? {}} />}
      {/* Câu nghe có thể không có đề in (đề chỉ đọc trong băng) */}
      {cau.de &&
        (cau.kieuDe === "am-tiet" ? (
          <div className="flex flex-col gap-3">
            <p className="m-0 text-[length:var(--co-chu-latin)] font-semibold">{cau.de}</p>
            <NutNgheAmTiet amTiet={cau.amTiet} />
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1 text-[length:var(--co-chu-latin)] font-semibold">
              <NoiDung chu={cau.de} loai={cau.kieuDe} pinyin={cau.dePinyin} lon />
            </div>
          </div>
        ))}
      <div className="mt-1 flex flex-col gap-2">
        {cau.chon.map((c, k) => (
          <ODapAn
            key={k}
            chiSo={k}
            soThuTu={dapAnLaSo}
            trangThai={trangThaiO(k, daChon, cau.dung)}
            vuaChon={k === daChon}
            onClick={() => chon(k)}
          >
            {dapAnLaSo ? `Đáp án số ${k + 1}` : <NoiDung chu={c} loai={cau.kieuChon} pinyin={cau.chonPinyin?.[k]} />}
          </ODapAn>
        ))}
      </div>
      {xong && (
        <div ref={nhanXet}>
          <NhanXet
            dung={dung}
            cauTruc={cau.cauTruc}
            giaiThich={cau.giaiThich}
            dapAnDung={cau.dung}
            tuGiai={cau.tuGiai}
            cauGiai={cau.cauGiai}
            chiTiet={cau.chiTiet}
            ghiChuBienDieu={cau.ghiChuBienDieu}
            loiNghe={cau.loiNghe}
            dapAnLaSo={dapAnLaSo}
          />
        </div>
      )}
    </article>
  );
}
