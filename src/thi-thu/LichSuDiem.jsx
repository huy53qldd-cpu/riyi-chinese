/* =============================================================================
   THI THỬ — LỊCH SỬ ĐIỂM VÀ BIỂU ĐỒ TIẾN BỘ (chép từ Riyi Nihongo, quyết định 7.91)
   =============================================================================
   Một đường (một chuỗi số liệu): điểm mỗi lần làm xong một đề, theo thứ tự thời
   gian, quy về % điểm tối đa của đề (HSK: 200 điểm = Nghe 100 + Đọc 100) để các
   lần so được với nhau. Đường kẻ ngang mờ = mức 50%.
   Một chuỗi nên không cần chú giải; nét 2px, chấm 8px, chỉ ghi số ở lần gần
   nhất; chạm vào một chấm để xem chi tiết; có bảng số liệu bên dưới. Màu lấy từ
   tokens.css (--nhan), chữ luôn dùng màu chữ, không dùng màu của đường.
   ============================================================================= */

import { useState } from "react";

import { kieu } from "../luyen-tap/tienIch.js";

const RONG = 340;
const CAO = 160;
const LE_TRAI = 30;
const LE_PHAI = 14;
const LE_TREN = 14;
const LE_DUOI = 22;

/** "2026-11-09" → "9/11" */
const ngayNgan = (s) => `${Number(s.slice(8, 10))}/${Number(s.slice(5, 7))}`;

/**
 * @param {Array<{n: string, t: number, m: number, ten: string}>} cacLan
 *        mọi lần làm xong đề (đã sắp theo thời gian), `ten` = tên đề
 */
export default function LichSuDiem({ cacLan }) {
  const [dangXem, setDangXem] = useState(null);
  const [moBang, setMoBang] = useState(false);
  if (!cacLan.length) return null;

  const ds = cacLan.slice(-12); // 12 lần gần nhất cho biểu đồ khỏi rối
  const pt = (l) => Math.round((l.t / l.m) * 100);
  const rongVe = RONG - LE_TRAI - LE_PHAI;
  const caoVe = CAO - LE_TREN - LE_DUOI;
  const x = (i) => LE_TRAI + (ds.length === 1 ? rongVe / 2 : (i / (ds.length - 1)) * rongVe);
  const y = (v) => LE_TREN + caoVe - (v / 100) * caoVe;
  const duong = ds.map((l, i) => `${i ? "L" : "M"}${x(i)},${y(pt(l))}`).join("");
  const cuoi = ds.length - 1;
  const dau = pt(ds[0]);
  const sau = pt(ds[cuoi]);
  const xem = dangXem !== null ? ds[dangXem] : null;

  return (
    <div className={kieu.khung}>
      <p className={kieu.nhanTieuDe}>Tiến bộ của bạn · % điểm qua các lần thi</p>
      <p className="m-0 text-[length:var(--co-chu-latin-nho)]">
        {ds.length === 1
          ? `Lần đầu: ${sau}% điểm. Làm thêm đề để thấy mình tiến bộ thế nào.`
          : sau >= dau
            ? `Tăng ${sau - dau}% so với lần đầu trong biểu đồ (${dau}% → ${sau}%).`
            : `Giảm ${dau - sau}% so với lần đầu trong biểu đồ (${dau}% → ${sau}%). Cố lên nhé!`}
      </p>
      <figure className="m-0">
        <svg viewBox={`0 0 ${RONG} ${CAO}`} className="block h-auto w-full" role="img" aria-label="Biểu đồ % điểm qua các lần thi">
          {/* Lưới mờ: 0, 50, 100% */}
          {[0, 50, 100].map((v) => (
            <g key={v}>
              <line
                x1={LE_TRAI}
                x2={RONG - LE_PHAI}
                y1={y(v)}
                y2={y(v)}
                stroke="var(--vien)"
                strokeWidth="1"
                strokeDasharray={v === 50 ? "3 3" : undefined}
              />
              <text x={LE_TRAI - 6} y={y(v) + 4} textAnchor="end" fontSize="10" fill="var(--chu-mo)">
                {v}%
              </text>
            </g>
          ))}
          <path d={duong} fill="none" stroke="var(--nhan)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {ds.map((l, i) => (
            <g key={i}>
              <circle
                cx={x(i)}
                cy={y(pt(l))}
                r={dangXem === i ? 6 : 4}
                fill="var(--nhan)"
                stroke="var(--nen-noi)"
                strokeWidth="2"
              />
              {/* Vùng chạm lớn hơn chấm */}
              <circle
                cx={x(i)}
                cy={y(pt(l))}
                r="14"
                fill="transparent"
                onPointerEnter={() => setDangXem(i)}
                onPointerLeave={() => setDangXem(null)}
                onClick={() => setDangXem(dangXem === i ? null : i)}
              >
                <title>{`${ngayNgan(l.n)} · ${l.ten}: ${l.t}/${l.m} điểm (${pt(l)}%)`}</title>
              </circle>
            </g>
          ))}
          {/* Chỉ ghi số ở lần gần nhất */}
          <text
            x={Math.min(x(cuoi), RONG - LE_PHAI)}
            y={y(sau) - 10}
            textAnchor={ds.length === 1 ? "middle" : "end"}
            fontSize="11"
            fontWeight="700"
            fill="var(--chu)"
          >
            {sau}%
          </text>
          <text x={x(0)} y={CAO - 6} textAnchor="start" fontSize="10" fill="var(--chu-mo)">
            {ngayNgan(ds[0].n)}
          </text>
          {ds.length > 1 && (
            <text x={x(cuoi)} y={CAO - 6} textAnchor="end" fontSize="10" fill="var(--chu-mo)">
              {ngayNgan(ds[cuoi].n)}
            </text>
          )}
        </svg>
        <figcaption className="text-chu-mo min-h-[1.25rem] text-[length:var(--co-chu-latin-nho)]">
          {xem
            ? `${ngayNgan(xem.n)} · ${xem.ten}: ${xem.t}/${xem.m} điểm (${pt(xem)}%)`
            : "Chạm vào một chấm để xem chi tiết lần thi đó."}
        </figcaption>
      </figure>
      <button type="button" className={`${kieu.nutPhu} self-start`} onClick={() => setMoBang((v) => !v)}>
        {moBang ? "Ẩn bảng điểm" : "Xem bảng điểm"}
      </button>
      {moBang && (
        <table className="w-full border-collapse text-[length:var(--co-chu-latin-nho)]">
          <thead>
            <tr className="text-chu-mo text-left">
              <th className="py-1 font-semibold">Ngày</th>
              <th className="py-1 font-semibold">Đề</th>
              <th className="py-1 text-right font-semibold">Điểm</th>
            </tr>
          </thead>
          <tbody>
            {[...cacLan].reverse().map((l, i) => (
              <tr key={i} className="border-vien border-t">
                <td className="py-1">{ngayNgan(l.n)}</td>
                <td className="py-1">{l.ten}</td>
                <td className="py-1 text-right tabular-nums">
                  {l.t}/{l.m}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
