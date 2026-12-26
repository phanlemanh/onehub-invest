// tran-chung-db.test.ts — HT87 trần chung tiền model trên DB của riêng lượt: không vượt trần khi hai tiến trình cùng gọi, sang kỳ theo giờ Việt
// Nam, đóng khi không xét được trần, chốt hỏng thì giữ mức giữ. E2, E5 của hồ sơ tran-chung-tien-model. Không gọi nhà cung cấp thật.
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { connect, createServer as createTcp, type AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pg from "pg";
// @ts-expect-error — mô-đun .mjs của pipeline, không có kiểu
import { apNeuThieu183 } from "../../pipeline/lib/ap-183-neu-thieu.mjs";
import { docTranChung, goiCoTran, LoiHetTranChung, LoiTranKhongDocDuoc, taoLopTran, type LopTran } from "../src/runtime/tran-chung.js";
import { voiDotBien } from "./helpers/dot-bien.js";

const DB = process.env.DATABASE_URL ?? "";
const MODEL = "anthropic:claude-haiku-5-5";
const AGENT = join(import.meta.dirname, "..");
const VIEC = "doc-gop-s03";
let db: pg.Client;
let sv: Server;
let may = "";
let nhan = 0;
let traLoi: (n: number) => { ma: number; cho?: string } | null = () => ({ ma: 200 }); // null: không bao giờ trả lời
const lops: LopTran[] = [];
const tam = mkdtempSync(join(tmpdir(), "ht87-tran-"));
const tepVai = (ten: string, chu: string) => { const p = join(tam, ten); writeFileSync(p, chu); return p; };

before(async () => {
  await apNeuThieu183(DB);
  db = new pg.Client({ connectionString: DB });
  await db.connect();
  assert.match((await db.query("SELECT current_database() AS d")).rows[0].d, /^oneinvest_suite_/);
  sv = createServer((q, s) => {
    q.resume();
    const t = traLoi(++nhan);
    if (!t) return;
    if (t.cho) s.setHeader("retry-after-ms", t.cho);
    s.writeHead(t.ma).end("{}");
  });
  await new Promise<void>((r) => sv.listen(0, "127.0.0.1", r));
  may = `http://127.0.0.1:${(sv.address() as AddressInfo).port}/`;
  // Tổng đã chốt cộng mức giữ sau MỖI lần ghi, theo ngày và tháng của dòng vừa ghi.
  await db.query(`CREATE TABLE ht87_tong (kieu text, usd float8);
    CREATE FUNCTION ht87_ghi_tong() RETURNS trigger LANGUAGE plpgsql AS $f$ BEGIN
      INSERT INTO ht87_tong SELECT 'ngay', sum(coalesce(chi_usd, giu_usd)) FROM ai_spend WHERE ngay = NEW.ngay;
      INSERT INTO ht87_tong SELECT 'thang', sum(coalesce(chi_usd, giu_usd)) FROM ai_spend WHERE date_trunc('month', ngay::timestamp) = date_trunc('month', NEW.ngay::timestamp);
      RETURN NULL; END $f$;
    CREATE TRIGGER ht87_tong AFTER INSERT OR UPDATE ON ai_spend FOR EACH ROW EXECUTE FUNCTION ht87_ghi_tong()`);
});
beforeEach(async () => {
  await db.query("DELETE FROM ai_spend; DELETE FROM ht87_tong");
  nhan = 0;
  traLoi = () => ({ ma: 200 });
});
after(async () => {
  await Promise.all(lops.map((l) => l.dong()));
  await db?.query("DROP TRIGGER IF EXISTS ht87_tong ON ai_spend; DROP FUNCTION IF EXISTS ht87_ghi_tong(); DROP TABLE IF EXISTS ht87_tong; DELETE FROM ai_spend");
  await db?.end();
  sv?.closeAllConnections();
  await new Promise((r) => sv?.close(r));
  rmSync(tam, { recursive: true, force: true });
});

const lop = (o: Partial<Parameters<typeof taoLopTran>[0]> = {}) => { const l = taoLopTran({ url: DB, ...o }); lops.push(l); return l; };
const daChi = (luc: string, usd: number, viec = VIEC, nhom = "doc_lan_mot") =>
  db.query("INSERT INTO ai_spend (luc, viec, nhom, model, trang_thai, giu_usd, chi_usd, cach_tinh) VALUES ($1, $2, $3, $4, 'nap-lai', 0, $5, 'nap-lai')", [luc, viec, nhom, MODEL, usd]);
const dong = async () => (await db.query("SELECT trang_thai, ky, giu_usd::float8 AS giu, chi_usd::float8 AS chi, cach_tinh AS cach FROM ai_spend WHERE trang_thai <> 'nap-lai' ORDER BY id")).rows;
/** Một lời qua máy chủ giả; không báo tiền thì chốt ở mức giữ. */
const mot = (l: Pick<LopTran, "goiCoTran">, them: Record<string, unknown> = {}, hetGioMs = 2000, tien?: object) =>
  l.goiCoTran({ viec: VIEC, model: MODEL, uocUsd: 0.01, soLanGui: 0, diaChi: may, ...them }, async (lan) => {
    const r = await fetch(may, { method: "POST", signal: AbortSignal.timeout(hetGioMs) });
    const cho = r.headers.get("retry-after-ms");
    lan.baoHttp(r.status, cho === null ? undefined : Number(cho));
    await r.text();
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    if (tien) lan.baoTien(tien);
    return "xong";
  });

const chayTienTrinh = (agentDir: string, luc: string, o: object = {}) => new Promise<string[]>((xong, hong) => {
  const ts = { url: DB, may, viec: VIEC, model: MODEL, soLoi: 4, uocUsd: 0.004, soLanGui: 2, hetGioMs: 400, luc, ...o };
  execFile(process.execPath, ["--import", "tsx", "tests/helpers/tran-chung-tien-trinh.ts", JSON.stringify(ts)], { cwd: agentDir, timeout: 60_000 },
    (e, out, err) => (e ? hong(new Error(`${e.message}\n${err}`)) : xong(JSON.parse(out.trim().split("\n").at(-1)!))));
});

/** Hai tiến trình, mỗi tiến trình bốn lời song song, một phần ba yêu cầu không được trả lời; còn chỗ cho đúng năm lần gửi. */
async function haiTienTrinh(agentDir: string, ky: "ngay" | "thang") {
  const luc = "2026-12-31T05:00:00Z"; // ngày cuối tháng: phần chừa của các ngày sau bằng 0
  if (ky === "ngay") await daChi("2026-12-31T04:00:00Z", 19.98);
  else await daChi("2026-12-10T04:00:00Z", 499.98);
  traLoi = (n) => (n % 3 === 0 ? null : { ma: 200 });
  const kq = (await Promise.all([chayTienTrinh(agentDir, luc), chayTienTrinh(agentDir, luc)])).flat();
  const tran = ky === "ngay" ? 20 : 500;
  const cuoi = (await db.query("SELECT sum(coalesce(chi_usd, giu_usd))::float8 AS s FROM ai_spend")).rows[0].s;
  const cao = Math.max(cuoi, (await db.query("SELECT max(usd) AS m FROM ht87_tong WHERE kieu = $1", [ky])).rows[0].m);
  assert.ok(cao <= tran + 1e-6, `tổng vượt trần: ${cao.toFixed(4)} / ${tran} USD`);
  const ds = await dong();
  const giuCho = ds.filter((d) => d.trang_thai !== "tu-choi");
  assert.equal(nhan, giuCho.length, "số yêu cầu tới máy chủ khác số lần giữ được chỗ");
  assert.equal(giuCho.length, 5);
  assert.ok(kq.includes("duoc") && kq.includes(`LoiHetTranChung:${ky}`), `kết cục ${kq.join(", ")}`);
  assert.ok(ds.some((d) => d.cach === "muc-giu"), "không có lời nào quá giờ");
}
for (const ky of ["ngay", "thang"] as const) {
  test(`E2 hai tiến trình cùng gọi sát trần ${ky}: tổng không lúc nào vượt trần`, () => haiTienTrinh(AGENT, ky));
}
test("E2 chiều đỏ: bỏ khoá giao dịch thì tổng vượt trần", async () => {
  await voiDotBien([{ tep: "agent/src/runtime/tran-chung.ts", cu: `await c.query("SELECT pg_advisory_xact_lock(7303, 87)");`, moi: `await c.query("SELECT pg_sleep(0.3)");` }], async (d) => {
    // Bản sửa chờ 0,3 giây trước khi cộng để hai tiến trình chắc chắn chồng nhau; bản thật có khoá nên chờ bao lâu cũng không chồng.
    await assert.rejects(haiTienTrinh(d, "ngay"), /tổng vượt trần/);
  });
});

async function sangKy(agentDir: string) {
  const goi = async (luc: string) => (await chayTienTrinh(agentDir, luc, { soLoi: 1 }))[0];
  await daChi("2026-12-23T04:00:00Z", 20);
  assert.equal(await goi("2026-12-23T16:59:59Z"), "LoiHetTranChung:ngay", "16:59Z còn là ngày 23");
  assert.equal(await goi("2026-12-23T17:00:00Z"), "duoc", "17:00Z đã sang ngày 24");
  await db.query("DELETE FROM ai_spend");
  await daChi("2026-12-10T04:00:00Z", 500);
  assert.equal(await goi("2026-12-31T16:59:59Z"), "LoiHetTranChung:thang");
  assert.equal(await goi("2026-12-31T17:00:00Z"), "duoc", "17:00Z đã sang tháng 1");
}
test("E2 sang ngày, sang tháng theo giờ Việt Nam thì gọi lại được", () => sangKy(AGENT));
test("E2 chiều đỏ: tính ngày theo UTC thì đỏ ở ca 17:00Z", async () => {
  await voiDotBien([{ tep: "pipeline/lib/ai-calls.mjs", cu: "with m as (select ($1::timestamptz at time zone 'Asia/Ho_Chi_Minh')::date as ngay)", moi: "with m as (select ($1::timestamptz at time zone 'UTC')::date as ngay)" }], async (d) => {
    await assert.rejects(sangKy(d), /17:00Z/);
  });
});

test("lời bị từ chối mang kỳ, nhóm, số đã chi, giờ mở lại; để lại một dòng tu-choi 0 USD và không gửi gì", async () => {
  await daChi("2026-12-23T04:00:00Z", 12);
  const l = lop({ bayGio: () => new Date("2026-12-23T05:00:00Z") });
  await assert.rejects(mot(l, { viec: "doc-gop-s03-lan-hai", uocUsd: 7 }), (e: LoiHetTranChung) => {
    assert.ok(e instanceof LoiHetTranChung);
    assert.deepEqual([e.ky, e.nhom, e.daChiUsd, e.tranUsd, e.moLaiLuc], ["ngay", "doc_lan_hai", 12, 20, "2026-12-23T17:00:00.000Z"]);
    return true;
  });
  assert.equal(nhan, 0);
  assert.deepEqual(await dong(), [{ trang_thai: "tu-choi", ky: "ngay", giu: 0, chi: 0, cach: null }]);
  const t = await docTranChung(db, new Date("2026-12-23T05:00:00Z"));
  assert.deepEqual([t.ngay, t.ngayUsd, t.ngayTran, t.thang, t.thangUsd, t.thangTran], ["2026-12-23", 12, 20, "2026-12", 12, 500]);
  assert.deepEqual(t.conLai, { doc_lan_mot: 8, viec_khac: 8, doc_lan_hai: 6 });
});

test("gửi lại: mỗi lần gửi một dòng; quá giờ rồi 500 rồi thành công là mức giữ, 0 và tiền thật", async () => {
  traLoi = (n) => (n === 1 ? null : { ma: n === 2 ? 500 : 200, cho: "1" });
  assert.equal(await mot(lop(), { soLanGui: 2 }, 300, { usd: 0.002 }), "xong");
  assert.deepEqual((await dong()).map((d) => [d.trang_thai, d.cach, d.chi]), [["chot", "muc-giu", 0.01], ["chot", "loi-http", 0], ["chot", "nha-cung-cap", 0.002]]);
});
test("402 không gửi lại; người gọi tự huỷ thì không gửi lại", async () => {
  traLoi = () => ({ ma: 402 });
  await assert.rejects(mot(lop(), { soLanGui: 2 }), /HTTP 402/);
  assert.equal(nhan, 1);
  traLoi = () => null;
  const huy = new AbortController();
  const l = lop();
  const p = l.goiCoTran({ viec: VIEC, model: MODEL, uocUsd: 0.01, soLanGui: 2, diaChi: may, signal: huy.signal }, () => fetch(may, { method: "POST", signal: huy.signal }));
  setTimeout(() => huy.abort(), 300);
  await assert.rejects(p);
  assert.equal(nhan, 2);
});

test("không ước được tiền: ném đúng lỗi của người gọi, không gửi, không ghi dòng nào", async () => {
  for (const uocUsd of [NaN, () => { throw new Error("thiếu trần token ra"); }]) await assert.rejects(mot(lop(), { uocUsd }), /mức ước|thiếu trần token ra/);
  assert.equal(nhan, 0);
  assert.deepEqual(await dong(), []);
});
test("yêu cầu chưa rời máy: 0 USD, không gửi lại", async () => {
  let lan = 0;
  await assert.rejects(lop().goiCoTran({ viec: VIEC, model: MODEL, uocUsd: 0.01, soLanGui: 2, diaChi: may }, async (l) => { lan++; l.baoChuaGui(); throw new Error("tham số sai"); }), /tham số sai/);
  assert.equal(lan, 1);
  assert.deepEqual((await dong()).map((d) => [d.trang_thai, d.cach, d.chi]), [["chot", "chua-gui", 0]]);
});

test("chốt không ghi được: kết quả vẫn trả, mức giữ ở lại, có dòng cảnh báo", async () => {
  await db.query(`CREATE FUNCTION ht87_chan() RETURNS trigger LANGUAGE plpgsql AS $f$ BEGIN RAISE EXCEPTION 'chan'; END $f$;
    CREATE TRIGGER ht87_chan BEFORE UPDATE ON ai_spend FOR EACH ROW EXECUTE FUNCTION ht87_chan()`);
  try {
    const log: string[] = [];
    assert.equal(await mot(lop({ log: (d) => log.push(d) }), {}, 2000, { usd: 0.001 }), "xong");
    assert.deepEqual(await dong(), [{ trang_thai: "giu", ky: null, giu: 0.01, chi: null, cach: null }]);
    assert.equal(log.length, 1);
    assert.match(log[0], /^JOB WARN \[tran-chung\] chot-hong/);
  } finally {
    await db.query("DROP TRIGGER ht87_chan ON ai_spend; DROP FUNCTION ht87_chan()");
  }
});

test("tệp giá và bảng lệch: lấy giá cao hơn, cảnh báo một lần", async () => {
  const log: string[] = [];
  const l = lop({ log: (d) => log.push(d), giaCauHinh: new Map([["anthropic/claude-haiku-5.5", { vao: 1, ra: 0.2, nguong: 100_000, vaoTren: 5, raTren: 2.5 }]]) });
  for (let i = 0; i < 2; i++) await mot(l, { uocUsd: (g: { vao: number; ra: number }) => (g.vao + g.ra) / 100 }, 2000, { vao: 1000, ra: 1000 });
  assert.deepEqual((await dong()).map((d) => [d.giu, d.chi]), [[0.015, 0.0015], [0.015, 0.0015]]); // giá vào của tệp (1), giá ra của bảng (0,5)
  assert.equal(log.filter((d) => /gia-lech/.test(d)).length, 1);
});

/** Lời phải bị từ chối với đúng lý do, không gửi yêu cầu, không ghi dòng nào. */
async function tuChoi(l: Pick<LopTran, "goiCoTran">, lyDo: string, them: Record<string, unknown> = {}, thongDiep = /./) {
  await assert.rejects(mot(l, them), (e: LoiTranKhongDocDuoc) => { assert.ok(e instanceof LoiTranKhongDocDuoc, String(e)); assert.equal(e.lyDo, lyDo); assert.match(e.message, thongDiep); return true; });
  assert.equal(nhan, 0, `${nhan} yêu cầu, chờ 0`);
}
test("E5 không nối được DB, model không có giá: không gọi", async () => {
  await tuChoi(lop({ url: "postgres://127.0.0.1:1/x" }), "khong-noi-duoc-db");
  await tuChoi(lop(), "khong-co-gia", { model: "gateway:khong/co" });
  assert.deepEqual(await dong(), []);
});
test("DB chớp một lần rồi lành: lời vẫn gửi, đúng một dòng giữ chỗ", async () => {
  const dich = new URL(DB);
  let noi = 0;
  const cau = createTcp((k) => {
    if (++noi === 1) return void k.destroy();
    const toi = connect(Number(dich.port || 5432), dich.hostname);
    k.on("error", () => toi.destroy()).pipe(toi).on("error", () => k.destroy()).pipe(k);
  });
  await new Promise<void>((r) => cau.listen(0, "127.0.0.1", r));
  const quaCau = new URL(DB);
  quaCau.hostname = "127.0.0.1";
  quaCau.port = String((cau.address() as AddressInfo).port);
  const l = taoLopTran({ url: quaCau.href, choNoiLaiMs: [5, 5] });
  try {
    assert.equal(await mot(l), "xong");
    assert.deepEqual([noi, nhan, (await dong()).length], [2, 1, 1]);
  } finally {
    await l.dong();
    await new Promise((r) => cau.close(r));
  }
});
test("E5 lược đồ chưa có ai_spend: không gọi", async () => {
  await db.query("ALTER TABLE ai_spend RENAME TO ai_spend_an");
  try {
    await tuChoi(lop(), "thieu-migration-183");
  } finally {
    await db.query("ALTER TABLE ai_spend_an RENAME TO ai_spend");
  }
});
test("E5 nhà cung cấp thật chỉ gọi được từ máy thu và DB oneinvest", async () => {
  const that = { diaChi: undefined };
  const saiVai = /không có vai may-thu/, saiDb = /không phải DB máy thu/;
  const thu = tepVai("thu.env", "VAI=may-thu\n"), m5 = tepVai("m5.env", "VAI=may-phat-trien\n");
  await tuChoi(lop({ tepVai: thu }), "ngoai-may-thu", that, saiDb); // vai đúng, DB khác
  await tuChoi(lop({ tepVai: m5 }), "ngoai-may-thu", that, saiVai);
  await tuChoi(lop({ tepVai: join(tam, "khong-co.env") }), "ngoai-may-thu", that, saiVai);
  const thu2 = tepVai("thu2.env", "export VAI=\"may-thu\"\n");
  await tuChoi(lop({ tepVai: thu2 }), "ngoai-may-thu", { diaChi: "https://ai-gateway.vercel.sh/v1/ai" }, saiDb);
  // Đối chứng dương: đủ vai và DB thì gửi được. DB của lượt không mang tên oneinvest được, nên kết nối này thấy một current_database() giả.
  await db.query("CREATE SCHEMA ht87_ten; CREATE FUNCTION ht87_ten.current_database() RETURNS name LANGUAGE sql AS $f$ SELECT 'oneinvest'::name $f$");
  try {
    const u = new URL(DB);
    u.searchParams.set("options", "-c search_path=ht87_ten,pg_catalog,public");
    const url = u.href.replaceAll("+", "%20");
    await tuChoi(lop({ url, tepVai: m5 }), "ngoai-may-thu", that, saiVai);
    for (const [i, tep] of [thu, thu2].entries()) {
      assert.equal(await mot(lop({ url, tepVai: tep }), that), "xong");
      assert.deepEqual([nhan, (await dong()).length], [i + 1, i + 1]);
    }
  } finally {
    await db.query("DROP SCHEMA ht87_ten CASCADE");
  }
});
test("E5 máy chủ giả không được ghi tiền vào DB tên oneinvest: từ chối trước khi nối", async () => {
  const u = new URL("postgres://127.0.0.1");
  u.pathname = "/oneinvest";
  u.port = "1"; // cổng chết: có nối thử thì lý do là khong-noi-duoc-db
  await tuChoi(lop({ url: u.toString() }), "ngoai-may-thu");
});

test("sổ tiền theo AI_SPEND_DATABASE_URL trước, rồi DATABASE_URL", async () => {
  const cu = process.env.AI_SPEND_DATABASE_URL;
  try {
    process.env.AI_SPEND_DATABASE_URL = "postgres://127.0.0.1:1/x";
    await tuChoi({ goiCoTran }, "khong-noi-duoc-db");
    delete process.env.AI_SPEND_DATABASE_URL;
    assert.equal(await mot({ goiCoTran }), "xong");
  } finally {
    if (cu === undefined) delete process.env.AI_SPEND_DATABASE_URL; else process.env.AI_SPEND_DATABASE_URL = cu;
  }
});
