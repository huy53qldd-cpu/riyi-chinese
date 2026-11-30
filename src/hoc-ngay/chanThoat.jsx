/* =============================================================================
   HỎI LẠI TRƯỚC KHI THOÁT (chép từ Riyi Nihongo, quyết định 7.20)
   =============================================================================
   Đang thi thử, hoặc đang học / luyện tập mà chưa xong bài hôm nay, lỡ bấm
   logo "Trang chủ" hay ảnh đại diện thì app hỏi lại, bấm "Có, thoát" mới thoát.

   Cách dùng:
     - Khung của màn con (TrangChu.jsx) bọc nội dung trong <KhungChanThoat>, và
       đưa hàm thoát qua chanThoat(ham) trước khi gắn vào nút. Prop `back` là
       việc làm khi bấm nút Back của điện thoại (cũng hỏi lại như trên, 7.26).
     - Màn đang dở gọi useChanThoat("thi" | "hoc" | "luyen") khi cần hỏi lại,
       useChanThoat(null) khi không cần.
     - Màn bên trong muốn tự chặn nút Back (ví dụ rời một đề thi đang làm) thì
       dùng useThuThoat(): thu(ham) hỏi lại nếu cần, trả về false khi đã hỏi.
   ============================================================================= */

import { createContext, useContext, useEffect, useState } from "react";

import { useNguoiDung } from "../nguoi-dung/NguoiDung.jsx";
import HopThoaiXacNhan from "../thanh-phan/HopThoaiXacNhan.jsx";
import { useLopLichSu } from "../thanh-phan/lichSu.js";

const BoiCanh = createContext(null);

const LOI_HOI = {
  thi: {
    tieuDe: "Bạn chưa hoàn thành bài thi",
    noiDung: "Thoát ra bây giờ sẽ mất hết các câu bạn đã làm. Bạn có chắc chắn muốn thoát không?",
    nutHuy: "Làm tiếp",
  },
  hoc: {
    tieuDe: "Bạn chưa học xong tiến trình hôm nay",
    noiDung: "Bạn có muốn thoát không?",
    nutHuy: "Học tiếp",
  },
  luyen: {
    tieuDe: "Bạn chưa luyện tập xong tiến trình hôm nay",
    noiDung: "Bạn có muốn thoát không?",
    nutHuy: "Luyện tiếp",
  },
};

/** Màn đang dở báo cho khung biết: loai = "thi" | "hoc" | "luyen" | null. */
export function useChanThoat(loai) {
  const dat = useContext(BoiCanh)?.datLoai;
  useEffect(() => {
    if (!dat || !loai) return undefined;
    dat(loai);
    return () => dat(null);
  }, [dat, loai]);
}

/** thu(ham): chạy ham ngay, hoặc hỏi lại trước (trả về false) nếu đang dở. */
export function useThuThoat() {
  const bc = useContext(BoiCanh);
  return (ham) => (bc ? bc.thu(ham) : (ham(), true));
}

/**
 * Bọc nội dung màn con. `children` là hàm nhận chanThoat(ham): trả về hàm mới,
 * khi có màn đang dở thì hỏi lại trước khi chạy `ham`.
 */
export function KhungChanThoat({ back = null, children }) {
  const nd = useNguoiDung();
  const [loai, setLoai] = useState(null);
  const [choChay, setChoChay] = useState(null); // hàm thoát đang chờ đồng ý

  // Chạy ham, hoặc hỏi lại trước nếu đang dở (khi đó trả về false)
  const thu = (ham) => {
    if (!loai) {
      ham();
      return true;
    }
    setChoChay(() => ham);
    return false;
  };
  const chanThoat = (ham) => () => thu(ham);
  useLopLichSu(Boolean(back), () => thu(back));

  const hoi = loai && LOI_HOI[loai];
  return (
    <BoiCanh.Provider value={{ datLoai: setLoai, thu }}>
      {children(chanThoat)}
      {choChay && hoi && (
        <HopThoaiXacNhan
          tieuDe={hoi.tieuDe}
          noiDung={
            <>
              <p className="m-0 leading-relaxed">
                {hoi.noiDung}
                {/* Học / luyện tập: phần đã làm đúng được lưu ngay (theo tài khoản, hoặc trên máy này
                    với khách — quyết định 7.106, mục 4a) */}
                {loai !== "thi" && (nd.daDangNhap ? " Phần bạn đã làm vẫn được lưu." : " Phần bạn đã làm đúng vẫn được giữ trên máy này.")}
              </p>
            </>
          }
          nutXacNhan="Thoát"
          nutHuy={hoi.nutHuy}
          nutChinhLaHuy
          khiHuy={() => setChoChay(null)}
          khiXacNhan={() => {
            const ham = choChay;
            setChoChay(null);
            ham();
          }}
        />
      )}
    </BoiCanh.Provider>
  );
}
