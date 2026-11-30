/* =============================================================================
   THI THỬ HSK — luồng và giao diện theo Thi thử của Riyi Nihongo
   (quyết định 18.59 cho nội dung đề, 18.95 / 18.96 cho luồng làm bài)
   =============================================================================

   Luồng (giống Nihongo):
     Chọn cấp HSK 1–6 → danh sách "Đề số N" của cấp → tổng quan đề (các phần) →
     làm TỪNG PHẦN (Nghe → Đọc → Viết) có đồng hồ riêng, phiếu trả lời, nộp bài →
     kết quả phần (vòng tròn số câu đúng, thẻ đúng/sai/bỏ qua, lưới câu bấm xem
     đáp án + giải thích) → xong hết các phần thì hiện tổng điểm và lưu lịch sử.
   Đang làm một phần, hoặc đã nộp vài phần mà chưa xong cả đề, thì thoát ra (logo,
   nút Back, đổi tab) sẽ hỏi lại vì bài làm mất hết (hoc-ngay/chanThoat.jsx).

   Luật giữ từ Riyi Chinese:
     - Phần NGHE (quyết định 18.60): nút nghe ở đầu trang, phát MỘT MẠCH như thi
       thật, không tua lùi; đang nghe mà bị ngắt (cuộc gọi, khoá màn hình) thì bấm
       là nghe tiếp chỗ dở; nghe hết trọn một lần thì khoá. Nghe hết mới nộp phần
       Nghe được (trừ khi không tải được file nghe). Phần Nghe không có đồng hồ
       đếm ngược, thời gian là độ dài file nghe.
     - Phần ĐỌC và VIẾT mỗi phần một đồng hồ đếm ngược theo thời gian thật ghi
       trong đề (thoiGianPhut), hết giờ thì tự nộp phần đó.
     - Tổng điểm CHỈ tính Nghe + Đọc (thang 200, đạt từ 120); phần Viết chấm
       riêng, không cộng vào tổng (quyết định 18.61).
     - Đề giữ NGUYÊN BẢN: có pinyin chỗ nào là theo đề gốc (CauHoiThi.jsx).

   CÁCH GẮN: <ThiThu quayLai={...} /> dùng được ở bất cứ đâu (Phần 1: tab Khám
   phá; Phần 2: tab Thi thử).
     - quayLai (không bắt buộc): có thì ở màn chọn cấp hiện nút "Quay lại".
     - khungNgoai (mặc định false): ThiThu tự bọc KhungChanThoat riêng để chặn
       thoát khi đang thi. Nơi đã có KhungChanThoat bao ngoài (Phần 2: KhungCoBan)
       phải truyền khungNgoai để logo / thanh dưới của khung ngoài cũng được chặn.
   ============================================================================= */

import { useEffect, useRef, useState } from "react";

import { NutQuayLai, OLuaChon } from "../hoc-ngay/giaoDien.jsx";
import { KhungChanThoat, useChanThoat, useThuThoat } from "../hoc-ngay/chanThoat.jsx";
import { DangTai } from "../hoc-ngay/chung.jsx";
import { useNguoiDung } from "../nguoi-dung/NguoiDung.jsx";
import { NutMoiDangNhap } from "../nguoi-dung/NhacDangNhap.jsx";
import { kieu } from "../luyen-tap/tienIch.js";
import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import HopThoaiXacNhan from "../thanh-phan/HopThoaiXacNhan.jsx";
import { useCuonLenDau, useLopLichSu } from "../thanh-phan/lichSu.js";
import { useThongBao } from "../thanh-phan/ThongBao.jsx";
import VanBanPha from "../thanh-phan/VanBanPha.jsx";
import NhomCau from "./CauHoiThi.jsx";
import KetQuaPhan from "./KetQuaPhan.jsx";
import LichSuDiem from "./LichSuDiem.jsx";
import {
  chamDiem,
  chamPhan,
  daTraLoi,
  donBaiLamDoCu,
  duongDan,
  soCauBoTrong,
  soCauPhan,
  soDeTrongCap,
  taiDanhSachDe,
  taiDe,
  taiGiaiThich,
} from "./duLieuThiThu.js";
import {
  docKetQuaThiThu,
  docLanCuoiKhach,
  ghiKetQuaThiThu,
  lichSuCuaDe,
  luuLanCuoiKhach,
} from "./ketQuaThiThu.js";

const CAC_CAP = [1, 2, 3, 4, 5, 6];

/** "mm:ss" */
function phutGiay(giay) {
  const g = Math.max(0, Math.ceil(giay));
  return `${String(Math.floor(g / 60)).padStart(2, "0")}:${String(g % 60).padStart(2, "0")}`;
}

/** "2026-11-09" → "9/11/2026" */
const ngayVn = (s) => `${Number(s.slice(8, 10))}/${Number(s.slice(5, 7))}/${s.slice(0, 4)}`;

/* =============================================================================
   KHUNG NGOÀI
   ============================================================================= */
export default function ThiThu({ quayLai = null, khungNgoai = false }) {
  const noiDung = <ThiThuNoiDung quayLai={quayLai} />;
  if (khungNgoai) return noiDung;
  // Không có khung chặn thoát bao ngoài: tự bọc một khung riêng
  return <KhungChanThoat>{() => noiDung}</KhungChanThoat>;
}

/* =============================================================================
   CHỌN CẤP → DANH SÁCH ĐỀ
   ============================================================================= */
function ThiThuNoiDung({ quayLai }) {
  const nd = useNguoiDung();
  const uid = nd.daDangNhap ? nd.nguoi?.uid : null;
  const [ds, setDs] = useState(null);
  const [loi, setLoi] = useState(false);
  const [thiThu, setThiThu] = useState({}); // điểm đã lưu trên tài khoản: { [mã]: {lanCuoi, cao, soLan, lich?} }
  const [de, setDe] = useState(null);
  const [capChon, setCapChon] = useState(null);
  const thu = useThuThoat();

  useEffect(() => {
    donBaiLamDoCu();
    taiDanhSachDe()
      .then(setDs)
      .catch(() => setLoi(true));
  }, []);

  useEffect(() => {
    let conSong = true;
    docKetQuaThiThu(uid).then((kq) => conSong && setThiThu(kq));
    return () => {
      conSong = false;
    };
  }, [uid]);

  // Nút Back của điện thoại: rời đề (đang làm dở thì hỏi lại trước)
  useLopLichSu(de !== null, () => thu(() => setDe(null)));
  useCuonLenDau(de?.ma ?? capChon);

  /** Lưu điểm khi xong cả đề. Trả về true nếu lưu được lên tài khoản. */
  async function luuDiem(ma, luu, toiDa) {
    if (!uid) {
      luuLanCuoiKhach(ma, { tong: luu.tong, toiDa });
      return false;
    }
    const moi = await ghiKetQuaThiThu(uid, ma, luu, thiThu[ma], toiDa);
    if (!moi) return false;
    setThiThu((cu) => ({ ...cu, [ma]: moi }));
    return true;
  }

  if (de) {
    return (
      <MotDe
        key={de.ma}
        thongTin={de}
        tenDe={`HSK ${de.cap} · Đề số ${soDeTrongCap(ds, de)}`}
        dangNhap={Boolean(uid)}
        quayLai={() => thu(() => setDe(null))}
        luuDiem={luuDiem}
      />
    );
  }

  // Lần làm gần nhất: tài khoản (lịch sử) hoặc, với khách, bản nhớ trên máy
  const lanCuoi = uid ? {} : docLanCuoiKhach();
  const cacLan = [];
  if (uid && ds) {
    for (const d of ds) {
      const lich = lichSuCuaDe(thiThu[d.ma]);
      lich.forEach((l, i) => cacLan.push({ ...l, ten: `HSK ${d.cap} · Đề số ${soDeTrongCap(ds, d)}`, thuTu: i }));
      const cuoi = lich.at(-1);
      if (cuoi) lanCuoi[d.ma] = { tong: cuoi.t, toiDa: cuoi.m, ngay: cuoi.n ? ngayVn(cuoi.n) : "" };
    }
    cacLan.sort((a, b) => a.n.localeCompare(b.n) || a.thuTu - b.thuTu);
  } else if (ds) {
    for (const [ma, l] of Object.entries(lanCuoi)) lanCuoi[ma] = { ...l, ngay: l.ngay ? ngayVn(l.ngay) : "" };
  }

  return (
    <section className="flex flex-col gap-4">
      {quayLai && capChon === null && <NutQuayLai onClick={quayLai} nhan="Quay lại" />}
      <h1 className="m-0 text-[length:1.375rem] leading-tight font-extrabold">Thi thử HSK</h1>

      {uid ? (
        <LichSuDiem cacLan={cacLan} />
      ) : (
        <div className={`${kieu.khung} text-[length:var(--co-chu-latin-nho)]`}>
          <span className="text-chu-mo">Đăng nhập để lưu điểm mỗi lần thi và xem biểu đồ tiến bộ.</span>
          <NutMoiDangNhap nhan="Đăng nhập" className={kieu.nutPhu} />
        </div>
      )}

      {loi && <p className="text-sai m-0">Không tải được danh sách đề. Hãy kiểm tra mạng rồi mở lại.</p>}
      {!ds && !loi && <DangTai ten="danh sách đề" soKhung={2} />}

      {ds && capChon === null && (
        <>
          <p className={kieu.chuNho}>
            Chọn cấp độ để xem các đề. Phần Nghe nghe một mạch, các phần Đọc và Viết có đồng hồ
            riêng như khi thi. Tổng điểm tính từ Nghe + Đọc (thang 200, đạt từ 120); phần Viết chấm
            riêng, không cộng vào tổng.
          </p>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Chọn cấp thi thử">
            {CAC_CAP.map((c) => {
              const soDe = ds.filter((d) => d.cap === c).length;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCapChon(c)}
                  className="the-noi-bat flex flex-col items-center gap-0.5 rounded-[var(--bo-goc)] px-1 py-4 transition-[filter] active:brightness-95"
                >
                  <span className="bong-chu text-[length:1.375rem] font-extrabold">HSK {c}</span>
                  <span className="text-[0.75rem] opacity-90">{soDe ? `${soDe} đề` : "Sắp có"}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {ds && capChon !== null && (
        <>
          <NutQuayLai onClick={() => setCapChon(null)} nhan="Chọn cấp khác" />
          <h2 className={kieu.nhanTieuDe}>Đề HSK {capChon}</h2>
          {ds.some((d) => d.cap === capChon) ? (
            ds
              .filter((d) => d.cap === capChon)
              .map((d, i) => (
                <ODe key={d.ma} d={d} so={i + 1} lanCuoi={lanCuoi[d.ma]} mo={() => setDe(d)} />
              ))
          ) : (
            <p className={kieu.chuNho}>Chưa có đề HSK {capChon}. Bạn thử chọn cấp khác nhé.</p>
          )}
        </>
      )}
    </section>
  );
}

/** Một ô đề trong danh sách. */
function ODe({ d, so, lanCuoi, mo }) {
  return (
    <OLuaChon
      bieuTuong="thi-thu"
      tieuDe={`Đề số ${so}`}
      nhanTieuDe={`HSK ${d.cap}`}
      moTa={
        lanCuoi
          ? `Đề mẫu theo tiêu chuẩn HSK · Lần trước${lanCuoi.ngay ? ` (${lanCuoi.ngay})` : ""}: ${lanCuoi.tong}/${lanCuoi.toiDa ?? 200} điểm`
          : "Đề mẫu theo tiêu chuẩn HSK"
      }
      onClick={mo}
    />
  );
}

/* =============================================================================
   MỘT ĐỀ: tổng quan các phần → làm từng phần → kết quả phần → tổng điểm
   ============================================================================= */
function MotDe({ thongTin, tenDe, dangNhap, quayLai, luuDiem }) {
  const ma = thongTin.ma;
  const hienThongBao = useThongBao();
  const [de, setDe] = useState(null);
  const [loiTai, setLoiTai] = useState(false);
  const [giaiThich, setGiaiThich] = useState(null);
  const [traLoi, setTraLoi] = useState({}); // đáp án các phần đã nộp (số câu → đáp án)
  const [phu, setPhu] = useState({}); // trạng thái phụ từng câu (HSK 6 缩写)
  const [daNop, setDaNop] = useState({}); // { [mã phần]: true }
  const [dangLam, setDangLam] = useState(null); // vị trí phần đang làm
  const [xemKq, setXemKq] = useState(null); // vị trí phần đang xem kết quả
  const [hoiBatDau, setHoiBatDau] = useState(false);
  const [hoiLamLai, setHoiLamLai] = useState(false);
  // Lưu điểm lên tài khoản: null | "dang" | "xong" | "loi"
  const [trangThaiLuu, setTrangThaiLuu] = useState(null);
  const [lan, setLan] = useState(0); // đổi khi làm lại đề, để dựng lại màn làm bài

  useEffect(() => {
    let conDung = true;
    taiDe(ma, thongTin.version)
      .then((d) => conDung && setDe(d))
      .catch(() => conDung && setLoiTai(true));
    // Giải thích từng câu: chưa có file thì null, không báo lỗi
    taiGiaiThich(ma).then((gt) => conDung && setGiaiThich(gt));
    return () => {
      conDung = false;
    };
  }, [ma, thongTin.version]);

  const soPhan = de?.phan.length ?? 0;
  const soDaNop = Object.keys(daNop).length;
  const xongHet = de !== null && soDaNop === soPhan;
  // Đang làm một phần, hoặc đã nộp một phần mà chưa xong cả đề: thoát ra sẽ mất
  // hết bài làm, nên hỏi lại trước
  const dangDo = dangLam !== null || (soDaNop > 0 && !xongHet);
  useChanThoat(dangDo ? "thi" : null);
  const thu = useThuThoat();
  // Nút Back: đang làm một phần thì hỏi lại; đang xem kết quả phần thì về đề
  useLopLichSu(dangLam !== null, () => thu(() => setDangLam(null)));
  useLopLichSu(xemKq !== null, () => setXemKq(null));
  useCuonLenDau(`${dangLam}-${xemKq}-${lan}`);

  // Tải lại / đóng tab giữa chừng: trình duyệt cũng hỏi lại
  useEffect(() => {
    if (!dangDo) return undefined;
    const chan = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", chan);
    return () => window.removeEventListener("beforeunload", chan);
  }, [dangDo]);

  const nutThoat = <NutQuayLai onClick={quayLai} nhan="Danh sách đề" />;

  if (loiTai) {
    return (
      <section className="flex flex-col gap-4">
        {nutThoat}
        <p className="text-sai m-0">Không tải được đề thi. Hãy kiểm tra mạng rồi thử lại.</p>
      </section>
    );
  }
  if (!de) return <DangTai ten="đề thi" soKhung={3} />;

  /** Nộp xong một phần: gộp đáp án, hiện kết quả phần; xong cả đề thì chấm và lưu điểm. */
  function nopPhan(i, traLoiPhan, phuPhan) {
    const p = de.phan[i];
    const tl = { ...traLoi, ...traLoiPhan };
    const daNopMoi = { ...daNop, [p.ma]: true };
    setTraLoi(tl);
    setPhu((cu) => ({ ...cu, ...phuPhan }));
    setDaNop(daNopMoi);
    setDangLam(null);
    setXemKq(i);
    if (de.phan.every((x) => daNopMoi[x.ma])) {
      const diem = chamDiem(de, tl);
      const luu = {
        nghe: diem.phan.nghe?.diem ?? 0,
        doc: diem.phan.doc?.diem ?? 0,
        tong: diem.tong,
        dat: diem.dat,
        ...(diem.phan.viet?.soCau ? { viet: { dung: diem.phan.viet.dung, soCau: diem.phan.viet.soCau } } : {}),
        luc: new Date().toISOString(),
      };
      if (dangNhap) {
        setTrangThaiLuu("dang");
        luuDiem(ma, luu, diem.tongToiDa).then((ok) => {
          setTrangThaiLuu(ok ? "xong" : "loi");
          if (!ok) hienThongBao("Chưa lưu được điểm lên tài khoản. Hãy kiểm tra mạng.", 4);
        });
      } else {
        luuDiem(ma, luu, diem.tongToiDa);
      }
    }
  }

  function lamLai() {
    setTraLoi({});
    setPhu({});
    setDaNop({});
    setTrangThaiLuu(null);
    setHoiLamLai(false);
    setXemKq(null);
    setLan((n) => n + 1);
  }

  // ----- Đang làm một phần -----
  if (dangLam !== null) {
    const p = de.phan[dangLam];
    return (
      <LamPhan
        key={`${p.ma}-${lan}`}
        maDe={ma}
        phan={p}
        tenDe={tenDe}
        viTri={dangLam}
        soPhan={soPhan}
        nop={(tl, ph) => nopPhan(dangLam, tl, ph)}
      />
    );
  }

  // ----- Kết quả một phần -----
  if (xemKq !== null) {
    const p = de.phan[xemKq];
    return (
      <KetQuaPhan
        maDe={ma}
        de={de}
        phan={p}
        traLoi={traLoi}
        phu={phu}
        giaiThich={giaiThich}
        quayLai={() => setXemKq(null)}
      />
    );
  }

  // ----- Tổng quan đề -----
  const tiepTheo = de.phan.findIndex((p) => !daNop[p.ma]);
  const diem = chamDiem(de, traLoi);
  const tongPhut = de.phan.reduce((t, p) => t + (p.thoiGianPhut ?? 0), 0);
  return (
    <section className="flex flex-col gap-4">
      {nutThoat}
      <div className={kieu.khung}>
        <h1 className="m-0 text-[length:1.375rem] leading-tight font-extrabold">{tenDe}</h1>
        <p className={kieu.chuNho}>Đề mẫu theo tiêu chuẩn HSK</p>
      </div>

      {de.phan.map((p, i) => {
        const xong = Boolean(daNop[p.ma]);
        const kq = chamPhan(p, traLoi);
        return (
          <OLuaChon
            key={p.ma}
            // Chưa làm: ô chỉ để xem. Làm xong thì bấm được để xem kết quả phần
            chiXem={!xong}
            tieuDe={
              <span className="flex flex-col gap-0.5">
                <span>{p.tenViet}</span>
                <span
                  lang="zh-CN"
                  className="font-trung text-chu-mo text-[length:var(--co-chu-latin-nho)] font-semibold"
                >
                  {p.ten}
                </span>
              </span>
            }
            moTa={
              !xong
                ? `${soCauPhan(p)} câu · ${p.thoiGianPhut ? `${p.thoiGianPhut} phút` : "nghe một mạch, không tua lại"}`
                : kq.soCau > 0
                  ? `Đúng ${kq.dung}/${kq.soCau} câu${kq.khongCham ? ` · ${kq.khongCham} câu viết tự do không chấm` : ""} · bấm để xem chi tiết`
                  : `${kq.khongCham} câu viết tự do không chấm · bấm để xem lại`
            }
            daXong={xong}
            onClick={() => (xong ? setXemKq(i) : setDangLam(i))}
          />
        );
      })}

      {tiepTheo >= 0 && (
        <button
          type="button"
          className={kieu.nutChinh}
          onClick={() => (soDaNop > 0 ? setDangLam(tiepTheo) : setHoiBatDau(true))}
        >
          {soDaNop > 0 ? "Làm phần tiếp theo" : "Bắt đầu làm bài"}
          <BieuTuong ten="sau" co={18} />
        </button>
      )}

      {hoiBatDau && (
        <HopThoaiXacNhan
          tieuDe="Sẵn sàng làm bài?"
          noiDung={
            <p className="m-0 leading-relaxed">
              Hãy chắc chắn rằng bạn có đủ thời gian để tập trung tuyệt đối: phần Nghe phát một mạch
              và không tua lại được
              {tongPhut > 0 ? `, các phần Đọc và Viết có đồng hồ riêng (tổng ${tongPhut} phút)` : ""}.
              Đây là bài thi mô phỏng giống kỳ thi thật. Nếu bạn thoát ra giữa chừng, toàn bộ kết quả
              sẽ không được lưu lại và phải làm lại từ đầu.
            </p>
          }
          nutXacNhan="Bắt đầu làm bài"
          nutHuy="Để sau"
          khiHuy={() => setHoiBatDau(false)}
          khiXacNhan={() => {
            setHoiBatDau(false);
            setDangLam(tiepTheo);
          }}
        />
      )}

      {xongHet && (
        <TongDiem de={de} diem={diem} dangNhap={dangNhap} trangThaiLuu={trangThaiLuu} />
      )}

      {xongHet && (
        <button type="button" className={kieu.nutPhu} onClick={() => setHoiLamLai(true)}>
          <BieuTuong ten="lam-lai" co={16} />
          Làm lại đề này từ đầu
        </button>
      )}
      {hoiLamLai && (
        <HopThoaiXacNhan
          tieuDe="Làm lại đề này?"
          noiDung={<p className="m-0">Bài làm hiện tại sẽ bị xoá để làm lại từ đầu. Điểm đã lưu vẫn giữ.</p>}
          nutXacNhan="Làm lại"
          nutHuy="Thôi"
          khiXacNhan={lamLai}
          khiHuy={() => setHoiLamLai(false)}
        />
      )}
    </section>
  );
}

/** Tổng điểm khi xong mọi phần: Nghe + Đọc thang 200, đạt / chưa đạt, Viết chấm riêng. */
function TongDiem({ de, diem, dangNhap, trangThaiLuu }) {
  return (
    <div className={`${kieu.khung} items-center text-center`}>
      <p className={kieu.nhanTieuDe}>Kết quả</p>
      <p className="m-0 text-[2.75rem] leading-none font-extrabold tabular-nums">
        {diem.tong}
        <span className="text-chu-mo text-[length:var(--co-chu-latin)] font-bold">/{diem.tongToiDa}</span>
      </p>
      <p className={`m-0 text-[length:var(--co-chu-latin)] font-bold ${diem.dat ? "text-dung" : "text-sai"}`}>
        {diem.dat ? "✓ Đạt" : "✗ Chưa đạt"}
        <span className="text-chu-mo font-semibold"> (cần {de.diemDat ?? 120} điểm)</span>
      </p>
      <p className={`${kieu.chuNho} font-semibold`}>Tổng điểm chỉ tính Nghe + Đọc (mỗi phần {de.diemMoiPhan ?? 100} điểm).</p>
      <div className="mt-2 grid w-full grid-cols-2 gap-2">
        {de.phan
          .filter((p) => p.ma !== "viet")
          .map((p) => {
            const d = diem.phan[p.ma];
            return (
              <div key={p.ma} className="bg-nen-phu rounded-[var(--bo-goc-nho)] px-3 py-2">
                <p className="text-chu-mo m-0 text-[length:var(--co-chu-latin-nho)] font-semibold">{p.tenViet}</p>
                <p className="m-0 text-[length:var(--co-chu-latin)] font-bold tabular-nums">
                  {d.diem}/{d.diemToiDa}
                </p>
                <p className="text-chu-mo m-0 text-[length:var(--co-chu-latin-nho)] tabular-nums">
                  Đúng {d.dung}/{d.soCau} câu
                </p>
              </div>
            );
          })}
      </div>
      {diem.phan.viet && (
        <div className="bg-nen-phu w-full rounded-[var(--bo-goc-nho)] px-3 py-2 text-left">
          <p className="text-chu-mo m-0 text-[length:var(--co-chu-latin-nho)] font-semibold">
            Viết (không tính vào tổng)
          </p>
          <p className="m-0 text-[length:var(--co-chu-latin-nho)]">
            {diem.phan.viet.soCau > 0 && `Đúng ${diem.phan.viet.dung}/${diem.phan.viet.soCau} câu chấm được. `}
            {diem.phan.viet.khongCham > 0 &&
              `${diem.phan.viet.khongCham} câu viết tự do không chấm, xem lại để tự so với bài.`}
          </p>
        </div>
      )}
      <p className={`${kieu.chuNho} mt-1`}>
        {!dangNhap
          ? "Bạn đang ở chế độ khách nên điểm không được lưu."
          : trangThaiLuu === "dang"
            ? "Đang lưu điểm vào tài khoản..."
            : trangThaiLuu === "loi"
              ? "Chưa lưu được điểm vào tài khoản (lỗi mạng)."
              : trangThaiLuu === "xong"
                ? "Điểm đã được lưu vào tài khoản."
                : ""}
      </p>
    </div>
  );
}

/* =============================================================================
   LÀM MỘT PHẦN: đồng hồ, trình nghe (phần Nghe), các nhóm câu, phiếu trả lời
   ============================================================================= */
function LamPhan({ maDe, phan, tenDe, viTri, soPhan, nop }) {
  const laNghe = phan.ma === "nghe";
  const [traLoi, setTraLoi] = useState({});
  const [phu, setPhu] = useState({});
  const [nghe, setNghe] = useState({ xong: false });
  const [loiAmThanh, setLoiAmThanh] = useState(false);
  const [moPhieu, setMoPhieu] = useState(false);
  const [hoiNop, setHoiNop] = useState(false);
  // Đồng hồ: mốc hết giờ đặt MỘT lần lúc vào phần (phần Nghe không có đồng hồ)
  const [ketThuc] = useState(() => (phan.thoiGianPhut ? Date.now() + phan.thoiGianPhut * 60 * 1000 : null));
  const [conLai, setConLai] = useState(phan.thoiGianPhut ? phan.thoiGianPhut * 60 : null);
  const daNop = useRef(false);

  const chon = (so, gt) => setTraLoi((b) => ({ ...b, [so]: gt }));
  const capNhatPhu = (so, thay) => setPhu((b) => ({ ...b, [so]: { ...b[so], ...thay } }));

  // Nộp bài (bấm nút, hoặc tự nộp khi hết giờ). Chỉ nộp MỘT lần.
  const nopBai = () => {
    if (daNop.current) return;
    daNop.current = true;
    setHoiNop(false);
    nop(traLoi, phu);
  };
  const nopRef = useRef(nopBai);
  useEffect(() => {
    nopRef.current = nopBai;
  });

  useEffect(() => {
    if (!ketThuc) return undefined;
    const hen = setInterval(() => {
      const s = (ketThuc - Date.now()) / 1000;
      setConLai(s);
      if (s <= 0) nopRef.current(); // hết giờ: tự nộp
    }, 500);
    return () => clearInterval(hen);
  }, [ketThuc]);

  const tong = soCauPhan(phan);
  const soDaChon = tong - soCauBoTrong(phan, traLoi);
  const sapHet = conLai !== null && conLai <= 60;
  const choNghe = laNghe && !nghe.xong && !loiAmThanh; // chưa nghe hết thì chưa nộp được

  return (
    <section className="flex flex-col gap-6 pb-28">
      {/* Thanh dính trên cùng: đang ở phần nào, đồng hồ, nộp bài */}
      <div
        className="border-vien bg-nen-noi sticky z-30 flex items-center gap-2 rounded-[var(--bo-goc)] border px-3 py-2 shadow-[0_2px_8px_var(--bong)]"
        style={{ top: "calc(max(var(--cao-thanh-tren), var(--cao-thanh-dau)) + env(safe-area-inset-top) + 0.5rem)" }}
      >
        <div className="min-w-0 flex-1">
          <p className="m-0 truncate font-bold">
            {phan.tenViet} · {viTri + 1}/{soPhan}
          </p>
          <p className="text-chu-mo m-0 truncate text-[length:0.75rem]">{tenDe}</p>
        </div>
        {conLai !== null && (
          <span
            className={`flex items-center gap-1.5 font-mono text-[length:1.125rem] font-bold tabular-nums ${sapHet ? "text-sai" : "text-nhan-chu"}`}
            role="timer"
            aria-label={`Thời gian làm bài còn ${Math.ceil(Math.max(0, conLai) / 60)} phút`}
          >
            <BieuTuong ten="dong-ho" co={16} />
            {phutGiay(conLai)}
          </span>
        )}
        <button type="button" className={kieu.nutPhu} disabled={choNghe} onClick={() => setHoiNop(true)}>
          Nộp bài
        </button>
      </div>

      <TieuDePhan phan={phan} />

      {laNghe && (
        <TrinhNghe
          src={duongDan(maDe, phan.amThanh)}
          xong={nghe.xong}
          khiXong={() => setNghe({ xong: true })}
          khiLoi={() => setLoiAmThanh(true)}
        />
      )}

      {phan.nhom.map((nhom, i) => (
        <NhomCau
          key={`${i}-${nhom.tieuDe}`}
          maDe={maDe}
          phanMa={phan.ma}
          nhom={nhom}
          traLoi={traLoi}
          chon={chon}
          phu={phu}
          capNhatPhu={capNhatPhu}
        />
      ))}

      {choNghe && (
        <p className={`${kieu.chuNho} text-center`}>Nghe hết bài nghe thì mới nộp được phần Nghe.</p>
      )}

      {/* Nút mở phiếu trả lời nổi ở đáy, nằm trên thanh dưới của app */}
      <div
        className="pointer-events-none fixed inset-x-0 z-30 flex justify-center px-3"
        style={{ bottom: "calc(var(--cao-thanh-duoi) + env(safe-area-inset-bottom) + 0.75rem)" }}
      >
        <button
          type="button"
          className={`${kieu.nutChinh} pointer-events-auto shadow-[0_4px_16px_var(--bong)]`}
          onClick={() => setMoPhieu(true)}
        >
          Phiếu trả lời ({soDaChon}/{tong})
        </button>
      </div>

      {moPhieu && (
        <PhieuTraLoi phan={phan} traLoi={traLoi} dong={() => setMoPhieu(false)} />
      )}

      {hoiNop && (
        <HopThoaiXacNhan
          tieuDe="Nộp phần này?"
          noiDung={
            <p className="m-0 leading-relaxed">
              Bạn đã trả lời {soDaChon}/{tong} câu
              {conLai !== null ? `, còn ${phutGiay(conLai)}` : ""}. Nộp rồi thì không sửa được nữa.
            </p>
          }
          nutXacNhan="Nộp bài"
          nutHuy="Làm tiếp"
          khiHuy={() => setHoiNop(false)}
          khiXacNhan={nopBai}
        />
      )}
    </section>
  );
}

/**
 * Phiếu trả lời: lưới số câu theo nhóm, ô đã trả lời tô màu; bấm một ô thì đóng
 * phiếu và cuộn tới câu đó.
 */
function PhieuTraLoi({ phan, traLoi, dong }) {
  useLopLichSu(true, dong); // nút Back của điện thoại đóng phiếu
  const toiCau = (so) => {
    dong();
    setTimeout(() => {
      document.getElementById(`cau-${so}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--mo-dan)]" onClick={dong}>
      <div
        className="bg-nen-noi border-vien max-h-[75vh] w-full max-w-xl overflow-y-auto rounded-t-[var(--bo-goc-lon)] border p-4"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Phiếu trả lời"
      >
        <div className="mb-3 flex items-center justify-between">
          <p className="m-0 font-bold">Phiếu trả lời · {phan.tenViet}</p>
          <button type="button" className={kieu.nutPhu} onClick={dong}>
            Xem đề
          </button>
        </div>
        {phan.nhom.map((nhom, i) => (
          <div key={`${i}-${nhom.tieuDe}`} className="mb-3 flex flex-col gap-1.5">
            <p className="text-chu-mo m-0 text-[length:0.8125rem] font-bold">
              <VanBanPha noiDung={nhom.tieuDe} />
            </p>
            <div className="flex flex-wrap gap-1.5">
              {nhom.cau.map((c) => {
                const lam = daTraLoi(traLoi[c.so]);
                return (
                  <button
                    key={c.so}
                    type="button"
                    aria-label={`Câu ${c.so}${lam ? ", đã trả lời" : ", chưa trả lời"}`}
                    onClick={() => toiCau(c.so)}
                    className={`h-10 w-10 shrink-0 rounded-full border-2 text-[length:var(--co-chu-latin-nho)] font-bold tabular-nums ${
                      lam ? "border-nhan bg-nhan text-chu-tren-nhan" : "border-vien"
                    }`}
                  >
                    {c.so}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Tiêu đề một phần thi, đúng như đề: 一、听力 / 二、阅读 / 三、书写. */
function TieuDePhan({ phan }) {
  const so = { nghe: "一", doc: "二", viet: "三" }[phan.ma];
  return (
    <header className="flex flex-col items-center gap-1 text-center">
      <h2 className="m-0 text-[length:1.5rem] font-bold tracking-[0.35em]">
        <VanBanPha noiDung={`${so}、${phan.ten}`} />
      </h2>
      <p className="text-chu-mo m-0 text-[length:var(--co-chu-latin-nho)]">{phan.tenViet}</p>
    </header>
  );
}

/* -----------------------------------------------------------------------------
   TRÌNH NGHE: chỉ một nút phát, không tua lùi (ai tua lùi, ví dụ bằng nút trên
   màn hình khoá, thì bị đưa về chỗ xa nhất đã nghe).
   Quyết định 18.60: thoát ra / tải lại là làm lại cả bài từ đầu (bài làm chỉ nằm
   trong bộ nhớ). Còn trong cùng một lần làm mà bị ngắt (cuộc gọi, khoá màn hình)
   thì nút "Nghe tiếp từ mm:ss" phát tiếp chỗ dở.
   ----------------------------------------------------------------------------- */
function TrinhNghe({ src, xong, khiXong, khiLoi }) {
  const hienThongBao = useThongBao();
  const am = useRef(null);
  const [dangPhat, setDangPhat] = useState(false);
  const [giay, setGiay] = useState(0);
  const [thoiLuong, setThoiLuong] = useState(0);
  const [loi, setLoi] = useState(false);
  const [daPhat, setDaPhat] = useState(false); // đã bấm phát trong lần làm này chưa
  const xaNhat = useRef(0);

  function phat() {
    const a = am.current;
    if (!a) return;
    // play() phải gọi NGAY trong lần bấm (iPhone chặn phát tự động)
    a.play()
      .then(() => setDaPhat(true))
      .catch(() => hienThongBao("Không phát được file nghe. Hãy bấm lại.", 4));
  }

  function khiChay() {
    const t = am.current.currentTime;
    xaNhat.current = Math.max(xaNhat.current, t);
    setGiay(t);
  }

  function khiTua() {
    const a = am.current;
    if (a.currentTime < xaNhat.current - 1) a.currentTime = xaNhat.current;
  }

  const tiLe = thoiLuong ? Math.min(1, giay / thoiLuong) : 0;

  return (
    <div className="border-vien bg-nen-noi flex flex-col gap-3 rounded-[var(--bo-goc)] border p-4">
      <audio
        ref={am}
        src={src}
        preload="auto"
        onLoadedMetadata={(e) => setThoiLuong(e.currentTarget.duration)}
        onTimeUpdate={khiChay}
        onSeeking={khiTua}
        onPlay={() => setDangPhat(true)}
        onPause={() => setDangPhat(false)}
        onEnded={() => {
          setDangPhat(false);
          khiXong();
        }}
        onError={() => {
          setLoi(true);
          khiLoi();
        }}
      />

      {loi ? (
        <p className="text-sai m-0 font-semibold">
          Không tải được file nghe. Hãy kiểm tra mạng rồi mở lại đề. Tạm thời vẫn nộp phần Nghe được.
        </p>
      ) : xong ? (
        <p className="text-dung m-0 font-bold">✓ Đã nghe xong. Bài nghe chỉ được nghe một lần.</p>
      ) : dangPhat ? (
        <p className="m-0 flex items-center gap-2 font-bold">
          <BieuTuong ten="nghe" co={20} />
          Đang phát, hãy làm bài trong lúc nghe...
        </p>
      ) : (
        <>
          <button type="button" onClick={phat} className={`${kieu.nutChinh} self-stretch`}>
            <BieuTuong ten="nghe" />
            {daPhat ? `Nghe tiếp từ ${phutGiay(giay)}` : "Bắt đầu nghe"}
          </button>
          <p className={kieu.chuNho}>
            {daPhat
              ? "Bài nghe vừa bị ngắt, bấm để nghe tiếp chỗ đang dở."
              : "Bài nghe phát một mạch từ đầu tới cuối, không tua lại được. Hãy làm bài trong lúc nghe."}
          </p>
        </>
      )}

      {(daPhat || xong) && !loi && (
        <div className="flex items-center gap-3">
          <div
            className="bg-nen-phu h-2 flex-1 overflow-hidden rounded-[var(--bo-goc-tron)]"
            role="progressbar"
            aria-label="Tiến độ bài nghe"
            aria-valuenow={Math.round(tiLe * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="bg-nhan h-full rounded-[var(--bo-goc-tron)]" style={{ width: `${(xong ? 1 : tiLe) * 100}%` }} />
          </div>
          {thoiLuong > 0 && !xong && (
            <span className="text-chu-mo text-[length:var(--co-chu-latin-nho)] tabular-nums">
              còn {phutGiay(thoiLuong - giay)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
