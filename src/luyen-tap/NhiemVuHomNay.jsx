/* =============================================================================
   NHIỆM VỤ HÔM NAY: phần dùng chung cho màn Bài hôm nay và 3 tab
   Chữ Hán / Từ vựng / Ngữ pháp (GĐ 10, quyết định 18.26)
   =============================================================================

   Nút luyện tập ở mỗi tab CHÍNH LÀ các bước của bài hôm nay: làm ở tab hay ở
   màn Bài hôm nay đều tính chung một tiến độ (nd.loTrinh.buoc).

     useBaiHomNay()         dữ liệu đầy đủ của các mục hôm nay
     useNhiemVu(...)        mở một bước (lượt luyện tập hoặc trò chơi)
     <NutNhiemVu phan=... /> các nút bước của một phần, có trạng thái
   ============================================================================= */

import { useEffect, useMemo, useState } from "react";

import { taiDanhSachAmTiet } from "../am-thanh/phatAm.js";
import { taiChuHan, taiNguPhap, taiTuVung } from "../du-lieu/taiDuLieu.js";
import { useNguoiDung } from "../nguoi-dung/NguoiDung.jsx";
import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import {
  CAC_PHAN,
  TAT_CA_BUOC,
  cacVanChoBuoc,
  cauHoiChoBuoc,
  layBai,
  noiDungTuMuc,
} from "./baiHoc.js";
import PhienLuyenTap from "./PhienLuyenTap.jsx";
import { kieu } from "./tienIch.js";
import TroChoiLatThe from "./TroChoiLatThe.jsx";

// Tải một lần cho cả app (các tab dùng chung), lỗi thì cho tải lại lần sau
let loiHua = null;
function taiDuLieuBai() {
  if (!loiHua) {
    loiHua = Promise.all([taiChuHan(), taiTuVung(), taiNguPhap()]).then(([ch, tv, np]) => ({
      chuHan: new Map(ch.map((c) => [c.id, c])),
      danhSachChu: ch,
      tuVung: { danhSach: tv.danhSach, map: new Map(tv.danhSach.map((t) => [t.id, t])) },
      danhMucChuDe: tv.danhMucChuDe,
      nguPhap: new Map(np.map((d) => [d.id, d])),
      danhSachNguPhap: np,
    }));
    loiHua.catch(() => {
      loiHua = null;
    });
  }
  return loiHua;
}

/**
 * Dữ liệu của bài hôm nay.
 * @returns {{ du, loi, bai, noiDung }} noiDung = {chu, chuViet, chuGame, tu, np, them}
 */
export function useBaiHomNay() {
  const nd = useNguoiDung();
  const [du, setDu] = useState(null);
  const [loi, setLoi] = useState(false);

  useEffect(() => {
    let conSong = true;
    taiDuLieuBai()
      .then((d) => conSong && setDu(d))
      .catch(() => conSong && setLoi(true));
    return () => {
      conSong = false;
    };
  }, []);

  const them = nd.loTrinh.them;
  const noiDung = useMemo(() => noiDungTuMuc(nd.mucHomNay, du, them), [nd.mucHomNay, du, them]);
  const bai = nd.duongLoTrinh ? layBai(nd.duongLoTrinh, nd.loTrinh.bai) : null;
  return { du, loi, bai, noiDung };
}

/**
 * Mở một bước của bài hôm nay.
 * @returns {{ batDau: Function, manHinh: JSX|null }} manHinh khác null thì tab
 *          phải hiện nó thay cho nội dung thường (đang làm bước đó).
 */
export function useNhiemVu(noiDung, du, soBai) {
  const nd = useNguoiDung();
  const [dangLam, setDangLam] = useState(null);

  // Bước luyện nghe cần biết âm tiết nào có file tiếng trước khi ra câu hỏi,
  // nên chờ tải xong danh sách rồi mới mở màn hình luyện tập.
  async function batDau(maBuoc) {
    if (maBuoc === "nghe-chon-am") await taiDanhSachAmTiet();
    setDangLam(maBuoc);
  }

  let manHinh = null;
  if (dangLam && noiDung && du) {
    const buoc = TAT_CA_BUOC.find((b) => b.ma === dangLam);
    const tieuDe = soBai ? `Bài ${soBai}: ${buoc.nhan}` : buoc.nhan;
    const xong = () => nd.hoanThanhBuoc(dangLam);
    const veLai = () => setDangLam(null);
    manHinh = buoc.laGame ? (
      <TroChoiLatThe
        key={dangLam}
        tieuDe={tieuDe}
        cacVan={cacVanChoBuoc(dangLam, noiDung)}
        khoaKyLuc={dangLam === "chu-lat-the" ? "chu-han" : "tu-vung"}
        quayLai={veLai}
        khiXong={xong}
      />
    ) : (
      <PhienLuyenTap
        key={dangLam}
        tieuDe={tieuDe}
        taoDanhSach={() => cauHoiChoBuoc(dangLam, noiDung, du)}
        quayLai={veLai}
        lamLaiKhiSai
        khiXong={xong}
      />
    );
  }
  return { batDau, manHinh };
}

/**
 * Các nút bước của một phần. GĐ 12 (quyết định 18.42): làm bước nào TRƯỚC
 * cũng được, không bắt buộc theo thứ tự nữa — miễn xong hết các bước thì
 * mục đó mới tính là đã học.
 */
export function NutNhiemVu({ maPhan, batDau, sanSang = true }) {
  const nd = useNguoiDung();
  const phan = CAC_PHAN.find((p) => p.ma === maPhan);
  const buocXong = nd.loTrinh.buoc;
  return (
    <div className="flex flex-wrap gap-2">
      {phan.buoc.map((b) => {
        const xong = buocXong.includes(b.ma);
        return (
          <button
            key={b.ma}
            type="button"
            onClick={() => batDau(b.ma)}
            disabled={!sanSang}
            aria-label={`${b.nhan}${xong ? ", đã xong" : ""}`}
            className={xong ? kieu.nutDaXong : kieu.nutChinh}
          >
            <BieuTuong ten={xong ? "kiem-tra" : b.bieuTuong} />
            {b.nhan}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Khung "Nhiệm vụ hôm nay" của một tab: tiêu đề, các nút bước, dòng ghi chú.
 *
 * `idsHomNay` (GĐ 12, quyết định 18.42): mã các mục hôm nay của phần này
 * (ví dụ 5-6 chữ Hán, 10-20 từ). Có mảng này thì tiến độ hiện theo SỐ MỤC ĐÃ
 * ĐƯỢC ĐÁNH DẤU "ĐÃ HỌC" (x/N, N tự tăng khi có mục cộng thêm từ hôm qua),
 * không phải theo số bước nữa. Không truyền thì giữ cách đếm bước cũ (dùng
 * cho phần Luyện nghe, chỉ có một bước, không có danh sách mục riêng).
 */
export function KhungNhiemVu({ maPhan, batDau, ghiChu, sanSang = true, idsHomNay = null }) {
  const nd = useNguoiDung();
  const phan = CAC_PHAN.find((p) => p.ma === maPhan);
  const soXongBuoc = phan.buoc.filter((b) => nd.loTrinh.buoc.includes(b.ma)).length;
  const soDaHoc = idsHomNay ? idsHomNay.filter((id) => nd.daHoc[id]).length : null;
  const daXong = idsHomNay ? soDaHoc === idsHomNay.length : soXongBuoc === phan.buoc.length;
  return (
    <div className={`${kieu.khung} mt-4`}>
      <div className="flex items-baseline justify-between gap-2">
        <p className={`${kieu.nhanTieuDe} flex items-center gap-1.5`}>
          <BieuTuong ten="luyen-tap" co={16} />
          Nhiệm vụ hôm nay
        </p>
        <span
          className={`rounded-[var(--bo-goc-tron)] px-2 py-0.5 text-[length:var(--co-chu-latin-nho)] font-bold whitespace-nowrap ${
            daXong ? "text-dung bg-nhan-nhat" : "text-chu-mo bg-nen-phu"
          }`}
        >
          {daXong
            ? "Đã hoàn thành"
            : idsHomNay
              ? `${soDaHoc}/${idsHomNay.length}`
              : `${soXongBuoc}/${phan.buoc.length} bước`}
        </span>
      </div>
      <NutNhiemVu maPhan={maPhan} batDau={batDau} sanSang={sanSang} />
      {ghiChu && <p className={kieu.chuNho}>{ghiChu}</p>}
      {!nd.daDangNhap && (
        <p className={kieu.chuNho}>Bạn đang ở chế độ khách: làm được nhưng không lưu tiến độ.</p>
      )}
    </div>
  );
}

/** Cấp nằm trong lộ trình bài học (đổi mục tiêu được). */
export const CAP_LO_TRINH = [1, 2, 3];
/** Cấp CHỈ để tra cứu và luyện trong tab, không vào lộ trình (HSK 4: quyết
 * định 18.75, HSK 5: 18.76, HSK 6: 18.77). */
export const CAP_TRA_CUU = [4, 5, 6];

/** Số cột của hàng nút cấp HSK (viết đủ tên lớp để Tailwind nhận ra).
 * 6 nút thì xếp 2 hàng × 3 cột cho vừa màn hình điện thoại. */
const LOP_SO_COT = { 3: "grid-cols-3", 4: "grid-cols-4", 5: "grid-cols-5", 6: "grid-cols-3" };

/**
 * Các nút HSK 1 / HSK 2 / HSK 3 (+ HSK 4, 5 tra cứu), mỗi nút có thanh % đã học
 * (dùng chung cho tab Chữ Hán, Từ vựng, Ngữ pháp). `tienDo[cap] = {tong, da,
 * phanTram}`. `cacCap`: tab nào có HSK 4, 5 thì truyền [1, 2, 3, 4, 5].
 */
export function NutCapHsk({ capChon, chon, tienDo, donVi, cacCap = CAP_LO_TRINH }) {
  // 5 nút trên điện thoại hẹp: thu lề trong và khoảng cách để chữ không bị tràn
  const hep = cacCap.length === 5;
  return (
    <div
      className={`mt-5 grid ${hep ? "gap-1.5" : "gap-2"} ${LOP_SO_COT[cacCap.length] ?? "grid-cols-3"}`}
      role="group"
      aria-label="Chọn cấp HSK"
    >
      {cacCap.map((c) => {
        const td = tienDo[c] ?? { tong: 0, da: 0, phanTram: 0 };
        const chon1 = capChon === c;
        const traCuu = CAP_TRA_CUU.includes(c);
        return (
          <button
            key={c}
            type="button"
            onClick={() => chon(c)}
            aria-pressed={chon1}
            aria-label={`HSK ${c}${traCuu ? " (chỉ tra cứu)" : ""}, đã học ${td.da} trên ${td.tong} ${donVi}, ${td.phanTram} phần trăm`}
            className={`flex min-w-0 flex-col items-stretch gap-1.5 rounded-[var(--bo-goc)] border-2 ${hep ? "px-1" : "px-2.5"} pt-2 pb-2.5 text-center transition-colors ${
              chon1 ? "border-nhan bg-nhan-nhat" : "border-vien bg-nen-noi"
            }`}
          >
            <span className="text-[length:var(--co-chu-latin)] font-bold whitespace-nowrap">HSK {c}</span>
            {traCuu && (
              <span className="text-chu-mo -mt-1 text-[length:0.6875rem] leading-none font-semibold">
                Tra cứu
              </span>
            )}
            <span className="bg-nen-phu h-1.5 w-full overflow-hidden rounded-[var(--bo-goc-tron)]">
              <span
                className="bg-nhan block h-full rounded-[var(--bo-goc-tron)]"
                style={{ width: `${td.phanTram}%` }}
              />
            </span>
            <span className="text-chu-mo text-[length:var(--co-chu-latin-nho)] font-semibold tabular-nums">
              {td.phanTram}%
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** % đã học theo cấp HSK của một danh sách mục (mục có trường capHsk). */
export function tinhTienDoCap(danhSach, daHoc) {
  const ra = {};
  for (const cap of [...CAP_LO_TRINH, ...CAP_TRA_CUU]) {
    const cua = danhSach.filter((m) => m.capHsk === cap);
    const da = cua.filter((m) => daHoc[m.id]).length;
    ra[cap] = { tong: cua.length, da, phanTram: cua.length ? Math.round((da / cua.length) * 100) : 0 };
  }
  return ra;
}
