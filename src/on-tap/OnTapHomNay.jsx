/* =============================================================================
   ÔN TẬP HÔM NAY (khoá Tiếng Trung cơ bản; chép từ on-tap/OnTapHomNay.jsx của Riyi Nihongo,
   quyết định 7.73, 18.95, 18.96)
   =============================================================================
   Mở từ tab "Ôn tập" của thanh dưới hoặc ô "Ôn tập" ở trang chủ (chỉ tài khoản đã đăng nhập,
   khách thấy lời mời đăng nhập). Hỏi các từ vựng / chữ Hán / câu ngữ pháp đến hạn ôn, tối đa
   30 câu một ngày; lịch ôn ở hoc-ngay/lichOn.js, cách tạo câu ở onTap.js.
   Danh sách câu chốt lúc mở màn: trả lời xong thì mục đó hết hạn, nhưng vẫn ở lại phiên này
   cho tới khi xem kết quả. Lần ôn đầu trắc nghiệm, từ lần thứ hai là câu GÕ PINYIN số thanh.
   Làm lại các câu sai ở cuối phiên chỉ để nhớ thêm, KHÔNG đổi lịch ôn.
   Như Luyện tập: đề không có pinyin (trừ HSK 1), phần giải thích sau khi trả lời thì có.
   ============================================================================= */

import { useEffect, useMemo, useState } from "react";

import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import { useCuonLenDau } from "../thanh-phan/lichSu.js";
import { kieu } from "../luyen-tap/tienIch.js";
import CauTracNghiem from "../hoc-ngay/CauTracNghiem.jsx";
import { DangTai, LoiTai } from "../hoc-ngay/chung.jsx";
import { NutQuayLai } from "../hoc-ngay/giaoDien.jsx";
import { TAI_CHU_HAN, TAI_GIAO_TRINH } from "../hoc-ngay/taiHocNgay.js";
import { useNguoiDung } from "../nguoi-dung/NguoiDung.jsx";
import { chuoiNgay } from "../nguoi-dung/nhatKy.js";
import { CanDangNhap } from "../muc-tieu/MucTieu.jsx";
import CauGo from "./CauGo.jsx";
import { SO_CAU_MOI_NGAY, capCuaMa, cauOnTap, duLieuCap, maDenHan, ngayOnTiep, soCauConLai } from "./onTap.js";

/** "2026-11-10" → "10/11" */
const ngayNgan = (s) => s.slice(8, 10) + "/" + s.slice(5, 7);

/** Tải giáo trình + chữ Hán của các cấp có mục cần ôn. null = đang tải. */
function useDuLieuOnTap(cacMa) {
  const [kq, setKq] = useState(null);
  const cacCap = [...new Set(cacMa.map(capCuaMa).filter(Boolean))].sort().join(",");
  useEffect(() => {
    let conSong = true;
    const ds = cacCap ? cacCap.split(",") : [];
    Promise.all(ds.map((cap) => Promise.all([TAI_GIAO_TRINH[cap](), TAI_CHU_HAN[cap]()])))
      .then((r) => conSong && setKq({ du: Object.fromEntries(ds.map((cap, i) => [cap, duLieuCap(...r[i])])) }))
      .catch(() => conSong && setKq({ loi: true }));
    return () => {
      conSong = false;
    };
  }, [cacCap]);
  return kq;
}

/**
 * @param {() => void} veTrangChu
 * @param {boolean} [coNutQuayLai]  hiện nút "Trang chủ" ở đầu (màn mở từ ô ở trang chủ)
 */
export default function OnTapHomNay({ veTrangChu, coNutQuayLai = false }) {
  const nd = useNguoiDung();
  // Ôn tập chỉ có cho tài khoản đã đăng nhập (khách chưa có lịch ôn)
  if (!nd.daDangNhap) {
    return (
      <CanDangNhap
        tieuDe="Đăng nhập để dùng Ôn tập"
        moTa="Ôn tập tự nhắc lại các từ vựng, chữ Hán, ngữ pháp bạn từng làm sai, đúng lúc bạn sắp quên."
        quayLai={coNutQuayLai ? veTrangChu : null}
      />
    );
  }
  return <OnTapDaDangNhap veTrangChu={veTrangChu} coNutQuayLai={coNutQuayLai} />;
}

function OnTapDaDangNhap({ veTrangChu, coNutQuayLai }) {
  const nd = useNguoiDung();
  const onTap = nd.coBan.onTap;
  const [homNay] = useState(chuoiNgay);
  const [cacMa] = useState(() => maDenHan(onTap, homNay, soCauConLai(nd.nhatKy[homNay])));
  const duLieu = useDuLieuOnTap(cacMa);
  const cacCau = useMemo(
    // Mức ôn chốt lúc mở màn (onTap đổi khi trả lời, không tạo lại câu)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    () => duLieu?.du && cacMa.map((ma) => cauOnTap(ma, duLieu.du, homNay, onTap[ma])).filter(Boolean),
    [duLieu, cacMa, homNay],
  );

  return (
    <section className="flex flex-col gap-4">
      {coNutQuayLai && <NutQuayLai onClick={veTrangChu} nhan="Trang chủ" />}
      <h1 className="m-0 text-[length:1.375rem] leading-tight font-extrabold">Ôn tập hôm nay</h1>
      {cacMa.length === 0 ? (
        <KhongCoCau onTap={onTap} nhatKyHomNay={nd.nhatKy[homNay]} homNay={homNay} veTrangChu={veTrangChu} />
      ) : duLieu?.loi ? (
        <LoiTai ten="câu ôn tập" />
      ) : !cacCau ? (
        <DangTai ten="câu ôn tập" />
      ) : cacCau.length === 0 ? (
        <KhongCoCau onTap={onTap} nhatKyHomNay={nd.nhatKy[homNay]} homNay={homNay} veTrangChu={veTrangChu} />
      ) : (
        <PhienOn
          cacCau={cacCau}
          ghi={(ma, dung) => {
            nd.coBan.ghiOnTap(ma, dung);
            nd.coBan.ghiKetQua("on", dung);
          }}
          veTrangChu={veTrangChu}
        />
      )}
    </section>
  );
}

function PhienOn({ cacCau, ghi, veTrangChu }) {
  // on = lượt làm lại các câu sai, không đổi lịch ôn
  const [luot, setLuot] = useState({ ds: cacCau, on: false });
  const [viTri, setViTri] = useState(0);
  const [daTraLoi, setDaTraLoi] = useState(false);
  const [cauSai, setCauSai] = useState([]);
  useCuonLenDau(`${luot.on}-${viTri}`);

  const het = viTri >= luot.ds.length;
  const lamLaiCauSai = () => {
    setLuot({ ds: cauSai, on: true });
    setCauSai([]);
    setViTri(0);
    setDaTraLoi(false);
  };

  if (het) {
    const soDung = luot.ds.length - cauSai.length;
    return (
      <div className={`${kieu.khung} items-center text-center`}>
        <BieuTuong ten="ket-qua" co={28} className="text-nhan-chu" />
        <p className="m-0 text-[length:1.25rem] font-bold">
          Đúng {soDung}/{luot.ds.length} câu
        </p>
        {!luot.on && (
          <p className={kieu.chuNho}>
            Câu đúng sẽ được hỏi lại sau vài ngày, càng nhớ lâu thì càng giãn ra. Câu sai sẽ được hỏi lại vào
            ngày mai.
          </p>
        )}
        <div className="flex w-full flex-col gap-2">
          {cauSai.length > 0 && (
            <button type="button" className={kieu.nutChinh} onClick={lamLaiCauSai}>
              <BieuTuong ten="lam-lai" co={18} />
              Làm lại các câu sai
            </button>
          )}
          <button type="button" className={cauSai.length > 0 ? kieu.nutPhu : kieu.nutChinh} onClick={veTrangChu}>
            Về trang chủ
          </button>
        </div>
      </div>
    );
  }

  const cau = luot.ds[viTri];
  const traLoi = (dung) => {
    setDaTraLoi(true);
    if (!dung) setCauSai((ds) => [...ds, cau]);
    if (!luot.on) ghi(cau.id, dung);
  };
  // Pinyin trên đề: chỉ HSK 1 có (như Luyện tập); các cấp khác ẩn, giải thích sau khi trả lời vẫn có
  const lop = capCuaMa(cau.id) === "HSK1" ? "" : "khong-furigana";
  return (
    <div className={`${lop} flex flex-col gap-4`}>
      <p className={kieu.chuNho}>
        {luot.on ? "Làm lại câu sai · " : ""}Câu {viTri + 1}/{luot.ds.length}
      </p>
      {/* Câu gõ (quyết định 7.98a) hoặc trắc nghiệm */}
      {cau.loai === "go" ? (
        <CauGo key={`${luot.on}-${viTri}-${cau.id}`} cau={cau} nhan={cau.nhan} traLoi={traLoi} />
      ) : (
        <CauTracNghiem key={`${luot.on}-${viTri}-${cau.id}`} cau={cau} nhan={cau.nhan} traLoi={traLoi} />
      )}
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
    </div>
  );
}

/** Hôm nay không có câu nào: chưa có mục nào trong lịch, đã ôn đủ, hoặc chưa đến hạn. */
function KhongCoCau({ onTap, nhatKyHomNay, homNay, veTrangChu }) {
  const tong = Object.keys(onTap).length;
  const tiep = ngayOnTiep(onTap, homNay);
  const daDu = soCauConLai(nhatKyHomNay) === 0 && maDenHan(onTap, homNay, 1).length > 0;
  return (
    <div className={`${kieu.khung} items-center text-center`}>
      <BieuTuong ten="on-tap" co={28} className="text-nhan-chu" />
      <p className="m-0 font-bold">
        {tong === 0
          ? "Chưa có câu nào để ôn"
          : daDu
            ? `Bạn đã ôn đủ ${SO_CAU_MOI_NGAY} câu hôm nay`
            : "Hôm nay không có câu nào đến hạn ôn"}
      </p>
      <p className={kieu.chuNho}>
        {tong === 0
          ? "Từ vựng, chữ Hán và ngữ pháp bạn làm sai ở Học tập hoặc Luyện tập sẽ vào đây để ôn lại, bắt đầu từ ngày hôm sau."
          : daDu
            ? "Các câu còn lại để sang ngày mai."
            : `Đang theo dõi ${tong} mục bạn từng làm sai.${tiep ? ` Lần ôn tiếp theo: ngày ${ngayNgan(tiep)}.` : ""}`}
      </p>
      <button type="button" className={`${kieu.nutChinh} w-full`} onClick={veTrangChu}>
        Về trang chủ
      </button>
    </div>
  );
}
