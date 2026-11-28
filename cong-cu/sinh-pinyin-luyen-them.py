# -*- coding: utf-8 -*-
"""
=============================================================================
SINH PINYIN CHO "LUYỆN THÊM" (SayMei, 18.86) VÀ "SÁCH BÀI TẬP" (学练手册, 18.87) HSK 2
=============================================================================

Đầu vào:  cong-cu/co-ban/nguon/hsk2-luyen-them-goc.json  (Claude soạn tay: câu tiếng
          Trung, đáp án, bản dịch Việt; KHÔNG có pinyin)
Đầu ra:   cong-cu/co-ban/nguon/hsk2-luyen-them.json  (cùng nội dung, có pinyin từng
          âm tiết cách nhau bằng dấu cách, đúng định dạng dung-bai-co-ban.py đọc)

Cách gắn pinyin:
  1. pypinyin theo cụm từ (pinyin_cau), luôn ghi thanh GỐC (一 yī, 不 bù).
  2. Chữ đa âm (得, 长, 还, 着, 了, 地, 都, 教, 觉…): ưu tiên cách đọc đã kiểm tra
     tay trong các bài HSK 1–2 đã dựng (public/du-lieu/co-ban/hsk1|hsk2/bai-*.json),
     theo chữ đứng trước / chữ đứng sau giống nhau.
  3. Âm cuốn lưỡi: 儿 sau 点/哪/这/那/一会/男孩/女孩/小孩/面条/玩 ghép vào chữ trước (nǎr _).
  Pinyin ra vẫn được dung-bai-co-ban.py đối chiếu từ điển như mọi bài khác.

Cách chạy:  python cong-cu/sinh-pinyin-luyen-them.py
=============================================================================
"""

import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

from pypinyin import Style, pinyin

sys.path.insert(0, str(Path(__file__).resolve().parent))
from ngon_ngu import HAN, pinyin_cau  # noqa: E402

GOC = Path(__file__).resolve().parent.parent
NGUON = GOC / "cong-cu" / "co-ban" / "nguon"
DA_DUNG = GOC / "public" / "du-lieu" / "co-ban"
CUON = {"点", "哪", "这", "那", "会", "孩", "条", "玩", "块", "事"}  # chữ đứng trước 儿 cuốn lưỡi


def hoc_cach_doc():
    """(chữ trước, chữ) và (chữ, chữ sau) -> Counter cách đọc, từ dữ liệu đã kiểm tra."""
    truoc, sau = defaultdict(Counter), defaultdict(Counter)

    def duyet(x):
        if isinstance(x, dict):
            if isinstance(x.get("trung"), str) and isinstance(x.get("pinyin"), list) \
                    and len(x["pinyin"]) == len(x["trung"]):
                t, p = x["trung"], x["pinyin"]
                for i, c in enumerate(t):
                    if HAN.match(c) and p[i]:
                        if i > 0:
                            truoc[(t[i - 1], c)][p[i]] += 1
                        if i + 1 < len(t):
                            # chữ đầu câu viết hoa vì đứng đầu câu, không phải tên riêng: học dạng thường
                            sau[(c, t[i + 1])][p[i].lower() if i == 0 else p[i]] += 1
            for k, v in x.items():
                if k not in ("luyenThem", "baiTapSach"):  # phần máy sinh: không học lại từ chính nó
                    duyet(v)
        elif isinstance(x, list):
            for v in x:
                duyet(v)

    for cap in ("hsk1", "hsk2"):
        for f in (DA_DUNG / cap).glob("bai-*.json"):
            duyet(json.loads(f.read_text(encoding="utf-8")))
    return truoc, sau


TRUOC, SAU = hoc_cach_doc()


def bo_dau(a):
    """Bỏ dấu thanh, viết thường: để chỉ nhận cách đọc học được khi cùng âm tiết."""
    import unicodedata
    return "".join(x for x in unicodedata.normalize("NFD", a.lower()) if not unicodedata.combining(x)).replace("ü", "v")


def da_am(c):
    return len({a for a in pinyin(c, style=Style.TONE, heteronym=True)[0]}) > 1


# Cụm máy hay đọc sai, ghi pinyin tay (mỗi chữ một âm, cách nhau dấu cách). Đã soát theo sách.
SUA_CUM = {
    "教会": "jiāo huì", "爸妈": "bà mā", "我哥": "wǒ gē", "舒舒服服": "shū shū fú fú",
    "床上": "chuáng shang", "店里": "diàn li", "间长": "jiān cháng", "泰国": "Tài guó",
    "加拿大": "Jiā ná dà", "中学": "zhōng xué", "小红": "Xiǎo hóng", "小月": "Xiǎo yuè",
    "姓王": "xìng Wáng", "一飞": "Yī fēi", "一雪": "Yī xuě", "叫王": "jiào Wáng", "王老师": "Wáng lǎo shī",
}
SUA_RIENG = {}  # cụm sửa riêng của một bài (trường "suaPinyin" trong file nguồn), đặt khi chạy

TRO_TU = {"得": "de", "过": "guo", "着": "zhe", "了": "le", "地": "de"}  # đứng một mình (ô chọn từ): đọc là trợ từ
DONG_TU_TRUOC_GUO = set("出看吃去来坐见听做住喝玩学到送用买穿开说")


def sua_da_am(cau, i, a):
    """Các trường hợp từ điển / dữ liệu học được hay đọc nhầm (đã soát tay)."""
    c = cau[i]
    truoc = cau[i - 1] if i > 0 else ""
    sau = cau[i + 1] if i + 1 < len(cau) else ""
    if len(cau) == 1 and c in TRO_TU:
        return TRO_TU[c]
    if c == "玩":
        return "wán"
    if c == "上" and cau.startswith("___", i + 1):
        return "shàng"  # 上___时 (上学 / 上大学 bị khuyết)
    if c == "李":
        return "Lǐ"  # trong giáo trình 李 luôn là họ
    if c == "过" and (truoc in "里家" or (sau in "。，！？" and truoc not in DONG_TU_TRUOC_GUO)):
        return "guò"  # 在家里过 / 过年: động từ "trải qua"
    if c == "上" and sau == "海":
        return "Shàng"  # tên thành phố 上海
    if c == "烤" and truoc != "京":
        return a.lower()  # "Běijīng Kǎoyā" là tên món; 烤鸭 đứng riêng viết thường
    if c == "大" and sau == "学" and truoc != "京":
        return "dà"  # 大学 thường (không phải tên 北京大学)
    if c in "地得" and (truoc == "说" or (i >= 2 and cau[i - 1] == cau[i - 2])):
        return "de"  # 说得 / 慢慢地 (kể cả câu sai cố ý trong bài sửa câu)
    if c == "过" and truoc in DONG_TU_TRUOC_GUO and sau not in "来去年":
        return "guo"  # 出过国, 去过, 吃过…
    return a


def py(cau):
    """Câu tiếng Trung -> chuỗi pinyin từng âm (chỗ trống ___ là '_', 儿 cuốn lưỡi là '_')."""
    goc = pinyin_cau(cau)
    ra, i = [], 0
    while i < len(cau):
        if cau.startswith("___", i):
            ra.append("_")
            i += 3
            continue
        if cau.startswith("……", i):
            ra.append("_")
            i += 2
            continue
        so = re.match(r"[0-9]+", cau[i:])
        if so:  # cụm chữ số = một mục pinyin (dung-bai-co-ban.py cũng tính như vậy)
            ra.append(doc_so(int(so.group())))
            i += len(so.group())
            continue
        # cả chuỗi là một cụm sửa riêng ("=过") hoặc chứa cụm cần sửa tay
        if i == 0 and "=" + cau in SUA_RIENG:
            return SUA_RIENG["=" + cau]
        cum = next((k for k in [*SUA_RIENG, *SUA_CUM] if not k.startswith("=") and cau.startswith(k, i)), None)
        if cum:
            ra += (SUA_RIENG.get(cum) or SUA_CUM[cum]).split()
            i += len(cum)
            continue
        c = cau[i]
        if not HAN.match(c):
            i += 1
            continue
        a = goc[i]
        if c not in "一不":
            phieu = Counter()
            if i > 0:
                phieu += TRUOC.get((cau[i - 1], c), Counter())
            if i + 1 < len(cau):
                phieu += SAU.get((c, cau[i + 1]), Counter())
            if phieu and (da_am(c) or sum(phieu.values()) >= 2):
                # chữ đa âm; hoặc chữ một âm nhưng dữ liệu đã soát ghi thanh nhẹ / viết hoa tên riêng
                # (爸爸 bà ba, 时候 shí hou, 西安 Xī) — chỉ khi đã gặp ít nhất 2 lần
                b = phieu.most_common(1)[0][0]
                if da_am(c) or bo_dau(b) == bo_dau(a):
                    a = b
        a = sua_da_am(cau, i, a)
        if c == "儿" and i > 0 and cau[i - 1] in CUON and ra and ra[-1] != "_":
            if not ra[-1].endswith("r"):
                ra[-1] = ra[-1] + "r"
            ra.append("_")
            i += 1
            continue
        if a.endswith("r") and len(a) > 2 and not (i + 1 < len(cau) and cau[i + 1] == "儿"):
            a = a[:-1]  # cách đọc học từ dữ liệu là dạng cuốn lưỡi (nǎr) nhưng ở đây không có 儿
        ra.append(a)
        i += 1
    return " ".join(ra)


def doc_so(n):
    """26 -> 'èrshíliù' (đọc số đếm, dưới 10000)."""
    chu = "零一二三四五六七八九"
    if n < 10:
        han = chu[n]
    else:
        han, dv = "", ["千", "百", "十", ""]
        for k, d in enumerate(f"{n:04d}"):
            if d != "0":
                han += chu[int(d)] + dv[k]
            elif han and not han.endswith("零"):
                han += "零"
        han = han.rstrip("零")
        if han.startswith("一十"):
            han = han[1:]
    return "".join(pinyin(han, style=Style.TONE)[k][0] for k in range(len(han)))


def co_han(s):
    return isinstance(s, str) and HAN.search(s) is not None


def chuyen_nhom(n):
    """Một nhóm bài tập (chưa có pinyin) -> nhóm có pinyin đúng định dạng dung-bai-co-ban.py."""
    m = {k: v for k, v in n.items() if k not in ("cau", "tu", "doan", "chung")}
    if "doan" in n:  # đoạn văn đọc hiểu: [[câu, dịch], ...]
        m["doan"] = [[c, py(c), v] for c, v in n["doan"]]
    if "chung" in n:  # danh sách câu A–E dùng chung cho cả nhóm (đọc hiểu nối câu)
        m["chung"] = [[c, py(c)] for c in n["chung"]]
    if n["loai"] == "chon":
        # cau: [câu hỏi, [lựa chọn…], "A", dịch]; lựa chọn có chữ Hán thì kèm pinyin
        # (trừ luaChonThuong: lựa chọn là bộ phận chữ, hiện nguyên văn)
        thuong = n.get("luaChonThuong")

        def lua_chon(x):
            if thuong:  # "A 冫" -> "冫" (chữ cái A–F do app tự đánh)
                return re.sub(r"^[A-F][\s.、．]+", "", x)
            return [x, py(x)] if co_han(x) else x

        m["cau"] = [[h, py(h), [lua_chon(x) for x in lc], d, v]
                    for h, lc, d, v in n["cau"]]
    elif n["loai"] == "chon-tu-dien":
        m["nhom"] = [{"tu": [[t, py(t)] for t in n["tu"]],
                      "cau": [[c, py(c), d, v] for c, d, v in n["cau"]]}]
    elif n["loai"] == "tra-loi-tu-do":
        # [câu hỏi, câu mẫu, dịch, (gợi ý)?]
        m["cau"] = [[x[0], py(x[0]), x[1], py(x[1]), x[2]] + ([{"goiY": x[3]}] if len(x) > 3 else [])
                    for x in n["cau"]]
    return m


def main():
    goc = json.loads((NGUON / "hsk2-luyen-them-goc.json").read_text(encoding="utf-8"))
    ra = {"_ghiChu": goc.get("_ghiChu", "")}
    for bai, nhom_ds in goc.items():
        if bai.startswith("_"):
            continue
        ra[bai] = [chuyen_nhom(n) for n in nhom_ds]
    (NGUON / "hsk2-luyen-them.json").write_text(json.dumps(ra, ensure_ascii=False, indent=1), encoding="utf-8")
    print("Luyện thêm:", sum(len(v) for k, v in ra.items() if not k.startswith("_")), "nhóm bài tập")

    # Sách bài tập 学练手册 (18.87): mỗi bài một file nguon/hsk2-sach-bai-tap/bai-XX.json
    sbt = {"_ghiChu": "Sinh tự động từ nguon/hsk2-sach-bai-tap/bai-XX.json, đừng sửa tay."}
    for f in sorted((NGUON / "hsk2-sach-bai-tap").glob("bai-*.json")):
        b = json.loads(f.read_text(encoding="utf-8"))
        SUA_RIENG.clear()
        SUA_RIENG.update(b.get("suaPinyin", {}))
        sbt[str(b["bai"])] = {"anhCat": b.get("anhCat", {}), "nhom": [chuyen_nhom(n) for n in b["nhom"]]}
    (NGUON / "hsk2-sach-bai-tap.json").write_text(json.dumps(sbt, ensure_ascii=False, indent=1), encoding="utf-8")
    print("Sách bài tập:", len(sbt) - 1, "bài")


if __name__ == "__main__":
    main()
