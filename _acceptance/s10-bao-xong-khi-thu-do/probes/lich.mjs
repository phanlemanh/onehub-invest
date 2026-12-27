#!/usr/bin/env node
// lich.mjs — ZC39: chạy tệp bọc lịch S10 THẬT, bộ thu THẬT (hai bản dựng: trước vòng, của vòng), trình duyệt giả chạy đúng script mà bộ thu
// sinh ra. Bộ nạp giả chỉ đếm lời gọi. Không mạng, không trình duyệt. Cần node_modules của collector và pipeline.
//   node lich.mjs              E2 (AC-1): ba ca dở; dòng JOB đi qua bộ nạp sổ thật (cần DATABASE_URL của db-thu.sh --chay-trong)
//   node lich.mjs giu-nguyen   E3 (AC-2): tám ca phải bằng bản trước vòng; không DB
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { gunzipSync } from "node:zlib";

const GOC = path.resolve(import.meta.dirname, "../../..");
const TRUOC = "2a9cebdb71dd85b4874b88a8e8ff3d14b9e97af3"; // main ngay trước vòng
const BO_THU = "dist/collectors/s10-bang-hang.js";
const TAM = mkdtempSync(path.join(os.tmpdir(), "zc39-lich-"));
process.on("exit", () => rmSync(TAM, { recursive: true, force: true }));
const bam = (t) => createHash("sha256").update(readFileSync(t)).digest("hex").slice(0, 16);

/** Dựng một bản bộ thu vào thư mục riêng; snapshots và state của bản ấy nằm cùng chỗ (cli.js tính theo vị trí của nó). */
function dung(ten, layNguon) {
  const d = path.join(TAM, ten);
  mkdirSync(d);
  layNguon(d);
  symlinkSync(path.join(GOC, "collector/node_modules"), path.join(d, "node_modules"));
  execFileSync(process.execPath, [path.join(GOC, "collector/node_modules/typescript/bin/tsc"), "-p", path.join(d, "tsconfig.json")], { cwd: d, stdio: ["ignore", "inherit", "inherit"] });
  return d;
}
const cu = dung("cu", (d) => {
  const tar = execFileSync("git", ["archive", TRUOC, "collector/src", "collector/package.json", "collector/tsconfig.json"], { cwd: GOC, maxBuffer: 1 << 28 });
  execFileSync("tar", ["-x", "--strip-components=1", "-C", d], { input: tar });
});
const moi = dung("moi", (d) => { for (const t of ["src", "package.json", "tsconfig.json"]) cpSync(path.join(GOC, "collector", t), path.join(d, t), { recursive: true }); });
/** Bản phá: chép bản của vòng rồi đổi một chỗ trong mã đã dựng. */
function pha(ten, a, b) {
  const d = path.join(TAM, ten);
  cpSync(moi, d, { recursive: true, verbatimSymlinks: true });
  const t = path.join(d, BO_THU), ma = readFileSync(t, "utf8");
  assert.equal(ma.split(a).length, 2, `bản phá ${ten}: không thấy đúng một chỗ để đổi`);
  writeFileSync(t, ma.replace(a, b));
  return d;
}
const [bamCu, bamMoi] = [bam(path.join(cu, BO_THU)), bam(path.join(moi, BO_THU))];
assert.notEqual(bamCu, bamMoi, "ZC39 hai bản dựng trùng mã băm: đang so một bản với chính nó");
console.log(`bộ thu trước vòng ${bamCu} · của vòng ${bamMoi}`);

// Một hàng bảng cho mỗi loại khối (177: 29 ô, 178: 16 ô), chữ bịa: đủ để kiem-ban-kho.mjs nhận bản lành.
const o = (s) => `<td class="text-left"> ${s} </td>`;
const hang = (bt, soO, giua) => `<tr class="p_row"> <td class="text-center"><a data-url="/index.php?act=load_stock_popover&stock_id=71&stock_type=${bt}">A-01</a></td> ${giua.map(o).join(" ")} ${"<td> </td> ".repeat(soO - 1 - giua.length)}</tr>`;
const HTML = { 177: hang(177, 29, ["Khu Gia", "Dãy A", "Liền kề", "100 m", "333.3 m", "Thô", "ĐB"]), 178: hang(178, 16, ["Khu Gia", "Dãy B", "Song lập"]) };
// Trình duyệt giả: chạy nguyên script nhận từ bộ thu, chỉ thay trang và đồng hồ. CA = JSON {soDuAn, hong, ngat, ma, loi, sua, khongTep, matPhien}.
writeFileSync(path.join(TAM, "ego.mjs"), `#!${process.execPath}
import fsp from "node:fs/promises";
import vm from "node:vm";
const ca = JSON.parse(process.env.CA), OUT = process.env.S10_OUT_JSONL;
if (ca.khongTep) process.exit(0);
let script = ""; for await (const c of process.stdin) script += c;
let goi = 0, nhip = 0, xet = 0;
const page = {
  goto: async () => {}, waitForLoadState: async () => {},
  evaluate: async (f) => String(f).includes("new Map") ? Array.from({ length: ca.soDuAn }, (_, i) => ({ id: String(100 + i), t: "Dự án " + i })) : ca.matPhien === undefined || xet++ < ca.matPhien,
  fetch: async (_, { body }) => {
    goi++;
    if (ca.loi && goi === ca.loi.o) return { status: ca.loi.status, body: ca.loi.body };
    if (goi <= (ca.hong ?? 0) * 2) return { status: 200, body: "khong-phai-json" };
    return { status: 200, body: JSON.stringify({ html: ${JSON.stringify(HTML)}[new URLSearchParams(body).get("block_type")], cond: "x", order_by: "", total_record: 1, html_options_TCBG: "" }) };
  },
};
class Thoat extends Error { constructor(ma) { super("thoat"); this.ma = ma; } }
const ctx = vm.createContext({ taskSpace: async () => ({ page: () => page, finish: async () => {} }), URLSearchParams, console, fsGia: fsp,
  setTimeout: (cb) => { nhip++; if (ca.ngat && nhip === ca.ngat) throw new Thoat(ca.ma ?? 0); setImmediate(cb); },
  process: { exit: (ma) => { throw new Thoat(ma); } } });
const a = 'await import("node:fs/promises")';
if (script.split(a).length !== 2) { console.error("script không như chờ"); process.exit(99); }
let ma = 99;
try { await vm.runInContext("(async () => {\\n" + script.replace(a, "fsGia") + "\\n})()", ctx); } catch (e) { if (e instanceof Thoat) ma = e.ma; else { console.error(e); } }
if (ca.sua !== undefined && ma === 0) {
  const d = (await fsp.readFile(OUT, "utf8")).trimEnd().split("\\n"), cuoi = JSON.parse(d.pop());
  if (cuoi.xong !== true) process.exit(99);
  await fsp.writeFile(OUT, [...d, JSON.stringify({ ...cuoi, dem: ca.sua })].join("\\n") + "\\n");
}
process.exit(ma);
`, { mode: 0o755 });
writeFileSync(path.join(TAM, "nap.mjs"), `import { appendFileSync } from "node:fs"; appendFileSync(process.env.SO_NAP, process.argv[2] + "\\n");\n`);
const ENV = "S10_BANG_HANG_BASE=https://base-gia.invalid\nCONDUCT_WINDOW=off\n";
writeFileSync(path.join(TAM, "s10.env"), ENV);

/** Một lượt lịch trên một bản dựng, kho bản thu trống; trả mọi thứ bên sau đọc được. */
let stt = 0;
function luot(ban, ca) {
  const dau = path.join(TAM, `luot-${++stt}`), kho = path.join(ban, "snapshots/vn");
  for (const d of ["snapshots", "state"]) { rmSync(path.join(ban, d), { recursive: true, force: true }); mkdirSync(path.join(ban, d)); }
  mkdirSync(dau);
  const { tran, ...conLai } = ca;
  const r = spawnSync("/bin/bash", [path.join(GOC, "scripts/s10-bang-hang-run.sh")], { encoding: "utf8", timeout: 60_000, env: {
    PATH: process.env.PATH, HOME: dau, TMPDIR: dau, DATABASE_URL: "postgres://x:x@127.0.0.1:1/khong", CA: JSON.stringify(conLai), SO_NAP: path.join(dau, "nap.txt"),
    S10_NODE: process.execPath, S10_CLI: path.join(ban, "dist/cli.js"), S10_KHO_SNAP: kho, S10_ENV_TEP: path.join(TAM, "s10.env"), S10_MARK_DIR: dau, S10_LOG: path.join(dau, "boc.log"),
    S10_HASH_DB: createHash("sha256").update(ENV).digest("hex").slice(0, 16), S10_NAP_SCRIPT: path.join(TAM, "nap.mjs"), S10_EGO_CMD: path.join(TAM, "ego.mjs"),
    ...(tran && { S10_GIOI_HAN: String(tran) }) } });
  const banThu = existsSync(kho) ? readdirSync(kho).filter((t) => existsSync(path.join(kho, t, "manifest.json"))) : [];
  const bang = banThu.flatMap((t) => readdirSync(path.join(kho, t)).filter((f) => f.endsWith(".json.gz")).flatMap((f) => JSON.parse(gunzipSync(readFileSync(path.join(kho, t, f)))))).length;
  const failed = banThu.map((t) => JSON.parse(readFileSync(path.join(kho, t, "manifest.json"), "utf8")).counts.failed);
  return {
    ma: r.status, soBan: banThu.length, bang, failed, nap: existsSync(path.join(dau, "nap.txt")) ? readFileSync(path.join(dau, "nap.txt"), "utf8").trim().split("\n").length : 0,
    lyDo: (r.stderr.match(/Error: ([^\n]*)/) ?? [])[1]?.replace(/s10-bang-hang-\d+/g, "s10-bang-hang-N").replaceAll(dau, "DAU") ?? null,
    job: r.stderr.split("\n").filter((l) => l.startsWith("JOB ")), dauDung: readdirSync(dau).some((t) => t.startsWith("s10-dung-ngay-")), stderr: r.stderr,
  };
}
const tomJob = (k) => k.job.map((l) => l.replace(/ giây \S+/, "").replace(/ luc \S+$/, ""));
const inCa = (ten, k) => console.log(`${ten}: mã ${k.ma} · ${k.bang} bảng · nạp ${k.nap} lời gọi · ${k.lyDo ?? "không lỗi"}`);

if (process.argv[2] === "giu-nguyen") {
  const CA = {
    "lượt lành": [{ soDuAn: 120 }, { ma: 0, bang: 240, nap: 1 }],
    "lành, 4 dự án hỏng": [{ soDuAn: 120, hong: 4 }, { ma: 0, bang: 232, nap: 1 }],
    "đủ trần 5 dự án": [{ soDuAn: 120, tran: 5 }, { ma: 0, bang: 10, nap: 1 }],
    "thoát 4, mất đăng nhập": [{ soDuAn: 120, matPhien: 1 }, { ma: 40, bang: 20, nap: 0 }],
    "thoát 5, bị chặn": [{ soDuAn: 120, loi: { o: 8, status: 403, body: "" } }, { ma: 45, bang: 7, nap: 0 }],
    "thoát 6, xác minh người": [{ soDuAn: 120, loi: { o: 8, status: 200, body: "<html>captcha</html>" } }, { ma: 46, bang: 7, nap: 0 }],
    "thoát 1": [{ soDuAn: 120, ngat: 9, ma: 1 }, { ma: 1, bang: 9, nap: 0 }],
    "thoát 0, không có tệp kết quả": [{ khongTep: true }, { ma: 1, bang: 0, nap: 0 }],
  };
  const so = (k) => { const { stderr, job, ...r } = k; return { ...r, job: tomJob(k) }; };
  for (const [ten, [ca, mong]] of Object.entries(CA)) {
    const [a, b] = [luot(cu, ca), luot(moi, ca)];
    inCa(ten, b);
    for (const k of Object.keys(mong)) assert.equal(a[k], mong[k], `ZC39-AC-2 ${ten}: bản trước vòng không ra ${k} như chờ\n${a.stderr}`);
    assert.deepEqual(so(b), so(a), `ZC39-AC-2 ${ten} khác bản cũ\n${b.stderr}`);
  }
  const hongLaDo = pha("hong-la-do", "if (!xong &&", "if (soDuAnHong > 0 || !xong &&");
  const [ca] = CA["lành, 4 dự án hỏng"];
  const h = luot(hongLaDo, ca);
  assert.deepEqual([h.ma, h.bang, h.nap], [1, 232, 0], `ZC39-AC-2 chiều đỏ lọt: bản phá vẫn ra như bản cũ\n${h.stderr}`);
  console.log("chiều đỏ: ZC39-AC-2 lượt có dự án hỏng khác bản cũ");
  console.log(`ZC39-AC-2 đạt: ${Object.keys(CA).length} ca`);
} else {
  const { chotDbThu } = await import(path.join(GOC, "pipeline/lib/db-thu-chot.mjs"));
  const { MUC } = await import(path.join(GOC, "pipeline/so-luot-chay/job-theo-lich.mjs"));
  const { napJob } = await import(path.join(GOC, "pipeline/so-luot-chay/nap.mjs"));
  const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
  const db = new pg.Client({ connectionString: chotDbThu({ ten: "zc39 lich.mjs" }) });
  await db.connect();
  /** Nạp đúng dòng JOB của lượt vào sổ, giờ lùi ba tiếng (sổ chỉ kết luận sau hai giờ). */
  const vaoSo = async (k) => {
    const log = path.join(TAM, "so.log");
    writeFileSync(log, k.job.map((l) => `${l.replace(/ luc (\S+)$/, (_, g) => ` luc ${new Date(Date.parse(g) - 3 * 3600e3).toISOString().replace(/\.\d+Z/, "Z")}`)}\n`).join(""));
    await db.query("TRUNCATE job_step_runs, job_step_rejects");
    const kq = await napJob(db, MUC.find((m) => m.schedule === "s10-bang-hang"), { log });
    assert.deepEqual([kq.loiMoi.length, kq.buocLa, kq.tenLa], [0, [], false], "sổ báo dòng lạ");
    return (await db.query("SELECT status, failed_step AS buoc FROM job_runs WHERE schedule = 's10-bang-hang'")).rows;
  };
  const CA = {
    "ngắt giữa vòng, không dòng báo xong": [{ soDuAn: 120, ngat: 9 }, 9],
    "báo xong 1 trên 120": [{ soDuAn: 120, sua: 1 }, 240],
    "báo xong 119 trên 120": [{ soDuAn: 120, sua: 119 }, 240],
  };
  try {
    for (const [ten, [ca, bang]] of Object.entries(CA)) {
      const k = luot(moi, ca);
      inCa(ten, k);
      assert.notEqual(k.ma, 0, `ZC39-AC-1 ${ten}: lượt dở mà thoát 0`);
      assert.match(k.lyDo ?? "", /dừng giữa chừng/, `ZC39-AC-1 ${ten}: thiếu lý do\n${k.stderr}`);
      assert.deepEqual([k.nap, k.soBan, k.bang, k.dauDung], [0, 1, bang, false], `ZC39-AC-1 ${ten}: nạp, số bản, số bảng, dấu dừng ngày`);
      assert.deepEqual(await vaoSo(k), [{ status: "failed", buoc: "thu" }], `ZC39-AC-1 ${ten}: sổ không ghi hỏng ở bước thu`);
      const truoc = luot(cu, ca);
      assert.deepEqual([truoc.ma, truoc.nap, truoc.bang], [0, 1, bang], `ZC39-AC-1 ${ten}: chiều đỏ không ra như chờ\n${truoc.stderr}`);
      assert.deepEqual(await vaoSo(truoc), [{ status: "ok", buoc: null }]);
      console.log(`  bản trước vòng: ZC39-AC-1 lượt dở vẫn được nạp (mã ${truoc.ma}, sổ ghi «xong»)`);
    }
    const lanh = luot(moi, { soDuAn: 120 });
    inCa("đối chứng, đủ 120 dự án", lanh);
    assert.deepEqual([lanh.ma, lanh.nap, lanh.bang], [0, 1, 240], lanh.stderr);
    assert.deepEqual(await vaoSo(lanh), [{ status: "ok", buoc: null }]);
    console.log("ZC39-AC-1 đạt: 3 ca dở, sổ ghi «hỏng» ở bước thu; lượt đủ vẫn nạp");
  } finally { await db.end(); }
}
