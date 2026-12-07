// thuoc-tinh-s06-nguon-khac.test.mjs — E7 của TS1 (thuoc-tinh-nguon-s06), AC-10: migration 169 không đụng tin nguồn khác.
// Chỉ chạy trên DB của riêng lượt: bash db/db-thu.sh oneinvest_suite_ts1b --chay-trong node --test --test-concurrency=1 <tệp này>
// (cụm dùng một lần, DB trống từ migration, đã gồm 169). Mỗi ca BEGIN…ROLLBACK.
// Cách đo «trước 169»: trong giao dịch, gỡ đúng phần 169 vá vào resolve_offer_fields (bốn chuỗi đọc từ chính tệp 169), phân xử, chụp
// cột cũ; rồi chạy lại tệp 169 (vá lại hàm, phần khác giữ nguyên vì chạy lại an toàn), phân xử lần nữa, so.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test as testGoc } from "node:test";

import pg from "pg";

import { resolveOffers, subjectKey, writeAssertions } from "../lib/assert.mjs";

const DB_URL = process.env.DATABASE_URL;
const GOC = join(import.meta.dirname, "..", "..");
const MIG = readFileSync(join(GOC, "db/migrations/169_thuoc_tinh_nguon_s06.sql"), "utf8");
const COT_MOI = ["direction_faces", "furnished", "documents_available"];

// CI không có DB thử: cả tệp bỏ qua có lý do (khuôn #719). Có DATABASE_URL mà không phải DB của lượt thì vẫn từ chối.
const SKIP = !DB_URL ? "cần DATABASE_URL trỏ DB của lượt (db/db-thu.sh oneinvest_suite_* --chay-trong)" : false;
if (!SKIP && !/127\.0\.0\.1:\d+\/oneinvest_suite_/.test(DB_URL)) {
  throw new Error("thuoc-tinh-s06-nguon-khac: chỉ chạy qua db/db-thu.sh oneinvest_suite_* --chay-trong (DATABASE_URL của cụm dùng một lần)");
}
const test = (ten, fn) => testGoc(ten, { skip: SKIP }, fn);

/** Bốn cặp (mốc, bản vá) của bước 4 trong tệp 169 — đọc từ chính tệp, không chép tay. */
function capVa() {
  const hang = (ten) => {
    const m = new RegExp(`${ten}\\s+constant text := ([^;]+);`).exec(MIG);
    assert.ok(m, `169 thiếu hằng ${ten}`);
    return m[1];
  };
  const chuoi = (bt, moc) => {
    // Biểu thức hằng: $m$…$m$ hoặc «moc_x || $m$…$m$».
    const lit = [...bt.matchAll(/\$m\$([\s\S]*?)\$m\$/g)].map((x) => x[1]);
    return bt.trim().startsWith("moc_") ? moc + lit.join("") : lit.join("");
  };
  return ["kq", "set", "r", "k"].map((k) => {
    const moc = chuoi(hang(`moc_${k}`), "");
    return [moc, chuoi(hang(`moi_${k}`), moc)];
  });
}

async function trongGiaoDich(fn) {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try {
    await c.query("BEGIN");
    return await fn(c);
  } finally {
    await c.query("ROLLBACK").catch(() => {});
    await c.end();
  }
}

/** Đưa resolve_offer_fields về thân trước 169 (gỡ bốn bản vá), trong giao dịch đang mở. */
async function veTruoc169(c) {
  let def = (await c.query(`SELECT pg_get_functiondef('resolve_offer_fields(text[])'::regprocedure) AS d`)).rows[0].d;
  for (const [moc, moi] of capVa()) {
    assert.equal(def.split(moi).length, 2, `thân hàm không có đúng một bản vá 169: ${moi.slice(0, 60)}`);
    def = def.replace(moi, moc);
  }
  assert.ok(!def.includes("thuoc_tinh_169"), "gỡ vá chưa sạch");
  await c.query(def);
}

const pb = (source, osk, field, value) => ({ subject_key: subjectKey(source, osk), field, value, evidence_tier: "fact",
  method: "source_field", method_version: "test@169", rule_id: "payload.test", observed_at: "2026-12-05T00:00:00Z" });

async function themTin(c, id, source) {
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, source, originating_system_key, field_provenance)
                 VALUES ($1, 'sale', now(), now(), $2, $1, '{}')`, [id, source]);
}

/** Tin mẫu: S03 và S05 mang trường cũ của bộ đọc của chúng; S06 mang cả trường cũ lẫn ba trường mới. */
const TIN = [
  { id: "ts1k-s03", source: "S03", pb: [["bedrooms", "2"], ["floor_raw", "15"], ["block_raw", "A2"], ["street_raw", "Phố Huế"]] },
  { id: "ts1k-s05", source: "S05", pb: [["bedrooms", "3"], ["bathrooms", "2"], ["floor_raw", "7"], ["street_raw", "Láng Hạ"]] },
  { id: "ts1k-s06", source: "S06", pb: [["bedrooms", "1"], ["floor_raw", "9"], ["direction_faces", "southeast"],
    ["furnished", "noi_that_day_du"], ["documents_available", "so_hong_rieng"]] },
];

/** Dòng của view theo tin, bỏ cột thời gian ghi lại mỗi lần phân xử. */
async function chup(c) {
  const { rows } = await c.query(`SELECT * FROM sale_offers WHERE offer_id = ANY($1) ORDER BY offer_id`, [TIN.map((t) => t.id)]);
  return Object.fromEntries(rows.map((r) => [r.offer_id, r]));
}
const cotCu = (r) => Object.fromEntries(Object.entries(r).filter(([k]) => !COT_MOI.includes(k)));

/** Tin nguồn khác S06 có giá trị ở cột mới mà không tự phát biểu trường ấy → trả «mã tin · cột». */
function soNguonKhac(anh, tin) {
  const lech = [];
  for (const t of tin.filter((x) => x.source !== "S06")) {
    const tu = new Set(t.pb.map(([f]) => f));
    for (const f of COT_MOI) if (anh[t.id]?.[f] !== null && !tu.has(f)) lech.push(`${t.id} · ${f}=${anh[t.id][f]}`);
  }
  return lech;
}

async function dung(c, tin) {
  await c.query(`INSERT INTO ops_audit (actor, action) VALUES ('test', 'phat-bieu:cat-chuyen')`);
  for (const t of tin) await themTin(c, t.id, t.source);
  await writeAssertions(c, tin.flatMap((t) => t.pb.map(([f, v]) => pb(t.source, t.id, f, v))));
}

test("trước và sau 169: cột cũ của tin S03, S05, S06 không đổi; ba cột mới chỉ có ở S06", async () => {
  await trongGiaoDich(async (c) => {
    await dung(c, TIN);
    await veTruoc169(c);
    await resolveOffers(c, TIN.map((t) => t.id));
    const truoc = await chup(c);
    for (const t of TIN) for (const f of COT_MOI) assert.equal(truoc[t.id][f], null, `trước 169 hàm cũ không ghi ${f} (${t.id})`);

    await c.query(MIG); // áp 169 trên DB đã có tin
    assert.match((await c.query(`SELECT pg_get_functiondef('resolve_offer_fields(text[])'::regprocedure) AS d`)).rows[0].d, /thuoc_tinh_169/);
    await resolveOffers(c, TIN.map((t) => t.id));
    const sau = await chup(c);

    for (const t of TIN) {
      const a = cotCu(truoc[t.id]);
      const b = cotCu(sau[t.id]);
      // field_provenance của S06 thêm ba khoá mới — đó là phần của S06; với S03, S05 phải nguyên.
      if (t.source !== "S06") assert.deepEqual(b, a, `cột cũ của ${t.id} đổi sau 169`);
      else {
        const { field_provenance: pa, ...ra } = a;
        const { field_provenance: pb2, ...rb } = b;
        assert.deepEqual(rb, ra, `cột cũ của ${t.id} đổi sau 169`);
        for (const k of Object.keys(pa)) assert.deepEqual(pb2[k], pa[k], `field_provenance.${k} của ${t.id} đổi`);
      }
    }
    assert.deepEqual(soNguonKhac(sau, TIN), []);
    assert.deepEqual(COT_MOI.map((f) => sau["ts1k-s06"][f]), ["southeast", "noi_that_day_du", "so_hong_rieng"]);
    for (const t of TIN.filter((x) => x.source !== "S06")) {
      assert.equal(Object.keys(sau[t.id].field_provenance).filter((k) => COT_MOI.includes(k)).length, 0, `${t.id} có nguồn cho cột mới`);
    }
  });
});

test("chiều đỏ: bản phá cho tin S03 nhận phát biểu nội thất của S06 thì soát gọi tên tin", async () => {
  await trongGiaoDich(async (c) => {
    const pha = TIN.map((t) => (t.source === "S03" ? { ...t, pb: [...t.pb] } : t));
    await dung(c, pha);
    // Bản phá: phát biểu S06 bị ghi nhầm khoá chủ thể của tin S03 (bộ đọc S06 chạy trên tin S03).
    await writeAssertions(c, [pb("S03", "ts1k-s03", "furnished", "nha_trong")]);
    await resolveOffers(c, pha.map((t) => t.id));
    const lech = soNguonKhac(await chup(c), pha);
    assert.deepEqual(lech, ["ts1k-s03 · furnished=nha_trong"]);
  });
});

test("nhánh không sửa bộ đọc hay transform của S03, S05", () => {
  const base = execFileSync("git", ["merge-base", "HEAD", "origin/main"], { cwd: GOC, encoding: "utf8" }).trim();
  const tep = execFileSync("git", ["diff", "--name-only", base, "HEAD", "--", "pipeline"], { cwd: GOC, encoding: "utf8" })
    .split("\n").filter(Boolean)
    .filter((f) => /(zalo|s03|s05|batdongsan|transform-(?!chotot))/i.test(f) && !/\.test\.mjs$/.test(f));
  assert.deepEqual(tep, [], `nhánh sửa tệp của nguồn khác: ${tep.join(", ")}`);
});
