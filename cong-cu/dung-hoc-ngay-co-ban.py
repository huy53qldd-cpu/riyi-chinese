# -*- coding: utf-8 -*-
"""
=============================================================================
DỰNG DỮ LIỆU "HỌC HẰNG NGÀY" CỦA PHẦN 2 THEO KHUNG RIYI NIHONGO (18.95, 18.96)
=============================================================================

Đầu vào:  public/du-lieu/co-ban/hsk{1,2,3,4}/bai-XX.json   (nội dung bài Phần 2 có sẵn)
          public/du-lieu/chu-han-hsk*.json, han-viet.json, tu-vung-hsk*.json
Đầu ra:   public/du-lieu/hoc-ngay/
            giao-trinh-hsk{N}.json   bản GỌN của cả cấp (từ vựng bỏ viDu, bài bỏ mucTieu)
            hsk{N}/bai-K.json        bản ĐẦY ĐỦ một bài (K = số bài toàn lộ trình)
            chu-han-hsk{N}.json      chữ Hán của cấp (viDu có "bai")
            chu-gan-giong.json       {giong: {chữ: [chữ gần giống, tối đa 6]}}
            nghe-hsk{N}.json         câu nghe (chỉ HSK 1, 2, 4)
            doc-hsk{N}.json          câu đọc (bài khoá + đoạn đọc hiểu)
            pinyin.json              khoá Pinyin (Bài 0 của HSK 1)

Đánh số bài toàn lộ trình: HSK1 bài 1–15 → 1–15, HSK2 → 16–30, HSK3 → 31–48, HSK4 → 49–68,
HSK5 → 501–580, HSK6 → 601–690 (mã nội bộ; người học thấy 69–148 và 149–238).
HSK 5, 6 chưa có giáo trình: dựng từ tu-vung-hsk{5,6}.json và chu-han-hsk{5,6}.json, mỗi bài
20 từ cùng chủ đề (quyết định 18.99).
Mã từ: "hsk3-05-07" = cấp 3, bài 5 trong cấp, từ thứ 7.

Quy ước (tên trường giữ như Nihongo, chỉ đổi phần tiếng Nhật):
  nhat → trung, và thêm `pinyin` là MẢNG khớp TỪNG KÝ TỰ của `trung` (dấu câu = "").
  Đề có chỗ trống ghi "（　）". Lựa chọn: `chon` (chuỗi trung) kèm `chonPinyin` (mảng pinyin
  cho từng lựa chọn, cùng thứ tự). Pinyin luôn THANH GỐC (一 yī, 不 bù).
  Chỗ nào sách KHÔNG cho pinyin (đề HSK 4 dạng thi) thì máy gắn bằng pypinyin và đánh dấu
  `pinyinMay: true` để người rà lại (không đoán bằng tay).

Cách chạy:  python cong-cu/dung-hoc-ngay-co-ban.py     (đặt PYTHONIOENCODING=utf-8)
=============================================================================
"""

import json
import random
import re
import sys
from datetime import date
from functools import lru_cache
from pathlib import Path

from pypinyin import Style, pinyin

sys.path.insert(0, str(Path(__file__).resolve().parent))
from ngon_ngu import HAN, bo_dau, pinyin_cau  # noqa: E402

GOC = Path(__file__).resolve().parent.parent
DU_LIEU = GOC / "public" / "du-lieu"
NGUON = DU_LIEU / "co-ban"
RA = DU_LIEU / "hoc-ngay"

# Bài đầu của mỗi cấp trong lộ trình, và số bài mỗi cấp. HSK 5, 6 dùng mã nội bộ 501…, 601…
# (người học thấy bài 69–148, 149–238) để không đụng mã 201–202 của khoá Pinyin (18.99)
BAI_DAU = {1: 1, 2: 16, 3: 31, 4: 49, 5: 501, 6: 601}
SO_BAI = {1: 15, 2: 15, 3: 18, 4: 20}
CO_NGHE = (1, 2, 4)  # cấp có âm thanh sách (HSK 3 không có)
PHIEN_BAN = 1
HOM_NAY = date.today().isoformat()
DAU_CAU_CUOI = "。！？"
CHO_TRONG = "（　）"
SO_CHON_TOI_DA_CHU_GAN = 6

canh_bao = []
SO_BO = {"luyen": 0}  # số câu luyện ngữ pháp không đổi được sang câu chọn


def bao(noi, thong_diep):
    canh_bao.append(f"{noi}: {thong_diep}")


def doc_json(duong):
    return json.loads(Path(duong).read_text(encoding="utf-8"))


def ghi(duong, du_lieu):
    duong = Path(duong)
    duong.parent.mkdir(parents=True, exist_ok=True)
    duong.write_text(json.dumps(du_lieu, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


# -----------------------------------------------------------------------------
# PINYIN: tách pinyin viết liền của một từ thành từng chữ; gắn máy khi sách không có
# -----------------------------------------------------------------------------
@lru_cache(maxsize=None)
def ung_vien_am(c):
    """Mọi cách đọc có thể của một chữ (có dấu và không dấu = thanh nhẹ)."""
    s = set()
    for a in pinyin(c, style=Style.TONE, heteronym=True)[0]:
        s.add(a.lower())
        s.add(bo_dau(a.lower()))
    if c == "一":
        s |= {"yī", "yí", "yì", "yi"}
    if c == "不":
        s |= {"bù", "bú", "bu"}
    if c == "谁":
        s |= {"shéi", "shuí"}
    s.discard("")
    return s


def tach_tu(han, py):
    """'高兴' + 'gāoxìng' -> ['gāo','xìng']; chữ số '21' + 'èrshíyī' -> ['èrshíyī',''].
    儿 hoá: '点儿' + 'diǎnr' -> ['diǎnr','']. Không tách được thì trả None."""
    s = re.sub(r"[\s'’\-]", "", py)
    if not s:
        return None
    if han.isdigit():
        return [s] + [""] * (len(han) - 1)
    thap = s.lower()
    # Đơn vị: cụm chữ số (một mục pinyin, dài tuỳ ý: '40' -> sìshí) hoặc từng ký tự khác
    chu = re.findall(r"\d+|.", han)

    @lru_cache(maxsize=None)
    def dp(i, j):
        if i == len(chu):
            return () if j == len(thap) else None
        c = chu[i]
        if c[0].isdigit():
            for k in range(j + 1, len(thap) + 1):
                r = dp(i + 1, k)
                if r is not None:
                    return (s[j:k],) + ("",) * (len(c) - 1) + r
            return None
        if not HAN.match(c):
            r = dp(i + 1, j)
            return ("",) + r if r is not None else None
        for a in sorted(ung_vien_am(c), key=len, reverse=True):
            if thap.startswith(a, j):
                r = dp(i + 1, j + len(a))
                if r is not None:
                    return (s[j : j + len(a)],) + r
        if c == "儿" and thap.startswith("r", j):
            r = dp(i + 1, j + 1)
            if r is not None:
                return ("\0r",) + r
        return None

    kq = dp(0, 0)
    if kq is None:
        return None
    ra = []
    for x in kq:
        if x == "\0r":
            if ra:
                ra[-1] += "r"
            ra.append("")
        else:
            ra.append(x)
    return ra


def thay_cho_trong(trung, py):
    """'___' (hoặc '__') -> '（　）'; mảng pinyin giữ khớp từng ký tự. py có thể là None."""
    if py is not None and len(py) != len(trung):
        py = None  # lệch thì bỏ pinyin (báo ở nơi gọi)
    kq_t, kq_p, i = "", [], 0
    while i < len(trung):
        m = re.match(r"_+", trung[i:])
        if m:
            kq_t += CHO_TRONG
            kq_p += ["", "", ""]
            i += m.end()
        else:
            kq_t += trung[i]
            if py is not None:
                kq_p.append(py[i])
            i += 1
    return kq_t, (kq_p if py is not None else None)


def pinyin_may(trung):
    """Pinyin do máy gắn (pypinyin, thanh gốc). Dùng khi sách không có pinyin."""
    return pinyin_cau(trung)


def doan_cap(cap_dong, noi):
    """Một dòng dạng [[chữ, pinyin-liền], ...] -> (trung, pinyin|None, may).
    Dòng không có pinyin nào (đề HSK 4) thì máy gắn cả dòng."""
    trung = ""
    cac = []
    co_nguon = any(p for _, p in cap_dong)
    mien_may = False
    for tu, py in cap_dong:
        if re.fullmatch(r"_+", tu):
            trung += CHO_TRONG
            cac += ["", "", ""]
            continue
        if not py:
            trung += tu
            if co_nguon and HAN.search(tu):
                mien_may = True
                cac += pinyin_may(tu)
            else:
                cac += [""] * len(tu)
            continue
        t = tach_tu(tu, py)
        if t is None or len(t) != len(tu):
            bao(noi, f"không tách được pinyin '{py}' của '{tu}', dùng pypinyin")
            mien_may = True
            t = pinyin_may(tu)
        trung += tu
        cac += t
    if not co_nguon:
        return trung, (pinyin_may(trung) if HAN.search(trung) else None), HAN.search(trung) is not None
    return trung, cac, mien_may


def ghep_dong(dong, noi):
    """Nhiều dòng [[...],[...]] -> (trung, pinyin, may); các dòng nối bằng xuống dòng."""
    t, p, may = "", [], False
    for k, d in enumerate(dong):
        if k:
            t += "\n"
            p.append("")
        a, b, m = doan_cap(d, noi)
        t += a
        p += b if b is not None else [""] * len(a)
        may = may or m
    return t, p, may


# -----------------------------------------------------------------------------
# DỰNG MỘT CÂU TRẮC NGHIỆM DẠNG NIHONGO
# -----------------------------------------------------------------------------
def cau_chon(ma, loai, de, de_py, opts, dung, giai_thich, nguon, may=False, **them):
    """opts: danh sách (trung, pinyin|None); dung: chỉ số đáp án đúng."""
    c = {"id": ma, "loai": loai, "de": de}
    if de_py is not None and any(de_py):
        c["dePinyin"] = de_py
    c["chon"] = [o[0] for o in opts]
    if any(o[1] for o in opts):
        c["chonPinyin"] = [o[1] or [] for o in opts]
    c["dung"] = dung
    c["giaiThich"] = giai_thich
    c["nguon"] = nguon
    if may:
        c["pinyinMay"] = True
    c.update({k: v for k, v in them.items() if v})
    return c


def cau_chon_ngau_nhien(ma, loai, de, de_py, dap_an, ung_cu, giai_thich, nguon, may=False, **them):
    """Đáp án + 3 lựa chọn sai lấy từ `ung_cu` (cùng nhóm); trộn vị trí theo ma (ổn định giữa các lần chạy)."""
    rng = random.Random(ma)
    khac, thay = [], {dap_an[0]}
    for o in ung_cu:
        if o[0] not in thay:
            thay.add(o[0])
            khac.append(o)
    if len(khac) < 3:
        return None
    sai = rng.sample(khac, 3)
    opts = [dap_an] + sai
    rng.shuffle(opts)
    return cau_chon(ma, loai, de, de_py, opts, opts.index(dap_an), giai_thich, nguon, may, **them)


def chuoi_py(py):
    return " ".join(p for p in (py or []) if p)


def hoi_dap_an(dap_an, py, viet):
    s = f"Đáp án: {dap_an}"
    if py and chuoi_py(py):
        s += f" ({chuoi_py(py)})"
    s += "."
    if viet:
        s += f" {viet}"
    return s


def py_hop_le(trung, py, noi):
    """Mảng pinyin phải bằng đúng số ký tự; lệch thì bỏ và báo."""
    if py is None:
        return None
    if len(py) != len(trung):
        bao(noi, f"pinyin lệch số ký tự ({len(py)} so với {len(trung)}) ở '{trung[:20]}'")
        return None
    return py


def tach_cau_hoi(trung, py, noi):
    """Đoạn + câu hỏi dính liền ('…。★hỏi？' hoặc '…。hỏi？') -> (đoạn, py đoạn, hỏi, py hỏi)."""
    py = py_hop_le(trung, py, noi)
    k = trung.find("★")
    if k >= 0:
        cat, bo_qua = k, 1
    else:
        # Câu hỏi = câu cuối: sau dấu kết câu gần nhất không phải dấu cuối cùng
        cuoi = len(trung) - 1
        while cuoi >= 0 and trung[cuoi] not in DAU_CAU_CUOI:
            cuoi -= 1
        cat = -1
        for i in range(cuoi - 1, -1, -1):
            if trung[i] in DAU_CAU_CUOI:
                cat = i + 1
                break
        bo_qua = 0
        if cat < 0:
            return "", None, trung, py
    doan, hoi = trung[:cat], trung[cat + bo_qua :]
    return (
        doan,
        py[:cat] if py is not None else None,
        hoi,
        py[cat + bo_qua :] if py is not None else None,
    )


# -----------------------------------------------------------------------------
# TỪ VỰNG, NGỮ PHÁP, CHỮ HÁN
# -----------------------------------------------------------------------------
def tai_loai_tu():
    """idTuVung -> từ loại (cho từ bổ sung 2025 không ghi từ loại trong bài)."""
    kq = {}
    for n in range(1, 7):
        d = doc_json(DU_LIEU / f"tu-vung-hsk{n}.json")
        for t in d["danhSach"]:
            kq[t["id"]] = t.get("tuLoai", "")
            # tra theo chữ khi bài không ghi nghĩa (3 từ HSK 1 bài 11, 12, 14)
            kq.setdefault("chu:" + t["tu"], (t.get("nghiaViet", ""), t.get("tuLoai", "")))
    return kq


def cac_dong_bai_khoa(bai):
    """Mọi câu bài khoá của bài: (trung, pinyin, viet, ghiChu)."""
    for h in bai.get("hoiThoai", []):
        for c in h.get("cau", []):
            yield c


def tim_vi_du(tu, bai):
    """Câu bài khoá đầu tiên chứa từ; không có thì thử ví dụ ngữ pháp, đóng vai."""
    manh = [m for m in re.split(r"[^㐀-鿿]+", tu) if m]
    if not manh:
        return None

    def co(c):
        return all(m in c["trung"] for m in manh)

    nguon = [(c, "Bài khoá") for c in cac_dong_bai_khoa(bai)]
    for g in bai.get("nguPhap", []):
        nguon += [(v, "Ví dụ ngữ pháp") for v in g.get("viDu", [])]
    if isinstance(bai.get("vanDung"), dict):
        nguon += [(v, "Đóng vai") for v in bai["vanDung"].get("viDu", [])]
    for c, tu_nguon in nguon:
        if co(c) and c.get("viet") and c.get("pinyin") and len(c["pinyin"]) == len(c["trung"]):
            ra = {"trung": c["trung"], "pinyin": c["pinyin"], "viet": c["viet"], "nguon": tu_nguon}
            if c.get("ghiChuBienDieu"):
                ra["ghiChuBienDieu"] = c["ghiChuBienDieu"]
            return ra
    return None


# Nghĩa Việt cho từ mà bài và danh sách từ vựng đều không ghi (Claude bổ sung, 2026-11-30)
NGHIA_BO_SUNG = {"吃饭": "ăn cơm", "不少": "không ít, khá nhiều"}


def dung_tu_vung(cap, b, bai, loai_tu):
    ds, da_co = [], set()
    nguon = []
    for h in bai.get("hoiThoai", []):
        nguon += [(t, False) for t in h.get("tuMoi", [])]
    nguon += [(t, True) for t in bai.get("tuBoSung2025", [])]
    for t, bo_sung in nguon:
        if t["trung"] in da_co:
            continue
        da_co.add(t["trung"])
        loai = t.get("tuLoai") or loai_tu.get(t.get("idTuVung"), "")
        viet = t.get("viet") or NGHIA_BO_SUNG.get(t["trung"])
        if not viet:
            viet, loai_tra = loai_tu.get("chu:" + t["trung"], ("", ""))
            loai = loai or loai_tra
            bao(f"HSK{cap} bài {b}", f"từ '{t['trung']}' không có nghĩa trong bài, lấy từ tu-vung-hsk*.json: '{viet}'")
        x = {
            "id": f"hsk{cap}-{b:02d}-{len(ds) + 1:02d}",
            "trung": t["trung"],
            "pinyin": t["pinyin"],
            "viet": viet,
            "loai": loai,
        }
        vd = tim_vi_du(t["trung"], bai)
        if vd:
            x["viDu"] = vd
        if not viet:
            x["chuaCoNghia"] = True  # bài không ghi nghĩa và tu-vung-hsk*.json không có từ này
        if bo_sung:
            x["boSung"] = True
        if t.get("idTuVung"):
            x["idTuVung"] = t["idTuVung"]
        if t.get("capHsk"):
            x["capHsk"] = t["capHsk"]
        ds.append(x)
    return ds


def dung_ngu_phap(cap, b, bai):
    ds = []
    for k, g in enumerate(bai.get("nguPhap", []), 1):
        ten = g["ten"]
        vd = []
        for v in g.get("viDu", []):
            e = {"trung": v["trung"], "viet": v.get("viet", "")}
            py = py_hop_le(v["trung"], v.get("pinyin"), f"HSK{cap} bài {b} ngữ pháp {k}")
            if py is not None:
                e["pinyin"] = py
            if v.get("ghiChuBienDieu"):
                e["ghiChuBienDieu"] = v["ghiChuBienDieu"]
            vd.append(e)
        ds.append(
            {
                "id": f"hsk{cap}-{b:02d}-np{k}",
                "ten": {"trung": ten.get("trung", ""), "viet": ten.get("viet", "")},
                "mau": g.get("mau") or ten.get("trung", ""),
                "nghia": ten.get("viet", ""),
                "giaiThich": g.get("giaiThich", ""),
                "viDu": vd,
            }
        )
    return ds


def dung_hoi_thoai(cap, b, bai):
    ds = []
    for h in bai.get("hoiThoai", []):
        x = {"so": h["so"]}
        bc = h.get("boiCanh")
        if bc:
            x["boiCanh"] = {"trung": bc["trung"], "pinyin": bc.get("pinyin"), "viet": bc.get("viet", "")}
        if h.get("am"):
            x["am"] = h["am"]
        x["cau"] = []
        for c in h["cau"]:
            e = {"nguoi": c.get("nguoi", ""), "trung": c["trung"], "pinyin": c["pinyin"], "viet": c.get("viet", "")}
            if c.get("nguoiPinyin"):
                e["nguoiPinyin"] = c["nguoiPinyin"]
            if c.get("ghiChuBienDieu"):
                e["ghiChuBienDieu"] = c["ghiChuBienDieu"]
            x["cau"].append(e)
        ds.append(x)
    return ds


def chu_cua_bai(cap, bai, danh_sach_chu, da_dung, noi):
    """Chữ Hán 'mới' của bài, mỗi chữ của cấp chỉ thuộc MỘT bài.
    HSK 2, 3, 4: chuHanBai. HSK 1: chuHan.chuDocThe trước, rồi các chữ của cấp lần đầu xuất hiện trong từ của bài."""
    ra = []
    if cap == 1:
        for x in bai.get("chuHan", {}).get("chuDocThe", []):
            c = x["trung"]
            if c in danh_sach_chu and c not in da_dung and c not in ra:
                ra.append(c)
        tu = []
        for h in bai.get("hoiThoai", []):
            tu += [t["trung"] for t in h.get("tuMoi", [])]
        tu += [t["trung"] for t in bai.get("tuBoSung2025", [])]
        for t in tu:
            for c in t:
                if c in danh_sach_chu and c not in da_dung and c not in ra:
                    ra.append(c)
    else:
        for x in bai.get("chuHanBai", []):
            c = x["chu"]
            if c in danh_sach_chu and c not in da_dung and c not in ra:
                ra.append(c)
            elif c not in danh_sach_chu:
                bao(noi, f"chữ {c} trong chuHanBai không thuộc danh sách chữ HSK {cap}")
    da_dung.update(ra)
    return ra


# -----------------------------------------------------------------------------
# CÂU BÀI TẬP (baiTap) — mọi câu trắc nghiệm có đáp án sẵn
# -----------------------------------------------------------------------------
def nhom_chon_tu_dien(g, ma_goc, loai_bt, noi, nguon_nhan, ra):
    """luyenTap/baiTapSach loại chon-tu-dien của HSK 2, 3, 4: câu có `dapAn` là một từ trong `tu`."""
    for nhom in g["nhom"]:
        ung_cu = [(t["trung"], t.get("pinyin")) for t in nhom["tu"]]
        for c in nhom["cau"]:
            de, de_py = thay_cho_trong(c["trung"], c.get("pinyin"))
            if de_py is None and c.get("pinyin") is not None:
                bao(noi, f"pinyin đề lệch số ký tự: {c['trung'][:20]}")
            dap = next((u for u in ung_cu if u[0] == c["dapAn"]), None)
            if dap is None:
                bao(noi, f"đáp án '{c['dapAn']}' không nằm trong danh sách từ")
                continue
            q = cau_chon_ngau_nhien(
                ma_goc(), loai_bt, de, de_py, dap, ung_cu,
                hoi_dap_an(dap[0], dap[1], c.get("viet", "")), nguon_nhan,
                ghiChuBienDieu=c.get("ghiChuBienDieu"),
            )
            if q:
                ra.append(q)


def cau_hsk1_dien_tu(nhom, ma_goc, noi, ra):
    """HSK 1 phần Đọc 'dien-tu': lựa chọn dùng chung (A–E), câu có chỗ trống '__'."""
    ung_cu = []
    for lc in nhom["luaChon"]:
        t, p, _ = doan_cap(lc["chu"], noi)
        ung_cu.append((lc["ma"], t, p))
    for c in nhom["cau"]:
        de, de_py, may = ghep_dong(c["dong"], noi)
        dap = next(u for u in ung_cu if u[0] == c["dapAn"])
        pool = [(u[1], u[2]) for u in ung_cu]
        q = cau_chon_ngau_nhien(
            ma_goc(), "Chọn từ điền vào chỗ trống", de, de_py, (dap[1], dap[2]), pool,
            hoi_dap_an(dap[1], dap[2], ""), "sach-bai-tap", may,
        )
        if q:
            ra.append(q)


def cau_hsk1_ghep_cau(nhom, ma_goc, noi, ra):
    """HSK 1 phần Đọc 'ghep-cau': chọn câu đáp hợp với câu hỏi trong 6 câu cho sẵn."""
    ung_cu = []
    for lc in nhom["luaChon"]:
        t, p, may = doan_cap(lc["chu"], noi)
        ung_cu.append((lc["ma"], t, p))
    for c in nhom["cau"]:
        de, de_py, may = ghep_dong(c["dong"], noi)
        dap = next(u for u in ung_cu if u[0] == c["dapAn"])
        pool = [(u[1], u[2]) for u in ung_cu]
        q = cau_chon_ngau_nhien(
            ma_goc(), "Chọn câu trả lời", de, de_py, (dap[1], dap[2]), pool,
            hoi_dap_an(dap[1], dap[2], ""), "sach-bai-tap", may,
        )
        if q:
            ra.append(q)


def cau_chung(g, ma_goc, noi, nguon_nhan, ra):
    """Nhóm 'chon' có `chung` (A–E dùng chung): đề là câu hỏi, lựa chọn là các câu đáp."""
    chung = [(x["trung"], py_hop_le(x["trung"], x.get("pinyin"), noi)) for x in g["chung"]]
    for c in g["cau"]:
        de, de_py = c["hoi"]["trung"], py_hop_le(c["hoi"]["trung"], c["hoi"].get("pinyin"), noi)
        dung = ord(c["dapAn"]) - ord("A")
        ra.append(
            cau_chon(
                ma_goc(), "Chọn câu trả lời", de, de_py, chung, dung,
                hoi_dap_an(chung[dung][0], chung[dung][1], c.get("viet", "")), nguon_nhan,
                ghiChuBienDieu=c["hoi"].get("ghiChuBienDieu"),
            )
        )


def cau_bo_phan(g, ma_goc, noi, ra):
    """HSK 2 Viết phần 1: chọn bộ phận ghép thành chữ còn thiếu (lựa chọn là chữ/bộ phận)."""
    for c in g["cau"]:
        opts = [(x["chu"], None) for x in c["luaChon"]]
        dung = next(i for i, x in enumerate(c["luaChon"]) if x["ma"] == c["dapAn"])
        de = c["hoi"]["trung"]
        ra.append(
            cau_chon(
                ma_goc(), "Chọn bộ phận chữ Hán", de, py_hop_le(de, c["hoi"].get("pinyin"), noi), opts, dung,
                hoi_dap_an(opts[dung][0], None, c.get("viet", "")), "sach-bai-tap",
            )
        )


def cau_luyen(bai, cap, b, ma_goc, noi, ra):
    """Câu 'luyen' của ngữ pháp (de có ___, mau là câu đầy đủ): đáp án là phần chèn vào chỗ trống,
    lựa chọn sai lấy từ đáp án của các câu luyện khác trong cùng bài. Gắn nguon='luyen-tu-sinh'."""
    mau_ds = []
    for g in bai.get("nguPhap", []):
        for l in g.get("luyen", []):
            de = l["de"]["trung"]
            de_py0 = l["de"].get("pinyin")
            goi_y_tu = ""
            # Gợi ý cuối đề: '……。（谁）' -> bỏ khỏi đề, ghi vào lời giải thích
            m_goi = re.search(r"（[^）]*）$", de)
            if m_goi:
                goi_y_tu = m_goi.group()
                de = de[: m_goi.start()]
                if de_py0 is not None and len(de_py0) == len(de) + len(goi_y_tu):
                    de_py0 = de_py0[: len(de)]
            if de.count("___") != 1:
                SO_BO["luyen"] += 1
                continue
            tr, sau = de.split("___")
            m = l["mau"]["trung"]
            if not (m.startswith(tr) and m.endswith(sau) and len(m) > len(tr) + len(sau)):
                SO_BO["luyen"] += 1  # đáp án là cả câu trả lời tự do hoặc mẫu không khớp đề
                continue
            dap = m[len(tr) : len(m) - len(sau)]
            if len(dap) > 12:  # đáp án quá dài, không hợp làm câu chọn
                SO_BO["luyen"] += 1
                continue
            mp = l["mau"].get("pinyin")
            dap_py = mp[len(tr) : len(m) - len(sau)] if mp and len(mp) == len(m) else None
            mau_ds.append((l, de, de_py0, goi_y_tu, dap, dap_py))
    ung_cu = [(d[4], d[5]) for d in mau_ds]
    for l, de0, de_py0, goi_y_tu, dap, dap_py in mau_ds:
        de, de_py = thay_cho_trong(de0, de_py0)
        viet = l["mau"].get("viet", "")
        goi_y = l.get("goiY", "")
        gt = hoi_dap_an(dap, dap_py, (goi_y + ". " if goi_y else "") + viet + (f" (gợi ý của sách: {goi_y_tu})" if goi_y_tu else ""))
        q = cau_chon_ngau_nhien(
            ma_goc(), "Chọn từ điền vào chỗ trống", de, de_py, (dap, dap_py), ung_cu, gt,
            "luyen-tu-sinh", ghiChuBienDieu=l["de"].get("ghiChuBienDieu"),
        )
        if q:
            ra.append(q)


def cau_hsk4_dien_tu(nhom, ma_goc, noi, ra):
    ung_cu = []
    for lc in nhom["luaChon"]:
        t, p, _ = doan_cap(lc["chu"], noi)
        ung_cu.append((lc["ma"], t, p))
    if len(ung_cu) < 4:
        return
    pool = [(u[1], u[2]) for u in ung_cu]
    for c in nhom["cau"]:
        de, de_py, may = ghep_dong(c["dong"], noi)
        dap = next(u for u in ung_cu if u[0] == c["dapAn"])
        q = cau_chon_ngau_nhien(
            ma_goc(), "Chọn từ điền vào chỗ trống", de, de_py, (dap[1], dap[2]), pool,
            hoi_dap_an(dap[1], dap[2], ""), "sach-bai-tap", may,
        )
        if q:
            ra.append(q)


def cau_hsk4_sap_xep(nhom, ma_goc, noi, ra):
    """Sắp xếp ba đoạn A B C: đáp án là một thứ tự (vd 'BCA'), 3 lựa chọn sai là ba thứ tự khác."""
    for c in nhom["cau"]:
        manh = {x["ma"]: "".join(t for t, _ in x["chu"]) for x in c["luaChon"]}
        if len(manh) != 3 or len(c["dapAn"]) != 3:
            continue
        ma = ma_goc()
        rng = random.Random(ma)
        hoan_vi = [a + b + d for a in "ABC" for b in "ABC" for d in "ABC" if len({a, b, d}) == 3]
        sai = rng.sample([h for h in hoan_vi if h != c["dapAn"]], 3)
        opts = [c["dapAn"]] + sai
        rng.shuffle(opts)
        de = "Sắp xếp các đoạn theo đúng thứ tự:\n" + "\n".join(f"{k}. {manh[k]}" for k in "ABC")
        cau_dung = "".join(manh[k] for k in c["dapAn"])
        ra.append(
            cau_chon(
                ma, "Chọn thứ tự đúng", de, None, [(o, None) for o in opts], opts.index(c["dapAn"]),
                f"Đáp án: {c['dapAn']}. Đoạn hoàn chỉnh: {cau_dung}", "sach-bai-tap",
            )
        )


def dung_bai_tap(cap, b, bai, noi):
    ra = []
    dem = [0]

    def ma_goc():
        dem[0] += 1
        return f"hsk{cap}-{b:02d}-bt{dem[0]}"

    if cap == 1:
        for n in bai.get("baiTap", {}).get("doc", {}).get("nhom", []):
            if n["kieu"] == "dien-tu":
                cau_hsk1_dien_tu(n, ma_goc, noi, ra)
            elif n["kieu"] == "ghep-cau":
                cau_hsk1_ghep_cau(n, ma_goc, noi, ra)
    if cap in (2, 3, 4):
        # câu luyện của điểm ngữ pháp (tự sinh lựa chọn sai)
        cau_luyen(bai, cap, b, ma_goc, noi, ra)
        for l in bai.get("luyenTap", []) or []:
            if l["loai"] == "chon-tu-dien":
                nhom_chon_tu_dien(l, ma_goc, "Chọn từ điền vào chỗ trống", noi, "luyen-them", ra)
            elif l["loai"] == "chon" and "chung" in l:
                cau_chung(l, ma_goc, noi, "luyen-them", ra)
    if cap == 2:
        for n in (bai.get("baiTapSach") or {}).get("nhom", []):
            if n["loai"] == "chon-tu-dien":
                nhom_chon_tu_dien(n, ma_goc, "Chọn từ điền vào chỗ trống", noi, "sach-bai-tap", ra)
            elif n["loai"] == "chon" and "chung" in n:
                cau_chung(n, ma_goc, noi, "sach-bai-tap", ra)
            elif n["loai"] == "chon" and n["tieuDe"].startswith("Viết"):
                cau_bo_phan(n, ma_goc, noi, ra)
    if cap == 4:
        mo = bai.get("moRong") or {}
        bt = mo.get("baiTap")
        if bt and bt.get("tu") and bt.get("cau"):
            ung_cu = [(t["trung"], t.get("pinyin")) for t in bt["tu"]]
            for c in bt["cau"]:
                de, de_py = thay_cho_trong(c["trung"], c.get("pinyin"))
                dap = next((u for u in ung_cu if u[0] == c["dapAn"]), None)
                if not dap:
                    continue
                q = cau_chon_ngau_nhien(
                    ma_goc(), "Chọn từ điền vào chỗ trống", de, de_py, dap, ung_cu,
                    hoi_dap_an(dap[0], dap[1], c.get("viet", "")), "mo-rong",
                    ghiChuBienDieu=c.get("ghiChuBienDieu"),
                )
                if q:
                    ra.append(q)
        for l in bai.get("luyenTap", []) or []:
            if l["loai"] == "chon-tu-dien":
                nhom_chon_tu_dien(l, ma_goc, "Chọn từ điền vào chỗ trống", noi, "luyen-them", ra)
        for n in bai.get("baiTap", {}).get("doc", {}).get("nhom", []):
            if n["kieu"] == "dien-tu":
                cau_hsk4_dien_tu(n, ma_goc, noi, ra)
            elif n["kieu"] == "sap-xep-doan":
                cau_hsk4_sap_xep(n, ma_goc, noi, ra)
    return ra


# -----------------------------------------------------------------------------
# CÂU NGHE
# -----------------------------------------------------------------------------
def duong_am(cap, ma):
    return f"du-lieu/co-ban/hsk{cap}/am/{ma}.mp3"


def co_am(cap, ma):
    return (NGUON / f"hsk{cap}" / "am" / f"{ma}.mp3").exists()


def dung_nghe(cap, b, so, bai, noi):
    ra = []
    if cap not in CO_NGHE:
        return ra

    def ma_nghe():
        return f"hsk{cap}-nghe-{b:02d}-{len(ra) + 1}"

    if cap == 2:
        for h in bai.get("hoiThoai", []):
            if not h.get("cauHoi"):
                continue
            if not h.get("am") or not co_am(cap, h["am"]):
                bao(noi, f"bài khoá {h['so']} thiếu file âm thanh {h.get('am')}")
                continue
            kich_ban = [
                {"nguoi": c.get("nguoi", ""), "trung": c["trung"], "pinyin": c["pinyin"]} for c in h["cau"]
            ]
            script = "\n".join(f"{c['nguoi']}：{c['trung']}" if c["nguoi"] else c["trung"] for c in kich_ban)
            for q in h["cauHoi"]:
                opts = [(x["trung"], py_hop_le(x["trung"], x.get("pinyin"), noi)) for x in q["luaChon"]]
                dung = next(i for i, x in enumerate(q["luaChon"]) if x["ma"] == q["dapAn"])
                de = q["hoi"]["trung"]
                c = cau_chon(
                    ma_nghe(), "Nghe hội thoại, chọn đáp án", de, py_hop_le(de, q["hoi"].get("pinyin"), noi), opts, dung,
                    hoi_dap_an(opts[dung][0], opts[dung][1], ""), "sach",
                )
                c.update(
                    {
                        "phan": "Nghe bài khoá",
                        "nhom": f"Bài khoá {h['so']}",
                        "huongDan": "听对话，选择正确答案。",
                        "huongDanViet": "Nghe hội thoại, chọn đáp án đúng.",
                        "script": script,
                        "kichBan": kich_ban,
                        "amThanh": duong_am(cap, h["am"]),
                        "bai": so,
                    }
                )
                ra.append(c)
    elif cap == 1:
        nghe = bai.get("baiTap", {}).get("nghe")
        if nghe:
            ma_am = nghe.get("am")
            if isinstance(ma_am, str) and not co_am(cap, ma_am):
                bao(noi, f"thiếu file âm thanh {ma_am}")
                ma_am = None
            for n in nghe["nhom"]:
                if n["kieu"] != "chon-chu":  # dung-sai-hinh, ghep-hinh cần ảnh: bỏ
                    continue
                for q in n["cau"]:
                    if not ma_am:
                        break
                    loi = q["loi"]
                    hoi = next((x for x in reversed(loi) if x.startswith("问：")), "")
                    de = hoi[2:] if hoi else ""
                    opts, dung = [], 0
                    for i, lc in enumerate(q["luaChon"]):
                        t, p, _ = doan_cap(lc["chu"], noi)
                        opts.append((t, p))
                        if lc["ma"] == q["dapAn"]:
                            dung = i
                    de_py = pinyin_may(de) if de else None
                    c = cau_chon(
                        ma_nghe(), "Nghe câu, chọn đáp án", de, de_py, opts, dung,
                        hoi_dap_an(opts[dung][0], opts[dung][1], ""), "sach", may=bool(de),
                    )
                    c.update(
                        {
                            "phan": "Nghe và chọn",
                            "nhom": n["tieuDe"],
                            "huongDan": "听句子，回答问题。",
                            "huongDanViet": "Nghe rồi trả lời câu hỏi.",
                            "script": "\n".join(loi),
                            "amThanh": duong_am(cap, ma_am),
                            "amChung": True,  # một file cho cả phần nghe của bài (chưa có mốc từng câu)
                            "soCauTrongDe": q["so"],
                            "bai": so,
                        }
                    )
                    ra.append(c)
    elif cap == 4:
        nghe = bai.get("baiTap", {}).get("nghe")
        for n in nghe["nhom"] if nghe else []:
            ma_am = n.get("am")
            if not ma_am or not co_am(cap, ma_am):
                bao(noi, f"phần nghe {n.get('tieuDe')} thiếu file âm thanh {ma_am}")
                continue
            for q in n["cau"]:
                loi = q.get("loi", [])
                if n["kieu"] == "dung-sai-cau":
                    de = "".join(t for dong in q["dong"] for t, _ in dong[0:1]).lstrip("★")
                    opts = [("对", ["duì"]), ("错", ["cuò"])]
                    dung = 0 if q["dapAn"] == "dung" else 1
                    loai = "Nghe, chọn đúng hay sai"
                    gt = "Đáp án: " + ("对 (đúng)." if dung == 0 else "错 (sai).")
                    de_py = pinyin_may(de)
                    may = True
                else:
                    hoi = next((x for x in reversed(loi) if x.startswith("问：")), "")
                    de = hoi[2:] if hoi else ""
                    opts, dung = [], 0
                    for i, lc in enumerate(q["luaChon"]):
                        t, p, _ = doan_cap(lc["chu"], noi)
                        opts.append((t, p))
                        if lc["ma"] == q["dapAn"]:
                            dung = i
                    loai = "Nghe, chọn đáp án"
                    gt = hoi_dap_an(opts[dung][0], opts[dung][1], "")
                    de_py = pinyin_may(de) if de else None
                    may = True
                c = cau_chon(ma_nghe(), loai, de, de_py, opts, dung, gt, "sach", may)
                c.update(
                    {
                        "phan": "Nghe " + n["tieuDe"],
                        "nhom": n["kieu"],
                        "huongDan": n.get("huongDan", ""),
                        "huongDanViet": "Nghe rồi chọn đáp án đúng." if n["kieu"] == "chon" else "Nghe rồi chọn đúng hay sai.",
                        "script": "\n".join(loi),
                        "amThanh": duong_am(cap, ma_am),
                        "amChung": True,
                        "soCauTrongDe": q["so"],
                        "bai": so,
                    }
                )
                ra.append(c)
    return ra


# -----------------------------------------------------------------------------
# CÂU ĐỌC
# -----------------------------------------------------------------------------
def dung_doc(cap, b, so, bai, noi):
    """Danh sách mondai: bài khoá + câu hỏi (HSK 2, 3), đoạn đọc hiểu (HSK 2, 3, 4)."""
    ra = []

    def moi(nhan, huong_dan, doan_van, cau_hoi, tom_tat="", dich="", may=False):
        mid = f"dh-hsk{cap}-{b:02d}-{len(ra) + 1:02d}"
        for k, q in enumerate(cau_hoi, 1):
            q["id"] = f"{mid}-{k}"
        x = {
            "id": mid, "nhom": "chinh", "bai": so, "nhanSach": nhan, "nguon": "Sách giáo trình Phần 2",
            "huongDan": huong_dan, "hienPinyin": True, "doanVan": doan_van, "cauHoi": cau_hoi,
        }
        if tom_tat:
            x["tomTat"] = tom_tat
        if dich:
            x["dichViet"] = dich
        if may:
            x["pinyinMay"] = True
        ra.append(x)

    def q_text(de, de_py, opts, dung, viet, ghi=None, may=False):
        q = {"de": de}
        if de_py is not None and any(de_py):
            q["dePinyin"] = de_py
        q["chon"] = [o[0] for o in opts]
        if any(o[1] for o in opts):
            q["chonPinyin"] = [o[1] or [] for o in opts]
        q["dung"] = dung
        q["giaiThich"] = hoi_dap_an(opts[dung][0], opts[dung][1], viet)
        if ghi:
            q["ghiChuBienDieu"] = ghi
        if may:
            q["pinyinMay"] = True
        return q

    huong_dan = "Đọc rồi trả lời câu hỏi."

    # 1. Câu hỏi dưới bài khoá (HSK 2, 3)
    for h in bai.get("hoiThoai", []):
        if not h.get("cauHoi"):
            continue
        doan = [
            {"loai": "van", "nguoi": c.get("nguoi", ""), "trung": c["trung"], "pinyin": c["pinyin"]} for c in h["cau"]
        ]
        cau_hoi = []
        for q in h["cauHoi"]:
            opts = [(x["trung"], py_hop_le(x["trung"], x.get("pinyin"), noi)) for x in q["luaChon"]]
            dung = next(i for i, x in enumerate(q["luaChon"]) if x["ma"] == q["dapAn"])
            de = q["hoi"]["trung"]
            cau_hoi.append(q_text(de, py_hop_le(de, q["hoi"].get("pinyin"), noi), opts, dung, ""))
        tom = h.get("boiCanh", {}).get("viet", "")
        moi("Bài khoá", huong_dan, doan, cau_hoi, tom_tat=tom)

    # 2. Đoạn đọc hiểu: câu 'hoi' có cả đoạn lẫn câu hỏi (HSK 2 baiTapSach, HSK 3 luyenTap)
    nhom_doc = []
    for l in bai.get("luyenTap", []) or []:
        if l["loai"] == "chon" and "chung" not in l:
            nhom_doc.append(l)
    for n in (bai.get("baiTapSach") or {}).get("nhom", []):
        if n["loai"] == "chon" and "chung" not in n and "hinh" not in n and n["tieuDe"].startswith("Đọc"):
            nhom_doc.append(n)
    for g in nhom_doc:
        for c in g["cau"]:
            if not c["luaChon"] or "trung" not in c["luaChon"][0]:
                continue
            doan, doan_py, hoi, hoi_py = tach_cau_hoi(c["hoi"]["trung"], c["hoi"].get("pinyin"), noi)
            opts = [(x["trung"], py_hop_le(x["trung"], x.get("pinyin"), noi)) for x in c["luaChon"]]
            dung = next(i for i, x in enumerate(c["luaChon"]) if x["ma"] == c["dapAn"])
            doan_van = [{"loai": "van", "trung": doan, **({"pinyin": doan_py} if doan_py else {})}] if doan else []
            if doan_van and c["hoi"].get("ghiChuBienDieu"):
                doan_van[0]["ghiChuBienDieu"] = c["hoi"]["ghiChuBienDieu"]  # ghi chú của sách gộp cả đoạn lẫn câu hỏi
            q = q_text(hoi, hoi_py, opts, dung, c.get("viet", ""), None if doan_van else c["hoi"].get("ghiChuBienDieu"))
            moi("Đọc hiểu", huong_dan, doan_van, [q], dich=c.get("viet", ""))

    # 3. HSK 4: phần Đọc dạng chọn (đoạn + câu hỏi ★)
    if cap == 4:
        for n in bai.get("baiTap", {}).get("doc", {}).get("nhom", []):
            if n["kieu"] != "chon":
                continue
            theo_doan = {}
            for c in n["cau"]:
                dv = next((d for d in n.get("doanVan", []) if d["tu"] <= c["so"] <= d["den"]), None)
                if dv:
                    khoa = ("nhom", dv["tu"])
                    doan_dong = dv["dong"]
                    hoi_dong = c["dong"]
                else:
                    khoa = ("cau", c["so"])
                    doan_dong = c["dong"][:-1]
                    hoi_dong = c["dong"][-1:]
                theo_doan.setdefault(khoa, {"doan": doan_dong, "cau": []})["cau"].append((c, hoi_dong))
            for nhom in theo_doan.values():
                dt, dp, dm = ghep_dong(nhom["doan"], noi) if nhom["doan"] else ("", None, False)
                cau_hoi = []
                for c, hoi_dong in nhom["cau"]:
                    ht, hp, hm = ghep_dong(hoi_dong, noi)
                    if ht.startswith("★"):
                        ht, hp = ht[1:], hp[1:] if hp else hp
                    opts = []
                    for lc in c["luaChon"]:
                        t, p, _ = doan_cap(lc["chu"], noi)
                        opts.append((t, p))
                    dung = next(i for i, x in enumerate(c["luaChon"]) if x["ma"] == c["dapAn"])
                    cau_hoi.append(q_text(ht, hp, opts, dung, "", may=True))
                doan_van = [{"loai": "van", "trung": dt, "pinyin": dp}] if dt else []
                moi("Đọc hiểu", huong_dan, doan_van, cau_hoi, may=True)

    # 4. HSK 1: phần Đọc 'ghep-cau' (chọn câu đáp), không có đoạn văn
    if cap == 1:
        for n in bai.get("baiTap", {}).get("doc", {}).get("nhom", []):
            if n["kieu"] != "ghep-cau":
                continue
            ung_cu = []
            for lc in n["luaChon"]:
                t, p, _ = doan_cap(lc["chu"], noi)
                ung_cu.append((lc["ma"], t, p))
            cau_hoi = []
            for c in n["cau"]:
                de, de_py, _ = ghep_dong(c["dong"], noi)
                rng = random.Random(f"dh-{cap}-{b}-{c['so']}")
                dap = next(u for u in ung_cu if u[0] == c["dapAn"])
                sai = rng.sample([u for u in ung_cu if u[1] != dap[1]], 3)
                opts = [(dap[1], dap[2])] + [(u[1], u[2]) for u in sai]
                rng.shuffle(opts)
                cau_hoi.append(q_text(de, de_py, opts, opts.index((dap[1], dap[2])), ""))
            if cau_hoi:
                moi("Đọc câu hỏi, chọn câu đáp", "Đọc câu hỏi rồi chọn câu trả lời hợp.", [], cau_hoi)
    return ra


# -----------------------------------------------------------------------------
# CHỮ HÁN: file chữ của cấp và bảng chữ gần giống
# -----------------------------------------------------------------------------
def dung_chu_han(cap, danh_sach, bai_cua_chu, tu_vung_cap, han_viet, bai_nguon):
    """danh_sach: mục của chu-han-hsk{N}.json; bai_cua_chu: chữ -> bài toàn lộ trình;
    tu_vung_cap: [(bài toàn lộ trình, từ vựng)] theo thứ tự bài."""
    ra = []
    for k in danh_sach:
        c = k["gianThe"]
        am_doc = k.get("amDoc", {})
        pinyin_ds = sorted(am_doc.get("pinyin", []), key=lambda a: not a.get("chinh"))
        hv = han_viet.get(c)
        if hv:
            han_viet_ds = [hv["am"]]
        else:
            han_viet_ds = [a["am"] for a in sorted(am_doc.get("amHanViet", []), key=lambda a: not a.get("chinh"))]
        bai = bai_cua_chu.get(c)
        vi_du, da = [], set()
        sach = bai_nguon.get(c)  # từ ví dụ của sách (chuHanBai.tu)
        if sach:
            vi_du.append({"trung": sach["trung"], "pinyin": sach["pinyin"], "viet": sach["viet"], "bai": bai})
            da.add(sach["trung"])
        for so, t in tu_vung_cap:
            if len(vi_du) >= 4:
                break
            if c in t["trung"] and t["trung"] not in da and len(t["trung"]) > 1:
                vi_du.append({"trung": t["trung"], "pinyin": t["pinyin"], "viet": t["viet"], "bai": so})
                da.add(t["trung"])
        if not vi_du:
            for p in pinyin_ds:
                if p.get("viDuTu") and p.get("viDuPinyin"):
                    vi_du.append({"trung": p["viDuTu"], "pinyin": p["viDuPinyin"], "viet": p.get("viDuNghia", ""), "bai": bai})
                    break
        x = {
            "chu": c,
            "soNet": k.get("soNet"),
            "pinyin": [a["am"] for a in pinyin_ds],
            "hanViet": han_viet_ds,
            "nghiaViet": k.get("nghia", {}).get("viet", ""),
            "boThu": k.get("boThu"),
            "boThuPinyin": k.get("boThuPinyin"),
            "bai": bai,
            "viDu": vi_du,
        }
        if hv and hv.get("canKiemTra"):
            x["hanVietCanKiemTra"] = True
        ra.append(x)
    return ra


def dung_chu_gan_giong(tat_ca_chu, chu_bai_hinh_gan):
    """Chữ gần giống: cặp 'dễ nhầm' của sách (HSK 3) rồi tới chữ cùng bộ thủ; mỗi chữ tối đa 6.
    Chỉ dùng chữ HSK 1–4 (chữ người học đã gặp trong lộ trình)."""
    chu_co = {k["gianThe"]: k for k in tat_ca_chu}
    giong = {}
    for nhom in chu_bai_hinh_gan:
        for a in nhom:
            for c in nhom:
                if c != a and a in chu_co and c in chu_co:
                    lst = giong.setdefault(a, [])
                    if c not in lst:
                        lst.append(c)
    theo_bo = {}
    for c, k in chu_co.items():
        if k.get("boThu"):
            theo_bo.setdefault(k["boThu"], []).append(c)
    for bo, ds in theo_bo.items():
        for a in ds:
            gan = sorted((c for c in ds if c != a), key=lambda c: (abs((chu_co[c].get("soNet") or 0) - (chu_co[a].get("soNet") or 0)), chu_co[c]["id"]))
            lst = giong.setdefault(a, [])
            for c in gan:
                if len(lst) >= SO_CHON_TOI_DA_CHU_GAN:
                    break
                if c not in lst:
                    lst.append(c)
    return {a: l[:SO_CHON_TOI_DA_CHU_GAN] for a, l in sorted(giong.items()) if l}


# -----------------------------------------------------------------------------
# HSK 5, 6: chưa có giáo trình nên bài dựng từ danh sách từ vựng và chữ Hán (18.99)
# -----------------------------------------------------------------------------
CAP_TU_VUNG = (5, 6)
SO_TU_MOI_BAI = 20

# Tên chủ đề của danh sách từ vựng, dùng làm tên bài: (tiếng Trung, pinyin từng chữ)
CHU_DE_TRUNG = {
    "chao-hoi": ("问候", "wèn hòu"), "so-dem": ("数字", "shù zì"), "gia-dinh": ("家庭", "jiā tíng"),
    "do-an": ("饮食", "yǐn shí"), "do-dung": ("物品", "wù pǐn"), "noi-chon": ("地点", "dì diǎn"),
    "giao-thong": ("交通", "jiāo tōng"), "thoi-gian": ("时间", "shí jiān"), "hoat-dong": ("动作", "dòng zuò"),
    "tinh-chat": ("性质", "xìng zhì"), "cam-xuc": ("情感", "qíng gǎn"), "ngu-phap-co-ban": ("语法", "yǔ fǎ"),
    "luong-tu": ("量词", "liàng cí"), "phuong-vi": ("方位", "fāng wèi"), "dong-vat": ("动物", "dòng wù"),
    "truong-hoc": ("学校", "xué xiào"), "ngon-ngu": ("语言", "yǔ yán"), "giai-tri": ("娱乐", "yú lè"),
    "suc-khoe": ("健康", "jiàn kāng"), "quan-ao": ("服装", "fú zhuāng"), "nguoi": ("人物", "rén wù"),
    "cong-viec": ("工作", "gōng zuò"), "thoi-tiet": ("自然", "zì rán"), "mua-sam": ("购物", "gòu wù"),
    "nha-cua": ("住房", "zhù fáng"), "the-thao": ("体育", "tǐ yù"), "giao-tiep": ("交际", "jiāo jì"),
    "xa-hoi": ("社会", "shè huì"), "co-the": ("身体", "shēn tǐ"), "mau-sac": ("颜色", "yán sè"),
    "du-lich": ("旅游", "lǚ yóu"), "hoc-tap": ("学习", "xué xí"), "suy-nghi": ("思考", "sī kǎo"),
    "tu-noi": ("关联词", "guān lián cí"), "muc-do": ("程度", "chéng dù"),
}
TEN_TONG_HOP = ("综合", "zōng hé")
# 著 đúng giản thể trong các từ này; chỗ khác là chữ phồn thể sót trong câu ví dụ → bỏ câu
TU_CO_CHU_ZHU = ("著名", "显著", "著作", "名著", "著称", "卓著")


def chia_bai_theo_chu_de(cap, ds, thu_tu_chu_de):
    """Gom từ theo chủ đề, mỗi bài đúng SO_TU_MOI_BAI từ; phần lẻ gộp thành bài tổng hợp.
    Các chủ đề được rải xen kẽ. Trả về [(mã chủ đề hoặc None, số thứ tự trong chủ đề, số bài của chủ đề, từ)]."""
    nhom = {}
    for m in ds:
        nhom.setdefault(m["chuDe"], []).append(m)
    day_du, le = {}, []
    for cd in thu_tu_chu_de:
        tu = list(nhom.get(cd, []))
        # Xáo cố định: thứ tự đại cương xếp theo pinyin, để nguyên thì một bài toàn từ đọc giống nhau
        random.Random(f"hsk{cap}-{cd}").shuffle(tu)
        n = len(tu) // SO_TU_MOI_BAI
        if n:
            day_du[cd] = [tu[k * SO_TU_MOI_BAI : (k + 1) * SO_TU_MOI_BAI] for k in range(n)]
        le += tu[n * SO_TU_MOI_BAI :]
    if le:
        day_du[None] = [le[k : k + SO_TU_MOI_BAI] for k in range(0, len(le), SO_TU_MOI_BAI)]
    xep = []
    for i, (cd, cac) in enumerate(day_du.items()):
        for k, tu in enumerate(cac):
            xep.append(((k + 0.5) / len(cac), i, cd, k + 1, len(cac), tu))
    xep.sort(key=lambda x: (x[0], x[1]))
    return [x[2:] for x in xep]


def vi_du_cua_tu(m):
    for v in m.get("viDu", []):
        trung = v["trung"]
        con = trung
        for t in TU_CO_CHU_ZHU:
            con = con.replace(t, "")
        if "著" in con or len(v.get("pinyin") or []) != len(trung) or not v.get("viet"):
            continue
        e = {"trung": trung, "pinyin": v["pinyin"], "viet": v["viet"], "nguon": v.get("nguon", "")}
        if v.get("ghiChuBienDieu"):
            e["ghiChuBienDieu"] = v["ghiChuBienDieu"]
        return e
    return None


def chia_chu(cap, cac_tu_theo_bai, danh_sach):
    """Mỗi chữ của cấp thuộc đúng một bài có từ chứa chữ đó, rải cho đều. Trả về [chữ của từng bài]."""
    chuoi = ["".join(m["tu"] for m in tu) for tu in cac_tu_theo_bai]
    ung_vien = {k["gianThe"]: [i for i, s in enumerate(chuoi) if k["gianThe"] in s] for k in danh_sach}
    thieu = [c for c, ds in ung_vien.items() if not ds]
    if thieu:
        bao(f"HSK{cap}", f"{len(thieu)} chữ không có trong từ nào của cấp: {''.join(thieu)}")
    cua_bai = [[] for _ in chuoi]
    for c in sorted((c for c in ung_vien if ung_vien[c]), key=lambda c: len(ung_vien[c])):
        i = min(ung_vien[c], key=lambda i: (len(cua_bai[i]), i))
        cua_bai[i].append(c)
    return [sorted(ds, key=chuoi[i].index) for i, ds in enumerate(cua_bai)]


def dung_cap_tu_vung(cap, chu_nguon, han_viet, thong_ke):
    nguon = doc_json(DU_LIEU / f"tu-vung-hsk{cap}.json")
    ten_viet = nguon["danhMucChuDe"]
    cac_bai = chia_bai_theo_chu_de(cap, nguon["danhSach"], list(ten_viet))
    chu_theo_bai = chia_chu(cap, [x[3] for x in cac_bai], chu_nguon["danhSach"])
    ds_bai, tu_vung_cap, bai_cua_chu = [], [], {}
    for b, ((cd, k, tong, tu), chu) in enumerate(zip(cac_bai, chu_theo_bai), 1):
        so = BAI_DAU[cap] + b - 1
        trung, py = CHU_DE_TRUNG[cd] if cd else TEN_TONG_HOP
        py = py.split()
        if tong > 1:
            duoi = f"（{k}）"
            trung += duoi
            py += [""] * len(duoi)
        if cd:
            viet = ten_viet[cd] + (f" ({k})" if tong > 1 else "")
        else:
            cac = list(dict.fromkeys(ten_viet[m["chuDe"]] for m in tu))
            viet = "Tổng hợp" + (f" ({k})" if tong > 1 else "") + ": " + ", ".join(cac[:3]) + ("…" if len(cac) > 3 else "")
        tu_vung = []
        for i, m in enumerate(tu, 1):
            x = {
                "id": f"hsk{cap}-{b:02d}-{i:02d}",
                "trung": m["tu"],
                "pinyin": m["pinyin"],
                "viet": m["nghiaViet"],
                "loai": m.get("tuLoai") or "",
                "idTuVung": m["id"],
                "capHsk": cap,
            }
            vd = vi_du_cua_tu(m)
            if vd:
                x["viDu"] = vd
            tu_vung.append(x)
        for c in chu:
            bai_cua_chu[c] = so
        tu_vung_cap += [(so, t) for t in tu_vung]
        bai_ra = {
            "so": so,
            "id": f"hsk{cap}-bai-{b:02d}",
            "baiTrongCap": b,
            "cap": f"HSK{cap}",
            "tieuDe": {"trung": trung, "pinyin": py},
            "tieuDeViet": viet,
            "mucTieu": [f"Nhớ nghĩa và cách đọc {len(tu_vung)} từ", f"Nhận biết và tập viết {len(chu)} chữ Hán"],
            "tuVung": tu_vung,
            "nguPhap": [],
            "hoiThoai": [],
            "chuHan": chu,
            "baiTap": [],
        }
        ghi(RA / f"hsk{cap}" / f"bai-{so}.json", bai_ra)
        ds_bai.append(bai_ra)
        thong_ke.append((cap, so, b, len(tu_vung), 0, 0, len(chu), 0, 0))

    # Âm Hán Việt: han-viet.json chưa có chữ HSK 5, 6 nên chỉ lấy âm CHÍNH của chu-han-hsk*.json
    danh_sach = []
    for k in chu_nguon["danhSach"]:
        am = k.get("amDoc", {})
        hv = am.get("amHanViet", [])
        chinh = [a for a in hv if a.get("chinh")] or hv[:1]
        danh_sach.append({**k, "amDoc": {**am, "amHanViet": chinh}})
    ghi_cap(cap, ds_bai, dung_chu_han(cap, danh_sach, bai_cua_chu, tu_vung_cap, han_viet, {}),
            "Dựng từ tu-vung-hsk{N}.json và chu-han-hsk{N}.json bằng cong-cu/dung-hoc-ngay-co-ban.py")
    ghi(
        RA / f"doc-hsk{cap}.json",
        {"loai": "doc-hieu", "cap": f"HSK{cap}", "phienBan": PHIEN_BAN, "capNhatLuc": HOM_NAY,
         "nguon": "Chưa có bài đọc hiểu cho cấp này", "mondai": []},
    )


def ghi_cap(cap, ds_bai, chu_han, nguon_giao_trinh):
    """Ghi hai file của cấp: giáo trình bản gọn và chữ Hán."""
    gon = []
    for b in ds_bai:
        x = {k: v for k, v in b.items() if k != "mucTieu"}
        x["tuVung"] = [{k: v for k, v in t.items() if k != "viDu"} for t in b["tuVung"]]
        gon.append(x)
    ghi(
        RA / f"giao-trinh-hsk{cap}.json",
        {
            "loai": "giao-trinh", "cap": f"HSK{cap}", "phienBan": PHIEN_BAN, "capNhatLuc": HOM_NAY,
            "nguon": nguon_giao_trinh,
            "baiHoc": gon,
        },
    )
    ghi(
        RA / f"chu-han-hsk{cap}.json",
        {
            "loai": "chu-han", "cap": f"HSK{cap}", "phienBan": PHIEN_BAN, "capNhatLuc": HOM_NAY,
            "nguon": "chu-han-hsk{N}.json (đại cương HSK 2025-11), âm Hán Việt han-viet.json (Kai Hanzi, CC BY 4.0); từ ví dụ lấy từ bài.",
            "danhSach": chu_han,
        },
    )


# -----------------------------------------------------------------------------
# CHẠY
# -----------------------------------------------------------------------------
def main():
    RA.mkdir(parents=True, exist_ok=True)
    loai_tu = tai_loai_tu()
    han_viet = doc_json(DU_LIEU / "han-viet.json")["chu"]
    chu_han_nguon = {n: doc_json(DU_LIEU / f"chu-han-hsk{n}.json") for n in range(1, 7)}
    thong_ke = []  # (cấp, bài lộ trình, từ, ngữ pháp, bài tập, chữ, nghe, đọc)
    chu_hinh_gan = []
    tat_ca_chu_1_4 = []
    for n in range(1, 5):
        tat_ca_chu_1_4 += chu_han_nguon[n]["danhSach"]

    for cap in (1, 2, 3, 4):
        danh_sach_chu = {k["gianThe"] for k in chu_han_nguon[cap]["danhSach"]}
        da_dung_chu, bai_cua_chu, chu_sach = set(), {}, {}
        tu_vung_cap, ds_bai, nghe_cap, doc_cap = [], [], [], []
        for b in range(1, SO_BAI[cap] + 1):
            so = BAI_DAU[cap] + b - 1
            noi = f"HSK{cap} bài {b}"
            bai = doc_json(NGUON / f"hsk{cap}" / f"bai-{b:02d}.json")
            tu_vung = dung_tu_vung(cap, b, bai, loai_tu)
            ngu_phap = dung_ngu_phap(cap, b, bai)
            hoi_thoai = dung_hoi_thoai(cap, b, bai)
            chu = chu_cua_bai(cap, bai, danh_sach_chu, da_dung_chu, noi)
            for c in chu:
                bai_cua_chu[c] = so
            for x in bai.get("chuHanBai", []):
                if x["chu"] in chu and "tu" in x:
                    chu_sach[x["chu"]] = x["tu"]
            bai_tap = dung_bai_tap(cap, b, bai, noi)
            nghe = dung_nghe(cap, b, so, bai, noi)
            doc = dung_doc(cap, b, so, bai, noi)
            nghe_cap += nghe
            doc_cap += doc
            tu_vung_cap += [(so, t) for t in tu_vung]

            muc_tieu = [f"Chủ đề bài khoá: {bai['ten']['viet']}"] + [f"Ngữ pháp: {g['nghia']}" for g in ngu_phap]
            bai_ra = {
                "so": so,
                "id": f"hsk{cap}-bai-{b:02d}",
                "baiTrongCap": b,
                "cap": f"HSK{cap}",
                "tieuDe": {"trung": bai["ten"]["trung"], "pinyin": bai["ten"].get("pinyin", [])},
                "tieuDeViet": bai["ten"]["viet"],
                "mucTieu": muc_tieu,
                "tuVung": tu_vung,
                "nguPhap": ngu_phap,
                "hoiThoai": hoi_thoai,
                "chuHan": chu,
                "baiTap": bai_tap,
            }
            if bai.get("tuPhu"):  # HSK 3: từ khác trong bài (chỉ cần hiểu, không bắt buộc nhớ; 18.94)
                bai_ra["tuKhac"] = [
                    {"trung": t["trung"], "pinyin": t["pinyin"], "viet": t.get("viet", "")} for t in bai["tuPhu"]
                ]
            hs = bai.get("chuHanSach")
            if hs:
                bai_ra["chuHanSach"] = {
                    "hinhGan": [
                        {"chu": [x["trung"] for x in g["chu"]], "phanBiet": g.get("phanBiet", "")} for g in hs.get("hinhGan", [])
                    ],
                    "daAm": hs.get("daAm", []),
                }
                for g in hs.get("hinhGan", []):
                    chu_hinh_gan.append([x["trung"] for x in g["chu"]])
            ghi(RA / f"hsk{cap}" / f"bai-{so}.json", bai_ra)
            ds_bai.append(bai_ra)
            thong_ke.append((cap, so, b, len(tu_vung), len(ngu_phap), len(bai_tap), len(chu), len(nghe), sum(len(m["cauHoi"]) for m in doc)))

        # file của cấp
        chua = [c for c in danh_sach_chu if c not in bai_cua_chu]
        if chua:
            bao(f"HSK{cap}", f"{len(chua)} chữ của cấp chưa thuộc bài nào: {''.join(sorted(chua))}")
        ghi_cap(
            cap, ds_bai, dung_chu_han(cap, chu_han_nguon[cap]["danhSach"], bai_cua_chu, tu_vung_cap, han_viet, chu_sach),
            "Dựng từ nội dung bài Phần 2 (public/du-lieu/co-ban) bằng cong-cu/dung-hoc-ngay-co-ban.py",
        )
        if cap in CO_NGHE:
            ghi(
                RA / f"nghe-hsk{cap}.json",
                {"loai": "nghe", "cap": f"HSK{cap}", "phienBan": PHIEN_BAN, "capNhatLuc": HOM_NAY,
                 "nguon": "Âm thanh và đề nghe của sách giáo trình Phần 2", "cau": nghe_cap},
            )
        ghi(
            RA / f"doc-hsk{cap}.json",
            {"loai": "doc-hieu", "cap": f"HSK{cap}", "phienBan": PHIEN_BAN, "capNhatLuc": HOM_NAY,
             "nguon": "Câu hỏi bài khoá và đoạn đọc hiểu của sách giáo trình Phần 2", "mondai": doc_cap},
        )

    for cap in CAP_TU_VUNG:
        dung_cap_tu_vung(cap, chu_han_nguon[cap], han_viet, thong_ke)

    giong = dung_chu_gan_giong(tat_ca_chu_1_4, chu_hinh_gan)
    # Chữ HSK 5, 6: lựa chọn sai được lấy tới đúng cấp của chữ; bảng của chữ HSK 1–4 giữ nguyên
    chu_den_cap = list(tat_ca_chu_1_4)
    for cap in CAP_TU_VUNG:
        chu_den_cap += chu_han_nguon[cap]["danhSach"]
        rong = dung_chu_gan_giong(chu_den_cap, chu_hinh_gan)
        for k in chu_han_nguon[cap]["danhSach"]:
            c = k["gianThe"]
            if c in rong:
                giong[c] = rong[c]
    ghi(
        RA / "chu-gan-giong.json",
        {"loai": "chu-gan-giong", "phienBan": PHIEN_BAN, "capNhatLuc": HOM_NAY,
         "nguon": "Cặp chữ dễ nhầm của sách HSK 3 (chuHanSach.hinhGan) và chữ cùng bộ thủ (chu-han-hsk*.json); chữ của cấp nào chỉ so với chữ tới cấp đó.",
         "giong": dict(sorted(giong.items()))},
    )

    # Khoá Pinyin = Bài 0 của HSK 1 (chưa cần câu hỏi)
    b0 = doc_json(NGUON / "hsk1" / "bai-00.json")
    ghi(
        RA / "pinyin.json",
        {"loai": "pinyin", "cap": "HSK1", "phienBan": PHIEN_BAN, "capNhatLuc": HOM_NAY,
         "nguon": b0.get("nguon", ""), "ten": b0["ten"], "buoi": b0["buoi"], "canKiemTra": b0.get("canKiemTra", [])},
    )

    # ---- Thống kê ----
    print("\nTHỐNG KÊ (bài toàn lộ trình)")
    print("cấp  bài  (trong cấp)  từ  ngữ pháp  bài tập  chữ Hán  nghe  đọc")
    tong = {}
    for cap, so, b, tv, np_, bt, ch, ng, dc in thong_ke:
        print(f"HSK{cap}  {so:>3}   {b:>2}          {tv:>3}   {np_:>3}      {bt:>3}      {ch:>3}     {ng:>3}   {dc:>3}")
        t = tong.setdefault(cap, [0] * 7)
        for i, v in enumerate((1, tv, np_, bt, ch, ng, dc)):
            t[i] += v
    print("\nTỔNG MỖI CẤP")
    for cap, t in tong.items():
        print(f"HSK{cap}: {t[0]} bài, {t[1]} từ, {t[2]} mẫu ngữ pháp, {t[3]} câu bài tập, {t[4]} chữ Hán, {t[5]} câu nghe, {t[6]} câu đọc")
    it = [f"HSK{cap} bài {so} (trong cấp {b}): {bt} câu" for cap, so, b, tv, np_, bt, ch, ng, dc in thong_ke if bt < 8]
    thieu_chu = [f"HSK{cap} bài {so} (trong cấp {b})" for cap, so, b, tv, np_, bt, ch, ng, dc in thong_ke if ch == 0]
    print("\nBài có ít hơn 8 câu bài tập:", it or "không có")
    print("Bài thiếu chữ Hán:", thieu_chu or "không có")
    print(f"\nCâu luyện ngữ pháp (nguPhap[].luyen) không đổi được sang câu chọn, đã bỏ: {SO_BO['luyen']}")
    print(f"\nCảnh báo ({len(canh_bao)}):")
    for c in canh_bao[:80]:
        print(" -", c)
    if len(canh_bao) > 80:
        print(f" ... và {len(canh_bao) - 80} cảnh báo nữa")


if __name__ == "__main__":
    main()
