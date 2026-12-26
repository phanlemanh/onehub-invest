#!/usr/bin/env node
// so-truoc-sau.mjs — mot-cua-goi-model E10 (AC-10): so kết quả trước (main lúc cắt nhánh) và sau (nhánh) của hai tệp chuyển
// trên cùng mẫu. Ba chế độ:
//   --nhap <thư mục>   nháp PL35: N bài đầu lát hai-khu-ghep, cả hai bản trên DB máy thu (chỉ đọc lát + danh bạ; câu ghi nháp
//                      và câu ghi sổ của bản main bị chặn trong tiến trình, không tới DB; cửa của bản sau ghi ai_calls như lượt
//                      thật). Chạy dưới khoá s4: node --env-file=.env <tệp> --nhap <thư mục>
//   --bench <thư mục>  bench trích xuất: nhánh regex hai bản cùng snapshot mẫu, nhánh llm bản sau (BENCH_LIMIT=10, qua cửa).
//                      Chạy trên DB dùng một lần: bash db/db-thu.sh oneinvest_suite_bt9so --chay-trong node <tệp> --bench <thư mục>
//   --kiem <thư mục>   bộ soát thuần (không DB, không mạng): đọc tệp thô, dựng lại bảng .md, đỏ khi lệch.
// Tệp thô không chép chữ bài hay câu trích: mỗi ô chỉ giá trị v và cờ khớp.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const MOC_SHA = "af3d7627cf0f0e004d57543c7310d3676a59756d";
const LAT = "hai-khu-ghep";
const N = 10;
const BENCH_N = 10;
const O = ["building", "stack", "unit_number"];
const NGUONG_O_KHOP = 0.8;
const SAN_LLM = 8; // bench llm: ít nhất 8/10 tin ra object JSON đọc được // model không tất định: ≥ 80% ô của bài đọc được ở cả hai bản phải cùng v

const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8" }).trim();
const nhanhSha = () => `${git("rev-parse", "HEAD")}${git("status", "--porcelain", "--", "agent/src", "agent/config", "pipeline/label-nhap-ghep.mjs", "pipeline/lib/cua-agent.mjs", "pipeline/scripts/bench-extraction.mjs") ? "+cay-ban" : ""}`;

/** Worktree tạm ở MOC_SHA, mượn node_modules của nhánh. */
function worktreeMoc() {
  const tam = mkdtempSync(path.join(tmpdir(), "bt9-moc-"));
  git("worktree", "add", "--detach", tam, MOC_SHA);
  for (const m of ["agent", "pipeline"]) symlinkSync(path.join(ROOT, m, "node_modules"), path.join(tam, m, "node_modules"));
  return { tam, xoa: () => { try { git("worktree", "remove", "--force", tam); } catch { rmSync(tam, { recursive: true, force: true }); } } };
}

/** Bọc client pg: câu ghi nháp và câu ghi sổ của đường ống bị chặn (ghi lại), còn lại tới DB. */
function bocClient(c) {
  const nhap = new Map(), so = [];
  return {
    nhap, so,
    query: async (sql, params) => {
      if (/^\s*UPDATE\s+eval_label_items/i.test(sql)) { nhap.set(params[0], JSON.parse(params[1])); return { rows: [], rowCount: 1 }; }
      if (/INSERT INTO ai_calls/i.test(sql)) { so.push(params); return { rows: [], rowCount: 1 }; }
      if (!/^\s*SELECT/i.test(sql)) throw new Error(`so-truoc-sau: câu lạ không cho qua: ${sql.slice(0, 60)}`);
      return c.query(sql, params);
    },
  };
}
// Dạng nháp của draftTuTraLoi: cach_doc[hien].o[ô] là chuỗi; ô vắng = null.
const oCuaNhap = (d) => Object.fromEntries(O.map((k) => [k, d?.cach_doc?.[d?.hien]?.o?.[k] ?? null]));

async function cheNhap(dir) {
  const pg = (await import(pathToFileURL(path.join(ROOT, "pipeline/node_modules/pg/lib/index.js")))).default;
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  const wt = worktreeMoc();
  const ra = { lat: LAT, n: N, moc_sha: MOC_SHA, nhanh_sha: nhanhSha(), at: new Date().toISOString() };
  try {
    const cu = await import(pathToFileURL(path.join(wt.tam, "pipeline/label-nhap-ghep.mjs")));
    const moi = await import(pathToFileURL(path.join(ROOT, "pipeline/label-nhap-ghep.mjs")));
    const b1 = bocClient(c);
    const log = (d) => console.error(`[trước] ${d}`);
    const k1 = await cu.nhapLat(b1, { lat: LAT, tacTu: cu.tacTuMacDinh(wt.tam, { log }), gioiHan: N, lamLai: true, log });
    ra.truoc = { goi: k1.goi, loi: k1.loi, dang: k1.dang, so_dong_so: b1.so.length, model: [...new Set(b1.so.map((p) => p[0]))], o: Object.fromEntries([...b1.nhap].map(([id, d]) => [id, oCuaNhap(d)])) };
    const t0 = (await c.query("SELECT now() AS t")).rows[0].t;
    const b2 = bocClient(c);
    const tacTu = await moi.tacTuCua({ tranUsd: 0.05 });
    const k2 = await moi.nhapLat(b2, { lat: LAT, tacTu, gioiHan: N, lamLai: true });
    const daChi = await tacTu.dong();
    const so = (await c.query("SELECT count(*)::int n, array_agg(DISTINCT model) m, count(*) FILTER (WHERE ok)::int ok FROM ai_calls WHERE viec = 'label-nhap-ghep' AND at >= $1 AND trace LIKE $2", [t0, `${LAT}/%`])).rows[0];
    ra.sau = { goi: k2.goi, loi: k2.loi, dang: k2.dang, so_dong_so: so.n, so_dong_ok: so.ok, model: so.m ?? [], da_chi_usd: daChi, cau_ghi_so_duong_ong: b2.so.length, o: Object.fromEntries([...b2.nhap].map(([id, d]) => [id, oCuaNhap(d)])) };
  } finally {
    wt.xoa();
    await c.end();
  }
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "so-truoc-sau-nhap.json"), JSON.stringify(ra, null, 1) + "\n");
  console.log(`đã ghi ${path.join(dir, "so-truoc-sau-nhap.json")}`);
}

function cheBench(dir) {
  const snap = process.env.SNAPSHOT_ROOT || path.join(path.dirname(git("rev-parse", "--path-format=absolute", "--git-common-dir")), "collector/snapshots/hanoi");
  const wt = worktreeMoc();
  const ra = { moc_sha: MOC_SHA, nhanh_sha: nhanhSha(), snapshot_root_ten: path.basename(snap), bench_n: BENCH_N, at: new Date().toISOString() };
  try {
    const chay = (goc, args, env = {}) => {
      const r = spawnSync("node", [path.join(goc, "pipeline/scripts/bench-extraction.mjs"), ...args], { cwd: path.join(goc, "pipeline"), env: { ...process.env, SNAPSHOT_ROOT: snap, OLLAMA_URL: "", ...env }, encoding: "utf8" });
      if (r.status !== 0) throw new Error(`bench ${goc} ${args.join(" ")} thoát ${r.status}: ${r.stderr}`);
      return r.stdout;
    };
    const dongRegex = (s) => s.split("\n").find((d) => /^regex\s+F1:/.test(d)) ?? null;
    ra.regex_truoc = dongRegex(chay(wt.tam, []));
    ra.regex_sau = dongRegex(chay(ROOT, []));
    const pg = path.join(ROOT, "pipeline/node_modules/pg");
    const dem = () => Number(execFileSync("node", ["-e", `const pg=require(${JSON.stringify(pg)});const c=new pg.Client({connectionString:process.env.DATABASE_URL});c.connect().then(()=>c.query("SELECT count(*)::int n FROM ai_calls WHERE viec='bench-extraction'")).then(r=>{console.log(r.rows[0].n);return c.end()})`], { encoding: "utf8" }).trim());
    const truoc = dem();
    const s = chay(ROOT, ["--llm", "--tran-usd", "0.05"], { BENCH_LIMIT: String(BENCH_N) });
    ra.llm_sau = s.split("\n").filter((d) => /^llm/.test(d));
    const m = s.match(/llm lỗi gọi: (\d+)\/(\d+)( \(dừng vì ([a-z-]+)\))?/);
    ra.llm_loi = m ? Number(m[1]) : null;
    ra.llm_mau = m ? Number(m[2]) : null;
    ra.llm_dung = m?.[4] ?? null;
    ra.so_dong_so_llm = dem() - truoc;
  } finally {
    wt.xoa();
  }
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "so-truoc-sau-bench.json"), JSON.stringify(ra, null, 1) + "\n");
  console.log(`đã ghi ${path.join(dir, "so-truoc-sau-bench.json")}`);
}

/** Bảng .md dựng từ tệp thô + danh sách lỗi. */
export function kiem(nhap, bench) {
  const loi = [];
  const L = [];
  L.push("# So trước và sau — mot-cua-goi-model (AC-10)", "", "Tệp sinh bằng `probes/so-truoc-sau.mjs --kiem`; số đọc từ hai tệp thô cùng thư mục.", "");
  if (!nhap) loi.push("THIEU so-truoc-sau-nhap.json");
  else {
    if (nhap.moc_sha !== MOC_SHA) loi.push(`NHAP moc_sha ${nhap.moc_sha} != ${MOC_SHA}`);
    if (String(nhap.nhanh_sha).includes("+cay-ban")) loi.push("NHAP chạy trên cây bẩn — sha không định danh được bản sau");
    const { truoc: t, sau: s } = nhap;
    if (t.goi !== nhap.n || s.goi !== nhap.n) loi.push(`NHAP so loi goi truoc ${t.goi} sau ${s.goi} != ${nhap.n}`);
    if (s.so_dong_so !== s.goi) loi.push(`NHAP so dong ai_calls cua cua ${s.so_dong_so} != so loi goi ${s.goi}`);
    if (s.cau_ghi_so_duong_ong !== 0) loi.push(`NHAP duong ong ban sau van ghi ai_calls ${s.cau_ghi_so_duong_ong} cau`);
    const obj = (d) => d?.object ?? 0;
    if (obj(s.dang) < obj(t.dang) - 1) loi.push(`NHAP object sau ${obj(s.dang)} < truoc ${obj(t.dang)} - 1`);
    const chung = Object.keys(t.o).filter((id) => id in s.o);
    let khop = 0, tong = 0;
    for (const id of chung) for (const k of O) { tong++; if ((t.o[id][k] ?? null) === (s.o[id][k] ?? null)) khop++; }
    const ti = tong ? khop / tong : 0;
    if (!(ti >= NGUONG_O_KHOP)) loi.push(`NHAP o khop ${khop}/${tong} duoi ${NGUONG_O_KHOP}`);
    L.push("## Nháp PL35 (label-nhap-ghep)", "",
      `Lát \`${nhap.lat}\`, ${nhap.n} bài đầu (\`--lam-lai\`, câu ghi nháp bị chặn). Trước = \`${nhap.moc_sha.slice(0, 9)}\` · sau = \`${String(nhap.nhanh_sha).slice(0, 9)}\` · lúc ${nhap.at}.`, "",
      "| | Trước (gọi thẳng) | Sau (qua cửa) |", "|---|---|---|",
      `| Lời gọi | ${t.goi} | ${s.goi} |`,
      `| Dạng trả lời | ${JSON.stringify(t.dang)} | ${JSON.stringify(s.dang)} |`,
      `| Dòng ai_calls | ${t.so_dong_so} (câu ghi của đường ống, bị chặn) | ${s.so_dong_so} (cửa ghi; ok ${s.so_dong_ok}) |`,
      `| Model ghi sổ | ${t.model.join(", ")} | ${s.model.join(", ")} |`,
      `| Đã chi | — | ${Number(s.da_chi_usd).toFixed(4)} USD |`, "",
      `Ô nháp cùng giá trị trên bài đọc được ở cả hai bản: ${khop}/${tong} (ngưỡng ${NGUONG_O_KHOP * 100}%).`, "");
  }
  if (!bench) loi.push("THIEU so-truoc-sau-bench.json");
  else {
    if (bench.moc_sha !== MOC_SHA) loi.push(`BENCH moc_sha ${bench.moc_sha} != ${MOC_SHA}`);
    if (String(bench.nhanh_sha).includes("+cay-ban")) loi.push("BENCH chạy trên cây bẩn");
    if (!bench.regex_truoc || bench.regex_truoc !== bench.regex_sau) loi.push(`BENCH regex lech: «${bench.regex_truoc}» != «${bench.regex_sau}»`);
    if (bench.llm_mau !== bench.bench_n) loi.push(`BENCH llm mau ${bench.llm_mau} != ${bench.bench_n}`);
    // Lượt llm không dừng giữa chừng thì mỗi tin đúng một lời gửi, mỗi lời đúng một dòng sổ (cả lời lỗi); sàn 8/10 tin ra object.
    if (bench.llm_dung) loi.push(`BENCH llm dung giua chung vi ${bench.llm_dung}`);
    if (bench.so_dong_so_llm !== bench.llm_mau) loi.push(`BENCH dong ai_calls ${bench.so_dong_so_llm} != so loi da gui ${bench.llm_mau}`);
    if (!(bench.llm_loi !== null && bench.llm_loi <= bench.bench_n - SAN_LLM)) loi.push(`BENCH llm loi ${bench.llm_loi}/${bench.llm_mau} vuot san ${SAN_LLM}/${bench.bench_n} object`);
    L.push("## Bench trích xuất (bench-extraction)", "",
      `Snapshot \`${bench.snapshot_root_ten}\`. Trước = \`${bench.moc_sha.slice(0, 9)}\` · sau = \`${String(bench.nhanh_sha).slice(0, 9)}\` · lúc ${bench.at}.`, "",
      `- regex trước: \`${bench.regex_truoc}\``, `- regex sau: \`${bench.regex_sau}\``,
      `- llm trước: không chạy được (nhánh Ollama, model máy đã gỡ từ MH1)`,
      ...bench.llm_sau.map((d) => `- ${d}`),
      `- dòng ai_calls của lượt llm: ${bench.so_dong_so_llm}`, "");
  }
  return { md: L.join("\n"), loi };
}

const [che, dir] = process.argv.slice(2);
if (!dir) { console.error("dùng: --nhap|--bench|--kiem <thư mục>"); process.exit(2); }
if (che === "--nhap") await cheNhap(dir);
else if (che === "--bench") cheBench(dir);
else if (che === "--kiem") {
  const doc = (t) => (existsSync(path.join(dir, t)) ? JSON.parse(readFileSync(path.join(dir, t), "utf8")) : null);
  const { md, loi } = kiem(doc("so-truoc-sau-nhap.json"), doc("so-truoc-sau-bench.json"));
  const tep = path.join(dir, "so-truoc-sau.md");
  if (process.argv.includes("--ghi")) writeFileSync(tep, md + "\n");
  else if (!existsSync(tep) || readFileSync(tep, "utf8") !== md + "\n") loi.push("so-truoc-sau.md lệch bảng dựng từ tệp thô (chạy --kiem <thư mục> --ghi)");
  if (loi.length) { for (const x of loi) console.error(x); process.exit(1); }
  console.log("so-truoc-sau: đạt");
} else { console.error(`chế độ lạ ${che}`); process.exit(2); }
