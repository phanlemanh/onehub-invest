// s06-thu-do-ca-luot.test.mjs — ZC43: chạy THẬT collect-chotot.mjs với nguồn giả (404 cả trang vì một tin) và THẬT scripts/chotot-daily.sh trong
// hộp cát. Không DB: `pg` thay bằng bản giả qua registerHooks; không mạng ngoài. Chạy lẻ: node --test pipeline/scripts/s06-thu-do-ca-luot.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { gunzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

import { CHUOI } from "../hang-viec/chuoi.mjs";
import { ganChan, tachDoan } from "../hang-viec/doi-chieu.mjs";
import { docDot } from "../hang-viec/dot.mjs";
import { quyetDot } from "../hang-viec/quyet.mjs";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "../..");
const THAN_404 = JSON.stringify({ message: "entity not found - param value label not found, key: u.1010.size_unit.1" });

const PG_GIA = `import { registerHooks } from "node:module";
const nguon = 'const R = { source_registry: [{ code: "S06", status: "active" }], source_groups: [{ group_key: "hanoi", params: { region_v2: 12000, cityCode: "HN" }, status: "active" }, { group_key: "hcmc", params: { region_v2: 13000, cityCode: "HCM" }, status: "active" }] };'
  + 'class Client { async connect() {} async end() {} async query(sql) { return { rows: R[Object.keys(R).find((t) => sql.includes("FROM " + t))] ?? [] }; } } export default { Client };';
registerHooks({
  resolve: (s, c, n) => (s === "pg" ? { url: "pg-gia:pg", shortCircuit: true } : n(s, c)),
  load: (u, c, n) => (u === "pg-gia:pg" ? { format: "module", source: nguon, shortCircuit: true } : n(u, c)),
});
`;

const chay = (lenh, args, opt) => new Promise((giai) => {
  const c = spawn(lenh, args, { ...opt, stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  const gio = setTimeout(() => c.kill("SIGKILL"), 60_000);
  c.stdout.on("data", (d) => (out += d));
  c.stderr.on("data", (d) => (out += d));
  c.on("close", (ma) => { clearTimeout(gio); giai({ ma, out }); });
});

/** `traLoi({ vung, cg, st, o, limit })` → số trạng thái + thân, hoặc null = trả tin bình thường từ mục 400 tin. */
async function quet(traLoi) {
  const goc = mkdtempSync(join(tmpdir(), "zc43-"));
  const goi = [];
  const srv = createServer((req, res) => {
    const u = new URL(req.url, "http://x").searchParams;
    const q = { vung: u.get("region_v2"), cg: u.get("cg"), st: u.get("st"), o: Number(u.get("o")), limit: Number(u.get("limit")), page: u.get("page"), url: req.url };
    goi.push(q);
    const t = traLoi(q);
    if (t) { res.writeHead(t[0]); res.end(t[1]); return; }
    const nen = (q.vung === "12000" ? 1e6 : 2e6) + (q.cg === "1010" ? 1e5 : 0) + (q.st === "u" ? 5e4 : 0);
    res.end(JSON.stringify({ ads: Array.from({ length: Math.max(0, Math.min(q.limit, 400 - q.o)) }, (_, i) => ({ list_id: nen + q.o + i })) }));
  });
  await new Promise((d) => srv.listen(0, "127.0.0.1", d));
  writeFileSync(join(goc, "pg-gia.mjs"), PG_GIA);
  try {
    const r = await chay(process.execPath, ["--import", join(goc, "pg-gia.mjs"), join(REPO, "pipeline/collect-chotot.mjs")], {
      env: { ...process.env, CHOTOT_API: `http://127.0.0.1:${srv.address().port}/x`, CHOTOT_JITTER: "0", CHOTOT_SNAP_ROOT: join(goc, "snap"), CHOTOT_REGIONS: "", CHOTOT_MAX_PAGES: "210" },
    });
    const ban = {};
    for (const v of existsSync(join(goc, "snap")) ? readdirSync(join(goc, "snap")) : []) {
      const d = join(goc, "snap", v, readdirSync(join(goc, "snap", v))[0]);
      ban[v] = { m: JSON.parse(readFileSync(join(d, "manifest.json"), "utf8")), tin: readdirSync(d).filter((f) => f.startsWith("items-")).flatMap((f) => JSON.parse(gunzipSync(readFileSync(join(d, f))))) };
    }
    // Chạy bóng (BT7) đọc chính các bản thu và nhật ký này: lượt hằng ngày phải còn được nhận ra và đếm đủ mục.
    const now = new Date(Date.now() + 1000);
    const [dot] = docDot(join(goc, "snap"), CHUOI, now).dot;
    const bong = dot && quyetDot(dot, { dsVung: ["hanoi", "hcmc"], vungBiet: new Set(["hanoi", "hcmc"]), ganDay: new Set(), now });
    return { ...r, goi, ban, bong, dot, doan: tachDoan(Buffer.from(r.out), CHUOI)[0] };
  } finally {
    await new Promise((d) => srv.close(d));
    rmSync(goc, { recursive: true, force: true });
  }
}
const thueHN = (q) => q.vung === "12000" && q.st === "u";
const cham = (q, v) => v >= q.o && v < q.o + q.limit;

test("một tin hỏng ở mục thuê Hà Nội: hai mục thuê vẫn đủ trừ đúng tin ấy, lượt thoát 0, bản thu ghi rõ tin đã bỏ", async () => {
  const { ma, out, ban, goi, bong, doan } = await quet((q) => (thueHN(q) && cham(q, 163) ? [404, THAN_404] : null));
  assert.equal(ma, 0, out);
  const thue = ban.hanoi.tin.filter((i) => i.meta.st === "u");
  assert.equal(thue.filter((i) => i.meta.cg === 1010).length, 349);
  assert.equal(thue.filter((i) => i.meta.cg === 1000).length, 349);
  assert.equal(ban.hanoi.m.counts.failed, 0);
  assert.ok(ban.hanoi.m.coverage.notes.includes("hanoi căn hộ thuê: 349 · bỏ 1 tin hỏng ở nguồn (vị trí 163)"), JSON.stringify(ban.hanoi.m.coverage.notes));
  assert.match(out, /^ {4}hanoi\/căn hộ thuê bỏ 1 tin hỏng ở nguồn \(vị trí 163\)$/m);
  assert.deepEqual([bong.decision, bong.missing], ["run", []], "chạy bóng vẫn nhận ra lượt hằng ngày");
  assert.equal(doan.muc.length, 8, "chạy bóng đếm đủ tám mục từ nhật ký");
  assert.equal(goi.filter((q) => thueHN(q) && q.cg === "1010" && q.o === 150 && q.limit === 50).length, 1, "trang hỏng không bị thử lại nguyên trang");
  assert.ok(goi.every((q) => Number(q.page) === q.o / q.limit), "page luôn bằng vị trí chia cỡ");
});

test("không trang nào hỏng: đúng dãy lời gọi và đúng từng tin như bản trước vòng, lượt thoát 0", async () => {
  const { ma, out, goi, ban, bong, doan } = await quet(() => null);
  assert.equal(ma, 0, out);
  const muc = [[1000, "s"], [1010, "s"], [1000, "u"], [1010, "u"]];
  const mong = [12000, 13000].flatMap((v) => muc.flatMap(([cg, st]) => [1, 2, 3, 4, 5, 6, 7, 8].map((p) => `/x?region_v2=${v}&cg=${cg}&st=${st}&o=${p * 50}&page=${p}&limit=50&key_param_included=true`)));
  assert.deepEqual(goi.map((q) => q.url), mong);
  const { fetchedAt, ...tin } = ban.hanoi.tin[0];
  assert.match(fetchedAt, /^\d{4}-\d\d-\d\dT/);
  assert.deepEqual(tin, { source: "chotot-ads", sourceId: "ct-1000050", kind: "ad", payload: { list_id: 1000050 }, meta: { city: "HN", region_v2: 12000, cg: 1000, st: "s", page: 1 } });
  assert.deepEqual(ban.hanoi.m.coverage.notes, ["hanoi nhà đất bán: 350", "hanoi căn hộ bán: 350", "hanoi nhà đất thuê: 350", "hanoi căn hộ thuê: 350"]);
  assert.deepEqual(ban.hcmc.m.coverage.notes.map((n) => n.split(" ")[0]), [...Array(4).fill("hanoi"), ...Array(4).fill("hcmc")], "ghi chú cộng dồn qua các vùng như trước");
  assert.deepEqual([bong.decision, doan.muc.length], ["run", 8]);
  assert.deepEqual([ban.hanoi.tin.length, ban.hcmc.tin.length, ban.hanoi.m.counts], [1400, 1400, { items: 1400, failed: 0 }]);
});

test("404 không kèm lời của tin hỏng (nguồn đổi đường): mục dở, lượt thoát 4, phần đã thu vẫn ghi, chỉ vùng hỏng mang failed", async () => {
  const { ma, out, ban, bong } = await quet((q) => (thueHN(q) && q.cg === "1010" && q.o >= 200 ? [404, "404 page not found"] : null));
  assert.equal(ma, 4, out);
  assert.match(out, /S06 thu dở 1 mục/);
  assert.match(out, /hanoi\/căn hộ thuê: page 4: HTTP 404 \(đã thử 3 lần\)/);
  assert.equal(ban.hanoi.tin.filter((i) => i.meta.cg === 1010 && i.meta.st === "u").length, 150);
  assert.equal(ban.hanoi.m.counts.failed, 1);
  assert.ok(ban.hanoi.m.coverage.notes.some((n) => /căn hộ thuê: 150 · DỞ: /.test(n)));
  assert.equal(ban.hcmc.m.counts.failed, 0, "vùng khác không mang lỗi của Hà Nội");
  assert.equal(bong.decision, "run", "chạy bóng vẫn nạp phần đã thu");
});

test("429 giữa lúc chia nhỏ: dừng cả lượt mã 3, không gọi thêm, bản thu dở mang failed", async () => {
  const { ma, out, goi, ban, dot, doan } = await quet((q) => (thueHN(q) && q.o === 175 && q.limit === 25 ? [429, "{}"] : thueHN(q) && cham(q, 163) ? [404, THAN_404] : null));
  assert.equal(ma, 3, out);
  assert.deepEqual([goi.at(-1).o, goi.at(-1).limit], [175, 25]);
  assert.match(out, /hanoi\/nhà đất thuê: page 3: HTTP 429/, "lời lỗi nêu trang của mục, không phải trang con");
  assert.equal(ban.hanoi.m.counts.failed, 1);
  assert.deepEqual([dot.snap[0].soMuc, doan.chan.xong], [2, 2], "chạy bóng thấy đúng hai mục đã xong, ở bản thu lẫn ở nhật ký");

  // Ngay ở trang 1 của mục đầu: nửa đầu trang đã có 25 tin rồi mới bị chặn, nên có bản thu dở và chạy bóng phải nhận ra nó.
  const dau = (q) => q.vung === "12000" && q.cg === "1000" && q.st === "s";
  const t1 = await quet((q) => (dau(q) && q.o === 75 && q.limit === 25 ? [429, "{}"] : dau(q) && cham(q, 80) ? [404, THAN_404] : null));
  assert.deepEqual([t1.ma, t1.ban.hanoi.tin.length], [3, 25], t1.out);
  assert.match(t1.out, /^⛔ hanoi\/nhà đất bán: page 1: HTTP 429 · đã nhận 25 tin — DỪNG CẢ LƯỢT$/m);
  assert.deepEqual([...ganChan([t1.dot], [t1.doan])], [t1.dot.key], "chạy bóng nhận ra bản thu dở của lượt bị chặn ở trang 1");

  // Bị chặn trước khi có tin nào: không bản thu, dòng dừng không có số, chạy bóng không tìm bản dở.
  const t0 = await quet(() => [429, "{}"]);
  assert.deepEqual([t0.ma, t0.ban], [3, {}], t0.out);
  assert.match(t0.out, /^⛔ hanoi\/nhà đất bán: page 1: HTTP 429 — DỪNG CẢ LƯỢT$/m);
  assert.equal(t0.doan.chan.coTin, false);
});

test("nhiều tin hỏng một lượt: ba tin căn hộ ở ba trang khác nhau (72 lời gọi thêm) vẫn trọn, lượt thoát 0", async () => {
  const { ma, out, ban, goi } = await quet((q) => (thueHN(q) && [71, 163, 322].some((v) => cham(q, v)) ? [404, THAN_404] : null));
  assert.equal(ma, 0, out);
  assert.equal(ban.hanoi.tin.filter((i) => i.meta.st === "u").length, 2 * 347);
  assert.equal(goi.filter((q) => q.limit < 50).length, 72);
});

test("nguồn từ chối mọi trang của cả lượt: không quá 120 lời gọi thêm, mục nào cũng dở, lượt thoát 4, không bản thu nào", async () => {
  const { ma, out, ban, goi } = await quet(() => [404, THAN_404]);
  assert.equal(ma, 4, out);
  assert.match(out, /S06 thu dở 8 mục/);
  assert.equal(goi.filter((q) => q.limit < 50).length, 120);
  assert.equal(goi.filter((q) => q.limit === 50).length, 24, "mỗi mục dừng sau ba trang liền");
  assert.deepEqual(ban, {}, "vùng không thu được tin nào thì không có bản thu: chỉ nhật ký và mã thoát báo");
});

/** Hộp cát của chotot-daily.sh: bộ thu giả thoát `maThu`; mọi bước sau ghi tên mình vào tệp rồi thoát theo `buocHong`. */
async function hangNgay(maThu, buocHong = {}) {
  const goc = mkdtempSync(join(tmpdir(), "zc43-sh-"));
  try {
    for (const d of ["scripts/lib", "pipeline/lib", "pipeline/node_modules/pg", "collector/snapshots/hanoi/hanoi__chotot-ads__2026-12-30T053000"]) mkdirSync(join(goc, d), { recursive: true });
    cpSync(join(REPO, "scripts/chotot-daily.sh"), join(goc, "scripts/chotot-daily.sh"));
    cpSync(join(REPO, "scripts/lib/job-step.sh"), join(goc, "scripts/lib/job-step.sh"));
    chmodSync(join(goc, "scripts/chotot-daily.sh"), 0o755);
    const so = join(goc, "goi.txt");
    const gia = (ten, ma) => writeFileSync(join(goc, "pipeline", `${ten}.mjs`), `import { appendFileSync } from "node:fs"; appendFileSync(${JSON.stringify(so)}, ${JSON.stringify(`${ten}\n`)}); process.exit(${ma});\n`);
    gia("collect-chotot", maThu);
    for (const b of ["import-chotot", "transform-chotot", "transform-media", "refresh-bait-gap", "resolve-properties", "xep-hang-gia"]) gia(b, buocHong[b] ?? 0);
    writeFileSync(join(goc, "pipeline/lib/vong-doi.mjs"), "export const isRunnable = () => ({ run: true });\n");
    writeFileSync(join(goc, "pipeline/node_modules/pg/package.json"), '{"name":"pg","type":"module","exports":"./i.mjs"}');
    writeFileSync(join(goc, "pipeline/node_modules/pg/i.mjs"), 'class Client { async connect() {} async end() {} async query(s) { return { rows: s.includes("source_groups") ? [{ group_key: "hanoi", status: "active" }] : [{ code: "S06", status: "active" }] }; } }\nexport default { Client };\n');
    const r = await chay("/bin/bash", [join(goc, "scripts/chotot-daily.sh")], { env: { ...process.env, HOME: goc, DATABASE_URL: "postgres://127.0.0.1:1/x" } });
    return { ...r, buoc: readFileSync(so, "utf8").trim().split("\n") };
  } finally { rmSync(goc, { recursive: true, force: true }); }
}
const DU = ["collect-chotot", "import-chotot", "transform-chotot", "transform-media", "refresh-bait-gap", "resolve-properties", "xep-hang-gia"];

test("lịch hằng ngày: bộ thu thoát 4 → nạp và chạy đủ chuỗi, cả lượt thoát 4 kèm dòng JOB FAIL", async () => {
  const r = await hangNgay(4);
  assert.deepEqual(r.buoc, DU, r.out);
  assert.equal(r.ma, 4);
  assert.match(r.out, /JOB FAIL \[chotot-daily\] bước thu mã 4/);
});

test("lịch hằng ngày: thoát 0 như cũ; mã 1 và 3 vẫn dừng trước khi nạp; bước sau hỏng thì mã của bước ấy thắng", async () => {
  const xanh = await hangNgay(0);
  assert.deepEqual([xanh.ma, xanh.buoc], [0, DU], xanh.out);
  assert.doesNotMatch(xanh.out, /JOB FAIL/);
  for (const ma of [1, 3]) {
    const r = await hangNgay(ma);
    assert.deepEqual([r.ma, r.buoc], [1, ["collect-chotot"]], r.out);
  }
  assert.equal((await hangNgay(4, { "transform-chotot": 7 })).ma, 7);
});
