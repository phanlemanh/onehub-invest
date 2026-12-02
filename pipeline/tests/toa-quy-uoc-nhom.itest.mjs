// toa-quy-uoc-nhom.itest.mjs — hồ sơ ghi-suy-ra-tu-quy-uoc-nhom (GCQ2) E2–E7 · AC-2…AC-7.
//   cd pipeline && bash ../db/db-thu.sh oneinvest_suite_gcq2 --chay node --test --test-concurrency=1 tests/toa-quy-uoc-nhom.itest.mjs
// CHỈ chạy trên DB của riêng lượt (oneinvest_suite_*), không bao giờ trên DB máy thu. Mỗi ca trong BEGIN … ROLLBACK; 152 và 155 nạp
// trong giao dịch (khoá 33033); bước ghi chạy ở chế độ `trongGiaoDich` (SAVEPOINT) nên fixture chưa COMMIT vẫn thấy được.
// Quy ước nạp bằng khaiQuyUoc, trạng thái bằng doQuyUoc của GCQ1 (fixture), không cấy tay bảng quy ước.
import { strict as assert } from "node:assert";
import { after, before, test } from "node:test";

import pg from "pg";

import { dungFixture, ghiPhatBieu, MIG_155, MIG_155_BO_RAO, napMig, VIEW_131 } from "./toa-quy-uoc-nhom-fixture.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) {
  throw new Error("toa-quy-uoc-nhom.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*, không chạy trên oneinvest");
}

let c;
before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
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
