/* =============================================================================
   HỌC TẬP HẰNG NGÀY (khoá Tiếng Trung cơ bản; chép từ Riyi Nihongo, quyết định 6.1)
   =============================================================================
   Ba phần của BÀI HÔM NAY: Từ vựng, Ngữ pháp, Chữ Hán. Cuối mỗi phần có
   SO_CAU_KIEM_TRA câu kiểm tra, phải làm ĐÚNG hết (quyết định 7.87; 4 câu chuyển từ Luyện tập
   sang); câu sai thì làm câu khác thay vào và mục đó vào lịch Ôn tập (7.90). Xong phần thì phần
   đó được tính vào % (mỗi phần bằng nhau). Khách: làm được, tiến độ nhớ trên máy, không %.
   Bài không có ngữ pháp (HSK 1 bài 1, 2) thì bỏ phần Ngữ pháp.
   Tập viết chữ Hán KHÔNG bắt buộc (7.88), chỉ khuyên nên viết hết.

   Dẫn đường (quyết định 7.29): các phần đánh số 1–2–3, nút "Bắt đầu học" /
   "Học tiếp" mở phần chưa xong đầu tiên; làm đúng câu kiểm tra thì có nút sang
   phần tiếp theo.

   Mỗi phần có HAI BƯỚC riêng: học nội dung, rồi làm câu kiểm tra (không còn thấy nội dung
   bên trên, khỏi cuộn lên xem đáp án).
   Chữ đã viết đúng được nhớ trên máy theo từng bài (localStorage, quyết định 7.81).
   ============================================================================= */

import { useState } from "react";

import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import KhungTapViet from "../thanh-phan/KhungTapViet.jsx";
import { useCuonLenDau, useLopLichSu } from "../thanh-phan/lichSu.js";
import { kieu } from "../luyen-tap/tienIch.js";
import CauTracNghiem from "./CauTracNghiem.jsx";
import ChuHanCoPinyin from "./ChuHanCoPinyin.jsx";
import { useChanThoat } from "./chanThoat.jsx";
import { ChucMung, NutQuayLai, OLuaChon, ThanhPhanTram } from "./giaoDien.jsx";
import { ChiTietChu, OChuHan, PhanTuVung, TheNguPhap } from "./noiDungBai.jsx";
import { useNguoiDung } from "../nguoi-dung/NguoiDung.jsx";
import NhacDangNhap from "../nguoi-dung/NhacDangNhap.jsx";
import { useThongBao } from "../thanh-phan/ThongBao.jsx";
import { SO_CAU_KIEM_TRA, baiTiepTheo, cauKiemTra, phanHocCo, phanTramHoc, soBaiHien } from "./hocNgay.js";
import { useCauLuyenTap } from "./LuyenTapHangNgay.jsx";
import { maOnCuaCau } from "./lichOn.js";

const THU_TU = ["tv", "np", "kj"];

/**
 * Danh sách chữ đã viết đúng của một bài, nhớ trên máy (localStorage) để thoát ra vào lại vẫn
 * viết tiếp được (quyết định 7.81). Trình duyệt chặn lưu thì chỉ nhớ trong lần mở này. Dùng
 * chung cho Học tập hằng ngày và Luyện tập một bài.
 */
export function useDaViet(bai) {
  const khoa = `riyi-trung-da-viet-${bai.id ?? `bai-${bai.so}`}`;
  const [daViet, setDaViet] = useState(() => {
    try {
      const v = JSON.parse(localStorage.getItem(khoa) ?? "[]");
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  });
  const vietDung = (chu) =>
    setDaViet((ds) => {
      if (ds.includes(chu)) return ds;
      const moi = [...ds, chu];
      try {
        localStorage.setItem(khoa, JSON.stringify(moi));
      } catch {
        // Không lưu được (chế độ riêng tư...): vẫn nhớ trong lần mở này
      }
      return moi;
    });
  return [daViet, vietDung];
}
const TEN_PHAN = { tv: "Từ vựng", np: "Ngữ pháp", kj: "Chữ Hán" };
const HINH_PHAN = { tv: "tu-vung", np: "ngu-phap", kj: "chu-han" };

/**
 * `hoc` = danh sách phần đã xong (tiến độ đã lưu, hoặc phiên khách).
 * `ghiDung(phan, xongHet)` = báo một phần vừa trả lời đúng.
 */
export default function HocHangNgay({ du, khach, hoc, ghiDung, veTrangChu, moLuyen }) {
  const [phan, setPhan] = useState(null);
  const { bai, noiDung } = du;
  // Chữ đã viết đúng ở bước Tập viết (nhớ trên máy theo bài, 7.81)
  const [daViet, vietDung] = useDaViet(bai);
  const coPhan = phanHocCo(noiDung);
  const conLai = THU_TU.filter((p) => coPhan.includes(p) && !hoc.includes(p));
  // 4 câu mỗi phần chuyển từ Luyện tập sang câu kiểm tra (quyết định 7.87)
  const { cauHoc } = useCauLuyenTap(du);
  // Chưa học xong bài hôm nay mà bấm thoát thì hỏi lại (quyết định 7.20), nhưng chỉ khi đã trả
  // lời ít nhất một câu (quyết định 7.106, mục 14). Khách cũng vậy: tiến độ được nhớ trên máy.
  const [daTraLoi, setDaTraLoi] = useState(false);
  useChanThoat(daTraLoi && phanTramHoc({ hoc }, noiDung) < 100 ? "hoc" : null);
  // Nút Back của điện thoại: đang ở một phần thì về danh sách phần (7.26)
  useLopLichSu(phan !== null, () => setPhan(null));
  useCuonLenDau(phan);

  if (phan) {
    // Phần nên học sau phần này: phần chưa xong kế tiếp theo thứ tự 1–2–3
    const i = THU_TU.indexOf(phan);
    const sau = conLai.find((p) => THU_TU.indexOf(p) > i) ?? conLai.find((p) => p !== phan) ?? null;
    return (
      <PhanHoc
        key={phan}
        phan={phan}
        du={du}
        daXong={hoc.includes(phan)}
        sau={sau}
        moPhan={setPhan}
        daViet={daViet}
        vietDung={vietDung}
        cauChuyen={cauHoc[phan] ?? []}
        xongBai={<XongBai moLuyen={moLuyen} veTrangChu={veTrangChu} />}
        ghiDung={() => ghiDung(phan, coPhan.every((p) => p === phan || hoc.includes(p)))}
        khiTraLoi={() => setDaTraLoi(true)}
        quayLai={() => setPhan(null)}
      />
    );
  }

  const moTa = {
    tv: `${bai.tuVung.length} từ`,
    np: bai.nguPhap.length ? `${bai.nguPhap.length} mẫu ngữ pháp` : "Bài này chưa có phần ngữ pháp",
    kj: noiDung.chu.length ? `${noiDung.chu.length} chữ` : "Bài này không có chữ Hán mới của cấp",
  };
  const chuaBatDau = conLai.length === coPhan.length;
  return (
    <section className="flex flex-col gap-4">
      <div className={kieu.khung}>
        <p className={kieu.nhanTieuDe}>Bài {soBaiHien(bai.so)} · hôm nay</p>
        <ChuHanCoPinyin chu={bai.tieuDe.trung} pinyin={bai.tieuDe.pinyin} coRieng="1.375rem" className="font-bold" />
        <p className="text-nhan-chu m-0 text-[length:var(--co-chu-latin)] font-bold">{bai.tieuDeViet}</p>
        {/* Khách: nhắc đăng nhập chỉ còn ở dải trên cùng (quyết định 7.20) */}
        {!khach && <ThanhPhanTram phanTram={phanTramHoc({ hoc }, noiDung)} nhan="Đã hoàn thành" />}
        <p className={kieu.chuNho}>
          Học lần lượt từng phần, rồi làm {SO_CAU_KIEM_TRA} câu kiểm tra ở cuối mỗi phần để hoàn thành.
        </p>
        {conLai.length > 0 && (
          <button type="button" className={`${kieu.nutChinh} mt-1`} onClick={() => setPhan(conLai[0])}>
            {chuaBatDau ? "Bắt đầu học" : `Học tiếp: ${TEN_PHAN[conLai[0]]}`}
            <BieuTuong ten="sau" co={18} />
          </button>
        )}
      </div>
      {conLai.length === 0 && <XongBai moLuyen={moLuyen} veTrangChu={veTrangChu} />}
      {THU_TU.map((p, i) => (
        <OLuaChon
          key={p}
          bieuTuong={HINH_PHAN[p]}
          tieuDe={`${i + 1}. ${TEN_PHAN[p]}`}
          moTa={moTa[p]}
          daXong={hoc.includes(p)}
          nhanPhu={coPhan.includes(p) ? null : "Không có"}
          onClick={() => coPhan.includes(p) && setPhan(p)}
        />
      ))}
    </section>
  );
}

/**
 * Một phần Học (quyết định 7.106, mục 7, 8): HAI BƯỚC riêng. Bước "hoc" chỉ có nội dung để
 * học (danh sách từ, mẫu ngữ pháp, chữ Hán) và một thanh cố định ở đáy màn hình với nút
 * "Làm câu kiểm tra". Bước "kiem-tra" chỉ có câu kiểm tra, không còn thấy nội dung bên trên
 * (khỏi cuộn lên xem đáp án).
 */
function PhanHoc({ phan, du, daXong, sau, moPhan, daViet, vietDung, cauChuyen, ghiDung, khiTraLoi, quayLai, xongBai }) {
  const { bai, noiDung } = du;
  const [chuMo, setChuMo] = useState(null);
  const [buoc, setBuoc] = useState("hoc"); // "hoc" | "kiem-tra"
  const [lamLai, setLamLai] = useState(false);
  useLopLichSu(chuMo !== null, () => setChuMo(null));
  useCuonLenDau(`${chuMo}-${buoc}`);
  // Nút Back của điện thoại: đang làm câu kiểm tra thì về bước học (7.26)
  useLopLichSu(buoc === "kiem-tra", () => setBuoc("hoc"));

  if (buoc === "kiem-tra") {
    return (
      <section className="flex flex-col gap-4">
        <NutQuayLai onClick={() => setBuoc("hoc")} nhan="Xem lại bài" />
        <h1 className="m-0 text-[length:1.375rem] leading-tight font-extrabold">
          Kiểm tra · {TEN_PHAN[phan]} · Bài {soBaiHien(bai.so)}
        </h1>
        <KiemTra
          phan={phan}
          du={du}
          daXong={daXong}
          lamLaiNgay={lamLai}
          cauChuyen={cauChuyen}
          ghiDung={ghiDung}
          khiTraLoi={khiTraLoi}
          sau={sau}
          moPhan={moPhan}
          quayLai={quayLai}
          xongBai={xongBai}
        />
      </section>
    );
  }

  if (phan === "kj" && chuMo) {
    const i = noiDung.chu.findIndex((k) => k.chu === chuMo);
    return (
      <ChiTietChu k={noiDung.chu[i]} sau={noiDung.chu[i + 1]} moChu={setChuMo} quayLai={() => setChuMo(null)} />
    );
  }

  return (
    // pb-28: chừa chỗ cho thanh cố định ở đáy, nội dung cuối không bị che
    <section className="flex flex-col gap-4 pb-28">
      <NutQuayLai onClick={quayLai} nhan="Học tập hằng ngày" />
      <h1 className="m-0 text-[length:1.375rem] leading-tight font-extrabold">
        {TEN_PHAN[phan]} · Bài {soBaiHien(bai.so)}
      </h1>
      {phan === "tv" && <PhanTuVung tuVung={bai.tuVung} />}
      {phan === "np" && bai.nguPhap.map((n, i) => <TheNguPhap key={n.id} n={n} so={i + 1} />)}
      {phan === "kj" && (
        <ul className="m-0 grid list-none grid-cols-4 gap-2 p-0 sm:grid-cols-5">
          {noiDung.chu.map((k) => (
            <li key={k.chu}>
              <OChuHan k={k} daViet={daViet.includes(k.chu)} onClick={() => setChuMo(k.chu)} />
            </li>
          ))}
        </ul>
      )}
      {/* Tập viết không bắt buộc, chỉ khuyên nên viết hết (quyết định 7.88) */}
      {phan === "kj" && noiDung.chu.length > 0 && <TapViet chu={noiDung.chu} daViet={daViet} vietDung={vietDung} khuyen />}
      {/* Thanh cố định ở đáy (mục 8): luôn thấy nút đi tiếp, không che nội dung (đã chừa pb-28) */}
      <div
        className="border-vien bg-nen fixed inset-x-0 bottom-0 z-30 border-t px-5 pt-3"
        style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto flex w-full max-w-xl flex-col gap-2">
          {daXong ? (
            <>
              <NutDiTiep sau={sau} moPhan={moPhan} quayLai={quayLai} />
              <button
                type="button"
                className={kieu.nutPhu}
                onClick={() => {
                  setLamLai(true);
                  setBuoc("kiem-tra");
                }}
              >
                <BieuTuong ten="lam-lai" co={16} />
                Làm lại câu kiểm tra
              </button>
            </>
          ) : (
            <button type="button" className={kieu.nutChinh} onClick={() => setBuoc("kiem-tra")}>
              Làm câu kiểm tra
              <BieuTuong ten="sau" co={18} />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Bước Tập viết của phần Chữ Hán: viết lần lượt từng chữ, viết đúng (không nhờ gợi ý) thì chữ
 * được đánh dấu xong. Không bắt buộc (7.88): `batBuoc` chỉ dùng nếu sau này muốn bắt buộc.
 * Luyện tập một bài ở tab Bài học (LuyenMotBai.jsx) cũng dùng khung này (7.66, 7.70).
 */
export function TapViet({ chu, daViet, vietDung, batBuoc, khuyen = false }) {
  const chuaViet = chu.find((k) => !daViet.includes(k.chu));
  const [dangViet, setDangViet] = useState((chuaViet ?? chu[0]).chu);
  const conLai = chu.filter((k) => !daViet.includes(k.chu)).length;
  // Chữ chưa viết kế tiếp sau chữ đang viết (vòng lại từ đầu)
  const i = chu.findIndex((k) => k.chu === dangViet);
  const chuSau = [...chu.slice(i + 1), ...chu.slice(0, i)].find((k) => !daViet.includes(k.chu));

  return (
    <div className={kieu.khung}>
      <p className={kieu.nhanTieuDe}>Tập viết</p>
      <p className={kieu.chuNho}>
        {conLai === 0
          ? "Bạn đã viết đúng hết các chữ của bài này."
          : batBuoc
            ? `Viết đúng từng chữ theo thứ tự nét, không nhờ gợi ý. Viết xong hết mới làm câu kiểm tra. Còn ${conLai} chữ.`
            : `Viết đúng từng chữ theo thứ tự nét. Còn ${conLai} chữ.`}
      </p>
      {khuyen && conLai > 0 && (
        <p className="text-nhan-chu m-0 text-[length:var(--co-chu-latin-nho)] leading-relaxed font-bold">
          Bạn nên viết hết các chữ của bài: hành động tự tay viết ra giúp não ghi nhớ lâu hơn nhiều so với chỉ nhìn.
        </p>
      )}
      {/* Danh sách chữ đã có ở lưới phía trên (dấu tích = đã viết đúng), ở đây
          chỉ ghi đang viết chữ thứ mấy */}
      <p className="m-0 font-bold">
        Chữ {i + 1}/{chu.length}
      </p>
      <KhungTapViet key={dangViet} chu={dangViet} ngonNgu="trung" khiXong={(dung) => dung && vietDung(dangViet)} />
      {daViet.includes(dangViet) && chuSau && (
        <button type="button" className={kieu.nutChinh} onClick={() => setDangViet(chuSau.chu)}>
          Chữ tiếp theo: <span lang="zh-CN" className="font-trung">{chuSau.chu}</span>
          <BieuTuong ten="sau" co={18} />
        </button>
      )}
    </div>
  );
}

/** Nút đi tiếp sau khi xong một phần: sang phần chưa học, hoặc về danh sách. */
function NutDiTiep({ sau, moPhan, quayLai }) {
  return sau ? (
    <button type="button" className={kieu.nutChinh} onClick={() => moPhan(sau)}>
      Sang phần {TEN_PHAN[sau]}
      <BieuTuong ten="sau" co={18} />
    </button>
  ) : (
    <button type="button" className={kieu.nutChinh} onClick={quayLai}>
      Về Học tập hằng ngày
    </button>
  );
}

/**
 * Nút "Học tiếp bài sau" (quyết định 7.106, mục 5a). Đã đăng nhập: sang ngay bài kế tiếp rồi về
 * trang chủ (ở đó thấy bài mới). Khách chỉ học được bài đầu của cấp nên mời đăng nhập để học tiếp.
 */
export function NutHocTiep({ veTrangChu }) {
  const nd = useNguoiDung();
  const hienThongBao = useThongBao();
  const [moBang, setMoBang] = useState(false);
  if (nd.daDangNhap) {
    if (!nd.coBan.hocNgay?.xong || !baiTiepTheo(nd.coBan.hocNgay.bai)) return null;
    return (
      <button
        type="button"
        className={kieu.nutPhu}
        onClick={() => {
          if (nd.coBan.hocTiepBaiSau()) {
            hienThongBao("Đã chuyển sang bài tiếp theo.");
            veTrangChu?.();
          }
        }}
      >
        Học tiếp bài sau
        <BieuTuong ten="sau" co={18} />
      </button>
    );
  }
  return (
    <>
      <button type="button" className={kieu.nutPhu} onClick={() => setMoBang(true)}>
        Đăng nhập để học tiếp bài sau
      </button>
      {moBang && <NhacDangNhap batDauMo khiDong={() => setMoBang(false)} />}
    </>
  );
}

/** Học xong cả bài hôm nay: màn chúc mừng, mời sang Luyện tập (quyết định 7.50). */
function XongBai({ moLuyen, veTrangChu }) {
  const nd = useNguoiDung();
  return (
    <ChucMung
      tieuDe="Bạn đã học xong bài hôm nay!"
      moTa="Luyện tập thêm một chút để nhớ lâu hơn nhé."
      chuoi={nd.daDangNhap ? nd.tienDoHomNay.chuoi : 0}
    >
      {moLuyen && (
        <button type="button" className={kieu.nutChinh} onClick={moLuyen}>
          Sang Luyện tập hằng ngày
          <BieuTuong ten="sau" co={18} />
        </button>
      )}
      <NutHocTiep veTrangChu={veTrangChu} />
      {veTrangChu && (
        <button type="button" className={kieu.nutPhu} onClick={veTrangChu}>
          Về trang chủ
        </button>
      )}
    </ChucMung>
  );
}

/**
 * Một câu kiểm tra thay thế (câu thứ 5 trở đi, hoặc câu thay cho câu làm sai): tạo mới,
 * bỏ các câu đã có trong lượt. Hết câu mới thì dùng lại câu cũ.
 */
function cauThayThe(phan, du, daCo, batDau) {
  const ids = new Set(daCo.map((c) => c.id));
  for (let lan = batDau; lan < batDau + 60; lan += 1) {
    const c = cauKiemTra(phan, du.bai, du.noiDung, du.tuCapDo, du.chuCapDo, lan);
    if (c && !ids.has(c.id)) return { cau: c, lan: lan + 1 };
  }
  return { cau: daCo.length ? daCo[batDau % daCo.length] : null, lan: batDau + 1 };
}

/**
 * Câu kiểm tra cuối phần (quyết định 7.87): SO_CAU_KIEM_TRA câu, phải làm ĐÚNG hết. Câu sai thì
 * thêm một câu khác vào cuối lượt, cho tới khi đủ số câu đúng.
 */
function KiemTra({ phan, du, daXong, lamLaiNgay = false, cauChuyen, ghiDung, khiTraLoi, sau, moPhan, quayLai, xongBai }) {
  const nd = useNguoiDung();
  const [luot, setLuot] = useState(() => {
    const ds = [...cauChuyen];
    let lan = 0;
    while (ds.length < SO_CAU_KIEM_TRA) {
      const t = cauThayThe(phan, du, ds, lan);
      lan = t.lan;
      if (!t.cau || ds.includes(t.cau)) break;
      ds.push(t.cau);
    }
    return { ds, lan };
  });
  const [viTri, setViTri] = useState(0);
  const [soDung, setSoDung] = useState(0);
  const [ketQua, setKetQua] = useState(null); // null | true | false
  const [batDauLai, setBatDauLai] = useState(lamLaiNgay);
  const canDung = Math.min(SO_CAU_KIEM_TRA, luot.ds.length);
  const xong = soDung >= canDung;

  if (daXong && !batDauLai && soDung === 0) {
    return (
      <div className="flex flex-col gap-3">
        <div className={`${kieu.khung} border-dung`}>
          <p className="text-dung m-0 font-bold">Bạn đã hoàn thành phần {TEN_PHAN[phan]} của bài hôm nay.</p>
        </div>
        <NutDiTiep sau={sau} moPhan={moPhan} quayLai={quayLai} />
        <button type="button" className={kieu.nutPhu} onClick={() => setBatDauLai(true)}>
          <BieuTuong ten="lam-lai" co={16} />
          Làm lại câu kiểm tra
        </button>
      </div>
    );
  }
  if (!luot.ds.length) return null;

  if (xong) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-dung m-0 text-center font-bold">
          Đúng {canDung}/{canDung} câu · Hoàn thành phần {TEN_PHAN[phan]}!
        </p>
        {sau ? <NutDiTiep sau={sau} moPhan={moPhan} quayLai={quayLai} /> : xongBai}
      </div>
    );
  }

  // Hết câu mới để thay (bài rất ít từ) thì quay vòng lại các câu đã có
  const cau = luot.ds[viTri % luot.ds.length];
  return (
    <div className="flex flex-col gap-3">
      <p className={`${kieu.nhanTieuDe} m-0`}>
        Câu kiểm tra · đã đúng {soDung}/{canDung}
      </p>
      <CauTracNghiem
        key={`${phan}-${viTri}-${cau.id}`}
        cau={cau}
        nhan={`Câu ${viTri + 1}`}
        traLoi={(dung) => {
          setKetQua(dung);
          khiTraLoi?.();
          nd.coBan.ghiKetQua(phan, dung);
          if (dung) {
            const moi = soDung + 1;
            setSoDung(moi);
            if (moi >= canDung && !daXong) ghiDung();
          } else {
            // Sai: mục này vào lịch ôn (7.90), thêm một câu khác vào cuối lượt
            nd.coBan.ghiSai(maOnCuaCau(cau, du.cap));
            setLuot((l) => {
              const t = cauThayThe(phan, du, l.ds, l.lan);
              return { ds: t.cau ? [...l.ds, t.cau] : l.ds, lan: t.lan };
            });
          }
        }}
      />
      {ketQua !== null && soDung < canDung && (
        <button
          type="button"
          className={kieu.nutChinh}
          onClick={() => {
            setViTri((n) => n + 1);
            setKetQua(null);
          }}
        >
          {ketQua ? "Câu tiếp theo" : "Làm câu khác"}
          <BieuTuong ten="sau" co={18} />
        </button>
      )}
    </div>
  );
}
