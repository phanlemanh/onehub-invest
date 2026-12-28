#!/usr/bin/env node
// lich.mjs — ZC40: tệp bọc lịch S06 THẬT gọi bộ thu THẬT; trình duyệt không màn hình thật mở trang của một máy chủ giả trên máy chấm.
// Không gọi nguồn. Mỗi lượt một DB riêng trong cụm dùng một lần (gọi qua lich.sh).
//   node lich.mjs loai         E1 (AC-1): sáu loại trang hỏng, mỗi loại 25 trên 25 tin; dòng JOB đi qua bộ nạp sổ thật
//   node lich.mjs giu-nguyen   E5 (AC-4): mười ca phải bằng bản trước vòng; lượt hỏng không có dấu dừng ngày
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { dungMau, noi, taoDb } from "./db-mau.mjs";

const GOC = path.resolve(import.meta.dirname, "../../..");
const TRUOC = "9ea91f1cd"; // main ngay trước vòng
const BO_THU = "pipeline/thu-so-s06.mjs";
const TAM = realpathSync(mkdtempSync(path.join(os.tmpdir(), "zc40-")));
process.on("exit", () => rmSync(TAM, { recursive: true, force: true }));
const { MUC } = await import(path.join(GOC, "pipeline/so-luot-chay/job-theo-lich.mjs"));
const { napJob } = await import(path.join(GOC, "pipeline/so-luot-chay/nap.mjs"));

/** Một cây kho giả chỉ có bộ thu là tệp riêng, mọi thứ khác trỏ về kho thật. */
function cay(ten, ma) {
  const d = path.join(TAM, ten);
  mkdirSync(path.join(d, "pipeline"), { recursive: true });
  symlinkSync(path.join(GOC, "collector"), path.join(d, "collector"));
  for (const t of readdirSync(path.join(GOC, "pipeline"))) if (t !== "thu-so-s06.mjs") symlinkSync(path.join(GOC, "pipeline", t), path.join(d, "pipeline", t));
  writeFileSync(path.join(d, BO_THU), ma);
  return path.join(d, BO_THU);
}
const maMoi = readFileSync(path.join(GOC, BO_THU), "utf8");
const maCu = execFileSync("git", ["show", `${TRUOC}:${BO_THU}`], { cwd: GOC, encoding: "utf8", maxBuffer: 1 << 26 });
assert.notEqual(maMoi, maCu, "ZC40 hai bản bộ thu trùng nhau: đang so một bản với chính nó");
const moi = cay("moi", maMoi), cu = cay("cu", maCu);
const pha = (ten, a, b) => { assert.equal(maMoi.split(a).length, 2, `bản phá ${ten}: không thấy đúng một chỗ để đổi`); return cay(ten, maMoi.replace(a, b)); };

function trinhDuyet() {
  const kho = [path.join(os.homedir(), "Library/Caches/ms-playwright"), path.join(os.homedir(), ".cache/ms-playwright")].find(existsSync);
  const so = (t) => Number(t.split("-").pop());
  for (const t of (kho ? readdirSync(kho) : []).filter((x) => x.startsWith("chromium_headless_shell-")).sort((a, b) => so(b) - so(a)))
    for (const c of readdirSync(path.join(kho, t))) { const f = path.join(kho, t, c, "chrome-headless-shell"); if (existsSync(f)) return realpathSync(f); }
  throw new Error("ZC40 vắng trình duyệt không màn hình của Playwright trên máy chấm");
}
const CFT = trinhDuyet();

// ─── trang tin giả. `n` là thứ tự yêu cầu trong lượt, `id` là mã tin.
const khung = (giua) => `<html><head><title>tin</title></head><body><h1>Căn hộ cho thuê</h1><p>Hai phòng ngủ, 70 m2</p>${giua}</body></html>`;
const coNut = (id) => ({ body: khung(`<button onclick="this.outerHTML='<a href=&quot;tel:090${String(id).padStart(7, "0")}&quot;>Gọi</a>'">Hiện số</button>`) });
const matNut = { body: khung("") };
const RONG = { body: "" };
const XAC_MINH = { body: "<html><body>captcha</body></html>" };
const DA_BAN = { body: khung("<b>Tin này đã bán</b>") };

let stt = 0;
/** Một lượt lịch. `trang(n, id)` trả {status, body, headers, treo}; `tinHieu` = {o: n, ten}: giữ cặp trang chứa n, gửi tín hiệu rồi mới trả. */
async function luot(ban, trang, { tinHieu, khoaNap = false } = {}) {
  const so = ++stt, dau = path.join(TAM, `l${so}`), url = await taoDb(`l${so}`);
  mkdirSync(dau);
  const db = await noi(url);
  if (khoaNap) await db.query(`CREATE FUNCTION chan() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'bang bi khoa quyen ghi'; END $$;
    CREATE TRIGGER chan BEFORE UPDATE ON stg_chotot_ads FOR EACH ROW EXECUTE FUNCTION chan()`);
  let n = 0, cho = [], con;
  const daGui = new Set();
  // hai luồng: trả theo cặp, để thứ tự mở trang không tuỳ máy nhanh hay chậm
  const xa = async () => {
    const lo = cho; cho = [];
    if (tinHieu && !daGui.has(1) && lo.some((x) => x.n === tinHieu.o)) { daGui.add(1); con.kill(tinHieu.ten); await new Promise((r) => setTimeout(r, 700)); }
    for (const { res, tra } of lo.sort((a, b) => a.n - b.n)) if (!tra.treo) { res.writeHead(tra.status ?? 200, { "content-type": "text/html; charset=utf-8", ...tra.headers }); res.end(tra.body ?? ""); }
  };
  const may = http.createServer((req, res) => {
    const id = Number(req.url.match(/\/(\d+)\.htm/)?.[1]);
    if (!id) { res.writeHead(204); return res.end(); }
    const x = { n: ++n, res }; x.tra = trang(x.n, id); cho.push(x);
    if (cho.length === 2 || x.n === 25) return void xa();
    setTimeout(() => { if (cho.includes(x)) xa(); }, 4000);
  });
  await new Promise((r) => may.listen(0, "127.0.0.1", r));
  const envTep = path.join(dau, "s06.env"); writeFileSync(envTep, "S06_WEB_BASE=https://gia-thu-so.invalid\n", { mode: 0o600 });
  const f = (t) => path.join(dau, t);
  con = spawn("/bin/bash", [path.join(GOC, "scripts/thu-so-s06-run.sh"), "--tran-tin", "25"], { stdio: ["ignore", "pipe", "pipe"], env: {
    PATH: `${path.dirname(process.execPath)}:/usr/bin:/bin:/usr/sbin:/sbin`, HOME: dau, TMPDIR: dau, LANG: "en_US.UTF-8", DATABASE_URL: url,
    NODE_OPTIONS: `--import=${pathToFileURL(path.join(import.meta.dirname, "nap-truoc.mjs")).href}`, ZC40_WEB: `http://127.0.0.1:${may.address().port}`, ZC40_COLLECTOR: path.join(GOC, "collector/package.json"), ZC40_NGHI: f("nghi"),
    THU_SO_S06_GOC: f("goc"), THU_SO_S06_MARK_DIR: f("dau"), THU_SO_S06_LOG: f("boc.log"), THU_SO_S06_ENV_TEP: envTep, THU_SO_S06_SCRIPT: ban,
    ONEHUB_TRINH_DUYET: "cft", ONEHUB_BROWSER_CFT: CFT, S06_TIN_TRONG_NGAY: "4", S06_GOC: f("s06"), S06_CDP_PORT: String(23000 + (process.pid % 900) * 40 + so) } });
  let chu = ""; for (const o of [con.stdout, con.stderr]) o.setEncoding("utf8").on("data", (c) => { chu += c; });
  const ma = await new Promise((r) => { const h = setTimeout(() => con.kill("SIGTERM"), 150_000); con.on("close", (c) => { clearTimeout(h); r(c); }); });
  may.closeAllConnections(); may.close();
  const soDb = (await db.query("SELECT count(*)::int n FROM stg_chotot_ads WHERE seller->>'phone' LIKE '+84%'")).rows[0].n;
  const nac = JSON.parse(chu.match(/^\[nấc\] (.*)$/m)?.[1] ?? "null");
  const kq = { ma, dau: existsSync(f("dau")) && readdirSync(f("dau")).some((t) => t.startsWith("thu-so-s06-dung-ngay-")), trang: n, soDb };
  // sổ chỉ kết luận sau hai giờ: lùi giờ dòng JOB ba tiếng rồi nạp bằng bộ nạp thật
  writeFileSync(f("so.log"), chu.replace(/^(JOB .* luc )(\S+)$/gm, (_, a, g) => a + new Date(Date.parse(g) - 3 * 3600e3).toISOString().replace(/\.\d+Z/, "Z")));
  const nap = await napJob(db, MUC.find((m) => m.schedule === "thu-so-s06"), { log: f("so.log") });
  assert.deepEqual([nap.loiMoi.length, nap.buocLa, nap.tenLa], [0, [], false], `sổ báo dòng lạ\n${chu}`);
  const soLuot = (await db.query("SELECT status, failed_step AS buoc FROM job_runs WHERE schedule = 'thu-so-s06'")).rows;
  await db.end();
  return { kq, nac, soLuot, chu, nghi: existsSync(f("nghi")) ? readFileSync(f("nghi"), "utf8").length : 0 };
}
/** Chạy các lượt, mỗi lúc ba lượt. */
async function cungLuc(viec) {
  const ra = []; let i = 0;
  await Promise.all(Array.from({ length: 3 }, async () => { while (i < viec.length) { const k = i++; ra[k] = await viec[k](); } }));
  return ra;
}
await dungMau(async (gieo) => {
  await gieo.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, collected_at, manifest) VALUES ('goc', 'vn', 'thu', now(), '{}')");
  await gieo.query(`INSERT INTO stg_chotot_ads (list_id, payload, list_time, area_name, ad_type, region_v2, city_code, category, snapshot_id)
  SELECT i, jsonb_build_object('account_id', (90000 + i)::text, 'phone_hidden', 'false'), now(), 'Khu Gia', 'u', 12000, 'vn-hanoi', 1010, 'goc' FROM generate_series(1, 25) i`);
});

const LOAI = {
  404: [{ status: 404, ...matNut }, "trang-mat"], 410: [{ status: 410, ...matNut }, "trang-mat"], 500: [{ status: 500, ...matNut }, "loi-may-chu"],
  503: [{ status: 503, ...matNut }, "loi-may-chu"], "thân rỗng": [RONG, "trang-rong"], "trang tin đã gỡ nút": [matNut, "khong-nut"],
};
const NHOM = ["trang-mat", "loi-may-chu", "trang-rong", "khong-nut"];
const inCa = (ten, r) => console.log(`${ten}: mã ${r.kq.ma} · ${r.kq.trang} trang · ${r.kq.soDb} số · dấu dừng ngày ${r.kq.dau ? "có" : "không"} · sổ ${r.soLuot.map((x) => x.status).join(",")}`);

if (process.argv[2] === "loai") {
  const cap = Object.entries(LOAI);
  const ra = await cungLuc([() => luot(moi, (n, id) => coNut(id)), ...cap.flatMap(([, [t]]) => [() => luot(moi, () => t), () => luot(cu, () => t)])]);
  const lanh = ra.shift();
  inCa("đối chứng, trang có nút", lanh);
  assert.deepEqual([lanh.kq, lanh.soLuot], [{ ma: 0, dau: false, trang: 25, soDb: 25 }, [{ status: "ok", buoc: null }]], `ZC40-AC-1 đối chứng hỏng\n${lanh.chu}`);
  cap.forEach(([ten, [, nhom]], i) => {
    const [a, b] = [ra[i * 2], ra[i * 2 + 1]];
    inCa(ten, a);
    assert.notEqual(a.kq.ma, 0, `ZC40-AC-1 lượt hỏng vẫn báo xong: ${ten}\n${a.chu}`);
    assert.deepEqual([a.kq.trang, a.kq.dau, a.soLuot], [25, false, [{ status: "failed", buoc: "thu" }]], `ZC40-AC-1 ${ten}: số trang, dấu dừng ngày, sổ\n${a.chu}`);
    assert.deepEqual(NHOM.map((x) => a.nac.hong[x]), NHOM.map((x) => (x === nhom ? 25 : 0)), `ZC40-AC-1 ${ten}: đếm sai loại\n${a.chu}`);
    assert.deepEqual([b.kq.ma, b.kq.trang, b.soLuot], [0, 25, [{ status: "ok", buoc: null }]], `ZC40-AC-1 ${ten}: chiều đỏ không ra như chờ\n${b.chu}`);
    console.log("  bản trước vòng: ZC40-AC-1 lượt hỏng vẫn báo xong");
  });
  console.log(`ZC40-AC-1 đạt: ${cap.length} loại`);
} else if (process.argv[2] === "giu-nguyen") {
  const tu = (k, t) => (n, id) => (n >= k ? t : coNut(id));
  // tên ca: [trang, tuỳ chọn, điều bản trước vòng phải ra]
  const CA = {
    "lượt lành": [(n, id) => coNut(id), {}, { ma: 0, dau: false, trang: 25, soDb: 25 }],
    "lành, 2 tin không có nút": [(n, id) => (n === 7 || n === 18 ? matNut : coNut(id)), {}, { ma: 0, dau: false, trang: 25, soDb: 23 }],
    "ba tin liền đã rời danh sách, trang trả 200": [(n, id) => (n >= 9 && n <= 11 ? DA_BAN : coNut(id)), {}, { ma: 0, dau: false, trang: 25, soDb: 22 }],
    "bấm nút không ra số": [tu(5, { body: khung("<button>Hiện số</button>") }), {}, { ma: 2, dau: true, trang: 6, soDb: 4 }],
    "hết giờ tải trang": [tu(5, { treo: true }), {}, { ma: 2, dau: true, trang: 6, soDb: 4 }],
    "bấm dừng ở hai trang đầu": [(n, id) => coNut(id), { tinHieu: { o: 1, ten: "SIGINT" } }, { dau: true, trang: 2 }],
    403: [tu(5, { status: 403 }), {}, { ma: 2, dau: true, trang: 6, soDb: 4 }],
    429: [tu(5, { status: 429, headers: { "retry-after": "60" } }), {}, { ma: 2, dau: true, trang: 6, soDb: 4 }],
    "xác minh người đủ ngưỡng": [tu(5, XAC_MINH), {}, { ma: 2, dau: true, trang: 6, soDb: 4 }],
    "tín hiệu dừng giữa lượt": [(n, id) => coNut(id), { tinHieu: { o: 13, ten: "SIGTERM" } }, { dau: true, trang: 14 }],
  };
  const cap = Object.entries(CA);
  const dauSai = pha("dau-sai", "cong.thoat(7);", "cong.thoat(2);");
  const khongNghi = pha("khong-nghi", "cong.sleep(jitter())", "cong.sleep(0)");
  const ra = await cungLuc([
    () => luot(khongNghi, (n, id) => coNut(id)), () => luot(moi, () => matNut), () => luot(moi, (n, id) => coNut(id), { khoaNap: true }), () => luot(dauSai, () => matNut),
    ...cap.flatMap(([, [t, o]]) => [() => luot(cu, t, o), () => luot(moi, t, o)]),
  ]);
  const khongDau = (ten, r) => assert.equal(r.kq.dau, false, `ZC40-AC-4 lượt hỏng ghi dấu dừng ngày: ${ten}\n${r.chu}`);
  const [khongNghiRa, hong, napHong, sai] = ra.splice(0, 4);
  inCa("lượt hỏng vì trang", hong); inCa("lượt nạp hỏng", napHong);
  assert.deepEqual([hong.kq.ma, napHong.kq.ma, napHong.kq.soDb], [7, 4, 0], `ZC40-AC-4 mã lượt hỏng\n${hong.chu}\n${napHong.chu}`);
  khongDau("vì trang", hong); khongDau("nạp hỏng", napHong);
  cap.forEach(([ten, [, , mong]], i) => {
    const [a, b] = [ra[i * 2], ra[i * 2 + 1]];
    inCa(ten, b);
    for (const k of Object.keys(mong)) assert.equal(a.kq[k], mong[k], `ZC40-AC-4 ${ten}: bản trước vòng không ra ${k} như chờ\n${a.chu}`);
    assert.deepEqual([b.kq, b.soLuot], [a.kq, a.soLuot], `ZC40-AC-4 ${ten} khác bản trước vòng\n${b.chu}`);
  });
  // hai luồng, 25 tin: sau mỗi tin là một quãng nghỉ 8 tới 15 giây, trừ tin cuối của mỗi luồng
  const coNghi = (ten, r) => { assert.equal(r.kq.trang, 25, `ZC40-AC-5 ${ten}: không đủ 25 trang\n${r.chu}`); assert.ok(r.nghi >= 23, `ZC40-AC-5 bộ thu không nghỉ giữa hai tin: ${ten}, ${r.nghi} quãng nghỉ trên 25 tin`); };
  const lanh = cap.findIndex(([ten]) => ten === "lượt lành") * 2; // khoá số 403, 429 đứng đầu danh sách nên không lấy theo vị trí
  coNghi("bản trước vòng", ra[lanh]); coNghi("bản của vòng", ra[lanh + 1]);
  assert.throws(() => coNghi("bản phá", khongNghiRa), /ZC40-AC-5 bộ thu không nghỉ giữa hai tin: bản phá, 0 quãng/, "ZC40-AC-5 chiều đỏ lọt: bỏ quãng nghỉ mà không ai thấy");
  console.log(`nhịp nghỉ: trước vòng ${ra[lanh].nghi}, của vòng ${ra[lanh + 1].nghi}, bản phá ${khongNghiRa.nghi} quãng trên 25 tin`);
  assert.throws(() => khongDau("bản phá", sai), /ZC40-AC-4 lượt hỏng ghi dấu dừng ngày/, "ZC40-AC-4 chiều đỏ lọt: bản phá trả mã 2 mà không ai thấy dấu");
  console.log("chiều đỏ: ZC40-AC-4 lượt hỏng ghi dấu dừng ngày");
  console.log(`ZC40-AC-4 đạt: ${cap.length} ca`);
} else { console.error("lich.mjs loai | giu-nguyen"); process.exit(2); }
