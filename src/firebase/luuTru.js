/* =============================================================================
   LƯU TRỮ TIẾN ĐỘ TRÊN FIRESTORE
   =============================================================================

   Firestore CHỈ lưu tiến độ và cài đặt của người dùng. Bài học nằm trong file
   JSON tĩnh, không lưu ở đây.

   Mỗi người dùng có ĐÚNG MỘT tài liệu:  nguoiDung/{uid}

       {
         caiDat:  { furigana: "bat" | "tat", giaoDien: "sang" | "toi" },
         daHoc:   { "han-0001": true, "tu-0007": true, ... },
         tapViet: { "han-0001": { trung: { soLan, tongSai, lanCuoiSai, lanCuoi },
                                  nhat:  { ... } } },
         loTrinh: { bai: 7, buoc: ["tu-the"] },   // tiến độ bài học (GĐ 10)
         mucTieu: ...  (mục tiêu tự chọn của GĐ 7, không còn dùng, giữ cho tài liệu cũ)
         hocNgayCoBan: { bai, ngay, xong, hoc: [...], luyen: {...} }  // khoá Tiếng Trung cơ bản (18.95)
         onTapCoBan:   { "hsk1-03-07": { m, h }, ... }                // lịch ôn câu sai của khoá đó
         nhatKy:  { "2026-09-21": { dung: {...}, sai: {...}, giay, dat } },
         chuoi:   { dai: 3, ngayCuoiDat: "2026-09-21" },
         capNhatLuc: <thời điểm máy chủ>
       }

   Cấu trúc nhatKy xem ở src/nguoi-dung/nhatKy.js.

   Chỉ ghi THEO LÔ (xem NguoiDung.jsx): gom nhiều thay đổi rồi ghi một lần, để
   tiết kiệm lượt ghi của gói miễn phí.

   Quy tắc bảo mật nằm ở firestore.rules: mỗi người chỉ đọc/ghi được tài liệu
   của chính mình.
   ============================================================================= */

import { layDichVu } from "./khoiTao.js";
import { XOA } from "../nguoi-dung/nhatKy.js";

const BO_SUU_TAP = "nguoiDung";

/**
 * Đọc tiến độ đã lưu. Người dùng mới chưa có tài liệu thì trả về giá trị rỗng.
 * Ném lỗi nếu không đọc được (người gọi sẽ báo bằng tiếng Việt).
 * @returns {Promise<{caiDat, daHoc, tapViet, loTrinh, nhatKy, chuoi}>}
 */
export async function docTienDo(uid) {
  const { db } = await layDichVu();
  const { doc, getDoc } = await import("firebase/firestore");
  const anh = await getDoc(doc(db, BO_SUU_TAP, uid));
  const d = anh.exists() ? anh.data() : {};
  return {
    caiDat: d.caiDat ?? null,
    daHoc: d.daHoc ?? {},
    tapViet: d.tapViet ?? {},
    loTrinh: d.loTrinh ?? null,
    nhatKy: d.nhatKy ?? {},
    chuoi: d.chuoi ?? null,
    // Khoá Tiếng Trung cơ bản kiểu Nihongo (quyết định 18.95): tiến độ học hằng ngày và
    // lịch ôn tập câu sai, hai trường RIÊNG, không đụng tiến độ Phần 1
    hocNgayCoBan: d.hocNgayCoBan ?? null,
    onTapCoBan: d.onTapCoBan ?? {},
    // Thông báo nhắc học: chỉ cần biết đang bật hay tắt (token do file riêng lo).
    // MẶC ĐỊNH BẬT (quyết định 18.58): chỉ tắt khi người học đã tự tắt (bat = false).
    thongBaoBat: d.thongBao?.bat !== false,
  };
}

/**
 * Ghi một lô thay đổi. Dùng merge nên chỉ đổi đúng những khoá có trong lô,
 * không xoá phần còn lại.
 * @param {string} uid
 * @param {{caiDat, daHoc, tapViet, loTrinh, chuoi, nhatKy}} lo
 *        Trong nhatKy, ngày nào mang giá trị XOA thì bị xoá khỏi tài liệu.
 */
export async function ghiLo(uid, lo) {
  const { db } = await layDichVu();
  const { deleteField, doc, setDoc, serverTimestamp } = await import(
    "firebase/firestore"
  );

  const noiDung = { capNhatLuc: serverTimestamp() };
  if (lo.caiDat) noiDung.caiDat = lo.caiDat;
  if (lo.daHoc && Object.keys(lo.daHoc).length > 0) noiDung.daHoc = lo.daHoc;
  if (lo.tapViet && Object.keys(lo.tapViet).length > 0) noiDung.tapViet = lo.tapViet;
  if (lo.loTrinh) noiDung.loTrinh = lo.loTrinh;
  if (lo.chuoi) noiDung.chuoi = lo.chuoi;
  if (lo.hocNgayCoBan) noiDung.hocNgayCoBan = lo.hocNgayCoBan;
  if (lo.onTapCoBan && Object.keys(lo.onTapCoBan).length > 0) noiDung.onTapCoBan = lo.onTapCoBan;
  if (lo.nhatKy && Object.keys(lo.nhatKy).length > 0) {
    noiDung.nhatKy = Object.fromEntries(
      Object.entries(lo.nhatKy).map(([ngay, gt]) => [
        ngay,
        gt === XOA ? deleteField() : gt,
      ]),
    );
  }

  await setDoc(doc(db, BO_SUU_TAP, uid), noiDung, { merge: true });
}
