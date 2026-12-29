#!/usr/bin/env python3
"""dem-rieng.py — BT6 E6 (AC-6): bộ đếm lượt viết riêng, không dùng mã Node nào của vòng ngoài bản khai mục.

  python3 -I dem-rieng.py <muc.json> <giây epoch lúc đếm>   →  JSON {"<tên ngắn>": {"dong": n, "ok": n, "failed": n, "incomplete": n, "open": n}}

muc.json: [{"ten", "job", "steps", "oldSteps", "shortForms", "log"}]; job và bước có thể là "sha256:<hex>". Chỉ in tên ngắn và số đếm.
"""
import datetime
import hashlib
import json
import sys

HAI_GIO = 7200
bo_nho = {}


def la(chu, khai):
    if not khai.startswith("sha256:"):
        return chu == khai
    if chu not in bo_nho:
        bo_nho[chu] = "sha256:" + hashlib.sha256(chu.encode()).hexdigest()
    return bo_nho[chu] == khai


def doc(muc):
    """Mỗi dòng ghim của mục → (vị trí bước trong khai báo hay None, mã, giây bắt đầu, giây kết thúc)."""
    for tho in open(muc["log"], "rb").read().split(b"\n")[:-1]:
        if not tho.startswith(b"JOB STEP ["):
            continue
        ten, _, con = tho.decode("utf8", "replace")[len("JOB STEP ["):].partition("] ")
        if not la(ten, muc["job"]):
            continue
        o = con.split(" ")
        # bước <tên> mã <n> giây <s> nhanh <c> [luc <ISO>]
        if len(o) not in (8, 10) or [o[0], o[2], o[4], o[6]] != ["bước", "mã", "giây", "nhanh"]:
            raise SystemExit(f"{muc['ten']}: có dòng lệch khuôn")
        vi = next((i for i, b in enumerate(muc["steps"]) if la(o[1], b)), None)
        ket = datetime.datetime.fromisoformat(o[9].replace("Z", "+00:00")).timestamp() if len(o) == 10 else None
        yield vi, int(o[3]), ket and ket - int(o[5]), ket


def dem(muc, luc):
    n = len(muc["steps"])
    vi_tri = {b: i for i, b in enumerate(muc["steps"])}
    ngan = [[vi_tri[b] for b in d] for d in muc.get("shortForms") or []]
    cu = [vi_tri[b] for b in muc["oldSteps"]] if muc.get("oldSteps") else None
    moi = set(range(n)) - set(cu) if cu else set()
    luot, da_thay_moi, so_dong = [], False, 0
    for vi, ma, bat, ket in doc(muc):
        so_dong += 1
        l = luot[-1] if luot else None
        dinh = max((v for v in l["day"] if v is not None), default=None) if l else None
        nghi = l is not None and l["ket"] is not None and bat is not None and bat - l["ket"] > HAI_GIO
        if l is None or nghi or (vi is not None and dinh is not None and vi <= dinh):
            l = {"day": [], "hong": False, "ket": None, "muon": None}
            luot.append(l)
        da_thay_moi = da_thay_moi or vi in moi
        l["day"].append(vi)
        l["hong"] = l["hong"] or ma != 0
        l["ket"] = ket
        l["muon"] = max(filter(None, (l["muon"], ket)), default=None)
        l["chuoi_cu"] = not da_thay_moi
    ra = {"dong": so_dong, "ok": 0, "failed": 0, "incomplete": 0, "open": 0}
    for i, l in enumerate(luot):
        du = len({v for v in l["day"] if v is not None}) >= n
        if l["hong"]:
            tt = "failed"
        elif du:
            tt = "ok"
        elif i == len(luot) - 1 and (l["muon"] is None or luc - l["muon"] <= HAI_GIO):
            tt = "open"
        elif l["day"] in ngan or (cu is not None and l["chuoi_cu"] and l["day"] == cu):
            tt = "ok"
        else:
            tt = "incomplete"
        ra[tt] += 1
    return ra


print(json.dumps({m["ten"]: dem(m, float(sys.argv[2])) for m in json.load(open(sys.argv[1]))}, ensure_ascii=False))
