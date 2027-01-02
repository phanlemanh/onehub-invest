// sync-cloud-khong-toi-pg.test.mjs — HT115 mat-mang-khong-tinh-dong-bo-hong (E1b, E3, E4, E5, E6, E7). Lượt sync thật (runMain, runRieng) giữa hai DB của
// cụm PostGIS dùng một lần. Lỗi mạng đi qua mgmtExec thật tới máy chủ giả ở 127.0.0.1; không lời gọi nào ra khỏi máy. CHỈ chạy trong cụm ấy:
//   bash _acceptance/mat-mang-khong-tinh-dong-bo-hong/probes/db.sh HT115-AC-3      (1, 3, 4, 5, 6, 7)
// Tên nguồn, khoá cloud trong tệp này là giả. Các ca trần 45 giây chờ đúng 45 giây thật.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as SC from "./sync-cloud.mjs";
import {
  BAT, chay, dauSo, dotBien, dungCum, lechHaiPhia, MA_KHONG_TOI, mayChuGia, moCap, moLocal, NGAY2, q, t, TRONG_CUM, TU_DIEN, urlDb,
} from "./tests/cum-cloud.mjs";
import * as THUOC from "../scripts/check-freshness.mjs";
import { docLoi, docLuot } from "../scripts/do-nhip-cloud-sync.mjs";
import { BANG_JOB, TIEN_TO } from "../scripts/lib/canh-bao/job.mjs";
import { xetJob } from "../scripts/lib/canh-bao/xet-job.mjs";

dungCum();
const DIR = path.dirname(fileURLToPath(import.meta.url));
const GOC_KHO = path.resolve(DIR, "..");
const tam = [];
after(() => tam.forEach((d) => rmSync(d, { recursive: true, force: true })));
const thuMuc = (ten) => {
  const d = mkdtempSync(path.join(tmpdir(), ten));
  tam.push(d);
  return d;
};

test("HT115-AC-0 chạy trong cụm dùng một lần, không có khoá cloud trong môi trường", () => {
  assert.ok(TRONG_CUM, "thiếu DB_THU_CONTAINER/DATABASE_URL: chạy bằng probes/db.sh");
  for (const k of ["SUPABASE_MGMT_TOKEN", "SYNC_SWAP_PASSWORD", "SYNC_SWAP_URL"]) assert.equal(process.env[k], undefined, `môi trường còn ${k}`);
});

// ---------------------------------------------------------------- dùng chung
const KHOA_THU = "khoa-gia-ht115";
async function xong(cap, o, kieu, khop = null) {
  const r = await chay(cap, o);
  assert.equal(r.code, 0, r.log.slice(-900));
  assert.equal(r.kq.kieu, kieu, r.log.slice(0, 900));
  if (khop) assert.match(r.log, khop);
  return r;
}
async function hong(cap, o, khop) {
  const r = await chay(cap, o);
  assert.equal(r.code, 1, `lượt phải hỏng mà xong: ${r.log.slice(-400)}`);
  assert.match(r.log, khop);
  assert.equal(r.log.match(/^SYNC FAIL /gm).length, 1);
  return r;
}
const khop = async (cap, ten = "") => assert.deepEqual(await lechHaiPhia(cap), [], `${ten} hai phía lệch`);
async function capSan() {
  const cap = await moCap();
  await xong(cap, {}, "tron");
  return cap;
}
let soDoi = 0;
/** Máy thu đổi một tin: mỗi lần một giờ khác, nên lượt kế luôn có dòng phải gửi. */
const doi = (cap, id = "o1") => cap.lc.query("UPDATE sale_offer_records SET last_seen = '2026-12-05T00:00:00Z'::timestamptz + make_interval(mins => $2) WHERE offer_id = $1", [id, ++soDoi]);
const datMeta = (cap, k, v) => cap.lc.query("INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ($1, $2) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v", [k, v]);
const meta = async (cap) => (await dauSo(cap)).meta;
const khongCo = async (cap, ten = "") => {
  const m = await meta(cap);
  assert.deepEqual([m.hong, m.dang_chay], [undefined, undefined], `${ten} sổ còn cờ hay dấu`);
};
async function localMoc(cap, moc) {
  const c = await moLocal(cap);
  return new Proxy(c, {
    get(o, k) {
      if (k !== "query") return typeof o[k] === "function" ? o[k].bind(o) : o[k];
      return async (sql, ...p) => (await moc(String(sql))) ?? o.query(sql, ...p);
    },
  });
}
function swapMoc(cap, { sau }) {
  const that = cap.swapConn();
  return {
    async connect() {
      const c = await that.connect();
      return { query: async (s) => { const r = await c.query(s); await sau?.(); return r; }, lui: c.lui, dong: c.dong };
    },
  };
}
/** Lời gọi cloud không tới nơi: mgmtExec thật tới máy chủ giả. */
async function voiMang(kieu, fn) {
  const may = await mayChuGia(kieu);
  try {
    return await fn(SC.mgmtExec(KHOA_THU, { url: may.url, fetchImpl: may.fetchImpl }));
  } finally {
    await may.dong();
  }
}
/** Cloud trả lời bằng mã lỗi: mgmtExec thật trên câu trả lời dựng sẵn, không tự gọi lại. */
const traMa = (ma, than = "hong") => SC.mgmtExec(KHOA_THU, { url: "x", fetchImpl: async () => new Response(than, { status: ma }), retries: 0 });
const THAN_42501 = '{"message":"Failed to run sql query: ERROR:  42501: permission denied"}';
/** DB thật cắt câu vì quá hạn. */
const catHan = (cap) => cap.exec("SET statement_timeout = 200; SELECT pg_sleep(5)");

/** Nhật ký cloud-sync như launchd ghi, từ chữ do chính các lượt in ra. */
const nhatKy = (rs) => rs.map((r) => `JOB STEP [cloud-sync] bước ha-bung-het-han mã 0 giây 0 nhanh 0\n${r.log}\nJOB STEP [cloud-sync] bước sync-cloud mã ${r.code} giây 0 nhanh 0\n`).join("");
function thuoc(rs, mod = THUOC) {
  const now = new Date(Date.now() + 1000);
  const r = mod.xetCloudSync(mod.dungLuot(nhatKy(rs)), { now });
  return { ...r, dong: mod.dongCloudSync(r) };
}

// ---------------------------------------------------------------- câu soát
const CAU = { catalog: (s) => s.startsWith("SELECT c.relname AS t, c.relkind"), gate: (s) => s.includes("WHERE rolname = 'anon'") };
const DAU_SOAT = /table_name LIKE 'stg_%'/; // câu đầu của bộ câu soát sau khi ghi; không có trong phép soát trước khi gửi
const DEM = /FROM public\."source_registry"/;
const COT = /column_name ~\*/;
const DONG = /kind <> 'sdt'/;

/** Theo dõi bộ câu soát sau COMMIT. `moc({ lan, so, sql })` chạy trước từng câu: ném hay treo để cấy lỗi. `sau()` chạy ngay sau COMMIT. */
function canhSoat(cap, moc = null, sau = null) {
  const s = { daGhi: false, lan: 0, cau: [], luc: 0 };
  const exec = async (sql, o) => {
    if (!s.daGhi) return cap.exec(sql, o);
    if (DAU_SOAT.test(sql)) {
      s.lan++;
      s.cau.push([]);
    }
    const ds = s.cau.at(-1);
    ds.push(sql);
    return (await moc?.({ lan: s.lan, so: ds.length, sql, truoc: ds.slice(0, -1) })) ?? cap.exec(sql, o);
  };
  const swapConn = swapMoc(cap, { sau: async () => { await sau?.(); s.daGhi = true; s.luc = Date.now(); } });
  return { s, c: { ...cap, exec }, swapConn };
}
/** Mọi câu đứng sau câu khớp `re` trong cùng một lần soát đều hỏng bằng `nem`; từ lần hai trở đi hỏng ngay câu đầu. */
const sauCau = (re, nem) => async ({ lan, sql, truoc }) => (lan > 1 || truoc.some((x) => re.test(x)) ? nem(sql) : undefined);
const TUC_THI = { choSoat: async () => {} };

// ---------------------------------------------------------------- vi phạm dựng thật trên DB đóng vai cloud: [đặt, gỡ, chữ phải thấy]
const PTY = `pty_01HT115${"0".repeat(19)}`;
const VP = {
  quyen: [(c) => c.query("GRANT SELECT ON public.areas TO anon"), (c) => c.query("REVOKE SELECT ON public.areas FROM anon"), /anon đọc được public\.areas/],
  tangA: [(c) => c.query("INSERT INTO public.source_registry (code, label_vi) VALUES ('S98', 'giả')"), (c) => c.query("DELETE FROM public.source_registry WHERE code = 'S98'"), /source_registry=1/],
  cotCam: [(c) => c.query("ALTER TABLE public.sale_offers ADD COLUMN ngay_sinh text"), (c) => c.query("ALTER TABLE public.sale_offers DROP COLUMN ngay_sinh"), /cột cấm lên cloud \(luật 6\): sale_offers\.ngay_sinh/],
  dongMay: [async (c) => {
    await c.query("INSERT INTO public.parties (party_key, source) VALUES ($1, 'S06') ON CONFLICT DO NOTHING", [PTY]);
    await c.query(`INSERT INTO public.party_contacts (party_key, kind, value, evidence_tier, method, rule_id)
      VALUES ($1, 'chat_profile', 'ht115-gia', 'observed', 'source_field', 's03_ho_so_theo_tai_khoan')`, [PTY]);
  }, (c) => c.query("DELETE FROM public.party_contacts WHERE party_key = $1", [PTY]), /dòng chỉ ở máy thu có trên cloud: party_contacts \(liên hệ không phải SĐT\) = 1/],
};

// ================================================================ AC-3: cờ trước khi gửi
const CHU_KHONG_TOI = (pha, kieu) => new RegExp(`^SYNC FAIL \\[${pha}\\] \\S+: fetch failed — không tới được cloud \\(${MA_KHONG_TOI[kieu]}\\), chưa gửi gì$`, "m");
/** Một lượt không tới được cloud ở `pha`. */
const dutO = (cap, pha, kieu = "tu-choi", o = {}, chu = CHU_KHONG_TOI(pha, kieu)) => voiMang(kieu, (mang) => hong({ ...cap, exec: (s, x) => (CAU[pha](s) ? mang(s, x) : cap.exec(s, x)) }, o, chu));
/** Không tới được cloud ngay câu đầu tiên của lượt. */
const dutNgay = (cap, o = {}) => voiMang("tu-choi", (mang) => hong({ ...cap, exec: mang }, o, CHU_KHONG_TOI("catalog", "tu-choi")));

for (const pha of ["catalog", "gate"]) {
  for (const kieu of Object.keys(MA_KHONG_TOI)) {
    t(`HT115-AC-3/${pha}-${kieu}: lượt hỏng mã 1, không dòng nào vào bảng tạm, không cờ; lượt kế tăng dần, hai phía bằng nhau`, async () => {
      const cap = await capSan();
      await doi(cap);
      const truoc = cap.ghiMgmt.length;
      await dutO(cap, pha, kieu);
      assert.ok(!cap.ghiMgmt.slice(truoc).some((s) => s.includes("INSERT INTO sync_stage.rows")), "đã nạp vào bảng tạm");
      assert.equal((await cap.admin.query("SELECT count(*)::int n FROM sync_stage.rows")).rows[0].n, 0);
      await khongCo(cap);
      await xong(cap, {}, "tang-dan");
      await khop(cap, `${pha} ${kieu}`);
    });
  }
}

t("HT115-AC-3/muoi-bon-luot: 14 lượt hỏng liền vì không tới được cloud rồi một lượt: tăng dần, hai phía bằng nhau", async () => {
  const cap = await capSan();
  await voiMang("tu-choi", async (mang) => {
    for (let i = 0; i < 14; i++) {
      await doi(cap, `o${(i % 6) + 1}`);
      await hong({ ...cap, exec: i % 2 ? mang : (s, x) => (CAU.catalog(s) ? mang(s, x) : cap.exec(s, x)) }, {}, CHU_KHONG_TOI("catalog", "tu-choi"));
    }
  });
  await khongCo(cap);
  await xong(cap, {}, "tang-dan");
  await khop(cap);
});

/** Cờ của một lỗi trước còn nguyên sau lượt không tới được cloud. */
async function kiemCoSan(mod) {
  const cap = await capSan();
  await cap.lc.query("UPDATE areas SET name = 'Nguonthu Gia' WHERE id = 'vn-b'");
  await hong(cap, { che: false }, /SYNC FAIL \[scan\]/);
  await cap.lc.query("UPDATE areas SET name = 'B' WHERE id = 'vn-b'");
  await dutO(cap, "catalog", "tu-choi", mod ? { mod } : {});
  const r = await chay(cap);
  assert.equal(r.code, 0, r.log.slice(-600));
  assert.match(r.log, /kiểu lượt: tron \(lượt trước hỏng ở pha scan\)/, "mất cờ có sẵn");
  await khop(cap);
}
t("HT115-AC-3/co-san: cờ của lượt soát tên nguồn hỏng còn nguyên qua một lượt không tới được cloud; lượt kế chép trọn, nêu pha cũ", () => kiemCoSan());

/** Lỗi khác ở cùng pha vẫn để cờ. */
async function kiemLoiKhac(ten, mod) {
  const cap = await capSan();
  const o = mod ? { mod } : {};
  const o1 = { "429": traMa(429), "khong-dau": async () => { throw new Error("chữ lạ"); } }[ten];
  await doi(cap);
  await hong({ ...cap, exec: (s, x) => (CAU.catalog(s) ? o1(s, x) : cap.exec(s, x)) }, o, /SYNC FAIL \[catalog\]/);
  const r = await chay(cap);
  assert.equal(r.code, 0, r.log.slice(-600));
  assert.match(r.log, /kiểu lượt: tron \(lượt trước hỏng ở pha catalog\)/, `${ten}: mất cờ`);
  await khop(cap, ten);
}
t("HT115-AC-3/loi-khac: cột cấm ở pha soát trước khi gửi, 429 và lỗi không dấu ở pha danh mục: lượt kế chép trọn", async () => {
  const cap = await capSan();
  await VP.cotCam[0](cap.admin);
  const r = await hong(cap, {}, /SYNC FAIL \[gate\] \S+: LEAK GATE FAIL \(trước khi gửi\)/);
  assert.match(r.log, VP.cotCam[2]);
  await VP.cotCam[1](cap.admin);
  await xong(cap, {}, "tron", /lượt trước hỏng ở pha gate/);
  await khop(cap);
  await kiemLoiKhac("429");
  await kiemLoiKhac("khong-dau");
});

/** Lượt thật trong tiến trình riêng, tự giết bằng SIGKILL ở câu đọc danh mục, sau khi đã ghi dấu «đang chạy». */
function bietChet(cap) {
  const ma = `
    import pg from "pg";
    import * as SC from ${JSON.stringify(pathToFileURL(path.join(DIR, "sync-cloud.mjs")).href)};
    const [, MAY, CLOUD] = process.argv.slice(1);
    const local = new pg.Client({ connectionString: MAY, types: SC.localTypes });
    await local.connect();
    const exec = async (sql) => {
      if (sql.startsWith("SELECT c.relname AS t, c.relkind")) { process.kill(process.pid, "SIGKILL"); await new Promise(() => {}); }
      const c = new pg.Client({ connectionString: CLOUD });
      await c.connect();
      try { return (await c.query(sql)).rows; } finally { await c.end(); }
    };
    await SC.runMain({ local, exec, sourceEntries: ${JSON.stringify(TU_DIEN)}, env: ${JSON.stringify(BAT)}, now: () => new Date(${JSON.stringify(NGAY2().toISOString())}) });`;
  return new Promise((ok) => {
    let ra = "";
    const p = spawn(process.execPath, ["--input-type=module", "-e", ma, DIR, urlDb(cap.may), urlDb(cap.ten)], { cwd: DIR, env: { PATH: process.env.PATH, HOME: thuMuc("ht115-nha-") } });
    p.stdout.on("data", (d) => (ra += d));
    p.stderr.on("data", (d) => (ra += d));
    p.on("close", (_, tin) => ok({ tin, ra }));
  });
}
async function giet(cap) {
  const r = await bietChet(cap);
  assert.equal(r.tin, "SIGKILL", r.ra.slice(-800));
  assert.ok((await meta(cap)).dang_chay, "tiền đề: lượt bị giết phải để lại dấu");
}
t("HT115-AC-3/giet: bị giết ở pha danh mục thì lượt kế chép trọn", async () => {
  const cap = await capSan();
  await doi(cap);
  await giet(cap);
  await xong(cap, {}, "tron", /lượt trước hỏng ở pha truoc-gui/);
  await khop(cap);
});
/** Lượt A bị giết; lượt B không tới được cloud ngay câu đầu; lượt C phải còn biết A đã chết. */
async function kiemGietRoiDut(mod) {
  const cap = await capSan();
  await doi(cap);
  await giet(cap);
  await dutNgay(cap, mod ? { mod } : {});
  const r = await chay(cap);
  assert.equal(r.code, 0, r.log.slice(-600));
  assert.match(r.log, /kiểu lượt: tron \(lượt trước hỏng ở pha truoc-gui\)/, "mất dấu lượt bị giết");
  await khop(cap);
}
t("HT115-AC-3/giet-roi-dut: lượt bị giết, rồi một lượt không tới được cloud ngay câu đầu; lượt sau nữa vẫn chép trọn", async () => {
  await kiemGietRoiDut();
  // Lượt B qua được câu đầu rồi mới đứt: dấu của lượt chết đã thành cờ, cờ phải còn.
  const cap = await capSan();
  await giet(cap);
  await dutO(cap, "gate");
  await xong(cap, {}, "tron", /lượt trước hỏng ở pha truoc-gui/);
});

t("HT115-AC-3/xoa-tay: dòng trên cloud bị xoá tay trong lúc mất mạng thì lượt kế chép trọn vì số dòng khác sổ", async () => {
  const cap = await capSan();
  await dutNgay(cap);
  await cap.admin.query("DELETE FROM public.offer_price_rank WHERE offer_id = 'o3'");
  await xong(cap, {}, "tron", /cloud khác sổ: offer_price_rank 5 so 6/);
  await khop(cap);
});

t("HT115-AC-3/chieu-do: bỏ cờ cho cả pha danh mục, xoá cờ cũ, luôn xoá dấu «đang chạy» đều bị bắt", async () => {
  const CO = "  if (e.khongToi) return false;\n";
  const caPha = await dotBien([[CO, `${CO}  if (e.phase === "catalog") return false;\n`]]);
  await assert.rejects(kiemLoiKhac("429", caPha), /429: mất cờ/);
  await assert.rejects(kiemLoiKhac("khong-dau", caPha), /khong-dau: mất cờ/);
  const DAU = "        if (!e.khongToi || khoa.dau) await boDauChay(local);\n";
  await assert.rejects(kiemCoSan(await dotBien([[DAU, `${DAU}        if (e.khongToi) await local.query("DELETE FROM cloud_sync_ledger_meta WHERE k = 'hong'");\n`]])), /mất cờ có sẵn/);
  await assert.rejects(kiemGietRoiDut(await dotBien([[DAU, "        await boDauChay(local);\n"]])), /mất dấu lượt bị giết/);
});

// ================================================================ AC-1 (E1b): nhật ký do chính runMain in, đưa cho thước
async function kiemThuocThat(mod) {
  const cap = await capSan();
  const o = mod ? { mod } : {};
  const rs = [await dutO(cap, "catalog", "tu-choi", o), await xong(cap, {}, "tang-dan"), await dutO(cap, "gate", "cat-giua", o, mod ? /^SYNC FAIL \[gate\] /m : undefined), await chay(cap)];
  const a = thuoc(rs);
  assert.deepEqual([a.status, a.dotDut], ["on", { soLuot: 2, soDot: 2 }], `hai đợt: ${a.dong}`);
  assert.match(a.dong, /2 lượt không tới được cloud trước khi gửi trong 24 giờ, 2 đợt$/);
  rs.push(await dutNgay(cap, o), await xong(cap, {}, "tang-dan"));
  const b = thuoc(rs);
  assert.deepEqual([b.status, b.dotDut], ["hong", { soLuot: 3, soDot: 3 }], b.dong);
  assert.match(b.dong, /3 đợt$/);
}
t("HT115-AC-1/nhat-ky-that: hai đợt không tới được cloud xen lượt đạt thì thước không đỏ và nêu 2 lượt, 2 đợt; đợt thứ ba thì đỏ", () => kiemThuocThat());
t("HT115-AC-1/qua-han: cùng chuỗi mà lỗi là 57014 thì đỏ", async () => {
  const cap = await capSan();
  const han = (pha) => hong({ ...cap, exec: (s, x) => (CAU[pha](s) ? catHan(cap) : cap.exec(s, x)) }, {}, new RegExp(`SYNC FAIL \\[${pha}\\]`));
  const r = thuoc([await han("catalog"), await chay(cap), await han("gate"), await chay(cap)]);
  assert.deepEqual([r.status, r.tangDanHong, r.dotDut], ["hong", 2, undefined], r.dong);
});
t("HT115-AC-1/chieu-do: bản sao không in «chưa gửi gì» ở pha soát trước khi gửi thì bị bắt", async () => {
  const mod = await dotBien([[`throw loiTruocGui("gate", e);`, `throw new PhaseError("gate", e.message);`]]);
  await assert.rejects(kiemThuocThat(mod), /hai đợt: /);
});

// ================================================================ AC-4: cổng soát thử lại
const WARN_SOAT = /^ {2}WARN cổng soát lần (\d)\/3 không được trả lời \((.+)\), thử lại sau (\d) s$/gm;
const soWarn = (r) => [...r.log.matchAll(WARN_SOAT)].map((m) => [m[1], m[2], m[3]]);
/** Một lượt có lỗi cấy ở bộ câu soát. `kieu` tron thì ép bằng cờ. */
async function luotSoat(cap, moc, { sau = null, kieu = "tang-dan", o = {} } = {}) {
  await doi(cap);
  if (kieu === "tron") await datMeta(cap, "ep_tron", String(soDoi));
  const k = canhSoat(cap, moc, sau);
  const r = await chay(k.c, { swapConn: k.swapConn, moc: TUC_THI, ...o });
  assert.match(r.log, new RegExp(`kiểu lượt: ${kieu}`));
  return { ...r, s: k.s, giay: (Date.now() - k.s.luc) / 1000 };
}
function kiemXong(r, warn, ten) {
  assert.equal(r.code, 0, `${ten}: ${r.log.slice(-500)}`);
  assert.equal(r.log.match(/^sync xong /gm).length, 1, ten);
  assert.deepEqual(soWarn(r), warn, ten);
}
async function kiemMotLan(mod) {
  for (const kieu of ["tang-dan", "tron"]) {
    const cap = await capSan();
    for (const [ten, loi, ma] of [["500", traMa(500), "500"], ["544", traMa(544), "544"]]) {
      const r = await luotSoat(cap, ({ lan, sql }) => (lan === 1 ? loi(sql) : undefined), { kieu, o: mod ? { mod } : {} });
      kiemXong(r, [["1", ma, "2"]], `${kieu} ${ten}`);
      assert.equal(r.s.lan, 2);
      await khongCo(cap, ten);
    }
    await voiMang("cat-giua", async (mang) => {
      const r = await luotSoat(cap, ({ lan, sql }) => (lan === 1 ? mang(sql) : undefined), { kieu, o: mod ? { mod } : {} });
      kiemXong(r, [["1", "UND_ERR_SOCKET", "2"]], `${kieu} đứt`);
      await khongCo(cap, "đứt");
    });
    await khop(cap, kieu);
  }
}
t("HT115-AC-4/mot-lan: 500, 544, đứt kết nối ở lần soát đầu rồi sạch: lượt xong, một dòng cảnh báo, không cờ; cả trọn lẫn tăng dần", () => kiemMotLan());
t("HT115-AC-4/hai-lan: hỏng hai lần đầu, sạch lần ba thì xong; chờ 2 rồi 4 giây", async () => {
  const cap = await capSan();
  const cho = [];
  const r = await luotSoat(cap, ({ lan, sql }) => (lan < 3 ? traMa(500)(sql) : undefined), { o: { moc: { choSoat: async (s) => void cho.push(s) } } });
  kiemXong(r, [["1", "500", "2"], ["2", "500", "4"]], "hai lần");
  assert.deepEqual([r.s.lan, cho], [3, [2, 4]]);
  await khongCo(cap);
});
t("HT115-AC-4/cau-cuoi: lỗi ở câu soát cuối của lần đầu thì lần hai chạy lại đủ mọi câu", async () => {
  const cap = await capSan();
  const du = (await luotSoat(cap, null)).s.cau[0];
  assert.ok(du.length >= 10, `tiền đề: bộ câu soát có ${du.length} câu`);
  const r = await luotSoat(cap, ({ lan, so, sql }) => (lan === 1 && so === du.length ? traMa(500)(sql) : undefined));
  kiemXong(r, [["1", "500", "2"]], "câu cuối");
  assert.deepEqual(r.s.cau, [du, du]);
});
t("HT115-AC-4/hong-mai: hỏng mãi thì đúng ba lần chạy bộ câu soát", async () => {
  const cap = await capSan();
  const r = await luotSoat(cap, ({ sql }) => traMa(500)(sql));
  assert.deepEqual([r.code, r.s.lan], [1, 3]);
});
async function kiemCham(mod) {
  const cap = await capSan();
  const ngu = (ms) => new Promise((k) => setTimeout(k, ms));
  const r = await luotSoat(cap, async ({ so, sql }) => { if (so === 1) { await ngu(20_000); return traMa(500)(sql); } }, { o: { moc: {}, ...(mod ? { mod } : {}) } });
  assert.equal(r.code, 1);
  assert.ok(r.giay >= 44 && r.giay <= 47, `trần 45 giây: ${r.giay.toFixed(1)} s`);
  assert.ok(r.s.lan <= 3);
  return r;
}
t("HT115-AC-4/cham: mỗi lần soát chậm 20 giây rồi hỏng thì dừng ở 45 giây, tính cả giờ chờ, không mở lần thử sau trần", async () => {
  const r = await kiemCham();
  assert.equal(r.s.lan, 2);
  const lan = r.s.lan;
  await new Promise((k) => setTimeout(k, 5000));
  assert.equal(r.s.lan, lan, "còn mở lần soát sau khi lượt đã kết");
});
t("HT115-AC-4/502-keo-dai: cloud trả 502 mãi, mgmtExec tự gọi lại như bản thật: dừng ở 45 giây, không quá ba lần, mỗi câu không quá năm lời gọi", async () => {
  const cap = await capSan();
  const goi = [];
  const goiLai = (sql) => {
    const i = goi.push(0) - 1;
    return SC.mgmtExec(KHOA_THU, { url: "x", fetchImpl: async () => { goi[i]++; return new Response("bad gateway", { status: 502 }); } })(sql);
  };
  const r = await luotSoat(cap, ({ sql }) => goiLai(sql), { o: { moc: {} } });
  assert.equal(r.code, 1);
  assert.ok(r.giay >= 44 && r.giay <= 47, `${r.giay.toFixed(1)} s`);
  assert.ok(r.s.lan <= 3 && goi.length >= 2, `${r.s.lan} lần`);
  assert.ok(goi.every((n) => n <= 5), goi.join());
});
/** sync-cloud.mjs của commit mốc, nạp cạnh bản hiện tại để dùng cùng các tệp kèm. */
async function banMoc() {
  const moc = readFileSync(path.join(GOC_KHO, "_acceptance/mat-mang-khong-tinh-dong-bo-hong/probes/khoang.txt"), "utf8").trim();
  const chu = execFileSync("git", ["-C", GOC_KHO, "show", `${moc}:pipeline/sync-cloud.mjs`], { encoding: "utf8", maxBuffer: 1 << 26 });
  const tep = path.join(DIR, `.moc-${process.pid}-sync-cloud.mjs`);
  writeFileSync(tep, chu);
  try {
    return await import(pathToFileURL(tep).href);
  } finally {
    rmSync(tep, { force: true });
  }
}
t("HT115-AC-4/khong-loi: không lỗi thì cùng những câu, cùng số lời gọi như commit mốc", async () => {
  const cu = await banMoc();
  const dem = async (mod) => {
    const cap = await capSan();
    const ra = [];
    for (const kieu of ["tang-dan", "tron"]) {
      await doi(cap);
      if (kieu === "tron") await datMeta(cap, "ep_tron", "x");
      const tu = cap.ghiMgmt.length;
      const r = await xong(cap, { mod }, kieu);
      ra.push(cap.ghiMgmt.slice(tu).map((s) => s.replaceAll(r.kq.runId, "<run>").slice(0, 120)));
    }
    return ra;
  };
  const [a, b] = [await dem(cu), await dem(SC)];
  assert.deepEqual(b.map((x) => x.length), a.map((x) => x.length));
  const bo = (ds) => ds.map((x) => x.filter((s) => !/INSERT INTO sync_stage\.rows/.test(s)));
  assert.deepEqual(bo(b), bo(a));
});
t("HT115-AC-4/chieu-do: bản sao không thử lại, và bản sao tính trần riêng từng lần, đều bị bắt", async () => {
  await assert.rejects(kiemMotLan(await dotBien([["SOAT_LAI_CHO_S = [2, 4]", "SOAT_LAI_CHO_S = []"]])), /tang-dan 500/);
  const rieng = await dotBien([["await motLanSoat(canh, cat)", "await motLanSoat(canh, henCat())"], ["Promise.race([choSoat(cho), cat])", "choSoat(cho)"]]);
  await assert.rejects(kiemCham(rieng), /trần 45 giây/);
});

// ================================================================ AC-5: vi phạm thắng mọi lỗi
/** Lượt hỏng vì vi phạm: nêu tên, để cờ, thước đếm; gỡ vi phạm thì lượt kế chép trọn. */
async function kiemViPham(ten, cap, r, vp, { lan, khi = "sau tráo", kieu = "tang-dan" }) {
  assert.equal(r.code, 1, `${ten}: vi phạm bị che, lượt ra mã 0`);
  const dong = r.log.match(/^SYNC FAIL .*$/gm);
  assert.equal(dong.length, 1);
  // Câu dựng vi phạm chạy trong bước tráo: nó hỏng thì là lỗi của ca, không được đội lốt «mất tên».
  assert.doesNotMatch(dong[0], /^SYNC FAIL \[swap\]/, `${ten}: dựng vi phạm hỏng — «${dong[0].slice(0, 200)}»`);
  assert.match(dong[0], new RegExp(`^SYNC FAIL \\[gate\\] \\S+: LEAK GATE FAIL \\(${khi}\\): `), `${ten}: mất tên vi phạm — «${dong[0].slice(0, 160)}»`);
  assert.match(dong[0], VP[vp][2], `${ten}: mất tên vi phạm — «${dong[0].slice(0, 200)}»`);
  assert.doesNotMatch(r.log, /không tới được cloud|chưa gửi gì|chưa soát được/, ten);
  if (lan !== undefined) assert.equal(r.s.lan, lan, `${ten}: số lần chạy bộ câu soát`);
  assert.equal((await meta(cap)).hong, "pha gate", `${ten}: không để cờ`);
  const th = thuoc([r]);
  assert.deepEqual([th.lien, th.tangDanHong, th.dotDut], [1, kieu === "tron" ? undefined : 1, undefined], `${ten}: ${th.dong}`);
  if (kieu === "tron") assert.equal(thuoc([r, r]).status, "hong", ten);
  await VP[vp][1](cap.admin);
  await xong(cap, {}, "tron", /lượt trước hỏng ở pha gate/);
  await khop(cap, ten);
}
/** Một lượt có vi phạm `vp` dựng ngay sau COMMIT và lỗi `moc` ở bộ câu soát. */
async function caViPham(ten, vp, moc, { lan = 1, kieu = "tang-dan", mod } = {}) {
  const cap = await capSan();
  const r = await luotSoat(cap, moc, { sau: () => VP[vp][0](cap.admin), kieu, o: mod ? { mod } : {} });
  await kiemViPham(ten, cap, r, vp, { lan, kieu });
}
/** Trước khi gửi: vi phạm có sẵn trên cloud, mọi câu sau câu `re` đứt mạng. */
async function caTruocGui(ten, vp, re, mod) {
  const cap = await capSan();
  await VP[vp][0](cap.admin);
  await doi(cap);
  await voiMang("cat-giua", async (mang) => {
    let thay = false;
    const exec = async (s, x) => {
      if (thay) return mang(s, x);
      const r = await cap.exec(s, x);
      thay = re.test(s);
      return r;
    };
    const r = await chay({ ...cap, exec }, mod ? { mod } : {});
    assert.ok(thay, "tiền đề: câu thấy vi phạm phải đã chạy");
    await kiemViPham(ten, cap, r, vp, { khi: "trước khi gửi" });
  });
}
const treo = () => new Promise(() => {});
/** Bảy ca «đã thấy vi phạm, câu sau hỏng». */
const CAU_SAU_HONG = {
  "cau-sau-500": (mod) => caViPham("cau-sau-500", "tangA", sauCau(DEM, traMa(500)), { mod }),
  "cau-sau-treo": (mod) => caViPham("cau-sau-treo", "tangA", sauCau(DEM, treo), { mod }),
  "cau-sau-57014": async (mod) => {
    const cap = await capSan();
    const r = await luotSoat(cap, sauCau(DEM, () => catHan(cap)), { sau: () => VP.tangA[0](cap.admin), o: mod ? { mod } : {} });
    await kiemViPham("cau-sau-57014", cap, r, "tangA", { lan: 1 });
  },
  "cot-cam-roi-dut": (mod) => voiMang("cat-giua", (mang) => caViPham("cot-cam-roi-dut", "cotCam", sauCau(COT, mang), { mod })),
  "dong-may-thu-roi-dut": (mod) => voiMang("cat-giua", (mang) => caViPham("dong-may-thu-roi-dut", "dongMay", sauCau(DONG, mang), { mod })),
  "truoc-gui-cot-cam-roi-dut": (mod) => caTruocGui("truoc-gui-cot-cam-roi-dut", "cotCam", COT, mod),
  "truoc-gui-dong-may-thu-roi-dut": (mod) => caTruocGui("truoc-gui-dong-may-thu-roi-dut", "dongMay", DONG, mod),
};
const TA = {
  "cau-sau-500": "thấy vi phạm ở câu đầu rồi câu sau 500 mãi",
  "cau-sau-treo": "thấy vi phạm rồi câu sau đứng im tới trần 45 giây",
  "cau-sau-57014": "thấy vi phạm rồi câu sau bị DB cắt vì quá hạn",
  "cot-cam-roi-dut": "thấy cột cấm rồi câu hỏi bảng có mặt đứt mạng mãi",
  "dong-may-thu-roi-dut": "thấy dòng chỉ được ở máy thu rồi câu json đứt mạng mãi",
  "truoc-gui-cot-cam-roi-dut": "trước khi gửi, thấy cột cấm rồi câu sau đứt",
  "truoc-gui-dong-may-thu-roi-dut": "trước khi gửi, thấy dòng chỉ được ở máy thu rồi câu json đứt",
};
t("HT115-AC-5/thay-ngay: mở quyền đọc công khai ngay sau COMMIT: hỏng ngay, nêu tên bảng, soát đúng một lần, để cờ", () => caViPham("thay-ngay", "quyen", null));
t("HT115-AC-5/lan-hai: lần đầu 500, lần hai thấy vi phạm: hỏng, soát đúng hai lần", () => caViPham("lan-hai", "quyen", ({ lan, sql }) => (lan === 1 ? traMa(500)(sql) : undefined), { lan: 2 }));
for (const [ten, fn] of Object.entries(CAU_SAU_HONG)) t(`HT115-AC-5/${ten}: ${TA[ten]}: hỏng ngay, nêu tên, để cờ, lượt kế chép trọn`, () => fn());
t("HT115-AC-5/42501: lỗi có mã của DB mà không có vi phạm: hỏng sau một lần, không thử lại, để cờ", async () => {
  const cap = await capSan();
  const r = await luotSoat(cap, ({ so, sql }) => (so === 4 ? traMa(500, THAN_42501)(sql) : undefined));
  assert.deepEqual([r.code, r.s.lan, soWarn(r)], [1, 1, []]);
  assert.match(r.log, /^SYNC FAIL \[gate\] \S+: mgmt 500: .*42501/m);
  assert.equal((await meta(cap)).hong, "pha gate");
  assert.equal(thuoc([r]).tangDanHong, 1);
  await xong(cap, {}, "tron", /lượt trước hỏng ở pha gate/);
});
t("HT115-AC-5/luot-tron: lượt chép trọn có vi phạm cũng hỏng ngay, nêu tên, để cờ, tính ở luật hai lượt liền", () => caViPham("luot-tron", "quyen", null, { kieu: "tron" }));
t("HT115-AC-5/chieu-do-ham-cu: hàm soát không giữ vi phạm đã thấy thì cả bảy ca «câu sau hỏng» mất tên và bị bắt", async () => {
  const mod = await dotBien([["  exec.viPham?.push(...v);\n", ""]]);
  for (const [ten, fn] of Object.entries(CAU_SAU_HONG)) await assert.rejects(fn(mod), /mất tên vi phạm/, ten);
});
t("HT115-AC-5/chieu-do-nua: chỉ sửa leakGate, để nguyên phần cột cấm; coi hết lượt thử là sạch; thử lại cả khi đã thấy vi phạm: đều bị bắt", async () => {
  const nua = await dotBien([["thay(exec, leaks, `cột ngoài danh sách", "leaks.push(`cột ngoài danh sách"], ["thay(exec, leaks, ...cotCam(cols))", "leaks.push(...cotCam(cols))"]]);
  await assert.rejects(CAU_SAU_HONG["cot-cam-roi-dut"](nua), /mất tên vi phạm/);
  const sach = await dotBien([["throw chuaSoat(lyDo);", "return [];"]]);
  await assert.rejects(kiemKhongKip("500", sach), /ra mã 0/);
  const lanCuoi = await dotBien([["      if (canh.viPham.length) return [...canh.viPham];\n", ""]]);
  const cap = await capSan();
  const tuMat = sauCau(DEM, traMa(500));
  const r = await luotSoat(cap, async (x) => {
    if (x.lan === 1) return tuMat(x);
    if (x.so === 1) await VP.tangA[1](cap.admin);
  }, { sau: () => VP.tangA[0](cap.admin), o: { mod: lanCuoi } });
  await assert.rejects(kiemViPham("lấy lần cuối", cap, r, "tangA", { lan: 1 }), /vi phạm bị che/);
});

// ================================================================ AC-6: không được trả lời kịp
const MA_CLOUD = async (cap) => (await cap.admin.query(SC.DAU_CLOUD_SQL)).rows[0].run_id;
/** Bốn kiểu không được trả lời kịp: [lỗi cấy, số lần chạy bộ câu soát, lý do in ra]. */
const KHONG_KIP = {
  dut: [(_, mang) => ({ sql }) => mang(sql), 3, /fetch failed — không tới được cloud \(ECONNREFUSED\)$/],
  500: [() => ({ sql }) => traMa(500)(sql), 3, /mgmt 500: hong$/],
  treo: [() => treo, 1, /leak gate quá 45 s$/],
  57014: [(cap) => () => catHan(cap), 1, /statement timeout$/],
};
async function kiemKhongKip(ten, mod) {
  const [cay, lan, lyDo] = KHONG_KIP[ten];
  const cap = await capSan();
  await voiMang("tu-choi", async (mang) => {
    const r = await luotSoat(cap, cay(cap, mang), { o: mod ? { mod } : {} });
    assert.equal(r.code, 1, `${ten}: lượt chưa soát được mà ra mã 0`);
    const dong = r.log.match(/^SYNC FAIL .*$/gm);
    assert.equal(dong.length, 1);
    assert.match(dong[0], /^SYNC FAIL \[gate\] \S+: đã ghi, chưa soát được: /, ten);
    assert.match(dong[0], lyDo, ten);
    assert.doesNotMatch(r.log, /^sync xong|chưa gửi gì/m, ten);
    assert.equal(r.s.lan, lan, `${ten}: số lần chạy bộ câu soát`);
    await khongCo(cap, ten);
    assert.equal((await meta(cap)).luot_nhan, await MA_CLOUD(cap), `${ten}: sổ phải giữ mã lượt cloud đã nhận`);
  });
  const ke = await luotSoat(cap, null);
  assert.equal(ke.code, 0, ke.log.slice(-500));
  assert.equal(ke.s.lan, 1, `${ten}: lượt kế phải soát đủ`);
  assert.ok(ke.s.cau[0].length >= 10);
  await khop(cap, ten);
}
for (const [ten, ta] of Object.entries({ dut: "không tới được cloud cả ba lần", 500: "500 cả ba lần", treo: "câu soát đứng im tới 45 giây", 57014: "DB cắt câu soát vì quá hạn" })) {
  t(`HT115-AC-6/${ten}: ${ta}: mã 1, «đã ghi, chưa soát được», không cờ; lượt kế tăng dần và soát đủ`, () => kiemKhongKip(ten));
}
t("HT115-AC-6/con-ly-do-khac: ghi sổ hỏng ở cùng lượt, hay cờ đã có trong sổ lúc cổng soát hỏng, thì lượt kế vẫn chép trọn", async () => {
  const cap = await capSan();
  const moc500 = ({ sql }) => traMa(500)(sql);
  const local = await localMoc(cap, (s) => { if (s.includes("INSERT INTO cloud_sync_ledger (")) throw new Error("ghi hỏng (thử)"); });
  const a = await luotSoat(cap, moc500, { o: { local } });
  assert.match(a.log, /đã ghi, chưa soát được/);
  await xong(cap, {}, "tron", /sổ hong: ghi sổ/);
  await khop(cap);
  const b = await luotSoat(cap, async (x) => { if (x.lan === 1 && x.so === 1) await datMeta(cap, "hong", "pha swap"); return moc500(x); });
  assert.match(b.log, /đã ghi, chưa soát được/);
  await xong(cap, {}, "tron", /lượt trước hỏng ở pha swap/);
  const c = await luotSoat(cap, async (x) => { if (x.lan === 1 && x.so === 1) await datMeta(cap, "ep_tron", "gõ giữa lượt"); return moc500(x); });
  assert.match(c.log, /đã ghi, chưa soát được/);
  await xong(cap, {}, "tron", /ép một lượt trọn/);
  await khop(cap);
});
async function kiemThuocKhongKip(mod) {
  const cap = await capSan();
  const h = async () => luotSoat(cap, ({ sql }) => traMa(500)(sql));
  const rs = [await h(), await xong(cap, {}, "tang-dan"), await h(), await xong(cap, {}, "tang-dan")];
  assert.deepEqual([thuoc(rs.slice(0, 2), mod).status, thuoc(rs.slice(0, 2), mod).tangDanHong], ["on", 1], "một lượt phải được đếm một");
  assert.equal(thuoc(rs, mod).status, "hong", "hai lượt xen lượt đạt phải đỏ");
  assert.equal(thuoc([rs[0], rs[2]], mod).status, "hong", "hai lượt liền phải đỏ");
}
t("HT115-AC-6/thuoc: một lượt thì đếm một; hai lượt xen lượt đạt, hay hai lượt liền, thì đỏ", () => kiemThuocKhongKip());
t("HT115-AC-6/vi-pham-luot-ke: có vi phạm thật mà lượt đầu không soát được thì lượt kế thấy và hỏng", async () => {
  const cap = await capSan();
  const a = await luotSoat(cap, ({ sql }) => traMa(500)(sql), { sau: () => VP.tangA[0](cap.admin) });
  assert.match(a.log, /đã ghi, chưa soát được/);
  const b = await luotSoat(cap, null);
  await kiemViPham("lượt kế", cap, b, "tangA", { lan: 1 });
});
t("HT115-AC-6/chieu-do: thước miễn cả lượt chưa soát được khỏi phép đếm thì bị bắt", async () => {
  const goc = path.join(GOC_KHO, "scripts/check-freshness.mjs");
  const cu = "if (RE_KHONG_TOI.test(l)) mo.khongToi = true;";
  const chu = readFileSync(goc, "utf8");
  assert.ok(chu.includes(cu));
  const tep = path.join(GOC_KHO, `scripts/.dot-bien-${process.pid}-check-freshness.mjs`);
  writeFileSync(tep, chu.replace(cu, "if (RE_KHONG_TOI.test(l) || /chưa soát được/.test(l)) mo.khongToi = true;"));
  let mod;
  try {
    mod = await import(pathToFileURL(tep).href);
  } finally {
    rmSync(tep, { force: true });
  }
  await assert.rejects(kiemThuocKhongKip(mod), /phải được đếm một|phải đỏ/);
});

// ================================================================ AC-7: lượt đẩy riêng tin S03 (PL22)
const HOM_NAY = new Date().toISOString().slice(0, 10);
let soTin = 0;
async function themS03(c) {
  const id = `offer_ht115_${++soTin}`;
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, area_id, price_vnd, area_m2, property_type, bedrooms, source, post_ids)
    VALUES ($1, 'sale', $2, $2, 'vn-a', 3000000000, 60, 'apartment', 2, 'S03', ARRAY[$1])`, [id, `${HOM_NAY}T00:00:00Z`]);
  await c.query("INSERT INTO offer_price_rank (offer_id, kind, run_id, computed_at) VALUES ($1, 'sale', 'r0', (SELECT max(computed_at) FROM offer_price_rank))", [id]);
  return id;
}
/** Cặp có ba tin S03 đã qua một lượt trọn; ba view mà đường riêng đọc thay bằng bảng có khoá chính như cloud thật. */
async function capS03() {
  const cap = await moCap();
  for (const [bang, cot] of [["offer_area_band", "offer_id"], ["offer_registry_link", "offer_id"], ["registry_buildings", "building_key"]]) {
    await cap.lc.query(`ALTER VIEW ${q(bang)} RENAME TO cu_${bang}`);
    await cap.lc.query(`CREATE TABLE ${q(bang)} AS SELECT * FROM cu_${bang} WITH NO DATA`);
    await cap.admin.query(`ALTER TABLE public.${q(bang)} ADD PRIMARY KEY (${q(cot)})`);
  }
  for (let i = 0; i < 3; i++) await themS03(cap.lc);
  await xong(cap, {}, "tron");
  return cap;
}
/** Một lượt đẩy riêng mang một tin mới, có lỗi cấy ở bộ câu soát. */
async function rieng(cap, moc, { mod = SC, sau = null } = {}) {
  const id = await themS03(cap.lc);
  const k = canhSoat(cap, moc, sau);
  const ra = [];
  const code = await mod.runRieng({ local: await moLocal(cap), exec: k.c.exec, swapConn: k.swapConn, out: (s) => ra.push(s), err: (s) => ra.push(s), sourceEntries: TU_DIEN,
    env: BAT, now: NGAY2, moc: TUC_THI });
  const co = (await cap.admin.query("SELECT 1 FROM public.sale_offers WHERE offer_id = $1", [id])).rows.length === 1;
  return { code, log: ra.join("\n"), s: k.s, co };
}
t("HT115-AC-7/mot-lan: cổng soát của lượt riêng 500 một lần rồi sạch: xong, một dòng cảnh báo", async () => {
  const cap = await capS03();
  const r = await rieng(cap, ({ lan, sql }) => (lan === 1 ? traMa(500)(sql) : undefined));
  assert.deepEqual([r.code, r.co, r.s.lan, soWarn(r)], [0, true, 2, [["1", "500", "2"]]], r.log);
  assert.match(r.log, /^ĐẨY RIÊNG S03 xong /m);
  await khongCo(cap);
});
async function kiemRiengHetLuot(mod) {
  const cap = await capS03();
  const r = await rieng(cap, ({ sql }) => traMa(500)(sql), { mod });
  assert.deepEqual([r.code, r.co, r.s.lan], [1, true, 3], r.log);
  assert.match(r.log, /^ĐẨY RIÊNG HỎNG \[gate\] \S+: đã ghi, chưa soát được: mgmt 500: hong$/m);
  assert.equal((await meta(cap)).hong, undefined, "lượt riêng chưa soát được mà để cờ");
  const ke = await luotSoat(cap, null);
  assert.deepEqual([ke.code, ke.s.lan], [0, 1], ke.log.slice(-500));
  assert.ok(ke.s.cau[0].length >= 10, "lượt thường kế phải soát đủ");
  await khop(cap);
}
t("HT115-AC-7/het-luot: cổng soát hỏng cả ba lần: «ĐẨY RIÊNG HỎNG [gate]», không cờ; lượt thường kế tăng dần và soát lại toàn cloud", () => kiemRiengHetLuot());
t("HT115-AC-7/vi-pham: lượt riêng có vi phạm, kể cả khi câu sau hỏng: nêu tên, để cờ, lượt thường kế chép trọn", async () => {
  for (const moc of [null, sauCau(DEM, traMa(500))]) {
    const cap = await capS03();
    const r = await rieng(cap, moc, { sau: () => VP.tangA[0](cap.admin) });
    assert.deepEqual([r.code, r.s.lan], [1, 1], r.log);
    assert.match(r.log, /^ĐẨY RIÊNG HỎNG \[gate\] \S+: LEAK GATE FAIL \(sau tráo\): .*source_registry=1/m);
    await VP.tangA[1](cap.admin);
    await xong(cap, {}, "tron", /lượt trước hỏng ở pha gate/);
    await khop(cap);
  }
});
t("HT115-AC-7/bo-doc: nhật ký lượt riêng không làm đổi số lượt thường; hai lượt thường kế cũng hỏng thì thước đỏ; ba lượt nhanh hỏng liền vẫn mở cảnh báo", async () => {
  const cap = await capS03();
  const loi = ({ sql }) => traMa(500)(sql);
  const ba = [];
  for (let i = 0; i < 3; i++) ba.push(await rieng(cap, loi));
  assert.deepEqual(ba.map((r) => r.code), [1, 1, 1]);
  const thuong = [await xong(cap, {}, "tang-dan")];
  const chen = `${ba.map((r) => r.log).join("\n")}\n`;
  const goc = nhatKy(thuong);
  const gop = chen + goc + chen;
  assert.equal(THUOC.dungLuot(gop).length, 1);
  assert.deepEqual(THUOC.dungLuot(gop), THUOC.dungLuot(goc));
  assert.deepEqual([docLuot(gop), docLoi(gop)], [docLuot(goc), docLoi(goc)]);
  const hai = [await luotSoat(cap, loi), await luotSoat(cap, loi)];
  assert.equal(thuoc([...thuong, ...hai]).status, "hong");

  // Cảnh báo PL22: launchd giả, nhật ký là chữ thật của ba lượt riêng vừa hỏng.
  const nk = thuMuc("ht115-nk-");
  const bang = BANG_JOB.filter((j) => j.ten === "s03-nap-15phut");
  const nhan = TIEN_TO + bang[0].nhan;
  let [tt, n] = [null, 0];
  const buoc = (i) => {
    const goiLenh = { lietKe: () => [nhan], inJob: () => `\tstate = not running\n\truns = ${n}\n\tlast exit code = ${n ? 1 : "(never exited)"}`, thuoc: () => ({ ma: 0, ra: "", loi: "" }) };
    const j = xetJob({ goiLenh, trangThai: tt, bayGio: new Date(Date.parse("2026-12-10T00:00:00Z") + i * 300e3), thuMucLog: nk, bang, chuaBat: [] });
    tt = j.trangThaiMoi;
    return j.do.has("job-fail:s03-nap-15phut");
  };
  const mo = [buoc(0)];
  for (const r of ba) {
    appendFileSync(path.join(nk, "s03-nap-15phut.log"), `${r.log}\nJOB STEP [zalo-import-daily] bước day-rieng mã 1 giây 9 nhanh 1\nJOB FAIL [zalo-import-daily] bước day-rieng mã 1\n`);
    mo.push(buoc(++n));
  }
  assert.deepEqual(mo, [false, false, false, true], "ba lượt nhanh hỏng liền phải mở cảnh báo, hai lượt thì chưa");
});
t("HT115-AC-7/chieu-do: bản sao để cờ ở mọi lỗi soát của đường riêng thì bị bắt", async () => {
  const mod = await dotBien([[`e.phase === "gate" && !e.chuaSoat`, `e.phase === "gate"`]]);
  await assert.rejects(kiemRiengHetLuot(mod), /chưa soát được mà để cờ/);
});
