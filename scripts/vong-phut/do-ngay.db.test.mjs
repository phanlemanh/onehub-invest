// do-ngay.db.test.mjs — BT37 lệnh đo trên DB dùng một lần. Chạy qua _acceptance/bieu-do-vong-phut/rang/chay.sh (E1, E4, E5, E6) ở khe M5.
// Tên ca mở đầu bằng mã tiêu chí; mỗi chiều đỏ là một cây chép sửa đúng một chỗ. Số mong đợi tính tay, ghi cạnh tin.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

import { CONG_TAC, doiCheDo } from "../../pipeline/lan-nhanh-s03.mjs";
import { dungDbRieng, noiDung } from "../lib/thuoc-dang-den-db-rieng.mjs";
import { chayChiDoc, cauDo, docHangSoVisible, docLuotSync, doTre } from "../thuoc-dang-den-invest.mjs";
import { cauNgay, congNgay } from "./dong.mjs";
import { LENH, REPO, caiBai, caiTin, cay, choHien, docDong, donSach, goTin, goi, nhatKy, vn } from "./fixtures/tin-gia.mjs";

const NOI = noiDung();
if (NOI.tuChoi) { console.error(`do-ngay.db: từ chối — ${NOI.tuChoi}`); process.exit(2); }
const ca = (ten, fn) => test(ten, { skip: NOI.boQua ?? false }, fn);
const pg = createRequire(path.join(REPO, "app/package.json"))("pg");
const TAM = mkdtempSync(path.join(tmpdir(), "bt37-"));
let RIENG, c;
before(async () => {
  if (NOI.boQua) return;
  RIENG = await dungDbRieng(NOI);
  c = new pg.Client({ connectionString: RIENG.url });
  await c.connect();
});
after(async () => { rmSync(TAM, { recursive: true, force: true }); await c?.end().catch(() => {}); await RIENG?.xoa(); });

/** Mỗi ca tự đủ: dọn sạch rồi dựng nền. */
const sach = () => donSach(c);
let soLog = 0;
const tepLog = (...a) => { const f = path.join(TAM, `sync-${++soLog}.log`); writeFileSync(f, nhatKy(...a)); return f; };
const jsonl = (r) => { assert.equal(r.ma, 0, r.err); return r.out.trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)); };
const tomTat = (d) => [d.chu.n, d.chu.p50, d.chu.p90, d.chu.kip10, d.chu.kip30, d.chu.muon, d.chu.cho, d.chua_hien];
/** So dòng với bảng viết trước; trả câu nêu ngày và số. */
const lech = (dong, bang) => Object.entries(bang).flatMap(([ngay, so]) => {
  const d = dong.find((x) => x.ngay === ngay), thay = d ? tomTat(d) : null;
  return JSON.stringify(thay) === JSON.stringify(so) ? [] : [`${ngay}: lệnh ra ${JSON.stringify(thay)}, phải ${JSON.stringify(so)}`];
});

// ---------------------------------------------------------------- AC-1 --

// Đăng hh:10, đủ trường hh:12 → lượt hh:15 xong hh:16 = 6 phút. Đăng hh:00, đủ hh:05 → 16; đủ hh:20 → 31; đủ hh:35 → 46.
const SAU = (d, g = "09") => ({ dang: `${d}T${g}:10`, du: `${d}T${g}:12` });
const P16 = (d, g = "10") => ({ dang: `${d}T${g}:00`, du: `${d}T${g}:05` });
const NGAY = ["2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"];
const [D1, D2, D3, D4] = NGAY;
const TIN = [
  ...Array(4).fill(SAU(D1)), ...Array(3).fill(P16(D1)), { dang: `${D1}T10:00`, du: `${D1}T10:20` }, { dang: `${D1}T10:00`, du: `${D1}T10:20` }, { dang: `${D1}T10:00`, du: `${D1}T10:35` },
  ...Array(3).fill(SAU(D2)), ...Array(2).fill(P16(D2)), ...Array(4).fill({ dang: `${D2}T11:00`, du: "2026-12-13T09:00" }),
  { dang: `${D2}T12:00`, du: "2026-12-30T00:00" }, { dang: `${D2}T13:00`, du: null }, { dang: `${D2}T13:00`, du: null },
  // mốc cắt của D3 là 00:00 ngày 14/12: A hiện 23:59:59 ngày 13 thì kịp, B hiện đúng 00:00:00 thì muộn; C đăng 23:59 giờ VN vẫn thuộc D3, hiện 00:01
  { dang: `${D3}T10:10`, du: "2026-12-13T23:58:50" }, { dang: `${D3}T10:10`, du: "2026-12-13T23:59:10" }, { dang: `${D3}T23:59`, du: `${D3}T23:59` }, ...Array(5).fill(SAU(D3)),
  ...Array(5).fill(SAU(D4)), ...Array(5).fill(P16(D4)),
].map((t, i) => ({ id: `bt37_${String(i).padStart(2, "0")}`, ...t }));
// C đủ trường lúc 23:59:00 nên lượt 23:59:00 của ngày ấy đưa nó lên lúc 23:59:59: 1 phút.
const BANG = {
  [D1]: [10, 16, 32.5, 4, 7, 0, 0, 0],
  [D2]: [5, 6, 16, 3, 5, 4, 1, 2],
  [D3]: [7, 6, 911.6, 6, 6, 1, 0, 0],
  [D4]: [10, 11, 16, 5, 10, 0, 0, 0],
};
const SANG = "2026-12-14T06:00";
async function theGioi() {
  await sach();
  for (const t of TIN) await caiTin(c, t);
  return tepLog("2026-11-20", "2026-12-25", [D4, "2026-12-14"]);
}

ca("BT37-AC-1/bang-tay bốn ngày, 40 tin: mọi số bằng bảng tính tay, bốn nhóm cộng lại đúng tổng tin", async () => {
  assert.equal(TIN.length, 40);
  const log = await theGioi();
  const dong = jsonl(goi(REPO, RIENG.url, LENH, ["--dung-lai", "4", "--thu"], { now: SANG, log }));
  assert.deepEqual(lech(dong, BANG), []);
  assert.deepEqual(dong.map((d) => d.chot), [true, true, true, false]);
  const { rows } = await c.query(`SELECT to_char(p.posted_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS ngay, count(*)::int AS n
    FROM sale_offer_records o JOIN stg_zalo_posts p ON p.post_id = o.post_ids[1] GROUP BY 1 ORDER BY 1`);
  assert.deepEqual(dong.map((d) => ({ ngay: d.ngay, n: d.chu.n + d.chu.muon + d.chu.cho + d.chua_hien })), rows);
});
ca("BT37-AC-1/bang-tt1 bỏ mốc cắt thì n, một nửa, 90% bằng đúng TT1", async () => {
  const log = await theGioi();
  const ts = { ngays: NGAY, luot: docLuotSync(readFileSync(log, "utf8")), hangSo: docHangSoVisible() };
  const tt1 = (await doTre(c, { ...ts, homNay: "2026-12-14" })).filter((r) => r.nguon === "S03");
  const sql = cauNgay(readFileSync(path.join(REPO, "pipeline/sql/460_thuoc-do-tre.sql"), "utf8"), { cat: false });
  const k = cauDo({ ...ts, sql });
  const ta = new Map((await chayChiDoc(c, k.sql, k.params)).rows.map((r) => [r.ngay, r]));
  const tron = (x) => Math.round(Number(x) * 10) / 10;
  const sai = tt1.filter((r) => { const x = ta.get(r.ngay); return x.n !== r.n || tron(x.p50) !== r.p50 || tron(x.p90) !== r.p90; });
  assert.ok(tt1.every((r) => r.n > 0));
  assert.deepEqual(sai, []);
  console.log(`# so với TT1: ${tt1.length} ngày, lệch ${sai.length}`);
});
ca("BT37-AC-1/da-chot tin lên muộn thêm, tin bị gỡ, tin thiếu trường về sau mới hiện: hai số phút và n không đổi", async () => {
  const log = await theGioi();
  const lai = (now, t = REPO) => goi(t, RIENG.url, LENH, ["--dung-lai", "28"], { now, log });
  const hang = (now, t) => goi(t ?? cay(), RIENG.url, LENH, [], { now, log });
  const cua = async (ngay) => (await docDong(c)).find((r) => r.entity === ngay).d;
  assert.equal(lai(SANG).ma, 0);
  const dau = await cua(D2);
  for (let i = 0; i < 30; i++) await caiTin(c, { id: `muon_${i}`, dang: `${D2}T14:00`, du: "2026-12-14T09:00" });
  assert.equal(hang("2026-12-15T06:00").ma, 0);
  const sau = await cua(D2);
  assert.deepEqual([sau.chu.n, sau.chu.p50, sau.chu.p90, sau.chu.kip10, sau.chu.kip30], [dau.chu.n, dau.chu.p50, dau.chu.p90, dau.chu.kip10, dau.chu.kip30]);
  assert.deepEqual([sau.chu.muon, sau.chua_hien], [dau.chu.muon + 30, 2]);
  await choHien(c, TIN.find((t) => t.du === null).id); // dữ kiện có từ lúc đăng nên câu đo xếp vào «kịp»
  assert.equal(hang("2026-12-21T06:00").ma, 0); // ngày D+10
  const muoi = await cua(D2);
  assert.deepEqual([muoi.chu.n, muoi.chu.p50, muoi.chu.p90, muoi.chu.muon, muoi.chua_hien], [dau.chu.n, dau.chu.p50, dau.chu.p90, dau.chu.muon + 31, 1]);
  await goTin(c, Array.from({ length: 10 }, (_, i) => `muon_${i}`));
  assert.equal(hang("2026-12-22T06:00").ma, 0);
  assert.equal((await cua(D2)).chu.muon, muoi.chu.muon, "gỡ tin muộn thì số muộn không giảm");
  const truocGo = (await cua(D1)).chu;
  const kip = [...TIN.filter((t) => t.dang.startsWith(D1)), ...TIN.filter((t) => t.dang.startsWith(D2)).slice(0, 5), ...TIN.filter((t) => t.dang.startsWith(D3)).slice(-5)];
  assert.equal(kip.length, 20);
  await goTin(c, kip.map((t) => t.id));
  const pha = cay(["scripts/vong-phut/dong.mjs", "if (cu?.chot) {", "if (false) {"]);
  await c.query("CREATE TABLE luu AS SELECT * FROM dq_check_results");
  assert.equal(hang("2026-12-23T06:00", pha).ma, 0);
  assert.notDeepEqual((await cua(D1)).chu, truocGo, "bản sao tính lại ngày đã chốt phải đỏ");
  await c.query("DELETE FROM dq_check_results; INSERT INTO dq_check_results SELECT * FROM luu; DROP TABLE luu");
  assert.equal(hang("2026-12-23T06:00").ma, 0);
  assert.deepEqual((await cua(D1)).chu, truocGo);
  // mười tin kịp của ngày D1 đã gỡ, rồi bốn tin lên muộn: đủ bốn; cách đếm cũ trừ tin gỡ vào tin muộn nên ra 0
  assert.equal(truocGo.muon, 0);
  for (let i = 0; i < 4; i++) await caiTin(c, { id: `sau_go_${i}`, dang: `${D1}T15:00`, du: "2026-12-14T09:00" });
  await c.query("CREATE TABLE luu AS SELECT * FROM dq_check_results");
  assert.equal(hang("2026-12-24T06:00", cay(["scripts/vong-phut/dong.mjs", "Math.max(muon, moi.muon, ", "Math.max(muon, "])).ma, 0);
  assert.equal((await cua(D1)).chu.muon, 0, "bản sao đếm theo cách cũ phải thiếu tin muộn");
  await c.query("DELETE FROM dq_check_results; INSERT INTO dq_check_results SELECT * FROM luu; DROP TABLE luu");
  assert.equal(hang("2026-12-24T06:00").ma, 0);
  assert.deepEqual((await cua(D1)).chu, { ...truocGo, muon: 4 });
});
ca("BT37-AC-1/thieu-bai số bài của ngày và dấu thiếu bài đúng ở 0, 49%, 50% trung vị 14 ngày trước", async () => {
  await sach();
  const log = tepLog("2026-11-20", "2026-12-25");
  // 14 ngày trước mỗi ngày xét đều 100 bài; ngày xét: 15/12 có 0, 16/12 có 49, 17/12 có 50
  for (let d = "2026-12-01"; d < "2026-12-15"; d = congNgay(d, 1)) await caiBai(c, d, 100);
  await caiBai(c, "2026-12-16", 49); await caiBai(c, "2026-12-17", 50);
  const xet = (t) => jsonl(goi(t, RIENG.url, LENH, ["--dung-lai", "3", "--thu"], { now: "2026-12-18T06:00", log })).map((d) => [d.ngay, d.bai, d.thieu_bai]);
  const dung = [["2026-12-15", 0, true], ["2026-12-16", 49, true], ["2026-12-17", 50, false]];
  assert.deepEqual(xet(REPO), dung);
  // Biên: 7 ngày 100 bài, 7 ngày 98 bài, ngày xét 49 bài: trung vị 99, 49 < 49,5; gồm ngày xét (bỏ ngày xa nhất, 100 bài) thì 98 và 49 không dưới 49
  await c.query("DELETE FROM stg_zalo_posts");
  for (let i = 1; i <= 14; i++) await caiBai(c, congNgay("2026-12-17", -i), i > 7 ? 100 : 98);
  await caiBai(c, "2026-12-17", 49);
  const cuoi = (t) => xet(t).at(-1);
  assert.deepEqual(cuoi(REPO), ["2026-12-17", 49, true]);
  assert.deepEqual(cuoi(cay(["scripts/vong-phut/do-ngay.mjs", "congNgay(ngay, -1 - i)", "congNgay(ngay, -i)"])), ["2026-12-17", 49, false], "bản sao gồm cả ngày đang xét phải đỏ");
});
ca("BT37-AC-1/chieu-do bỏ mốc cắt, cắt theo giờ UTC: đỏ, nêu ngày và số", async () => {
  const log = await theGioi();
  const chay = (...pha) => lech(jsonl(goi(cay(...pha), RIENG.url, LENH, ["--dung-lai", "4", "--thu"], { now: SANG, log })), BANG);
  assert.match(chay(["scripts/vong-phut/dong.mjs", "{ cat = true } = {}", "{ cat = false } = {}"])[0] ?? "", /^2026-12-11: lệnh ra \[9,/);
  assert.match(chay(["scripts/vong-phut/dong.mjs", `const HAN = "(ngay + 2)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'"`, `const HAN = "(ngay + 2)::timestamp AT TIME ZONE 'UTC'"`])[0] ?? "", /^2026-12-1[12]: lệnh ra \[/);
});

// ---------------------------------------------------------------- AC-4 --

/** Một tin mỗi ngày trong khoảng, đủ để mỗi ngày có dòng. */
async function moiNgayMotTin(tu, den) { for (let d = tu; d <= den; d = congNgay(d, 1)) await caiTin(c, { id: `n_${d}`, ...SAU(d) }); }
const bamKhac = async () => (await c.query("SELECT md5(coalesce(string_agg(d::text, '|' ORDER BY id), '')) AS h FROM dq_check_results d WHERE check_name <> 's03-vong-phut'")).rows[0].h;
const GIO = (i) => `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`;

ca("BT37-AC-4/mot-luot 96 nhịp một ngày: chưa dựng lại thì không đo; đã dựng lại thì đúng một lượt, hôm sau thêm một ngày", async () => {
  await sach(); await moiNgayMotTin("2026-11-25", "2026-12-15");
  await c.query("INSERT INTO dq_check_results (check_name, entity, status, detail) VALUES ('kiem-khac', 'x', 'pass', 'y')");
  const log = tepLog("2026-11-20", "2026-12-25"), t = cay(), khac = await bamKhac();
  const nhip = (ngay, i) => goi(t, RIENG.url, LENH, [], { now: `${ngay}T${GIO(i)}`, log });
  const daGhi = [];
  for (let i = 0; i < 96; i++) daGhi.push(nhip("2026-12-11", i).out);
  assert.equal((await docDong(c)).length, 0);
  assert.ok(daGhi.slice(20).every((x) => x.includes("chưa dựng lại lần nào")), daGhi.join(""));
  assert.equal(goi(t, RIENG.url, LENH, ["--dung-lai", "5"], { now: "2026-12-11T04:00", log }).ma, 0);
  assert.equal((await docDong(c)).length, 5);
  const ra = [];
  for (let i = 0; i < 96; i++) ra.push(nhip("2026-12-12", i));
  assert.ok(ra.every((r) => r.ma === 0 && r.err === ""), ra.find((r) => r.ma || r.err)?.err);
  assert.equal(ra.filter((r) => r.out.includes("đã ghi")).length, 1);
  assert.equal(ra.findIndex((r) => r.out.includes("đã ghi")), 20, "lượt 05:00");
  const dong = await docDong(c);
  assert.deepEqual(dong.map((d) => d.entity), ["2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11"]);
  assert.equal(await bamKhac(), khac);
});
for (const dung of [3, 10]) {
  ca(`BT37-AC-4/dung-${dung}-ngay bước đo đứng ${dung} ngày: lượt kế tiếp bù đủ ngày, không dòng tạm tính nào quá hạn`, async () => {
    await sach(); await moiNgayMotTin("2026-11-25", "2026-12-24");
    const log = tepLog("2026-11-20", "2026-12-25"), t = cay();
    assert.equal(goi(t, RIENG.url, LENH, ["--dung-lai", "4"], { now: "2026-12-11T06:00", log }).ma, 0);
    await caiTin(c, { id: "muon_10", dang: "2026-12-10T11:00", du: "2026-12-12T09:00" }); // lên muộn trong lúc bước đo đứng
    const nay = congNgay("2026-12-11", dung + 1);
    const soat = async (cay_) => {
      const r = goi(cay_, RIENG.url, LENH, [], { now: `${nay}T06:00`, log });
      assert.equal(r.ma, 0, r.err);
      const dong = new Map((await docDong(c)).map((d) => [d.entity, d.d])), loi = [];
      for (let d = "2026-12-07"; d < nay; d = congNgay(d, 1)) {
        if (!dong.has(d)) loi.push(`hở ngày ${d}`);
        else if (dong.get(d).chot !== (d < congNgay(nay, -1))) loi.push(`ngày ${d} chốt sai`);
      }
      if (dong.get("2026-12-10").chu.muon !== 1) loi.push("ngày 2026-12-10 thiếu tin muộn");
      return loi;
    };
    if (dung === 10) {
      await c.query("CREATE TABLE luu AS SELECT * FROM dq_check_results");
      assert.match((await soat(cay(["scripts/vong-phut/do-ngay.mjs", "ts.dungLai ?? SO_NGAY_DO", "ts.dungLai ?? 7"]))).join("; "), /hở ngày 2026-12-11|ngày 2026-12-10 chốt sai/, "bản sao chỉ đo bảy ngày phải đỏ");
      await c.query("DELETE FROM dq_check_results; INSERT INTO dq_check_results SELECT * FROM luu; DROP TABLE luu");
    }
    assert.deepEqual(await soat(t), []);
  });
}
ca("BT37-AC-4/hong quá trần, mất kết nối, bị giết giữa giao dịch: dòng cũ còn nguyên, một dòng JOB WARN, tối đa ba lần cách nhau một giờ", async () => {
  await sach(); await moiNgayMotTin("2026-12-01", "2026-12-12");
  const log = tepLog("2026-11-20", "2026-12-25"), t = cay();
  assert.equal(goi(t, RIENG.url, LENH, ["--dung-lai", "5"], { now: "2026-12-11T06:00", log }).ma, 0);
  const truoc = (await docDong(c)).map((d) => d.bam);
  const nhip = (gio, env, cay_ = t) => goi(cay_, RIENG.url, LENH, [], { now: `2026-12-12T${gio}`, log, env });
  const cham = { VP_TRAN_MS: "1" };
  const a = nhip("06:00", cham);
  assert.equal(a.ma, 1); assert.match(a.err, /^JOB WARN \[vong-phut\] câu đo quá 0\.001 giây/);
  assert.match(nhip("06:15", cham).out, /chưa đầy một giờ/);
  const b = nhip("07:15", cham);
  assert.equal(b.ma, 1); assert.equal(b.err, ""); assert.match(b.out, /lần 2\/3 hỏng/);
  assert.match(nhip("08:30", { CLOUD_SYNC_LOG: path.join(TAM, "khong-co.log") }).out, /lần 3\/3 hỏng: không thấy nhật ký/);
  assert.match(nhip("12:00").out, /đã hỏng 3 lần/);
  assert.deepEqual((await docDong(c)).map((d) => d.bam), truoc);
  const dutNoi = goi(cay(), RIENG.url.replace(/@([^/]+)\//, "@127.0.0.1:1/"), LENH, [], { now: "2026-12-12T06:00", log });
  assert.match(dutNoi.err, /^JOB WARN \[vong-phut\] không nối được DB/);
  // nhật ký đồng bộ dừng sớm hơn dữ liệu: bỏ lượt, không chốt cả ngày thành «muộn»
  const cu_ = tepLog("2026-11-20", "2026-12-08");
  assert.match(goi(cay(), RIENG.url, LENH, [], { now: "2026-12-12T06:00", log: cu_ }).err, /^JOB WARN \[vong-phut\] nhật ký lượt đồng bộ dừng ở 2026-12-08/);
  assert.notEqual(goi(t, RIENG.url, LENH, ["--dung-lai", "5", "--thu"], { now: "2026-12-12T06:00", log: cu_ }).ma, 0);
  const boRao = goi(cay(["scripts/vong-phut/do-ngay.mjs", "- het > 864e5", "- het > Infinity"]), RIENG.url, LENH, ["--dung-lai", "5", "--thu"], { now: "2026-12-12T06:00", log: cu_ });
  assert.ok(jsonl(boRao).some((d) => d.chot && d.chu.n === 0 && d.chu.muon + d.chu.cho > 0), "bản bỏ rào phải chốt một ngày có tin mà không tin nào lên kịp");
  assert.deepEqual((await docDong(c)).map((d) => d.bam), truoc);
  // bảng bị khoá: lượt tự bỏ sau trần chờ khoá và được đếm, không treo tới lúc bị bên gọi giết
  await c.query("BEGIN; LOCK TABLE dq_check_results IN ACCESS EXCLUSIVE MODE");
  const khoa = cay(), t0 = Date.now();
  try { assert.match(nhip("06:00", {}, khoa).err, /^JOB WARN \[vong-phut\] lỗi đo hay ghi \(55P03\)/); } finally { await c.query("ROLLBACK"); }
  assert.ok(Date.now() - t0 < 40e3, "chờ khoá quá lâu");
  assert.match(nhip("06:15", {}, khoa).out, /chưa đầy một giờ/);
  // bị giết khi đang chèn: trigger ngủ ở dòng thứ hai
  await c.query(`CREATE FUNCTION ngu() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.entity = '2026-12-07' THEN PERFORM pg_sleep(6); END IF; RETURN NEW; END $$;
    CREATE TRIGGER ngu BEFORE INSERT ON dq_check_results FOR EACH ROW EXECUTE FUNCTION ngu()`);
  const giet = async (cay_) => {
    const p = spawn(process.execPath, [path.join(cay_, LENH)], { stdio: "ignore", env: { ...process.env, DATABASE_URL: RIENG.url, VP_NOW: vn("2026-12-12T06:00").toISOString(), VP_LOGS: path.join(cay_, "pipeline/logs"), CLOUD_SYNC_LOG: log } });
    const dang = () => c.query("SELECT 1 FROM pg_stat_activity WHERE application_name = 'vong-phut' AND wait_event = 'PgSleep'").then((r) => r.rowCount > 0);
    for (let i = 0; i < 100 && !(await dang()); i++) await new Promise((r) => setTimeout(r, 100));
    assert.ok(await dang(), "không bắt được lúc đang chèn");
    p.kill("SIGKILL");
    await c.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE application_name = 'vong-phut'");
    for (let i = 0; i < 100 && (await c.query("SELECT 1 FROM pg_stat_activity WHERE application_name = 'vong-phut'")).rowCount; i++) await new Promise((r) => setTimeout(r, 100));
    return (await docDong(c)).map((d) => d.bam);
  };
  assert.deepEqual(await giet(cay()), truoc);
  assert.notDeepEqual(await giet(cay(["scripts/vong-phut/do-ngay.mjs", 'giaoDich(c, "BEGIN", async', 'giaoDich(c, "SELECT 1", async'])), truoc, "bản sao ghi ngoài giao dịch phải đỏ");
  await c.query("DROP TRIGGER ngu ON dq_check_results; DROP FUNCTION ngu()");
});
ca("BT37-AC-4/khong-lay-sang bước vòng phút hỏng: dòng của C2 vẫn ghi, mã thoát của do-lam-giau bằng lượt không có bước này", async () => {
  await sach(); await moiNgayMotTin("2026-12-01", "2026-12-12");
  const log = tepLog("2026-11-20", "2026-12-25");
  assert.equal(goi(REPO, RIENG.url, LENH, ["--dung-lai", "5"], { now: "2026-12-11T06:00", log }).ma, 0);
  const soC2 = async () => (await c.query("SELECT count(*)::int AS n FROM dq_check_results WHERE check_name = 'scorecard:chuan-dau-ra'")).rows[0].n;
  const luot = async (env, ...pha) => { const a = await soC2(), r = goi(cay(...pha), RIENG.url, "pipeline/do-lam-giau.mjs", ["--write"], { now: "2026-12-12T06:00", log, env }); return { ma: r.ma, c2: (await soC2()) - a, canh: (r.err.match(/JOB WARN \[vong-phut\]/g) ?? []).length, ghi: r.out.includes("vong-phut: đã ghi") }; };
  const khong = await luot({}, ["pipeline/do-lam-giau.mjs", "      vongPhutAnToan();\n", ""]);
  assert.deepEqual([khong.c2, khong.canh, khong.ghi], [1, 0, false]);
  assert.deepEqual(await luot({ VP_TRAN_MS: "1" }), { ma: khong.ma, c2: 1, canh: 1, ghi: false });
  assert.deepEqual(await luot({}), { ma: khong.ma, c2: 1, canh: 0, ghi: true });
});

// ---------------------------------------------------------------- AC-5 --

ca("BT37-AC-5/dung-lai 35 ngày tin, ba ngày đã chốt: thêm đúng 25 dòng, ba dòng cũ nguyên từng byte; chạy lại không thêm; 29 bị từ chối; --thu không ghi", async () => {
  await sach(); await moiNgayMotTin("2026-11-10", "2026-12-14");
  const log = tepLog("2026-11-05", "2026-12-25"), now = "2026-12-15T06:00";
  const ngay28 = Array.from({ length: 28 }, (_, i) => congNgay("2026-12-15", i - 28));
  const chay = (t, ...a) => goi(t, RIENG.url, LENH, ["--dung-lai", ...a], { now, log });
  const cu = ngay28.slice(10, 13);
  for (const d of cu) await c.query("INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES ('2026-12-01', 's03-vong-phut', $1, 'pass', $2)",
    [d, JSON.stringify({ v: 1, ngay: d, chot: true, dung_lai: false, chu: { n: 77, p50: 1, p90: 2, kip10: 77, kip30: 77, muon: 0, cho: 0 } })]);
  const bamCu = async () => (await docDong(c)).filter((r) => cu.includes(r.entity)).map((r) => r.bam);
  const b0 = await bamCu();
  assert.equal(jsonl(chay(REPO, "28", "--thu")).length, 25);
  assert.equal((await docDong(c)).length, 3);
  assert.equal(chay(REPO, "29").ma, 2);
  assert.equal(chay(REPO, "28").ma, 0);
  const dong = await docDong(c);
  assert.deepEqual(dong.map((r) => r.entity), ngay28);
  assert.equal(dong.filter((r) => r.d.dung_lai).length, 25);
  assert.deepEqual(await bamCu(), b0);
  assert.equal(chay(REPO, "28").ma, 0);
  assert.equal((await docDong(c)).length, 28);
  assert.deepEqual(await bamCu(), b0);
  assert.equal(chay(cay(["scripts/vong-phut/do-ngay.mjs", "ds.filter((d) => !cu.get(d)?.chot)", "ds"]), "28").ma, 0);
  assert.notDeepEqual(await bamCu(), b0, "bản sao ghi đè ngày đã chốt phải đỏ");
});
ca("BT37-AC-5/nhat-ky-ngan nhật ký đồng bộ chưa phủ tới: ngày ấy bị bỏ có báo, không ghi thành muộn", async () => {
  await sach(); await moiNgayMotTin("2026-12-01", "2026-12-10");
  const r = goi(REPO, RIENG.url, LENH, ["--dung-lai", "9", "--thu"], { now: "2026-12-11T06:00", log: tepLog("2026-12-06", "2026-12-25") });
  assert.deepEqual(jsonl(r).map((d) => d.ngay), ["2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"]);
  assert.match(r.err, /bỏ 4 ngày trước đầu nhật ký đồng bộ/);
});

// ---------------------------------------------------------------- AC-6 --

ca("BT37-AC-6/doi-cong-tac dòng mang đúng các lần đổi do chính hàm đổi công tắc ghi, theo ngày giờ VN", async () => {
  await sach(); await moiNgayMotTin("2026-12-01", "2026-12-12");
  const log = tepLog("2026-11-20", "2026-12-25");
  // bật, tắt, đổi hai lần trong ngày, ghi lại cùng giá trị, đổi lúc 23:30 giờ VN
  for (const [toi, luc] of [["nap", "2026-12-05T09:00"], ["nap", "2026-12-06T09:00"], ["tat", "2026-12-07T09:00"], ["nap", "2026-12-08T09:00"], ["tat", "2026-12-08T15:00"], ["nap", "2026-12-10T23:30"]]) {
    await doiCheDo(c, { toi, lyDo: "thử" });
    await c.query("UPDATE ops_audit SET at = $1 WHERE id = (SELECT max(id) FROM ops_audit)", [vn(luc)]);
  }
  const doi = (t) => Object.fromEntries(jsonl(goi(t, RIENG.url, LENH, ["--dung-lai", "11", "--thu"], { now: "2026-12-12T06:00", log })).filter((d) => d.doi.length).map((d) => [d.ngay, d.doi.map((x) => `${x.tu}>${x.toi}`).join(" ")]));
  const dung = { "2026-12-05": "tat>nap", "2026-12-07": "nap>tat", "2026-12-08": "tat>nap nap>tat", "2026-12-10": "tat>nap" };
  assert.deepEqual(doi(REPO), dung);
  assert.ok(jsonl(goi(REPO, RIENG.url, LENH, ["--dung-lai", "8", "--thu"], { now: "2026-12-12T06:00", log })).flatMap((d) => d.doi).every((x) => x.ten === CONG_TAC));
  await c.query("UPDATE ops_audit SET at = $1 WHERE at = $2", [vn("2026-12-10T03:30"), vn("2026-12-10T23:30")]);
  assert.deepEqual(doi(cay(["scripts/vong-phut/dong.mjs", "new Date(ms + 7 * 3600e3)", "new Date(ms)"]))["2026-12-10"], undefined, "bản sao lấy ngày theo UTC phải đỏ");
});
