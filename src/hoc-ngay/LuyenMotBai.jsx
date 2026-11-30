/* =============================================================================
   LUYỆN TẬP MỘT BÀI BẤT KỲ — mở từ trang chi tiết bài trong tab Bài học
   (chép từ Riyi Nihongo, quyết định 7.66, gộp vào tab Bài học ở 7.70)
   =============================================================================
   Ai cũng vào được (khách lẫn người đăng nhập), luyện BÀI NÀO CŨNG ĐƯỢC của mọi
   trình độ: Từ vựng, Ngữ pháp, Chữ Hán, Luyện nghe, Luyện đọc (cùng bộ câu của
   Luyện tập hằng ngày cho bài đó) + Tập viết chữ Hán.
   Luyện tự do: kết quả chỉ nhớ trong lần mở này, KHÔNG lưu, KHÔNG tính vào %
   Luyện tập hằng ngày, không đổi trình độ / lộ trình của người học.
   Tab Bài học (làm ở bước sau) gọi: <LuyenMotBai cap="HSK2" soBai={17} quayLai nhanQuayLai />
   ============================================================================= */

import { useState } from "react";

import { useLopLichSu } from "../thanh-phan/lichSu.js";
import { DangTai, LoiTai } from "./chung.jsx";
import { NutQuayLai, OLuaChon } from "./giaoDien.jsx";
import { TapViet, useDaViet } from "./HocHangNgay.jsx";
import LuyenTapHangNgay from "./LuyenTapHangNgay.jsx";
import { PHAN_LUYEN } from "./hocNgay.js";
import { useDuLieuBai } from "./useBaiHomNay.js";

const LUYEN_TRONG = () => Object.fromEntries(PHAN_LUYEN.map((p) => [p, []]));

/** Các phần luyện của một bài, kết quả chỉ nhớ trong lần mở này (trừ chữ đã viết, 7.81). */
export default function LuyenMotBai({ cap, soBai, quayLai, nhanQuayLai }) {
  const du = useDuLieuBai(cap, soBai);
  if (du.loi) return <LoiTai ten="bài học" />;
  if (du.dangTai) return <DangTai ten="bài luyện tập" />;
  return <CacPhan du={du} quayLai={quayLai} nhanQuayLai={nhanQuayLai} />;
}

function CacPhan({ du, quayLai, nhanQuayLai }) {
  const [luyen, setLuyen] = useState(LUYEN_TRONG);
  // Chữ đã viết đúng nhớ trên máy theo bài: vào lại thì viết tiếp chữ chưa xong (7.81)
  const [daViet, vietDung] = useDaViet(du.bai);
  const [dangViet, setDangViet] = useState(false);
  useLopLichSu(dangViet, () => setDangViet(false));

  const chu = du.noiDung.chu;
  if (dangViet) {
    return (
      <section className="flex flex-col gap-4">
        <NutQuayLai onClick={() => setDangViet(false)} nhan="Các phần của bài" />
        <TapViet chu={chu} daViet={daViet} vietDung={vietDung} batBuoc={false} />
      </section>
    );
  }

  return (
    <LuyenTapHangNgay
      du={du}
      khach={false}
      tuDo
      luyen={luyen}
      ghiDung={(p, id) => setLuyen((s) => (s[p].includes(id) ? s : { ...s, [p]: [...s[p], id] }))}
      dau={<NutQuayLai onClick={quayLai} nhan={nhanQuayLai} />}
      them={
        chu.length > 0 && (
          <OLuaChon
            bieuTuong="tap-viet"
            tieuDe="Tập viết chữ Hán"
            moTa={`Viết từng chữ theo thứ tự nét · đã viết ${daViet.length}/${chu.length} chữ`}
            daXong={daViet.length === chu.length}
            onClick={() => {
              setDangViet(true);
              window.scrollTo(0, 0);
            }}
          />
        )
      }
    />
  );
}
