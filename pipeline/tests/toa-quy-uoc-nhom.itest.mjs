// toa-quy-uoc-nhom.itest.mjs — hồ sơ ghi-suy-ra-tu-quy-uoc-nhom (GCQ2) E2–E7 · AC-2…AC-7.
//   cd pipeline && bash ../db/db-thu.sh oneinvest_suite_gcq2 --chay node --test --test-concurrency=1 tests/toa-quy-uoc-nhom.itest.mjs
// CHỈ chạy trên DB của riêng lượt (oneinvest_suite_*), không bao giờ trên DB máy thu. Mỗi ca trong BEGIN … ROLLBACK; 152 và 155 nạp
// trong giao dịch (khoá 33033); bước ghi chạy ở chế độ `trongGiaoDich` (SAVEPOINT) nên fixture chưa COMMIT vẫn thấy được.
// Quy ước nạp bằng khaiQuyUoc, trạng thái bằng doQuyUoc của GCQ1 (fixture), không cấy tay bảng quy ước.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { after, before, test as testGoc } from "node:test";

import pg from "pg";

import { buocToaQuyUoc, docDauVao, LY_DO_RUT, METHOD_VERSION, RULE_ID } from "../lib/toa-quy-uoc-nhom.mjs";
import { ap172NeuCu } from "../lib/ap-172-neu-cu.mjs";
import { buocSauNap } from "../transform-zalo.mjs";
import {
  chuIm, doThe, dungFixture, ganNhan, ghiPhatBieu, MIG_155, MIG_155_BO_RAO, napMig, napQuyUoc, quyUoc, VIEW_131,
} from "./toa-quy-uoc-nhom-fixture.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) {
  throw new Error("toa-quy-uoc-nhom.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*, không chạy trên oneinvest");
}

// Trần thời gian: 02/12 một ca chờ khoá mãi làm tệp treo 13 giờ trên M5. Chờ khoá quá 60 giây, một câu quá 5 phút hay một ca quá 15
// phút thì ca ĐỎ có tên, không treo lượt chấm.
const TRAN_CA_MS = 15 * 60_000;
const TRAN_KET_NOI = { lock_timeout: 60_000, statement_timeout: 5 * 60_000 };
const test = (ten, fn) => testGoc(ten, { timeout: TRAN_CA_MS }, fn);

let c;
before(async () => {
  c = new pg.Client({ connectionString: DB_URL, ...TRAN_KET_NOI });
  await c.connect();
  // PB37: DB lượt chép máy thu có thể còn CHECK mã nhà khuôn cũ — tự áp migration đổi không gian tên trước khi chèn toà.
  await ap172NeuCu(DB_URL);
});
after(async () => { await c?.end(); });
const trongGiaoDich = async (fn) => { await c.query("BEGIN"); try { await fn(); } finally { await c.query("ROLLBACK"); } };
const UPI = "universal_property_id", VUNG = "subzone_node_id", RULE_QU = "quy-uoc-nhom-toa";
const docToa = async (offer) => (await c.query(`SELECT status, muc, upi FROM offer_building WHERE offer_id = $1`, [offer])).rows;
const evidenceQu = (cc) => ({ the: cc, version: 1, content_hash: "0".repeat(64), viet: "tòa R" });

// ---------------- AC-6 · view nhận quy ước ----------------

test("GCQ2-AC-6 view: tin chỉ có phát biểu quy ước T1 → gan/toa/T1; toà nghỉ → không toa; áp 155 hai lần", async () => {
  await trongGiaoDich(async () => {
    await napMig(c);
    await c.query(MIG_155); // áp lần hai trong cùng giao dịch: không lỗi
    const f = await dungFixture(c);
    const z = await f.bai("a", "z1", "Bán căn 2PN đẹp");
    const Z = await f.tin(z);
    await ghiPhatBieu(c, z, UPI, f.toa.R2.upi, { rule_id: RULE_QU, evidence: evidenceQu(f.cc.a) });
    assert.deepEqual(await docToa(Z), [{ status: "gan", muc: "toa", upi: f.toa.R2.upi }], "GCQ2-AC-6: tin chỉ quy ước không ra gan/toa/T1");

    const n = await f.bai("a", "z2", "Bán căn 2PN đẹp nữa");
    const N = await f.tin(n);
    await ghiPhatBieu(c, n, UPI, f.toa.R4.upi, { rule_id: RULE_QU, evidence: evidenceQu(f.cc.a) });
    await c.query(`UPDATE buildings SET status = 'retired' WHERE building_key = $1`, [f.toa.R4.key]);
    assert.ok(!(await docToa(N)).some((r) => r.muc === "toa"), "GCQ2-AC-6: tin trỏ toà đã nghỉ vẫn ra mức toà");
  });
});

test("GCQ2-AC-6 view: DB chưa áp 155 (thân 131) → tin chỉ quy ước không gắn (chiều đỏ của view)", async () => {
  await trongGiaoDich(async () => {
    await napMig(c, { co155: false });
    await c.query(VIEW_131);
    const f = await dungFixture(c);
    const z = await f.bai("a", "z1", "Bán căn 2PN đẹp");
    const Z = await f.tin(z);
    await ghiPhatBieu(c, z, UPI, f.toa.R2.upi, { rule_id: RULE_QU, evidence: evidenceQu(f.cc.a) });
    assert.deepEqual(await docToa(Z), [], "GCQ2-AC-6: view cũ đọc rule quy ước");
  });
});

// ---------------- AC-5 · view: ghép toà xếp trên quy ước ----------------

/** Thước AC-5: tin Y (ghép toà T2 + quy ước T1 cấy tay) phải ra T2 gan. */
async function kiemChuBaiThangView(Y, t2) {
  const ra = await docToa(Y);
  if (ra.length !== 1 || ra[0].status !== "gan" || ra[0].upi !== t2) {
    throw new Error(`quy ước đè chữ bài: offer_building ra ${JSON.stringify(ra)}`);
  }
}

for (const [ten, mig, xanh] of [["vật lành (155)", MIG_155, true], ["đột biến bỏ rào", MIG_155_BO_RAO, false]]) {
  test(`GCQ2-AC-5 view ${ten}: tin Y ghép toà T2 + quy ước T1 → T2 gan, không xung_dot`, async () => {
    await trongGiaoDich(async () => {
      await napMig(c, { mig155: mig });
      const f = await dungFixture(c);
      const y1 = await f.bai("a", "y1", "Bán căn R3 2PN");
      const y2 = await f.bai("a", "y2", "Bán căn tòa R 2PN");
      const Y = await f.tin(y1, y2);
      await ghiPhatBieu(c, y1, UPI, f.toa.R3.upi);
      await ghiPhatBieu(c, y2, UPI, f.toa.R2.upi, { rule_id: RULE_QU, evidence: evidenceQu(f.cc.a) });
      // Cùng bài cũng phải giữ: quy ước cấy trên chính bài có ghép toà.
      await ghiPhatBieu(c, y1, UPI, f.toa.R2.upi, { rule_id: RULE_QU, evidence: evidenceQu(f.cc.a) });
      if (xanh) await kiemChuBaiThangView(Y, f.toa.R3.upi);
      else await assert.rejects(kiemChuBaiThangView(Y, f.toa.R3.upi), /quy ước đè chữ bài/);
    });
  });
}

test("GCQ2-AC-5 view: tin chỉ mức vùng V1 + quy ước toà trong V1 → toa; quy ước toà ngoài V1 → xung_dot", async () => {
  await trongGiaoDich(async () => {
    await napMig(c);
    const f = await dungFixture(c);
    const v1 = await f.bai("a", "v1", "Bán căn khu V1");
    const v2 = await f.bai("a", "v2", "Bán căn tòa R");
    const T = await f.tin(v1, v2);
    await ghiPhatBieu(c, v1, VUNG, f.V1);
    await ghiPhatBieu(c, v2, UPI, f.toa.R2.upi, { rule_id: RULE_QU, evidence: evidenceQu(f.cc.a) });
    assert.deepEqual(await docToa(T), [{ status: "gan", muc: "toa", upi: f.toa.R2.upi }]);
    await c.query(`UPDATE field_assertions SET retracted_at = now(), retract_reason = 'thu-gcq2' WHERE subject_key = $1`, [`S03:${v2}`]);
    await ghiPhatBieu(c, v2, UPI, f.toa.R3.upi, { rule_id: RULE_QU, evidence: evidenceQu(f.cc.a) });
    assert.equal((await docToa(T))[0]?.status, "xung_dot", "toà quy ước ngoài vùng chữ bài phải ra xung_dot ở view");
  });
});

// ---------------- bước ghi: khung chung ----------------

/** Chạy bước ghi trong SAVEPOINT của ca; gom mọi dòng in ra. */
async function buoc(opts = {}) {
  const dong = [];
  const kq = await buocToaQuyUoc(c, { log: (x) => dong.push(String(x)), out: (x) => dong.push(String(x)), trongGiaoDich: true, ...opts });
  return { kq, ra: dong.join("\n"), dong };
}
const songQu = async (posts) => (await c.query(
  `SELECT subject_key, value, evidence, evidence_tier, method, method_version FROM field_assertions
    WHERE retracted_at IS NULL AND rule_id = $1 AND subject_key = ANY ($2::text[]) ORDER BY subject_key, id`,
  [RULE_ID, posts.map((p) => `S03:${p}`)])).rows;
const rutQu = async (posts) => (await c.query(
  `SELECT subject_key, retract_reason FROM field_assertions
    WHERE retracted_at IS NOT NULL AND rule_id = $1 AND subject_key = ANY ($2::text[]) ORDER BY subject_key, id`,
  [RULE_ID, posts.map((p) => `S03:${p}`)])).rows;
const tapTinUpi = async (posts) => (await songQu(posts)).map((r) => `${r.subject_key}|${r.value}`).sort();
const bamPhatBieu = async (posts) => (await c.query(
  `SELECT count(*)::text || ':' || coalesce(string_agg(md5(t::text), ',' ORDER BY t.id), '') AS h FROM field_assertions t
    WHERE subject_key = ANY ($1::text[])`, [posts.map((p) => `S03:${p}`)])).rows[0].h;

/** Quy ước A (toà dat, 16/16) và B (toà duoi_nguong, 0/16) nạp + đo bằng lệnh của GCQ1; C có quy ước chưa đo (chua_do). */
async function dungQuyUoc(f) {
  await napQuyUoc(c, [quyUoc(f.cc.a), quyUoc(f.cc.b), quyUoc(f.cc.c)]);
  await ganNhan(c, f, "a", 16, "r2");
  await ganNhan(c, f, "b", 16, "r3");
  await doThe(c, [f.cc.a, f.cc.b]);
  const bat = (await c.query(`SELECT card_code FROM v_quy_uoc_dang_bat WHERE truong = 'building' AND card_code = ANY ($1)`,
    [[f.cc.a, f.cc.b, f.cc.c]])).rows.map((r) => r.card_code);
  assert.deepEqual(bat, [f.cc.a], "fixture: chỉ A được bật toà sau lệnh đo GCQ1");
}

/** Thước «không lộ tầng A»: chuỗi không chứa khoá nhóm hay tên nhóm của fixture. */
function kiemKhongLo(chu, f) {
  if (chu.includes(f.tienToKhoa) || chu.includes(f.tienToTen)) throw new Error("lộ khoá nhóm: evidence/stdout/stderr chứa khoá hay tên nhóm fixture");
}
const evidenceTatCa = async () => (await c.query(`SELECT coalesce(string_agg(evidence::text, '|'), '') AS e FROM field_assertions WHERE rule_id = $1`,
  [RULE_ID])).rows[0].e;

// ---------------- dò mã fixture (E2) ----------------

const MAU_CAY_TAY = /\b(?:INSERT\s+INTO|UPDATE)\s+group_writing_convention/i;
/** Thước E2: nguồn fixture/itest không có câu ghi tay nhắm hai bảng quy ước GCQ1. */
function doMaFixture(nguon) {
  if (MAU_CAY_TAY.test(nguon)) throw new Error("fixture cấy tay bảng quy ước: có câu INSERT/UPDATE nhắm bảng quy ước GCQ1");
}

test("GCQ2 dò mã fixture: nguồn fixture + itest không ghi tay bảng quy ước; đối chứng cấy một câu INSERT thì đỏ", () => {
  for (const t of ["toa-quy-uoc-nhom-fixture.mjs", "toa-quy-uoc-nhom.itest.mjs"]) doMaFixture(readFileSync(new URL(t, import.meta.url), "utf8"));
  const cay = `await c.query("INSERT INTO ${"group_writing_convention"}_status (card_code) VALUES ('TN-001')")`;
  assert.throws(() => doMaFixture(cay), /fixture cấy tay bảng quy ước/);
});

// ---------------- AC-2 ----------------

test("GCQ2-AC-2 ghi hai lần: A mỗi tin một phát biểu đúng khuôn, B 0; lần hai 0 mới 0 rút; không lộ khoá/tên nhóm", async () => {
  await trongGiaoDich(async () => {
    await napMig(c);
    const f = await dungFixture(c);
    await dungQuyUoc(f);
    const a1 = await f.bai("a", "x1", chuIm("x1")), a2 = await f.bai("a", "x2", chuIm("x2")), b1 = await f.bai("b", "x3", chuIm("x3"));
    await f.tin(a1); await f.tin(a2); await f.tin(b1);
    const l1 = await buoc();
    assert.ok(l1.kq, `GCQ2-AC-2: bước không chạy\n${l1.ra}`);
    const { content_hash } = (await c.query(`SELECT content_hash FROM group_writing_conventions WHERE card_code = $1 AND version = 1`, [f.cc.a])).rows[0];
    for (const p of [a1, a2]) {
      const r = await songQu([p]);
      assert.equal(r.length, 1, `GCQ2-AC-2: bài ${p} có ${r.length} phát biểu quy ước`);
      assert.deepEqual([r[0].value, r[0].evidence_tier, r[0].method, r[0].method_version], [f.toa.R2.upi, "inferred", "e1_rule", METHOD_VERSION]);
      assert.deepEqual(r[0].evidence, { the: f.cc.a, version: 1, content_hash, viet: "tòa R" }, "GCQ2-AC-2: evidence lệch quy ước");
    }
    assert.deepEqual(await songQu([b1]), [], "GCQ2-AC-2: nhóm B (duoi_nguong) có phát biểu");
    const l2 = await buoc();
    assert.deepEqual([l2.kq.chen, l2.kq.rut], [0, 0], "GCQ2-AC-2: lần hai sinh dòng mới hay rút");
    kiemKhongLo([await evidenceTatCa(), l1.ra, l2.ra].join("\n"), f);
  });
});

test("GCQ2-AC-2 đối chứng: cấy khoá nhóm vào evidence → thước đỏ «lộ khoá nhóm»", async () => {
  await trongGiaoDich(async () => {
    await napMig(c);
    const f = await dungFixture(c);
    await dungQuyUoc(f);
    await f.tin(await f.bai("a", "x1", chuIm("x1")));
    await buoc({ _dotBien: "cay-khoa-nhom" });
    const e = await evidenceTatCa();
    assert.throws(() => kiemKhongLo(e, f), /lộ khoá nhóm/);
  });
});

// ---------------- AC-3 ----------------

/** Thước AC-3: thẻ đã tắt thì không còn phát biểu quy ước sống nào mang thẻ ấy. */
async function kiemDaRutHet(cc) {
  const { rows: [{ n }] } = await c.query(
    `SELECT count(*)::int AS n FROM field_assertions WHERE retracted_at IS NULL AND rule_id = $1 AND evidence->>'the' = $2`, [RULE_ID, cc]);
  if (n) throw new Error(`tắt quy ước mà phát biểu còn sống: ${cc} còn ${n} dòng`);
}

test("GCQ2-AC-3 (a) tắt → rút tat-quy-uoc, phát biểu khác không đổi · (b) bật lại = lần một · (c) v2 rút doi-phien-ban, đo → version 2", async () => {
  await trongGiaoDich(async () => {
    await napMig(c);
    const f = await dungFixture(c);
    await dungQuyUoc(f);
    const posts = [await f.bai("a", "x1", chuIm("x1")), await f.bai("a", "x2", chuIm("x2"))];
    for (const p of posts) await f.tin(p);
    // Một phát biểu khác trên bài (luật khác) — không được đổi khi tắt.
    await c.query(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, rule_id, evidence, observed_at)
                   VALUES ('Property', $1, 'block_raw', 'R', 'observed', 'parser', 'thu-gcq2', 'thu-gcq2', '{}', now())`, [`S03:${posts[0]}`]);
    await buoc();
    const lanMot = await tapTinUpi(posts);
    assert.equal(lanMot.length, 2);
    const khac = async () => (await c.query(`SELECT md5(string_agg(t::text, ',' ORDER BY id)) AS h FROM field_assertions t
                                               WHERE subject_key = ANY ($1::text[]) AND rule_id IS DISTINCT FROM $2`, [posts.map((p) => `S03:${p}`), RULE_ID])).rows[0].h;
    const khacTruoc = await khac();

    // (a) một nhãn sai thêm → lệnh đo GCQ1 đưa toà của A về duoi_nguong.
    const [sai] = await ganNhan(c, f, "a", 1, "r3", { tu: 17 });
    await doThe(c, [f.cc.a]);
    await buoc();
    await kiemDaRutHet(f.cc.a);
    assert.deepEqual([...new Set((await rutQu(posts)).map((r) => r.retract_reason))], [LY_DO_RUT.tatQuyUoc], "GCQ2-AC-3 (a): lý do rút");
    assert.equal(await khac(), khacTruoc, "GCQ2-AC-3 (a): phát biểu khác của tin đổi");

    // (b) bỏ nhãn sai, đo lại → bật lại.
    await c.query(`DELETE FROM eval_labels WHERE item_id = $1`, [sai]);
    await c.query(`DELETE FROM eval_label_items WHERE item_id = $1`, [sai]);
    await doThe(c, [f.cc.a]);
    await buoc();
    assert.deepEqual(await tapTinUpi(posts), lanMot, "GCQ2-AC-3 (b): bật lại khác lần một");

    // (c) nạp v2 (thêm bí danh) → trước khi đo: 0 sống, v1 rút doi-phien-ban; đo → version 2.
    await napQuyUoc(c, [quyUoc(f.cc.a, [{ viet: "toà R2", toa: "R2" }])]);
    await buoc();
    assert.deepEqual(await songQu(posts), [], "GCQ2-AC-3 (c): còn phát biểu sống trước khi đo v2");
    const rutV1 = (await rutQu(posts)).filter((r) => r.retract_reason === LY_DO_RUT.doiPhienBan);
    assert.equal(rutV1.length, 2, "GCQ2-AC-3 (c): v1 không rút doi-phien-ban");
    await doThe(c, [f.cc.a]);
    await buoc();
    const v2 = await songQu(posts);
    assert.equal(v2.length, 2);
    assert.ok(v2.every((r) => r.evidence.version === 2), "GCQ2-AC-3 (c): phát biểu sau đo không mang version 2");
  });
});

for (const [ten, sql] of [
  ["thẻ bị bác", `UPDATE group_address_cards SET status = 'bac' WHERE card_code = $1`],
  ["thẻ nghỉ", `UPDATE group_address_cards SET status = 'nhap', retired_at = now(), retired_reason = 'nhom-roi-tap-nhap' WHERE card_code = $1`],
]) {
  test(`GCQ2-AC-3 (d) ${ten} → mọi phát biểu quy ước của A rút, lý do tat-quy-uoc`, async () => {
    await trongGiaoDich(async () => {
      await napMig(c);
      const f = await dungFixture(c);
      await dungQuyUoc(f);
      const p = await f.bai("a", "x1", chuIm("x1"));
      await f.tin(p);
      await buoc();
      assert.equal((await songQu([p])).length, 1);
      await c.query(sql, [f.cc.a]);
      await buoc();
      await kiemDaRutHet(f.cc.a);
      assert.deepEqual((await rutQu([p])).map((r) => r.retract_reason), [LY_DO_RUT.tatQuyUoc]);
    });
  });
}

test("GCQ2-AC-3 đột biến «không rút khi tắt» → thước đỏ «tắt quy ước mà phát biểu còn sống»", async () => {
  await trongGiaoDich(async () => {
    await napMig(c);
    const f = await dungFixture(c);
    await dungQuyUoc(f);
    await f.tin(await f.bai("a", "x1", chuIm("x1")));
    await buoc();
    await ganNhan(c, f, "a", 1, "r3", { tu: 17 });
    await doThe(c, [f.cc.a]);
    await buoc({ _dotBien: "khong-rut-khi-tat" });
    await assert.rejects(kiemDaRutHet(f.cc.a), /tắt quy ước mà phát biểu còn sống/);
  });
});

// ---------------- AC-4 ----------------

test("GCQ2-AC-4 nhóm C (chua_do) và D (không quy ước): băm phát biểu, số dòng offer_project/offer_building trước = sau; đối chứng C dat → băm khác", async () => {
  await trongGiaoDich(async () => {
    await napMig(c);
    const f = await dungFixture(c);
    await dungQuyUoc(f);
    const pc = await f.bai("c", "x1", chuIm("x1")), pd = await f.bai("d", "x2", chuIm("x2"));
    const tc = await f.tin(pc), td = await f.tin(pd);
    await f.tin(await f.bai("a", "x3", chuIm("x3")));
    const soDong = async () => (await c.query(
      `SELECT (SELECT count(*) FROM offer_project WHERE offer_id = ANY ($1))::int AS p, (SELECT count(*) FROM offer_building WHERE offer_id = ANY ($1))::int AS b`,
      [[tc, td]])).rows[0];
    const bamTruoc = await bamPhatBieu([pc, pd]), demTruoc = await soDong();
    await buoc();
    assert.equal(await bamPhatBieu([pc, pd]), bamTruoc, "GCQ2-AC-4: phát biểu của tin C, D đổi");
    assert.deepEqual(await soDong(), demTruoc, "GCQ2-AC-4: offer_project/offer_building của tin C, D đổi");
    // Đối chứng thước nhạy: C đạt (16 nhãn đúng, đo bằng lệnh GCQ1) → băm phải khác.
    await ganNhan(c, f, "c", 16, "r2");
    await doThe(c, [f.cc.c]);
    await buoc();
    assert.notEqual(await bamPhatBieu([pc, pd]), bamTruoc, "GCQ2-AC-4 đối chứng: C bật mà băm không đổi — thước không nhạy");
  });
});

// ---------------- AC-5 (ghi) · Review Focus 2, 4, 5 ----------------

test("GCQ2-AC-5 ghép toà đến muộn: phát biểu quy ước của X rút chu-bai-thang, offer_building X = T2 gan", async () => {
  await trongGiaoDich(async () => {
    await napMig(c);
    const f = await dungFixture(c);
    await dungQuyUoc(f);
    const x = await f.bai("a", "x1", chuIm("x1"));
    const X = await f.tin(x);
    await buoc();
    assert.equal((await songQu([x])).length, 1);
    await ghiPhatBieu(c, x, UPI, f.toa.R3.upi);
    await buoc();
    assert.deepEqual(await songQu([x]), []);
    assert.deepEqual((await rutQu([x])).map((r) => r.retract_reason), [LY_DO_RUT.chuBaiThang]);
    assert.deepEqual(await docToa(X), [{ status: "gan", muc: "toa", upi: f.toa.R3.upi }]);
  });
});

test("GCQ2 Review Focus 2: tin hai bài thuộc thẻ A (bật) và B (không) → chỉ bài của A nhận phát biểu", async () => {
  await trongGiaoDich(async () => {
    await napMig(c);
    const f = await dungFixture(c);
    await dungQuyUoc(f);
    const pa = await f.bai("a", "x1", chuIm("x1")), pb = await f.bai("b", "x2", chuIm("x2"));
    const T = await f.tin(pa, pb);
    await buoc();
    assert.equal((await songQu([pa])).length, 1);
    assert.deepEqual(await songQu([pb]), []);
    assert.deepEqual(await docToa(T), [{ status: "gan", muc: "toa", upi: f.toa.R2.upi }]);
  });
});

// Kết nối k phải lấy khoá TRƯỚC khi c chạy bước ghi lần nào: khoá của c là khoá giao dịch, RELEASE SAVEPOINT không nhả, nên c chạy
// bước trước rồi k mới xin thì k chờ c mãi. Vì vậy dòng sống có sẵn được cấy bằng ghiPhatBieu (băm cũ → đáng lẽ bị rút và chèn lại).
test("GCQ2 Review Focus 4: lượt khác giữ khoá tư vấn → bỏ lượt, không rút, không chèn; đối chứng nhả khoá → rút 1, chèn 1", async () => {
  await trongGiaoDich(async () => {
    await napMig(c);
    const f = await dungFixture(c);
    await dungQuyUoc(f);
    const p = await f.bai("a", "x1", chuIm("x1"));
    await f.tin(p);
    await ghiPhatBieu(c, p, UPI, f.toa.R2.upi, { rule_id: RULE_QU, evidence: evidenceQu(f.cc.a) });
    const truoc = await bamPhatBieu([p]);
    const k = new pg.Client({ connectionString: DB_URL, ...TRAN_KET_NOI });
    await k.connect();
    try {
      await k.query(`SELECT pg_advisory_lock(hashtext($1))`, [RULE_ID]);
      const l = await buoc();
      assert.match(l.ra, /bỏ lượt/);
      assert.equal(await bamPhatBieu([p]), truoc, "GCQ2 Review Focus 4: bỏ lượt mà vẫn rút hay chèn");
      await k.query(`SELECT pg_advisory_unlock(hashtext($1))`, [RULE_ID]);
    } finally { await k.end(); }
    const sau = await buoc();
    assert.deepEqual([sau.kq?.rut, sau.kq?.chen], [1, 1], `GCQ2 Review Focus 4 đối chứng: nhả khoá mà bước không ghi\n${sau.ra}`);
  });
});

test("GCQ2 Review Focus 5: đọc lỗi (0 quy ước bật) khi bảng 152 còn trường toà bật → giữ nguyên, không rút trọn", async () => {
  await trongGiaoDich(async () => {
    await napMig(c);
    const f = await dungFixture(c);
    await dungQuyUoc(f);
    const p = await f.bai("a", "x1", chuIm("x1"));
    await f.tin(p);
    await buoc();
    const l = await buoc({ _docDauVao: async (k) => ({ ...(await docDauVao(k)), quyUoc: new Map() }) });
    assert.match(l.ra, /^JOB WARN \[quy-uoc-nhom-toa\] .*đọc lỗi/m);
    assert.equal((await songQu([p])).length, 1, "GCQ2 Review Focus 5: đọc lỗi mà rút phát biểu");
  });
});

// ---------------- AC-7 · lượt nạp ----------------

const demSongQu = async () => (await c.query(`SELECT count(*)::int AS n FROM field_assertions WHERE retracted_at IS NULL AND rule_id = $1`, [RULE_ID])).rows[0].n;
/** Ghép toà, ghép căn giả: ghi thứ tự gọi, không chạy bước thật (lượt nạp đầy đủ nằm ngoài ca này). */
const gia = (thuTu, ten) => async () => { thuTu.push(ten); };

/** Gọi các bước sau nạp như main() của transform-zalo; trả dòng in ra và thứ tự gọi. */
async function sauNap({ thayToa, _dotBien } = {}) {
  const dong = [], thuTu = [];
  const thay = { buocGhepToa: gia(thuTu, "ghep-toa"), buocGhepCan: gia(thuTu, "ghep-can"),
    buocNguyenVan: async () => { thuTu.push("nguyen-van"); return { dien: 0, xoa: 0 }; } };
  thay.buocToaQuyUoc = async (k, o) => { thuTu.push("quy-uoc-nhom-toa"); return (thayToa ?? buocToaQuyUoc)(k, o); };
  await buocSauNap(c, { log: (x) => dong.push(String(x)), thay, trongGiaoDich: true, _dotBien });
  return { dong, thuTu };
}

test("GCQ2-AC-7 (a) DB thiếu bảng quy ước GCQ1 → đúng một dòng «bỏ qua» có lý do, không ném, 0 phát biểu quy ước", async () => {
  await trongGiaoDich(async () => {
    await napMig(c);
    await c.query(`DROP VIEW IF EXISTS v_quy_uoc_dang_bat; DROP TABLE IF EXISTS group_writing_convention_status;
                   DROP TABLE IF EXISTS group_writing_conventions CASCADE`);
    const truoc = await demSongQu();
    const { dong } = await sauNap();
    assert.equal(dong.length, 1, dong.join("\n"));
    assert.match(dong[0], /bỏ qua — chưa áp migration 152/);
    assert.equal(await demSongQu(), truoc);
  });
});

test("GCQ2-AC-7 (b) DB thiếu migration 155 (view 131) → đúng một dòng «bỏ qua» có lý do, 0 phát biểu quy ước", async () => {
  await trongGiaoDich(async () => {
    await napMig(c, { co155: false });
    await c.query(VIEW_131);
    const f = await dungFixture(c);
    await dungQuyUoc(f);
    const p = await f.bai("a", "x1", chuIm("x1"));
    await f.tin(p);
    const { dong } = await sauNap();
    assert.equal(dong.length, 1, dong.join("\n"));
    assert.match(dong[0], /bỏ qua — chưa áp migration 155/);
    assert.deepEqual(await songQu([p]), []);
  });
});

test("GCQ2-AC-7 (c) bước ghi ném lỗi giả lập → một dòng JOB WARN [quy-uoc-nhom-toa], bước trước vẫn giữ, không ném", async () => {
  await trongGiaoDich(async () => {
    await napMig(c);
    const f = await dungFixture(c);
    const p = await f.bai("a", "x1", chuIm("x1"));
    await f.tin(p);
    // Bước trước (giả) ghi một dòng — phải còn sau khi bước quy ước hỏng.
    await ghiPhatBieu(c, p, VUNG, f.V1);
    const hong = { query: (sql, v) => (/pg_try_advisory_xact_lock/.test(String(sql)) ? Promise.reject(new Error("cay-loi-gcq2")) : c.query(sql, v)) };
    const { dong } = await sauNap({ thayToa: (k, o) => buocToaQuyUoc(hong, o) });
    assert.deepEqual(dong.filter((d) => d.startsWith("JOB WARN")), ["JOB WARN [quy-uoc-nhom-toa] cay-loi-gcq2"]);
    const { rows } = await c.query(`SELECT 1 FROM field_assertions WHERE retracted_at IS NULL AND subject_key = $1 AND field = $2`, [`S03:${p}`, VUNG]);
    assert.equal(rows.length, 1, "GCQ2-AC-7 (c): bước trước bị lùi theo lỗi của bước quy ước");
  });
});

/** Thước thứ tự: bước toà quy ước phải chạy SAU ghép toà và TRƯỚC ghép căn. */
function kiemThuTu(thuTu) {
  const i = thuTu.indexOf("ghep-toa"), j = thuTu.indexOf("quy-uoc-nhom-toa"), k = thuTu.indexOf("ghep-can");
  if (!(i >= 0 && j > i)) throw new Error(`chạy trước ghép toà: thứ tự ${thuTu.join(" → ")}`);
  if (!(k > j)) throw new Error(`ghép căn chạy trước toà quy ước: thứ tự ${thuTu.join(" → ")}`);
  if (!(thuTu.indexOf("nguyen-van") > k)) throw new Error(`nguyên văn chạy trước ghép căn: thứ tự ${thuTu.join(" → ")}`);
}

test("GCQ2-AC-7 thứ tự gọi: ghép toà → toà quy ước → ghép căn; main() gọi buocSauNap; đột biến đảo thứ tự đỏ «chạy trước ghép toà»", async () => {
  await trongGiaoDich(async () => {
    await napMig(c);
    const lanh = await sauNap();
    kiemThuTu(lanh.thuTu);
    const dao = await sauNap({ _dotBien: "dao-thu-tu" });
    assert.throws(() => kiemThuTu(dao.thuTu), /chạy trước ghép toà/);
  });
  const nguon = readFileSync(new URL("../transform-zalo.mjs", import.meta.url), "utf8");
  const than = nguon.slice(nguon.indexOf("async function main()"));
  assert.match(than, /await buocSauNap\(client\)/, "main() của transform-zalo không gọi buocSauNap");
});
