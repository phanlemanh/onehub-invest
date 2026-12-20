'use strict';
// doc-ci-trang-thai.cjs — MỘT bộ đọc cho khoá `feature_loop.suites_from_ci` (hồ sơ bo-test-doc-tu-ci).
//
// Bốn bên cùng gọi, không bên nào tự đọc lại khoá: bộ sinh args S4 (rút lệnh khỏi lượt chấm), `doc-ci.mjs` (đọc kết
// quả CI và ghi), thẻ Cổng Bằng chứng (chốt «chờ lượt CI» + dòng màu), bước máy đã thông (chốt cùng lý do). Bên viết
// (doc-ci) và bên đọc (thẻ, máy thông) nhờ vậy rút cùng một danh sách khoá, cùng một luật «bật».
//
// «Bật» = danh sách có ≥ 1 dòng. Khoá vắng hay rỗng → `{ bat: false }` và mọi bên đọc đi như bản trước từng byte (AC-1).
// Dòng khai: `"<khoá đầy đủ> <mẫu tên job>"` — tách ở khoảng trắng ĐẦU, mẫu chỉ có `*` là đại diện.
//
// Màu của thẻ suy từ RUN-LOG — các dòng `SUITE-<khoá>` mang `ci_run_id` của lượt — không từ sự có mặt của `ci_run`
// trong báo cáo (gap-probe P1: thẻ từng có thể in «xanh» khi CI đỏ).

const KHOA = 'feature_loop.suites_from_ci';
const KHOA_WF = 'feature_loop.suites_from_ci_workflow';
const SUITE_KEYS = 'feature_loop.suite_keys';
const KIND_RUT = 'suites-from-ci';

function docKhaiCi(configText, core) {
  const raw = (core.resolveConfigList(String(configText || ''), KHOA) || []).map(s => String(s).trim()).filter(Boolean);
  const suiteKeys = core.resolveConfigList(String(configText || ''), SUITE_KEYS) || [];
  const dong = [];
  let loi = null;
  for (const s of raw) {
    const m = s.match(/^(\S+)\s+(\S.*)$/);
    if (!m) { loi = loi || `dòng «${s}» thiếu mẫu tên job`; continue; }
    if (!suiteKeys.includes(m[1])) { loi = loi || `dòng «${s}»: khoá ${m[1]} không có trong ${SUITE_KEYS}`; continue; }
    dong.push({ key: m[1], mau: m[2].trim() });
  }
  const wf = core.resolveConfigKey(String(configText || ''), KHOA_WF);
  return { bat: raw.length > 0, dong, workflow: wf ? String(wf).trim() : null, loi };
}

// Mẫu tên job: `*` = mọi chuỗi; mọi ký tự khác (kể cả `+`, `/`, `·`, `(`) so nguyên văn, khớp trọn tên.
function khopMau(mau, ten) {
  const re = String(mau).split('*').map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*');
  return new RegExp(`^${re}$`).test(String(ten));
}

// Khoá đã khai, mỗi khoá một lần, theo thứ tự khai (một khoá được khai nhiều mẫu).
const khoaKhai = khai => [...new Set(khai.dong.map(d => d.key))];

function docRunLog(runLogText) {
  const out = [];
  for (const l of String(runLogText || '').split('\n')) {
    if (!l.trim()) continue;
    try { out.push(JSON.parse(l)); } catch { /* dòng hỏng: bộ đối chiếu L2 bắt riêng */ }
  }
  return out;
}

// Trạng thái CI của MỘT hồ sơ. `cho` khác null = chưa đọc được lượt CI trên đúng commit lượt chấm → thẻ và bước máy
// đã thông phải dừng với lý do ấy.
function trangThaiCi({ configText, reportText, runLogText, core }) {
  const khai = docKhaiCi(configText, core);
  if (!khai.bat) return { bat: false };
  const keys = khoaKhai(khai);
  const base = { bat: true, cho: null, id: null, sha: null, mau: 'chua-doc', khoaDo: [], khoaChua: [], k: keys.length };
  if (khai.loi) return { ...base, cho: `khai ${KHOA} sai khuôn — ${khai.loi}` };
  const vc = String(core.frontmatterField(String(reportText || ''), 'verified_commit') || '').trim();
  if (!vc) return { ...base, cho: 'báo cáo lượt chấm chưa ghim verified_commit' };
  const dong = docRunLog(runLogText);
  const ci = String(core.frontmatterField(String(reportText || ''), 'ci_run') || '').trim();
  // Đường đọc cũ: chưa có `ci_run` và lượt chấm trên verified_commit không mang dòng `kind: suites-from-ci` (bên viết:
  // acceptance-verify.js) = lượt chạy bộ test tại máy, chấm trước khi kho bật khoá → không chốt, thẻ in một dòng nói thế.
  // Đã có `ci_run` thì luôn đọc màu từ run-log, dù lượt có dấu hay không.
  if (!ci && !dong.some(o => o && o.kind === KIND_RUT && o.sha === vc)) return { ...base, cu: true, sha: vc, mau: 'khong-ap' };
  if (!ci) return { ...base, cho: `chưa đọc lượt CI trên ${vc.slice(0, 7)}` };
  const [id, sha = ''] = ci.split(/\s+/);
  if (sha !== vc) return { ...base, cho: `lượt CI ${id} trên ${sha.slice(0, 7) || '?'} không phải commit lượt chấm ${vc.slice(0, 7)}` };
  const khoaDo = [];
  const khoaChua = [];
  for (const k of keys) {
    const cua = dong.filter(o => o && o.evalId === `SUITE-${k}` && String(o.ci_run_id) === String(id));
    if (!cua.length || cua.some(o => o.cannot_run)) khoaChua.push(k);
    else if (cua.some(o => o.exit_code !== 0)) khoaDo.push(k);
  }
  const mau = khoaDo.length ? 'do' : khoaChua.length ? 'chua-doc' : 'xanh';
  return { ...base, id, sha, mau, khoaDo, khoaChua };
}

function dongThe(tt) {
  if (!tt || !tt.bat || tt.cho) return null;
  if (tt.cu) return `Bộ test đọc từ CI: không áp · lượt chấm trên ${String(tt.sha).slice(0, 7)} chạy bộ test tại máy (chấm trước khi kho bật khoá)`;
  if (tt.mau === 'xanh') return `Bộ test đọc từ CI: xanh · lượt ${tt.id} trên ${String(tt.sha).slice(0, 7)} · ${tt.k} khoá`;
  if (tt.mau === 'do') return `Bộ test đọc từ CI: đỏ · khoá ${tt.khoaDo.join(', ')}`;
  return `Bộ test đọc từ CI: chưa đọc được · khoá ${tt.khoaChua.join(', ')}`;
}

module.exports = { KHOA, KHOA_WF, KIND_RUT, docKhaiCi, khopMau, khoaKhai, docRunLog, trangThaiCi, dongThe };
