/* =============================================================================
   Ô ĐÁP ÁN VÀ KHUNG NHẬN XÉT CỦA CÂU TRẮC NGHIỆM (chép từ Riyi Nihongo, quyết định 7.17)
   =============================================================================

   Theo ảnh mẫu của chủ dự án:
     ( A )  你好                                ( )
     ( B )  您好                                (✓)   ← chọn đúng: hai vòng xanh logo
     ...                                              ← chọn sai: hai vòng cam logo, dấu ✗
   Dưới các ô là khung nhận xét: "Chính xác! (正确)" hoặc "Chưa chính xác (不正确)", thông tin
   của từ / câu (CÓ PINYIN) và lời giải thích.

   Màu: --logo-xanh, --logo-cam (đúng màu logo), nền ô --dap-an-*-nen (tokens.css).
   Viền ô chờ chọn --vien-o (đủ 3 : 1), vòng bên phải chỉ hiện khi đã chấm (✓ / ✗).
   ============================================================================= */

import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import VanBanPha from "../thanh-phan/VanBanPha.jsx";
import NutLoa from "../thanh-phan/NutLoa.jsx";
import ChuHanCoPinyin, { CauCoNghia } from "./ChuHanCoPinyin.jsx";

const NHAN = ["A", "B", "C", "D", "E", "F"];

/**
 * Một ô đáp án.
 * @param {"cho"|"dung"|"sai"|"mo"} trangThai  cho = chưa trả lời; dung / sai = ô
 *        đáp án đúng / ô người học chọn sai; mo = ô khác sau khi đã trả lời
 * `vuaChon` = đây là ô người học vừa bấm: đúng thì nảy nhẹ, sai thì rung
 * (quyết định 7.53). Ô đáp án đúng hiện ra khi người học chọn sai thì đứng yên.
 */
export function ODapAn({ chiSo, soThuTu = false, trangThai = "cho", vuaChon = false, onClick, children }) {
  const hieuUng = vuaChon ? (trangThai === "dung" ? "hieu-ung-dung" : trangThai === "sai" ? "rung-bao-sai" : "") : "";
  const vong =
    trangThai === "dung"
      ? "bg-logo-xanh text-chu-tren-logo"
      : trangThai === "sai"
        ? "bg-logo-cam text-chu-tren-logo"
        : "bg-nen-phu text-chu-mo";
  const nen =
    trangThai === "dung"
      ? "bg-dap-an-dung-nen border-logo-xanh"
      : trangThai === "sai"
        ? "bg-dap-an-sai-nen border-logo-cam"
        : trangThai === "mo"
          ? "bg-nen-noi border-vien"
          : "bg-nen-noi border-vien-o";
  return (
    <button
      type="button"
      disabled={trangThai !== "cho"}
      onClick={onClick}
      aria-label={trangThai === "dung" ? "Đáp án đúng" : trangThai === "sai" ? "Bạn chọn sai" : undefined}
      className={`flex w-full items-center gap-3 rounded-[var(--bo-goc)] border-2 px-3 py-2.5 text-left transition-colors disabled:cursor-default ${nen} ${
        trangThai === "mo" ? "opacity-60" : ""
      } ${trangThai === "cho" ? "hover:border-nhan active:bg-nen-phu" : ""} ${hieuUng}`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[length:var(--co-chu-latin)] font-extrabold ${vong}`}
      >
        {soThuTu ? chiSo + 1 : NHAN[chiSo]}
      </span>
      <span className="min-w-0 flex-1 font-semibold">{children}</span>
      {/* Chưa chấm thì chỉ giữ chỗ trống, không vẽ vòng (khỏi rối mắt) */}
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
          trangThai === "dung" ? "bg-logo-xanh text-chu-tren-logo" : trangThai === "sai" ? "bg-logo-cam text-chu-tren-logo" : ""
        }`}
        aria-hidden="true"
      >
        {trangThai === "dung" && <BieuTuong ten="dau-dung" co={16} className="stroke-[3]" />}
        {trangThai === "sai" && <BieuTuong ten="dau-sai" co={16} className="stroke-[3]" />}
      </span>
    </button>
  );
}

/** Trạng thái của ô thứ k sau khi người học chọn `daChon` (null = chưa chọn). */
export function trangThaiO(k, daChon, dapAnDung) {
  if (daChon === null || daChon === undefined) return "cho";
  if (k === dapAnDung) return "dung";
  if (k === daChon) return "sai";
  return "mo";
}

/** "正确" / "不正确" có pinyin, vẽ nội dòng (đặt được trong thẻ <p>). */
function CauKhenNgoi({ dung }) {
  const cacChu = dung
    ? [["正", "zhèng"], ["确", "què"]]
    : [["不", "bù"], ["正", "zhèng"], ["确", "què"]];
  return (
    <span lang="zh-CN" className="font-trung">
      {"（"}
      {cacChu.map(([chu, py]) => (
        <ruby key={chu}>
          {chu}
          <rp>(</rp>
          <rt>{py}</rt>
          <rp>)</rp>
        </ruby>
      ))}
      {"）"}
    </span>
  );
}

/**
 * Khung nhận xét dưới các ô đáp án.
 * @param {boolean} dung
 * @param {{mau: string, nghia: string}|null} cauTruc  mẫu ngữ pháp câu này luyện (nếu có)
 * @param {string} giaiThich  lời giải thích tiếng Việt (có thể xen chữ Trung)
 * @param {number} dapAnDung  vị trí đáp án đúng (hiện khi chọn sai)
 * @param {{trung, pinyin[], loai, viet, viDu}|null} tuGiai  thông tin từ của câu từ vựng
 * @param {{nguoi, trung, pinyin[], viet}|null} cauGiai  câu bài khoá của câu Luyện đọc
 * @param {{tomTat?, dichViet?}|null} chiTiet  tóm tắt, lời dịch của bài đọc hiểu
 * @param {{script: string, kichBan: Array|null}|null} loiNghe  lời trong băng của câu Luyện nghe
 *
 * Khung này LUÔN có pinyin (lớp hien-furigana), kể cả trong màn Luyện tập là nơi đề bài và
 * đáp án ẩn pinyin: phần giải thích sau khi trả lời có pinyin (giao việc bước 2).
 */
export function NhanXet({
  dung,
  cauTruc = null,
  giaiThich = null,
  dapAnDung,
  tuGiai = null,
  cauGiai = null,
  chiTiet = null,
  ghiChuBienDieu = null,
  loiNghe = null,
  dapAnLaSo = false,
}) {
  // Câu nghe có đáp án là số: nhãn 1–4 thay A–D (quyết định 7.106, mục 17)
  const nhanChon = (i) => (dapAnLaSo ? i + 1 : NHAN[i]);
  return (
    <div
      className={`hien-furigana flex gap-3 rounded-[var(--bo-goc)] p-3.5 ${dung ? "bg-dap-an-dung-nen" : "bg-dap-an-sai-nen"}`}
    >
      <span className={`shrink-0 ${dung ? "text-dung" : "text-sai"}`} aria-hidden="true">
        <BieuTuong ten={dung ? "dung-tron" : "sai-tron"} co={30} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className={`m-0 text-[length:var(--co-chu-latin)] font-extrabold ${dung ? "text-dung" : "text-sai"}`}>
          {dung ? "Chính xác! " : "Chưa chính xác "}
          <CauKhenNgoi dung={dung} />
        </p>
        {!dung && (
          <p className="m-0 text-[length:var(--co-chu-latin-nho)] font-semibold">Đáp án đúng: {nhanChon(dapAnDung)}</p>
        )}
        {tuGiai && <KhungTu tu={tuGiai} />}
        {cauGiai && (
          <div className="bg-nen-noi rounded-[var(--bo-goc-nho)] px-3 py-2">
            <CauCoNghia {...cauGiai} />
          </div>
        )}
        {cauTruc && (
          <p className="m-0 text-[length:var(--co-chu-latin-nho)] leading-relaxed">
            <strong>Cấu trúc:</strong> <VanBanPha noiDung={cauTruc.mau} /> (<VanBanPha noiDung={cauTruc.nghia} />)
          </p>
        )}
        {giaiThich && (
          <p className="bg-nen-noi m-0 rounded-[var(--bo-goc-nho)] px-3 py-2 text-[length:var(--co-chu-latin-nho)] leading-relaxed whitespace-pre-line">
            <VanBanPha noiDung={giaiThich} />
          </p>
        )}
        {ghiChuBienDieu && (
          <p className="text-chu-mo m-0 text-[length:var(--co-chu-latin-nho)] leading-snug italic">
            <VanBanPha noiDung={ghiChuBienDieu} />
          </p>
        )}
        {chiTiet && <GiaiThichDoc chiTiet={chiTiet} />}
        {loiNghe?.script && <LoiTrongBang loiNghe={loiNghe} />}
      </div>
    </div>
  );
}

/** Từ của câu từ vựng: chữ + pinyin + nút loa, loại từ, nghĩa, ví dụ có pinyin. */
function KhungTu({ tu }) {
  return (
    <div className="bg-nen-noi flex flex-col gap-1 rounded-[var(--bo-goc-nho)] px-3 py-2">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          {/* Pinyin của từ đã tách đúng từng chữ trong dữ liệu (ví dụ 点儿 → "diǎnr", "") */}
          <ChuHanCoPinyin chu={tu.trung} pinyin={tu.pinyin} coRieng="1.5rem" />
        </div>
        <NutLoa noiDung={tu.trung} anKhiChuaCoAm co={34} />
      </div>
      <p className="m-0 text-[length:var(--co-chu-latin-nho)] leading-snug">
        {tu.loai && <span className="text-chu-mo">{tu.loai} · </span>}
        {tu.viet}
      </p>
      {tu.viDu && (
        <div className="border-vien mt-1 border-t pt-1.5">
          <CauCoNghia {...tu.viDu} coRieng="1.125rem" />
        </div>
      )}
    </div>
  );
}

/** Lời trong băng của câu Luyện nghe, hiện sau khi trả lời để người học đối chiếu (7.76). */
function LoiTrongBang({ loiNghe }) {
  return (
    <div className="bg-nen-noi flex flex-col gap-2 rounded-[var(--bo-goc-nho)] px-3 py-2.5 text-[length:var(--co-chu-latin-nho)] leading-relaxed">
      <p className="m-0">
        <strong>Lời trong băng:</strong>
      </p>
      {loiNghe.kichBan?.length ? (
        // Có kịch bản từng câu kèm pinyin (bài nghe HSK 2)
        loiNghe.kichBan.map((c, i) => (
          <CauCoNghia key={i} nguoi={c.nguoi} trung={c.trung} pinyin={c.pinyin} viet={null} coRieng="1.125rem" />
        ))
      ) : (
        <p lang="zh-CN" className="font-trung m-0 whitespace-pre-line">
          <VanBanPha noiDung={loiNghe.script} />
        </p>
      )}
    </div>
  );
}

/** Lời giải thích của câu đọc hiểu: tóm tắt và lời dịch của đoạn văn (sau khi trả lời). */
function GiaiThichDoc({ chiTiet }) {
  return (
    <div className="bg-nen-noi flex flex-col gap-2 rounded-[var(--bo-goc-nho)] px-3 py-2.5 text-[length:var(--co-chu-latin-nho)] leading-relaxed">
      {chiTiet.tomTat && (
        <p className="m-0">
          <strong>Tóm tắt:</strong> <VanBanPha noiDung={chiTiet.tomTat} />
        </p>
      )}
      {chiTiet.dichViet && (
        <p className="m-0 whitespace-pre-line">
          <strong>Dịch nghĩa:</strong> <VanBanPha noiDung={chiTiet.dichViet} />
        </p>
      )}
    </div>
  );
}
