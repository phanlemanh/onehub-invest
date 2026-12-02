// gom-mu-s03.test.ts — GT4 kiem-dinh-gop-trung: ca thuần (không DB, không model thật) của thước gom tuần.
// Hồ sơ _acceptance/kiem-dinh-gop-trung/ (E1–E5). Ca DB ở gom-mu-s03-db.itest.ts.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { cheSdt, demNhan, khungTuan, type Nhan, tiLeNen, tuanIso, wilson } from "../src/enrich/gom-mu-s03/thuan.js";

const BAM = JSON.parse(readFileSync(join(import.meta.dirname, "fixtures/gt4-nhan-nen-bam.json"), "utf8"));
const SDT = /(?:\+?84|0)[\s.\-]?\d(?:[\s.\-]?\d){7,9}/;
const pct = (x: number) => Math.round(x * 100);

/** Bảng nhãn giả dựng từ chính số đếm của tệp băm (không chép chữ nhãn). */
const tuDem = (dem: Record<string, number>): Nhan[] => Object.entries(dem).flatMap(([k, n]) => Array<Nhan>(n).fill(k as Nhan));

describe("thuan — wilson, đếm nhãn, che SĐT, tuần ISO", () => {
  test("wilson TS khớp bản pipeline/lib/do-hang-ngay.mjs trên ma trận viết trước", async () => {
    const goc = (await import("../../pipeline/lib/do-hang-ngay.mjs")) as { wilson: (k: number, n: number) => { thap: number; cao: number } | null };
    const ma: [number, number][] = [[0, 0], [0, 5], [5, 5], [20, 80], [6, 40], [1, 200]];
    assert.equal(ma.length, 6);
    for (const [k, n] of ma) {
      const a = wilson(k, n), b = goc.wilson(k, n);
      if (b === null) { assert.equal(a, null, `wilson(${k},${n}) phải null như bản pipeline`); continue; }
      assert.ok(a, `wilson(${k},${n}) null`);
      assert.ok(Math.abs(a.thap - b.thap) < 1e-12 && Math.abs(a.cao - b.cao) < 1e-12, `wilson(${k},${n}) lệch bản pipeline`);
    }
  });

  test("tiLeNen trên bảng giả dựng từ số đếm của tệp băm ra đúng số audit", () => {
    const gop = tuDem(BAM.tep["nhan-gop-80.csv"].dem), tach = tuDem(BAM.tep["nhan-tach-40.csv"].dem);
    const r = tiLeNen(gop, tach);
    const kv = BAM.ky_vong;
    for (const [o, x, y] of [["gop-nham", r.gopNham, kv.gop_nham], ["tach-nham", r.tachNham, kv.tach_nham]] as const) {
      assert.deepEqual([x.k, x.n, pct(x.k / x.n), pct(x.thap), pct(x.cao)], [y.k, y.n, y.phan_tram, y.thap, y.cao], `ô ${o} lệch số audit`);
    }
  });

  test("chiều đỏ cùng bảng: đổi một nhãn khac → cung thì ô gop-nham lệch", () => {
    const gop = tuDem(BAM.tep["nhan-gop-80.csv"].dem);
    gop[gop.indexOf("khac")] = "cung";
    const r = tiLeNen(gop, tuDem(BAM.tep["nhan-tach-40.csv"].dem));
    assert.notEqual(r.gopNham.k, BAM.ky_vong.gop_nham.k, "gop-nham: đổi nhãn mà số không lệch — hàm đếm không đọc nhãn");
    assert.equal(r.gopNham.k, 19);
  });

  test("demNhan đếm đủ mọi nhãn", () => {
    assert.deepEqual(demNhan(["cung", "khac", "khac", "ro"]), { cung: 1, khac: 2, ro: 1, tim: 0, "khong-biet": 0, "khong-phai-tin": 0 });
  });

  test("cheSdt che mọi dạng SĐT và URL, giữ chữ khác", () => {
    const ma = ["gọi 0912345678 nhé", "lh 0912 345 678", "zalo +84 912.345.678", "xem https://vd.example/x?y=1 ạ", "2pn 64m² 12tr"];
    assert.equal(ma.length, 5);
    for (const s of ma.slice(0, 4)) {
      const c = cheSdt(s);
      assert.ok(!SDT.test(c), `còn SĐT sau che: ${c}`);
      assert.ok(!/https?:\/\//.test(c), `còn URL sau che: ${c}`);
    }
    assert.equal(cheSdt(ma[4]), ma[4]);
    assert.match(cheSdt(ma[0]), /\[SĐT\]/);
    assert.match(cheSdt(ma[3]), /\[URL\]/);
  });

  test("tuanIso theo giờ VN và khungTuan bao đúng bảy ngày", () => {
    assert.equal(tuanIso(new Date("2026-12-01T17:30:00Z")), "2026-W49"); // 00:30 thứ Tư 02/12 VN
    assert.equal(tuanIso(new Date("2026-11-29T16:59:00Z")), "2026-W48"); // 23:59 CN 29/11 VN
    assert.equal(tuanIso(new Date("2026-11-29T17:00:00Z")), "2026-W49"); // 00:00 thứ Hai 30/11 VN
    const k = khungTuan("2026-W49");
    assert.equal(k.tu.toISOString(), "2026-11-29T17:00:00.000Z"); // 00:00 thứ Hai 30/11 VN
    assert.equal(k.den.getTime() - k.tu.getTime(), 7 * 86400e3);
    assert.equal(tuanIso(k.tu), "2026-W49");
    assert.equal(tuanIso(new Date(k.den.getTime() - 1)), "2026-W49");
    assert.equal(tuanIso(k.den), "2026-W50");
  });
});
