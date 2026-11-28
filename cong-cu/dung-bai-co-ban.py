# -*- coding: utf-8 -*-
"""
=============================================================================
DỰNG BÀI HỌC PHẦN 2 "TIẾNG TRUNG CƠ BẢN" TỪ BẢN CHÉP TAY GIÁO TRÌNH (18.64–18.67)
=============================================================================

Đầu vào:  cong-cu/co-ban/nguon/hsk<cấp>-bai-<số>.json  (chép tay từ HSK标准教程,
          pinyin gõ cách nhau theo từng chữ, ví dụ "nǐ men hǎo").
Đầu ra:   public/du-lieu/co-ban/hsk<cấp>/bai-<số>.json

Công cụ làm:
  1. Tách pinyin thành mảng khớp TỪNG KÝ TỰ của câu (dấu câu = ""), giống định
     dạng tu-vung-hsk*.json để app dùng chung component ChuTrung.
     Một cụm chữ số (50, 20) ứng với MỘT mục pinyin.
  2. Đối chiếu pinyin chép tay với từ điển pypinyin (mọi cách đọc của chữ):
     âm nào không có trong từ điển thì BÁO LỖI (bắt lỗi gõ nhầm).
  3. Tự sinh ghi chú biến điệu (不, 一, hai thanh 3) — pinyin luôn giữ thanh gốc.
  4. Đối chiếu từ mới với danh sách từ HSK 2025 của app (tu-vung-hsk1..3.json):
     gắn idTuVung + capHsk; từ không có trong danh sách 2025 thì ghi lại để báo.
  5. Kiểm tra file âm thanh được nhắc tới có trong thư mục giáo trình không.

Cách chạy:  python cong-cu/dung-bai-co-ban.py
=============================================================================
"""

import json
import os
import re
import sys
from datetime import date
from pathlib import Path

from pypinyin import Style, pinyin

sys.path.insert(0, str(Path(__file__).resolve().parent))
from ngon_ngu import HAN, bo_dau, ghi_chu_bien_dieu, pinyin_cau  # noqa: E402

GOC = Path(__file__).resolve().parent.parent
NGUON = GOC / "cong-cu" / "co-ban" / "nguon"
DU_LIEU = GOC / "public" / "du-lieu"
GIAO_TRINH = GOC / "Giao_trinh"

SO = re.compile(r"[0-9]+")
# Cách đọc đã xác minh khác gợi ý của pypinyin (đối chiếu đại cương HSK 2025):
# 谁 shéi (HSK 1), 照片 zhàopiàn (HSK 3)
DA_XAC_MINH = {("谁", "shéi"), ("片", "piàn"), ("子", "zǐ")}  # 子 đứng riêng (sách in zǐ)
loi, canh_bao = [], []


def tach_pinyin(trung, py, noi):
    """'你们好！' + 'nǐ men hǎo' -> ['nǐ','men','hǎo','']. Sai số lượng thì ghi lỗi."""
    the = py.split()
    ra, k, i = [], 0, 0
    while i < len(trung):
        c = trung[i]
        m = SO.match(trung, i)
        if m:  # cụm chữ số ăn một mục pinyin, các chữ số sau để rỗng
            ra.append(the[k] if k < len(the) else "?")
            ra += [""] * (len(m.group()) - 1)
            k += 1
            i = m.end()
            continue
        if HAN.match(c) or trung.startswith("___", i) or trung.startswith("……", i):
            do_dai = 3 if trung.startswith("___", i) else 2 if trung.startswith("……", i) else 1
            ra.append(the[k] if k < len(the) else "?")
            ra += [""] * (do_dai - 1)
            k += 1
            i += do_dai
            continue
        ra.append("")
        i += 1
    if k != len(the):
        loi.append(f"{noi}: '{trung}' có {k} chữ nhưng pinyin có {len(the)} âm: '{py}'")
    return ra


def kiem_tra_am(trung, am_tiet, noi):
    """Âm chép tay phải là một cách đọc của chữ theo từ điển (thanh nhẹ: so không dấu)."""
    for c, a in zip(trung, am_tiet):
        if not HAN.match(c) or not a:
            continue
        cac = pinyin(c, style=Style.TONE, heteronym=True)[0]
        a_nho = a.lower()
        if a_nho.endswith("r") and a_nho[:-1] in cac:
            continue  # âm cuốn lưỡi (儿化): 馆儿 guǎnr, 哪儿 nǎr
        if a_nho in cac:
            continue
        if bo_dau(a_nho) == a_nho and a_nho in {bo_dau(x) for x in cac}:
            continue  # thanh nhẹ
        loi.append(f"{noi}: chữ {c} chép '{a}', từ điển chỉ có {cac}")
    # Cách đọc theo ngữ cảnh (pypinyin xét cả cụm từ): khác bản chép tay thì cảnh báo
    # để người rà lại. Bỏ qua 一/不 (sách/app ghi thanh gốc) và thanh nhẹ.
    goi_y = pinyin_cau(trung)
    for c, a, g in zip(trung, am_tiet, goi_y):
        if a and a.lower().endswith("r") and a.lower()[:-1] == g:
            continue  # âm cuốn lưỡi, đã kiểm ở trên
        if (a and g and c not in "一不" and a.lower() != g and bo_dau(a.lower()) != a.lower()
                and (c, a) not in DA_XAC_MINH):
            canh_bao.append(f"{noi}: '{trung}' chữ {c} chép '{a}', từ điển đọc theo cụm là '{g}'")


# Tên riêng có 一 giữ thanh gốc yī khi đọc (sách 新HSK教程2 in Yīfēi, Yīxuě): không ghi chú biến điệu
TEN_GIU_THANH = ("一飞", "一雪")


def cau(trung, py, noi, **them):
    am = tach_pinyin(trung, py, noi)
    # "_" = chữ không có pinyin riêng (儿 của âm cuốn lưỡi: 哪儿 nǎr)
    am = ["" if a == "_" else a for a in am]
    kiem_tra_am(trung, am, noi)
    ra = {"trung": trung, "pinyin": am}
    ghi = ghi_chu_bien_dieu(trung, am)
    for ten in TEN_GIU_THANH:
        if ghi and ten in trung:
            ghi = re.sub(rf"一 đọc thành y[íì] vì đứng trước thanh \d \({ten[1]}\)\.\s?", "", ghi).strip() or None
    if ghi:
        ra["ghiChuBienDieu"] = ghi
    ra.update({k: v for k, v in them.items() if v})
    return ra


def tai_tu_vung(cap=1):
    """Từ HSK 2025 để đối chiếu. Cấp 1 giữ nguyên HSK 1–3 (để dữ liệu HSK 1 không đổi), cấp 4 thêm HSK 4."""
    tu = {}
    # Cấp 2, 3 đối chiếu cả HSK 1–4 (sách cũ dạy từ lệch cấp so với bản 2025)
    for c in range(1, 4 if cap == 1 else 5 if cap in (2, 3) else cap + 1):
        for w in json.loads((DU_LIEU / f"tu-vung-hsk{c}.json").read_text(encoding="utf-8"))["danhSach"]:
            tu.setdefault(w["tu"], w)
    return tu


def tim_am_thanh(cap=1):
    """Mã file mp3 của MỘT cấp: sách giáo khoa '01-1', sách bài tập có tiền tố 'bt-01-1'.
    Cấp 4: file của quyển 下 đã đánh số bài thật (11-1…), nên mã giữ nguyên tên file."""
    ra = set()
    for r, _, fs in os.walk(GIAO_TRINH / f"HSK{cap}"):
        tien_to = "" if "课本" in r else "bt-" if "练习册" in r else None
        if tien_to is not None:
            ra |= {tien_to + f[:-4] for f in fs if f.endswith(".mp3")}
    return ra


def dung_bai_0(nguon):
    """Bài 0 (Claude soạn, không có trong sách): giữ nguyên cấu trúc, gắn pinyin cho chữ Hán ví dụ."""
    ra = {"loai": "bai-co-ban-0", "version": 1, "cap": 1, "bai": 0, "capNhatLuc": date.today().isoformat(),
          "nguon": "Claude soạn (quyết định 18.71). So sánh với tiếng Việt là gần đúng, chờ duyệt.",
          "ten": {"trung": "", "pinyin": [], "viet": nguon["ten"][2]}, "buoi": nguon["buoi"],
          "canKiemTra": ["Toàn bộ nội dung Bài 0 do Claude soạn; so sánh thanh điệu, âm Việt – Trung là gần đúng."]}
    for t in ra["buoi"][0]["thanh"]:
        chu, py, nghia = t["viDu"]
        t["viDu"] = cau(chu, py, "bài 0", viet=nghia)
    for v in ra["buoi"][1]["amTiet"]["viDu"]:
        kiem_tra_am(v[0], [v[1]], "bài 0")
    return ra


def dung_bai(nguon, tu_vung, am_co, cap=1):
    """Bài cấp 1 hoặc cấp 2 (cùng định dạng nguồn và cùng giao diện 6 buổi).
    Cấp 2: không có âm thanh sách; từ mới [chữ, pinyin, từ loại, nghĩa Việt, "boSung"?] lấy nghĩa
    theo sách; từ không nằm trong HSK 1–4 bản 2025 chỉ được thống kê, không phải lỗi."""
    b = nguon["bai"]
    noi = f"bài {b}" if cap == 1 else f"hsk{cap} bài {b}"
    thieu_tu = []

    def tu_moi(ds, loai):
        ra = []
        for x in ds:
            if cap == 2:
                # tuMoi: [chữ, pinyin, từ loại, nghĩa, "boSung"?]; tenRieng, tuBoSung: [chữ, pinyin, nghĩa]
                tu, py = x[0], x[1]
                w = tu_vung.get(tu)
                if loai == "tuMoi":
                    muc = cau(tu, py, f"{noi} {loai} {tu}", tuLoai=x[2])
                    muc["viet"] = x[3]
                    if len(x) > 4 and x[4] == "boSung":
                        muc["boSung"] = True  # sách đánh dấu * : từ bổ sung
                    if not w:
                        thieu_tu.append(tu)
                else:
                    muc = cau(tu, py, f"{noi} {loai} {tu}")
                    muc["viet"] = x[2]
                if w:
                    muc["idTuVung"], muc["capHsk"] = w["id"], w["capHsk"]
                ra.append(muc)
                continue
            tu, py, tl = x[0], x[1], x[2] if len(x) > 2 else ""
            w = tu_vung.get(tu)
            muc = cau(tu, py, f"{noi} {loai} {tu}", tuLoai=tl)
            if len(x) > 3 and x[3] == "boSung":
                muc["boSung"] = True  # sách đánh dấu * : từ bổ sung
            if w:
                muc["idTuVung"], muc["capHsk"] = w["id"], w["capHsk"]
                muc["viet"] = w["nghiaViet"]
            elif loai == "tuMoi":
                thieu_tu.append(tu)
            else:
                muc["viet"] = x[2]
                muc.pop("tuLoai", None)
            ra.append(muc)
        return ra

    def am(ma):
        if ma and ma not in am_co:
            loi.append(f"{noi}: không thấy file âm thanh {ma}.mp3 trong Giao_trinh")
        return ma

    ra = {
        "loai": "bai-co-ban",
        "version": 1,
        "cap": cap,
        "bai": b,
        "capNhatLuc": date.today().isoformat(),
        "nguon": (f"HSK标准教程 1 (HSK Standard Course 1), bài {b}: hội thoại, âm thanh, bài tập chọn lọc."
                  if cap == 1 else
                  f"HSK标准教程 {cap} (HSK Standard Course {cap}), bài {b}: hội thoại, bài tập chọn lọc (không có âm thanh sách)."),
        "ten": cau(nguon["ten"][0], nguon["ten"][1], noi, viet=nguon["ten"][2]),
    }
    if "khoiDong" in nguon:
        k = nguon["khoiDong"]
        ra["khoiDong"] = {
            "tieuDe": k["tieuDe"],
            "anh": k["anh"],
            "tu": [cau(t, p, f"{noi} khởi động", dapAn=d) for t, p, d in k["tu"]],
        }
    ra["hoiThoai"] = []
    for i, h in enumerate(nguon["hoiThoai"], 1):
        muc = {"so": i, "am": am(h.get("am")), "anh": h.get("anh")}  # cấp 2: không có "am"
        if "boiCanh" in h:
            t, p, v = h["boiCanh"]
            muc["boiCanh"] = cau(t, p, noi, viet=v)
        muc["cau"] = [cau(t, p, f"{noi} hội thoại {i}", nguoi=n, viet=v) for n, t, p, v in h["cau"]]
        muc["tuMoi"] = tu_moi(h["tuMoi"], "tuMoi")
        if "tenRieng" in h:
            muc["tenRieng"] = tu_moi(h["tenRieng"], "tenRieng")
        ra["hoiThoai"].append(muc)

    if "nguPhap" in nguon:
        ra["nguPhap"] = [
            {
                "ten": {"trung": g["ten"][0], "viet": g["ten"][1]},
                **({"mau": g["mau"]} if "mau" in g else {}),
                "giaiThich": g["giaiThich"],
                "viDu": [cau(t, p, f"{noi} ngữ pháp", viet=v) for t, p, v in g["viDu"]],
            }
            for g in nguon["nguPhap"]
        ]
    if "luyenTap" in nguon:
        ra["luyenTap"] = []
        for lt in nguon["luyenTap"]:
            muc = {"loai": lt["loai"], "tieuDe": lt["tieuDe"], "cau": []}
            for x in lt["cau"]:
                c = cau(x[0], x[1], f"{noi} luyện tập")
                if len(x) > 2:
                    c["dapAn"] = x[2].split("|")
                muc["cau"].append(c)
            ra["luyenTap"].append(muc)

    # Phát âm: giữ nguyên cấu trúc, chỉ đổi các cặp chữ Hán + pinyin thành câu có mảng pinyin
    ra["phatAm"] = []
    for p in nguon["phatAm"]:
        p = dict(p)
        if p.get("am"):
            am(p["am"])
        for khoa in ("giuNguyen", "doiThanh2", "doiThanh4"):
            if khoa in p:
                p[khoa] = [cau(t, py, f"{noi} {p['tieuDe']}", viet=v) for t, py, v in p[khoa]]
        if p["loai"] in ("thanh-nhe", "phoi-thanh", "trong-am"):  # trong-am: ghi chú trọng âm / ngữ điệu (cấp 2)
            p["viDu"] = [cau(t, py, f"{noi} {p['tieuDe']}", viet=v) for t, py, v in p["viDu"]]
        if p["loai"] == "thanh-dieu":
            p["viDu"] = [cau(t, py, f"{noi} thanh điệu", viet=v) for t, py, v in p["viDu"]]
        if "am_tiet" in p:
            p["amTiet"] = p.pop("am_tiet")
        ra["phatAm"].append(p)

    if "cumTuLop" in nguon:
        c = nguon["cumTuLop"]
        ra["cumTuLop"] = {"am": am(c["am"]), "cau": [cau(t, p, f"{noi} câu dùng trong lớp", viet=v) for t, p, v in c["cau"]]}
    if "chuHan" in nguon:
        ch = nguon["chuHan"]
        ra["chuHan"] = {
            "net": [{"net": n, "ten": t, "pinyin": p, "viet": v, "viDu": vd} for n, t, p, v, vd in ch["net"]],
            "chuDocThe": [{**cau(c, p, f"{noi} chữ độc thể"), "giaiThich": g} for c, p, g in ch["chuDocThe"]],
        }
        if ch.get("cauTruc"):
            ra["chuHan"]["cauTruc"] = [{"ten": t, "viet": v, "viDu": vd} for t, v, vd in ch["cauTruc"]]
        if ch.get("boThu"):
            ra["chuHan"]["boThu"] = [{"bo": b, "ten": t, "pinyin": p, "giaiThich": g, "viDu": vd}
                                     for b, t, p, g, vd in ch["boThu"]]
        if "butThuan" in ch:
            ra["chuHan"]["butThuan"] = [{"quyTac": q, "viet": v, "viDu": vd} for q, v, vd in ch["butThuan"]]
    if "vanDung" in nguon:
        v = nguon["vanDung"]
        ra["vanDung"] = {"tieuDe": v["tieuDe"], "viDu": [cau(t, p, f"{noi} vận dụng", nguoi=n, viet=vi) for n, t, p, vi in v["viDu"]]}
        if "tuBoSung" in v:
            ra["vanDung"]["tuBoSung"] = tu_moi(v["tuBoSung"], "tuBoSung")
    if "vanHoa" in nguon:
        v = nguon["vanHoa"]
        ra["vanHoa"] = {
            "tieuDe": {"trung": v["tieuDe"][0], "viet": v["tieuDe"][1]},
            "noiDung": v["noiDung"],
            "cau": [cau(t, p, f"{noi} văn hóa") for t, p in v["cau"]],
        }

    # Từ HSK 1 bản 2025 sách không dạy, gắn vào bài này (hsk1-tu-bo-sung.json, 18.65)
    f_bs = NGUON / f"hsk{cap}-tu-bo-sung.json"
    if cap == 1 or f_bs.exists():  # cấp 2: file này không bắt buộc
        bo_sung = json.loads(f_bs.read_text(encoding="utf-8")).get(str(b), [])
    else:
        bo_sung = []
    ra["tuBoSung2025"] = []
    for t in bo_sung:
        w = tu_vung.get(t)
        if not w:
            loi.append(f"{noi}: từ bổ sung {t} không có trong tu-vung-hsk*.json")
            continue
        ra["tuBoSung2025"].append({"trung": t, "pinyin": w["pinyin"], "idTuVung": w["id"],
                                   "capHsk": w["capHsk"], "viet": w["nghiaViet"]})
    bt = dung_bai_tap(b, am, noi, cap)
    if bt:
        ra["baiTap"] = bt
    # Điểm ngữ pháp bản 2025 dạy trong bài (hsk<cấp>-ngu-phap.json; cấp 2 chưa có file thì để trống)
    f_np = NGUON / f"hsk{cap}-ngu-phap.json"
    if cap == 1 or f_np.exists():
        ra["nguPhapHsk"] = json.loads(f_np.read_text(encoding="utf-8")).get(str(b), {}).get("hsk", []) \
            if cap != 1 else json.loads(f_np.read_text(encoding="utf-8"))[str(b)]["hsk"]
    else:
        ra["nguPhapHsk"] = []
    gan_hinh(ra, noi, cap)
    ra["canKiemTra"] = [
        "Bản dịch tiếng Việt của hội thoại, ví dụ, giải thích là bản nháp của Claude, chưa có người duyệt.",
        "Pinyin chép tay từ sách (đã đối chiếu tự động với từ điển); ghi chú biến điệu do máy sinh theo quy tắc.",
    ]
    if "khoiDong" in nguon:
        ra["canKiemTra"].append("Đáp án phần khởi động do Claude suy từ ảnh (sách không in đáp án).")
    return ra, thieu_tu


# 6 buổi của bài cấp 2 theo 新HSK教程2 (quyết định 18.83): 3 bài hội thoại + 1 đoạn văn mỗi bài
BUOI_CAP2 = [
    {"so": 1, "ten": "Từ vựng", "moTa": "Từ mới của bài, nghĩa theo ngữ cảnh, nhãn HSK 2025, câu kiểm tra"},
    {"so": 2, "ten": "Ngữ pháp", "moTa": "Điểm ngữ pháp của bài, ví dụ, hoàn thành hội thoại, câu kiểm tra"},
    {"so": 3, "ten": "Chữ Hán", "moTa": "Chữ HSK 2 mới của bài, tập viết, câu kiểm tra"},
    {"so": 4, "ten": "Bài khoá", "moTa": "Khởi động, nghe và đọc bốn bài khoá, câu hỏi nghe hiểu"},
    {"so": 5, "ten": "Luyện tập", "moTa": "Sách bài tập, chọn từ điền, trả lời câu hỏi, tả tranh"},
    {"so": 6, "ten": "Ôn tập", "moTa": "Kiểm tra nhanh nghĩa, đóng vai, văn hoá"},
]

# 6 buổi của bài cấp 3 (khung 新HSK教程3, nội dung Claude soạn, quyết định 18.89): cùng thứ tự với cấp 2, 4 (18.88)
BUOI_CAP3 = [
    {"so": 1, "ten": "Từ vựng", "moTa": "Từ mới của bài, nghĩa theo ngữ cảnh, nhãn HSK 2025, câu kiểm tra"},
    {"so": 2, "ten": "Ngữ pháp", "moTa": "Các điểm ngữ pháp, câu tự luyện, câu kiểm tra"},
    {"so": 3, "ten": "Chữ Hán", "moTa": "Chữ HSK 3 mới của bài, chữ dễ nhầm, chữ đa âm, tập viết, câu kiểm tra"},
    {"so": 4, "ten": "Bài khoá", "moTa": "Đọc bốn bài khoá, câu hỏi đọc hiểu"},
    {"so": 5, "ten": "Luyện tập", "moTa": "Chọn từ điền, nối câu, đọc hiểu, trả lời câu hỏi dạng đề HSK 3"},
    {"so": 6, "ten": "Ôn tập", "moTa": "Kiểm tra nhanh nghĩa, từ hay đi cùng nhau, đóng vai, văn hoá"},
]

# 6 buổi của bài cấp 4. Quyết định 18.88 đổi thứ tự giống Riyi Nihongo:
# học Từ vựng → Ngữ pháp → Chữ Hán trước, rồi mới đọc bài khoá và làm bài tập.
# App đọc trường "buoi" này của bài.
BUOI_CAP4 = [
    {"so": 1, "ten": "Từ vựng", "moTa": "Từ mới của bài, nghĩa theo ngữ cảnh, nhãn HSK 2025, câu kiểm tra"},
    {"so": 2, "ten": "Ngữ pháp", "moTa": "Các điểm ngữ pháp, câu tự luyện, so sánh từ gần nghĩa, câu kiểm tra"},
    {"so": 3, "ten": "Chữ Hán", "moTa": "Chữ HSK 4 mới của bài, tập viết, câu kiểm tra"},
    {"so": 4, "ten": "Bài khoá", "moTa": "Khởi động, nghe và đọc năm bài khoá"},
    {"so": 5, "ten": "Luyện tập", "moTa": "Bài tập sách bài tập, chọn từ điền, trả lời, kể lại"},
    {"so": 6, "ten": "Ôn tập", "moTa": "Kiểm tra nhanh nghĩa, mở rộng từ, vận dụng, văn hoá"},
]


def gan_chu_han_bai(cap, thu_muc):
    """Chia chữ Hán của cấp (chu-han-hsk<cấp>.json) vào từng bài (quyết định 18.88), giống cách
    Riyi Nihongo lấy kanji của bài: (1) chữ có trong từ mới / từ bổ sung của bài, chưa dạy ở bài trước;
    (2) chữ còn lại: bài đầu tiên có chữ đó trong bài khoá; (3) vẫn còn: bài ít chữ nhất.
    Mỗi chữ kèm một từ của bài chứa chữ đó để làm ví dụ."""
    f_chu = DU_LIEU / f"chu-han-hsk{cap}.json"
    if not f_chu.exists():
        loi.append(f"thiếu {f_chu.name}, không chia được chữ Hán cho HSK {cap}")
        return
    bo = [c["gianThe"] for c in json.loads(f_chu.read_text(encoding="utf-8"))["danhSach"]]
    cac_tep = sorted(thu_muc.glob("bai-*.json"))
    cac_bai = [json.loads(f.read_text(encoding="utf-8")) for f in cac_tep]
    if not cac_bai:
        return
    da, chia = set(), []
    for b in cac_bai:
        tu = [t for h in b["hoiThoai"] for t in h["tuMoi"]] + b.get("tuBoSung2025", [])
        ds = {}
        for t in tu:
            for ch in t["trung"]:
                if ch in bo and ch not in da and ch not in ds:
                    ds[ch] = t
        da |= set(ds)
        chia.append(ds)
    con = [c for c in bo if c not in da]
    # Chưa đủ bài của cấp (đang làm dở): chỉ gắn theo từ mới, chưa rải chữ còn lại để bài đã có không bị dồn chữ
    f_ml = NGUON / f"hsk{cap}-muc-luc.json"
    du_bai = (not f_ml.exists()) or len(cac_bai) >= len(json.loads(f_ml.read_text(encoding="utf-8"))["bai"])
    if not du_bai:
        con = []
    for i, b in enumerate(cac_bai):
        van = json.dumps(b["hoiThoai"], ensure_ascii=False)
        for ch in [c for c in con if c in van]:
            chia[i][ch] = None
            con.remove(ch)
    for ch in con:
        i = min(range(len(chia)), key=lambda k: len(chia[k]))
        chia[i][ch] = None
        canh_bao.append(f"HSK {cap}: chữ {ch} không có trong bài nào, gắn tạm vào bài {cac_bai[i]['bai']}")
    for f, b, ds in zip(cac_tep, cac_bai, chia):
        b["chuHanBai"] = [{"chu": ch, **({"tu": {k: t[k] for k in ("trung", "pinyin", "viet")}} if t else {})}
                          for ch, t in ds.items()]
        f.write_text(json.dumps(b, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"HSK {cap}: chia {len(bo)} chữ Hán vào {len(cac_bai)} bài: "
          + " ".join(str(len(x)) for x in chia))


def pinyin_nguoi(ten, kho_py, tu_vung):
    """Pinyin từng chữ của tên người nói ('孙月', '李老师'): khớp tên riêng của bài, phần còn lại lấy
    từ từ vựng / từ điển. Thanh gốc."""
    for k in sorted(kho_py, key=len, reverse=True):
        if ten == k:
            return list(kho_py[k])
    ra, i = [], 0
    while i < len(ten):
        # khớp cụm dài nhất bắt đầu từ vị trí i trong kho pinyin của bài
        dai = next((j for j in range(len(ten), i, -1) if ten[i:j] in kho_py), None)
        if dai:
            ra += list(kho_py[ten[i:dai]])
            i = dai
            continue
        w = tu_vung.get(ten[i:])
        if w and len(w["pinyin"]) == len(ten[i:]):
            ra += list(w["pinyin"])
            break
        ra += pinyin_cau(ten[i:])
        break
    return ra


def dung_bai_cap4(nguon, tu_vung, am_co, cap=4):
    """Bài cấp 4 (HSK标准教程 4) và cấp 2 (新HSK教程2, quyết định 18.83: cùng khung 6 buổi kiểu HSK 4).
    Trả về (bài, danh sách từ ngoài HSK 2025)."""
    b = nguon["bai"]
    noi = f"hsk{cap} bài {b}"
    ngoai_2025 = []
    kho_py = {}  # từ -> pinyin từng chữ, để gắn pinyin cho từ trong ô chọn từ điền

    def nho_py(muc):
        kho_py.setdefault(muc["trung"], muc["pinyin"])

    def tu_moi(ds, loai):
        ra = []
        for x in ds:
            tu, py = x[0], x[1]
            if loai == "tenRieng":
                muc = cau(tu, py, f"{noi} tên riêng {tu}")
                muc["viet"] = x[2]
            else:
                muc = cau(tu, py, f"{noi} từ mới {tu}", tuLoai=x[2])
                muc["viet"] = x[3]  # cấp 4: luôn lấy nghĩa theo ngữ cảnh bài (phần tử thứ 4)
                if len(x) > 4 and x[4] == "boSung":
                    muc["boSung"] = True  # sách đánh dấu * : từ bổ sung
                w = tu_vung.get(tu)
                if w:
                    muc["idTuVung"], muc["capHsk"] = w["id"], w["capHsk"]
                else:
                    ngoai_2025.append(tu)
            nho_py(muc)
            ra.append(muc)
        return ra

    def am(ma):
        if ma and ma not in am_co:
            loi.append(f"{noi}: không thấy file âm thanh {ma}.mp3 trong Giao_trinh/HSK{cap}")
        return ma

    def tu_co_py(tu, noi_tu):
        """Từ (chuỗi, hoặc [chữ, pinyin]) -> {trung, pinyin}. Pinyin lấy từ bài, rồi từ danh sách HSK, rồi máy đoán."""
        if isinstance(tu, list):
            m = cau(tu[0], tu[1], noi_tu)
            return {"trung": m["trung"], "pinyin": m["pinyin"]}
        if tu in kho_py:
            return {"trung": tu, "pinyin": kho_py[tu]}
        w = tu_vung.get(tu)
        if w and len(w["pinyin"]) == len(tu):
            return {"trung": tu, "pinyin": list(w["pinyin"])}
        canh_bao.append(f"{noi_tu}: từ '{tu}' không có pinyin trong bài, máy tự đoán theo từ điển")
        return {"trung": tu, "pinyin": pinyin_cau(tu)}

    ra = {
        "loai": "bai-co-ban",
        "version": 1,
        "cap": cap,
        "bai": b,
        "quyen": nguon.get("quyen"),
        "capNhatLuc": date.today().isoformat(),
        "nguon": (f"HSK标准教程 4 ({nguon.get('quyen', '')}), bài {b}: bài khoá, ngữ pháp, từ vựng, bài tập sách bài tập."
                  if cap == 4 else
                  f"Theo khung 新HSK教程 3 (New HSK Course 3), bài {b}: chủ đề, từ mới, điểm ngữ pháp. Bài khoá, ví dụ, bài tập do Riyi soạn."
                  if cap == 3 else
                  f"新HSK教程 {cap} (New HSK Course {cap}), bài {b}: bài khoá, âm thanh, ngữ pháp, luyện tập."),
        "ten": cau(nguon["ten"][0], nguon["ten"][1], noi, viet=nguon["ten"][2]),
        "buoi": [dict(x) for x in {2: BUOI_CAP2, 3: BUOI_CAP3, 4: BUOI_CAP4}[cap]],
    }
    if "khoiDong" in nguon:
        k = nguon["khoiDong"]
        ra["khoiDong"] = {
            "tieuDe": k["tieuDe"],
            "anh": [f"khoi-dong-{c}" for c in k["anh"]],
            "tu": [cau(t, p, f"{noi} khởi động", dapAn=d) for t, p, d in k["tu"]],
        }

    ra["hoiThoai"] = []
    for i, h in enumerate(nguon["hoiThoai"], 1):
        muc = {"so": i, "am": am(h.get("am"))}
        if "boiCanh" in h:
            t, p, v = h["boiCanh"]
            muc["boiCanh"] = cau(t, p, f"{noi} bối cảnh {i}", viet=v)
        if h.get("doanVan"):
            muc["doanVan"] = True
            muc["dauDoan"] = h.get("dauDoan", [0])
            if any(d >= len(h["cau"]) for d in muc["dauDoan"]):
                loi.append(f"{noi} bài khoá {i}: dauDoan {muc['dauDoan']} vượt số câu {len(h['cau'])}")
        # Từ mới và tên riêng làm trước, để biết pinyin tên người nói
        muc_tu_moi = tu_moi(h["tuMoi"], "tuMoi")
        muc_ten = tu_moi(h["tenRieng"], "tenRieng") if "tenRieng" in h else None
        muc["cau"] = []
        for n, t, p, v in h["cau"]:
            c = cau(t, p, f"{noi} bài khoá {i}", nguoi=n, viet=v)
            if n and HAN.search(n):
                c["nguoiPinyin"] = pinyin_nguoi(n, kho_py, tu_vung)
            muc["cau"].append(c)
        muc["tuMoi"] = muc_tu_moi
        if muc_ten is not None:
            muc["tenRieng"] = muc_ten
        # Cấp 2: câu hỏi nghe hiểu của bài khoá (nghe hai lần, chọn đáp án / đúng sai)
        # nguồn: [[câu hỏi, pinyin, [[lựa chọn, pinyin], ...], "A"]]; đúng/sai: lựa chọn là 对/错
        if h.get("cauHoi"):
            muc["cauHoi"] = []
            for hc, hp, lc, dap in h["cauHoi"]:
                ma = "ABCD"[: len(lc)]
                if dap not in ma:
                    loi.append(f"{noi} bài khoá {i}: đáp án '{dap}' không nằm trong {ma}")
                muc["cauHoi"].append({
                    "hoi": cau(hc, hp, f"{noi} câu hỏi bài khoá {i}"),
                    "luaChon": [{"ma": ma[k], **cau(t, p, f"{noi} câu hỏi bài khoá {i}")} for k, (t, p) in enumerate(lc)],
                    "dapAn": dap,
                })
        ra["hoiThoai"].append(muc)

    def cau_viet(x, noi_x, **them):
        """[chữ, pinyin, việt] -> câu có bản dịch."""
        return cau(x[0], x[1], noi_x, viet=x[2], **them)

    ra["nguPhap"] = []
    for g in nguon.get("nguPhap", []):
        muc = {
            "ten": {"trung": g["ten"][0], "viet": g["ten"][1]},
            **({"mau": g["mau"]} if "mau" in g else {}),
            "giaiThich": g["giaiThich"],
            "viDu": [cau_viet(x, f"{noi} ngữ pháp") for x in g["viDu"]],
        }
        if g.get("luyen"):
            muc["luyen"] = [
                {"de": cau(de, dp, f"{noi} luyện ngữ pháp"), "goiY": goi_y,
                 "mau": cau(mc, mp, f"{noi} luyện ngữ pháp", viet=mv)}
                for de, dp, goi_y, mc, mp, mv in g["luyen"]
            ]
        ra["nguPhap"].append(muc)

    if nguon.get("soSanh"):
        ra["soSanh"] = []
        for s in nguon["soSanh"]:
            ra["soSanh"].append({
                "tu": s["tu"],
                "tuCoPinyin": [tu_co_py(t, f"{noi} so sánh") for t in s["tu"]],  # để hiện chữ Hán có pinyin
                "sauNguPhap": s.get("sauNguPhap"),
                "giong": s["giong"],
                "viDuGiong": [cau_viet(x, f"{noi} so sánh") for x in s.get("viDuGiong", [])],
                "khac": [{"y": k["y"], "viDu": [cau_viet(x, f"{noi} so sánh") for x in k["viDu"]]} for k in s["khac"]],
                "baiTap": [{"cau": cau(c, p, f"{noi} bài tập so sánh"), "dapAn": d} for c, p, d in s.get("baiTap", [])],
            })

    def nhom_dien(n, noi_n):
        """Nhóm chọn từ điền: danh sách từ (có pinyin) + câu có ___ và đáp án."""
        tu = [tu_co_py(t, noi_n) for t in n["tu"]]
        cac_tu = {t["trung"] for t in tu}
        cacs = []
        for c, p, dap, v in n["cau"]:
            if dap not in cac_tu:
                loi.append(f"{noi_n}: đáp án '{dap}' không nằm trong danh sách từ {sorted(cac_tu)}")
            cacs.append(cau(c, p, noi_n, dapAn=dap, viet=v))
        return {"tu": tu, "cau": cacs}

    def nhom_luyen(ds, noi_l):
        """Danh sách nhóm luyện tập (luyenTap của bài hoặc luyenThem) -> dạng app đọc."""
        kq = []
        for lt in ds:
            muc = xu_ly_luyen(lt, noi_l)
            if muc:
                kq.append(muc)
        return kq

    def xu_ly_luyen(lt, noi):
        muc = {"loai": lt["loai"], "tieuDe": lt["tieuDe"]}
        if lt.get("anPinyin"):
            muc["anPinyin"] = True  # bài chọn pinyin đúng: không hiện pinyin của câu hỏi
        if lt.get("doan"):  # đoạn văn đọc hiểu đi kèm câu hỏi
            muc["doan"] = [cau(c, p, f"{noi} đoạn đọc hiểu", viet=v) for c, p, v in lt["doan"]]
        if lt.get("hinh"):  # sách bài tập: tranh A–F dùng chung cho cả nhóm, lựa chọn là chữ cái
            muc["hinh"] = lt["hinh"]
        if lt.get("chung"):  # sách bài tập: câu A–E dùng chung cho cả nhóm (nối câu)
            muc["chung"] = [cau(c, p, f"{noi} câu A–E") for c, p in lt["chung"]]
        if lt["loai"] == "chon":
            # [câu hỏi, pinyin, [lựa chọn: [chữ, pinyin] hoặc chuỗi Việt/pinyin], "A", dịch]
            muc["cau"] = []
            for h, hp, lc, dap, v in lt["cau"]:
                ma = "ABCDEF"[: len(lc)]
                if dap not in ma:
                    loi.append(f"{noi} chọn đáp án: '{dap}' không nằm trong {ma}")
                muc["cau"].append({
                    "hoi": cau(h, hp, f"{noi} chọn đáp án"),
                    "luaChon": [{"ma": ma[k], **(cau(x[0], x[1], f"{noi} chọn đáp án") if isinstance(x, list)
                                               else {"chu": x})} for k, x in enumerate(lc)],
                    "dapAn": dap,
                    "viet": v,
                })
            return muc
        return xu_ly_luyen_cu(lt, muc, noi)

    def xu_ly_luyen_cu(lt, muc, noi):
        if lt["loai"] == "tra-loi-tu-do":
            # [câu hỏi, pinyin, câu mẫu, pinyin, dịch, (tên ảnh)?] — ảnh: bài tập tả tranh (cấp 2)
            muc["cau"] = []
            for x in lt["cau"]:
                hc, hp, mc, mp, mv = x[:5]
                m = {"hoi": cau(hc, hp, f"{noi} trả lời tự do"), "mau": cau(mc, mp, f"{noi} trả lời tự do", viet=mv)}
                if len(x) > 5:  # tên ảnh (tả tranh), hoặc {"hinh":…, "goiY":…}
                    m.update(x[5] if isinstance(x[5], dict) else {"hinh": x[5]})
                muc["cau"].append(m)
        elif lt["loai"] == "ke-lai":
            muc["cau"] = [{"cau": cau(c, p, f"{noi} kể lại"), "nhan": nhan} for c, p, nhan in lt["cau"]]
        elif lt["loai"] == "chon-tu-dien":
            muc["nhom"] = [nhom_dien(n, f"{noi} chọn từ điền") for n in lt["nhom"]]
        else:
            loi.append(f"{noi}: loại luyện tập lạ '{lt['loai']}'")
            return None
        return muc

    ra["luyenTap"] = nhom_luyen(nguon.get("luyenTap", []), noi)
    # Luyện thêm (cấp 2): sách bài tập SayMei, gắn theo điểm ngữ pháp (hsk2-luyen-them.json, 18.86)
    f_lt = NGUON / f"hsk{cap}-luyen-them.json"
    if f_lt.exists():
        them = json.loads(f_lt.read_text(encoding="utf-8")).get(str(b), [])
        if them:
            ra["luyenThem"] = {"nguon": "HSK 2 Workbook của SayMei (saymei.app)",
                               "nhom": nhom_luyen(them, f"{noi} luyện thêm")}

    # Sách bài tập 学练手册 (cấp 2, 18.87): hsk2-sach-bai-tap.json do sinh-pinyin-luyen-them.py tạo
    f_sbt = NGUON / f"hsk{cap}-sach-bai-tap.json"
    if f_sbt.exists():
        sbt = json.loads(f_sbt.read_text(encoding="utf-8")).get(str(b))
        if sbt:
            ra["baiTapSach"] = {"nguon": "《新HSK教程2》学练手册 (外研社)",
                                "nhom": nhom_luyen(sbt["nhom"], f"{noi} sách bài tập")}

    if "moRong" in nguon:
        m = nguon["moRong"]
        ra["moRong"] = {
            "chu": m["chu"],
            "tu": [tu_co_py(t, f"{noi} mở rộng") for t in m["tu"]],
            "viDu": [cau_viet(x, f"{noi} mở rộng") for x in m["viDu"]],
        }
        for t in ra["moRong"]["tu"]:
            nho_py(t)  # để bài tập điền từ bên dưới có pinyin cho các từ này
        # Chữ chung của các từ: pinyin lấy từ chính chữ đó trong từ đầu tiên có chứa nó
        ch = m["chu"]
        py_chu = next((t["pinyin"][t["trung"].index(ch)] for t in ra["moRong"]["tu"] if ch in t["trung"]), None)
        ra["moRong"]["chuCoPinyin"] = {"trung": ch, "pinyin": [py_chu] if py_chu else pinyin_cau(ch)}
        if "baiTap" in m:
            ra["moRong"]["baiTap"] = nhom_dien(m["baiTap"], f"{noi} mở rộng bài tập")

    if "vanDung" in nguon:
        v = nguon["vanDung"]
        ra["vanDung"] = {
            "tieuDe": v["tieuDe"],
            "viDu": [cau(t, p, f"{noi} vận dụng", nguoi=n, viet=vi) for n, t, p, vi in v["viDu"]],
        }
        if v.get("cauTruc"):
            ra["vanDung"]["cauTruc"] = [cau_viet(x, f"{noi} mẫu câu vận dụng") for x in v["cauTruc"]]
    if "vanHoa" in nguon:
        v = nguon["vanHoa"]
        ra["vanHoa"] = {
            "tieuDe": {"trung": v["tieuDe"][0], "viet": v["tieuDe"][1]},
            "noiDung": v["noiDung"],
            "cau": [cau(t, p, f"{noi} văn hóa") for t, p in v["cau"]],
        }
    # HSK 3 (18.89): chữ hình gần giống nhau và chữ đa âm của bài (khung theo 学练手册 của 新HSK教程3,
    # giải thích và ví dụ do Claude soạn)
    if "chuHanSach" in nguon:
        h = nguon["chuHanSach"]
        ra["chuHanSach"] = {
            # [[chữ, pinyin, nghĩa], [chữ, pinyin, nghĩa], ...], "cách phân biệt", [[từ/câu ví dụ, pinyin, dịch], ...]
            "hinhGan": [{"chu": [cau(c, py, f"{noi} chữ hình gần", viet=v) for c, py, v in x["chu"]],
                         "phanBiet": x["phanBiet"],
                         "viDu": [cau(c, py, f"{noi} chữ hình gần ví dụ", viet=v) for c, py, v in x.get("viDu", [])]}
                        for x in h.get("hinhGan", [])],
            # chữ, [[pinyin, nghĩa, từ ví dụ, pinyin từ ví dụ, dịch]]
            "daAm": [{"chu": x["chu"],
                      "am": [{"pinyin": py, "viet": v, "viDu": cau(t, tp, f"{noi} chữ đa âm", viet=tv)}
                             for py, v, t, tp, tv in x["am"]]}
                     for x in h.get("daAm", [])],
        }

    # HSK 3 (18.89): cụm từ hay đi cùng nhau (khung theo 词语汇 của 学练手册), [cụm, pinyin, nghĩa]
    if "cumTu" in nguon:
        ra["cumTu"] = [cau(c, py, f"{noi} cụm từ", viet=v) for c, py, v in nguon["cumTu"]]

    # Từ ngoài HSK 1–3 có trong câu của bài (máy soát, quyết định 18.94): hsk<cấp>-tu-phu.json
    f_tp = NGUON / f"hsk{cap}-tu-phu.json"
    if f_tp.exists():
        tp = json.loads(f_tp.read_text(encoding="utf-8")).get(str(b), [])
        if tp:
            ra["tuPhu"] = []
            for x in tp:  # [từ, pinyin, nghĩa, (cấp HSK 2025)]
                m = cau(x[0], x[1], f"{noi} từ khác trong bài", viet=x[2])
                w = tu_vung.get(x[0])
                if w:
                    m["idTuVung"] = w["id"]
                if len(x) > 3:
                    m["capHsk"] = x[3]
                ra["tuPhu"].append(m)

    # Từ HSK bản 2025 sách không dạy, gắn vào bài có chủ đề khớp (hsk4-tu-bo-sung.json, nếu đã có)
    f_bs = NGUON / f"hsk{cap}-tu-bo-sung.json"
    bo_sung = json.loads(f_bs.read_text(encoding="utf-8")).get(str(b), []) if f_bs.exists() else []
    ra["tuBoSung2025"] = []
    for t in bo_sung:
        w = tu_vung.get(t)
        if not w:
            loi.append(f"{noi}: từ bổ sung {t} không có trong tu-vung-hsk*.json")
            continue
        ra["tuBoSung2025"].append({"trung": t, "pinyin": w["pinyin"], "idTuVung": w["id"],
                                   "capHsk": w["capHsk"], "viet": w["nghiaViet"]})

    bt = dung_bai_tap(b, am, noi, cap)
    if bt:
        ra["baiTap"] = bt
    kiem_hinh_cap4(ra, noi, cap)
    ra["canKiemTra"] = [
        "Bản dịch tiếng Việt, giải thích ngữ pháp, đáp án mẫu là bản nháp của Claude, chưa có người duyệt.",
        "Pinyin chép tay từ sách (đã đối chiếu tự động với từ điển); ghi chú biến điệu do máy sinh theo quy tắc.",
        ("Nghĩa Việt của từ mới là nghĩa theo ngữ cảnh bài; sách theo chuẩn HSK 2009, app đánh dấu từ thuộc HSK 2025."
         if cap == 4 else
         "Nghĩa Việt của từ mới là nghĩa theo ngữ cảnh bài (sách in nghĩa tiếng Anh); sách theo đại cương HSK mới."),
    ]
    if "khoiDong" in nguon:
        ra["canKiemTra"].append("Đáp án phần khởi động do Claude suy ra, sách không in đáp án.")
    return ra, ngoai_2025


def kiem_hinh_cap4(bai, noi, cap=4):
    """Mọi ảnh bài nhắc tới (khởi động, sách bài tập, tả tranh) phải có file trong hinh/bai-XX/ (do cat-anh-co-ban.py cắt)."""
    thu_muc = DU_LIEU / "co-ban" / f"hsk{cap}" / "hinh" / f"bai-{bai['bai']:02d}"

    def co(ten):
        if not (thu_muc / f"{ten}.webp").exists():
            loi.append(f"{noi}: thiếu ảnh {ten}.webp (chạy cat-anh-co-ban.py)")

    for ten in bai.get("khoiDong", {}).get("anh", []):
        co(ten)

    def duyet(x):
        if isinstance(x, dict):
            for k, v in x.items():
                if k == "hinh":
                    for t in [v] if isinstance(v, str) else v if isinstance(v, list) else []:
                        if isinstance(t, str):
                            co(t.split("/")[-1][: -len(".webp")] if t.endswith(".webp") else t)
                else:
                    duyet(v)
        elif isinstance(x, list):
            for y in x:
                duyet(y)

    duyet(bai.get("baiTap"))
    duyet(bai.get("baiTapSach"))
    for lt in bai.get("luyenTap", []):
        for c in lt.get("cau", []):
            if isinstance(c, dict) and c.get("hinh"):
                co(c["hinh"])


DAU_CAU = "，。！？、：；…“”"


def tach_chu(chuoi, noi):
    """'你|Nǐ 好|hǎo ，我|wǒ __ 。' -> [['你','Nǐ'],['好','hǎo'],['，',''],['我','wǒ'],['__',''],['。','']]"""
    ra = []
    # Pinyin có thể có dấu cách ("Lǐ Yuè") nên tách theo ranh giới chữ Hán, không theo dấu cách
    for dau, trong, tu, py, khac in re.findall(
        rf"([{DAU_CAU}]+)|(__)|([㐀-鿿0-9]+)\|([^㐀-鿿0-9{DAU_CAU}_]*)|([^\s㐀-鿿{DAU_CAU}|_]+)", chuoi
    ):
        if dau or trong or khac:
            ra.append([dau or trong or khac, ""])
            continue
        py = py.strip()
        # Đối chiếu pinyin với từ điển (không tính dấu thanh, dấu cách, dấu cách âm)
        # bo_dau bỏ luôn hai chấm của ü nên so sánh ở dạng u; 谁 đọc shéi (đã xác minh, xem DA_XAC_MINH)
        goi_y = "".join(x[0] for x in pinyin(tu, style=Style.NORMAL, v_to_u=True)).replace("ü", "u")
        goi_y = goi_y.replace("shui", "shei") if "谁" in tu else goi_y
        goi_y = goi_y.replace("er", "r") if tu.endswith("儿") and len(tu) > 1 and "女儿" not in tu else goi_y  # 儿化: 哪儿 nǎr
        if not any(c.isdigit() for c in tu) and bo_dau(py.lower()).replace(" ", "").replace("'", "").replace("’", "") != goi_y:
            canh_bao.append(f"{noi}: '{tu}' pinyin '{py}' khác từ điển '{goi_y}'")
        ra.append([tu, py])
    return ra


def dung_bai_tap(b, am, noi, cap=1):
    """Bài tập chọn lọc từ sách bài tập (hsk<cấp>-bt-XX.json), cùng định dạng với đề Thi thử.
    Cấp 4: thêm phần Viết, âm thanh nghe là DANH SÁCH (mỗi phần một file), ảnh "hinh" có thể là danh sách."""
    f = NGUON / f"hsk{cap}-bt-{b:02d}.json"
    if not f.exists():
        return None
    nguon = json.loads(f.read_text(encoding="utf-8"))

    def cau_hoi(c):
        c = dict(c)
        for k in ("chu",):
            if isinstance(c.get(k), str) and "|" in c[k]:  # "不是" của bài đánh thanh giữ nguyên chuỗi
                c[k] = tach_chu(c[k], noi)
        if isinstance(c.get("luaChon"), list) and c["luaChon"] and "|" in c["luaChon"][0]:
            c["luaChon"] = [{"ma": "ABC"[i], "chu": tach_chu(x, noi)} for i, x in enumerate(c["luaChon"])]
            c["dapAn"] = c["dapAn"]
        return c

    def hinh(ten):
        # Phần hiển thị của Thi thử ghép "hinh/" + tên; ảnh bài tập nằm trong hinh/bai-XX/
        return f"bai-{b:02d}/{ten}.webp"

    def chuan_hoa(c, vi_du=False):
        """Đổi sang đúng dạng NhomCau (src/thi-thu/CauHoiThi.jsx) đọc được.
        Lời thoại chỉ hiện sẵn ở câu VÍ DỤ; câu thật giữ trong loiNghe, xem lại mới hiện."""
        if isinstance(c.get("hinh"), str) and c["hinh"].startswith("bt-"):
            c["hinh"] = hinh(c["hinh"])
        elif isinstance(c.get("hinh"), list):  # câu viết hình có thể có nhiều ảnh (cấp 4)
            c["hinh"] = [hinh(x) if x.startswith("bt-") else x for x in c["hinh"]]
        if vi_du and "loi" in c and "dong" not in c and "chu" not in c and "hinh" not in c:
            c["dong"] = [[[dong, ""]] for dong in c["loi"]]
        return c

    ra = {}
    for phan in ("nghe", "doc", "phatAm", "viet"):
        if phan not in nguon:
            continue
        p = nguon[phan]
        muc = {"nhom": [], "loiNghe": {}}
        if isinstance(p.get("am"), list):
            # Cấp 4: nhiều file nghe; nhóm thứ i dùng file thứ i khi số file bằng số nhóm
            muc["am"] = [am("bt-" + a) for a in p["am"]]
        elif p.get("am"):
            muc["am"] = am("bt-" + p["am"])
        for i_nhom, n in enumerate(p["nhom"]):
            n = dict(n)
            if isinstance(muc.get("am"), list) and len(muc["am"]) == len(p["nhom"]) and "am" not in n:
                n["am"] = muc["am"][i_nhom]
            if isinstance(n.get("luaChon"), dict):
                n["luaChon"] = [
                    {"ma": k, **({"hinh": hinh(v)} if v.startswith("bt-") else
                                 {"pinyin": v} if n["kieu"] == "doan-hinh" else {"chu": tach_chu(v, noi)})}
                    for k, v in n["luaChon"].items()
                ]
            if "viDu" in n:
                n["viDu"] = ([chuan_hoa(cau_hoi(x), True) for x in n["viDu"]] if isinstance(n["viDu"], list)
                             else chuan_hoa(cau_hoi(n["viDu"]), True))
            n["cau"] = [chuan_hoa(cau_hoi(c)) for c in n["cau"]]
            # Dạng ghép / điền: NhomCau đọc câu ở "dong" (danh sách dòng), không phải "chu"
            if n["kieu"] in ("ghep-hinh", "ghep-cau", "dien-tu"):
                for c in n["cau"] + ([n["viDu"]] if isinstance(n.get("viDu"), dict) else []):
                    if "chu" in c:
                        c["dong"] = [c.pop("chu")]
            for c in n["cau"]:
                if "loi" in c:
                    muc["loiNghe"][str(c["so"])] = c["loi"]
            muc["nhom"].append(n)
        ra[phan] = muc
    return ra


def gan_hinh(bai, noi, cap=1):
    """
    Gắn tên ảnh (do cat-anh-co-ban.py cắt ra, thư mục hinh/bai-XX/) vào bài.
    App ghép đường dẫn: du-lieu/co-ban/hsk<cấp>/hinh/bai-XX/<tên>.webp
    """
    thu_muc = DU_LIEU / "co-ban" / f"hsk{cap}" / "hinh" / f"bai-{bai['bai']:02d}"

    def co(ten):
        if not (thu_muc / f"{ten}.webp").exists():
            loi.append(f"{noi}: thiếu ảnh {ten}.webp")
        return ten

    for h in bai["hoiThoai"]:
        if h.get("anh"):
            h["anh"] = co(h["anh"])
    if "khoiDong" in bai:
        bai["khoiDong"]["anh"] = [co(f"khoi-dong-{c}") for c in bai["khoiDong"]["anh"]]
    # Ảnh của bài tập (tên bt-p<trang>-<số>)
    def moi_hinh(x):
        if isinstance(x, dict):
            for k, v in x.items():
                if k == "hinh" and isinstance(v, str) and v.startswith("bt-"):
                    co(v)
                else:
                    moi_hinh(v)
        elif isinstance(x, list):
            for y in x:
                moi_hinh(y)

    moi_hinh(bai.get("baiTap"))
    for p in bai["phatAm"]:
        if p["loai"] == "doc-hinh":
            p["hinh"] = [co(f"am-{p['am']}-{i}") for i in range(1, len(p["tu"]) + 1)]
        elif p["loai"] == "thanh-nhe":
            p["hinh"] = [co(f"thanh-nhe-{i}") for i in range(1, len(p["viDu"]) + 1)]
        elif p["loai"] == "phoi-thanh":
            p["hinh"] = [co(f"phoi-thanh-{i}") for i in range(1, len(p["viDu"]) + 1)]
        elif p["loai"] == "er-hoa":
            p["hinh"] = [co(f"er-hoa-{i}") for i in range(1, len(p["viDu"]) + 1)]
        elif p["loai"] == "phan-biet" and isinstance(p.get("hinh"), str):
            # "j-q-x" -> mieng-j, mieng-q, mieng-x (ü đặt tên là v)
            p["hinh"] = [co(f"mieng-{a.replace('ü', 'v')}") for a in p["hinh"].split("-")]


def muc_luc_tam_cap4(thu_muc):
    """Chưa có hsk4-muc-luc.json: dựng mục lục tạm từ các bài đã dựng (4 chặng × 5 bài)."""
    canh_bao.append("thiếu cong-cu/co-ban/nguon/hsk4-muc-luc.json, dùng mục lục tạm từ các bài đã dựng")
    bai = []
    for f in sorted(thu_muc.glob("bai-*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        bai.append({"so": d["bai"], "trung": d["ten"]["trung"], "viet": d["ten"]["viet"], "soBuoi": 6})
    return {"loai": "muc-luc-co-ban", "version": 1, "cap": 4,
            "chang": [{"ten": f"Chặng {i + 1}", "bai": list(range(i * 5 + 1, i * 5 + 6))} for i in range(4)],
            "bai": bai}


def dung_cap(cap):
    """Dựng một cấp: hsk<cấp>-bai-*.json -> public/du-lieu/co-ban/hsk<cấp>/."""
    tu_vung = tai_tu_vung(cap)
    am_co = tim_am_thanh(cap)
    thu_muc = DU_LIEU / "co-ban" / f"hsk{cap}"
    thu_muc.mkdir(parents=True, exist_ok=True)
    tong_thieu = {}
    for f in sorted(NGUON.glob(f"hsk{cap}-bai-*.json")):
        nguon = json.loads(f.read_text(encoding="utf-8"))
        if cap in (2, 3, 4):  # cấp 2 (新HSK教程, 18.83), cấp 3 (18.89) dùng chung khung với cấp 4
            bai, ngoai = dung_bai_cap4(nguon, tu_vung, am_co, cap)
            (thu_muc / f"bai-{nguon['bai']:02d}.json").write_text(
                json.dumps(bai, ensure_ascii=False, indent=1), encoding="utf-8")
            print(f"HSK {cap} bài {nguon['bai']}: {len(bai['hoiThoai'])} bài khoá, "
                  f"{sum(len(h['tuMoi']) for h in bai['hoiThoai'])} từ mới "
                  f"({len(ngoai)} từ ngoài HSK 1–4 bản 2025)")
            tong_thieu[nguon["bai"]] = ngoai
            continue
        if nguon["bai"] == 0:
            (thu_muc / "bai-00.json").write_text(
                json.dumps(dung_bai_0(nguon), ensure_ascii=False, indent=1), encoding="utf-8")
            print("bài 0: 2 buổi")
            continue
        bai, thieu = dung_bai(nguon, tu_vung, am_co, cap)
        (thu_muc / f"bai-{nguon['bai']:02d}.json").write_text(
            json.dumps(bai, ensure_ascii=False, indent=1), encoding="utf-8"
        )
        tong_thieu[nguon["bai"]] = thieu
        print(f"bài {nguon['bai']}: {len(bai['hoiThoai'])} hội thoại, "
              f"{sum(len(h['tuMoi']) for h in bai['hoiThoai'])} từ mới")
    # Mục lục khóa: tên các bài (bài chưa dựng: daCo = false) để app vẽ lộ trình
    f_muc_luc = NGUON / f"hsk{cap}-muc-luc.json"
    if cap == 4 and not f_muc_luc.exists():
        muc_luc = muc_luc_tam_cap4(thu_muc)
    else:
        muc_luc = json.loads(f_muc_luc.read_text(encoding="utf-8"))
    for m in muc_luc["bai"]:
        m["daCo"] = (thu_muc / f"bai-{m['so']:02d}.json").exists()
        f_bai = thu_muc / f"bai-{m['so']:02d}.json"
        # Pinyin tên bài: bài đã dựng lấy từ bản chép tay, bài chưa dựng để máy gắn (thanh gốc)
        if m["daCo"]:
            m["pinyin"] = json.loads(f_bai.read_text(encoding="utf-8"))["ten"]["pinyin"]
        elif "pinyin" not in m:
            m["pinyin"] = pinyin_cau(m["trung"])
        if len(m["pinyin"]) != len(m["trung"]):
            loi.append(f"mục lục bài {m['so']}: {len(m['trung'])} chữ, {len(m['pinyin'])} âm")
    if cap in (2, 3, 4):
        gan_chu_han_bai(cap, thu_muc)
    muc_luc.pop("_ghiChu", None)
    (thu_muc / "muc-luc.json").write_text(json.dumps(muc_luc, ensure_ascii=False, indent=1), encoding="utf-8")
    for b, t in tong_thieu.items():
        if t:
            if cap == 4:  # cấp 4: từ ngoài danh sách 2025 KHÔNG phải lỗi, chỉ thống kê
                print(f"  HSK 4 bài {b}: từ của sách không có trong HSK 1–4 bản 2025 ({len(t)}): {' '.join(t)}")
            elif cap in (2, 3):  # cấp 2, 3: chỉ thống kê
                print(f"  HSK {cap} bài {b}: từ của sách không có trong HSK 1–4 bản 2025 ({len(t)}): {' '.join(t)}")
            else:
                print(f"  bài {b}: từ của sách KHÔNG có trong HSK 1–3 bản 2025: {' '.join(t)}")


def main():
    for cap in (1, 2, 3, 4):
        # Cấp 2, 3 chỉ dựng khi đã có mục lục nguồn (hsk<cấp>-muc-luc.json)
        if cap in (2, 3) and not (NGUON / f"hsk{cap}-muc-luc.json").exists():
            print(f"HSK {cap}: chưa có hsk{cap}-muc-luc.json, bỏ qua")
            continue
        dung_cap(cap)
    for x in canh_bao:
        print("CẢNH BÁO:", x)
    for x in loi:
        print("LỖI:", x)
    sys.exit(1 if loi else 0)


if __name__ == "__main__":
    main()
