#!/usr/bin/env python3
"""phat-lai-14-ngay.py — đếm số issue mà danh sách job và ngưỡng của VH5 sẽ mở nếu áp cho 08–21/12/2026 (giờ UTC trong log).
Chỉ ĐỌC nhật ký ở máy thu; không nối DB, không ghi gì. In số đếm và giờ, không in dòng nhật ký.
  python3 _acceptance/don-bao-dong-gia/do/phat-lai-14-ngay.py [thư mục nhật ký] [--xuat <thư mục>] [--kiem-fixture [<thư mục>]]
--xuat ghi <thư mục>/chuoi-luot.json: từng lượt (bd, kt, ma, dl; cloud-sync thêm maSync, giaySync) của 8 job và job nạp S05 (chỉ cho
đối chứng E9), tên job theo bảng VH5, không chữ nhật ký. --kiem-fixture kiểm tệp ấy (mặc định ../fixtures), thoát 1 gọi tên job khi lệch.
Đầu ra khi không có cờ không đổi.
Giới hạn: launchd chỉ giữ dòng «exited due to» khoảng 16 giờ nên kết cục cũ phải đọc từ nhật ký của từng job."""
import re, sys, json, os, hashlib
from datetime import datetime, timedelta, timezone
_a = sys.argv[1:]
_co = lambda c: c in _a
def _gia(c, md=None):
    if c not in _a: return md
    i = _a.index(c)
    return _a[i + 1] if i + 1 < len(_a) and not _a[i + 1].startswith('--') else md
XUAT = _gia('--xuat')
KIEM = _gia('--kiem-fixture', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fixtures')) if _co('--kiem-fixture') else None
_vi = [x for i, x in enumerate(_a) if not x.startswith('--') and (i == 0 or _a[i - 1] not in ('--xuat', '--kiem-fixture'))]
L = (_vi[0] if _vi else '/Users/manhphan/dev/onehub-invest/pipeline/logs').rstrip('/') + '/'
GIAU = {}  # tên job VH5 → danh sách lượt đầy đủ (chỉ dùng khi --xuat)
def _iso(s):
    """Giờ trong nhật ký → ISO UTC có Z. Nhận ISO có Z/+0700 và mã snapshot YYYY-MM-DDTHHMM[SS…] (UTC)."""
    m = re.match(r'(\d{4}-\d\d-\d\d)T(\d\d)(\d\d)(\d\d)?\d*$', s)
    if m: return f"{m.group(1)}T{m.group(2)}:{m.group(3)}:{m.group(4) or '00'}.000Z"
    t = datetime.fromisoformat(s.replace('Z', '+00:00').replace('+0700', '+07:00'))
    return t.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.') + f"{t.microsecond // 1000:03d}Z"
_dt = lambda s: datetime.fromisoformat(s.replace('Z', '+00:00'))
_ra = lambda t: t.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.') + f"{t.microsecond // 1000:03d}Z"
TU, DEN = '2026-12-08', '2026-12-21'
doc = lambda f: open(L + f, errors='replace')
trong = lambda d: bool(d) and TU <= d[:10] <= DEN

def cloud():
    ra, cur, gio = [], None, None
    giau = []
    for l in doc('cloud-sync.log'):
        if re.match(r'JOB STEP \[cloud-sync\] bước ha-bung-het-han |bước phụ: chạy lúc ', l):
            if cur: ra.append(cur)
            cur = {'d': gio, 'do': set(), 'ket': False, 'dl': False, 'giay': 0, 'ma': 0, 'maSync': None, 'giaySync': None}
        if not cur: continue
        m = re.match(r'sync bắt đầu (\S+)', l)
        if m: gio = cur['d'] = m.group(1)
        m = re.match(r'JOB STEP \[cloud-sync\] bước (\S+) mã (\d+)', l)
        if m:
            cur['ket'] |= m.group(1) == 'sync-cloud'
            if m.group(2) != '0':
                if not cur['do']: cur['ma'] = int(m.group(2))
                cur['do'].add(m.group(1))
            g = re.search(r' giây (\d+)', l)
            if g: cur['giay'] += int(g.group(1))
            if m.group(1) == 'sync-cloud': cur['maSync'], cur['giaySync'] = int(m.group(2)), int(g.group(1)) if g else None
        cur['dl'] |= 'deadlock detected' in l
    kq = [r for r in ra if trong(r['d'])]
    GIAU['cloud-sync'] = [{'bd': _iso(r['d']), 'kt': _ra(_dt(_iso(r['d'])) + timedelta(seconds=r['giay'])),
                           'ma': (r['ma'] or 1) if (r['do'] or not r['ket']) else 0, 'dl': r['dl'] and bool(r['do']),
                           'maSync': r['maSync'], 'giaySync': r['giaySync']} for r in kq]
    return [(r['d'], bool(r['do']) or not r['ket'], r['dl'] and bool(r['do'])) for r in kq]

def s03_nhanh():
    ra, d, hong, dl = [], None, False, False
    for l in doc('s03-nap-15phut.log'):
        m = re.search(r'__(2026-\d\d-\d\dT\d{4})', l)
        if m: d = m.group(1)
        hong |= l.startswith('JOB FAIL [') and _the_s03(l); dl |= 'deadlock detected' in l
        if '❌ nạp fail' in l or 'lượt nhanh: bỏ đọc gộp' in l:
            do = hong or '❌ nạp fail' in l
            if trong(d): ra.append((d, do, dl and do))
            hong = dl = False
    g, truoc = [], None
    for d, do, dl in ra:  # nhật ký không có giờ riêng từng lượt: giờ snapshot, cách lượt trước ít nhất 6 phút
        t = _dt(_iso(d))
        if truoc and t < truoc + timedelta(minutes=6): t = truoc + timedelta(minutes=6)
        truoc = t
        g.append({'bd': _ra(t), 'kt': _ra(t), 'ma': 1 if do else 0, 'dl': dl})
    GIAU['s03-nap-15phut'] = g
    return ra

def ket_luot(tep, bo_qua=(), ten=None):
    ra, g = [], []
    for l in doc(tep):
        m = re.match(r'(2026-\S+) \[.*wrapper\] kết thúc lượt · mã (\d+)', l)
        if m and trong(m.group(1)):
            t = _iso(m.group(1))
            g.append({'bd': t, 'kt': t, 'ma': int(m.group(2)), 'dl': False})
        if m and trong(m.group(1)) and int(m.group(2)) not in bo_qua: ra.append((m.group(1), m.group(2) != '0', False))
    GIAU[ten or tep[:-4]] = g
    return ra

def dem_dem():
    ra, d, hong, giay, g = [], None, False, 0, []
    for l in doc(_tep_bam(BAM_LOG_DEM)):
        m = re.search(r'__(2026-\d\d-\d\dT\d{4})', l)
        if m: d = m.group(1)
        hong |= l.startswith('JOB FAIL [') and _the_s03(l) and 'bước enrich-run' not in l  # enrich in JOB FAIL sau JOB STEP: đã tính ở dòng STEP
        b = re.match(r'JOB STEP \[[a-z-]+\] bước \S+ mã \d+ giây (\d+)', l)
        if b and not l.startswith('JOB STEP [doc-gop-hang-ngay]'): giay += int(b.group(1))
        if re.match(r'JOB STEP \[[^\]]+\] bước enrich-run ', l) and _the_s03(l):
            nxt = hong or ' mã 0 ' not in l
            if trong(d):
                ra.append((d, nxt, False))
                t = _dt(_iso(d))
                g.append({'bd': _ra(t), 'kt': _ra(t + timedelta(seconds=giay)), 'ma': 1 if nxt else 0, 'dl': False})
            hong, giay = False, 0
    GIAU['s03-nap-dem'] = g
    return ra

def thu_duoi():
    ra, d = [], None
    for l in doc('thu-duoi-s06.log'):
        m = re.match(r'(20\d\d-\d\d-\d\dT\S+)', l)
        if m: d = m.group(1)
        if '❌ vong-doi' in l: ra.append((d, True, False))
        elif 'ket thuc · ma ' in l: ra.append((d, 'ma 0' not in l, False))
    kq = [x for x in ra if trong(x[0])]
    GIAU['thu-duoi-s06'] = [{'bd': _iso(x[0]), 'kt': _iso(x[0]), 'ma': 1 if x[1] else 0, 'dl': False} for x in kq]
    return kq

def chuoi(ds):
    ra, n = [], []
    for x in ds:
        if x[1]: n.append(x)
        elif n: ra.append(n); n = []
    return ra + ([n] if n else [])

def issue(ds, nguong): return [c for c in chuoi(ds) if len(c) >= nguong or any(x[2] for x in c)]

def s05():
    """Job nạp S05 (CHƯA BẬT ở VH5) — chỉ cho đối chứng E9. Tệp nhật ký tìm theo băm tên (kho công khai không chép tên nguồn).
    Lượt mở bằng dòng JOB STEP của bước thu (bước đầu của script). Đỏ khi một bước mã khác 0, hoặc khi lượt dừng ở vòng chờ khoá
    nạp chung: script in «❌ khoá … bận» rồi thoát 1, KHÔNG in dòng JOB STEP nào nữa. Giờ: lượt nạp lấy mã snapshot cuối nó nạp;
    lượt dừng ở khoá không in giờ nào nên rải đều giữa hai lượt có giờ hai bên (ước lượng, chỉ thứ tự là thật)."""
    tep = next((f for f in sorted(os.listdir(L)) if hashlib.sha256(f.encode()).hexdigest() == BAM_LOG_S05), None)
    if not tep: return []
    ra, cur, d, dau = [], None, None, None
    for l in doc(tep):
        m = re.search(r'__(2026-\d\d-\d\dT\d{4})', l)
        if m: d = m.group(1)
        if l.startswith('❌ khoá ') and ' bận ' in l and cur: cur['do'] = True; continue
        b = re.match(r'JOB STEP \[[^\]]+\] bước (\S+) mã (\d+)', l)
        if not b: continue
        dau = dau or b.group(1)
        if b.group(1) == dau:
            if cur: ra.append(cur)
            cur = {'d': None, 'do': False}
        elif cur: cur['d'] = d
        if cur: cur['do'] |= b.group(2) != '0'
    if cur: ra.append(cur)
    co = [i for i, r in enumerate(ra) if r['d']]
    for a, b in zip(co, co[1:]):
        t0, t1 = _dt(_iso(ra[a]['d'])), _dt(_iso(ra[b]['d']))
        for i in range(a + 1, b): ra[i]['d'] = _ra(t0 + (t1 - t0) * (i - a) / (b - a))
    return [{'bd': _iso(r['d']), 'kt': _iso(r['d']), 'ma': 1 if r['do'] else 0, 'dl': False} for r in ra if trong(r['d'])]
# Tệp nhật ký và nhãn gói của job nạp đêm S03 mang tên nguồn thật (tầng A, kho công khai): nhận theo băm sha256.
BAM_LOG_DEM = '50d1de305b27cb04d0dc3eeea4e18965abc4db6f895d51c7c1171c8892771af2'
BAM_THE_S03 = '0cf291462b343e519e0576d0dcf4594628c345f8f096260423385d76562c8f07'

def _tep_bam(bam):
    return next((f for f in sorted(os.listdir(L)) if hashlib.sha256(f.encode()).hexdigest() == bam), None)

def _the_s03(l):
    m = re.match(r'JOB (?:STEP|FAIL) \[([^\]]+)\]', l)
    return bool(m) and hashlib.sha256(m.group(1).encode()).hexdigest() == BAM_THE_S03

BAM_LOG_S05 = '2bc14ec846653f9d9a6b3368d1a1d7acf270292406979fd1de865f75065c7991'

def _bam(luot): return hashlib.sha256(json.dumps(luot, sort_keys=True, ensure_ascii=False).encode()).hexdigest()

def _xuat_kiem():
    if XUAT:
        luot = {k: GIAU[k] for k, _, _ in BANG}
        luot['nap-s05'] = s05()
        bo_qua = {'thu-so-s06': (2,), 's16-thuoc-tinh': (40,)}
        so = {k: len([x for x in v if x['ma'] not in bo_qua.get(k, ())]) for k, v in luot.items()}
        cs = luot['cloud-sync']
        ra = {'trichLuc': _ra(datetime.now(timezone.utc)), 'cuaSo': [TU + 'T00:00:00.000Z', cs[-1]['kt'] if cs else DEN + 'T23:59:59.000Z'],
              'soLuot': so, 'bam': _bam(luot), 'luot': luot}
        os.makedirs(XUAT, exist_ok=True)
        open(os.path.join(XUAT, 'chuoi-luot.json'), 'w').write(json.dumps(ra, ensure_ascii=False, indent=1) + '\n')
        print(f"đã ghi chuoi-luot.json: {sum(len(v) for v in luot.values())} lượt, nạp S05 {len(luot['nap-s05'])} lượt, đỏ {sum(x['ma'] != 0 for x in luot['nap-s05'])}")
    if KIEM:
        sys.exit(kiem_fixture(KIEM))

def kiem_fixture(thu_muc):
    """Kiểm chuoi-luot.json: soLuot khớp độ dài chuỗi (trừ mã không tính) và khớp số lượt lệnh này in; giờ tăng dần; băm khớp.
    Thoát 1 với một dòng gọi tên job ở lỗi đầu tiên."""
    x = json.load(open(os.path.join(thu_muc, 'chuoi-luot.json')))
    bo_qua = {'thu-so-s06': (2,), 's16-thuoc-tinh': (40,)}
    in_ra = {k: len(ds) for k, ds, _ in BANG}
    if _bam(x['luot']) != x['bam']: print('kiem-fixture: lệch — băm chuỗi lượt không khớp'); return 1
    for k, v in x['luot'].items():
        n = len([r for r in v if r['ma'] not in bo_qua.get(k, ())])
        if n != x['soLuot'].get(k): print(f'kiem-fixture: lệch — {k}: soLuot {x["soLuot"].get(k)} khác {n} lượt trong chuỗi'); return 1
        if k in in_ra and n != in_ra[k]: print(f'kiem-fixture: lệch — {k}: {n} lượt trong tệp khác {in_ra[k]} lượt lệnh in'); return 1
        if any(a['bd'] > b['bd'] for a, b in zip(v, v[1:])): print(f'kiem-fixture: lệch — {k}: giờ không tăng dần'); return 1
        if any(r['kt'] < r['bd'] for r in v): print(f'kiem-fixture: lệch — {k}: giờ xong trước giờ bắt đầu'); return 1
    print(f"kiem-fixture: ĐẠT — {len(x['luot'])} job, {sum(len(v) for v in x['luot'].values())} lượt")
    return 0

BANG = [('cloud-sync', cloud(), 2), ('s03-nap-15phut', s03_nhanh(), 2), ('thu-duoi-s06', thu_duoi(), 6), ('s03-nap-dem', dem_dem(), 1),
        ('s09-danh-ba', ket_luot('s09-danh-ba.log'), 1), ('s10-bang-hang', ket_luot('s10-bang-hang.log'), 1),
        ('s16-thuoc-tinh', ket_luot('s16-thuoc-tinh.log', (40,)), 1), ('thu-so-s06', ket_luot('thu-so-s06.log', (2,)), 1)]
tong = 0
for ten, ds, n in BANG:
    i = issue(ds, n); tong += len(i)
    print(f"{ten}: {len(ds)} lượt, đỏ {sum(x[1] for x in ds)}, deadlock {sum(x[2] for x in ds)} | issue ngưỡng {n}: {len(i)} | ngưỡng 1/2/3/4: {'/'.join(str(len(issue(ds, k))) for k in (1, 2, 3, 4))}")
    for c in i: print(f"    {c[0][0]} · {len(c)} lượt liền{' · deadlock' if any(x[2] for x in c) else ''}")
print('tổng issue 14 ngày:', tong)
if XUAT or KIEM: _xuat_kiem()
