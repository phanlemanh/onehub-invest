// cham-bong-lo.test.ts — NB5 chap-thuan-lo-bo-sung-tin, E1: đọc hai lần riêng ô số, số đo trên bài người ghi «không nêu», nạp kết quả vào DB.
// Tệp nạp luôn do chính chay() sinh với model giả, không viết tay. Mỗi ca chạy trong giao dịch lùi; 195 nạp trong giao dịch khi DB của lượt chưa có.
// Chiều đỏ: bản sao mã đổi đúng một chỗ, chạy lại chính phép so của ca.
import assert from "node:assert/strict";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import type pg from "pg";
import type { CauHinhCham } from "../src/enrich/cham-bong/cau-hinh.js";
import { chay, dem } from "../src/enrich/cham-bong/chay.js";
import type { GoiModel } from "../src/enrich/cham-bong/doc.js";
import { bamTap } from "../src/enrich/cham-bong/khong-neu.js";
import { RANH_BAI } from "../src/enrich/cham-bong/prompt.js";
import { insertOffer, insertProposal, withTx } from "./helpers/db.js";

const GOC = resolve(import.meta.dirname, "../..");
const NAP = "pipeline/scripts/nap-cham-bong.mjs", KN = "agent/src/enrich/cham-bong/khong-neu.ts";
type KetQuaNap = { tong: number; nap: number; daCo: number; bo: Record<string, number>; dongHong: number };
type ModNap = { nap: (c: pg.Client, o: { tep: string; that: boolean; gd: Record<string, string> }) => Promise<KetQuaNap> };
const GD = { begin: "SAVEPOINT nb5", commit: "RELEASE SAVEPOINT nb5", rollback: "ROLLBACK TO SAVEPOINT nb5" };
const tam = () => mkdtempSync(join(tmpdir(), "nb5-"));

/** Chép một tệp ra thư mục tạm, đổi một chỗ; import tương đối và gói trỏ về chỗ thật. */
async function chep<T>(rel: string, tu: string, thanh: string): Promise<T> {
  const goc = join(GOC, rel), can = createRequire(goc);
  let src = readFileSync(goc, "utf8");
  assert.equal(src.split(tu).length, 2, `đột biến phải áp đúng một chỗ ở ${rel}: ${tu}`);
  src = src.replace(tu, () => thanh).replace(/from "([^"]+)"/g, (g, t: string) => {
    if (t.startsWith("node:")) return g;
    const f = t.startsWith(".") ? resolve(dirname(goc), t) : can.resolve(t);
    return `from "${pathToFileURL(existsSync(f) ? f : f.replace(/\.js$/, ".ts")).href}"`;
  });
  const f = join(tam(), `ban${rel.slice(rel.lastIndexOf("."))}`);
  writeFileSync(f, src);
  return (await import(pathToFileURL(f).href)) as T;
}

const CAU: CauHinhCham = {
  phien_ban: 1, prompt_version: "cb-v1", tran_usd: 3,
  model: [
    { khoa: "haiku", gateway: "anthropic/claude-haiku-5.5", duong: ["gateway"], gia_vao: 0.1, gia_ra: 0.5 },
    { khoa: "deepseek", gateway: "deepseek/deepseek-v4.1-flash-1017", duong: ["gateway"], gia_vao: 0.3, gia_ra: 1.2 },
  ],
};
/** Model giả: lấy số đứng trước WC, PN. Bài mang LECH thì lần đọc hai cộng một; bài mang LOI thì lần đọc hai ném lỗi. */
function gia() {
  const goi: string[] = [], oHoi: string[] = [];
  const fn: GoiModel = async (m, _d, p) => {
    const bai = p.user.slice(p.user.indexOf(RANH_BAI.mo) + RANH_BAI.mo.length + 1, p.user.indexOf(RANH_BAI.dong) - 1), hai = m.khoa === "deepseek";
    goi.push(`${m.khoa}|${bai}`);
    const o = /Ô cần đọc: (.+)/.exec(p.user)![1].split(", ");
    oHoi.push(...o);
    if (hai && bai.includes("LOI")) throw Object.assign(new Error("Internal"), { status: 500 });
    const mot = (re: RegExp) => { const x = re.exec(bai); return x ? { v: Number(x[1]) + (hai && bai.includes("LECH") ? 1 : 0), trich: x[0], can_cu: `bài ghi ${x[0]}` } : null; };
    return { text: JSON.stringify(Object.fromEntries(o.map((f) => [f, f === "bathrooms" ? mot(/(\d+)WC/) : f === "bedrooms" ? mot(/(\d+)PN/) : null]))), vao: 1000, ra: 100 };
  };
  return { goi, oHoi, fn };
}
const MIG = readFileSync(join(GOC, "db/migrations/195_lo_bo_sung_tin.sql"), "utf8").replace(/^(BEGIN|COMMIT);$/gm, "");
async function dung(c: pg.Client) {
  if (!(await c.query("SELECT to_regclass('enrichment_shadow_reads') AS t")).rows[0].t) await c.query(MIG);
  await c.query("UPDATE review_queue SET status = 'rejected' WHERE item_type = 'agent_output' AND status = 'pending'");
  await c.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('nb5', 'test', 'S03', '{}') ON CONFLICT (snapshot_id) DO NOTHING");
}
type Dx = [field: string, value: string];
/** Một tin một bài; `the`: có thẻ chờ giữ các đề xuất, không thì đề xuất đã bị bác và không còn thẻ. */
async function tin(c: pg.Client, ma: string, text: string, dx: Dx[], the = true): Promise<number[]> {
  const offer = `nb5_${ma}`;
  await c.query("INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, group_name, captured_at) VALUES ($1, 'nb5', $2, 'Nhóm NB5', now())", [`nb5_p_${ma}`, text]);
  await insertOffer(c, { offer_id: offer, source: "S03", post_ids: [`nb5_p_${ma}`] });
  const r = the ? Number((await c.query("INSERT INTO review_queue (item_type, item_id, title, evidence) VALUES ('agent_output', $1, 't', '{}') RETURNING id", [`enrich:${offer}`])).rows[0].id) : null;
  const ids: number[] = [];
  for (const [field, value] of dx) ids.push(Number(await insertProposal(c, { offer_id: offer, field, value, source: "e2_llm", ...(r !== null && { review_id: r }) })));
  if (r === null) await c.query("UPDATE enrichment_proposals SET status = 'rejected' WHERE id = ANY ($1)", [ids]);
  return ids;
}
const chayThu = (c: pg.Client, goi: GoiModel, thuMuc: string, runId: string, them: Partial<Parameters<typeof chay>[0]> = {}) =>
  chay({ truy: (s, a) => c.query(s, a as unknown[]), cauHinh: CAU, cheDo: "thu", goi, recordCallDb: async () => {}, thuMuc, runId, env: {}, chiO: ["bathrooms", "bedrooms"], ...them });

test("NB5-AC-1 đọc riêng ô số rồi nạp: số nạp và số bỏ đúng từng lý do, nạp lại thêm 0 dòng", async () => {
  const { nap } = (await import(pathToFileURL(join(GOC, NAP)).href)) as ModNap;
  await withTx(async (c) => {
    await dung(c);
    const id: Record<string, number> = {};
    const TIN: [string, string, Dx[]][] = [
      ["khop", "Bán căn 2WC gần hồ", [["bathrooms", "2"]]], ["trong", "Bán căn góc thoáng", [["bathrooms", "2"]]], ["lech", "Bán căn 2WC LECH", [["bathrooms", "2"]]],
      ["bac", "Bán căn 3WC tầng trung", [["bathrooms", "2"]]], ["thieu", "Bán căn 2WC LOI", [["bathrooms", "2"]]], ["doi", "Bán căn 2WC sẽ sửa", [["bathrooms", "2"]]],
      ["quyet", "Bán căn 3PN vào ngay", [["bedrooms", "3"]]], ["hai", "Bán căn 1WC view sông", [["bathrooms", "1"], ["property_type", "apartment"]]],
      ["toa", "Bán căn toà A1 2WC", [["block_raw", "A1"]]],
    ];
    for (const [ma, text, dx] of TIN) { const ds = await tin(c, ma, text, dx); id[ma] = ds[0]; if (ds[1]) id[`${ma}-2`] = ds[1]; }
    const thuMuc = tam(), g = gia();
    const d = await dem({ truy: (s, a) => c.query(s, a as unknown[]), cauHinh: CAU, thuMuc, chiO: ["bathrooms", "bedrooms"] });
    assert.deepEqual([d.the, d.de_xuat, d.bai_khong_neu, d.loi_goi], [8, 8, 0, 16]);
    await chayThu(c, g.fn, thuMuc, "cb-1");
    assert.equal(g.goi.length, 16, "đúng hai lời gọi cho tám thẻ có ô số");
    assert.ok(!g.goi.some((x) => x.includes("toà A1")), "thẻ không có ô số thì không đọc");
    assert.deepEqual([...new Set(g.oHoi)].sort(), ["bathrooms", "bedrooms"], "không hỏi ô khác trên cùng thẻ");

    // Sau khi đọc: một bài đổi chữ, một đề xuất được quyết, thẻ hai ô có ô kia vừa được quyết, và tệp bị ngắt giữa dòng.
    const tep = join(thuMuc, "cb-1", "ket-qua.jsonl");
    await c.query("UPDATE stg_zalo_posts SET text = text || ', đã giảm giá' WHERE post_id = 'nb5_p_doi'");
    await c.query("UPDATE enrichment_proposals SET status = 'applied' WHERE id = ANY ($1)", [[id.quyet, id["hai-2"]]]);
    appendFileSync(tep, '{"loai":"doc","proposal_id":12');
    const KV = { tong: 8, nap: 5, daCo: 0, bo: { "thieu-lan-doc": 1, "da-quyet": 1, "bai-doi-chu": 1 }, dongHong: 1 };
    const bang = async () => (await c.query("SELECT proposal_id::int AS id, outcome, value_1, value_2, quote, basis, model_1, model_2, prompt_version, run_id FROM enrichment_shadow_reads ORDER BY proposal_id")).rows;
    assert.deepEqual(await nap(c, { tep, that: false, gd: GD }), KV, "chế độ thử in đúng số");
    assert.equal((await bang()).length, 0, "chế độ thử không ghi");
    const so = async (m: ModNap) => assert.deepEqual(await m.nap(c, { tep, that: false, gd: GD }), KV, "bài đã đổi chữ vẫn được nạp");
    await so({ nap });
    await assert.rejects(async () => so(await chep<ModNap>(NAP, "h.sha !== kc.text_sha256 || a.text_sha256 !== kc.text_sha256", "false")), /bài đã đổi chữ vẫn được nạp/);

    assert.deepEqual(await nap(c, { tep, that: true, gd: GD }), KV);
    const dau = await bang(), chung = { model_1: CAU.model[0].gateway, model_2: CAU.model[1].gateway, prompt_version: "cb-v1", run_id: "cb-1" };
    assert.deepEqual(dau, [
      { id: id.khop, outcome: "khop", value_1: "2", value_2: "2", quote: "2WC", basis: "bài ghi 2WC", ...chung }, { id: id.trong, outcome: "bo_trong", value_1: null, value_2: null, quote: "", basis: "", ...chung },
      { id: id.lech, outcome: "lech_hai_lan", value_1: "2", value_2: "3", quote: "2WC", basis: "bài ghi 2WC", ...chung }, { id: id.bac, outcome: "bac_dong_thuan", value_1: "3", value_2: "3", quote: "3WC", basis: "bài ghi 3WC", ...chung },
      { id: id.hai, outcome: "khop", value_1: "1", value_2: "1", quote: "1WC", basis: "bài ghi 1WC", ...chung },
    ]);
    assert.deepEqual(await nap(c, { tep, that: true, gd: GD }), { ...KV, nap: 0, daCo: 5 });
    assert.deepEqual(await bang(), dau, "nạp lại không đổi dòng nào");
    // Cùng chữ bài mà kết cục khác: lần đọc mới hơn thắng, lần cũ hơn thì không.
    for (const [lech, n] of [["-1 day", 1], ["1 day", 0]] as const) {
      await c.query("UPDATE enrichment_shadow_reads SET outcome = 'lech_hai_lan', read_at = read_at + $2::interval WHERE proposal_id = $1", [id.khop, lech]);
      assert.equal((await nap(c, { tep, that: true, gd: GD })).nap, n, `dòng đang có lệch ${lech}`);
    }
    await c.query("UPDATE enrichment_shadow_reads SET outcome = 'khop', read_at = read_at - interval '1 day' WHERE proposal_id = $1", [id.khop]);
    // Đề xuất vừa nạp vào thẳng điều kiện vào lô: băm chữ bài của hai bên khớp nhau.
    const { rows } = await c.query("SELECT proposal_id::int AS id, reason FROM enrichment_batch_eligibility('bathrooms') WHERE proposal_id = ANY ($1) ORDER BY 1", [[id.khop, id.trong, id.doi]]);
    assert.deepEqual(rows, [{ id: id.khop, reason: null }, { id: id.trong, reason: "bo-trong" }, { id: id.doi, reason: "chua-doc" }]);

    // Đọc lại bài đã đổi chữ: chỉ gọi phần kho chưa có, và dòng cũ của đề xuất được thay khi chữ bài đổi thêm lần nữa.
    const g2 = gia();
    await chayThu(c, g2.fn, thuMuc, "cb-2");
    assert.deepEqual(g2.goi.map((x) => x.split("|")[0]).sort(), ["deepseek", "deepseek", "haiku"], "gọi lại đúng bài đổi chữ và lần đọc hỏng");
    assert.equal((await nap(c, { tep: join(thuMuc, "cb-2", "ket-qua.jsonl"), that: true, gd: GD })).nap, 1);
    const chuCu = (await c.query("SELECT text FROM stg_zalo_posts WHERE post_id = 'nb5_p_doi'")).rows[0].text;
    await c.query("UPDATE stg_zalo_posts SET text = 'Bán căn 3WC sẽ sửa' WHERE post_id = 'nb5_p_doi'");
    await chayThu(c, gia().fn, thuMuc, "cb-3");
    assert.equal((await nap(c, { tep: join(thuMuc, "cb-3", "ket-qua.jsonl"), that: true, gd: GD })).nap, 1);
    assert.deepEqual((await bang()).filter((r) => r.id === id.doi).map((r) => [r.outcome, r.run_id]), [["bac_dong_thuan", "cb-3"]]);
    // Bài đổi về đúng chữ đã đọc ở cb-2: lần đọc lấy từ kho, cũ hơn dòng đang có, vẫn phải thắng vì nó khớp chữ hiện tại.
    await c.query("UPDATE stg_zalo_posts SET text = $1 WHERE post_id = 'nb5_p_doi'", [chuCu]);
    const g4 = gia();
    await chayThu(c, g4.fn, thuMuc, "cb-4");
    assert.equal((await nap(c, { tep: join(thuMuc, "cb-4", "ket-qua.jsonl"), that: true, gd: GD })).nap, 1);
    assert.notEqual((await c.query("SELECT reason FROM enrichment_batch_eligibility('bathrooms') WHERE proposal_id = $1", [id.doi])).rows[0].reason, "bai-doi-chu");
  });
});

test("NB5-AC-1 số đo trên bài người ghi «không nêu»: 3 trên 38, bài không có thẻ vẫn đếm và không vào bảng nạp", async () => {
  const { nap } = (await import(pathToFileURL(join(GOC, NAP)).href)) as ModNap;
  await withTx(async (c) => {
    await dung(c);
    await c.query("DELETE FROM eval_labels WHERE field = 'bathrooms'");
    const nhan = async (ma: string, luu: string, k: { khongNeu?: boolean; lat?: string; cu?: string | null; gio?: string } = {}) => {
      const { khongNeu = true, lat = "s03-theo-nhom", cu = "2", gio = "2026-11-20T00:00:00Z" } = k;
      const { rows: [i] } = await c.query(
        "INSERT INTO eval_label_items (lat, source_code, ref_id, text_hash, split, seed) VALUES ($2, 'S03', $1, $1, 'test', 'nb5') ON CONFLICT (lat, ref_id) DO UPDATE SET seed = 'nb5' RETURNING item_id", [`nb5_p_${ma}`, lat]);
      await c.query(
        `INSERT INTO silver_labels (source_code, post_id, text_hash, model, prompt_version, listing_intent, probabilities, json_ok, run_id, labeled_at)
         VALUES ('S03', $1, $1, 'nb5', 'dg3-s03-v3', 'offer', jsonb_build_object('o', jsonb_build_object('bathrooms', jsonb_build_object('v', $2::text))), true, 'nb5', $3)`,
        [`nb5_p_${ma}`, cu, gio]);
      await c.query(
        `INSERT INTO eval_labels (item_id, labeler_id, field, value, not_stated, saved_by, reviewed_at, reviewed_by, autonomy_level) VALUES ($1, $2, 'bathrooms', $3, $4, $5, now(), 'u1', 0)`,
        [i.item_id, `nb5-${luu}`, khongNeu ? null : "2", khongNeu, luu]);
    };
    // 40 bài: 2 lời đọc lỗi, 4 hai số khác nhau, 3 cùng một số, 31 cùng bỏ trống. Năm bài cuối không còn thẻ, bài 40 chưa từng có đề xuất số WC.
    for (let i = 1; i <= 40; i++) {
      const chu = i <= 2 ? `bài ${i} có 2WC LOI` : i <= 6 ? `bài ${i} có 2WC LECH` : i <= 9 ? `bài ${i} có 2WC chung` : `bài ${i} thoáng mát`;
      await tin(c, `k${i}`, chu, [i === 40 ? ["bedrooms", "3"] : ["bathrooms", "2"]], i <= 35);
      await nhan(`k${i}`, ["human", "unknown", "machine"][i % 3]!, { lat: ["s03-theo-nhom", "hai-khu-ghep-b", "hai-khu-ghep-c"][i % 3]! });
    }
    // Không thuộc tập: người có ghi số, lời nhắc cũ không điền số, lát khác, lời nhắc cũ chỉ điền sau giờ đo 24/11.
    for (const [ma, k] of [["co-so", { khongNeu: false }], ["cu-trong", { cu: null }], ["lat-khac", { lat: "s03-cuon-chieu" }], ["doc-sau", { gio: "2026-11-25T00:00:00Z" }]] as const) {
      await tin(c, ma, `bài ${ma} 2WC`, [["bathrooms", "2"]], false);
      await nhan(ma, "human", k);
    }

    const thuMuc = tam(), g = gia(), pham = {
      chiO: ["bathrooms"] as const, khongNeu: "bathrooms" as const, khoaTap: bamTap(Array.from({ length: 40 }, (_, i) => ({ post_id: `nb5_p_k${i + 1}` }))),
    };
    // Tập lệch khoá thì dừng trước khi gọi model, ở cả lượt đếm lẫn lượt đọc; vắng khoá là đòi đúng tập 24/11.
    for (const khoaTap of [bamTap([{ post_id: "nb5_p_k1" }]), undefined]) {
      await assert.rejects(dem({ truy: (s, a) => c.query(s, a as unknown[]), cauHinh: CAU, thuMuc, ...pham, khoaTap }), /tập bài đo «không nêu» đã đổi: 40 bài/);
      await assert.rejects(chayThu(c, g.fn, thuMuc, "cb-0", { ...pham, khoaTap }), /tập bài đo «không nêu» đã đổi/);
    }
    assert.equal(g.goi.length, 0, "tập lệch mà vẫn gọi model");
    assert.deepEqual(await dem({ truy: (s, a) => c.query(s, a as unknown[]), cauHinh: CAU, thuMuc, ...pham }).then((d) => [d.the, d.bai_khong_neu, d.loi_goi]), [35, 40, 80], "bài vừa là thẻ vừa là bài đo chỉ gọi một lần");
    // Lượt dừng giữa chừng vì trần rồi chạy lại: không cặp nào đã đọc bị gọi lại.
    const dung1 = await chayThu(c, g.fn, thuMuc, "cb-a", { ...pham, tranUsd: 0.005 });
    assert.ok(dung1.dung_vi_tran && g.goi.length > 5 && g.goi.length < 80, `lượt đầu phải dừng giữa chừng, đã gọi ${g.goi.length}`);
    await chayThu(c, g.fn, thuMuc, "cb-b", pham);
    const lap = g.goi.filter((x, i) => g.goi.indexOf(x) !== i && !x.includes("LOI"));
    assert.deepEqual(lap, [], "gọi lại cặp đã đọc");
    const doc = (t: string) => readFileSync(join(thuMuc, "cb-b", t), "utf8");
    const KV = { field: "bathrooms", run_id: "cb-b", prompt_version: "cb-v1", read: 38, wrong: 3, failed: 2 };
    assert.deepEqual(JSON.parse(doc("so-do-khong-neu.json")), KV);
    assert.equal(doc("khong-neu.jsonl").trim().split("\n").length, 40);

    // Tính lại từ chính các lần đọc của lượt, bằng bản thật và ba bản sửa sai.
    type ModKn = typeof import("../src/enrich/cham-bong/khong-neu.js");
    const cap = doc("khong-neu.jsonl").trim().split("\n").map((l) => JSON.parse(l) as { v: (string | null)[]; post_id: string })
      .map((x) => x.v.map((v, i) => (i === 1 && /_k[12]$/.test(x.post_id) ? undefined : { v, ly_do: null, trich: "", can_cu: "" })));
    const so = (m: ModKn) => assert.deepEqual(m.soDoKhongNeu(cap, { field: "bathrooms", run_id: "cb-b", prompt_version: "cb-v1" }), KV, "số đo lệch");
    so(await import("../src/enrich/cham-bong/khong-neu.js"));
    for (const [tu, thanh] of [["a.v !== null && b.v !== null && khoaGiaTri(a.v) === khoaGiaTri(b.v)", "a.v !== null"], ["read: du.length", "read: cap.length"]]) {
      await assert.rejects(async () => so(await chep<ModKn>(KN, tu, thanh)), /số đo lệch/, tu);
    }
    // Bài đo không vào bảng nạp: 33 đề xuất của thẻ đọc đủ, 2 thiếu lần đọc, không dòng nào của năm bài không thẻ.
    assert.deepEqual(await nap(c, { tep: join(thuMuc, "cb-b", "ket-qua.jsonl"), that: true, gd: GD }), { tong: 35, nap: 33, daCo: 0, bo: { "thieu-lan-doc": 2, "da-quyet": 0, "bai-doi-chu": 0 }, dongHong: 0 });
  });
});
