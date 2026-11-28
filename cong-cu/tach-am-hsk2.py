# -*- coding: utf-8 -*-
"""
=============================================================================
TÁCH FILE NGHE HSK 2 (新HSK教程2) THÀNH TỪNG ĐOẠN BÀI KHOÁ (quyết định 18.83)
=============================================================================

File nghe gốc là MỘT file dài (Giao_trinh/HSK2/am-goc/hsk2-full.mp3). Whisper
chép lời kèm mốc thời gian (JSON [[bắt đầu, kết thúc, lời], ...]). Công cụ này:
  1. Đọc từng bài nguồn cong-cu/co-ban/nguon/hsk2-bai-XX.json.
  2. Với mỗi bài khoá có trường "am" (ví dụ "01-1"), tìm trong lời chép đoạn
     khớp CÂU ĐẦU và CÂU CUỐI của bài khoá (so khớp mờ theo chữ Hán, vì Whisper
     có thể nghe sai vài chữ), tìm tuần tự từ sau đoạn trước.
  3. Cắt đoạn đó ra Giao_trinh/HSK2/课本/<mã>.mp3 (giữ chất lượng gốc; công cụ
     nen-am-thanh-co-ban.py sẽ nén khi triển khai).

Cách chạy:  python cong-cu/tach-am-hsk2.py <file lời chép Whisper .json> [bài ...]
Thư mục Giao_trinh/ không lên GitHub (bản quyền).
=============================================================================
"""

import json
import re
import subprocess
import sys
from difflib import SequenceMatcher
from pathlib import Path

import imageio_ffmpeg

GOC = Path(__file__).resolve().parent.parent
NGUON = GOC / "cong-cu" / "co-ban" / "nguon"
AM_GOC = GOC / "Giao_trinh" / "HSK2" / "am-goc" / "hsk2-full.mp3"
RA = GOC / "Giao_trinh" / "HSK2" / "课本"
HAN = re.compile(r"[一-鿿0-9]")
NGUONG = 0.55  # độ giống tối thiểu để coi là khớp
# Đoạn Whisper chép sai hẳn (ra chữ "ảo" ở chỗ có tiếng): cắt theo mốc đo tay bằng khoảng lặng (giây)
CAT_TAY = {"15-1": (2557.8, 2596.5)}


def chu(s):
    """Chỉ giữ chữ Hán và chữ số để so khớp."""
    return "".join(HAN.findall(s))


def giong(a, b):
    return SequenceMatcher(None, a, b).ratio()


def tim(seg, cau, tu, som=False, tu_moi=()):
    """Tìm đoạn (hoặc ghép 1–3 đoạn liền nhau) khớp câu nhất, bắt đầu từ chỉ số tu.
    som=True (câu ĐẦU bài khoá): nếu đoạn ngay trước giống phần đầu câu thì lùi thêm một đoạn,
    để không cắt mất tiếng gọi đầu câu (喂，一飞 Whisper nghe thành 喂依妃, tách riêng).
    Trả về (điểm, chỉ số đầu, chỉ số cuối)."""
    muc = chu(cau)
    tot = (0, None, None)
    for i in range(tu, len(seg)):
        ghep = ""
        for j in range(i, min(i + 3, len(seg))):
            ghep += chu(seg[j][2])
            d = giong(muc, ghep)
            if d > tot[0]:
                tot = (d, i, j)
        # Đã khớp tốt thì chỉ xét thêm vài đoạn kế tiếp (có thể khớp sát hơn), rồi dừng:
        # cần lần xuất hiện ĐẦU TIÊN sau vị trí tu, không phải lần đọc lại phía sau
        if tot[0] >= 0.85 and i >= tot[1] + 2:
            break
    if som and tot[1]:
        # Đoạn ngay trước giống phần đầu câu (喂依妃 ~ 喂一飞) thì đó là đầu câu bị Whisper tách ra
        truoc = chu(seg[tot[1] - 1][2])
        # (trừ khi đoạn đó chính là một từ mới đang được đọc, vd 快要 trước câu 快要开学了)
        if truoc and truoc not in tu_moi and giong(truoc, muc[: len(truoc)]) >= 0.3:
            return (tot[0], tot[1] - 1, tot[2])
    return tot


def khoang_lang(ff):
    """[(bắt đầu, kết thúc)] các khoảng lặng >= 0,4 giây (ffmpeg silencedetect).
    Mốc thời gian của Whisper hay lệch ở đầu/cuối đoạn; cắt theo khoảng lặng thì chuẩn hơn."""
    kq = subprocess.run([ff, "-hide_banner", "-i", str(AM_GOC), "-af", "silencedetect=noise=-35dB:d=0.4",
                         "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="ignore").stderr
    dau = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", kq)]
    cuoi = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", kq)]
    return list(zip(dau, cuoi))


def main():
    seg = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    chon = {int(x) for x in sys.argv[2:]}
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    lang = khoang_lang(ff)
    RA.mkdir(parents=True, exist_ok=True)
    vi_tri = 0
    for f in sorted(NGUON.glob("hsk2-bai-*.json")):
        bai = json.loads(f.read_text(encoding="utf-8"))
        if chon and bai["bai"] not in chon:
            continue
        tu_moi = {chu(t[0]) for h in bai["hoiThoai"] for t in h["tuMoi"]}
        for h in bai["hoiThoai"]:
            if not h.get("am"):
                continue
            if h["am"] in CAT_TAY:
                dau, cuoi = CAT_TAY[h["am"]]
                subprocess.run([ff, "-v", "error", "-y", "-ss", f"{dau:.2f}", "-to", f"{cuoi:.2f}", "-i", str(AM_GOC),
                                "-c:a", "libmp3lame", "-q:a", "2", str(RA / f"{h['am']}.mp3")], check=True)
                print(f"{h['am']}: {dau:7.1f}–{cuoi:7.1f}s (cắt tay)")
                continue
            cau = [c[1] for c in h["cau"]]
            d1, i1, _ = tim(seg, cau[0], vi_tri, som=True, tu_moi=tu_moi)
            if d1 < NGUONG:
                print(f"KHÔNG THẤY câu đầu {h['am']}: {cau[0]} (giống nhất {d1:.2f})")
                continue
            d2, _, j2 = tim(seg, cau[-1], i1)
            if d2 < NGUONG:
                print(f"KHÔNG THẤY câu cuối {h['am']}: {cau[-1]} (giống nhất {d2:.2f})")
                continue
            # Đầu: khoảng lặng cuối cùng kết thúc bên trong đoạn đầu (trước khi có tiếng nói)
            a, b = seg[i1][0], seg[i1][1]
            kt = [e for s0, e in lang if a - 0.5 <= e < b - 0.8 and e - s0 >= 1.0]  # khoảng ngắt giữa câu ngắn hơn 1 giây
            dau = max(0.0, (kt[-1] if kt else a) - 0.3)
            # Cuối: khoảng lặng đầu tiên bắt đầu sau khi câu cuối bắt đầu nói
            a, b = seg[j2][0], seg[j2][1]
            # (ưu tiên khoảng lặng sát mốc kết thúc của Whisper: câu cuối có thể có chỗ ngắt giữa câu)
            bd = [s0 for s0, e in lang if b - 1.2 <= s0 <= b + 1.5 and e - s0 >= 0.8] or                  [s0 for s0, e in lang if a + 0.5 < s0 <= b + 1.5 and e - s0 >= 0.8][-1:]
            cuoi = (bd[0] if bd else b) + 0.4
            ra = RA / f"{h['am']}.mp3"
            subprocess.run([ff, "-v", "error", "-y", "-ss", f"{dau:.2f}", "-to", f"{cuoi:.2f}", "-i", str(AM_GOC),
                            "-c:a", "libmp3lame", "-q:a", "2", str(ra)], check=True)
            print(f"{h['am']}: {dau:7.1f}–{cuoi:7.1f}s ({cuoi - dau:5.1f}s) khớp đầu {d1:.2f}, cuối {d2:.2f}")
            vi_tri = j2 + 1


if __name__ == "__main__":
    main()
