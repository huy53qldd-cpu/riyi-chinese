# -*- coding: utf-8 -*-
"""
=============================================================================
NÉN ÂM THANH GIÁO TRÌNH CHO PHẦN 2 (quyết định 18.66, 18.67)
=============================================================================

Chỉ nén những file mà bài học đã dựng (public/du-lieu/co-ban/hsk1/bai-*.json)
thực sự dùng (trường "am"), không đưa cả thư mục âm thanh lên.

Thông số: MP3 mono, 24 kHz, 40 kbps (còn khoảng 42% dung lượng gốc 96 kbps).
Không hạ xuống 32 kbps vì bài phát âm cần phân biệt s / sh / x (năng lượng ở
dải tần cao, nén mạnh thì mờ).

ffmpeg lấy từ gói imageio-ffmpeg (pip install imageio-ffmpeg), không cài vào máy.

Cách chạy:  python cong-cu/nen-am-thanh-co-ban.py
=============================================================================
"""

import json
import os
import subprocess
from pathlib import Path

import imageio_ffmpeg

GOC = Path(__file__).resolve().parent.parent


def tim_nguon(cap):
    """{'01-1': mp3 sách giáo khoa, 'bt-01-1': mp3 sách bài tập} của MỘT cấp (Giao_trinh/HSK<cấp>).
    Cấp 4: quyển 下 đã đánh số bài thật (11-1…) nên mã không trùng với quyển 上."""
    ra = {}
    for r, _, fs in os.walk(GOC / "Giao_trinh" / f"HSK{cap}"):
        tien_to = "" if "课本" in r else "bt-" if "练习册" in r else None
        if tien_to is None:
            continue
        for f in fs:
            if f.endswith(".mp3"):
                ra[tien_to + f[:-4]] = Path(r) / f
    return ra


def ma_dung(bai):
    """Mọi mã âm thanh ("am") xuất hiện ở bất kỳ đâu trong bài."""
    if isinstance(bai, dict):
        for k, v in bai.items():
            if k == "am" and isinstance(v, str):
                yield v
            elif k == "am" and isinstance(v, list):  # cấp 4: nhiều file nghe
                yield from (x for x in v if isinstance(x, str))
            else:
                yield from ma_dung(v)
    elif isinstance(bai, list):
        for x in bai:
            yield from ma_dung(x)


def nen_cap(cap, ff):
    bai_dir = GOC / "public" / "du-lieu" / "co-ban" / f"hsk{cap}"
    ra_dir = bai_dir / "am"
    if not any(bai_dir.glob("bai-*.json")):
        return  # cấp chưa có bài nào
    nguon = tim_nguon(cap)
    can = sorted({m for f in bai_dir.glob("bai-*.json") for m in ma_dung(json.loads(f.read_text(encoding="utf-8")))})
    if not can and not ra_dir.exists():
        return  # cấp không có âm thanh sách (HSK 2): không tạo thư mục rỗng
    ra_dir.mkdir(parents=True, exist_ok=True)
    goc = sau = 0
    for m in can:
        ra = ra_dir / f"{m}.mp3"
        if not ra.exists():
            subprocess.run([ff, "-v", "error", "-y", "-i", str(nguon[m]), "-ac", "1", "-ar", "24000",
                            "-b:a", "40k", "-map_metadata", "-1", str(ra)], check=True)
        goc += nguon[m].stat().st_size
        sau += ra.stat().st_size
    # Xoá file không còn bài nào dùng
    for f in ra_dir.glob("*.mp3"):
        if f.stem not in can:
            f.unlink()
    print(f"HSK {cap}: {len(can)} file: {goc / 1e6:.1f} MB -> {sau / 1e6:.1f} MB")


def main():
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    for cap in (1, 2, 3, 4):
        nen_cap(cap, ff)


if __name__ == "__main__":
    main()
