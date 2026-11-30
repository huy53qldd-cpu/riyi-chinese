/* =============================================================================
   TRÌNH PHÁT FILE NGHE CỦA APP (chép từ Riyi Nihongo, quyết định 7.106 mục 17)
   =============================================================================
   Thay trình phát mặc định của trình duyệt (khác phong cách app): nút phát/dừng
   lớn, thanh tua, thời gian, nút nghe lại từ đầu. Không tự phát; người học bấm
   phát, tua, nghe lại tùy ý. Dùng cho các câu Luyện nghe của sách.
   ============================================================================= */

import { useEffect, useRef, useState } from "react";

import BieuTuong from "./BieuTuong.jsx";

/** 75 → "1:15" */
function dinhDangGiay(s) {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const phut = Math.floor(s / 60);
  const giay = Math.floor(s % 60);
  return `${phut}:${String(giay).padStart(2, "0")}`;
}

function BieuTuongPhat({ dangPhat }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
      {dangPhat ? (
        <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
      ) : (
        <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
      )}
    </svg>
  );
}

export default function TrinhPhatNghe({ src }) {
  const am = useRef(null);
  const [dangPhat, setDangPhat] = useState(false);
  const [hienTai, setHienTai] = useState(0);
  const [tong, setTong] = useState(0);
  const [loi, setLoi] = useState(false);

  // Đổi file nghe (sang câu khác) thì về trạng thái ban đầu
  useEffect(() => {
    setDangPhat(false);
    setHienTai(0);
    setTong(0);
    setLoi(false);
  }, [src]);

  function batTat() {
    const a = am.current;
    if (!a) return;
    if (a.paused) {
      a.play().catch(() => setLoi(true));
    } else {
      a.pause();
    }
  }

  function ngheLai() {
    const a = am.current;
    if (!a) return;
    a.currentTime = 0;
    a.play().catch(() => setLoi(true));
  }

  return (
    <div className="bg-nen-noi border-vien flex flex-col gap-2 rounded-[var(--bo-goc)] border p-3">
      <audio
        ref={am}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => setTong(e.currentTarget.duration)}
        onTimeUpdate={(e) => setHienTai(e.currentTarget.currentTime)}
        onPlay={() => setDangPhat(true)}
        onPause={() => setDangPhat(false)}
        onEnded={() => setDangPhat(false)}
        onError={() => setLoi(true)}
      />
      {loi ? (
        <p className="text-canh-bao m-0 text-[length:var(--co-chu-latin-nho)] font-semibold">
          Không phát được âm thanh. Kiểm tra mạng rồi thử lại nhé.
        </p>
      ) : (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={batTat}
            aria-label={dangPhat ? "Tạm dừng" : "Phát"}
            className="bg-[var(--nen-nut)] text-chu-tren-nhan flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:brightness-90"
          >
            <BieuTuongPhat dangPhat={dangPhat} />
          </button>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <input
              type="range"
              min={0}
              max={tong || 0}
              step={0.1}
              value={Math.min(hienTai, tong || 0)}
              onChange={(e) => {
                if (am.current) am.current.currentTime = Number(e.target.value);
                setHienTai(Number(e.target.value));
              }}
              aria-label="Tua"
              className="accent-[var(--nhan)] h-2 w-full"
            />
            <span className="text-chu-mo text-[length:var(--co-chu-latin-nho)] tabular-nums">
              {dinhDangGiay(hienTai)} / {dinhDangGiay(tong)}
            </span>
          </div>
          <button
            type="button"
            onClick={ngheLai}
            aria-label="Nghe lại từ đầu"
            className="border-vien text-chu active:bg-nen-phu flex h-11 w-11 shrink-0 items-center justify-center rounded-full border"
          >
            <BieuTuong ten="lam-lai" co={18} />
          </button>
        </div>
      )}
    </div>
  );
}
