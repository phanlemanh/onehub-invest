#!/usr/bin/env python3
"""HT79 nâng kit 3.11.0: nâng, kiểm và lùi gói Delivery Loop trên MỘT máy. Mọi lệnh chạy lại được sau khi đứt giữa chừng.
  kit-may.py xem | sao-luu | nang | lui | kiem 3.10.0|3.11.0
Phạm vi: bản ghi cấp user và bản ghi cấp project dưới ~/dev/onehub-invest. Bản ghi của kho khác thì `nang` không chạm.
Chợ trên máy theo đầu nhánh của kho kit, không ghim thẻ: `nang` đọc số bản của chợ, khác 3.11.0 thì dừng khi chưa cài gói nào.
`lui` dời mọi bản cao hơn 3.10.0 khỏi bộ đệm (không xoá), vì bộ dò của kit lấy bản cao nhất nằm trong bộ đệm; kho khác trên
máy cũng mất các bản ấy, nên mọi bản ghi cao hơn 3.10.0 về 3.10.0 và lệnh in tên từng kho bị kéo theo.
Trên M5: ssh -o BatchMode=yes m5 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; python3 - <lệnh>' < kit-may.py"""
import filecmp, json, os, shutil, subprocess, sys, time
CU, MOI = '3.10.0', '3.11.0'
GOI = ['acceptance-gate', 'feature-loop', 'dispatch', 'roadmap', 'knowledge']
C = os.environ.get('CLAUDE_CONFIG_DIR') or os.path.expanduser('~/.claude')
KHO = os.environ.get('HT79_KHO') or os.path.expanduser('~/dev/onehub-invest')
DEM, SO, LUU = f'{C}/plugins/cache/delivery-loop', f'{C}/plugins/installed_plugins.json', f'{C}/sao-luu-ht79'
TAM = f'.tam-{os.getpid()}'
CHO = f'{C}/plugins/marketplaces/delivery-loop'

def dung(m): print('DỪNG:', m); sys.exit(1)
def doc(p): return json.load(open(p, encoding='utf8'))
def ghi(p, d):
    with open(p + TAM, 'w', encoding='utf8') as f: json.dump(d, f, ensure_ascii=False, indent=2); f.write('\n')
    os.replace(p + TAM, p)
def cao_hon(v):  # số bản cao hơn 3.10.0
    try: return tuple(map(int, v.split('.'))) > tuple(map(int, CU.split('.')))
    except ValueError: return False
def ten_moi(goc):  # tên chưa ai dùng, kể cả khi hai lượt rơi cùng một giây
    n, t = 0, f'{goc}-{int(time.time())}'
    while os.path.lexists(t if not n else f'{t}-{n}'): n += 1
    return t if not n else f'{t}-{n}'
def ban_cho():  # số bản chợ đang giữ cho năm gói
    p = [f'{CHO}/plugins/{g}/.claude-plugin/plugin.json' for g in GOI]
    return sorted({doc(x)['version'] if os.path.isfile(x) else 'thiếu' for x in p})
def ban_ghi(d):  # (gói, bản ghi) của năm gói
    return [(g, e) for g in GOI for e in d['plugins'].get(f'{g}@delivery-loop', [])]
def cho(e): return e.get('projectPath') or 'cấp ' + e['scope']
def cua_minh(e):
    return e['scope'] == 'user' or (e['scope'] == 'project' and (e['projectPath'] + '/').startswith(KHO + '/'))
def giong(a, b):  # hai cây trùng byte, bỏ dấu của Claude Code
    bo = {'.in_use', '.orphaned_at'}
    def cay(g):
        ra = []
        for r, ds, fs in os.walk(g):
            ds[:] = [x for x in ds if x not in bo]; ra += [os.path.relpath(os.path.join(r, f), g) for f in fs if f not in bo]
        return sorted(ra)
    x, y = cay(a), cay(b)
    return bool(x) and x == y and all(filecmp.cmp(os.path.join(a, f), os.path.join(b, f), shallow=False) for f in x)
def bo_do(goi):  # bản mà bộ dò của chính kit chọn
    fl = next((f'{DEM}/feature-loop/{v}/scripts/resolve-plugin.mjs' for v in (CU, MOI) if os.path.isdir(f'{DEM}/feature-loop/{v}')), None)
    if not fl: return 'không có feature-loop'
    r = subprocess.run(['node', fl, '--plugin', goi, '--cache-root', f'{C}/plugins/cache'], capture_output=True, text=True)
    return os.path.basename(r.stdout.strip()) if r.returncode == 0 else 'hỏng: ' + r.stderr.strip()[:80]

def xem():
    d = doc(SO); print(f'chợ: {" ".join(ban_cho())}')
    for g in GOI:
        dem = {}
        for x, e in ban_ghi(d):
            if x == g: dem[e['version']] = dem.get(e['version'], 0) + 1
        co = sorted(v for v in os.listdir(f'{DEM}/{g}') if not v.startswith('.')) if os.path.isdir(f'{DEM}/{g}') else []
        print(f'{g}: bộ đệm {" ".join(co)} · bộ dò chọn {bo_do(g)} · bản ghi {dem}')

def sao_luu():
    if os.path.isdir(LUU): print('đã có bản sao lưu, không ghi đè')
    else:
        t = LUU + TAM; os.makedirs(t)
        for g in GOI: shutil.copytree(f'{DEM}/{g}/{CU}', f'{t}/{g}', ignore=shutil.ignore_patterns('.in_use', '.orphaned_at'))
        shutil.copy2(SO, f'{t}/installed_plugins.json'); os.rename(t, LUU)
    lech = [g for g in GOI if not giong(f'{LUU}/{g}', f'{DEM}/{g}/{CU}')]
    if lech: dung('bản sao lưu lệch bộ đệm: ' + ', '.join(lech))
    print(f'ĐẠT sao lưu: năm gói {CU} trùng byte, ở {LUU}')

def nang():
    if not os.path.isdir(LUU): dung('chưa sao lưu')
    if ban_cho() != [MOI]:
        r = subprocess.run(['claude', 'plugin', 'marketplace', 'update', 'delivery-loop'], capture_output=True, text=True)
        if r.returncode: dung('cập nhật chợ hỏng: ' + (r.stderr + r.stdout).strip()[:300])
    if ban_cho() != [MOI]: dung(f'chợ đang ở {", ".join(ban_cho())}, không phải {MOI} — chưa cài gói nào')
    viec = [(g, e) for g, e in ban_ghi(doc(SO)) if cua_minh(e) and e['version'] != MOI]
    mat = sorted({cho(e) for _, e in viec if e['scope'] == 'project' and not os.path.isdir(e['projectPath'])})
    for g, e in viec:
        if cho(e) in mat: continue
        r = subprocess.run(['claude', 'plugin', 'update', f'{g}@delivery-loop', '--scope', e['scope']], cwd=e.get('projectPath') or C, capture_output=True, text=True)
        if r.returncode: dung(f'{g} ở {cho(e)}: ' + (r.stderr + r.stdout).strip()[:300] + ' — chạy lại lệnh này để làm nốt')
        la = sorted({x['version'] for h, x in ban_ghi(doc(SO)) if h == g and (x['scope'], cho(x)) == (e['scope'], cho(e))} - {MOI})
        if la: dung(f'{g} ở {cho(e)} ra bản {", ".join(la)}, không phải {MOI} — không cài tiếp; lùi bằng lệnh lui')
    for m in mat: print('bỏ qua, thư mục đã mất:', m)
    for p in sorted({cho(e) for _, e in viec if e['scope'] == 'project'} - set(mat)):
        if subprocess.run(['git', 'diff', '--quiet', '--', '.claude/settings.json'], cwd=p).returncode: print('XEM LẠI: settings.json bị đổi ở', p)
    kiem(MOI)

def lui():
    if not os.path.isdir(LUU): dung('không có bản sao lưu')
    for g in GOI:
        cu = f'{DEM}/{g}/{CU}'
        if not (os.path.isdir(cu) and giong(f'{LUU}/{g}', cu)):  # dựng lại bản cũ TRƯỚC khi bỏ bản mới
            if os.path.isdir(cu): os.rename(cu, ten_moi(f'{LUU}/hong-{g}'))
            os.makedirs(f'{DEM}/{g}', exist_ok=True); shutil.copytree(f'{LUU}/{g}', cu + TAM); os.rename(cu + TAM, cu)
        if os.path.exists(cu + '/.orphaned_at'): os.remove(cu + '/.orphaned_at')
    d, keo = doc(SO), set(); ghi(ten_moi(f'{LUU}/so-truoc-khi-lui'), d)
    xua = {(g, e['scope'], e.get('projectPath')): e for g, e in ban_ghi(doc(f'{LUU}/installed_plugins.json'))}
    for g, e in ban_ghi(d):
        if not cao_hon(e['version']): continue
        c = xua.get((g, e['scope'], e.get('projectPath')))
        if c and c['version'] == CU: e.clear(); e.update(c)
        else:
            e.update(version=CU, installPath=f'{DEM}/{g}/{CU}'); e.pop('gitCommitSha', None); keo.add(cho(e))
    ghi(SO, d)
    for g in GOI:
        for v in filter(cao_hon, os.listdir(f'{DEM}/{g}')): os.rename(f'{DEM}/{g}/{v}', ten_moi(f'{LUU}/bo-{g}-{v}'))
    for k in sorted(keo): print('kéo theo (trước khi nâng không ở 3.10.0):', k)
    kiem(CU)

def kiem(ban):
    loi = [f'bộ dò chọn {g} {v}' for g in GOI if (v := bo_do(g)) != ban]
    loi += [f'thiếu thư mục {g}/{ban}' for g in GOI if not os.path.isdir(f'{DEM}/{g}/{ban}')]
    d = doc(SO)
    loi += [f'{g} ở {cho(e)} là {e["version"]}' for g, e in ban_ghi(d) if cua_minh(e) and e['version'] != ban and (e['scope'] == 'user' or os.path.isdir(e['projectPath']))]
    loi += [f'{g} ở {cho(e)} trỏ thư mục không có' for g, e in ban_ghi(d) if (e['version'] == CU or cao_hon(e['version'])) and not os.path.isdir(e['installPath'])]
    for l in loi[:12]: print('  ', l)
    if loi: dung(f'chưa đúng bản {ban}: {len(loi)} chỗ')
    print(f'ĐẠT kiểm: bộ dò và mọi bản ghi của onehub-invest ở {ban}')

a = sys.argv[1:]
VIEC = {'xem': xem, 'sao-luu': sao_luu, 'nang': nang, 'lui': lui}
if len(a) == 1 and a[0] in VIEC: VIEC[a[0]]()
elif len(a) == 2 and a[0] == 'kiem' and a[1] in (CU, MOI): kiem(a[1])
else: print(__doc__); sys.exit(2)
