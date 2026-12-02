// GT8 (ro-quang-cao-ngoai-so-tin) AC-6 (E6): nhánh rổ, quảng cáo đi trọn napNhanhBai → 600 → khối facts.
// Chạy trên cụm trống dùng một lần:
//   bash db/db-thu.sh oneinvest_suite_gt8 --chay-trong node --test pipeline/scripts/nhanh-ro-quang-cao.itest.mjs
// Thêm GT8_GHI_FIXTURE=1 để sinh lại app/tests/fixtures/data-flow-ro-quang-cao.json (fixture app do 600 sinh, không viết tay).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import pg from "pg";

import { napNhanhBai } from "../lib/nhanh-bai-s03.mjs";
import { chayLamTuoi } from "../refresh-data-flow.mjs";
import { chuDocS03, nhanBaiS03 } from "../transform-zalo.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
const GOC = join(import.meta.dirname, "../..");
const SQL_600 = readFileSync(join(GOC, "pipeline/sql/600_data_flow.sql"), "utf8");
const TEP_FIXTURE = join(GOC, "app/tests/fixtures/data-flow-ro-quang-cao.json");
const MOC = "2026-12-01"; // ngày neo của fixture: mọi ngày trong khối dời về quanh mốc này, giữ khoảng cách tới hôm nay

const BAI = [
  ["gt8-ro-1", "Em sẵn hàng:\n- 1PN 45m2 giá 2,4 tỷ\n- 2PN 65m2 giá 3,3 tỷ\n- 3PN 80m2 giá 4,5 tỷ", "ro"],
  ["gt8-ro-2", "sẵn pass 2pn1wc bếp rèm 6tr5\n1pn+ gần full 6tr\nStudio trống 5tr\n2pn2wc full gỗ 7tr5", "ro"],
  ["gt8-qc-1", "Quỹ căn chủ đầu tư mở bán, giá chỉ từ 2,5 tỷ đến 4,2 tỷ, chiết khấu 10%, booking ngay hôm nay", "quang-cao"],
  ["gt8-tim-1", "Em cần thuê 2PN full đồ khu S, ngân sách 9tr", "tim"],
  ["gt8-chat-1", "chào cả nhà", null],
];

function canCumTrong() {
  if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("nhanh-ro-quang-cao.itest: cần db-thu --chay-trong (DB oneinvest_suite_<bộ>)");
}

async function voi(fn) {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try { return await fn(c); } finally { await c.end(); }
}

async function mocBai(c) {
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('hanoi__zalo-agent__gt8', 'hanoi', 'zalo-agent', '{}') ON CONFLICT DO NOTHING`);
  await c.query("DELETE FROM stg_zalo_posts WHERE post_id LIKE 'gt8-%'");
  for (const [id, text] of BAI) {
    await c.query(
      `INSERT INTO stg_zalo_posts (post_id, snapshot_id, agent_id, group_name, text, posted_at, sender_id, conversation_id)
       VALUES ($1, 'hanoi__zalo-agent__gt8', 'openclaw-hook', 'Nhóm GT8', $2,
               (date_trunc('day', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') - interval '1 day' + interval '9 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
               $3, 'gt8-g1')`,
      [id, text, `u-${id}`],
    );
  }
}

const khoi = async (c) => (await c.query("SELECT facts FROM data_flow_snapshot WHERE time_window = 'all' ORDER BY computed_at DESC LIMIT 1")).rows[0].facts;

/** Dời mọi ngày YYYY-MM-DD trong khối về quanh MOC (giữ khoảng cách tới hôm nay) để fixture không đổi theo ngày chạy. */
export function chuanHoa(facts, homNay) {
  const moc = Date.parse(`${MOC}T00:00:00Z`), nay = Date.parse(`${homNay}T00:00:00Z`);
  const s = JSON.stringify(facts).replace(/\b(\d{4}-\d{2}-\d{2})/g, (d) => new Date(moc + (Date.parse(`${d}T00:00:00Z`) - nay)).toISOString().slice(0, 10));
  return JSON.parse(s);
}
const homNayVN = async (c) => (await c.query("SELECT (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS d")).rows[0].d;
const s03Ngay = (facts) => facts.days.filter((d) => d.source === "S03" && d.received > 0);

test("GT8 AC-6: nhánh theo nhanBaiS03 (ma trận bài giả)", () => {
  for (const [id, text, nhan] of BAI) assert.equal(nhanBaiS03(chuDocS03(text)), nhan, id);
});

test("GT8 AC-6: napNhanhBai + 600 cùng phiên → days_json, mốc ngày mang basket, ad đúng số; khớp fixture app", { timeout: 300_000 }, async () => {
  canCumTrong();
  await voi(async (c) => {
    await mocBai(c);
    const dem = await chayLamTuoi(c, SQL_600);
    assert.equal(dem.ro, 2, "napNhanhBai đếm rổ");
    assert.equal(dem["quang-cao"], 1, "napNhanhBai đếm quảng cáo");
    const f = await khoi(c);
    const ngay = s03Ngay(f);
    assert.equal(ngay.length, 1, "một ngày S03 có bài");
    assert.equal(ngay[0].basket, 2, "days.basket");
    assert.equal(ngay[0].ad, 1, "days.ad");
    assert.equal(ngay[0].inquiry, 1, "days.inquiry giữ như cũ");
    const s03 = f.sources.find((s) => s.source === "S03");
    assert.equal(s03.basket, 2);
    assert.equal(s03.ad, 1);
    const moc = f.milestones.at(-1);
    assert.ok("basket" in moc && "ad" in moc, "mốc ngày mang hai khoá");
    const chuan = chuanHoa(f, await homNayVN(c));
    if (process.env.GT8_GHI_FIXTURE === "1") writeFileSync(TEP_FIXTURE, JSON.stringify(chuan, null, 2) + "\n");
    const daCommit = JSON.parse(readFileSync(TEP_FIXTURE, "utf8"));
    assert.deepEqual(chuan, daCommit, "FIXTURE LECH 600 — chạy lại với GT8_GHI_FIXTURE=1 và commit fixture");
  });
});

test("GT8 AC-6: cờ nhánh tắt (600 trần) → khối không có khoá basket, ad", { timeout: 300_000 }, async () => {
  canCumTrong();
  await voi(async (c) => {
    await mocBai(c);
    await c.query(SQL_600);
    const f = await khoi(c);
    for (const d of s03Ngay(f)) assert.ok(!("basket" in d) && !("ad" in d), "600 trần không được mang khoá nhánh");
    assert.ok(!("basket" in (f.milestones.at(-1) ?? {})));
  });
});

test("GT8 AC-6 chiều đỏ: nhánh tính bằng hàm khác nhanBaiS03 → NHANH LECH NHAN", { timeout: 300_000 }, async () => {
  canCumTrong();
  await voi(async (c) => {
    await mocBai(c);
    await napNhanhBai(c, { nhanBai: () => null });
    await c.query(SQL_600);
    const ngay = s03Ngay(await khoi(c))[0];
    const lech = ngay.basket !== 2 || ngay.ad !== 1;
    assert.ok(lech, "NHANH LECH NHAN: đột biến nhánh mà số không đổi — thước không phân biệt");
  });
});
