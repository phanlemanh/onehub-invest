// node --test scripts/cloud-sync-hong.test.mjs
// HT27 `cloud-sync-hong-phai-bao`: thước «Đồng bộ cloud» của check-freshness + dòng audit-all. Thuần, không DB: nhật ký cấy
// dựng từ khuôn dòng thật của job cloud-sync, client giả cho runCheck, máy chủ http tại máy cho WEBHOOK, hộp audit-all với
// node giả, kho git tạm cho đường nhật ký mặc định. Mỗi ca có chiều đỏ: bản đột biến chép ra thư mục tạm (không ghi vào cây
// kho), import ./lib/ viết lại thành đường tuyệt đối, rồi chính hàm kiểm của ca phải ĐỎ có tên trên bản ấy.
// Tên ca mở bằng «HT27-AC-<n> » để eval lọc bằng --test-name-pattern.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import {
  chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, utimesSync, writeFileSync,
} from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as that from "./check-freshness.mjs";

const SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const NGUON = path.join(SCRIPTS, "check-freshness.mjs");
const AUDIT = path.join(SCRIPTS, "audit-all.sh");
const NOW = new Date("2026-12-20T12:00:00.000Z");
const phutTruoc = (p, goc = NOW) => new Date(goc.getTime() - p * 60_000);

const roots = [];
after(() => roots.forEach((r) => rmSync(r, { recursive: true, force: true })));
function thuMucTam(ten) {
  const r = mkdtempSync(path.join(realpathSync(tmpdir()), `ht27-${ten}-`));
  roots.push(r);
  return r;
}

// ---------- Nhật ký cấy theo khuôn dòng thật (sync-cloud.mjs + scripts/lib/job-step.sh) ----------
const dBatDau = (t) => `sync bắt đầu ${t.toISOString()}`;
const dBuoc = (buoc, ma) =>
  [`JOB STEP [cloud-sync] bước ${buoc} mã ${ma} giây 12 nhanh 0`, ...(ma !== 0 ? [`JOB FAIL [cloud-sync] bước ${buoc} mã ${ma}`] : [])];
/** Một lượt job: dòng giờ (trừ khi chết sớm), vài dòng sync, bước sync-cloud, rồi bước khác (mặc định push-ops-facts mã 1). */
function luot(t, ma, { chetSom = false, khac = 1 } = {}) {
  return [
    ...(chetSom ? [] : [dBatDau(t), "đẩy listings: 1200 dòng", "đẩy sale_offers: 300 dòng"]),
    ...dBuoc("sync-cloud", ma),
    ...dBuoc("push-ops-facts", khac),
    "JOB STEP [cloud-sync] bước do-hang-ngay mã 0 giây 43 nhanh 0",
  ];
}
const nhatKy = (...cacLuot) => cacLuot.flat().join("\n") + "\n";
function ghiTep(text, { mtime } = {}) {
  const f = path.join(thuMucTam("log"), "cloud-sync.log");
  writeFileSync(f, text);
  if (mtime) utimesSync(f, mtime, mtime);
  return f;
}

// ---------- Bản đột biến ----------
let soBan = 0;
/** Chép check-freshness.mjs ra thư mục tạm, áp từng cặp [cũ, mới] (mỗi chuỗi cũ phải có đúng một lần), trả đường tệp. */
function banDotBien(cap) {
  let text = readFileSync(NGUON, "utf8").replaceAll(`from "./lib/`, `from "${pathToFileURL(SCRIPTS).href}/lib/`);
  for (const [cu, moi] of cap) {
    assert.equal(text.split(cu).length - 1, 1, `đột biến: chuỗi «${cu}» phải có đúng một lần trong check-freshness.mjs`);
    text = text.replace(cu, moi);
  }
  const f = path.join(thuMucTam("dotbien"), `check-freshness-${++soBan}.mjs`);
  writeFileSync(f, text);
  return f;
}
const napDotBien = async (cap) => import(pathToFileURL(banDotBien(cap)).href);

/** Hàm kiểm của ca phải đỏ có tên trên bản đột biến. */
async function phaiDo(kiem, mod, mau) {
  await assert.rejects(async () => kiem(mod), (e) => {
    assert.match(String(e?.message), mau, `chiều đỏ: ca đỏ nhưng không đúng tên — «${e?.message}»`);
    return true;
  }, `chiều đỏ: bản đột biến vẫn XANH — ca không bắt được lỗi ${mau}`);
}

// ---------- Client giả cho runCheck ----------
const SO_RONG = { query: async () => ({ rows: [] }) };
const SO_QUA_HAN = {
  query: async (sql) =>
    /source_registry/.test(sql)
      ? { rows: [{ code: "S99", source_ids: ["x"], cadence_hours: 24, slo_hours: null, stg_tables: null, measured_markets: null }] }
      : { rows: [] },
};

// ---------- Tiến trình con (bất đồng bộ: máy chủ webhook sống cùng tiến trình test) ----------
function chay(file, args, env) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [file, ...args], { env, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    let err = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    const hen = setTimeout(() => p.kill("SIGKILL"), 20_000);
    p.on("close", (code) => {
      clearTimeout(hen);
      resolve({ code, stdout: out, stderr: err });
    });
  });
}
async function mayChuWebhook() {
  const posts = [];
  const sv = http.createServer((req, res) => {
    let b = "";
    req.on("data", (d) => (b += d));
    req.on("end", () => {
      posts.push(b);
      res.end("ok");
    });
  });
  await new Promise((r) => sv.listen(0, "127.0.0.1", r));
  return { posts, url: `http://127.0.0.1:${sv.address().port}/hook`, dong: () => new Promise((r) => sv.close(r)) };
}
const ENV_GOC = { PATH: process.env.PATH, HOME: process.env.HOME, LANG: "en_US.UTF-8" };
const dongCo = (s) => s.split("\n").filter((l) => l.includes("Đồng bộ cloud"));
const dongKhongRong = (s) => s.split("\n").filter((l) => l.trim() !== "");

// =====================================================================================================================
describe("HT27-AC-1 ngưỡng lượt hỏng", () => {
  const MA = [1, 2, 137];
  const SO_HONG = [0, 1, 2, 3];
  function kiemNguong(mod) {
    let o = 0;
    for (const k of SO_HONG)
      for (const ma of MA) {
        // Bốn lượt trong cửa sổ; k lượt đầu hỏng mã `ma`; mọi lượt xen bước push-ops-facts mã 1 (không được đếm).
        const text = nhatKy(...[50, 35, 20, 5].map((p, i) => luot(phutTruoc(p), i < k ? ma : 0)));
        const r = mod.xetCloudSync(mod.dungLuot(text, NOW), { now: NOW });
        const ten = `ca ${k} hỏng mã ${ma} (xen dòng push-ops-facts mã 1)`;
        assert.equal(r.status, k >= 2 ? "hong" : "on", `${ten}: trạng thái ${r.status}`);
        assert.equal(r.hong, k, `${ten}: đếm ${r.hong} lượt hỏng`);
        assert.equal(r.tong, 4, `${ten}: đếm ${r.tong} lượt`);
        o++;
      }
    const r2 = mod.xetCloudSync(mod.dungLuot(nhatKy(luot(phutTruoc(40), 1), luot(phutTruoc(10), 137)), NOW), { now: NOW });
    assert.equal(
      mod.dongCloudSync(r2),
      "⚠️ Đồng bộ cloud: hỏng — 2/2 lượt sync-cloud hỏng trong 60 phút (ngưỡng 2)",
      "ca 2 hỏng: dòng hỏng không khớp nguyên văn",
    );
    o++;
    return o;
  }

  test("HT27-AC-1 ma trận {0,1,2,3} hỏng × mã {1,2,137} + dòng nguyên văn", () => {
    const o = kiemNguong(that);
    assert.equal(o, SO_HONG.length * MA.length + 1);
    console.log(`HT27-AC-1: ${o}/${SO_HONG.length * MA.length + 1} ô đạt`);
  });
  test("HT27-AC-1 chiều đỏ: so > ở ngưỡng → ca 2 hỏng đỏ", async () => {
    await phaiDo(kiemNguong, await napDotBien([["hong >= nguong", "hong > nguong"]]), /ca 2 hỏng/);
  });
  test("HT27-AC-1 chiều đỏ: đếm cả bước khác → ca xen dòng đỏ", async () => {
    await phaiDo(kiemNguong, await napDotBien([["bước sync-cloud mã (", "bước [\\w-]+ mã ("]]), /xen dòng/);
  });
});

// =====================================================================================================================
describe("HT27-AC-2 lượt chết trước dòng giờ", () => {
  const T1 = new Date("2026-12-20T11:10:00.123Z");
  const T3 = new Date("2026-12-20T11:41:00.456Z");
  function kiemGiuaTep(mod) {
    const text = nhatKy(luot(T1, 0), luot(null, 1, { chetSom: true }), luot(T3, 0));
    const ls = mod.dungLuot(text, NOW);
    assert.equal(ls.length, 3, `ca giữa tệp: dựng ${ls.length} lượt, mong 3`);
    assert.equal(ls[1].ma, 1, "ca giữa tệp: lượt chết sớm phải mang mã 1");
    assert.equal(ls[1].at?.getTime(), T3.getTime(), `ca giữa tệp: lượt chết sớm mang giờ ${ls[1].at?.toISOString()}, mong giờ lượt kế ${T3.toISOString()}`);
  }
  function kiemCuoiTep(mod) {
    const mtime = new Date("2026-12-20T11:59:00.000Z");
    const f = ghiTep(nhatKy(luot(phutTruoc(30), 1), luot(null, 2, { chetSom: true }), luot(null, 137, { chetSom: true })), { mtime });
    const ls = mod.dungLuot(readFileSync(f, "utf8"), statSync(f).mtime);
    assert.equal(ls.length, 3, `ca cuối tệp: dựng ${ls.length} lượt, mong 3`);
    assert.equal(ls[2].at?.getTime(), mtime.getTime(), `ca cuối tệp: lượt cuối mang giờ ${ls[2].at?.toISOString()}, mong giờ sửa tệp`);
    const r = mod.docCloudSync({ now: NOW, env: {}, tep: f });
    assert.equal(r.status, "hong", `ca cuối tệp: trạng thái ${r.status}, mong hong`);
    assert.deepEqual([r.hong, r.tong], [3, 3], `ca cuối tệp: đếm ${r.hong}/${r.tong}, mong 3/3`);
  }
  test("HT27-AC-2 lượt chết sớm giữa tệp mang giờ dòng sync bắt đầu kế tiếp", () => kiemGiuaTep(that));
  test("HT27-AC-2 lượt chết sớm cuối tệp mang giờ sửa tệp; hai chết sớm + một hỏng = hỏng 3/3", () => kiemCuoiTep(that));
  test("HT27-AC-2 chiều đỏ: bỏ qua lượt không giờ → ca cuối tệp đỏ", async () => {
    await phaiDo(kiemCuoiTep, await napDotBien([["    luot.push(lt);", "    if (!lt.chetSom) luot.push(lt);"]]), /ca cuối tệp/);
  });
  test("HT27-AC-2 chiều đỏ: gán giờ dòng sync bắt đầu TRƯỚC đó → ca giữa tệp đỏ", async () => {
    const mod = await napDotBien([
      ["chetSom: batDau === null }", "chetSom: false }"],
      ["    luot.push(lt);\n    batDau = null;\n", "    luot.push(lt);\n"],
    ]);
    await phaiDo(kiemGiuaTep, mod, /ca giữa tệp/);
  });
});

// =====================================================================================================================
describe("HT27-AC-3 mép cửa sổ và biến môi trường", () => {
  const T = new Date("2026-12-20T10:00:00.000Z");
  function kiemMep(mod) {
    const f = ghiTep(nhatKy(luot(T, 1)));
    const o = [
      ["ca mép now−60′ (không tính)", new Date(T.getTime() + 60 * 60_000), null],
      ["ca mép now−60′+1s (tính)", new Date(T.getTime() + 60 * 60_000 - 1000), 1],
      ["ca mép now+1s (lượt sau now, không tính)", new Date(T.getTime() - 1000), null],
    ];
    for (const [ten, now, tong] of o) {
      const r = mod.docCloudSync({ now, env: {}, tep: f });
      if (tong === null) assert.equal(r.status, "khong-do-duoc", `${ten}: trạng thái ${r.status} (tong ${r.tong})`);
      else assert.equal(r.tong, tong, `${ten}: đếm ${r.tong} lượt`);
    }
    return o.length;
  }
  function kiemBien(mod) {
    const f = ghiTep(nhatKy(luot(phutTruoc(90), 1), luot(phutTruoc(40), 1), luot(phutTruoc(10), 1)));
    const r0 = mod.docCloudSync({ now: NOW, env: {}, tep: f });
    assert.deepEqual([r0.status, r0.hong], ["hong", 2], "ca cấu hình mặc định: 2 hỏng trong 60′");
    const r1 = mod.docCloudSync({ now: NOW, env: { CLOUD_SYNC_HONG_N: "3" }, tep: f });
    assert.equal(r1.status, "on", "ca cấu hình CLOUD_SYNC_HONG_N=3: 2 hỏng phải là ổn");
    const r2 = mod.docCloudSync({ now: NOW, env: { CLOUD_SYNC_HONG_N: "3", CLOUD_SYNC_HONG_PHUT: "120" }, tep: f });
    assert.deepEqual([r2.status, r2.hong, r2.cuaSoPhut], ["hong", 3, 120], "ca cấu hình CLOUD_SYNC_HONG_PHUT=120: kéo lượt 90′ vào");
    let o = 3;
    for (const ten of ["CLOUD_SYNC_HONG_N", "CLOUD_SYNC_HONG_PHUT"])
      for (const v of ["0", "-1", "abc", "2.5"]) {
        assert.throws(() => mod.docCauHinhCloudSync({ [ten]: v }), new RegExp(ten), `ca cấu hình ${ten}=${v}: phải ném lỗi nêu tên biến`);
        o++;
      }
    return o;
  }
  test("HT27-AC-3 mép cửa sổ (now−W, now]", () => assert.equal(kiemMep(that), 3));
  test("HT27-AC-3 biến môi trường đổi ngưỡng, cửa sổ; giá trị sai ném lỗi nêu tên biến", () => assert.equal(kiemBien(that), 11));
  test("HT27-AC-3 lệnh thật thoát 1 nêu tên biến với 8 giá trị sai", async () => {
    const f = ghiTep(nhatKy(luot(phutTruoc(10), 0)));
    for (const ten of ["CLOUD_SYNC_HONG_N", "CLOUD_SYNC_HONG_PHUT"])
      for (const v of ["0", "-1", "abc", "2.5"]) {
        const r = await chay(NGUON, ["--chi-cloud-sync", "--now", NOW.toISOString()], { ...ENV_GOC, CLOUD_SYNC_LOG: f, [ten]: v });
        assert.equal(r.code, 1, `ca CLI ${ten}=${v}: thoát ${r.code}`);
        assert.match(r.stderr, new RegExp(`${ten} phải là số nguyên`), `ca CLI ${ten}=${v}: stderr «${r.stderr.trim()}»`);
      }
  });
  test("HT27-AC-3 chiều đỏ: cửa sổ đóng hai đầu → ca mép đỏ", async () => {
    await phaiDo(kiemMep, await napDotBien([["l.at.getTime() > tu", "l.at.getTime() >= tu"]]), /ca mép now−60′ \(không tính\)/);
  });
  test("HT27-AC-3 chiều đỏ: giá trị sai rơi về mặc định → ca cấu hình đỏ", async () => {
    await phaiDo(kiemBien, await napDotBien([[") throw new Error(`${ten} phải", ") return macDinh; void (`${ten} phải"]]), /ca cấu hình CLOUD_SYNC_HONG_N=0/);
  });
});

// =====================================================================================================================
describe("HT27-AC-4 không đo được không đổi mã thoát", () => {
  async function kiemKhongDo(mod) {
    const goc = thuMucTam("vang");
    const cac = [
      ["ca tệp vắng", path.join(goc, "cloud-sync.log")],
      ["ca tệp rỗng", ghiTep("")],
      ["ca chỉ có lượt cũ hơn cửa sổ", ghiTep(nhatKy(luot(phutTruoc(300), 1), luot(phutTruoc(200), 1)))],
    ];
    for (const [ten, f] of cac) {
      const r = mod.docCloudSync({ now: NOW, env: {}, tep: f });
      assert.equal(r.status, "khong-do-duoc", `${ten}: trạng thái ${r.status}`);
      const d = mod.dongCloudSync(r);
      assert.ok(d.startsWith("Đồng bộ cloud: không đo được — "), `${ten}: dòng «${d}»`);
      assert.ok(!d.includes(path.dirname(f)) && !d.includes(realpathSync(tmpdir())), `${ten}: lý do lộ đường dẫn «${d}»`);
      for (const saoLuu of [null, { xau: true, dong: "Sao lưu ngoài máy: quá hạn" }]) {
        const nhanh = saoLuu ? "có sao lưu xấu" : "không sao lưu";
        const khong = await mod.runCheck(SO_RONG, { now: NOW, saoLuu });
        const co = await mod.runCheck(SO_RONG, { now: NOW, saoLuu, cloudSync: r });
        assert.equal(co.exitCode, khong.exitCode, `${ten}, ${nhanh}: exitCode ${co.exitCode} khác khi không có thước (${khong.exitCode})`);
      }
    }
  }
  test("HT27-AC-4 tệp vắng, rỗng, chỉ lượt cũ → không đo được, lý do không lộ đường dẫn, mã thoát giữ nguyên", () => kiemKhongDo(that));
  test("HT27-AC-4 chiều đỏ: không đo được làm thoát 1 → ca đỏ", async () => {
    const mod = await napDotBien([["exitCode: csHong || bad.length", "exitCode: csHong || cloudSync?.status === \"khong-do-duoc\" || bad.length"]]);
    await phaiDo(kiemKhongDo, mod, /ca tệp vắng, không sao lưu: exitCode/);
  });
});

// =====================================================================================================================
describe("HT27-AC-5 runCheck nối thước vào luồng, mã thoát, tin webhook", () => {
  const KQ = {
    hong: { status: "hong", hong: 2, tong: 2, nguong: 2, cuaSoPhut: 60 },
    on: { status: "on", hong: 0, tong: 2, nguong: 2, cuaSoPhut: 60 },
    "khong-do-duoc": { status: "khong-do-duoc", reason: "không có tệp nhật ký cloud-sync.log", nguong: 2, cuaSoPhut: 60 },
  };
  async function kiemMaTran(mod) {
    let o = 0;
    for (const [tt, cs] of Object.entries(KQ))
      for (const json of [false, true])
        for (const [tenSo, so] of [["nguồn tươi", SO_RONG], ["một nguồn quá hạn", SO_QUA_HAN]]) {
          const ten = `ô ${tt} × ${json ? "json" : "chữ"} × ${tenSo}`;
          const goc = await mod.runCheck(so, { now: NOW, json });
          const r = await mod.runCheck(so, { now: NOW, json, cloudSync: cs });
          const quaHan = so === SO_QUA_HAN;
          assert.equal(goc.exitCode, quaHan ? 1 : 0, `${ten}: tiền đề — sổ giả cho exitCode ${goc.exitCode}`);
          assert.equal(r.exitCode, quaHan || tt === "hong" ? 1 : 0, `${ten}: exitCode ${r.exitCode}`);
          const vaoErr = tt === "hong" || json;
          const tren = [...r.stdout, ...r.stderr].filter((l) => l.includes("Đồng bộ cloud"));
          assert.equal(tren.length, 1, `${ten}: ${tren.length} dòng «Đồng bộ cloud» trên hai luồng`);
          assert.ok((vaoErr ? r.stderr : r.stdout).includes(tren[0]), `${ten}: dòng nằm sai luồng (mong ${vaoErr ? "stderr" : "stdout"})`);
          const than = r.stderr.join("\n");
          assert.equal(than.includes("⚠️ Đồng bộ cloud: hỏng"), tt === "hong", `${ten}: thân tin webhook «${than}»`);
          if (json) assert.deepEqual(JSON.parse(r.stdout.join("\n")), JSON.parse(goc.stdout.join("\n")), `${ten}: stdout json khác khi không có thước`);
          o++;
        }
    return o;
  }
  test("HT27-AC-5 ma trận 12 ô", async () => {
    const o = await kiemMaTran(that);
    assert.equal(o, 12);
    console.log(`HT27-AC-5: ${o}/12 ô đạt`);
  });
  test("HT27-AC-5 chiều đỏ: dòng vào stdout ở json → ô json đỏ", async () => {
    const mod = await napDotBien([["(csHong || json ? stderr : stdout).push(dongCloudSync", "(csHong ? stderr : stdout).push(dongCloudSync"]]);
    await phaiDo(kiemMaTran, mod, /× json ×/);
  });
  test("HT27-AC-5 chiều đỏ: hỏng không đổi exitCode → ô hong × nguồn tươi đỏ", async () => {
    await phaiDo(kiemMaTran, await napDotBien([["exitCode: csHong || bad.length", "exitCode: bad.length"]]), /ô hong × chữ × nguồn tươi: exitCode/);
  });
});

// =====================================================================================================================
describe("HT27-AC-6 lệnh --chi-cloud-sync không cần DB, báo webhook", () => {
  async function kiemCli(file) {
    const hook = await mayChuWebhook();
    try {
      const env = { ...ENV_GOC, WEBHOOK_URL: hook.url, DATABASE_URL: "postgres://x:x@127.0.0.1:1/x" };
      const fHong = ghiTep(nhatKy(luot(phutTruoc(40), 1), luot(phutTruoc(10), 2)));
      const a = await chay(file, ["--chi-cloud-sync", "--now", NOW.toISOString()], { ...env, CLOUD_SYNC_LOG: fHong });
      assert.equal(a.code, 1, `ca hỏng: thoát ${a.code} — ${a.stderr}`);
      assert.deepEqual(dongKhongRong(a.stderr), [dongCo(a.stderr)[0]], `ca hỏng: stderr phải đúng một dòng hỏng — «${a.stderr}»`);
      assert.match(a.stderr, /^⚠️ Đồng bộ cloud: hỏng — 2\/2/, "ca hỏng: dòng hỏng");
      assert.equal(hook.posts.length, 1, `ca hỏng: máy chủ nhận ${hook.posts.length} POST, mong 1`);
      assert.match(JSON.parse(hook.posts[0]).text, /⚠️ Đồng bộ cloud: hỏng/, "ca hỏng: thân POST");
      const fOn = ghiTep(nhatKy(luot(phutTruoc(40), 0), luot(phutTruoc(10), 1)));
      const b = await chay(file, ["--chi-cloud-sync", "--now", NOW.toISOString()], { ...env, CLOUD_SYNC_LOG: fOn });
      assert.equal(b.code, 0, `ca ổn: thoát ${b.code} — ${b.stderr}`);
      assert.deepEqual(dongKhongRong(b.stdout), ["Đồng bộ cloud: ổn — 1/2 lượt sync-cloud hỏng trong 60 phút (ngưỡng 2)"], "ca ổn: stdout");
      assert.equal(hook.posts.length, 1, `ca ổn: máy chủ nhận thêm ${hook.posts.length - 1} POST, mong 0`);
    } finally {
      await hook.dong();
    }
  }
  test("HT27-AC-6 hỏng → thoát 1 + đúng 1 POST; ổn → thoát 0, 0 POST; DATABASE_URL cổng đóng", () => kiemCli(NGUON));
  test("HT27-AC-6 chiều đỏ: cờ lạ → thoát 1 «cờ lạ»", async () => {
    const r = await chay(NGUON, ["--chi-cloud-sinc"], { ...ENV_GOC });
    assert.equal(r.code, 1);
    assert.match(r.stderr, /cờ lạ: --chi-cloud-sinc/);
  });
  test("HT27-AC-6 chiều đỏ: chế độ chi thiếu nhánh webhook → ca hỏng đỏ vì 0 POST", async () => {
    const file = banDotBien([[
      "return ketThuc({ exitCode: hong ? 1 : 0, stdout: hong ? [] : [dong], stderr: hong ? [dong] : [] });",
      "for (const l of hong ? [] : [dong]) console.log(l); for (const l of hong ? [dong] : []) console.error(l); process.exit(hong ? 1 : 0);",
    ]]);
    await phaiDo(kiemCli, file, /ca hỏng: máy chủ nhận 0 POST/);
  });
});

// =====================================================================================================================
describe("HT27-AC-8 audit-all hiện dòng Đồng bộ cloud", () => {
  const FAKES = {
    date: `if [ "$#" -eq 1 ] && [ "$1" = "+%Y-%m-%d %H:%M" ]; then echo "2026-12-20 12:00"; else PATH=/usr/bin:/bin exec date "$@"; fi`,
    docker: `echo "\${FAKE_DB_VALUE:-5}"`,
    curl: `for a in "$@"; do case "$a" in %{http_code}) printf '200'; exit 0;; esac; done; echo '{}'`,
    launchctl: `exit 0`,
    security: `exit 44`,
  };
  function writeExe(file, body) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, `#!/bin/bash\n${body}\n`);
    chmodSync(file, 0o755);
  }
  /** Chạy nguyên audit-all.sh trong hộp. node: {ma, dong} | null (không có node). */
  function chayAudit(node, scriptText) {
    const root = thuMucTam("audit");
    const tree = path.join(root, "tree");
    const bin = path.join(root, "bin");
    const log = path.join(root, "node.log");
    mkdirSync(path.join(tree, "scripts"), { recursive: true });
    mkdirSync(path.join(tree, "pipeline/logs"), { recursive: true });
    mkdirSync(path.join(root, "home"), { recursive: true });
    const script = path.join(tree, "scripts/audit-all.sh");
    if (scriptText) writeFileSync(script, scriptText);
    else copyFileSync(AUDIT, script);
    writeFileSync(path.join(tree, "scripts/check-freshness.mjs"), "// chỗ đặt cho điều kiện -f; node giả không đọc tệp này\n");
    writeFileSync(log, "");
    for (const [n, b] of Object.entries(FAKES)) writeExe(path.join(bin, n), b);
    if (node)
      writeExe(path.join(bin, "node"), `printf '%s\\n' "ARGS $* | CLOUD_SYNC_LOG=$CLOUD_SYNC_LOG | WEBHOOK_URL=[$WEBHOOK_URL]" >> "${log}"
[ -n "$FAKE_NODE_DONG" ] && printf '%s\\n' "$FAKE_NODE_DONG"
exit $FAKE_NODE_MA`);
    const env = { PATH: `${bin}:/usr/bin:/bin`, HOME: path.join(root, "home"), TMPDIR: root, LANG: "en_US.UTF-8" };
    if (node) Object.assign(env, { FAKE_NODE_MA: String(node.ma), FAKE_NODE_DONG: node.dong });
    const r = spawnSync("/bin/bash", [script], { env, encoding: "utf8", timeout: 120_000 });
    return { out: r.stdout, nodeLog: readFileSync(log, "utf8"), tree, env };
  }
  const b2 = (out) => {
    const s = out.split("\n");
    return s.slice(s.findIndex((l) => l.startsWith("B2.")), s.findIndex((l) => l.startsWith("B3.")));
  };
  const tongKet = (out) => {
    const m = out.match(/TỔNG KẾT: (\d+) PASS · (\d+) FAIL · (\d+) LIMITED/);
    assert.ok(m, `không có dòng TỔNG KẾT:\n${out}`);
    return m.slice(1).map(Number);
  };
  const CA = [
    { ten: "ca (0, ổn)", node: { ma: 0, dong: "Đồng bộ cloud: ổn — 0/2 lượt sync-cloud hỏng trong 60 phút (ngưỡng 2)" }, dau: "✅", lech: [0, 0, 0] },
    { ten: "ca (1, hỏng)", node: { ma: 1, dong: "⚠️ Đồng bộ cloud: hỏng — 2/2 lượt sync-cloud hỏng trong 60 phút (ngưỡng 2)" }, dau: "❌", lech: [-1, 1, 0] },
    { ten: "ca (0, không đo được)", node: { ma: 0, dong: "Đồng bộ cloud: không đo được — không có tệp nhật ký cloud-sync.log" }, dau: "⚠️", lech: [-1, 0, 1] },
    { ten: "ca (3, rỗng)", node: { ma: 3, dong: "" }, dau: "⚠️", lech: [-1, 0, 1] },
    { ten: "ca không có node", node: null, dau: "⚠️", lech: [-1, 0, 1] },
  ];
  function kiemAudit(scriptText) {
    let moc = null;
    for (const ca of CA) {
      const r = chayAudit(ca.node, scriptText);
      const dong = b2(r.out).filter((l) => l.includes("Đồng bộ cloud"));
      assert.equal(dong.length, 1, `${ca.ten}: ${dong.length} dòng «Đồng bộ cloud» trong B2:\n${b2(r.out).join("\n")}`);
      assert.ok(dong[0].startsWith(`  ${ca.dau} `), `${ca.ten}: dòng «${dong[0]}», mong mở bằng ${ca.dau}`);
      if (ca.node) {
        const goi = r.nodeLog.split("\n").filter((l) => l.startsWith("ARGS "));
        assert.equal(goi.length, 1, `${ca.ten}: node giả được gọi ${goi.length} lần`);
        assert.match(goi[0], /--chi-cloud-sync/, `${ca.ten}: thiếu cờ --chi-cloud-sync — «${goi[0]}»`);
        assert.ok(goi[0].includes(`CLOUD_SYNC_LOG=${path.join(r.tree, "pipeline/logs/cloud-sync.log")} `), `${ca.ten}: CLOUD_SYNC_LOG sai — «${goi[0]}»`);
        assert.ok(goi[0].includes("WEBHOOK_URL=[]"), `${ca.ten}: audit-all không được để lệnh con gửi webhook — «${goi[0]}»`);
      }
      const tk = tongKet(r.out);
      const dem = [/^ {2}✅ /, /^ {2}❌ /, /^ {2}⚠️ /].map((re) => r.out.split("\n").filter((l) => re.test(l)).length);
      assert.deepEqual(tk, dem, `${ca.ten}: TỔNG KẾT ${tk} khác số dòng ${dem}`);
      if (!moc) moc = tk;
      else assert.deepEqual(tk.map((v, i) => v - moc[i]), ca.lech, `${ca.ten}: TỔNG KẾT lệch ${tk} so với ca (0, ổn) ${moc}`);
    }
    return CA.length;
  }
  test("HT27-AC-8 năm ca: ✅ ❌ ⚠️ ⚠️ ⚠️, đúng cờ và đường nhật ký, TỔNG KẾT đếm đúng", (t) => {
    const coNode = spawnSync("/bin/bash", ["-c", "command -v node"], { env: { PATH: "/usr/bin:/bin" } }).status === 0;
    if (coNode) return t.skip("BỎ QUA — /usr/bin hay /bin có node thật, không dựng được ca «không có node»; lượt này CHƯA đạt");
    assert.equal(kiemAudit(), 5);
  });
  test("HT27-AC-8 chiều đỏ: coi mã 0 là PASS bất kể dòng → ca (0, không đo được) đỏ", () => {
    const goc = readFileSync(AUDIT, "utf8");
    const cu = `elif [ "$CS_MA" = 0 ] && [[ "$CS_DONG" == "Đồng bộ cloud: ổn"* ]]; then pass`;
    assert.equal(goc.split(cu).length - 1, 1, "đột biến: không thấy nhánh PASS trong audit-all.sh");
    assert.throws(() => kiemAudit(goc.replace(cu, `elif [ "$CS_MA" = 0 ]; then pass`)), /ca \(0, không đo được\)/);
  });
});

// =====================================================================================================================
describe("HT27-AC-9 đường nhật ký mặc định từ worktree", () => {
  const git = (cwd, ...a) => {
    const r = spawnSync("git", ["-c", "user.email=t@t", "-c", "user.name=t", "-c", "core.hooksPath=/dev/null", ...a], { cwd, encoding: "utf8" });
    assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
    return r.stdout;
  };
  function dungKho() {
    const goc = thuMucTam("git");
    const chinh = path.join(goc, "chinh");
    mkdirSync(path.join(chinh, "scripts"), { recursive: true });
    git(goc, "init", "-q", "-b", "main", chinh);
    git(chinh, "commit", "-q", "--allow-empty", "-m", "goc");
    const wt = path.join(goc, "wt");
    git(chinh, "worktree", "add", "-q", "-b", "nhanh", wt);
    mkdirSync(path.join(wt, "scripts"), { recursive: true });
    const ngoai = path.join(goc, "ngoai", "scripts");
    mkdirSync(ngoai, { recursive: true });
    return { chinh, wt, ngoai };
  }
  function kiemDuong(mod) {
    const { chinh, wt, ngoai } = dungKho();
    const mong = path.join(realpathSync(chinh), "pipeline/logs/cloud-sync.log");
    assert.equal(mod.duongLogMacDinh(path.join(wt, "scripts")), mong, "ca worktree: phải trỏ checkout chính");
    assert.equal(mod.duongLogMacDinh(path.join(chinh, "scripts")), mong, "ca checkout chính: phải trỏ chính nó");
    assert.equal(
      mod.duongLogMacDinh(ngoai),
      path.join(path.dirname(ngoai), "pipeline/logs/cloud-sync.log"),
      "ca ngoài kho git: phải rơi về chính cây",
    );
  }
  test("HT27-AC-9 worktree → checkout chính; checkout chính → chính nó; ngoài git → chính cây", () => kiemDuong(that));
  test("HT27-AC-9 chiều đỏ: dùng --show-toplevel → ca worktree đỏ", async () => {
    await phaiDo(kiemDuong, await napDotBien([["\"--git-common-dir\"]", "\"--show-toplevel\"]"]]), /ca worktree/);
  });
});
