#!/usr/bin/env python3
"""dem-rieng.py — BT35 E4 (AC-4): bộ đếm viết riêng, không dùng mã Node nào ngoài bản khai mục. Đọc chữ nhật ký, tự tách lượt, rồi nói lượt nào
đang «Xong» được phép thôi «Xong» khi khai giả thêm một bước cuối.

  python3 -I dem-rieng.py <muc.json>   →  JSON {"<tên ngắn>": {"xong": n, "moiNhat": [mã lượt], "hon1Doi": [mã lượt]}}

muc.json: [{"ten", "job", "steps", "oldSteps", "shortForms", "dauKet", "log", "luc"}], `luc` là giờ nạp (giây epoch); job và bước có thể là
"sha256:<hex>". `moiNhat`: lượt cuối của mục, trọn chuỗi hôm nay, chưa quá 100 phút. `hon1Doi`: lượt xong theo `oldSteps` của hôm nay.
"""
import datetime
import hashlib
import json
import sys

bo_nho = {}


def la(chu, khai):
    if not khai.startswith("sha256:"):
        return chu == khai
    if chu not in bo_nho:
        bo_nho[chu] = "sha256:" + hashlib.sha256(chu.encode()).hexdigest()
    return bo_nho[chu] == khai


def doc(muc):
    """Mỗi dòng ghim → (vị trí byte, vị trí bước trong khai báo hay None, mã, giây bắt đầu, giây kết thúc, dòng kế là dấu bỏ phần còn lại)."""
    cac = open(muc["log"], "rb").read().split(b"\n")[:-1]
    dau = (muc.get("dauKet") or "\0").encode()
    vi_byte = 0
    for k, tho in enumerate(cac):
        tai, vi_byte = vi_byte, vi_byte + len(tho) + 1
        if not tho.startswith(b"JOB STEP ["):
            continue
        ten, _, con = tho.decode("utf8", "replace")[len("JOB STEP ["):].partition("] ")
        if not la(ten, muc["job"]):
            continue
        o = con.split(" ")
        if len(o) not in (8, 10) or [o[0], o[2], o[4], o[6]] != ["bước", "mã", "giây", "nhanh"]:
            raise SystemExit(f"{muc['ten']}: có dòng lệch khuôn")
        vi = next((i for i, b in enumerate(muc["steps"]) if la(o[1], b)), None)
        ket = int(datetime.datetime.fromisoformat(o[9].replace("Z", "+00:00")).timestamp()) if len(o) == 10 else None
        ke = cac[k + 1] if k + 1 < len(cac) else b""
        yield tai, vi, int(o[3]), None if ket is None else ket - int(o[5]), ket, ke.startswith(dau) and ke.endswith(", bỏ trong lượt này".encode())


def dem(muc):
    n = len(muc["steps"])
    vi_tri = {b: i for i, b in enumerate(muc["steps"])}
    ngan = [[vi_tri[b] for b in d] for d in muc.get("shortForms") or []]
    cu = [vi_tri[b] for b in muc["oldSteps"]] if muc.get("oldSteps") else None
    moi = set(range(n)) - set(cu) if cu else set()
    luot, khoa_da_dung, da_thay_moi = [], {}, False
    for tai, vi, ma, bat, ket, bo in doc(muc):
        l = luot[-1] if luot else None
        dinh = max(l["day"], default=None) if l else None
        nghi = l is not None and l["ket"] is not None and bat is not None and bat - l["ket"] > 7200
        if l is None or nghi or (vi is not None and dinh is not None and vi <= dinh):
            goc = f"log:{tai}" if bat is None else datetime.datetime.fromtimestamp(bat, datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
            khoa_da_dung[goc] = lan = khoa_da_dung.get(goc, 0) + 1
            l = {"khoa": goc if lan == 1 else f"{goc}#{lan}", "day": [], "hong": False}
            luot.append(l)
        da_thay_moi = da_thay_moi or vi in moi
        if vi is not None:
            l["day"].append(vi)
        l["hong"] = l["hong"] or ma != 0
        l.update(ket=ket, bo=bo, truoc_moi=not da_thay_moi)
    du = list(range(n))
    ra = {"xong": 0, "moiNhat": [], "hon1Doi": []}
    for i, l in enumerate(luot):
        if l["hong"]:
            continue
        theo_cu = cu is not None and l["truoc_moi"] and l["day"] == cu
        dai_hon = any(len(d) > len(l["day"]) and d[: len(l["day"])] == l["day"] for d in [du, *ngan])
        if not (l["day"] == du or (l["day"] in ngan and (l["bo"] or not dai_hon)) or theo_cu):
            continue
        ra["xong"] += 1
        if theo_cu:
            ra["hon1Doi"].append(l["khoa"])
        elif l["day"] == du and i == len(luot) - 1 and (l["ket"] is None or muc["luc"] - l["ket"] < 6000):
            ra["moiNhat"].append(l["khoa"])
    return ra


print(json.dumps({m["ten"]: dem(m) for m in json.load(open(sys.argv[1]))}, ensure_ascii=False))
