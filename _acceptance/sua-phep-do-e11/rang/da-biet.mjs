// da-biet.mjs <tệp test bản đang ký> <muc-tieu.json ở commit ấy> — E3. Chạy bộ test của C2 trên các cây chép, khác nhau ở hai dòng «đã biết» của S02 và S09.
// Mỗi ca test tự dựng lược đồ riêng (tên theo pid), nên nhiều lượt chạy chung một DB trống.
import { spawn } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const [TEST_KY, MUC_KY] = process.argv.slice(2), REPO = process.cwd();
const TEST = "scripts/chuan-dau-ra-moi-dem.test.mjs", MUC = "scripts/bao-cao-ngay/muc-tieu.json", LUAT = "scripts/lib/bao-cao-ngay.mjs";
const TAM = mkdtempSync(path.join(tmpdir(), "bt36-db-"));
const doc = (f) => readFileSync(f, "utf8"), laHai = (x) => ["S02", "S09"].some((m) => x.o === `scorecard:chuan-dau-ra:${m}`);
let hong = 0;
const xet = (ten, dat, chu = "") => { if (!dat) hong++; console.log(`${dat ? "ĐẠT  " : "HỎNG "} ${ten}${chu ? `: ${chu}` : ""}`); };

const HAI = JSON.parse(doc(MUC_KY)).da_biet.filter(laHai);
if (HAI.length !== 2) throw new Error(`commit đang ký phải có hai dòng, có ${HAI.length}`);
const NEN = JSON.parse(doc(path.join(REPO, MUC)));
const CAY = { "còn cả hai": HAI, "chỉ S02": HAI.slice(0, 1), "chỉ S09": HAI.slice(1), "hết cả hai": [], "quá hạn": HAI.map((x) => ({ ...x, den: "2026-12-01" })) };

/** Cây chép: scripts là tệp thật (bộ test tự tìm gốc theo chỗ nó nằm), còn lại trỏ về kho. `pha` = [chữ cũ, chữ mới] trong tệp luật của báo cáo sáng. */
function cay(nen, hai, { ky = false, pha } = {}) {
  const t = mkdtempSync(path.join(TAM, "cay-"));
  for (const x of readdirSync(REPO)) if (!["scripts", ".git"].includes(x)) symlinkSync(path.join(REPO, x), path.join(t, x));
  cpSync(path.join(REPO, "scripts"), path.join(t, "scripts"), { recursive: true });
  writeFileSync(path.join(t, MUC), JSON.stringify({ ...nen, da_biet: [...nen.da_biet.filter((x) => !laHai(x)), ...hai] }, null, 2));
  if (ky) cpSync(TEST_KY, path.join(t, TEST));
  if (pha) {
    const chu = doc(path.join(t, LUAT));
    if (chu.split(pha[0]).length !== 2) throw new Error(`«${pha[0]}» phải có đúng một lần trong ${LUAT}`);
    writeFileSync(path.join(t, LUAT), chu.replace(pha[0], () => pha[1]));
  }
  return t;
}
/** Chạy tệp test trên cây, lọc theo tiền tố khi có. Trả { ma, dat, do: [tên ca đỏ], boQua, giay }. */
const chay = (t, loc) => new Promise((xong) => {
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;
  const t0 = Date.now(), p = spawn(process.execPath, ["--test", "--test-reporter=tap", ...(loc ? [`--test-name-pattern=^${loc}`] : []), TEST], { cwd: t, env, stdio: ["ignore", "pipe", "pipe"] });
  let ra = ""; p.stdout.on("data", (x) => (ra += x)); p.stderr.on("data", (x) => (ra += x));
  p.on("close", (ma) => {
    const ca = ra.split("\n").map((l) => /^\s*(not )?ok \d+ - (C2-.*?)(\s+# SKIP.*)?$/.exec(l)).filter((m) => m && (!loc || m[2].startsWith(loc)));
    xong({ ma, ra, dat: ca.filter((m) => !m[1] && !m[3]).length, do: ca.filter((m) => m[1]).map((m) => m[2]), boQua: ca.filter((m) => m[3]).length, giay: Math.round((Date.now() - t0) / 1e3) });
  });
});
const chu = (r) => `mã ${r.ma}, ${r.dat} đạt, ${r.do.length} đỏ, ${r.boQua} bỏ qua, ${r.giay} giây`;
const BA = ["C2-AC-5 hỏng cả ngày", "C2-AC-5 S02 đang trong danh sách đã biết", "C2-AC-5 S09 đang trong danh sách đã biết"];
const laBa = (ds, ba = BA) => ds.length === ba.length && ba.every((b) => ds.some((d) => d.startsWith(b)));
const MAT_SO = ['status: r.status ?? "fail"', 'status: r.status ?? "pass"'], DA_BIET = ["const k = daBietCfg.find(", 'const k = id !== "Q1" && daBietCfg.find('];

const viec = [];
for (const [nhan, nen] of [["tệp hiện hành", NEN], ["tệp đã gỡ hai dòng", { ...NEN, da_biet: NEN.da_biet.filter((x) => !laHai(x)) }]]) {
  const them = (ten, t, loc, dung) => viec.push(async () => { const r = await chay(t, loc); const dat = dung(r); xet(`${nhan} · ${ten}`, dat, `${chu(r)}${r.do.length ? `; đỏ: ${r.do.map((x) => x.slice(0, 45)).join(" | ")}` : ""}`); if (!dat) console.log(r.ra.split("\n").filter((l) => /not ok|error:|expected|actual|Error/.test(l)).slice(0, 25).join("\n")); return r; });
  const sach = (n) => (r) => r.ma === 0 && r.dat === n && !r.do.length && !r.boQua;
  for (const [ten, hai] of Object.entries(CAY)) them(`${ten}: sáu ca AC-5`, cay(nen, hai), "C2-AC-5 ", sach(6));
  them("hết cả hai: trọn tệp test", cay(nen, []), null, (r) => { tron[nhan].moi = r.dat; return r.ma === 0 && !r.do.length && !r.boQua; });
  them("bản đang ký, còn cả hai: trọn tệp test", cay(nen, HAI, { ky: true }), null, (r) => { tron[nhan].ky = r.dat; return r.ma === 0 && !r.do.length && !r.boQua; });
  them("bản đang ký, hết cả hai: đỏ đúng ba ca", cay(nen, [], { ky: true }), "C2-AC-5 ", (r) => r.ma !== 0 && laBa(r.do) && r.dat === 3);
  for (const [ten, hai] of [["còn cả hai", HAI], ["hết cả hai", []]]) {
    them(`${ten}, bỏ luật nguồn mất số luôn đỏ: test đỏ`, cay(nen, hai, { pha: MAT_SO }), "C2-AC-5 ", (r) => r.ma !== 0 && laBa(r.do));
    them(`${ten}, bỏ luật «đã biết»: hai ca S02, S09 đỏ`, cay(nen, hai, { pha: DA_BIET }), "C2-AC-5 ", (r) => r.ma !== 0 && laBa(r.do, BA.slice(1)));
  }
}
const tron = { "tệp hiện hành": {}, "tệp đã gỡ hai dòng": {} };
try {
  let i = 0;
  await Promise.all([1, 2, 3, 4].map(async () => { while (i < viec.length) await viec[i++](); }));
  for (const [nhan, x] of Object.entries(tron)) xet(`${nhan} · trọn tệp test: số ca như bản đang ký`, x.ky > 0 && x.moi === x.ky, `bản đang ký ${x.ky}, bản mới ${x.moi}`);
} finally { rmSync(TAM, { recursive: true, force: true }); }
console.log(hong ? `CHƯA ĐẠT: ${hong} mục` : "ĐẠT: mọi mục");
process.exitCode = hong ? 1 : 0;
