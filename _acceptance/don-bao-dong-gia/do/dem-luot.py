#!/usr/bin/env python3
"""dem-luot.py — soát bộ trích của phat-lai-14-ngay.py: có lượt nào thoát khác 0 mà bộ trích không thấy không (08–21/12, giờ UTC).
Đếm bằng đường KHÁC bộ trích: lượt = dòng MỞ của lượt (không phải dòng kết), kết cục = mọi lối thoát mà script của job in ra, kể cả
lối thoát sớm không có dòng JOB STEP. Thêm đối chiếu với bộ đếm `runs` của launchd từ lần khởi động máy gần nhất.
Chỉ ĐỌC nhật ký, fixture và `launchctl list|print`; in số đếm, không in dòng nhật ký, không in nhãn.
  python3 _acceptance/don-bao-dong-gia/do/dem-luot.py [thư mục nhật ký]     # thoát 1 khi có job lệch"""
import hashlib, json, os, re, subprocess, sys
from datetime import datetime, timezone
L = (sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/dev/onehub-invest/pipeline/logs')).rstrip('/') + '/'
DAY = os.path.dirname(os.path.abspath(__file__))
X = json.load(open(os.path.join(DAY, '..', 'fixtures', 'chuoi-luot.json')))
TU, DEN = '2026-12-08', '2026-12-21'
bam = lambda s: hashlib.sha256(s.encode()).hexdigest()
def tep_bam(h): return next(f for f in sorted(os.listdir(L)) if bam(f) == h)
DEM = tep_bam('50d1de305b27cb04d0dc3eeea4e18965abc4db6f895d51c7c1171c8892771af2')
S05 = tep_bam('2bc14ec846653f9d9a6b3368d1a1d7acf270292406979fd1de865f75065c7991')
GIO = r'(2026-\d\d-\d\dT\d\d:?\d\d(?::?\d\d)?)(?:\S*?(Z|\+0700))?'
def utc(m):
    s = m.group(1).replace(':', ''); t = datetime.strptime(s, '%Y-%m-%dT%H%M%S' if len(s) == 17 else '%Y-%m-%dT%H%M').replace(tzinfo=timezone.utc)
    return t.timestamp() - (7 * 3600 if m.group(2) == '+0700' else 0)
def cat(tep, mo, chi_mo=False):
    """Cắt nhật ký theo dòng mở. Giờ của lượt = giờ đầu tiên in trong lượt, vắng thì giờ gần nhất trước nó;
    chi_mo (cloud-sync): lượt mở bằng dòng bước sync-cloud, giờ là «sync bắt đầu» gần nhất — lượt DB từ chối kết nối không in dòng ấy."""
    ra, cur, t = [], None, None
    for l in open(L + tep, errors='replace'):
        m = re.search(GIO, l) if not chi_mo or l.startswith('sync bắt đầu ') else None
        if m: t = utc(m)
        if mo(l):
            if cur: ra.append(cur)
            cur = [t, False, []]
        if cur:
            cur[2].append(l)
            if m and not cur[1] and not chi_mo: cur[0], cur[1] = t, True
    if cur: ra.append(cur)
    return [(a, ''.join(c)) for a, _, c in ra if a]
trong = lambda t: TU <= datetime.fromtimestamp(t, timezone.utc).strftime('%Y-%m-%d') <= DEN

class Mo:
    """Dòng mở của thu-duoi-s06: dòng cắt mốc, hay một lối thoát trước đó."""
    def __call__(self, l): return '"daCat"' in l or bool(re.search(r'nhường lượt|vong-doi S06 lỗi|DỪNG HẲN: .*lượt này|nghỉ sau bị chặn|quá \d+ phút; kiểm tiến trình|bỏ qua lượt thu đuôi', l))
co = lambda *mau: (lambda s: any(re.search(m, s, re.M) for m in mau))
# Lối thoát khác 0 theo script của từng job.
S03_DO = (r'❌ nạp fail', r'^❌ lỗi liệt kê', r'^❌ sapXepReplay', r'^❌ khoá .* bận', r'TIMEOUT: lượt', r'đụng khoá \d+ lượt liền')
JF = lambda s: any(not re.match(r'doc-gop-hang-ngay|doc-gop-s03', x) for x in re.findall(r'^JOB FAIL \[([^\]]+)\]', s, re.M))
JOB = [
  ('cloud-sync', 'cloud-sync.log', lambda l: l.startswith('JOB STEP [cloud-sync] bước sync-cloud '), None),
  ('s03-nap-15phut', 's03-nap-15phut.log', lambda l: re.match(r'\[[a-z0-9-]+\] trần: nạp ≤', l), lambda s: JF(s) or co(*S03_DO)(s)),
  ('s03-nap-dem', DEM, lambda l: re.match(r'\[[a-z0-9-]+\] trần: nạp ≤', l), lambda s: JF(s) or co(*S03_DO)(s)),
  ('thu-duoi-s06', 'thu-duoi-s06.log', Mo(), co(r'^❌', r'quá hạn chờ', r'quá \d+ phút; kiểm tiến trình', r'ket thuc · ma [1-9]', r'rror:', r'BO-QUA-MOI|bỏ qua snapshot hỏng')),
  ('thu-so-s06', 'thu-so-s06.log', lambda l: re.search(r'\[wrapper\] (chạy lượt|dừng theo ngày|bỏ lượt|lượt trước .*nghi treo|từ chối|thiếu tệp env|tệp env phải|rào )', l), co(r'kết thúc lượt · mã [1-9]', r'thoát 1, không gọi nguồn', r'nghi treo', r'từ chối')),
  ('nap-s05', S05, lambda l: 'bỏ qua thu' in l and l.startswith('S05 '), co(r'^❌', r'^JOB FAIL')),
]
def runs():
    """tên job → số lượt launchd đếm từ lần khởi động (băm nhãn đối chiếu bảng job.mjs)."""
    src = open(os.environ.get('DEM_LUOT_JOB') or os.path.join(DAY, '../../../scripts/lib/canh-bao/job.mjs')).read(); ra = {}
    ten = {m.group(1): m.group(2) for m in re.finditer(r'bamNhan: "([0-9a-f]{64})",\s*ten: "([^"]+)"', src)}
    ten.update({bam('com.oneinvest.' + m.group(1)): m.group(2) for m in re.finditer(r'nhan: "([^"]+)", ten: "([^"]+)"', src)})
    try: ds = subprocess.run(['/bin/launchctl', 'list'], capture_output=True, text=True).stdout.split('\n')
    except OSError: return ra
    for l in ds:
        n = l.split('\t')[-1]
        if bam(n) in ten:
            m = re.search(r'^\truns = (\d+)', subprocess.run(['/bin/launchctl', 'print', f'gui/{os.getuid()}/{n}'], capture_output=True, text=True).stdout, re.M)
            if m: ra[ten[bam(n)]] = int(m.group(1))
    return ra
boot = subprocess.run(['/usr/sbin/sysctl', '-n', 'kern.boottime'], capture_output=True, text=True).stdout
boot = int(re.search(r'sec = (\d+)', boot).group(1)) if 'sec' in boot else None
R, lech = runs(), 0
print('| Job | Lượt mở (nhật ký) | Lượt bộ trích có | Thoát khác 0 (nhật ký) | Thoát khác 0 bộ trích thấy | launchd đếm / nhật ký đếm từ lần khởi động |\n|---|---|---|---|---|---|')
for ten, tep, mo, do in JOB:
    ds = cat(tep, mo, ten == 'cloud-sync'); w = [s for t, s in ds if trong(t)]
    if ten == 'cloud-sync':  # bước ha-bung-het-han in TRƯỚC bước sync-cloud: dòng hỏng của nó nằm ở đoạn trước, chuyển về lượt sau
        doan = [(t, s) for t, s in ds if t]; HB = r'^JOB FAIL \[cloud-sync\] bước ha-bung-het-han'
        co_loi = [bool(re.search(r'^JOB FAIL \[cloud-sync\] bước (?!ha-bung-het-han)', s, re.M)) or (i > 0 and bool(re.search(HB, doan[i - 1][1], re.M))) for i, (_, s) in enumerate(doan)]
        w = [x for x, (t, _) in zip(co_loi, doan) if trong(t)]; do = bool
    n = sum(1 for s in w if do(s)); v = X['luot'][ten]; b = sum(1 for r in v if r['ma'] != 0)
    tb = sum(1 for t, _ in ds if boot and t >= boot)
    lech += n != b
    print(f"| {ten} | {len(w)} | {len(v)} | {n} | {b}{'' if n == b else ' ← LỆCH'} | {R.get(ten, '-')} / {tb} |")
for ten in ('s09-danh-ba', 's10-bang-hang', 's16-thuoc-tinh'):
    c = open(L + ten + '.log', errors='replace').read(); v = X['luot'][ten]
    ket = [(utc(m), int(m.group(3))) for m in re.finditer(GIO + r' \[\w+ wrapper\] kết thúc lượt · mã (\d+)', c)]
    w = [k for k in ket if trong(k[0])]; mo = len(re.findall(r'^\[' + ten + r'/vn\] start', c, re.M)); n = sum(1 for k in w if k[1])
    b = sum(1 for r in v if r['ma'] != 0); lech += n != b
    print(f"| {ten} | {len(w)} (cả tệp: {mo} mở, {len(ket)} kết) | {len(v)} | {n} | {b}{'' if n == b else ' ← LỆCH'} | {R.get(ten, '-')} / {sum(1 for k in ket if boot and k[0] >= boot)} |")
print('dem-luot: ' + ('KHÔNG KHỚP ở %d job' % lech if lech else 'KHỚP — mọi lượt thoát khác 0 trong nhật ký đều có trong chuỗi trích'))
sys.exit(1 if lech else 0)
