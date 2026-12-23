#!/usr/bin/env python3
"""HT79 nâng kit 3.11.0: nâng, kiểm và lùi gói Delivery Loop trên MỘT máy. Mọi lệnh chạy lại được sau khi đứt giữa chừng.
  kit-may.py xem | sao-luu | nang | lui | kiem 3.10.0|3.11.0
Phạm vi: bản ghi cấp user, và bản ghi cấp project hay local dưới ~/dev/onehub-invest. Bản ghi của kho khác thì `nang` không chạm.
Chợ trên máy theo thẻ mà worktree của phiên mở gần nhất ghim, hay đầu nhánh của kho kit khi chưa ai ghim; phiên khác đổi được nó bất cứ lúc nào.
`nang` đọc số bản của chợ, còn ở 3.10.0 thì đưa lên thẻ v3.11.0, bản khác nữa thì dừng khi chưa cài gói nào.
`lui` dời mọi bản cao hơn 3.10.0 khỏi bộ đệm (không xoá), vì bộ dò của kit lấy bản cao nhất nằm trong bộ đệm; kho khác trên
máy cũng mất các bản ấy, nên mọi bản ghi cao hơn 3.10.0 về như lúc sao lưu, hoặc về 3.10.0 nếu lúc ấy đã cao hơn hay chưa có;
lệnh in tên từng kho bị kéo theo. Chỗ của 3.11.0 trong bộ đệm được giữ bằng một thư mục rỗng: phiên mở ở worktree ghim v3.11.0 thấy
đã có thư mục nên không chép 3.11.0 về, còn bộ dò của kit bỏ qua vì thiếu tệp. `nang` tự thay thư mục ấy bằng gói thật.
Trên M5: ssh -o BatchMode=yes m5 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; python3 - <lệnh>' < kit-may.py"""
import hashlib, json, os, shutil, subprocess, sys, time
CU, MOI = '3.10.0', '3.11.0'
GOI = ['acceptance-gate', 'feature-loop', 'dispatch', 'roadmap', 'knowledge']
C = os.environ.get('CLAUDE_CONFIG_DIR') or os.path.expanduser('~/.claude')
KHO = os.environ.get('HT79_KHO') or os.path.expanduser('~/dev/onehub-invest')
DEM, SO, LUU = f'{C}/plugins/cache/delivery-loop', f'{C}/plugins/installed_plugins.json', f'{C}/sao-luu-ht79'
TAM = f'.tam-{os.getpid()}'
CHO = f'{C}/plugins/marketplaces/delivery-loop'
GIU = 'HT79-GIU-CHO.txt'

def dung(m): print('DỪNG:', m); sys.exit(1)
def doc(p): return json.load(open(p, encoding='utf8'))
def ghi(p, d, tho=None):  # `tho`: chữ của tệp lúc đọc; tệp đã bị ai khác ghi từ lúc ấy thì không đè, trả False
    with open(p + TAM, 'w', encoding='utf8') as f: json.dump(d, f, ensure_ascii=False, indent=2); f.write('\n')
    if tho is not None and open(p, encoding='utf8').read() != tho: os.remove(p + TAM); return False
    os.replace(p + TAM, p); return True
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
def ban_goi(goc):  # số bản ghi trong gói; thư mục giữ chỗ hay cây hỏng thì None
    p = f'{goc}/.claude-plugin/plugin.json'
    return doc(p)['version'] if os.path.isfile(p) else None
def ban_ghi(d):  # (gói, bản ghi) của năm gói
    return [(g, e) for g in GOI for e in d['plugins'].get(f'{g}@delivery-loop', [])]
def cho(e): return e.get('projectPath') or 'cấp ' + e['scope']
def cua_minh(e):
    return e['scope'] == 'user' or (e.get('projectPath', '') + '/').startswith(KHO + '/')
BO = ('.in_use', '.orphaned_at')  # dấu của Claude Code, không thuộc gói
def bam(goc):  # {đường: sha256} của một cây; cây vắng thì rỗng
    ra = {}
    for r, ds, fs in os.walk(goc):
        ds[:] = [x for x in ds if x not in BO]
        for f in fs:
            if f not in BO: ra[os.path.relpath(os.path.join(r, f), goc)] = hashlib.sha256(open(os.path.join(r, f), 'rb').read()).hexdigest()
    return ra
def dat(nguon, dich, ten):  # đặt bản chép của `nguon` vào `dich`; cây đang ở đó được dời sang thư mục sao lưu, không xoá
    if os.path.lexists(dich): os.rename(dich, ten_moi(f'{LUU}/hong-{ten}'))
    os.makedirs(os.path.dirname(dich), exist_ok=True); shutil.copytree(nguon, dich + TAM, ignore=shutil.ignore_patterns(*BO)); os.rename(dich + TAM, dich)
def bo_do(goi):  # bản mà bộ dò của chính kit chọn
    fl = next((f'{DEM}/feature-loop/{v}/scripts/resolve-plugin.mjs' for v in (CU, MOI) if os.path.isdir(f'{DEM}/feature-loop/{v}')), None)
    if not fl: return 'không có feature-loop'
    r = subprocess.run(['node', fl, '--plugin', goi, '--require', '.claude-plugin/plugin.json', '--cache-root', f'{C}/plugins/cache'], capture_output=True, text=True)
    return os.path.basename(r.stdout.strip()) if r.returncode == 0 else 'hỏng: ' + r.stderr.strip()[:80]

def xem():
    d = doc(SO); print(f'chợ: {" ".join(ban_cho())}')
    for g in GOI:
        dem = {}
        for x, e in ban_ghi(d):
            if x == g: dem[e['version']] = dem.get(e['version'], 0) + 1
        co = sorted(v + ('' if ban_goi(f'{DEM}/{g}/{v}') else ' (giữ chỗ)') for v in os.listdir(f'{DEM}/{g}') if not v.startswith('.')) if os.path.isdir(f'{DEM}/{g}') else []
        print(f'{g}: bộ đệm {" ".join(co)} · bộ dò chọn {bo_do(g)} · bản ghi {dem}')

def sao_luu():
    if os.path.isdir(LUU): print('đã có bản sao lưu, không ghi đè')
    else:
        t = LUU + TAM; os.makedirs(t)
        for g in GOI:
            if not os.path.isdir(f'{DEM}/{g}/{CU}'): shutil.rmtree(t); dung(f'thiếu thư mục {g}/{CU}')
            shutil.copytree(f'{DEM}/{g}/{CU}', f'{t}/{g}', ignore=shutil.ignore_patterns(*BO))
        shutil.copy2(SO, f'{t}/installed_plugins.json')
        ghi(f'{t}/bam.json', {g: bam(f'{DEM}/{g}/{CU}') for g in GOI}); os.rename(t, LUU)
    b = doc(f'{LUU}/bam.json')
    lech = [g for g in GOI if not (b[g] and b[g] == bam(f'{LUU}/{g}') == bam(f'{DEM}/{g}/{CU}'))]
    if lech: dung('bản sao lưu lệch bộ đệm: ' + ', '.join(lech))
    print(f'ĐẠT sao lưu: năm gói {CU} trùng byte, ở {LUU}')

def theo_goc(g, e):  # CLI chạy trong worktree git thì nâng bản ghi của gốc kho, bỏ sót bản ghi của worktree: chép bản của gốc sang
    if e['scope'] != 'project': return
    for _ in range(5):
        tho = open(SO, encoding='utf8').read(); d = json.loads(tho)
        cua = [x for h, x in ban_ghi(d) if h == g and x['scope'] == 'project']
        goc = next((x for x in cua if x['projectPath'] == KHO and x['version'] == MOI), None)
        sot = [x for x in cua if cho(x) == cho(e) and x['version'] != MOI]
        if not goc or not sot: return
        for x in sot: x.update({k: goc[k] for k in ('version', 'installPath', 'lastUpdated', 'gitCommitSha') if k in goc})
        if ghi(SO, d, tho): print(f'theo gốc kho: {g} ở {cho(e)}'); return
    dung(f'sổ cài bị phiên khác ghi liên tục, chưa chép được {g} ở {cho(e)} — chạy lại lệnh này để làm nốt')

def nang():
    if not os.path.isdir(LUU): dung('chưa sao lưu')
    if ban_cho() != [MOI]:
        r = subprocess.run(['claude', 'plugin', 'marketplace', 'update', 'delivery-loop'], capture_output=True, text=True)
        if r.returncode: dung('cập nhật chợ hỏng: ' + (r.stderr + r.stdout).strip()[:300])
    if ban_cho() == [CU]: cho_ve(MOI)  # chợ bị ghim v3.10.0 thì lệnh cập nhật ở trên không đưa lên được
    if ban_cho() != [MOI]: dung(f'chợ đang ở {", ".join(ban_cho())}, không phải {MOI} — chưa cài gói nào')
    viec = [(g, e) for g, e in ban_ghi(doc(SO)) if cua_minh(e) and e['version'] != MOI]
    mat = sorted({cho(e) for _, e in viec if e['scope'] != 'user' and not os.path.isdir(e['projectPath'])})
    for g, e in viec:
        if cho(e) in mat: continue
        r = subprocess.run(['claude', 'plugin', 'update', f'{g}@delivery-loop', '--scope', e['scope']], cwd=e.get('projectPath') or C, capture_output=True, text=True)
        if r.returncode: dung(f'{g} ở {cho(e)}: ' + (r.stderr + r.stdout).strip()[:300] + ' — chạy lại lệnh này để làm nốt')
        theo_goc(g, e)
        la = sorted({x['version'] for h, x in ban_ghi(doc(SO)) if h == g and (x['scope'], cho(x)) == (e['scope'], cho(e))} - {MOI})
        if la == [e['version']]: dung(f'{g} ở {cho(e)} vẫn ở bản {la[0]}: phiên khác vừa đổi chợ hay sổ cài — chạy lại lệnh này để làm nốt')
        if la: dung(f'{g} ở {cho(e)} ra bản {", ".join(la)}, không phải {MOI} — không cài tiếp; lùi bằng lệnh lui')
    for m in mat: print('bỏ qua, thư mục đã mất:', m)
    for p in sorted({cho(e) for _, e in viec if e['scope'] != 'user'} - set(mat)):
        if subprocess.run(['git', 'diff', '--quiet', '--', '.claude/settings.json'], cwd=p).returncode: print('XEM LẠI: settings.json bị đổi ở', p)
    if ban_cho() != [MOI]: cho_ve(MOI)  # phiên mở ở worktree ghim v3.10.0 trong lúc cài đã kéo chợ về
    for g in GOI:  # thư mục 3.11.0 thiếu hay chép dở thì đặt lại từ chợ, vì lệnh cài coi nó là đã có
        if bam(f'{DEM}/{g}/{MOI}') != bam(f'{CHO}/plugins/{g}'): dat(f'{CHO}/plugins/{g}', f'{DEM}/{g}/{MOI}', f'{g}-{MOI}'); print('đặt lại từ chợ:', g)
    kiem(MOI)

def cho_ve(ban):  # chợ còn ở bản kia thì mọi phiên Claude đang mở tự chép bản kia về bộ đệm ngay sau khi sổ cài đổi
    if ban_cho() == [ban]: return
    for l in (['fetch', '-q', '--depth', '1', 'origin', f'+refs/tags/v{ban}:refs/tags/v{ban}'], ['checkout', '-q', f'v{ban}']):
        r = subprocess.run(['git', '-C', CHO, *l], capture_output=True, text=True)
        if r.returncode: dung(f'chưa đưa được chợ về {ban}, xem mạng rồi chạy lại lệnh này: ' + r.stderr.strip()[:200])
    if ban_cho() != [ban]: dung(f'chợ đang ở {", ".join(ban_cho())}, không phải {ban} — chạy lại lệnh này')

def giu_cho(g):  # dời gói 3.11.0 đi và để lại thư mục rỗng cùng tên; phiên khác chen vào chép lại thì dời tiếp
    d = f'{DEM}/{g}/{MOI}'
    for _ in range(5):
        if os.path.lexists(d):
            if ban_goi(d) is None and os.path.isfile(f'{d}/{GIU}'): return
            os.rename(d, ten_moi(f'{LUU}/bo-{g}-{MOI}'))
        try: os.mkdir(d)
        except FileExistsError: continue
        with open(f'{d}/{GIU}', 'w', encoding='utf8') as f: f.write('Đã lùi về 3.10.0. Thư mục này chặn Claude Code chép 3.11.0 về lại; đừng xoá. Lệnh nang tự thay nó.\n')
    dung(f'phiên khác chép {g} {MOI} về bộ đệm liên tục — chạy lại lệnh này để làm nốt')

def lui():
    if not os.path.isdir(LUU): dung('không có bản sao lưu')
    b, sua = doc(f'{LUU}/bam.json'), [g for g in GOI if bam(f'{DEM}/{g}/{CU}') != doc(f'{LUU}/bam.json')[g]]
    hong = [g for g in sua if bam(f'{LUU}/{g}') != b[g]]
    if hong: dung(f'bản {CU} và bản sao lưu cùng hỏng ở: {", ".join(hong)} — chưa đổi gì')
    cho_ve(CU)
    for g in sua: dat(f'{LUU}/{g}', f'{DEM}/{g}/{CU}', f'{g}-{CU}')  # dựng lại bản cũ TRƯỚC khi bỏ bản mới
    for g in GOI:
        if os.path.exists(o := f'{DEM}/{g}/{CU}/.orphaned_at'): os.remove(o)
    xua, da_in = luc_sao_luu(), set()
    for _ in range(5):  # phiên khác ghi sổ giữa chừng thì đọc lại rồi làm lại, không đè
        tho = open(SO, encoding='utf8').read(); d, keo = json.loads(tho), set(); ghi(ten_moi(f'{LUU}/so-truoc-khi-lui'), d)
        for g, e in ban_ghi(d):
            if not cao_hon(e['version']): continue
            c = xua.get((g, e['scope'], e.get('projectPath')))
            if c and not cao_hon(c['version']) and os.path.isdir(c['installPath']): e.clear(); e.update(c)
            else:
                e.update(version=CU, installPath=f'{DEM}/{g}/{CU}'); e.pop('gitCommitSha', None); keo.add(cho(e))
        for k in sorted(keo - da_in): print('kéo theo (trước khi nâng không ở 3.10.0):', k)  # in trước khi ghi: lượt sau không còn thấy chúng
        da_in |= keo; sys.stdout.flush()
        if ghi(SO, d, tho): break
    else: dung('sổ cài bị phiên khác ghi liên tục, sổ chưa lùi — chạy lại lệnh này để làm nốt')
    for g in GOI:
        for v in os.listdir(f'{DEM}/{g}'):
            if cao_hon(v) and v != MOI: os.rename(f'{DEM}/{g}/{v}', ten_moi(f'{LUU}/bo-{g}-{v}'))
        giu_cho(g)
    kiem(CU)

def luc_sao_luu(): return {(g, e['scope'], e.get('projectPath')): e for g, e in ban_ghi(doc(f'{LUU}/installed_plugins.json'))} if os.path.isdir(LUU) else {}

def kiem(ban):
    loi = [f'bộ dò chọn {g} {v}' for g in GOI if (v := bo_do(g)) != ban]
    loi += [f'thiếu thư mục {g}/{ban}' for g in GOI if not os.path.isdir(f'{DEM}/{g}/{ban}')]
    loi += [f'thư mục {g}/{ban} chứa bản {v}' for g in GOI if os.path.isdir(d := f'{DEM}/{g}/{ban}') and (v := ban_goi(d) or 'không rõ') != ban]
    xua = luc_sao_luu() if ban == CU else {}  # máy có bản ghi cũ hơn 3.10.0 từ trước: trùng với lúc sao lưu là đã lùi xong
    for g, e in ban_ghi(doc(SO)):
        mat, minh = not os.path.isdir(e['installPath']), cua_minh(e)
        if minh and e['version'] != ban and (e['scope'] == 'user' or os.path.isdir(e['projectPath'])) and xua.get((g, e['scope'], e.get('projectPath'))) != e: loi.append(f'{g} ở {cho(e)} là {e["version"]}')
        if mat and (minh and (e['scope'] == 'user' or os.path.isdir(e['projectPath']))): loi.append(f'{g} ở {cho(e)} trỏ thư mục không có')
        elif mat: print(f'cảnh báo, không sửa: {g} ở {cho(e)} trỏ thư mục không có')
    for l in loi[:12]: print('  ', l)
    if loi: dung(f'chưa đúng bản {ban}: {len(loi)} chỗ')
    print(f'ĐẠT kiểm: bộ dò và mọi bản ghi của onehub-invest ở {ban}')

a = sys.argv[1:]
VIEC = {'xem': xem, 'sao-luu': sao_luu, 'nang': nang, 'lui': lui}
if len(a) == 1 and a[0] in VIEC: VIEC[a[0]]()
elif len(a) == 2 and a[0] == 'kiem' and a[1] in (CU, MOI): kiem(a[1])
else: print(__doc__); sys.exit(2)
