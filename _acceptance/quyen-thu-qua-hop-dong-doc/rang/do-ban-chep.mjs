// do-ban-chep.mjs — E2 (AC-1): bước phát thật chạy trên DB của lượt, nhân từ bản chép DB máy thu ở M5. Tệp quyền ghi vào thư mục tạm.
// Chỉ in mã S0x và số đếm: không in tên thật, source_ids, khoá đơn vị. Thoát 1 khi có vế sai, 2 khi DB không phải DB của lượt.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const url = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(url.split("?")[0])) { console.error("do-ban-chep: DATABASE_URL không phải DB của lượt — dừng"); process.exit(2); }

const thuMuc = mkdtempSync(path.join(tmpdir(), "bt12-e2-"));
const tep = path.join(thuMuc, "quyen-thu.json");
// options=… làm mọi phiên của tiến trình con chỉ đọc: bước phát mà ghi vào DB thì hỏng ở đây.
const chiDoc = `${url}${url.includes("?") ? "&" : "?"}options=${encodeURIComponent("-c default_transaction_read_only=on")}`;
const chay = (lenh) => spawnSync(process.execPath, lenh, { cwd: GOC, encoding: "utf8", env: { ...process.env, DATABASE_URL: chiDoc, QUYEN_THU_TEP: tep } });
const c = new pg.Client({ connectionString: chiDoc });
await c.connect();
const loi = [];
const kiem = (dung, cau) => { console.log(`${dung ? "đúng" : "SAI"}: ${cau}`); if (!dung) loi.push(cau); };

/** Mã nguồn mà tệp quyền và CLI vong-doi.mjs nói khác nhau. */
const lechCli = (t, cli) => Object.keys(cli).filter((code) => t.nguon[code]?.chay !== cli[code].run || t.nguon[code]?.ly_do !== cli[code].ly_do);

try {
  const r = chay(["pipeline/lib/quyen-thu/phat.mjs"]);
  kiem(r.status === 0, `bước phát thoát ${r.status}`);
  const chu = readFileSync(tep, "utf8");
  const t = JSON.parse(chu);

  const so = (await c.query("SELECT code, real_name, source_ids FROM source_registry ORDER BY code")).rows;
  kiem(so.length > 0 && Object.keys(t.nguon).length === so.length, `số nguồn: tệp ${Object.keys(t.nguon).length}, sổ ${so.length}`);
  const dem = Object.fromEntries((await c.query("SELECT source_code, count(*)::int AS n FROM source_groups WHERE source_code IN ('S05', 'S06') GROUP BY 1")).rows.map((x) => [x.source_code, x.n]));
  for (const code of ["S05", "S06"]) kiem(t.nguon[code]?.don_vi?.length === (dem[code] ?? 0) && dem[code] > 0, `đơn vị ${code}: tệp ${t.nguon[code]?.don_vi?.length}, sổ ${dem[code] ?? 0}`);

  const cli = {};
  for (const { code } of so) cli[code] = JSON.parse(chay(["pipeline/lib/vong-doi.mjs", code]).stdout.trim().split("\n").at(-1));
  const lech = lechCli(t, cli);
  kiem(lech.length === 0, `so CLI vong-doi.mjs: ${so.length} nguồn, lệch ${lech.length}${lech.length ? ` (${lech.join(", ")})` : ""}`);

  // Tầng A: tên thật và source_ids chỉ được khớp ở khoá đơn vị S05 (địa chỉ nhóm, tệp 0600 trên máy thu).
  const cam = so.flatMap((n) => [n.real_name, ...(n.source_ids ?? [])].filter((v) => v && !/^S\d+$/.test(v)).map((v) => ({ code: n.code, v: v.toLowerCase() })));
  const boS05 = JSON.stringify({ ...t, nguon: { ...t.nguon, S05: { ...t.nguon.S05, don_vi: t.nguon.S05.don_vi.map((d) => ({ ...d, khoa: "" })) } } }).toLowerCase();
  const lo = [...new Set(cam.filter((x) => boS05.includes(x.v)).map((x) => x.code))];
  kiem(cam.length > 0 && lo.length === 0, `soát ${cam.length} tên thật và source_ids ngoài khoá đơn vị S05: ${lo.length ? `lộ ở ${lo.join(", ")}` : "0 chỗ lộ"}`);

  // Chiều đỏ: lật một quyết định trong bản sao tệp, phép so phải gọi đúng mã nguồn ấy; cấy một tên thật thì phép soát phải thấy.
  const lat = structuredClone(t);
  const ma = so[0].code;
  lat.nguon[ma].chay = !lat.nguon[ma].chay;
  kiem(lechCli(lat, cli).join() === ma, `chiều đỏ: lật quyết định của ${ma} thì phép so gọi đúng ${ma}`);
  kiem(cam.some((x) => `${boS05}${cam[0].v}`.includes(x.v)), "chiều đỏ: cấy một tên thật thì phép soát thấy");
} finally {
  await c.end();
  rmSync(thuMuc, { recursive: true, force: true });
}
console.log(loi.length ? `CHƯA ĐẠT: ${loi.length} vế sai` : "ĐẠT");
process.exitCode = loi.length ? 1 : 0;
