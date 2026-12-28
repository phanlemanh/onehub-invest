#!/usr/bin/env python3
"""dem-rieng.py <thư mục snapshot> <log> — BT7, phép đo E4: đếm lại từ đầu, KHÔNG dùng dòng mã nào của pipeline/hang-viec.

Cách đếm khác hẳn bộ phát lại: không chạy nhịp, không có luật chờ. Đi từ log: mỗi lượt của lệnh cũ, thứ tự nạp đúng là các bản lượt ấy thu ra,
xếp theo dòng liệt vùng; năm bước chế biến lấy từ các lời gọi job_run trong tệp bọc. Đợt không có trong log: chỉ có vùng khác vùng đầu là bỏ qua,
có vùng đầu là thu tay. In một dòng JSON, chỉ số đếm.
"""
import hashlib
import json
import pathlib
import re
import sys
from collections import Counter, defaultdict

LOAI = "cc116ab87e8d8f223b812c1619e8d2d28ebbf7d0b94f0e5d123e20c8192c3047"


def cua_s06(ten: str) -> bool:
    phan = ten.split("__")
    return len(phan) == 3 and hashlib.sha256(phan[1].encode()).hexdigest() == LOAI


def main(goc: str, tep_log: str) -> dict:
    dot = defaultdict(set)
    n = 0
    for m in pathlib.Path(goc).glob("*/*/manifest.json"):
        if cua_s06(m.parent.name):
            dot[json.loads(m.read_text())["startedAt"]].add(m.parent.name)
            n += 1

    kho = pathlib.Path(__file__).resolve().parents[3]
    chu_log = pathlib.Path(tep_log).read_text(errors="replace")
    ten_viec = set(re.findall(r"^JOB STEP \[([^\]]+)\]", chu_log, re.M))
    boc = [t for t in (p.read_text() for p in (kho / "scripts").glob("*.sh")) if any(f"\njob_run {v} " in t for v in ten_viec)]
    if len(boc) != 1:
        sys.exit("dem-rieng: không tìm thấy đúng một tệp bọc")
    buoc_dung = re.findall(r"^job_run \S+ (\S+)", boc[0], re.M)

    luot = []
    for khuc in re.split(r"^regions \(source_groups\): ", chu_log, flags=re.M)[1:]:
        dau, _, than = khuc.partition("\n")
        luot.append((
            dau.split(", "),
            [x for x in re.findall(r"→ (\S+)$", than, re.M) if cua_s06(x)],
            [x for x in re.findall(r"^manifest ok: (\S+)", than, re.M) if cua_s06(x)],
            re.findall(r"^JOB STEP \[[^\]]+\] bước (\S+)", than, re.M),
        ))

    d = Counter()
    trong_log = set()
    for vung, thu, nap, buoc in luot:
        trong_log.update(thu)
        dung = sorted(thu, key=lambda x: vung.index(x.split("__")[0]))
        if nap == dung and nap:
            d["loadMatch"] += 1
        elif not nap and not buoc:
            d["loadFailed"] += 1
        else:
            d["unclear"] += 1
        if buoc:
            d["stepRuns"] += 1
            d["stepMatch"] += nap == dung and buoc == buoc_dung
    vung_dau = {v[0] for v, *_ in luot}
    for ds in dot.values():
        if ds & trong_log:
            continue
        d["outOfSchedule" if any(x.split("__")[0] in vung_dau for x in ds) else "skipped"] += 1
    khoa = ["loadMatch", "loadFailed", "stepRuns", "stepMatch", "unclear", "outOfSchedule", "skipped"]
    return {
        "snapshots": n, "batches": len(dot), "runs": len(luot),
        "runsByRegions": {str(k): v for k, v in sorted(Counter(len(v) for v, *_ in luot).items())},
        **{k: int(d[k]) for k in khoa},
    }


if __name__ == "__main__":
    print(json.dumps(main(*sys.argv[1:3]), ensure_ascii=False))
