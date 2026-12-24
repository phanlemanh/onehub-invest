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
const dBuoc = (buoc, ma, giay = 12) =>
  [`JOB STEP [cloud-sync] bước ${buoc} mã ${ma} giây ${giay} nhanh 0`, ...(ma !== 0 ? [`JOB FAIL [cloud-sync] bước ${buoc} mã ${ma}`] : [])];
/** Một lượt job: dòng giờ (trừ khi chết sớm), vài dòng sync, bước sync-cloud, rồi bước khác (mặc định push-ops-facts mã 1).
 *  `t` là giờ BẮT ĐẦU; giờ kết thúc = t + giay. */
function luot(t, ma, { chetSom = false, khac = 1, giay = 12 } = {}) {
  return [
    ...(chetSom ? [] : [dBatDau(t), "đẩy listings: 1200 dòng", "đẩy sale_offers: 300 dòng"]),
    ...dBuoc("sync-cloud", ma, giay),
    ...dBuoc("push-ops-facts", khac),
    "JOB STEP [cloud-sync] bước do-hang-ngay mã 0 giây 43 nhanh 0",
  ];
}
/** Lượt có dòng giờ mà không có dòng JOB STEP của sync-cloud: bị giết, máy tắt, hay đang chạy. */
const luotMatKet = (t) => [dBatDau(t), "đẩy listings: 1200 dòng"];
/** Hai dòng cloud-sync.sh in TRƯỚC bước sync-cloud: job mới đã bắt đầu. */
const DAU_JOB = [
  ["dòng bước ha-bung-het-han", "JOB STEP [cloud-sync] bước ha-bung-het-han mã 0 giây 1 nhanh 0"],
  ["dòng bỏ bước phụ", "bước phụ: chạy lúc 2026-12-20 18:00, bỏ trong lượt này"],
];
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
describe("HT27-AC-1 hai lượt gần nhất đều hỏng thì đỏ tới khi có lượt tốt", () => {
  const MA = [1, 2, 137];
  // Chuỗi lượt theo thứ tự thời gian, T = tốt, H = hỏng; số sau là chuỗi hỏng liên tiếp tính từ lượt cuối.
  const CHUOI = [
    ["T", "on", 0], ["H", "on", 1], ["TH", "on", 1], ["HT", "on", 0], ["HH", "hong", 2], ["HTH", "on", 1], ["THH", "hong", 2],
    ["HHT", "on", 0], ["HHTH", "on", 1], ["HHH", "hong", 3], ["TTTT", "on", 0],
  ];
  function kiemChuoi(mod) {
    let o = 0;
    for (const [chuoi, tt, lien] of CHUOI)
      for (const ma of MA) {
        // Lượt cách nhau 70 phút (hơn một giờ): luật không được phụ thuộc cửa sổ. Lượt cuối kết thúc 5 phút trước.
        // Mọi lượt xen bước push-ops-facts mã 1 (không được đếm).
        const text = nhatKy(...[...chuoi].map((c, i) => luot(phutTruoc(5.2 + 70 * (chuoi.length - 1 - i)), c === "H" ? ma : 0)));
        const r = mod.xetCloudSync(mod.dungLuot(text, NOW), { now: NOW });
        assert.deepEqual([r.status, r.lien], [tt, lien], `ca chuỗi ${chuoi} mã ${ma} (xen dòng push-ops-facts mã 1): ${r.status} ${r.lien}, mong ${tt} ${lien}`);
        o++;
      }
    return o;
  }
  const DONG = [
    [[luot(phutTruoc(40), 1), luot(phutTruoc(10.2), 137)], "⚠️ Đồng bộ cloud: hỏng — 2 lượt sync-cloud gần nhất đều hỏng (ngưỡng 2 lượt liên tiếp), lượt cuối kết thúc 10 phút trước"],
    [[luot(phutTruoc(40), 0), luot(phutTruoc(10.2), 1)], "Đồng bộ cloud: ổn — 1 lượt sync-cloud gần nhất hỏng (ngưỡng 2 lượt liên tiếp), lượt cuối kết thúc 10 phút trước"],
    [[luot(phutTruoc(40), 1), luot(phutTruoc(10.2), 0)], "Đồng bộ cloud: ổn — lượt sync-cloud gần nhất tốt, lượt cuối kết thúc 10 phút trước"],
  ];
  test("HT27-AC-1 ma trận 11 chuỗi lượt × mã {1,2,137}", () => {
    const o = kiemChuoi(that);
    assert.equal(o, 33);
    console.log(`HT27-AC-1: ${o}/33 ô đạt`);
  });
  test("HT27-AC-1 dòng in nguyên văn: hỏng, ổn còn một lượt hỏng, ổn", () => {
    for (const [cac, dong] of DONG) assert.equal(that.dongCloudSync(that.xetCloudSync(that.dungLuot(nhatKy(...cac), NOW), { now: NOW })), dong);
  });
  test("HT27-AC-1 nhật ký rỗng → không đo được", () => {
    assert.equal(that.xetCloudSync(that.dungLuot("", NOW), { now: NOW }).status, "khong-do-duoc");
  });

  // Hai lượt hỏng rồi job chết hẳn: không có lượt tốt nào nên vẫn đỏ, dòng nói lượt cuối đã lâu.
  function kiemGiuDo(mod) {
    const r = mod.xetCloudSync(mod.dungLuot(nhatKy(luot(phutTruoc(340), 1), luot(phutTruoc(300.2), 1)), NOW), { now: NOW });
    assert.equal(r.status, "hong", `ca giữ đỏ 5 giờ: trạng thái ${r.status}`);
    assert.match(mod.dongCloudSync(r), /lượt cuối kết thúc 300 phút trước$/, "ca giữ đỏ 5 giờ: dòng in");
  }
  test("HT27-AC-1 hai lượt hỏng rồi không lượt nào nữa: giữ đỏ", () => kiemGiuDo(that));

  // Sự cố thật 16/12: hai lượt liền nhau hỏng vì quá trần 1500 s. Giờ và số giây chép từ nhật ký thật. Kết thúc: 16:21:32Z (hỏng),
  // 17:06:52Z (hỏng), 17:34:58Z (tốt).
  const SU_CO_1612 = nhatKy(
    luot(new Date("2026-12-16T15:56:11.633Z"), 1, { giay: 1521 }),
    luot(new Date("2026-12-16T16:41:34.490Z"), 1, { giay: 1518 }),
    luot(new Date("2026-12-16T17:24:39.900Z"), 0, { giay: 619 }),
  );
  function kiemSuCo1612(mod) {
    const MOC = [
      ["17:06:51", "on", 1],
      ["17:07:00", "hong", 2],
      ["17:15:00", "hong", 2],
      ["17:21:33", "hong", 2],
      ["17:30:00", "hong", 2],
      ["17:34:57", "hong", 2],
      ["17:35:00", "on", 0],
      ["17:40:00", "on", 0],
    ];
    for (const [gio, tt, lien] of MOC) {
      const r = mod.xetCloudSync(mod.dungLuot(SU_CO_1612, null), { now: new Date(`2026-12-16T${gio}.500Z`) });
      assert.deepEqual([r.status, r.lien], [tt, lien], `ca 16/12 lúc ${gio}: ${r.status} ${r.lien}, mong ${tt} ${lien}`);
    }
    return MOC.length;
  }
  test("HT27-AC-1 sự cố 16/12: đỏ từ lúc lượt hỏng thứ hai kết thúc tới lúc lượt tốt kết thúc", () => assert.equal(kiemSuCo1612(that), 8));
  test("HT27-AC-1 chiều đỏ: chỉ xét lượt kết thúc trong 60 phút (luật cũ) → ca 16/12 lúc 17:21:33 đỏ", async () => {
    await phaiDo(kiemSuCo1612, await napDotBien([["l.ket && l.ket.getTime() <= den);\n  const cuoi", "l.ket && l.ket.getTime() <= den && l.ket.getTime() > tu);\n  const cuoi"]]), /ca 16\/12 lúc 17:21:33/);
  });
  test("HT27-AC-1 chiều đỏ: không có lượt mới thì thôi đỏ → ca giữ đỏ đỏ", async () => {
    await phaiDo(kiemGiuDo, await napDotBien([["const hong = lien >= nguong ||", "const hong = (lien >= nguong && cuoi.ket.getTime() > tu) ||"]]), /ca giữ đỏ 5 giờ/);
  });
  test("HT27-AC-1 chiều đỏ: so > ở ngưỡng → ca HH đỏ", async () => {
    await phaiDo(kiemChuoi, await napDotBien([["lien >= nguong", "lien > nguong"]]), /ca chuỗi HH mã 1/);
  });
  test("HT27-AC-1 chiều đỏ: đếm tổng lượt hỏng thay vì chuỗi liền nhau → ca HT đỏ", async () => {
    await phaiDo(kiemChuoi, await napDotBien([["while (lien < xong.length && xong.at(-1 - lien).ma !== 0) lien++;", "lien = xong.filter((l) => l.ma !== 0).length;"]]), /ca chuỗi HT mã 1/);
  });
  test("HT27-AC-1 chiều đỏ: đếm cả bước khác → ca xen dòng đỏ", async () => {
    await phaiDo(kiemChuoi, await napDotBien([["bước sync-cloud mã (", "bước (?:sync-cloud|push-ops-facts) mã ("]]), /xen dòng/);
  });
});

// =====================================================================================================================
describe("HT27-AC-2 lượt thiếu dòng", () => {
  const T1 = new Date("2026-12-20T11:10:00.123Z");
  const T3 = new Date("2026-12-20T11:41:00.456Z");
  function kiemGiuaTep(mod) {
    const text = nhatKy(luot(T1, 0), luot(null, 1, { chetSom: true }), luot(T3, 0));
    const ls = mod.dungLuot(text, NOW);
    assert.equal(ls.length, 3, `ca giữa tệp: dựng ${ls.length} lượt, mong 3`);
    assert.equal(ls[1].ma, 1, "ca giữa tệp: lượt chết sớm phải mang mã 1");
    assert.equal(ls[1].ket?.getTime(), T3.getTime(), `ca giữa tệp: lượt chết sớm mang giờ ${ls[1].ket?.toISOString()}, mong giờ lượt kế ${T3.toISOString()}`);
  }
  function kiemCuoiTep(mod) {
    const mtime = new Date("2026-12-20T11:59:00.000Z");
    const f = ghiTep(nhatKy(luot(phutTruoc(30), 1), luot(null, 2, { chetSom: true }), luot(null, 137, { chetSom: true })), { mtime });
    const ls = mod.dungLuot(readFileSync(f, "utf8"), statSync(f).mtime);
    assert.equal(ls.length, 3, `ca cuối tệp: dựng ${ls.length} lượt, mong 3`);
    assert.equal(ls[2].ket?.getTime(), mtime.getTime(), `ca cuối tệp: lượt cuối mang giờ ${ls[2].ket?.toISOString()}, mong giờ sửa tệp`);
    const r = mod.docCloudSync({ now: NOW, env: {}, tep: f });
    assert.equal(r.status, "hong", `ca cuối tệp: trạng thái ${r.status}, mong hong`);
    assert.equal(r.lien, 3, `ca cuối tệp: chuỗi ${r.lien}, mong 3`);
  }
  test("HT27-AC-2 lượt chết sớm giữa tệp mang giờ dòng sync bắt đầu kế tiếp", () => kiemGiuaTep(that));
  test("HT27-AC-2 lượt chết sớm cuối tệp mang giờ sửa tệp; một hỏng + hai chết sớm = hỏng, chuỗi 3", () => kiemCuoiTep(that));
  test("HT27-AC-2 chiều đỏ: bỏ qua lượt không giờ → ca cuối tệp đỏ", async () => {
    await phaiDo(kiemCuoiTep, await napDotBien([["    luot.push(som);\n", ""]]), /ca cuối tệp/);
  });
  test("HT27-AC-2 chiều đỏ: gán giờ dòng sync bắt đầu TRƯỚC đó → ca giữa tệp đỏ", async () => {
    const mod = await napDotBien([["    luot.push(som);\n", "    som.ket = luot.at(-1)?.batDau ?? null;\n    luot.push(som);\n"], ["for (const o of cho) o.ket = t;", ""]]);
    await phaiDo(kiemGiuaTep, mod, /ca giữa tệp/);
  });

  // Lượt mất dòng kết: bị giết (kill -9) hay máy tắt. Biết là chết khi job kế để lại dấu; giờ kết = dòng «sync bắt đầu» kế tiếp.
  function kiemMatKet(mod) {
    const A = phutTruoc(50);
    const B = phutTruoc(20);
    const ls = mod.dungLuot(nhatKy(luotMatKet(A), luot(B, 1)), NOW);
    assert.equal(ls.length, 2, `ca bị giết: dựng ${ls.length} lượt, mong 2`);
    assert.deepEqual([ls[0].ma, ls[0].matKet, ls[0].ket?.getTime()], [null, true, B.getTime()], "ca bị giết: lượt đầu phải mất dòng kết, giờ kết là giờ lượt kế");
    const r = mod.xetCloudSync(ls, { now: NOW });
    assert.deepEqual([r.status, r.lien, r.matKet], ["hong", 2, 1], `ca bị giết: ${r.status} chuỗi ${r.lien}, mất kết ${r.matKet}`);
    assert.equal(mod.dongCloudSync(r), "⚠️ Đồng bộ cloud: hỏng — 2 lượt sync-cloud gần nhất đều hỏng (ngưỡng 2 lượt liên tiếp), lượt cuối kết thúc 19 phút trước, 1 lượt mất dòng kết", "ca bị giết: dòng in");
    let o = 1;
    // Sự cố thật 23/11: lượt bị giết, lượt kế chết trước dòng giờ. Dòng kết ấy KHÔNG phải của lượt bị giết.
    for (const [ten, dau] of DAU_JOB) {
      const C = phutTruoc(5);
      const l3 = mod.dungLuot(nhatKy(luotMatKet(A), [dau], luot(null, 1, { chetSom: true }), luot(C, 0)), NOW);
      assert.deepEqual(
        l3.map((l) => [l.ma, l.chetSom, l.matKet, l.ket?.getTime()]),
        [[null, false, true, C.getTime()], [1, true, false, C.getTime()], [0, false, false, C.getTime() + 12_000]],
        `ca 23/11 (${ten}): gán nhầm dòng kết`,
      );
      o++;
    }
    return o;
  }
  // Lượt cuối tệp chưa có dòng kết: đang chạy thì không đếm và nói ra; đủ 60 phút mà chưa có dòng kết thì hỏng.
  function kiemDangChay(mod) {
    const CA = [
      ["ca đang chạy 10 phút, trước đó 1 hỏng", [luot(phutTruoc(40.2), 1), luotMatKet(phutTruoc(10))], "on",
        "Đồng bộ cloud: ổn — 1 lượt sync-cloud gần nhất hỏng (ngưỡng 2 lượt liên tiếp), lượt cuối kết thúc 40 phút trước, 1 lượt bắt đầu 10 phút trước chưa có dòng kết"],
      ["ca đang chạy 10 phút, trước đó 2 hỏng (không làm tắt đỏ)", [luot(phutTruoc(80), 1), luot(phutTruoc(40.2), 1), luotMatKet(phutTruoc(10))], "hong",
        "⚠️ Đồng bộ cloud: hỏng — 2 lượt sync-cloud gần nhất đều hỏng (ngưỡng 2 lượt liên tiếp), lượt cuối kết thúc 40 phút trước, 1 lượt bắt đầu 10 phút trước chưa có dòng kết"],
      ["ca đang chạy 59 phút, không lượt nào kết thúc", [luotMatKet(phutTruoc(59))], "khong-do-duoc",
        "Đồng bộ cloud: không đo được — không có lượt sync-cloud nào kết thúc trong 60 phút, 1 lượt bắt đầu 59 phút trước chưa có dòng kết"],
      ["ca treo 60 phút", [luotMatKet(phutTruoc(60))], "hong",
        "⚠️ Đồng bộ cloud: hỏng — 1 lượt bắt đầu 60 phút trước chưa có dòng kết (mức 60 phút)"],
      ["ca treo 300 phút sau một lượt tốt", [luot(phutTruoc(320.2), 0), luotMatKet(phutTruoc(300))], "hong",
        "⚠️ Đồng bộ cloud: hỏng — 1 lượt bắt đầu 300 phút trước chưa có dòng kết (mức 60 phút); lượt sync-cloud gần nhất tốt, lượt cuối kết thúc 320 phút trước"],
      // Cùng một lượt chết giữa chừng: job kế chưa để lại dấu thì đỏ; để lại dấu rồi thì là một lượt mất dòng kết quá mức chờ, vẫn đỏ.
      ["ca chết giữa chừng 605 phút, job kế chưa bắt đầu", [luotMatKet(phutTruoc(605))], "hong",
        "⚠️ Đồng bộ cloud: hỏng — 1 lượt bắt đầu 605 phút trước chưa có dòng kết (mức 60 phút)"],
      ["ca chết giữa chừng 605 phút, job kế đã bắt đầu", [luotMatKet(phutTruoc(605)), [DAU_JOB[0][1]]], "hong",
        "⚠️ Đồng bộ cloud: hỏng — 1 lượt sync-cloud gần nhất hỏng (ngưỡng 2 lượt liên tiếp), lượt cuối kết thúc 0 phút trước, 1 lượt mất dòng kết, 1 lượt hỏng quá mức 60 phút"],
      ["ca chết giữa chừng 20 phút, job kế đã bắt đầu", [luotMatKet(phutTruoc(20)), [DAU_JOB[0][1]]], "on",
        "Đồng bộ cloud: ổn — 1 lượt sync-cloud gần nhất hỏng (ngưỡng 2 lượt liên tiếp), lượt cuối kết thúc 0 phút trước, 1 lượt mất dòng kết"],
      // Mức chờ đi theo CLOUD_SYNC_HONG_PHUT.
      ["ca 31 phút, mức chờ 30", [luotMatKet(phutTruoc(31))], "hong",
        "⚠️ Đồng bộ cloud: hỏng — 1 lượt bắt đầu 31 phút trước chưa có dòng kết (mức 30 phút)", 30],
      ["ca 61 phút, mức chờ 120", [luotMatKet(phutTruoc(61))], "khong-do-duoc",
        "Đồng bộ cloud: không đo được — không có lượt sync-cloud nào kết thúc trong 120 phút, 1 lượt bắt đầu 61 phút trước chưa có dòng kết", 120],
    ];
    for (const [ten, cac, tt, dong, choPhut = 60] of CA) {
      const r = mod.xetCloudSync(mod.dungLuot(nhatKy(...cac), NOW), { now: NOW, choPhut });
      assert.equal(r.status, tt, `${ten}: trạng thái ${r.status}, mong ${tt}`);
      assert.equal(mod.dongCloudSync(r), dong, `${ten}: dòng in`);
    }
    return CA.length;
  }
  // Đỏ vì treo cũng giữ tới khi có lượt tốt: lượt 10:00 dài 4000 giây rồi hỏng, lượt sau tốt. Lượt dài mà TỐT thì thôi đỏ ngay.
  function kiemTreoKhep(mod) {
    const A = new Date("2026-12-20T10:00:00.000Z");
    const text = (ma) => nhatKy(luot(new Date("2026-12-20T09:45:00.000Z"), 0), luot(A, ma, { giay: 4000 }), luot(new Date("2026-12-20T11:22:00.000Z"), 0, { giay: 600 }));
    const MOC = [[1, "10:59", "khong-do-duoc"], [1, "11:00", "hong"], [1, "11:06", "hong"], [1, "11:07", "hong"], [1, "11:31", "hong"], [1, "11:33", "on"], [0, "11:06", "hong"], [0, "11:07", "on"]];
    for (const [ma, gio, tt] of MOC) {
      const r = mod.xetCloudSync(mod.dungLuot(text(ma), null), { now: new Date(`2026-12-20T${gio}:00.000Z`) });
      assert.equal(r.status, tt, `ca treo rồi khép mã ${ma} lúc ${gio}: trạng thái ${r.status}, mong ${tt}`);
    }
    return MOC.length;
  }
  // Job chết trước cả dòng giờ lẫn dòng kết: chỉ còn dấu mở job. Mỗi job in đúng một dấu, nên hai dấu liền nhau là một lượt mất.
  function kiemMatCaHai(mod) {
    for (const [ten, dau] of DAU_JOB) {
      const B = phutTruoc(10);
      const ls = mod.dungLuot(nhatKy(luot(phutTruoc(70), 0), [dau], [dau], luot(B, 1)), NOW);
      assert.deepEqual(ls.map((l) => [l.ma, l.matKet, l.ket?.getTime()]), [[0, false, phutTruoc(70).getTime() + 12_000], [null, true, B.getTime()], [1, false, B.getTime() + 12_000]], `ca mất cả hai dòng (${ten})`);
      assert.equal(mod.xetCloudSync(ls, { now: NOW }).status, "hong", `ca mất cả hai dòng (${ten}): trạng thái`);
      assert.equal(mod.dungLuot(nhatKy([dau], luot(phutTruoc(40), 0), [dau], luot(B, 0)), NOW).length, 2, `ca hai job lành có dấu (${ten}): không được thêm lượt`);
    }
    return DAU_JOB.length;
  }
  test("HT27-AC-2 đỏ vì treo giữ tới lượt tốt, kể cả khi lượt treo khép bằng hỏng", () => assert.equal(kiemTreoKhep(that), 8));
  test("HT27-AC-2 lượt mất cả dòng giờ lẫn dòng kết vẫn được đếm", () => assert.equal(kiemMatCaHai(that), 2));
  test("HT27-AC-2 chiều đỏ: lượt treo khép bằng hỏng thì thôi đỏ → ca treo rồi khép đỏ", async () => {
    await phaiDo(kiemTreoKhep, await napDotBien([["|| treo || quaMuc > 0", "|| treo"]]), /ca treo rồi khép mã 1 lúc 11:07/);
  });
  test("HT27-AC-2 chiều đỏ: bỏ qua hai dấu liền nhau → ca mất cả hai dòng đỏ", async () => {
    await phaiDo(kiemMatCaHai, await napDotBien([["else if (dau) {", "else if (false) {"]]), /ca mất cả hai dòng/);
  });
  // Dòng JOB STEP không có «giây <s>»: không tính được giờ kết từ nó, nên nhận giờ như lượt chết sớm.
  function kiemThieuGiay(mod) {
    const B = phutTruoc(10);
    const ls = mod.dungLuot(nhatKy([dBatDau(phutTruoc(30)), "JOB STEP [cloud-sync] bước sync-cloud mã 1"], luot(B, 0)), NOW);
    assert.deepEqual([ls.length, ls[0].ma, ls[0].ket?.getTime()], [2, 1, B.getTime()], "ca thiếu số giây: lượt phải giữ mã và mang giờ lượt kế");
  }
  test("HT27-AC-2 lượt mất dòng kết: đếm hỏng, giờ lượt kế; dòng kết của lượt chết sớm không gán nhầm", () => assert.equal(kiemMatKet(that), 3));
  test("HT27-AC-2 lượt đang chạy không đếm, không làm tắt đỏ, dòng in nói ra; đủ 60 phút chưa có dòng kết là hỏng", () => assert.equal(kiemDangChay(that), 10));
  test("HT27-AC-2 dòng kết thiếu số giây vẫn được đếm", () => kiemThieuGiay(that));
  test("HT27-AC-2 chiều đỏ: bỏ dấu job mới → ca 23/11 đỏ", async () => {
    await phaiDo(kiemMatKet, await napDotBien([["if (mo) boMo();\n      else if (dau) {", "if (dau) {"]]), /ca 23\/11/);
  });
  test("HT27-AC-2 chiều đỏ: bỏ qua lượt mất dòng kết → ca bị giết đỏ", async () => {
    await phaiDo(kiemMatKet, await napDotBien([["    cho.push(mo);\n    mo = null;", "    luot.splice(luot.indexOf(mo), 1);\n    mo = null;"]]), /ca bị giết/);
  });
  test("HT27-AC-2 chiều đỏ: lượt đang chạy tính như lượt tốt → ca không làm tắt đỏ đỏ", async () => {
    await phaiDo(kiemDangChay, await napDotBien([["let lien = 0;", "let lien = 0;\n  if (chay && xong.at(-2)?.ma) xong.push({ ket: chay.batDau, ma: 0 });"]]), /không làm tắt đỏ\): trạng thái on/);
  });
  test("HT27-AC-2 chiều đỏ: lượt treo không đổi trạng thái → ca treo đỏ", async () => {
    await phaiDo(kiemDangChay, await napDotBien([["lien >= nguong || treo ||", "lien >= nguong ||"]]), /ca treo 60 phút/);
  });
});

// =====================================================================================================================
describe("HT27-AC-3 mức chờ và biến môi trường", () => {
  const T = new Date("2026-12-20T10:00:00.000Z");
  function kiemMep(mod) {
    // Một lượt tốt kết thúc đúng T (bắt đầu 1500 s trước): số cũ hơn mức chờ thì không nói «ổn» nữa. Mép tính theo giờ KẾT THÚC.
    const f = ghiTep(nhatKy(luot(new Date(T.getTime() - 1500_000), 0, { giay: 1500 })));
    const o = [
      ["ca mép now−60′", new Date(T.getTime() + 60 * 60_000), "khong-do-duoc"],
      ["ca mép now−60′+1s", new Date(T.getTime() + 60 * 60_000 - 1000), "on"],
      ["ca mép đúng lúc kết thúc", T, "on"],
      ["ca mép 1s trước lúc kết thúc", new Date(T.getTime() - 1000), "khong-do-duoc"],
    ];
    for (const [ten, now, tt] of o) {
      const r = mod.docCloudSync({ now, env: {}, tep: f });
      assert.equal(r.status, tt, `${ten}: trạng thái ${r.status}, mong ${tt}`);
    }
    return o.length;
  }
  function kiemBien(mod) {
    const f = ghiTep(nhatKy(luot(phutTruoc(130), 0), luot(phutTruoc(110), 1), luot(phutTruoc(90), 1)));
    const r0 = mod.docCloudSync({ now: NOW, env: {}, tep: f });
    assert.deepEqual([r0.status, r0.lien], ["hong", 2], "ca cấu hình mặc định: 2 lượt gần nhất hỏng");
    const r1 = mod.docCloudSync({ now: NOW, env: { CLOUD_SYNC_HONG_N: "3", CLOUD_SYNC_HONG_PHUT: "120" }, tep: f });
    assert.deepEqual([r1.status, r1.lien], ["on", 2], "ca cấu hình CLOUD_SYNC_HONG_N=3: 2 lượt hỏng phải là ổn");
    const r2 = mod.docCloudSync({ now: NOW, env: { CLOUD_SYNC_HONG_N: "3" }, tep: f });
    assert.deepEqual([r2.status, r2.choPhut], ["khong-do-duoc", 60], "ca cấu hình CLOUD_SYNC_HONG_PHUT mặc định: lượt 90′ trước là quá mức chờ");
    let o = 3;
    for (const ten of ["CLOUD_SYNC_HONG_N", "CLOUD_SYNC_HONG_PHUT"])
      for (const v of ["0", "-1", "abc", "2.5"]) {
        assert.throws(() => mod.docCauHinhCloudSync({ [ten]: v }), new RegExp(ten), `ca cấu hình ${ten}=${v}: phải ném lỗi nêu tên biến`);
        o++;
      }
    return o;
  }
  test("HT27-AC-3 lượt tốt cũ hơn mức chờ là không đo được, mép theo giờ kết thúc", () => assert.equal(kiemMep(that), 4));
  test("HT27-AC-3 biến môi trường đổi ngưỡng, mức chờ; giá trị sai ném lỗi nêu tên biến", () => assert.equal(kiemBien(that), 11));
  test("HT27-AC-3 lệnh thật thoát 1 nêu tên biến với 8 giá trị sai", async () => {
    const f = ghiTep(nhatKy(luot(phutTruoc(10), 0)));
    for (const ten of ["CLOUD_SYNC_HONG_N", "CLOUD_SYNC_HONG_PHUT"])
      for (const v of ["0", "-1", "abc", "2.5"]) {
        const r = await chay(NGUON, ["--chi-cloud-sync", "--now", NOW.toISOString()], { ...ENV_GOC, CLOUD_SYNC_LOG: f, [ten]: v });
        assert.equal(r.code, 1, `ca CLI ${ten}=${v}: thoát ${r.code}`);
        assert.match(r.stderr, new RegExp(`${ten} phải là số nguyên`), `ca CLI ${ten}=${v}: stderr «${r.stderr.trim()}»`);
      }
  });
  test("HT27-AC-3 chiều đỏ: mép đóng ở now−60′ → ca mép đỏ", async () => {
    await phaiDo(kiemMep, await napDotBien([["cuoi.ket.getTime() <= tu", "cuoi.ket.getTime() < tu"]]), /ca mép now−60′:/);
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
      ["ca lượt cuối tốt nhưng cũ hơn mức chờ", ghiTep(nhatKy(luot(phutTruoc(300), 1), luot(phutTruoc(200), 0)))],
      ["ca chỉ một lượt hỏng, cũ hơn mức chờ", ghiTep(nhatKy(luot(phutTruoc(200), 1)))],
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
  test("HT27-AC-4 tệp vắng, rỗng, chỉ lượt cũ dưới ngưỡng → không đo được, lý do không lộ đường dẫn, mã thoát giữ nguyên", () => kiemKhongDo(that));
  test("HT27-AC-4 chiều đỏ: không đo được làm thoát 1 → ca đỏ", async () => {
    const mod = await napDotBien([["exitCode: csHong || bad.length", "exitCode: csHong || cloudSync?.status === \"khong-do-duoc\" || bad.length"]]);
    await phaiDo(kiemKhongDo, mod, /ca tệp vắng, không sao lưu: exitCode/);
  });
});

// =====================================================================================================================
describe("HT27-AC-5 runCheck nối thước vào luồng, mã thoát, tin webhook", () => {
  const KQ = {
    hong: { status: "hong", lien: 2, cuoiPhut: 10, nguong: 2, choPhut: 60 },
    on: { status: "on", lien: 0, cuoiPhut: 10, nguong: 2, choPhut: 60 },
    "khong-do-duoc": { status: "khong-do-duoc", reason: "không có tệp nhật ký cloud-sync.log", nguong: 2, choPhut: 60 },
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
      const env = { ...ENV_GOC, WEBHOOK_URL: hook.url, DATABASE_URL: "postgres://127.0.0.1:1/x" };
      const fHong = ghiTep(nhatKy(luot(phutTruoc(40), 1), luot(phutTruoc(10), 2)));
      const a = await chay(file, ["--chi-cloud-sync", "--now", NOW.toISOString()], { ...env, CLOUD_SYNC_LOG: fHong });
      assert.equal(a.code, 1, `ca hỏng: thoát ${a.code} — ${a.stderr}`);
      assert.deepEqual(dongKhongRong(a.stderr), [dongCo(a.stderr)[0]], `ca hỏng: stderr phải đúng một dòng hỏng — «${a.stderr}»`);
      assert.match(a.stderr, /^⚠️ Đồng bộ cloud: hỏng — 2 lượt/, "ca hỏng: dòng hỏng");
      assert.equal(hook.posts.length, 1, `ca hỏng: máy chủ nhận ${hook.posts.length} POST, mong 1`);
      assert.match(JSON.parse(hook.posts[0]).text, /⚠️ Đồng bộ cloud: hỏng/, "ca hỏng: thân POST");
      const fOn = ghiTep(nhatKy(luot(phutTruoc(40), 0), luot(phutTruoc(10.2), 1)));
      const b = await chay(file, ["--chi-cloud-sync", "--now", NOW.toISOString()], { ...env, CLOUD_SYNC_LOG: fOn });
      assert.equal(b.code, 0, `ca ổn: thoát ${b.code} — ${b.stderr}`);
      assert.deepEqual(dongKhongRong(b.stdout), ["Đồng bộ cloud: ổn — 1 lượt sync-cloud gần nhất hỏng (ngưỡng 2 lượt liên tiếp), lượt cuối kết thúc 10 phút trước"], "ca ổn: stdout");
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
    { ten: "ca (0, ổn)", node: { ma: 0, dong: "Đồng bộ cloud: ổn — lượt sync-cloud gần nhất tốt, lượt cuối kết thúc 5 phút trước" }, dau: "✅", lech: [0, 0, 0] },
    { ten: "ca (1, hỏng)", node: { ma: 1, dong: "⚠️ Đồng bộ cloud: hỏng — 2 lượt sync-cloud gần nhất đều hỏng (ngưỡng 2 lượt liên tiếp), lượt cuối kết thúc 5 phút trước" }, dau: "❌", lech: [-1, 1, 0] },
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
  test("HT27-AC-8 năm ca: ✅ ❌ ⚠️ ⚠️ ⚠️, đúng cờ và đường nhật ký, TỔNG KẾT đếm đúng", () => {
    const coNode = spawnSync("/bin/bash", ["-c", "command -v node"], { env: { PATH: "/usr/bin:/bin" } }).status === 0;
    assert.equal(coNode, false, "không kiểm được ở máy này: /usr/bin hay /bin có node thật nên không dựng được ca «không có node»");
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

// ---------- HT85 AC-9: lượt tăng dần hỏng xen kẽ lượt trọn xanh ----------
/** Một lượt job với dòng kiểu lượt và, khi hỏng, dòng SYNC FAIL đúng khuôn. */
function luotKieu(t, kieu, { pha = null, doi = false, giay = 60 } = {}) {
  return [
    "JOB STEP [cloud-sync] bước ha-bung-het-han mã 0 giây 0 nhanh 0",
    dBatDau(t),
    `  kiểu lượt: ${kieu}${kieu === "tron" ? " (lượt trước hỏng ở pha swap)" : ""}; trần 240 s`,
    ...(doi ? ["  đổi kiểu: tron (đổi 200001 dòng, quá 200000); trần 1500 s"] : []),
    ...(pha ? [`SYNC FAIL [${pha}] ${new Date(t.getTime() + giay * 1000).toISOString()}: lỗi thử`] : []),
    ...dBuoc("sync-cloud", pha ? 1 : 0, giay),
  ];
}
/** Sáu lượt cách 20 phút, tăng dần hỏng ở `pha` xen lượt trọn xanh; lượt cuối là lượt trọn xanh. */
const xenKe = (pha, o = {}) => nhatKy(...[6, 5, 4, 3, 2, 1].map((i) => (i % 2 ? luotKieu(phutTruoc(i * 20), "tron") : luotKieu(phutTruoc(i * 20), "tang-dan", { pha, ...o }))));
const xet = (mod, text, now = NOW) => mod.xetCloudSync(mod.dungLuot(text), { now });
function kiemXenKe(mod) {
  const r = xet(mod, xenKe("swap"));
  assert.equal(r.status, "hong", "HT85-AC-9 ba lượt tăng dần hỏng xen lượt trọn xanh mà thước không đỏ");
  assert.equal(r.lien, 0, "tiền đề: lượt cuối xanh, luật hai lượt liền không thấy gì");
  assert.equal(r.tangDanHong, 3);
  assert.match(mod.dongCloudSync(r), /^⚠️ Đồng bộ cloud: hỏng — lượt sync-cloud gần nhất tốt, .*; 3 lượt tăng dần hỏng trong 24 giờ$/);
}
function kiemLoiGui(mod) {
  assert.equal(xet(mod, xenKe("stage")).status, "on", "HT85-AC-9 lỗi lúc gửi bị tính là lượt tăng dần hỏng");
}
describe("HT85-AC-9 lượt tăng dần hỏng trong 24 giờ", () => {
  test("HT85-AC-9 xen kẽ lượt trọn xanh vẫn đỏ, dòng in nói số lượt; lỗi lúc gửi thì không", () => {
    kiemXenKe(that);
    kiemLoiGui(that);
  });
  test("HT85-AC-9 một lượt trong 24 giờ, hay lượt hỏng đã quá 24 giờ, hay lượt đã đổi sang trọn: không đỏ", () => {
    assert.equal(xet(that, nhatKy(luotKieu(phutTruoc(60), "tang-dan", { pha: "swap" }), luotKieu(phutTruoc(20), "tron"))).status, "on");
    assert.equal(xet(that, nhatKy(luotKieu(phutTruoc(25 * 60), "tang-dan", { pha: "swap" }), luotKieu(phutTruoc(60), "tang-dan", { pha: "swap" }), luotKieu(phutTruoc(20), "tron"))).status, "on");
    assert.equal(xet(that, xenKe("swap", { doi: true })).status, "on", "lượt đã đổi sang chép trọn không phải lượt tăng dần");
  });
  test("HT85-AC-9 lượt tăng dần bị giết giữa chừng cũng là lượt hỏng", () => {
    const giet = (p) => luotKieu(phutTruoc(p), "tang-dan").slice(0, 3);
    const r = xet(that, nhatKy(giet(120), luotKieu(phutTruoc(100), "tron"), giet(80), luotKieu(phutTruoc(20), "tron")));
    assert.equal(r.tangDanHong, 2);
    assert.equal(r.status, "hong");
  });
  test("HT85-AC-9 tăng dần đang bật mà lượt hỏng trước lúc chọn kiểu, xen lượt trọn xanh: vẫn đỏ; chưa bật thì không", () => {
    const som = (p, bat) => luotKieu(phutTruoc(p), "tang-dan", { pha: "catalog" }).flatMap((d) => (d.startsWith("  kiểu lượt:") ? (bat ? ["  kiểu đặt: tang-dan"] : []) : [d]));
    const nk = (bat) => nhatKy(som(100, bat), luotKieu(phutTruoc(80), "tron"), som(60, bat), luotKieu(phutTruoc(20), "tron"));
    assert.equal(xet(that, nk(true)).tangDanHong, 2);
    assert.equal(xet(that, nk(true)).status, "hong");
    assert.equal(xet(that, nk(false)).status, "on");
  });
  test("HT85-AC-9 chiều đỏ: bỏ luật đếm → ca xen kẽ đỏ; tính cả lỗi lúc gửi → ca lỗi mạng đỏ", async () => {
    await phaiDo(kiemXenKe, await napDotBien([[" || tangDanHong >= CLOUD_SYNC_MAC_DINH.tangDanHong", ""]]), /xen lượt trọn xanh mà thước không đỏ/);
    await phaiDo(kiemLoiGui, await napDotBien([[' && l.pha !== "stage"', ""]]), /lỗi lúc gửi bị tính/);
  });
  test("HT85-AC-9 nhật ký thật 05/12: thêm ba dòng mới thì danh sách lượt chỉ khác ở kiểu", () => {
    const text = readFileSync(path.join(SCRIPTS, "fixtures/dong-bo-tang-dan/cloud-sync-0512.txt"), "utf8");
    const moi = ["  đổi kiểu: tron (đổi 200001 dòng, quá 200000); trần 1500 s", "  kiểu lượt: tron (cloud khác sổ: sale_offers 7 so 6); trần 1500 s"];
    const chen = text.split("\n").flatMap((d) => (d.startsWith("  kiểu lượt:") ? [d, ...moi] : [d])).join("\n");
    const bo = (l) => l.map(({ kieu, ...x }) => x);
    assert.ok(that.dungLuot(text).length > 15);
    assert.deepEqual(bo(that.dungLuot(chen)), bo(that.dungLuot(text)));
  });
});
