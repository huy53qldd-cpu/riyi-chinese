/* =============================================================================
   KHOÁ PINYIN (BÀI 0) — DỮ LIỆU BÀI VÀ CÂU KIỂM TRA (quyết định 18.96, mục 1)
   =============================================================================
   Thay cho bang-chu/baiKana.js của Riyi Nihongo. Khoá Pinyin có 2 bài = 2 buổi của Bài 0
   (public/du-lieu/hoc-ngay/pinyin.json, hiển thị bằng co-ban/BaiKhong.jsx):
     Bài 1 (mã 201)  Thanh điệu
     Bài 2 (mã 202)  Pinyin và cách học
   Câu kiểm tra: 5 câu, phải đúng cả 5 (như bài Bảng chữ cái). Mỗi câu hỏi THANH ĐIỆU của một
   âm tiết, theo hai kiểu xen kẽ:
     - NGHE: nghe âm tiết (âm thanh giọng thật, audio-cmn), chọn thanh 1–4;
     - NHÌN: nhìn âm tiết có dấu thanh, chọn đó là thanh mấy.
   Chỉ hỏi âm tiết CÓ ghi âm đủ 4 thanh (danh sách âm tiết đã tải), không bao giờ hỏi âm câm.
   ============================================================================= */

import { danhDauThanh } from "../am-thanh/dauThanh.js";
import { coAmTiet } from "../am-thanh/phatAm.js";
import { BAI_CUA_CAP, ngauNhien, xao } from "./hocNgay.js";

/** Hai bài của khoá Pinyin dạng giống một bài thường: so (201, 202), soHien (1, 2), buoi, tiêu đề. */
export function cacBaiPinyin(du) {
  return du.buoi.map((b) => ({
    so: BAI_CUA_CAP.PINYIN[0] + b.so - 1,
    soHien: b.so,
    buoi: b.so,
    tieuDe: b.ten,
    tieuDeViet: b.moTa,
    du,
  }));
}

/** Âm tiết gốc (không thanh, ü viết là v) dùng để hỏi, lấy từ chính nội dung hai buổi của Bài 0. */
function amTietCuaKhoa(du) {
  const b1 = du.buoi.find((b) => b.so === 1)?.troChoi?.amTiet ?? [];
  const b2 = (du.buoi.find((b) => b.so === 2)?.amDeSai ?? []).flatMap((a) => a.viDu.map((k) => k.slice(0, -1)));
  return [...new Set([...b1, ...b2])];
}

const MO_TA_THANH = ["ngang cao", "đi lên", "xuống rồi lên", "đi xuống"];

/**
 * Một câu kiểm tra của bài Pinyin. `lan` tăng thì ra câu khác (câu thay cho câu làm sai).
 * Chỉ dùng âm tiết đã có ghi âm đủ 4 thanh; chưa tải xong danh sách âm tiết thì trả null.
 */
export function cauKiemTraPinyin(bai, cacBai, lan, hatNgoai = "") {
  const du = (cacBai?.[0] ?? bai).du;
  const hat = `py-${hatNgoai}-${bai.so}-${lan}`;
  const kho = amTietCuaKhoa(du).filter((am) => [1, 2, 3, 4].every((t) => coAmTiet(`${am}${t}`)));
  if (!kho.length) return null;
  const am = xao(kho, hat)[0];
  const thanh = 1 + Math.floor(ngauNhien(`${hat}-t`)() * 4);
  const hien = am.replace("v", "ü");
  const dung = danhDauThanh(hien, thanh);

  // Câu chẵn: NGHE chọn thanh; câu lẻ: NHÌN chọn thanh
  if (lan % 2 === 0) {
    return {
      id: `py-nghe-${am}${thanh}-${lan}`,
      de: "Nghe âm tiết rồi chọn thanh điệu của nó.",
      kieuDe: "am-tiet",
      amTiet: `${am}${thanh}`,
      chon: [1, 2, 3, 4].map((t) => danhDauThanh(hien, t)),
      kieuChon: "pinyin",
      dung: thanh - 1,
      giaiThich: `Âm tiết bạn nghe là ${dung} (thanh ${thanh}, ${MO_TA_THANH[thanh - 1]}).`,
    };
  }
  return {
    id: `py-nhin-${am}${thanh}-${lan}`,
    de: `Âm tiết "${dung}" mang thanh mấy?`,
    kieuDe: "viet",
    chon: [1, 2, 3, 4].map((t) => `Thanh ${t} (${danhDauThanh("a", t)}, ${MO_TA_THANH[t - 1]})`),
    kieuChon: "viet",
    dung: thanh - 1,
    giaiThich: `${dung} mang thanh ${thanh}: ${MO_TA_THANH[thanh - 1]}.`,
  };
}
