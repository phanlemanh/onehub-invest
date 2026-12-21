#!/usr/bin/env python3
"""phat-lai-14-ngay.py — đếm số issue mà danh sách job và ngưỡng của VH5 sẽ mở nếu áp cho 08–21/12/2026 (giờ UTC trong log).
Chỉ ĐỌC nhật ký ở máy thu; không nối DB, không ghi gì. In số đếm và giờ, không in dòng nhật ký.
  python3 _acceptance/don-bao-dong-gia/do/phat-lai-14-ngay.py [thư mục nhật ký]
Giới hạn: launchd chỉ giữ dòng «exited due to» khoảng 16 giờ nên kết cục cũ phải đọc từ nhật ký của từng job."""
import re, sys
L = (sys.argv[1] if len(sys.argv) > 1 else '/Users/manhphan/dev/onehub-invest/pipeline/logs').rstrip('/') + '/'
TU, DEN = '2026-12-08', '2026-12-21'
doc = lambda f: open(L + f, errors='replace')
trong = lambda d: bool(d) and TU <= d[:10] <= DEN

def cloud():
    ra, cur, gio = [], None, None
    for l in doc('cloud-sync.log'):
        if re.match(r'JOB STEP \[cloud-sync\] bước ha-bung-het-han |bước phụ: chạy lúc ', l):
            if cur: ra.append(cur)
            cur = {'d': gio, 'do': set(), 'ket': False, 'dl': False}
        if not cur: continue
        m = re.match(r'sync bắt đầu (\S+)', l)
        if m: gio = cur['d'] = m.group(1)
        m = re.match(r'JOB STEP \[cloud-sync\] bước (\S+) mã (\d+)', l)
        if m:
            cur['ket'] |= m.group(1) == 'sync-cloud'
            if m.group(2) != '0': cur['do'].add(m.group(1))
        cur['dl'] |= 'deadlock detected' in l
    return [(r['d'], bool(r['do']) or not r['ket'], r['dl'] and bool(r['do'])) for r in ra if trong(r['d'])]

def s03_nhanh():
    ra, d, hong, dl = [], None, False, False
    for l in doc('s03-nap-15phut.log'):
        m = re.search(r'__(2026-\d\d-\d\dT\d{4})', l)
        if m: d = m.group(1)
        hong |= l.startswith('JOB FAIL [zalo-import-daily]'); dl |= 'deadlock detected' in l
        if '❌ nạp fail' in l or 'lượt nhanh: bỏ đọc gộp' in l:
            do = hong or '❌ nạp fail' in l
            if trong(d): ra.append((d, do, dl and do))
            hong = dl = False
    return ra

def ket_luot(tep, bo_qua=()):
    ra = []
    for l in doc(tep):
        m = re.match(r'(2026-\S+) \[.*wrapper\] kết thúc lượt · mã (\d+)', l)
        if m and trong(m.group(1)) and int(m.group(2)) not in bo_qua: ra.append((m.group(1), m.group(2) != '0', False))
    return ra

def dem_dem():
    ra, d, hong = [], None, False
    for l in doc('zalo-import.log'):
        m = re.search(r'__(2026-\d\d-\d\dT\d{4})', l)
        if m: d = m.group(1)
        hong |= l.startswith('JOB FAIL [zalo-import-daily]') and 'bước enrich-run' not in l  # enrich in JOB FAIL sau JOB STEP: đã tính ở dòng STEP
        if re.match(r'JOB STEP \[zalo-import-daily\] bước enrich-run ', l):
            nxt = hong or ' mã 0 ' not in l
            if trong(d): ra.append((d, nxt, False))
            hong = False
    return ra

def thu_duoi():
    ra, d = [], None
    for l in doc('thu-duoi-s06.log'):
        m = re.match(r'(20\d\d-\d\d-\d\dT\S+)', l)
        if m: d = m.group(1)
        if '❌ vong-doi' in l: ra.append((d, True, False))
        elif 'ket thuc · ma ' in l: ra.append((d, 'ma 0' not in l, False))
    return [x for x in ra if trong(x[0])]

def chuoi(ds):
    ra, n = [], []
    for x in ds:
        if x[1]: n.append(x)
        elif n: ra.append(n); n = []
    return ra + ([n] if n else [])

def issue(ds, nguong): return [c for c in chuoi(ds) if len(c) >= nguong or any(x[2] for x in c)]

BANG = [('cloud-sync', cloud(), 2), ('s03-nap-15phut', s03_nhanh(), 2), ('thu-duoi-s06', thu_duoi(), 6), ('zalo-import', dem_dem(), 1),
        ('s09-danh-ba', ket_luot('s09-danh-ba.log'), 1), ('s10-bang-hang', ket_luot('s10-bang-hang.log'), 1),
        ('s16-thuoc-tinh', ket_luot('s16-thuoc-tinh.log', (40,)), 1), ('thu-so-s06', ket_luot('thu-so-s06.log', (2,)), 1)]
tong = 0
for ten, ds, n in BANG:
    i = issue(ds, n); tong += len(i)
    print(f"{ten}: {len(ds)} lượt, đỏ {sum(x[1] for x in ds)}, deadlock {sum(x[2] for x in ds)} | issue ngưỡng {n}: {len(i)} | ngưỡng 1/2/3/4: {'/'.join(str(len(issue(ds, k))) for k in (1, 2, 3, 4))}")
    for c in i: print(f"    {c[0][0]} · {len(c)} lượt liền{' · deadlock' if any(x[2] for x in c) else ''}")
print('tổng issue 14 ngày:', tong)
