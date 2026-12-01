/* =============================================================================
   TRANG CHỦ CỦA KHOÁ "TIẾNG TRUNG CƠ BẢN" (chép từ hoc-ngay/TrangChu.jsx của Riyi Nihongo;
   quyết định 6.1, 7.20 – 7.22, 7.98e; áp dụng 18.95)
   =============================================================================
     Dải chuỗi ngày + mặt trời  → màn Mục tiêu (tạm "Đang chuẩn bị", xem banDoMan.jsx)
     Dòng "Hôm nay: …"         → số câu ôn, bài hôm nay, số phút ước tính (7.98e)
     Học tập hằng ngày (nổi bật) → bài hôm nay (khoá Pinyin: HocPinyin, như HocKana)
     Ôn tập (chỉ khi đã đăng nhập) → tạm "Đang chuẩn bị"
     Luyện thêm                 → Luyện tập hằng ngày của bài hôm nay (7.89)
     Review cuối tuần           → tạm "Đang chuẩn bị"
   Thanh tab dưới: Trang chủ · Bài học · Ôn tập · Thi thử · Tra cứu. Các tab khác Trang chủ
   do KhungCoBan.jsx mở (moTab). Bản đồ "ô / tab → màn" nằm ở banDoMan.jsx.

   Trình độ (7.21): tài khoản mới đăng nhập lần đầu thì hiện ngay màn chọn trình độ; sau đó
   đổi bằng ô "Đổi trình độ" cuối trang. Khách: học bài đầu của cấp đang chọn, không lưu lên máy
   chủ (tiến độ nhớ trên máy). Người mới hoàn toàn: màn chào hỏi "Bạn đã biết pinyin chưa?".

   Nút "Khoá học" (góc trên trái) về màn chọn khoá của app.
   ============================================================================= */

import { useEffect, useMemo, useState } from "react";

import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import Logo from "../thanh-phan/Logo.jsx";
import NutLoa from "../thanh-phan/NutLoa.jsx";
import { NGON_NGU } from "../am-thanh/phatAm.js";
import { useCuonLenDau } from "../thanh-phan/lichSu.js";
import { kieu } from "../luyen-tap/tienIch.js";
import { chuoiNgay } from "../nguoi-dung/nhatKy.js";
import NhacDangNhap from "../nguoi-dung/NhacDangNhap.jsx";
import ChuHanCoPinyin from "./ChuHanCoPinyin.jsx";
import ChonTrinhDo from "./ChonTrinhDo.jsx";
import { DangTai, LoiTai, TEN_DAY_KHOA } from "./chung.jsx";
import { KhungChanThoat, useChanThoat } from "./chanThoat.jsx";
import { ChucMung, DauXong, NhanTron, OLuaChon, ThanhPhanTram } from "./giaoDien.jsx";
import HocHangNgay, { NutHocTiep } from "./HocHangNgay.jsx";
import HocPinyin from "./HocPinyin.jsx";
import { BAI_CUA_CAP, phanTramHoc, soBaiHien } from "./hocNgay.js";
import { soCauOnHomNay } from "./lichOn.js";
import LuyenTapHangNgay, { phanTramLuyen, useCauLuyenTap } from "./LuyenTapHangNgay.jsx";
import ManChao, { canManChao } from "./ManChao.jsx";
import { MAN_PHU } from "./banDoMan.jsx";
import { coGiaoTrinh } from "./noiDungBaiCu.jsx";
import { TAB_CB } from "./tabCoBan.jsx";
import ThanhDau, { NutCaiDat } from "./ThanhDau.jsx";
import ThanhDuoiCoBan from "./ThanhDuoiCoBan.jsx";
import { docTienDoKhach, ghiTienDoKhach } from "./tienDoKhach.js";
import { useBaiHomNay } from "./useBaiHomNay.js";

/** Tên cấp hiện trên trang chủ: "Pinyin" hoặc "HSK 1"… */
const tenCap = (cap) => TEN_DAY_KHOA[cap] ?? cap;

/** % phần Học của bài hôm nay (khoá Pinyin chỉ có một phần "py"). */
function phanTramHocBai(du, tienDo) {
  if (du.laPinyin) return tienDo.hoc.includes("py") ? 100 : 0;
  return phanTramHoc(tienDo, du.noiDung);
}

/** Số phút ước tính để học xong bài hôm nay + ôn tập (chỉ để người học hình dung). */
function phutUocTinh(du, soCauOn) {
  const hoc = du.laPinyin
    ? 15
    : du.bai.tuVung.length * 0.3 + du.bai.nguPhap.length * 2 + du.noiDung.chu.length * 0.5 + 4;
  return Math.max(5, Math.round((hoc + soCauOn * 0.3) / 5) * 5);
}

/**
 * @param {() => void} thoatKhoa   về màn chọn khoá
 * @param {() => void} moCaiDat
 * @param {(tab: string) => void} moTab  mở một tab khác của thanh dưới (KhungCoBan lo)
 */
export default function TrangChu({ thoatKhoa, moCaiDat, moTab }) {
  const du = useBaiHomNay();
  const { nd, khach } = du;
  const [man, setMan] = useState("chinh");
  // Khách: kết quả được nhớ TRÊN MÁY theo từng cấp (quyết định 7.106, mục 4a). Đăng nhập tài
  // khoản mới thì được chuyển lên tài khoản.
  const [phienKhach, setPhienKhach] = useState(() => docTienDoKhach(du.cap));
  const [capDaDoc, setCapDaDoc] = useState(du.cap);
  if (capDaDoc !== du.cap) {
    // Đổi cấp đang chọn: đọc lại tiến độ đã nhớ của cấp mới
    setCapDaDoc(du.cap);
    setPhienKhach(docTienDoKhach(du.cap));
  }

  const tienDo = khach ? phienKhach : du.hn;
  const ghiHoc = (phan, xongHet) => {
    if (khach) {
      setPhienKhach((s) => {
        if (s.hoc.includes(phan)) return s;
        const moi = { ...s, hoc: [...s.hoc, phan], xong: s.xong || Boolean(xongHet) };
        ghiTienDoKhach(du.cap, moi);
        return moi;
      });
    } else nd.coBan.ghiHocDung(phan, xongHet);
  };
  const ghiLuyen = (phan, id) => {
    if (khach) {
      setPhienKhach((s) => {
        if (s.luyen[phan].includes(id)) return s;
        const moi = { ...s, luyen: { ...s.luyen, [phan]: [...s.luyen[phan], id] } };
        ghiTienDoKhach(du.cap, moi);
        return moi;
      });
    } else nd.coBan.ghiLuyenDung(phan, id);
  };
  const veChinh = () => setMan("chinh");
  useCuonLenDau(man);
  // Màn chào lần đầu (mục 3, 7.106): chỉ cho người chưa đăng nhập, chưa từng chọn khoá
  const [daChao, setDaChao] = useState(false);
  const hienChao = nd.trangThai === "khach" && !daChao && canManChao();

  // Khách đã học trên máy rồi mới đăng nhập tài khoản MỚI: chuyển tiến độ lên tài khoản,
  // không bắt chọn trình độ lại (quyết định 7.106, mục 4a)
  const choNhanTienDo = nd.daDangNhap && !nd.coBan.hocNgay;
  useEffect(() => {
    if (choNhanTienDo) nd.coBan.nhanTienDoKhach(du.cap);
  }, [choNhanTienDo, du.cap, nd.coBan]);

  // Lịch ôn chỉ có các mục từng làm sai (quyết định 7.90, nd.coBan.ghiSai)
  const homNay = chuoiNgay();
  const soCauOn = useMemo(
    () => soCauOnHomNay(nd.coBan.onTap, nd.nhatKy[homNay], homNay),
    [nd.coBan.onTap, nd.nhatKy, homNay],
  );
  // Tài khoản mới đăng nhập lần đầu: chọn trình độ trước khi học (quyết định 7.21)
  const phaiChonTrinhDo = nd.daDangNhap && !nd.coBan.hocNgay && nd.trangThai === "da-dang-nhap";
  const coBai = Boolean(du.bai) && !du.dangTai && !phaiChonTrinhDo;
  const khung = (noiDung, tab = null) => (
    <Khung veTrangChu={veChinh} moCaiDat={moCaiDat} tab={tab} doiTab={doiTabCon}>
      {noiDung}
    </Khung>
  );
  // Thanh dưới ở các màn con: có hỏi lại nếu đang làm dở
  function doiTabCon(t) {
    if (t === TAB_CB.TRANG_CHU) veChinh();
    else moTab(t);
  }

  if (hienChao) return <ManChao xong={() => setDaChao(true)} />;

  // Màn phụ mở từ các ô (Ôn tập, Review, Mục tiêu...): bản đồ ở banDoMan.jsx
  const ManPhu = MAN_PHU[man];
  if (ManPhu) {
    return khung(
      <ManPhu veTrangChu={veChinh} du={du} tienDo={tienDo} khach={khach} soCauOn={soCauOn} moMan={setMan} />,
      TAB_CB.TRANG_CHU,
    );
  }
  if (man === "doi-trinh-do") {
    return khung(<ChonTrinhDo xong={veChinh} quayLai={veChinh} />, TAB_CB.TRANG_CHU);
  }
  if ((man === "hoc" || man === "luyen") && coBai) {
    if (du.laPinyin) {
      return khung(
        <HocPinyinHomNay du={du} tienDo={tienDo} ghiHoc={ghiHoc} veChinh={veChinh} />,
      );
    }
    return khung(
      man === "hoc" ? (
        <HocHangNgay
          du={du}
          khach={khach}
          hoc={tienDo.hoc}
          ghiDung={ghiHoc}
          veTrangChu={veChinh}
          moLuyen={() => setMan("luyen")}
        />
      ) : (
        <LuyenTapHangNgay du={du} khach={khach} luyen={tienDo.luyen} ghiDung={ghiLuyen} veTrangChu={veChinh} />
      ),
    );
  }

  return (
    <main
      className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 pt-8"
      // Chừa chỗ cho thanh tab dưới cố định
      style={{ paddingBottom: "calc(var(--cao-thanh-duoi) + env(safe-area-inset-bottom) + 16px)" }}
    >
      {/* Hàng trên cùng: về màn chọn khoá và nút Cài đặt; khách thêm dải nhắc đăng nhập bên dưới */}
      <div className="-mt-4 mb-2 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={thoatKhoa}
            className="text-chu-mo inline-flex shrink-0 items-center gap-1 text-[length:var(--co-chu-latin-nho)]"
          >
            <BieuTuong ten="quay-lai" co={18} /> Khoá học
          </button>
          <NutCaiDat moCaiDat={moCaiDat} />
        </div>
        {khach && (
          <div className="bg-nen-phu text-chu-mo rounded-[var(--bo-goc-tron)] px-4 py-2.5 text-center text-[length:var(--co-chu-latin-nho)]">
            <NhacDangNhap />
          </div>
        )}
      </div>

      <header className="flex flex-col items-center pt-0 pb-4">
        {/* Logo thu nhỏ (quyết định 7.106, mục 12): chừa chỗ cho tiến độ và các ô học */}
        <Logo rong={64} />
        {/* Tên khoá, thay chữ "Nihongo" dưới logo của Nihongo */}
        <p className="text-nhan-chu m-0 mt-1 text-[length:1.25rem] font-extrabold tracking-wide">Tiếng Trung cơ bản</p>
        {/* Lời chào ngay dưới logo (quyết định 7.22) */}
        {(nd.daDangNhap || nd.dangKhoiPhuc) && (
          <p className="m-0 mt-2 text-center text-[length:var(--co-chu-latin)]">
            {nd.tenDaNho ? "Chào mừng bạn đã quay trở lại, " : "Chào mừng bạn, "}
            <span className="font-bold">{nd.nguoi?.ten || nd.nguoi?.email || nd.tenDaNho}</span>
          </p>
        )}
        {/* Chuỗi ngày + mặt trời hôm nay; bấm mở màn Mục tiêu (7.49, 7.92) */}
        {coBai && (
          <DaiTienDo
            du={du}
            tienDo={tienDo}
            khach={khach}
            chuoi={nd.daDangNhap ? nd.tienDoHomNay.chuoi : 0}
            moMucTieu={() => setMan("muc-tieu")}
          />
        )}
        {!coBai && (
          <p className="text-chu-mo mt-2 mb-0 text-center text-[length:var(--co-chu-latin-nho)]">Mỗi ngày một bình minh mới.</p>
        )}
      </header>

      {phaiChonTrinhDo ? (
        <ChonTrinhDo moDau xong={veChinh} quayLai={veChinh} />
      ) : du.loi ? (
        <LoiTai ten="bài học" />
      ) : (
        <div className="flex flex-col gap-3">
          {du.dangTai || !du.bai ? (
            <DangTai ten="bài hôm nay" />
          ) : (
            <>
              {/* Tóm tắt việc hôm nay (7.98e) */}
              <p className="text-chu-mo m-0 text-center text-[length:var(--co-chu-latin-nho)]">
                <strong className="text-chu">Hôm nay:</strong>
                {!khach && soCauOn > 0 && ` ôn ${soCauOn} câu ·`} bài {soBaiHien(du.bai.so)} {tenCap(du.cap)} (khoảng{" "}
                {phutUocTinh(du, khach ? 0 : soCauOn)} phút)
              </p>
              <OHocHangNgay du={du} khach={khach} phanTram={phanTramHocBai(du, tienDo)} onClick={() => setMan("hoc")} />
            </>
          )}
          {!khach && (
            <OLuaChon
              bieuTuong="on-tap"
              lon
              cam
              tieuDe="Ôn tập"
              moTa="Ôn lại các câu bạn từng làm sai, đúng lúc sắp quên"
              nhanPhu={soCauOn > 0 ? `${soCauOn} câu` : Object.keys(nd.coBan.onTap).length ? "Xong hôm nay" : undefined}
              daXong={soCauOn === 0 && Object.keys(nd.coBan.onTap).length > 0}
              onClick={() => setMan("on-tap")}
            />
          )}
          {coBai &&
            (du.laPinyin ? (
              <OLuyenPinyin onClick={() => setMan("luyen-pinyin")} />
            ) : (
              <>
                {/* Luyện thêm = bài tập sách + luyện thêm của bài hôm nay (quyết định 18.96, mục 7);
                    cấp chưa có giáo trình thì không có (18.99) */}
                {coGiaoTrinh(du.cap) && (
                  <OLuaChon
                    lon
                    noiBat
                    bieuTuong="trac-nghiem"
                    tieuDe="Luyện thêm"
                    moTa="Không bắt buộc · bài tập sách và luyện thêm của bài hôm nay"
                    onClick={() => setMan("luyen-them")}
                  />
                )}
                <OLuyenThem du={du} khach={khach} tienDo={tienDo} onClick={() => setMan("luyen")} />
              </>
            ))}
          {/* Review cuối tuần (mục 13): ô nhỏ trung tính ở cuối trang, mỗi tuần mới dùng một lần;
              khách không thấy (cần đăng nhập mới có số liệu) */}
          {!khach && (
            <OLuaChon
              nho
              bieuTuong="ket-qua"
              tieuDe="Review cuối tuần"
              moTa="Tuần này bạn học được bao nhiêu, so với tuần trước"
              onClick={() => setMan("review")}
            />
          )}
          {/* Đổi khoá / trình độ (Nihongo để trong Cài đặt) */}
          {!phaiChonTrinhDo && (
            <OLuaChon
              nho
              bieuTuong="trinh-do"
              tieuDe="Đổi trình độ"
              moTa="Chọn lại khoá Pinyin hoặc cấp HSK, hoặc làm bài xác nhận trình độ"
              onClick={() => setMan("doi-trinh-do")}
            />
          )}
        </div>
      )}

      {/* Dòng tác giả, luôn hiện (quyết định 18.8) */}
      <p className="text-chu-mo m-0 mt-auto pt-8 text-center text-[length:var(--co-chu-latin-nho)] opacity-80">
        Được xây dựng và phát triển bởi Yuhry Vũ
      </p>

      {!phaiChonTrinhDo && <ThanhDuoiCoBan tabDangMo={TAB_CB.TRANG_CHU} doiTab={doiTabCon} />}
    </main>
  );
}

/**
 * Dải tiến độ dưới logo (quyết định 7.106, mục 12): "HSK 1 · bài 3/15" + thanh tiến độ cả khoá
 * (các bài đã qua + phần đã học của bài hôm nay). Đã đăng nhập: bấm mở màn Mục tiêu và có
 * thêm chuỗi ngày học. Khách: chỉ để xem.
 */
function DaiTienDo({ du, tienDo, khach, chuoi, moMucTieu }) {
  const [dau, cuoi] = BAI_CUA_CAP[du.cap];
  const tong = cuoi - dau + 1;
  const bai = du.soBai - dau + 1;
  const phanTram = ((bai - 1 + phanTramHocBai(du, tienDo) / 100) / tong) * 100;
  const noiDung = (
    <>
      {chuoi > 0 && (
        <span className="flex items-center gap-1">
          <BieuTuong ten="chuoi" co={14} />
          {chuoi} ngày
        </span>
      )}
      <span>{`${tenCap(du.cap)} · bài ${bai}/${tong}`}</span>
      {!khach && <BieuTuong ten="sau" co={14} />}
    </>
  );
  const lop =
    "bg-nhan-nhat text-nhan-chu flex items-center justify-center gap-3 rounded-[var(--bo-goc-tron)] px-3 py-1 text-[length:var(--co-chu-latin-nho)] font-bold";
  return (
    <div className="mt-2 flex w-full max-w-xs flex-col items-stretch gap-1.5">
      {khach ? (
        <div className={lop}>{noiDung}</div>
      ) : (
        <button type="button" onClick={moMucTieu} className={lop}>
          {noiDung}
        </button>
      )}
      <ThanhPhanTram phanTram={phanTram} nhan="Tiến độ khoá học" />
    </div>
  );
}

/**
 * Khung của các màn con: thanh đầu trang (về Trang chủ, Cài đặt), cùng lề với trang chủ. Đang
 * thi / học dở mà bấm thoát thì hỏi lại (quyết định 7.20). `tab` = có thanh dưới; màn Học /
 * Luyện tập không có thanh dưới để tập trung.
 */
function Khung({ veTrangChu, moCaiDat, tab, doiTab, children }) {
  return (
    // Nút Back của điện thoại cũng về Trang chủ, và cũng hỏi lại như trên (7.26)
    <KhungChanThoat back={veTrangChu}>
      {(chanThoat) => (
        <main
          className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 pt-4 pb-6"
          style={tab ? { paddingBottom: "calc(var(--cao-thanh-duoi) + env(safe-area-inset-bottom) + 16px)" } : undefined}
        >
          <ThanhDau veTrangChu={chanThoat(veTrangChu)} moCaiDat={chanThoat(moCaiDat)} />
          {children}
          {tab && (
            <ThanhDuoiCoBan
              tabDangMo={tab}
              doiTab={(t) => (t !== tab || t === TAB_CB.TRANG_CHU) && chanThoat(() => doiTab(t))()}
            />
          )}
        </main>
      )}
    </KhungChanThoat>
  );
}

/**
 * Ô Học tập hằng ngày, tô nền nổi bật (quyết định 7.20). Trên: nhãn, "Bài n ·
 * cấp", % hoàn thành. Dưới: tiêu đề tiếng Trung của bài (có pinyin) và nghĩa tiếng Việt.
 * Nút loa đặt CẠNH nút lớn (không lồng nút trong nút).
 */
function OHocHangNgay({ du, khach, phanTram, onClick }) {
  const { bai, cap } = du;
  const p = Math.max(0, Math.min(100, Math.round(phanTram)));
  return (
    // Xong 100%: chừa chỗ phía trên cho phần dấu V nhô lên
    <div className={`relative ${p >= 100 ? "mt-8" : ""}`}>
      <button
        type="button"
        onClick={onClick}
        className="the-noi-bat flex w-full flex-col gap-3 rounded-[var(--bo-goc)] p-4 text-left transition-[filter] active:brightness-95"
      >
        <div className="flex items-center gap-3">
          <span className="bong-icon bg-white/20 flex h-12 w-12 shrink-0 items-center justify-center rounded-full">
            <BieuTuong ten="hoc-ngay" co={24} />
          </span>
          <div className="bong-chu min-w-0 flex-1">
            <div className="text-[0.75rem] font-extrabold tracking-wider uppercase opacity-90">Học tập hằng ngày</div>
            <div className="text-[length:var(--co-chu-latin)] leading-snug font-bold">
              Bài {soBaiHien(bai.so)} · {TEN_DAY_KHOA[cap] ?? cap}
            </div>
          </div>
          {p >= 100 ? (
            // Học xong 100%: chừa chỗ cho dấu V ở góc trên phải (vẽ ở dưới, 7.100)
            <span className="w-14 shrink-0" />
          ) : khach ? (
            <span className="shrink-0" aria-hidden="true">
              <BieuTuong ten="sau" co={20} />
            </span>
          ) : (
            <NhanTron>{p}% hoàn thành</NhanTron>
          )}
        </div>
        <div className="border-chu-tren-nhan/25 border-t pt-2 pr-14">
          {du.laPinyin ? (
            <p className="m-0 text-[length:1.375rem] font-bold">{bai.tieuDe}</p>
          ) : (
            <ChuHanCoPinyin chu={bai.tieuDe.trung} pinyin={bai.tieuDe.pinyin} coRieng="1.375rem" className="font-bold" />
          )}
          <p className="m-0 mt-1 text-[length:var(--co-chu-latin-nho)] leading-snug opacity-90">
            &ldquo;{bai.tieuDeViet}&rdquo;
          </p>
        </div>
      </button>
      {!du.laPinyin && (
        <NutLoa
          noiDung={bai.tieuDe.trung}
          ngonNgu={NGON_NGU.TRUNG}
          co={44}
          anKhiChuaCoAm
          className="nut-loa-tren-nen absolute right-4 bottom-4"
        />
      )}
      {p >= 100 && <DauXong />}
    </div>
  );
}

/** Ô Luyện thêm (quyết định 7.89, 7.99): làm đúng hết thì có dấu V lớn như ô Học (7.100). */
function OLuyenThem({ du, khach, tienDo, onClick }) {
  const { cau, cacPhan } = useCauLuyenTap(du);
  const luyen = phanTramLuyen(tienDo.luyen, cau, cacPhan);
  return (
    <OLuaChon
      nho
      bieuTuong="luyen-tap"
      tieuDe="Luyện tập hằng ngày"
      moTa={
        khach
          ? `${luyen.tong} câu từ bài hôm nay`
          : `Đã làm đúng ${luyen.dung}/${luyen.tong} câu`
      }
      daXong={luyen.tong > 0 && luyen.dung >= luyen.tong}
      onClick={onClick}
    />
  );
}

function OLuyenPinyin({ onClick }) {
  return (
    <OLuaChon
      lon
      noiBat
      bieuTuong="trac-nghiem"
      tieuDe="Luyện thêm"
      moTa="Không bắt buộc · nghe và phân biệt thanh điệu thêm nhiều lượt"
      onClick={onClick}
    />
  );
}

/** Bài hôm nay của khoá Pinyin (quyết định 18.96, như HocKanaHomNay của Nihongo). */
function HocPinyinHomNay({ du, tienDo, ghiHoc, veChinh }) {
  const daXong = tienDo.hoc.includes("py");
  // Chưa xong và đã trả lời ít nhất một câu thì hỏi lại khi thoát (7.106, mục 14)
  const [daTraLoi, setDaTraLoi] = useState(false);
  useChanThoat(!daXong && daTraLoi ? "hoc" : null);
  const nd = du.nd;
  return (
    <HocPinyin
      key={du.bai.so}
      bai={du.bai}
      cacBai={du.cacBaiPinyin}
      daXong={daXong}
      ghiXong={() => ghiHoc("py", true)}
      khiTraLoi={() => setDaTraLoi(true)}
      quayLai={veChinh}
      nhanQuayLai="Trang chủ"
      sauKhiXong={
        <ChucMung
          tieuDe="Bạn đã học xong bài hôm nay!"
          moTa="Nghe lại các âm mẫu thêm vài lần để tai quen với thanh điệu nhé."
          chuoi={nd.daDangNhap ? nd.tienDoHomNay.chuoi : 0}
        >
          <NutHocTiep veTrangChu={veChinh} />
          <button type="button" className={kieu.nutPhu} onClick={veChinh}>
            Về trang chủ
          </button>
        </ChucMung>
      }
    />
  );
}
