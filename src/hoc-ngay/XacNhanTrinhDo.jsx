/* =============================================================================
   BÀI XÁC NHẬN TRÌNH ĐỘ (chép từ Riyi Nihongo, quyết định 7.95; áp dụng 18.95)
   =============================================================================
   Dành cho người CHƯA CHẮC mình ở trình độ nào (không bắt buộc), mở từ màn chọn
   trình độ. Làm lần lượt:
     1. Pinyin: 6 câu chọn thanh điệu (3 nghe, 3 nhìn). Đúng dưới 5 câu → bắt đầu từ bài 1
        khoá Pinyin.
     2. HSK 1 → … → HSK 6: mỗi cấp 10 câu, lấy rải đều các bài của cấp, xen kẽ câu từ vựng
        (chọn nghĩa) và câu bài tập ngữ pháp (HSK 5, 6 chưa có ngữ pháp nên chỉ có từ vựng),
        xếp theo thứ tự bài. Đúng từ 8 câu thì lên cấp tiếp; dưới 8 thì dừng.
   Kết quả: cấp đang dừng, bắt đầu từ BÀI CỦA CÂU SAI ĐẦU TIÊN trong cấp đó (qua hết
   cả 6 cấp thì lấy câu sai đầu tiên của HSK 6, không sai câu nào thì bài cuối HSK 6).
   App hỏi "Bạn sẽ bắt đầu học từ bài …, bạn có đồng ý không?"; đồng ý thì chuyển.
   ============================================================================= */

import { useMemo, useState } from "react";

import BieuTuong from "../thanh-phan/BieuTuong.jsx";
import { kieu } from "../luyen-tap/tienIch.js";
import CauTracNghiem from "./CauTracNghiem.jsx";
import { CAC_CAP, DangTai, LoiTai, TEN_DAY_KHOA, useTaiDuLieu } from "./chung.jsx";
import { NutQuayLai } from "./giaoDien.jsx";
import { BAI_CUA_CAP, cauNguPhap, cauTuVung, soBaiHien, xao, xaoUuTien } from "./hocNgay.js";
import { cacBaiPinyin, cauKiemTraPinyin } from "./baiPinyin.js";
import { TAI_GIAO_TRINH, taiAmTietSanSang, taiPinyinKhoa } from "./taiHocNgay.js";

const SO_CAU_CAP = 10;
const DAT_CAP = 8;
const SO_CAU_PINYIN = 6;
const DAT_PINYIN = 5;

/** 6 câu pinyin: chọn thanh điệu, xen câu nghe và câu nhìn. */
function cauPinyin(du, hat) {
  const cacBai = cacBaiPinyin(du);
  return Array.from({ length: SO_CAU_PINYIN }, (_, i) => cauKiemTraPinyin(cacBai[0], cacBai, i, hat))
    .filter(Boolean)
    .map((c) => ({ ...c, bai: BAI_CUA_CAP.PINYIN[0] }));
}

/** 10 câu của một cấp: rải đều các bài, xen kẽ từ vựng / ngữ pháp, theo thứ tự bài. */
function cauCap(giaoTrinh, hat) {
  const cacBai = giaoTrinh.baiHoc;
  const tuCap = cacBai.flatMap((b) => b.tuVung);
  const ra = [];
  for (let i = 0; i < SO_CAU_CAP; i += 1) {
    const b = cacBai[Math.floor((i * cacBai.length) / SO_CAU_CAP)];
    let c = null;
    // Bài không có bài tập ngữ pháp (HSK 1 bài 1, 2) thì chỉ ra câu từ vựng
    if (i % 2 === 1 && b.baiTap.length) {
      c = cauNguPhap(xaoUuTien(b.baiTap, `${hat}-${i}`)[0]);
    }
    if (!c) {
      const t = xao(b.tuVung, `${hat}-${i}`)[0];
      c = t && cauTuVung(t, tuCap, `${hat}-tu-${i}`);
    }
    if (c) ra.push({ ...c, bai: b.so });
  }
  return ra;
}

/**
 * @param {(ketQua: {cap, bai}) => void} chon  người học đồng ý bắt đầu từ bài `bai`
 * @param {() => void} quayLai
 */
export default function XacNhanTrinhDo({ chon, quayLai }) {
  // Giai đoạn: "PINYIN" rồi HSK1 … HSK6, hoặc { xong: { cap, bai } }
  const [giaiDoan, setGiaiDoan] = useState("PINYIN");
  // Số câu đúng từng phần đã làm: [{ ten, dung, tong }] (hiện ở màn kết quả, 7.106 mục 19)
  const [diem, setDiem] = useState([]);
  const ghiDiem = (ten, dung, tong) => setDiem((d) => [...d, { ten, dung, tong }]);
  const hat = useState(() => `xl-${Date.now()}`)[0];
  const thuTu = ["PINYIN", ...CAC_CAP];

  if (giaiDoan?.xong) {
    return (
      <KetQua
        kq={giaiDoan.xong}
        diem={diem}
        chon={chon}
        lamLai={() => {
          setDiem([]);
          setGiaiDoan("PINYIN");
        }}
        quayLai={quayLai}
      />
    );
  }
  return (
    <section className="flex flex-col gap-4">
      <NutQuayLai onClick={quayLai} nhan="Chọn trình độ" />
      <div className={kieu.khung}>
        <p className={kieu.nhanTieuDe}>Bài xác nhận trình độ</p>
        <p className={kieu.chuNho}>
          Làm lần lượt từ pinyin tới HSK 6. Mỗi cấp HSK 10 câu; đúng từ {DAT_CAP} câu thì lên cấp tiếp theo. Cứ làm
          đúng sức mình, không đoán bừa, để kết quả chính xác.
        </p>
        <ol className="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label="Tiến trình">
          {thuTu.map((c) => {
            const da = thuTu.indexOf(c) < thuTu.indexOf(giaiDoan);
            return (
              <li
                key={c}
                className={`rounded-[var(--bo-goc-tron)] border px-2.5 py-1 text-[length:0.75rem] font-bold ${
                  c === giaiDoan ? "border-nhan bg-nhan-nhat text-nhan-chu" : da ? "border-dung text-dung" : "border-vien text-chu-mo"
                }`}
              >
                {TEN_DAY_KHOA[c]}
              </li>
            );
          })}
        </ol>
      </div>
      {giaiDoan === "PINYIN" ? (
        <PhanPinyin
          key="PINYIN"
          hat={hat}
          xong={(dat, dung, tong) => {
            ghiDiem("Pinyin", dung, tong);
            setGiaiDoan(dat ? "HSK1" : { xong: { cap: "PINYIN", bai: BAI_CUA_CAP.PINYIN[0] } });
          }}
        />
      ) : (
        <PhanCap
          key={giaiDoan}
          cap={giaiDoan}
          hat={hat}
          xong={(dat, saiDau, dung, tong) => {
            ghiDiem(TEN_DAY_KHOA[giaiDoan], dung, tong);
            const i = CAC_CAP.indexOf(giaiDoan);
            if (dat && i < CAC_CAP.length - 1) return setGiaiDoan(CAC_CAP[i + 1]);
            const bai = saiDau ?? (dat ? BAI_CUA_CAP[giaiDoan][1] : BAI_CUA_CAP[giaiDoan][0]);
            setGiaiDoan({ xong: { cap: giaiDoan, bai } });
          }}
        />
      )}
    </section>
  );
}

function PhanPinyin({ hat, xong }) {
  const { du, loi } = useTaiDuLieu(taiPinyinKhoa);
  // Phải tải xong danh sách âm tiết có ghi âm, để chỉ hỏi âm có tiếng
  const sanSang = useTaiDuLieu(taiAmTietSanSang);
  const cau = useMemo(() => (du && sanSang.du ? cauPinyin(du, hat) : null), [du, sanSang.du, hat]);
  if (loi || sanSang.loi) return <LoiTai ten="câu hỏi" />;
  if (!cau) return <DangTai ten="câu hỏi" soKhung={1} />;
  return <ChayCau ten="Pinyin" cacCau={cau} xong={(soDung) => xong(soDung >= DAT_PINYIN, soDung, cau.length)} />;
}

function PhanCap({ cap, hat, xong }) {
  const { du, loi } = useTaiDuLieu(TAI_GIAO_TRINH[cap]);
  const cau = useMemo(() => (du ? cauCap(du, `${hat}-${cap}`) : null), [du, hat, cap]);
  if (loi) return <LoiTai ten="câu hỏi" />;
  if (!cau) return <DangTai ten="câu hỏi" soKhung={1} />;
  return (
    <ChayCau
      ten={TEN_DAY_KHOA[cap]}
      cacCau={cau}
      xong={(soDung, cauSai) => xong(soDung >= Math.min(DAT_CAP, cau.length), cauSai[0]?.bai ?? null, soDung, cau.length)}
    />
  );
}

/** Làm lần lượt các câu; xong gọi xong(soDung, cácCâuSai). */
function ChayCau({ ten, cacCau, xong }) {
  const [viTri, setViTri] = useState(0);
  const [daTraLoi, setDaTraLoi] = useState(null);
  const [sai, setSai] = useState([]);
  const cau = cacCau[viTri];
  return (
    <div className="flex flex-col gap-3">
      <p className={`${kieu.chuNho} m-0`}>
        {ten} · câu {viTri + 1}/{cacCau.length}
      </p>
      <CauTracNghiem
        key={`${ten}-${viTri}`}
        cau={cau}
        traLoi={(dung) => {
          setDaTraLoi(dung);
          if (!dung) setSai((s) => [...s, cau]);
        }}
      />
      {daTraLoi !== null && (
        <button
          type="button"
          className={kieu.nutChinh}
          onClick={() => {
            if (viTri + 1 < cacCau.length) {
              setViTri((n) => n + 1);
              setDaTraLoi(null);
              window.scrollTo(0, 0);
            } else {
              xong(cacCau.length - sai.length, [...sai].sort((a, b) => a.bai - b.bai));
            }
          }}
        >
          {viTri + 1 < cacCau.length ? "Câu tiếp theo" : "Xong phần này"}
          <BieuTuong ten="sau" co={18} />
        </button>
      )}
    </div>
  );
}

function KetQua({ kq, diem = [], chon, lamLai, quayLai }) {
  const ten = kq.cap === "PINYIN" ? "Khoá Pinyin (thanh điệu)" : `HSK ${kq.cap.slice(3)}`;
  return (
    <section className="flex flex-col gap-4">
      <div className={`${kieu.khung} hieu-ung-dung items-center gap-3 py-6 text-center`}>
        <span className="bg-nhan-nhat text-nhan-chu flex h-16 w-16 items-center justify-center rounded-full">
          <BieuTuong ten="trinh-do" co={32} />
        </span>
        <p className="m-0 text-[length:1.25rem] font-extrabold">Trình độ phù hợp: {ten}</p>
        {/* Số câu đúng từng phần đã làm (quyết định 7.106, mục 19) */}
        {diem.length > 0 && (
          <ul className="m-0 flex w-full list-none flex-col gap-1 p-0 text-[length:var(--co-chu-latin-nho)]">
            {diem.map((d) => (
              <li key={d.ten} className="border-vien flex justify-between gap-3 border-b py-1 last:border-b-0">
                <span className="text-chu-mo">{d.ten}</span>
                <span className="font-bold tabular-nums">
                  Đúng {d.dung}/{d.tong} câu
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="m-0 leading-relaxed">
          Bạn sẽ bắt đầu học từ <strong>bài {soBaiHien(kq.bai)}</strong>
          {kq.cap === "PINYIN" ? " của khoá Pinyin" : ` (cấp ${ten})`}, bạn có đồng ý không?
        </p>
        <button type="button" className={`${kieu.nutChinh} w-full`} onClick={() => chon(kq)}>
          Đồng ý, bắt đầu từ bài {soBaiHien(kq.bai)}
        </button>
        <button type="button" className={`${kieu.nutPhu} w-full`} onClick={quayLai}>
          Không, tôi tự chọn trình độ
        </button>
        <button type="button" className={`${kieu.nutPhu} w-full`} onClick={lamLai}>
          <BieuTuong ten="lam-lai" co={16} />
          Làm lại bài xác nhận
        </button>
      </div>
    </section>
  );
}
