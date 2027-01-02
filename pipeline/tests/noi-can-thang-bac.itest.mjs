// noi-can-thang-bac.itest.mjs — hồ sơ _acceptance/noi-can-vao-thang-bac (DO5): migration 194 và tệp lùi trên dữ liệu dựng.
// Chỉ chạy trên cụm dùng một lần (bash db/db-thu.sh oneinvest_suite_<tên> --chay-trong …): DB dựng từ migration của cây đang chấm, đã có 194.
// Mỗi ca một giao dịch rồi ROLLBACK.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";

import pg from "pg";

import { kiemThan, napThang } from "./gia-gan-can.mjs";
import { donViMong, dungNoiCan, napPhiaTinTuHoi, soMotDonVi, sql194, sqlLui } from "./noi-can-fixture.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("noi-can-thang-bac.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
const HAM = ["unit_data_level()", "data_level_units()"];
const LUI = sqlLui({ trongGiaoDich: true });

let c;
before(async () => { c = new pg.Client({ connectionString: DB_URL }); await c.connect(); });
after(async () => { await c?.end(); });
const trongGiaoDich = async (fn) => { await c.query("BEGIN"); try { await fn(); } finally { await c.query("ROLLBACK"); } };
const thu = async (fn) => { await c.query("SAVEPOINT do5"); try { return await fn(); } finally { await c.query("ROLLBACK TO SAVEPOINT do5"); await c.query("RELEASE SAVEPOINT do5"); } };   // không RELEASE thì điểm lưu lồng bên trong còn sống, lần lùi bên ngoài chỉ lùi tới nó
const hang = async (sql, p = []) => (await c.query(sql, p)).rows;
const than = async () => Promise.all(HAM.map(async (h) => (await hang("SELECT pg_get_functiondef($1::regprocedure) AS d", [h]))[0].d));
const soDau = async () => (await hang("SELECT count(*)::int AS n FROM ops_audit WHERE action = 'thang-bac:noi-can'"))[0].n;
const donVi = async () => new Map((await hang("SELECT unit_key, unit, data_level, offer_ids FROM data_level_units()"))
  .map((r) => [r.unit_key, [r.unit, r.data_level, [...r.offer_ids].sort()]]));
const soCan = async () => (await hang("SELECT count(*)::int AS n FROM unit_data_level()"))[0].n;
const sapXep = (m) => [...m].sort((a, b) => a[0].localeCompare(b[0]));
/** Câu lệnh phải lỗi; trả thông điệp, giao dịch còn dùng được. */
const loiCua = (sql) => thu(async () => { try { await c.query(sql); } catch (e) { return e.message; } return null; });

test("AC-1 tám ô và bốn tin thêm: chỉ căn có tin đủ trường lõi thành đơn vị, đúng bậc; lùi 194 thì 0 căn trong thang", async () => {
  await trongGiaoDich(async () => {
    console.log(`thân hàm đang đo: ${await kiemThan(c)}`);
    const fx = await dungNoiCan(c);
    const mong = donViMong(fx);
    assert.deepEqual(sapXep(await donVi()), sapXep(mong), "AC-1 đơn vị lệch bảng viết trước");
    console.log(`đã kiểm ${mong.size} đơn vị từ ${Object.keys(fx.o).length} tin, viết trước 11 đơn vị từ 12 tin`);
    assert.deepEqual([mong.size, Object.keys(fx.o).length], [11, 12]);
    await thu(async () => {   // chiều đỏ: thân cũ, hàm nối trả rỗng
      await c.query(LUI);
      const n = await soCan();
      assert.throws(() => { if (!n) throw new Error("0 căn trong thang"); }, /0 căn trong thang/);
      assert.equal((await donVi()).size, 12, "lùi rồi thì mọi tin là đơn vị tin");
    });
  });
});

test("AC-1 rút phát biểu: căn một tin rời thang và tin trở lại; căn hai tin ở lại; căn ngừng thì tin là tin", async () => {
  await trongGiaoDich(async () => {
    const { o, bai, can } = await dungNoiCan(c);
    const rut = (ten) => c.query(`UPDATE field_assertions SET retracted_at = now(), retract_reason = 'do5' WHERE subject_key = $1 AND field = 'universal_property_sub_id'`, [`S03:${bai[ten]}`]);
    await thu(async () => {
      await rut("can-tra-tang");
      const d = await donVi();
      assert.ok(!d.has(`can:${can["can-tra-tang"]}`), "căn một tin còn trong thang sau khi rút");
      assert.equal(d.get(`tin:${o["can-tra-tang"]}`)?.[1], "B1", "tin không trở lại là tin");
      assert.equal(d.size, 11);
    });
    await thu(async () => {
      await rut("hai-a");
      const d = await donVi();
      assert.deepEqual(d.get(`can:${can.hai}`), ["can", "B4", [o["hai-b"]]], "căn còn một tin: ở lại, còn một mốc giá nên về B4");
      assert.equal(d.get(`tin:${o["hai-a"]}`)?.[1], "B1");
    });
    await thu(async () => {
      await c.query("UPDATE units SET status = 'retired' WHERE unit_key = $1", [can["can-tra-tang"]]);
      const d = await donVi();
      assert.ok(!d.has(`can:${can["can-tra-tang"]}`) && d.has(`tin:${o["can-tra-tang"]}`), "căn ngừng vẫn trong thang");
    });
  });
});

test("AC-2 một đơn vị: mỗi tin sống trong đúng một đơn vị; tin loại nhà ghi tạm là tin; phía tin tự hỏi thì tin biến mất", async () => {
  await trongGiaoDich(async () => {
    const { o } = await dungNoiCan(c);
    for (const s of ["S05", "S06"]) {
      await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, post_ids, source) VALUES ($1, 'sale', now(), now(), $2, $3)`, [`oug-${s}`, [`oug-${s}-1`], s]);
    }
    const kiem = (r) => { if (r.vang.length) throw new Error(`tin biến mất: ${r.vang.join(", ")}`); assert.deepEqual([r.lap, r.thua], [[], []], "tin lặp hay thừa"); };
    const r = await soMotDonVi(c);
    kiem(r);
    assert.equal(r.tin, 14);
    console.log(`AC-2 đã so ${r.tin} tin: 0 vắng, 0 lặp`);
    assert.ok((await donVi()).has(`tin:${o["ghi-tam"]}`), "tin loại nhà ghi tạm phải là đơn vị tin");
    await thu(async () => {
      await napPhiaTinTuHoi(c);
      const xau = await soMotDonVi(c);
      assert.throws(() => kiem(xau), new RegExp(`tin biến mất: ${o["ghi-tam"]}$`));
    });
  });
});

test("AC-7 áp lại, nạp lại 129: định nghĩa không đổi, không thêm dòng ops_audit; đoạn của 129 và đoạn hai mốc giá còn nguyên", async () => {
  await trongGiaoDich(async () => {
    const t = await than(), n = await soDau();
    assert.equal(n, 1, "DB dựng từ migration phải có đúng một dòng ngày nối");
    await c.query(sql194());
    await c.query(readFileSync(new URL("../../db/migrations/129_ghi_tam_lo.sql", import.meta.url), "utf8"));
    assert.deepEqual(await than(), t);
    assert.equal(await soDau(), n);
    assert.ok(t[0].includes("129 (NB10 AC-8)"), "mất điều kiện ghi tạm của 129");
    assert.ok(t[0].includes("\n                  AND (coalesce(gi.n, 0) >= 2 OR (SELECT count(*) FROM du x WHERE x.uk = g.uk) >= 2)"), "mất đoạn hai mốc giá");
  });
});

test("AC-7 lùi rồi áp lại: lùi về đúng từng chữ thân trước khi áp, chú thích rỗng; áp lại thêm một dòng ngày nối; lùi hai lần không đổi gì", async () => {
  await trongGiaoDich(async () => {
    const moi = await than();
    await c.query(LUI);
    const cu = await than();
    // Mốc không lấy từ tệp lùi: thân dựng lại từ 087, 105 và khối của 129.
    await thu(async () => {
      await assert.rejects(napThang(c, { bo194: true }), /đang đo thân cũ: unit_data_level\(\), data_level_units\(\)/);
      assert.deepEqual(await than(), cu, "lùi không về đúng thân trước khi áp");
    });
    assert.equal((await hang("SELECT obj_description('offer_unit_key(text)'::regprocedure, 'pg_proc') AS d"))[0].d, null);
    await c.query(LUI);
    assert.deepEqual(await than(), cu, "lùi lần hai đổi thân");
    const n = await soDau();
    await c.query(sql194());
    assert.deepEqual(await than(), moi);
    assert.equal(await soDau(), n + 1);
  });
});

test("AC-7 dừng: đoạn cần thay vắng hoặc có hai lần thì lỗi có tên, không hàm nào đổi; thiếu offer_unit thì dừng", async () => {
  await trongGiaoDich(async () => {
    await c.query(LUI);
    const [u, d] = await than();
    const doan = "FROM unit_data_level() u";
    for (const [ten, pha, mau] of [
      ["vắng ở hàm căn", u.replace("offer_unit_key(o.offer_id) AND", "offer_unit_key(o.offer_id)  AND"), /^194: đoạn 1 cần thay trong unit_data_level\(\) xuất hiện 0 lần/],
      ["hai lần ở hàm đơn vị", d.replace(doan, `${doan} WHERE u.unit_key IN (SELECT u.unit_key ${doan})`), /^194: đoạn 3 cần thay trong data_level_units\(\) xuất hiện 2 lần/],
    ]) {
      await thu(async () => {
        await c.query(pha);
        const truoc = await than();
        assert.match(await loiCua(sql194()) ?? "", mau, ten);
        assert.deepEqual(await than(), truoc, `${ten}: có hàm bị đổi`);
      });
    }
    await thu(async () => {
      await c.query("DROP VIEW offer_unit CASCADE");
      assert.match(await loiCua(sql194()) ?? "", /^194: cần áp 160 trước/);
    });
  });
});

test("chiều đỏ AC-7: bản thử chép thân 087 mất điều kiện ghi tạm của 129", async () => {
  await trongGiaoDich(async () => {
    await c.query(readFileSync(new URL("../../db/migrations/087_thang_bac_moi.sql", import.meta.url), "utf8"));
    const [u] = await than();
    assert.throws(() => assert.ok(u.includes("129 (NB10 AC-8)"), "mất điều kiện ghi tạm của 129"), /mất điều kiện ghi tạm của 129/);
  });
});
