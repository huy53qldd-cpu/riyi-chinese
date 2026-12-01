# -*- coding: utf-8 -*-
"""
Công cụ BÙ ÂM THANH TỪ VỰNG còn thiếu (quyết định 18.98).

Thứ tự ưu tiên cho mỗi từ chưa có file tiếng:
  1. Ghi âm thật cả từ trong bộ audio-cmn 64k/hsk (giọng Chen Wang). Cần mạng; mạng hỏng thì bỏ qua.
  2. GHÉP từ ghi âm từng âm tiết cùng giọng (public/am-thanh/am-tiet/): cắt khoảng lặng, nối sát,
     đọc theo biến điệu (3-3 → 2-3, 一, 不). Thanh nhẹ: đọc nhanh và nhỏ hơn.
Không ghép được (âm cuốn lưỡi 儿, âm tiết không có file) thì để trong "thieu", app ẩn nút loa.

Cập nhật public/am-thanh/tu/danh-sach.json: coFile (mọi từ có file), ghep (từ có file GHÉP), thieu.

CÁCH CHẠY:  npm run ghep-am-tu        (chạy lại nhiều lần không sao, file đã có thì bỏ qua)
"""

import json
import re
import subprocess
import unicodedata
import urllib.parse
from concurrent.futures import ThreadPoolExecutor
from importlib import util
from pathlib import Path

import imageio_ffmpeg

GOC = Path(__file__).resolve().parent.parent
RA = GOC / "public" / "am-thanh" / "tu"
AM = GOC / "public" / "am-thanh" / "am-tiet"
DU_LIEU = GOC / "public" / "du-lieu"
FF = imageio_ffmpeg.get_ffmpeg_exe()

# Dùng lại hàm tải của tai-am-tu.py (tên file có dấu gạch nên nạp bằng đường dẫn)
_spec = util.spec_from_file_location("tai_am_tu", GOC / "cong-cu" / "tai-am-tu.py")
tai_am_tu = util.module_from_spec(_spec)
_spec.loader.exec_module(tai_am_tu)

HAN = re.compile(r"^[一-鿿]{1,4}$")
THANH = {"̄": 1, "́": 2, "̌": 3, "̀": 4}
CAT = (
    "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.01,areverse,"
    "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.01,areverse"
)


def cac_tu():
    """{từ: [pinyin từng chữ]} gom từ danh sách HSK trước (chuẩn nhất), rồi dữ liệu bài học."""
    ra = {}

    def duyet(x):
        if isinstance(x, dict):
            tu = x.get("tu") if isinstance(x.get("tu"), str) else x.get("trung")
            py = x.get("pinyin")
            if isinstance(tu, str) and isinstance(py, list) and HAN.match(tu) and len(py) == len(tu):
                ra.setdefault(tu, py)
            for v in x.values():
                duyet(v)
        elif isinstance(x, list):
            for v in x:
                duyet(v)

    tep = sorted(DU_LIEU.glob("tu-vung-hsk*.json"))
    tep += sorted((DU_LIEU / "co-ban").glob("hsk*/bai-*.json"))
    tep += sorted((DU_LIEU / "hoc-ngay").glob("**/*.json"))
    for f in tep:
        duyet(json.loads(f.read_text(encoding="utf-8")))
    return ra


def tach_am(p):
    """'nǚ' → ('nv', 3); không có dấu thanh → thanh 5 (nhẹ)."""
    thanh, chu = 5, ""
    for c in unicodedata.normalize("NFD", p.strip().lower()):
        if c in THANH:
            thanh = THANH[c]
        elif c == "̈":
            chu = chu[:-1] + "v"
        elif "a" <= c <= "z":
            chu += c
    return chu, thanh


def cach_doc(tu, py):
    """Danh sách (tên file âm tiết, có phải thanh nhẹ) theo cách ĐỌC, hoặc None nếu không ghép được."""
    am = [tach_am(p) for p in py]
    if any(not chu for chu, _ in am) or (len(tu) > 1 and tu.endswith("儿") and am[-1][0] == "r"):
        return None
    goc = [t for _, t in am]
    doc = list(goc)
    for i in range(len(am) - 1):
        sau = goc[i + 1]
        if tu[i] == "一" and goc[i] == 1:
            la_so = (i > 0 and tu[i - 1] in "第十百千") or tu[i + 1] in "月号一二三四五六七八九"
            if not la_so:
                doc[i] = 2 if sau in (4, 5) else 4
        elif tu[i] == "不" and goc[i] == 4 and sau == 4:
            doc[i] = 2
        elif goc[i] == 3 and sau == 3:
            doc[i] = 2
    ra = []
    for i, (chu, _) in enumerate(am):
        t = doc[i]
        if t == 5:
            # Không có file thanh nhẹ: mượn thanh gần cao độ nhất (sau thanh 3 thì cao, còn lại thì xuống)
            truoc = doc[i - 1] if i > 0 else 0
            thu_tu = (1, 4, 2, 3) if truoc == 3 else (4, 1, 2, 3)
            ten = next((f"{chu}{n}" for n in thu_tu if (AM / f"{chu}{n}.mp3").exists()), None)
            nhe = True
        else:
            ten = f"{chu}{t}" if (AM / f"{chu}{t}.mp3").exists() else None
            nhe = False
        if not ten:
            return None
        ra.append((ten, nhe))
    return ra


def ghep(tu, doc):
    vao, loc = [], []
    for i, (ten, nhe) in enumerate(doc):
        vao += ["-i", str(AM / f"{ten}.mp3")]
        them = ",atempo=1.5,volume=0.7" if nhe else ""
        loc.append(f"[{i}:a]{CAT},aresample=44100{them}[a{i}]")
    cuoi = "a0"
    for i in range(1, len(doc)):
        loc.append(f"[{cuoi}][a{i}]acrossfade=d=0.04:c1=tri:c2=tri[m{i}]")
        cuoi = f"m{i}"
    dich = RA / f"{tu}.mp3"
    lenh = [FF, "-y", "-loglevel", "error", *vao, "-filter_complex", ";".join(loc),
            "-map", f"[{cuoi}]", "-b:a", "64k", str(dich)]
    kq = subprocess.run(lenh, capture_output=True)
    if kq.returncode != 0 or not dich.exists() or dich.stat().st_size < 1500:
        dich.unlink(missing_ok=True)
        return False
    return True


def tai_ghi_am_that(thieu):
    """Tải ghi âm thật cho những từ bộ audio-cmn có. Trả về tập từ đã tải."""
    try:
        cay = json.loads(tai_am_tu.tai_ve(tai_am_tu.CAY))
        co_san = {
            x["path"][len(tai_am_tu.THU_MUC) + 4:-4]: x["path"]
            for x in cay["tree"]
            if x["path"].startswith(tai_am_tu.THU_MUC + "cmn-") and x["path"].endswith(".mp3")
        }
    except Exception as e:  # mạng chặn hoặc GitHub giới hạn: vẫn ghép được
        print(f"Không xem được danh mục ghi âm thật ({type(e).__name__}), chỉ ghép.")
        return set()
    da = set()
    for tu in thieu:
        if tu in co_san:
            try:
                (RA / f"{tu}.mp3").write_bytes(
                    tai_am_tu.tai_ve(tai_am_tu.GOC + urllib.parse.quote(co_san[tu])))
                da.add(tu)
            except Exception:
                print(f"  tải hỏng: {tu}")
    return da


def main():
    tep_ds = RA / "danh-sach.json"
    ds = json.loads(tep_ds.read_text(encoding="utf-8"))
    co = {t for t in ds.get("coFile", []) if (RA / f"{t}.mp3").exists()}
    da_ghep = set(ds.get("ghep", [])) & co
    tu_py = cac_tu()
    can = [t for t in tu_py if t not in co]
    print(f"Tổng {len(tu_py)} từ trong app, thiếu tiếng {len(can)}")

    that = tai_ghi_am_that(can)
    co |= that
    can = [t for t in can if t not in that]

    viec = {t: cach_doc(t, tu_py[t]) for t in can}
    lam = [(t, d) for t, d in viec.items() if d]
    with ThreadPoolExecutor(max_workers=6) as nhom:
        ket = list(nhom.map(lambda x: (x[0], ghep(*x)), lam))
    moi = {t for t, ok in ket if ok}
    co |= moi
    da_ghep |= moi

    thieu = sorted((set(ds.get("thieu", [])) | set(tu_py)) - co)
    tep_ds.write_text(
        json.dumps({
            "nguon": ds.get("nguon", ""),
            "ghiChu": "coFile: các từ CÓ file tiếng. ghep: file do app ghép từ ghi âm từng âm tiết cùng "
                      "giọng (audio-cmn, CC BY-SA, đã chỉnh sửa). thieu: chưa có tiếng, app ẩn nút loa.",
            "coFile": sorted(co),
            "ghep": sorted(da_ghep),
            "thieu": thieu,
        }, ensure_ascii=False, indent=0) + "\n",
        encoding="utf-8",
    )
    khong = sorted(t for t in can if t not in moi)
    print(f"Ghi âm thật tải thêm: {len(that)}; ghép mới: {len(moi)}; vẫn thiếu trong dữ liệu app: {len(khong)}")
    print("Vẫn thiếu:", " ".join(khong[:80]))


if __name__ == "__main__":
    main()
