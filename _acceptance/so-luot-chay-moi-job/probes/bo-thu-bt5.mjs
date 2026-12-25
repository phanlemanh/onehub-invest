#!/usr/bin/env node
// bo-thu-bt5.mjs — BT6 E10 (AC-9), phần đọc chữ: bộ thử BT5 ở sha gốc so với sha cuối ghi trong diff-vong.json. Gọi từ bo-thu-bt5.sh.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const KHO = path.resolve(DAY, "../../..");
const TEP = "pipeline/scripts/so-luot-chay.test.mjs";

/** Dòng của sha gốc được phép mất, xếp theo tám chỗ của tiêu chí 9. Chỗ nào cũng được thay bằng dòng tương ứng cho lược đồ 182. */
const TAM_CHO = {
  "1 hằng tệp 182": [],
  "2 khung dựng DB": [
    "/** Schema riêng của một ca. `migration`: chữ SQL áp vào (null = để trống, đóng vai DB chưa áp). `url` dùng cho tiến trình con. */",
    "async function schemaRieng(ten, { migration = sql178() } = {}) {",
  ],
  "3 dòng mẫu": ['  line_hash: "a", repeat_no: 1,'],
  "4 danh sách cột": [
    '    "ended_at", "run_key", "log_file", "log_offset", "line_hash", "repeat_no", "loaded_at"],',
    '  job_step_rejects: ["id", "job", "log_file", "line_head", "line_hash", "repeat_no", "first_seen_at"],',
    '    "failed_exit_code", "last_step"],',
  ],
  "5 ca áp lại": ["  await client.query(sql178());"],
  "6 ca phá khoá": [
    '  const thieuKhoa = pha(sql178(), "  CONSTRAINT job_step_runs_line_key UNIQUE (job, line_hash, repeat_no),\\n", "");',
    '  const { client, url } = await schemaRieng("trungdo", { migration: thieuKhoa });',
  ],
  "7 ca phá view": [
    "async function kiemThieuBuoc(ten, migration) {",
    "  const { client, url } = await schemaRieng(ten, { migration });",
    '  await kiemThieuBuoc("thieubuoc", sql178());',
    '  const lech = pha(sql178(), "count(DISTINCT step_no)::integer ", "max(step_no)::integer ");',
  ],
  "8 ca nhiều job": ["  const chay = (url, ...args) => chayLenh(process.execPath, [tep, ...args], { DATABASE_URL: url });"],
};
const CHO_PHEP = Object.values(TAM_CHO).flat();

const dem = (chu, rx) => (chu.match(rx) ?? []).length;
const demDong = (chu) => chu.split("\n").reduce((m, d) => m.set(d, (m.get(d) ?? 0) + 1), new Map());

function so(goc, sau) {
  const [ca, caSau] = [goc, sau].map((c) => dem(c, /^\s*test\(/gm));
  if (caSau < ca) throw new Error(`SLM-AC-9 mất ca thử: ${ca} → ${caSau}`);
  const [kd, kdSau] = [goc, sau].map((c) => dem(c, /\bassert\b[.(]/g));
  if (kdSau < kd) throw new Error(`SLM-AC-9 mất khẳng định: ${kd} → ${kdSau}`);
  if (dem(sau, /\b(?:skip|todo|only)\b/g) > dem(goc, /\b(?:skip|todo|only)\b/g)) throw new Error("SLM-AC-9 ca bị bỏ qua: có skip, todo hay only mới");
  const con = demDong(sau);
  const phep = demDong(CHO_PHEP.join("\n"));
  const mat = [];
  for (const [d, n] of demDong(goc)) {
    const thieu = n - (con.get(d) ?? 0);
    if (thieu > (phep.get(d) ?? 0)) mat.push(d);
  }
  if (mat.length) throw new Error(`SLM-AC-9 dòng ngoài danh sách tám chỗ bị bớt: ${mat.map((d) => d.trim()).join(" ⏎ ")}`);
  return { ca, caSau, kd, kdSau };
}
function phaiDo(goc, sau, [tu, thanh], cau) {
  if (!sau.includes(tu)) throw new Error(`bản phá: không thấy «${tu}»`);
  try {
    so(goc, sau.replace(tu, () => thanh));
  } catch (e) {
    if (e.message.includes(cau)) return;
    throw e;
  }
  throw new Error(`chiều đỏ lọt: đáng lẽ «${cau}»`);
}

try {
  const tepGhi = path.join(DAY, "../diff-vong.json");
  if (!existsSync(tepGhi)) throw new Error("chưa có diff-vong.json: chạy diff-vong.mjs --ghi");
  const { goc, cuoi } = JSON.parse(readFileSync(tepGhi, "utf8"));
  const doc = (sha, tep) => execFileSync("git", ["-C", KHO, "show", `${sha}:${tep}`], { encoding: "utf8", maxBuffer: 1 << 28 });
  const [a, b] = [goc, cuoi].map((s) => doc(s, TEP));
  // Tệp chạy ở bước sau phải là đúng tệp vừa so.
  if (readFileSync(path.join(KHO, TEP), "utf8") !== b) throw new Error("bộ thử BT5 trên cây khác bản ở sha cuối: chạy lại diff-vong.mjs --ghi");
  const thuan = "pipeline/scripts/so-luot-chay-thuan.test.mjs";
  if (doc(goc, thuan) !== readFileSync(path.join(KHO, thuan), "utf8")) throw new Error("SLM-AC-9 bộ thử thuần của BT5 bị đổi");
  const kq = so(a, b);
  phaiDo(a, b, ["  assert.equal(await bamBang(client), truoc);\n", ""], "mất khẳng định");
  phaiDo(a, b, ["\ntest(\"", "\ntest.skip(\""], "mất ca thử");
  phaiDo(a, b, ["\ntest(\"SLC-AC-1 ", "\ntest({ skip: true }, \"SLC-AC-1 "], "ca bị bỏ qua");
  phaiDo(a, b, ["  await client.query(`CREATE SCHEMA ${schema}`);\n", ""], "dòng ngoài danh sách");
  console.log(`SLM-AC-9 phần chữ đạt: ca ${kq.ca} → ${kq.caSau} · khẳng định ${kq.kd} → ${kq.kdSau} · dòng bớt đều trong tám chỗ · bốn bản phá đỏ đúng câu`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
