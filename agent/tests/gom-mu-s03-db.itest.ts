// gom-mu-s03-db.itest.ts — GT4 kiem-dinh-gop-trung E6, E7: lượt tuần trên DB (BEGIN…ROLLBACK), model giả.
// Chạy qua `bash ../db/db-thu.sh oneinvest_suite_gt4 --chay-trong …` (executor gt4_db) — cụm dùng một lần, DB trống từ migration.
// Tuần xa (2001-W10) để dữ liệu khác không chen vào.
import assert from "node:assert/strict";
import { test } from "node:test";
import { MockLanguageModelV4 } from "ai/test";
import pg from "pg";
import type { AiCallRecord } from "../src/runtime/ai-call-log.js";
import { bangGia, tienTuanDaChi } from "../src/enrich/gom-mu-s03/gom.js";
import { chayTuan } from "../src/enrich/gom-mu-s03/luot.js";
import { khungTuan } from "../src/enrich/gom-mu-s03/thuan.js";

const DB_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const TUAN = "2001-W10";
const CAU = { phien_ban: 1 as const, mac_dinh: "haiku", o: {}, model: { haiku: { gateway: "anthropic/claude-haiku-5.5", gia_vao: 0.1, gia_ra: 0.5 } } };

async function withTx<T>(fn: (c: pg.Client) => Promise<T>): Promise<T> {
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

/** Người A ba bản chữ: «căn A1», «căn A2» chung tin o1 (luật gộp), «căn B» ở tin o2. Thêm bài không tin và bài thiếu người gửi. */
async function nap(c: pg.Client) {
  const { tu } = khungTuan(TUAN);
  const t = (h: number) => new Date(tu.getTime() + h * 3600e3);
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('gt4_s', 'hanoi', 'zalo-agent', '{}') ON CONFLICT DO NOTHING`);
  const bai = [
    ["gt4-p1", "sA", "căn A1 s1.03 2pn 10tr gọi (+84) 912 345 678 https://vd.example/x?y=1", 1], ["gt4-p2", "sA", "căn A2 s1.03 2pn 9tr5", 2],
    ["gt4-p3", "sA", "căn B be1 studio 6tr", 3], ["gt4-p4", "sA", "bài không tin", 4], ["gt4-p5", null, "bài thiếu người gửi", 5],
  ] as const;
  for (const [id, s, chu, h] of bai) {
    await c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, group_name, sender_id, posted_at, text) VALUES ($1, 'gt4_s', 'nhóm thật', $2, $3, $4)`,
      [id, s, t(h), chu]);
  }
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, n_reposts, post_ids, source) VALUES
    ('offer_gt4_o1', 'rent_lt', now(), now(), 2, '{gt4-p1,gt4-p2}', 'S03'), ('offer_gt4_o2', 'rent_lt', now(), now(), 1, '{gt4-p3}', 'S03')`);
}

/** Model giả: «căn A1» một nhóm, «căn A2» + «căn B» một nhóm (đọc mã theo chữ trong yêu cầu). */
function modelGia(goi: { n: number }) {
  return (gateway: string) => new MockLanguageModelV4({
    modelId: gateway,
    doGenerate: async (o: { prompt: unknown }) => {
      goi.n++;
      const p = JSON.stringify(o.prompt);
      const ma = new Map<string, string>();
      for (const m of p.matchAll(/\[(N\d{2}-\d{2})\][^\\]*\\n(căn (?:a\d|b))/g)) ma.set(m[2], m[1]);
      const a1 = ma.get("căn a1")!, a2 = ma.get("căn a2")!, b = ma.get("căn b")!;
      const text = JSON.stringify({ nhom: [{ ma: [a1] }, { ma: [a2, b] }], loai: { [a1]: "mot_can", [a2]: "mot_can", [b]: "mot_can" } });
      return {
        content: [{ type: "text", text }], finishReason: { unified: "stop", raw: "stop" },
        usage: { inputTokens: { total: 800, noCache: 800, cacheRead: undefined, cacheWrite: undefined }, outputTokens: { total: 100, text: 100, reasoning: undefined } },
        warnings: [],
      };
    },
  } as never) as never;
}

const SDT = /(?:\+84|0)(?:[\s.,\-/()]{0,3}\d){8,10}/;
const BANG_TIN = ["sale_offer_records", "stg_zalo_posts", "silver_labels"] as const;
const bam = async (c: pg.Client, bang: string) =>
  (await c.query(`SELECT md5(coalesce(string_agg(t::text, '|' ORDER BY t::text), '')) AS h FROM ${bang} t`)).rows[0].h as string;
const dem = async (c: pg.Client, sql: string, v: unknown[] = []) => Number((await c.query(sql, v)).rows[0].n);

test("E6: lượt tuần ghi hai dòng dq và thẻ cặp lệch; chạy lại không gọi model; --lap-tuan không nhân đôi", async () => {
  await withTx(async (c) => {
    await nap(c);
    const goi = { n: 0 }, so: AiCallRecord[] = [];
    const r = await chayTuan({ q: c, tuan: TUAN, cauHinh: CAU, taoModel: modelGia(goi), recordCall: async (x) => { so.push(x); } });
    assert.equal(r.ma, 0, r.dong.join("\n"));
    assert.equal(goi.n, 1);
    assert.equal(so.length, 1);
    const dq = (await c.query(`SELECT entity, detail FROM dq_check_results WHERE check_name = 'gt4-gom-mu' AND detail::jsonb->>'tuan' = $1 ORDER BY entity`, [TUAN])).rows;
    assert.deepEqual(dq.map((x) => x.entity), ["gop-nham", "tach-nham"]);
    const gop = JSON.parse(dq[0].detail), tach = JSON.parse(dq[1].detail);
    assert.deepEqual([gop.k, gop.n, tach.k, tach.n], [1, 1, 2, 2]);
    assert.equal(gop.mau.loai.khong_tin, 1);
    assert.equal(gop.mau.loai.thieu_sender, 1);
    const the = (await c.query(`SELECT item_id, evidence FROM review_queue WHERE item_type = 'data_quality' AND item_id LIKE $1 ORDER BY item_id`, [`gom:${TUAN}:%`])).rows;
    assert.equal(the.length, 2);
    const chu = the.flatMap((x) => [x.evidence.a.chu, x.evidence.b.chu] as string[]);
    assert.equal(chu.length, 4);
    for (const y of chu) {
      assert.ok(!SDT.test(y), `thẻ còn SĐT: ${y}`);
      assert.ok(!/https?:|www\./.test(y), `thẻ còn URL: ${y}`);
    }
    assert.ok(chu.some((y) => y.startsWith("căn a1 s1.03 2pn 10tr gọi") && y.includes("[SĐT]")), "thẻ mất chữ hoặc không che");
    assert.ok(chu.includes("căn b be1 studio 6tr"));
    assert.ok(SDT.test("gọi (+84) 912 345 678"), "đối chứng: phép dò SĐT bắt được chữ chưa che");
    // chạy lại cùng tuần
    const r2 = await chayTuan({ q: c, tuan: TUAN, cauHinh: CAU, taoModel: modelGia(goi), recordCall: async (x) => { so.push(x); } });
    assert.equal(r2.ma, 0);
    assert.equal(goi.n, 1, "GOI LAI TUAN DA CO");
    assert.equal(await dem(c, `SELECT count(*) n FROM dq_check_results WHERE check_name = 'gt4-gom-mu' AND detail::jsonb->>'tuan' = $1`, [TUAN]), 2);
    // --lap-tuan: đối chứng dương — lần này có gọi model, mà dòng vẫn hai, thẻ không nhân đôi
    const r3 = await chayTuan({ q: c, tuan: TUAN, cauHinh: CAU, taoModel: modelGia(goi), recordCall: async (x) => { so.push(x); }, lapTuan: true });
    assert.equal(r3.ma, 0);
    assert.equal(goi.n, 2, "phép đếm lời gọi không phân biệt được lượt có gọi");
    assert.equal(await dem(c, `SELECT count(*) n FROM dq_check_results WHERE check_name = 'gt4-gom-mu' AND detail::jsonb->>'tuan' = $1`, [TUAN]), 2);
    assert.equal(await dem(c, `SELECT count(*) n FROM review_queue WHERE item_id LIKE $1`, [`gom:${TUAN}:%`]), 2);
  });
});

/** Băm nội dung mọi bảng public (bảng ngoài của PostGIS không tính). */
async function bamMoiBang(c: pg.Client): Promise<Record<string, string>> {
  const { rows } = await c.query(`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'spatial_ref_sys' ORDER BY 1`);
  const out: Record<string, string> = {};
  for (const r of rows) out[r.tablename] = await bam(c, `"${r.tablename}"`);
  return out;
}
const CHEN_NHAN = `INSERT INTO silver_labels (source_code, post_id, text_hash, model, prompt_version, listing_intent, json_ok, run_id) VALUES ('S03', $1, 'h', 'm', 'v', 'offer', true, 'gt4-nen')`;

test("E7: lượt tuần chỉ ghi ba bảng được phép; tin, bài, nhãn và mọi bảng khác giữ nguyên", async () => {
  await withTx(async (c) => {
    await nap(c);
    await c.query(CHEN_NHAN, ["gt4-p1"]);
    for (const b of BANG_TIN) assert.ok((await dem(c, `SELECT count(*) n FROM ${b}`)) > 0, `bảng ${b} rỗng — phép băm không thấy UPDATE, DELETE`);
    const truoc = await bamMoiBang(c);
    assert.ok(Object.keys(truoc).length > 30, `chỉ thấy ${Object.keys(truoc).length} bảng`);
    const r = await chayTuan({ q: c, tuan: TUAN, cauHinh: CAU, taoModel: modelGia({ n: 0 }) }); // bộ ghi ai_calls thật
    assert.equal(r.ma, 0, r.dong.join("\n"));
    const sau = await bamMoiBang(c);
    for (const b of BANG_TIN) assert.equal(sau[b], truoc[b], `TIN BI GHI ${b}`);
    assert.deepEqual(Object.keys(sau).filter((b) => sau[b] !== truoc[b]).sort(), ["ai_calls", "dq_check_results", "review_queue"]);
    // Đối chứng dương từng bảng: một câu UPDATE thì phép băm của bảng đó đổi.
    for (const [b, sql] of [
      ["sale_offer_records", `UPDATE sale_offer_records SET n_reposts = n_reposts + 1 WHERE offer_id = 'offer_gt4_o1'`],
      ["stg_zalo_posts", `UPDATE stg_zalo_posts SET text = text || ' x' WHERE post_id = 'gt4-p1'`],
      ["silver_labels", `UPDATE silver_labels SET model = 'm2' WHERE run_id = 'gt4-nen'`],
    ] as const) {
      await c.query(sql);
      assert.notEqual(await bam(c, b), truoc[b], `phép băm không bắt được câu ghi vào ${b}`);
    }
  });
});

test("E6 trần thẻ tính cho cả tuần: --lap-tuan không vượt 30 thẻ", async () => {
  await withTx(async (c) => {
    await nap(c);
    for (let i = 0; i < 29; i++) await c.query(`INSERT INTO review_queue (item_type, item_id, title, evidence) VALUES ('data_quality', $1, 't', '{}')`, [`gom:${TUAN}:cu${i}|x`]);
    const r = await chayTuan({ q: c, tuan: TUAN, cauHinh: CAU, taoModel: modelGia({ n: 0 }), recordCall: async () => {}, lapTuan: true });
    assert.equal(r.ma, 0, r.dong.join("\n"));
    assert.equal(await dem(c, `SELECT count(*) n FROM review_queue WHERE item_id LIKE $1`, [`gom:${TUAN}:%`]), 30, "VUOT TRAN THE");
  });
});

test("E4 sổ thật: lượt trước ghi ai_calls qua bộ ghi thật, lượt sau cộng tiền đó; chạm trần thì không ghi dq hay thẻ", async () => {
  await withTx(async (c) => {
    await nap(c);
    const goi = { n: 0 };
    // Lượt 1 dùng bộ ghi mặc định (ghiAiCallQua) — 800 token vào, 100 ra mỗi lời.
    assert.equal((await chayTuan({ q: c, tuan: TUAN, cauHinh: CAU, taoModel: modelGia(goi) })).ma, 0);
    const chi = await tienTuanDaChi(c, TUAN, bangGia(CAU));
    assert.ok(Math.abs(chi - (800 * 0.1 + 100 * 0.5) / 1e6) < 1e-12, `tiền đọc từ sổ ${chi}`);
    assert.equal(await tienTuanDaChi(c, "2001-W11", bangGia(CAU)), 0, "tuần khác không được cộng");
    await c.query(`INSERT INTO ai_calls (viec, model, input_tokens, output_tokens, latency_ms, ok, loi, trace) VALUES ('gom-mu-s03', 'gateway:anthropic/claude-haiku-5.5', 9000000, 0, 1, false, 'json-hong', $1)`, [`gom-mu:${TUAN}`]);
    const truoc = [await dem(c, `SELECT count(*) n FROM dq_check_results`), await dem(c, `SELECT count(*) n FROM review_queue`)];
    const r = await chayTuan({ q: c, tuan: TUAN, cauHinh: CAU, taoModel: modelGia(goi), lapTuan: true, tranTuanUsd: 0.5 });
    assert.equal(r.ma, 3, "VUOT TRAN TUAN");
    assert.equal(goi.n, 1);
    assert.deepEqual([await dem(c, `SELECT count(*) n FROM dq_check_results`), await dem(c, `SELECT count(*) n FROM review_queue`)], truoc, "chạm trần mà vẫn ghi");
  });
});

test("E3 quá nửa lời hỏng → không ghi dq hay thẻ", async () => {
  await withTx(async (c) => {
    await nap(c);
    const hong = () => new MockLanguageModelV4({ modelId: "x", doGenerate: async () => { throw new Error("hỏng"); } } as never) as never;
    const r = await chayTuan({ q: c, tuan: TUAN, cauHinh: CAU, taoModel: hong, recordCall: async () => {} });
    assert.equal(r.ma, 1);
    assert.equal(await dem(c, `SELECT count(*) n FROM dq_check_results WHERE check_name = 'gt4-gom-mu'`), 0);
    assert.equal(await dem(c, `SELECT count(*) n FROM review_queue WHERE item_id LIKE 'gom:%'`), 0);
  });
});
