# Chuyển luồng học Riyi Nihongo sang Phần 2 "Tiếng Trung cơ bản" (quyết định 18.95, 18.96)

Tài liệu GĐ 2: bảng chuyển đổi Nhật → Trung và kế hoạch dựng (GĐ 3). Ai làm GĐ 3 đọc file này,
`CLAUDE.md`, `tai-lieu/QUYET-DINH-DA-CHOT.md` (18.95, 18.96) trước.

Nguồn code: `D:\RiYi Nihongo\src` (đọc, không sửa). Đích: `D:\Riyi Chinese\src`.

## 1. Màn hình và điều hướng (chép nguyên Nihongo)

| Nihongo (file) | Phần 2 Tiếng Trung | Ghi chú |
| --- | --- | --- |
| `hoc-ngay/TrangChu.jsx` | Trang chủ Phần 2 | Mở khi bấm ô "Tiếng Trung cơ bản" ở màn chọn khoá. Logo "Về màn chọn khoá" thay "Về trang chủ" khi cần thoát hẳn Phần 2. |
| `hoc-ngay/ManChao.jsx` | Hỏi "Bạn đã biết pinyin chưa?" | 3 lựa chọn: mới bắt đầu → khoá Pinyin; đã biết pinyin → HSK 1 bài 1; kiểm tra giúp tôi → bài xác nhận trình độ. |
| `hoc-ngay/ChonTrinhDo.jsx` | Chọn: Pinyin, HSK 1, HSK 2, HSK 3, HSK 4 | |
| `hoc-ngay/XacNhanTrinhDo.jsx` | Pinyin 6 câu (nghe/nhìn chọn thanh) → HSK 1→4 mỗi cấp 10 câu | Đúng ≥ 8 lên cấp; dừng ở bài của câu sai đầu tiên. |
| `hoc-ngay/HocHangNgay.jsx` | Học hằng ngày: Từ vựng → Ngữ pháp → Chữ Hán | Tập viết chữ: KhungTapViet có sẵn của Riyi Chinese. |
| `hoc-ngay/LuyenTapHangNgay.jsx` | Từ vựng · Ngữ pháp · Chữ Hán · Nghe (HSK 1, 2, 4) · Đọc | |
| `hoc-ngay/LuyenMotBai.jsx` | Luyện tập một bài bất kỳ (từ tab Bài học) | |
| `on-tap/OnTapHomNay.jsx`, `on-tap/onTap.js` | Ôn tập câu sai | Câu gõ: gõ pinyin số thanh (mục 4). |
| `thi-thu/*` | Thi thử: 30 đề HSK 1–6 có sẵn (`public/du-lieu/thi-thu/Hxxxxx/de.json`) | Đồng hồ, phiếu trả lời, kết quả, lịch sử điểm, giải thích (GĐ 4 viết `giai-thich.json` cho HSK 1–3 trước). |
| Review cuối tuần, màn Mục tiêu (chuỗi ngày, mặt trời) | Giống Nihongo | |
| `man-hinh/KhungApp.jsx` + `thanh-phan/ThanhDuoi.jsx` | Thanh dưới: Trang chủ · Bài học · Ôn tập · Thi thử · Tra cứu | |
| `nhat/TabBaiHoc.jsx` | Tab Bài học: danh sách 68 bài HSK 1–4 + khoá Pinyin; trang mỗi bài hiện nội dung bài hiện có (bài khoá có âm thanh, từ, ngữ pháp, chữ Hán, bài tập sách, luyện thêm, văn hoá) + ô "Luyện tập bài này" | Dùng lại các thành phần hiển thị trong `src/co-ban/` (BuoiCap4.jsx, ThanhPhanChung.jsx, HocTheoPhan.jsx). |
| `nhat/TabTraCuu.jsx` | Tra cứu: Chữ Hán · Từ vựng · Ngữ pháp | Dùng lại `man-hinh/TabChuHan.jsx`, `TabTuVung.jsx`, `TabNguPhap.jsx` (HSK 1–6). |
| `hoc-ngay/chanThoat.jsx` | Giữ nguyên | |
| Luyện thêm (ô trang chủ) | Mở bài tập sách + luyện thêm của bài hôm nay | |

Thông báo đẩy (`src/thong-bao`, GitHub Actions): GIỮ NGUYÊN như hiện tại.

## 2. Số liệu (giữ nguyên Nihongo, `hoc-ngay/hocNgay.js`)

- Học: 3 phần `tv`, `np`, `kj` (kj = Chữ Hán). Mỗi phần `SO_CAU_KIEM_TRA = 20` câu, phải đúng hết; phần ít nội dung thì đúng hết số câu có. 4 câu chuyển từ Luyện tập.
- Luyện tập: `CHIA_CAU` tv 26, np 11, kj 16, doc 6; nghe = toàn bộ câu nghe của bài.
- Từ vựng: 3 dạng × 10 câu (chọn nghĩa, chọn từ, chọn pinyin). Chữ Hán: 20 câu (10 chọn chữ gần giống, còn lại chọn pinyin).
- Ngữ pháp: 15 câu bài tập của bài, thiếu thì lấy bài trước cùng cấp (5 bài cuối cấp trước).
- Ôn tập: `SO_CAU_MOI_NGAY = 30`; chỉ mục làm sai; lần đầu trắc nghiệm, từ lần 2 câu gõ.
- Mỗi ngày một bài; phần Học đạt 100% thì hôm sau mới sang bài tiếp.
- % Luyện tập = câu làm đúng / tổng câu.

## 3. Dữ liệu: dựng dạng Nihongo từ dữ liệu Phần 2 hiện có

Công cụ mới `cong-cu/dung-hoc-ngay-co-ban.py` đọc `public/du-lieu/co-ban/hsk{1,2,3,4}/bai-XX.json` (đã có)
và ghi ra (đặt tên giống Nihongo để chép code ít sửa nhất):

| File ra | Giống Nihongo | Nội dung |
| --- | --- | --- |
| `public/du-lieu/hoc-ngay/giao-trinh-hsk{N}.json` | `giao-trinh-n5.json` | `{loai, cap, phienBan, baiHoc:[…]}` |
| `public/du-lieu/hoc-ngay/hsk{N}/bai-K.json` | `giao-trinh/n5/bai-1.json` | một bài (K = số bài toàn lộ trình) |
| `public/du-lieu/hoc-ngay/chu-han-hsk{N}.json` | `kanji-n5.json` | chữ của cấp, `viDu` có `bai` |
| `public/du-lieu/hoc-ngay/chu-gan-giong.json` | `kanji-giong.json` | `{giong: {chữ: [chữ gần giống…]}}` |
| `public/du-lieu/hoc-ngay/nghe-hsk{N}.json` | `nghe/n1.json` | câu nghe (chỉ HSK 1, 2, 4) |
| `public/du-lieu/hoc-ngay/doc-hsk{N}.json` | `doc-hieu/n5.json` | câu đọc từ bài khoá |

Đánh số bài toàn lộ trình (`BAI_CUA_CAP`): Pinyin = khoá riêng (Bài 0, như KANA); HSK 1 bài 1–15 → 1–15;
HSK 2 → 16–30; HSK 3 → 31–48; HSK 4 → 49–68. Tiến độ lưu Firestore trường MỚI `hocNgayCoBan` (không đụng
tiến độ Phần 1), Ôn tập trường mới `onTapCoBan`.

Ánh xạ một bài:

| Nihongo | Lấy từ bai-XX.json Phần 2 |
| --- | --- |
| `tieuDe` (có furigana) | `ten.trung` + `ten.pinyin` → `{trung, pinyin}` |
| `tieuDeViet` | `ten.viet` |
| `mucTieu` | tên các điểm ngữ pháp + chủ đề bài khoá (máy ghép) |
| `tuVung[] {id, nhat, doc, viet, loai, viDu}` | `hoiThoai[].tuMoi` + `tuBoSung2025` → `{id:"hsk3-05-07", trung, pinyin[], viet, loai, viDu:{trung,pinyin,viet}}`; viDu = câu bài khoá đầu tiên chứa từ |
| `nguPhap[] {id, mau, nghia, giaiThich, viDu}` | `nguPhap[]` (`ten`, `mau`, `giaiThich`, `viDu`) |
| `baiTap[] {id, de, chon[4], dung, giaiThich}` | câu trắc nghiệm có sẵn trong `nguPhap[].luyen`, `luyenTap` (chon, chon-tu-dien), `baiTapSach`, `baiTap` (sách bài tập HSK 1, 4); câu tự luận bỏ |
| `hoiThoai {boiCanh, cau[]}` | `hoiThoai[]` (các bài khoá) |
| kanji của bài | `chuHanBai` (HSK 2, 3, 4) / `chuHan.chuDocThe` (HSK 1) |
| câu nghe | bài khoá có `am` + `cauHoi` (HSK 2) / bài nghe sách bài tập (`baiTap.nghe`, HSK 1, 4) |
| câu đọc | `cauHoi` của bài khoá + câu đọc hiểu (`chon` có `doan`) |

## 4. Phần riêng tiếng Nhật → tiếng Trung

| Nihongo | Tiếng Trung |
| --- | --- |
| `ChuNhat` (furigana, `lang="ja"`) | `ChuTrung` (pinyin ruby, `lang="zh-CN"`), có sẵn |
| Bật/tắt furigana; Luyện tập ẩn furigana | Luyện tập ẩn pinyin trên đề (như Nihongo ẩn furigana); giải thích sau khi trả lời có pinyin |
| `docGanGiong.js` (cách đọc kana gần giống) | `pinyinGanGiong.js`: lựa chọn sai = cùng âm khác thanh, hoặc âm dễ nhầm (zh/z, ch/c, sh/s, an/ang, en/eng, in/ing, ü/u, n/l); bảng 2×2 như Nihongo |
| `kanji-giong.json` | `chuHanSach.hinhGan` của bài + chữ chung bộ phận (`boThu` trong `chu-han-hsk*.json`) |
| `romaji.js` (gõ romaji → kana) | `pinyinGo.js`: gõ `ni3hao3` → `nǐhǎo`; so khớp cả chữ cái lẫn thanh; `v` = ü; thanh nhẹ 5 hoặc không số |
| Khoá Bảng chữ cái (`bang-chu/`, HocKana) | Khoá Pinyin = Bài 0 (`co-ban/BaiKhong.jsx`, `bai-00.json`): 2 bài, câu kiểm tra nghe chọn thanh (có sẵn trò chơi) |
| Âm On/Kun của kanji | pinyin + âm Hán Việt (`han-viet.json`) |

## 5. Giao diện

- Toàn app theo giao diện Nihongo (màu, cỡ chữ, nút, thẻ, khung đáp án `DapAn.jsx`, `CauTracNghiem.jsx`), logo giữ của Riyi Chinese.
- Bỏ theme **Hoa Đăng Dạ Nguyệt** (`data-theme="den-long"`, `DenLongTreo.jsx`, `DenTrangThai.jsx`, `PhaoHoa.jsx`, các chỗ trong `App.jsx`, `CaiDat.jsx`, `KhungApp.jsx`, `BieuTuong.jsx`, `MatTroi.jsx`): người đang chọn theme này tự về "sang".
- Phần 1 giữ chức năng.

## 6. Thứ tự dựng (GĐ 3, giao trợ lý con)

1. Công cụ dữ liệu `dung-hoc-ngay-co-ban.py` + file ra (mục 3). Kiểm tra số bài, số câu mỗi phần.
2. Chép `hoc-ngay/` (logic + màn), `on-tap/`, sửa phần riêng tiếng Nhật (mục 4); trang chủ Phần 2, thanh dưới, tab Bài học, Tra cứu.
3. Thi thử dạng Nihongo cho đề HSK (giải thích để trống tới GĐ 4).
4. Bỏ theme Hoa Đăng Dạ Nguyệt; đồng bộ giao diện.
5. Chạy `npm run dev`, kiểm tra trên trình duyệt, báo chủ dự án xem. Chưa deploy.
