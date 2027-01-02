// NB5 chap-thuan-lo-bo-sung-tin, phần SQL của migration 195: điều kiện vào lô (E2), chấp thuận (E6), rút (E8).
// Chạy qua `bash _acceptance/chap-thuan-lo-bo-sung-tin/rang/do.sh AC-n`: DB trắng dựng từ db/migrations trên cụm dùng một lần. Chữ bài là bịa, kỳ vọng
// viết tay. Chiều đỏ: thay đúng một chỗ trong thân hàm, trong một giao dịch lùi ngay sau đó; phép so của ca phải đỏ.
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import path from "node:path"
import { after, test } from "node:test"
import { pathToFileURL } from "node:url"
import pg from "pg"

const GOC = path.join(import.meta.dirname, "../..")
const MIG = readFileSync(path.join(GOC, "db/migrations/195_lo_bo_sung_tin.sql"), "utf8")
const MIG_RUT = readFileSync(path.join(GOC, "db/migrations/198_rut_lo_du_can_va_tin_chung.sql"), "utf8")
const LUI = readFileSync(path.join(GOC, "db/migrations/lui/lui-195.sql"), "utf8")
const MIG_129 = readFileSync(path.join(GOC, "db/migrations/129_ghi_tam_lo.sql"), "utf8")
type Khung = { dungMau: () => Promise<void>; dbCa: () => Promise<pg.Client>; donHet: () => Promise<void> }
type C = pg.Client

let khung: Promise<Khung> | null = null
const layKhung = () => (khung ??= (async () => {
  const k = (await import(pathToFileURL(path.join(GOC, "pipeline/scripts/gia-tot-du-an-fixture.itest.mjs")).href)) as Khung
  await k.dungMau()
  return k
})())
after(async () => { if (khung) await (await khung.catch(() => null))?.donHet() })

/** DB trắng cho một ca; `than063`: nạp lại thân apply/revert của 063 (bản máy thu đang chạy) rồi phần vá 129. */
async function dbMoi(than063 = false): Promise<C> {
  const c = await (await layKhung()).dbCa()
  await c.query("INSERT INTO ops_audit (actor, action, detail) VALUES ('test:nb5', 'phat-bieu:cat-chuyen', '{}')")
  await c.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('nb5-snap', 'vn', 'nb5-thu', '{}')")
  if (than063) {
    const { HAM_063 } = (await import(pathToFileURL(path.join(GOC, "pipeline/lib/nap-045.mjs")).href)) as { HAM_063: string }
    await c.query(HAM_063)
    await c.query(MIG_129)
  }
  return c
}
const than = async (c: C, chuKy: string) => String((await c.query("SELECT pg_get_functiondef($1::regprocedure) AS d", [chuKy])).rows[0].d)
/** Chạy `viec` trong giao dịch rồi lùi trọn. */
async function thu<T>(c: C, viec: () => Promise<T>): Promise<T> {
  await c.query("BEGIN")
  try { return await viec() } finally { await c.query("ROLLBACK") }
}
/** Thay một chỗ trong thân hàm (gọi trong `thu`). */
async function dotBien(c: C, chuKy: string, doi: [string, string][]) {
  let d = await than(c, chuKy)
  for (const [tu, thanh] of doi) {
    assert.equal(d.split(tu).length, 2, `đột biến phải áp đúng một chỗ ở ${chuKy}: ${tu}`)
    d = d.replace(tu, () => thanh)
  }
  await c.query(d)
}

// ---- gieo ----
type O = "property_type" | "bedrooms" | "bathrooms" | "street_raw" | "block_raw"
const chuBai = (p: string) => `Bài thử ${p}: bán căn 3 ngủ 2 vệ sinh`
const sha = (s: string) => createHash("sha256").update(s, "utf8").digest("hex")
/** Một tin S03 và các bài của nó; `co`: ô đã có giá trị, kèm phát biểu đỡ nó. */
async function tin(c: C, id: string, o: { bai?: string[]; co?: Partial<Record<O, string>>; nghi?: boolean } = {}) {
  const bai = o.bai ?? [`b-${id}`]
  for (const p of bai) {
    await c.query("INSERT INTO stg_zalo_posts (post_id, snapshot_id, group_name, text, posted_at, captured_at) VALUES ($1, 'nb5-snap', 'Nhóm thử', $2, now(), now()) ON CONFLICT DO NOTHING", [p, chuBai(p)])
  }
  await c.query(
    `INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, source, price_tier, post_ids, originating_system_key, retired_at)
     VALUES ($1, 'sale', now(), now(), 'S03', 'P1', $2, $3, CASE WHEN $4 THEN now() END)`, [id, bai, bai[0], o.nghi ?? false])
  for (const [f, v] of Object.entries(o.co ?? {})) await phatBieu(c, bai[0], f as O, v)
  await c.query("SELECT resolve_offer_fields(ARRAY[$1])", [id])
}
const phatBieu = (c: C, bai: string, f: O, v: string, hitl = false) => c.query(
  `INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, observed_at, changed_by) VALUES ('S03:' || $1, $2, $3, $4, $5, now(), $6)`,
  [bai, f, v, hitl ? "fact" : "observed", hitl ? "hitl" : "parser", hitl ? "hitl:nguoi-khac" : null])
type Doc = { kq?: "khop" | "bo_trong" | "lech_hai_lan" | "bac_dong_thuan"; ban?: string; luc?: string; giaTri?: string; chu?: string }
/** Một đề xuất; `doc`: các lần đọc của nó (mặc định một lần khớp, bản v1). */
async function deXuat(c: C, offer: string, f: O, v: string, o: { nguon?: "e1_rule" | "e2_llm"; doc?: Doc[]; status?: string; decided_by?: string; the?: number | null } = {}): Promise<number> {
  const { rows: [r] } = await c.query(
    `INSERT INTO enrichment_proposals (run_id, offer_id, field, value, value_key, source, route, status, decided_by, review_id, confidence, evidence)
     VALUES ('nb5', $1, $2, $3, lower($3), $4, 'review', $5, $6, $7, 0.9, '{"basis":"2 vệ sinh"}') RETURNING id`,
    [offer, f, v, o.nguon ?? "e2_llm", o.status ?? "queued", o.decided_by ?? null, o.the ?? null])
  const { rows: [b] } = await c.query(
    `SELECT s.text FROM sale_offer_records x JOIN stg_zalo_posts s ON s.post_id = ANY (x.post_ids) WHERE x.offer_id = $1 ORDER BY s.captured_at DESC NULLS LAST, s.post_id LIMIT 1`, [offer])
  for (const d of o.doc ?? [{}]) {
    await c.query(
      `INSERT INTO enrichment_shadow_reads (run_id, proposal_id, offer_id, field, proposed_value, outcome, quote, model_1, model_2, prompt_version, text_sha256, read_at)
       VALUES ('doc', $1, $2, $3, $4, $5, '2 vệ sinh', 'm1', 'm2', $6, $7, $8)`,
      [r.id, offer, f, d.giaTri ?? v, d.kq ?? "khop", d.ban ?? "v1", sha(d.chu ?? b.text), d.luc ?? "2027-01-01T00:00:00Z"])
  }
  return Number(r.id)
}
/** Dựng thẻ chờ từ các đề xuất chờ của tin, cùng khuôn syncReview. */
async function the(c: C, offer: string, them: { doi_chieu?: unknown[]; status?: string } = {}): Promise<number> {
  const { rows: [r] } = await c.query(
    `INSERT INTO review_queue (item_type, item_id, title, evidence) VALUES ('agent_output', 'enrich:' || $1, 'Bổ sung dữ liệu: ' || $1, $2) RETURNING id`,
    [offer, JSON.stringify({ offer_id: offer, text: "chữ bài thử", run_id: "nb5", ...(them.doi_chieu ? { doi_chieu: them.doi_chieu } : {}) })])
  await c.query("UPDATE enrichment_proposals SET review_id = $1 WHERE offer_id = $2 AND status = 'queued'", [r.id, offer])
  await c.query("SELECT enrichment_batch_refresh_card($1)", [r.id])
  if (them.status) await c.query("UPDATE review_queue SET status = $2, decided_by = 'u0', decided_at = now() WHERE id = $1", [r.id, them.status])
  return Number(r.id)
}
const can = async (c: C, tins: string[], co: { bathrooms?: number; bedrooms?: number; street?: string } = {}) => {
  const { rows: [p] } = await c.query("INSERT INTO properties (bathrooms, bedrooms, street) VALUES ($1, $2, $3) RETURNING id", [co.bathrooms ?? null, co.bedrooms ?? null, co.street ?? null])
  for (const t of tins) await c.query("INSERT INTO property_offers (property_id, offer_id) VALUES ($1, $2)", [p.id, t])
  return Number(p.id)
}
type Dong = { id: number; vong?: number | null; sai?: boolean; cai?: boolean; kq?: string; seed?: number; bai?: string[]; offer?: string; v?: string }
/** Một lô đã dựng sẵn. `chot`: verdict của vòng hiện tại, null là chưa chốt. */
async function lo(c: C, ma: string, f: O, dong: Dong[], o: { status?: string; chot?: "pass" | "again" | "returned" | null; vong?: number; chiMau?: boolean; ban?: string } = {}) {
  const status = o.status ?? "pending", chot = o.chot === undefined ? "pass" : o.chot
  await c.query(
    `INSERT INTO enrichment_batches (batch_id, field, prompt_version, status, round, sample_only, verdict, sample_size, seeded_count, opened_by, closed_by, closed_at, decided_by, decided_at, withdrawn_by, withdrawn_at, withdraw_reason_kind)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 75, 7, 'u1', CASE WHEN $7::text IS NOT NULL THEN 'u1' END, CASE WHEN $7::text IS NOT NULL THEN now() END,
             CASE WHEN $4::text <> 'pending' THEN 'u1' END, CASE WHEN $4::text <> 'pending' THEN now() END,
             CASE WHEN $4::text = 'withdrawn' THEN 'u1' END, CASE WHEN $4::text = 'withdrawn' THEN now() END, CASE WHEN $4::text = 'withdrawn' THEN 'wrong' END)`,
    [ma, f, o.ban ?? "v1", status, o.vong ?? 1, o.chiMau ?? false, chot])
  const n: Record<number, number> = {}
  for (const d of dong) {
    const vong = d.vong === undefined ? 1 : d.vong
    const so = vong === null ? null : (n[vong] = (n[vong] ?? 0) + 1)
    await c.query(
      `INSERT INTO enrichment_batch_rows (batch_id, proposal_id, offer_id, post_ids, value, is_seeded, round, n, seed_round, shown_value, flagged_by, flagged_at, result)
       SELECT $1, $2, coalesce($3, ep.offer_id, 'mat'), coalesce($4::text[], o.post_ids, '{}'), coalesce($5, ep.value), $6, $7, $8, $9, coalesce($5, ep.value), CASE WHEN $10 THEN 'u1' END, CASE WHEN $10 THEN now() END, $11
         FROM (SELECT 1) x LEFT JOIN enrichment_proposals ep ON ep.id = $2 LEFT JOIN sale_offer_records o ON o.offer_id = ep.offer_id`,
      [ma, d.id, d.offer ?? null, d.bai ?? null, d.v ?? null, d.cai ?? false, vong, so, d.seed ?? null, d.sai ?? false, d.kq ?? null])
  }
}
const vaoLo = async (c: C, f: O) => new Map((await c.query("SELECT proposal_id, reason, prompt_version, offer_id FROM enrichment_batch_eligibility($1)", [f])).rows
  .map((r) => [Number(r.proposal_id), r as { reason: string | null; prompt_version: string | null; offer_id: string }]))

// ---- E2 ----
const LY_DO = ["chua-doc", "bai-doi-chu", "bo-trong", "lech-hai-lan", "bac-dong-thuan", "tin-da-co-gia-tri", "tin-chung-bai-da-co-gia-tri", "gia-tri-khac-tren-the", "gia-tri-khac-tin-chung-bai",
  "tung-bi-danh-sai", "tung-o-lo-tra", "tung-o-lo-rut", "da-soat-khong-ghi"]
const HAI: Record<O, [string, string]> = { bathrooms: ["2", "3"], bedrooms: ["3", "2"], property_type: ["apartment", "house"], street_raw: ["Phố Thử Một", "Phố Thử Hai"], block_raw: ["A1", "B2"] }
/** Gieo mọi ca của một ô; trả kỳ vọng viết tay: mã đề xuất → lý do (rỗng là vào lô). */
async function gieoMaTran(c: C, f: O): Promise<Map<number, string | null>> {
  const [v, khac] = HAI[f], k = new Map<number, string | null>(), T = (x: string) => `${f}-${x}`, ma = (x: string) => T(x).replaceAll("_", "-")
  const mot = async (ten: string, lyDo: string | null, o: Parameters<typeof deXuat>[4] = {}, t: Parameters<typeof tin>[2] = {}) => {
    await tin(c, T(ten), t)
    const id = await deXuat(c, T(ten), f, v, o)
    k.set(id, lyDo)
    return id
  }
  await mot("moi", null)
  await mot("chua-doc", "chua-doc", { doc: [] })
  await mot("doi-gia-tri-sau-doc", "chua-doc", { doc: [{ giaTri: khac }] })
  await mot("doi-chu", "bai-doi-chu", { doc: [{ chu: "chữ cũ" }] })
  await mot("trong", "bo-trong", { doc: [{ kq: "bo_trong" }] })
  await mot("lech", "lech-hai-lan", { doc: [{ kq: "lech_hai_lan" }] })
  await mot("bac", "bac-dong-thuan", { doc: [{ kq: "bac_dong_thuan" }] })
  await mot("co-trung", "tin-da-co-gia-tri", {}, { co: { [f]: v } })
  await mot("co-khac", "tin-da-co-gia-tri", {}, { co: { [f]: khac } })
  await mot("doc-lai-khop", null, { doc: [{ kq: "lech_hai_lan", ban: "v1" }, { ban: "v2", luc: "2027-01-02T00:00:00Z" }] })
  await mot("doc-lai-lech", "lech-hai-lan", { doc: [{ ban: "v1" }, { kq: "lech_hai_lan", ban: "v2", luc: "2027-01-02T00:00:00Z" }] })
  // Tin chung bài đã có giá trị: tin kia còn rao, rồi tin kia đã nghỉ. Ghi thẳng cột: phát biểu theo bài sẽ làm cả hai tin cùng có.
  for (const nghi of [false, true]) {
    const id = await mot(`chung-co-${nghi}`, "tin-chung-bai-da-co-gia-tri", {}, { bai: [T(`bx${nghi}`), T(`by${nghi}`)] })
    await tin(c, T(`chu-${nghi}`), { bai: [T(`by${nghi}`)], nghi })
    await c.query(`UPDATE sale_offer_records SET ${f} = $2 WHERE offer_id = $1`, [T(`chu-${nghi}`), khac])
    assert.ok(id)
  }
  // Hai đề xuất trên cùng tin: khác giá trị thì cả hai ra; cùng giá trị khác nguồn thì cả hai vào.
  await mot("hai-khac", "gia-tri-khac-tren-the", { nguon: "e1_rule" })
  k.set(await deXuat(c, T("hai-khac"), f, khac), "gia-tri-khac-tren-the")
  await mot("hai-cung", null, { nguon: "e1_rule" })
  k.set(await deXuat(c, T("hai-cung"), f, v), null)
  // Hai tin chung bài khác giá trị; rồi hai tin không chung bài với nhau nhưng cùng chung với một tin thứ ba.
  await mot("chung-a", "gia-tri-khac-tin-chung-bai", {}, { bai: [T("bz")] })
  await tin(c, T("chung-b"), { bai: [T("bz"), T("bz2")] })
  k.set(await deXuat(c, T("chung-b"), f, khac), "gia-tri-khac-tin-chung-bai")
  await tin(c, T("cau-noi"), { bai: [T("n1"), T("n2")] })
  await mot("noi-a", "gia-tri-khac-tin-chung-bai", {}, { bai: [T("n1")] })
  await tin(c, T("noi-b"), { bai: [T("n2")] })
  k.set(await deXuat(c, T("noi-b"), f, khac), "gia-tri-khac-tin-chung-bai")
  // Lịch sử. Dòng bị đánh Sai mang mã đề xuất khác, chỉ trùng bài: đối soát đêm đã gộp đề xuất sang mã mới.
  await mot("sai-gop-ma", "tung-bi-danh-sai")
  const saiCaiId = await mot("sai-the-cai", null), saiMoId = await mot("sai-vong-dang-mo", null)
  const traId = await mot("o-lo-tra", "tung-o-lo-tra"), traCuId = await mot("o-lo-tra-ban-cu", null, { doc: [{ ban: "v1" }, { ban: "v2", luc: "2027-01-02T00:00:00Z" }] })
  const rutId = await mot("o-lo-rut", "tung-o-lo-rut")
  const conLaiId = await mot("soat-khong-ghi", "da-soat-khong-ghi"), nguonId = await mot("nguon-the-cai", "da-soat-khong-ghi"), chuaLenId = await mot("chua-len-man", null)
  await lo(c, ma("sai"), f, [{ id: 9_000_001, offer: "da-gop", bai: [`b-${T("sai-gop-ma")}`], v, sai: true }, { id: saiCaiId, cai: true, sai: true, v }], { status: "approved" })
  await lo(c, ma("mo"), f, [{ id: saiMoId, sai: true }], { chot: null, ban: "v-mo" })
  await lo(c, ma("tra"), f, [{ id: traId }, { id: traCuId }], { status: "returned", chot: "returned" })
  await lo(c, ma("rut"), f, [{ id: rutId }], { status: "withdrawn" })
  await lo(c, ma("ghi"), f, [{ id: conLaiId, kq: "left" }, { id: nguonId, vong: null, seed: 1, kq: "left" }, { id: chuaLenId, vong: null, kq: "skipped" }], { status: "approved" })
  // Người đã bác đúng giá trị ấy ở thẻ từng dòng, qua một tin chung bài nay đã nghỉ.
  await mot("nguoi-bac", "tung-bi-danh-sai", {}, { bai: [T("bb")] })
  await tin(c, T("nguoi-bac-cu"), { bai: [T("bb")], nghi: true })
  await deXuat(c, T("nguoi-bac-cu"), f, v, { status: "rejected", decided_by: "hitl:u9", doc: [] })
  // Đề xuất chờ của tin đã nghỉ: không thẻ nào hiện nó, nên không đếm.
  await tin(c, T("da-nghi"), { nghi: true })
  await deXuat(c, T("da-nghi"), f, v)
  return k
}
const soKhop = (thuc: Map<number, { reason: string | null }>, kv: Map<number, string | null>) =>
  [...new Set([...kv.keys(), ...thuc.keys()])].filter((id) => !kv.has(id) || !thuc.has(id) || (thuc.get(id)!.reason ?? null) !== kv.get(id)).sort((a, b) => a - b)

test("NB5-AC-2 điều kiện vào lô: ma trận năm ô, mỗi đề xuất chờ đúng một chỗ", async () => {
  const c = await dbMoi()
  const kv = new Map<O, Map<number, string | null>>()
  for (const f of Object.keys(HAI) as O[]) kv.set(f, await gieoMaTran(c, f))
  for (const [f, k] of kv) {
    const thuc = await vaoLo(c, f)
    assert.deepEqual(Object.fromEntries([...thuc].map(([id, r]) => [id, r.reason])), Object.fromEntries(k), `tập vào lô của ô ${f} lệch tập tính tay`)
    assert.deepEqual(new Set(k.values()), new Set([null, ...LY_DO]), `ma trận ô ${f} phải có đủ mọi lý do`)
    const { rows: [d] } = await c.query("SELECT count(*)::int AS n FROM enrichment_proposals p WHERE p.status = 'queued' AND p.field = $1 AND p.offer_id IN (SELECT offer_id FROM sale_offer_records WHERE retired_at IS NULL)", [f])
    assert.equal(thuc.size, d.n, "tổng số dòng lệch câu đếm độc lập")
    // Đối chiếu «chung bài» với hàm đang dùng ở đường ghi: dòng vào lô thì không tin chung chủ thể nào có giá trị.
    for (const [, r] of [...thuc].filter(([, x]) => x.reason === null)) {
      const { rows: [s] } = await c.query(
        `SELECT count(*)::int AS n FROM sale_offer_records o WHERE nullif(o.${f}::text, 'unknown') IS NOT NULL AND o.offer_id = ANY (offers_chung_chu_the(
           (SELECT offer_subject_keys(x.source, x.originating_system_key, x.post_ids) FROM sale_offer_records x WHERE x.offer_id = $1)))`, [r.offer_id])
      assert.equal(s.n, 0, `${r.offer_id} vào lô dù tin chung bài đã có giá trị`)
    }
  }
  // Chiều đỏ: bỏ từng điều kiện một, phép so phải đỏ đúng ở dòng mang lý do ấy.
  const k = kv.get("bathrooms")!
  const ham = "enrichment_batch_eligibility(text)"
  for (const lyDo of LY_DO) {
    const dong = (await than(c, ham)).split("\n").find((l) => l.includes(`THEN '${lyDo}'`))!
    const bo = dong.replace(/WHEN .* THEN '/, "WHEN false THEN '")
    const lech = await thu(c, async () => { await dotBien(c, ham, [[dong, bo]]); return soKhop(await vaoLo(c, "bathrooms"), k) })
    assert.deepEqual(lech.filter((id) => k.get(id) === lyDo), lech, `bỏ «${lyDo}» làm lệch cả dòng khác`)
    assert.ok(lech.length > 0, `bỏ điều kiện «${lyDo}» mà phép so vẫn xanh`)
  }
  for (const [ten, tu, thanh] of [
    ["dấu của vòng đang mở", "(r.round < b.round OR b.closed_at IS NOT NULL)", "true"],
    ["thẻ cài", "AND NOT r.is_seeded", ""],
    ["phiên bản của lô trả", "b.status = 'returned' AND b.prompt_version = rd.prompt_version", "b.status = 'returned'"],
    ["tin thứ ba", "ON b.other = a.other AND", "ON b.other = a.offer_id AND"],
    ["tin đã nghỉ", "JOIN sale_offers o ON", "JOIN sale_offer_records o ON"],
  ]) {
    const lech = await thu(c, async () => { await dotBien(c, ham, [[tu, thanh]]); return soKhop(await vaoLo(c, "bathrooms"), k) })
    assert.ok(lech.length > 0, `đổi «${ten}» mà phép so vẫn xanh`)
  }
})

test("NB5-AC-2 migration áp lại được, tệp lùi bỏ đúng phần của 195", async () => {
  const c = await dbMoi()
  await tin(c, "l1"); await deXuat(c, "l1", "bathrooms", "2"); await the(c, "l1")
  const bam = async () => (await c.query("SELECT md5(coalesce(string_agg(t::text, '|' ORDER BY t.id), '')) AS a, (SELECT md5(coalesce(string_agg(q::text, '|' ORDER BY q.id), '')) FROM review_queue q) AS b FROM enrichment_proposals t")).rows[0]
  const truoc = await bam()
  await c.query(MIG); await c.query(MIG_RUT); await c.query(MIG); await c.query(MIG_RUT)
  assert.equal((await c.query("SELECT count(*)::int AS n FROM enrichment_shadow_reads")).rows[0].n, 1, "áp lại không được mất dữ liệu")
  await lo(c, "lo-cho", "bathrooms", [], { chot: null })
  await assert.rejects(c.query(LUI), /còn 1 lô/, "lùi khi còn lô chờ phải dừng")
  await c.query("ROLLBACK")
  await c.query("DELETE FROM enrichment_batches")
  await c.query(LUI); await c.query(LUI)
  const { rows: [r] } = await c.query(
    `SELECT (SELECT count(*)::int FROM pg_class WHERE relname IN ('enrichment_shadow_reads', 'enrichment_batches', 'enrichment_batch_rows')) AS bang,
            (SELECT count(*)::int FROM pg_proc WHERE proname IN ('enrichment_batch_eligibility', 'enrichment_batch_refresh_card', 'enrichment_batch_shared_offers', 'approve_enrichment_batch', 'withdraw_enrichment_batch')) AS ham,
            (SELECT count(*)::int FROM pg_proc WHERE proname IN ('apply_enrichment', 'revert_enrichment')) AS cu`)
  assert.deepEqual(r, { bang: 0, ham: 0, cu: 2 })
  assert.deepEqual(await bam(), truoc, "lùi làm đổi đề xuất hay thẻ")
})

// ---- E6 ----
const nhan = (p: Promise<pg.QueryResult>) => p.then((r) => r.rows[0].kq as Record<string, unknown>)
const duyet = (c: C, ma: string, u = "u1") => nhan(c.query("SELECT approve_enrichment_batch($1, $2) AS kq", [ma, u]))
const rut = (c: C, ma: string, kind = "wrong", note = "thử rút") => nhan(c.query("SELECT withdraw_enrichment_batch($1, 'u2', $2, $3) AS kq", [ma, kind, note]))
const deXuatDong = async (c: C, ids: number[]) => new Map((await c.query("SELECT * FROM enrichment_proposals WHERE id = ANY ($1)", [ids])).rows.map((r) => [Number(r.id), r]))
const phatBieuCua = async (c: C, id: number) => (await c.query("SELECT method, evidence_tier, value FROM field_assertions WHERE retracted_at IS NULL AND evidence ->> 'proposal_id' = $1", [String(id)])).rows
const wc = async (c: C, offer: string) => (await c.query("SELECT bathrooms FROM sale_offer_records WHERE offer_id = $1", [offer])).rows[0].bathrooms as number | null
/** Trạng thái nhìn thấy của tin, căn, đề xuất, thẻ. */
const anh = async (c: C) => (await c.query(
  `SELECT (SELECT jsonb_object_agg(offer_id, jsonb_build_array(property_type, bedrooms, bathrooms, street_raw, block_raw, field_provenance)) FROM sale_offer_records) AS tin,
          (SELECT jsonb_object_agg(id, jsonb_build_array(bedrooms, bathrooms, street)) FROM properties) AS can,
          (SELECT jsonb_object_agg(id, to_jsonb(p)) FROM enrichment_proposals p) AS de_xuat,
          (SELECT jsonb_object_agg(id, to_jsonb(q)) FROM review_queue q) AS the`)).rows[0]

/** Lô 100: 75 dòng lên màn (0–74), dòng 3 và 7 bị đánh Sai, 25 dòng ngoài mẫu. Trả mã đề xuất theo thứ tự. */
async function gieoLo100(c: C) {
  const ids: number[] = []
  for (let i = 0; i < 100; i++) {
    const bai = i === 86 || i === 87 ? ["b-chung"] : undefined // hai tin chung một bài, cùng trong lô
    await tin(c, `t${i}`, { bai })
    ids.push(await deXuat(c, `t${i}`, "bathrooms", "2", { nguon: i % 2 ? "e1_rule" : "e2_llm", decided_by: i === 85 ? "hitl:nguoi-cu" : undefined }))
  }
  await deXuat(c, "t40", "bedrooms", "2", { nguon: "e1_rule" }); await deXuat(c, "t40", "bedrooms", "3"); await deXuat(c, "t40", "street_raw", "Phố Thử Một")
  const thes: number[] = []
  for (let i = 0; i < 100; i++) thes.push(await the(c, `t${i}`, i === 41 ? { doi_chieu: [{ loai: "gia" }] } : i === 42 ? { status: "deferred" } : {}))
  await lo(c, "lo-100", "bathrooms", [...ids.map((id, i) => ({ id, vong: i < 75 ? 1 : null, sai: i === 3 || i === 7, seed: i === 95 ? 1 : undefined })), { id: ids[95], cai: true, sai: true, v: "4" }])
  return { ids, thes }
}
/** Năm đề xuất đổi giữa lúc soát và lúc chấp thuận. */
async function doiGiuaChung(c: C, ids: number[], thes: number[]) {
  await c.query("UPDATE enrichment_proposals SET status = 'rejected', decided_by = 'hitl:u9' WHERE id = $1", [ids[10]])
  await c.query("UPDATE review_queue SET status = 'rejected', decided_by = 'u9', decided_at = now() WHERE id = $1", [thes[10]])
  await phatBieu(c, "b-t20", "bathrooms", "1"); await c.query("SELECT resolve_offer_fields(ARRAY['t20'])")
  await c.query("UPDATE enrichment_proposals SET status = 'superseded' WHERE id = $1", [ids[30]])
  await c.query("UPDATE stg_zalo_posts SET text = text || ' đã sửa' WHERE post_id = 'b-t80'")
  await deXuat(c, "t90", "bathrooms", "5", { nguon: "e1_rule" })
}
const BO_QUA: [number, string][] = [[10, "da-quyet"], [20, "tin-da-co-gia-tri"], [30, "da-quyet"], [80, "bai-doi-chu"], [90, "gia-tri-khac-tren-the"]]

/** Phép so của E6, dùng lại cho chiều đỏ: ném lỗi có tên khi sai. */
async function soE6(c: C, ids: number[], thes: number[], kq: Record<string, unknown>) {
  const dx = await deXuatDong(c, ids)
  for (const [i, id] of ids.entries()) {
    const pb = await phatBieuCua(c, id), boQua = BO_QUA.some(([j]) => j === i), sai = i === 3 || i === 7
    if (i === 80) assert.equal(pb.length, 0, "ghi giá trị của bài đã đổi")
    if (boQua || sai) { assert.equal(pb.length, 0, `dòng ${i} bị bỏ mà còn phát biểu sống`); continue }
    assert.equal(dx.get(id)!.status, "applied", `dòng ${i} phải được ghi`)
    if (i === 86 || i === 87) continue // chung bài: phát biểu của hai đề xuất đỡ cả hai tin, xét riêng bên dưới
    assert.equal(pb.length, 1, `dòng ${i} phải có đúng một phát biểu`)
    if (i < 75) assert.deepEqual([pb[0].method, pb[0].evidence_tier], ["hitl", "fact"], `dòng đã soát ${i} phải bậc người`)
    else assert.deepEqual([pb[0].method, pb[0].evidence_tier], [i % 2 ? "e1_rule" : "e2_llm", "observed"], "dòng ngoài mẫu mang bậc người")
  }
  assert.deepEqual(kq.skipped, BO_QUA.map(([i, reason]) => ({ proposal_id: ids[i], reason })))
  assert.deepEqual([kq.written_fact, kq.written_observed, kq.left_wrong, kq.left_unreviewed], [70, 23, 2, 0])
  for (const i of [3, 7]) assert.equal(dx.get(ids[i])!.status, "queued", "dòng sai phải còn chờ")
  for (const i of [86, 87]) assert.equal(await wc(c, `t${i}`), 2)
  assert.equal((await phatBieuCua(c, ids[86])).length + (await phatBieuCua(c, ids[87])).length >= 1, true)
  assert.equal(await wc(c, "t20"), 1, "tin đã có giá trị không được đổi")
  const q = new Map((await c.query("SELECT * FROM review_queue WHERE id = ANY ($1)", [thes])).rows.map((r) => [Number(r.id), r]))
  const t = (i: number) => q.get(thes[i])!
  assert.deepEqual([t(0).status, t(0).decided_by, t(0).decision_note], ["approved", "u1", "Chấp thuận theo lô lo-100"])
  assert.deepEqual([t(76).status, t(76).decided_by], ["approved", "lo:lo-100"])
  assert.equal(t(3).status, "pending")
  assert.deepEqual([t(40).status, t(40).title], ["pending", "Bổ sung dữ liệu: t40 (3 trường)"])
  assert.deepEqual(t(40).evidence.fields.map((x: { field: string; value: string; conflict?: boolean }) => [x.field, x.value, x.conflict ?? false]),
    [["bedrooms", "2", true], ["bedrooms", "3", true], ["street_raw", "Phố Thử Một", false]])
  assert.deepEqual([t(41).status, t(41).title, t(41).evidence.fields, t(41).evidence.doi_chieu], ["pending", "Bổ sung dữ liệu: t41 (1 trường)", [], [{ loai: "gia" }]])
  assert.deepEqual([t(42).status, t(42).decided_by], ["deferred", "u0"], "thẻ «Để sau» không bị đè quyết định")
  assert.equal(kq.cards_closed, 93 - 3, "đóng mọi thẻ của dòng đã ghi, trừ thẻ còn ô chờ, thẻ còn đối chiếu và thẻ để sau")
}

test("NB5-AC-6 chấp thuận lô 100: ghi 93, kê 5 lý do, đúng bậc, thẻ đúng phần còn chờ", async (ca) => {
  const c = await dbMoi()
  const { ids, thes } = await gieoLo100(c)
  await doiGiuaChung(c, ids, thes)
  const goc = await anh(c)

  // Lỗi giữa chừng: lùi trọn.
  await c.query(`CREATE FUNCTION nb5_loi() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.evidence ->> 'proposal_id' = '${ids[60]}' THEN RAISE EXCEPTION 'hong giua chung'; END IF; RETURN NEW; END $$`)
  await c.query("CREATE TRIGGER nb5_loi BEFORE INSERT ON field_assertions FOR EACH ROW EXECUTE FUNCTION nb5_loi()")
  await assert.rejects(duyet(c, "lo-100"), /hong giua chung/)
  assert.deepEqual(await anh(c), goc, "lỗi ở dòng 60 mà không lùi trọn")
  assert.equal((await c.query("SELECT status FROM enrichment_batches")).rows[0].status, "pending")
  await c.query("DROP TRIGGER nb5_loi ON field_assertions"); await c.query("DROP FUNCTION nb5_loi")
  const t0 = Date.now()
  await thu(c, () => duyet(c, "lo-100"))
  ca.diagnostic(`chấp thuận lô 100 mất ${Date.now() - t0} ms`)

  // Chiều đỏ.
  const ham = "approve_enrichment_batch(text,text)"
  await assert.rejects(thu(c, async () => {
    await dotBien(c, ham, [["r.result = 'model' ORDER BY proposal_id), 'lo:' || p_batch)".replace("r.", ""), "result = 'model' ORDER BY proposal_id), 'hitl:' || p_user)"]])
    await soE6(c, ids, thes, await duyet(c, "lo-100"))
  }), /dòng ngoài mẫu mang bậc người/)
  await assert.rejects(thu(c, async () => {
    await dotBien(c, ham, [["WHEN t.ly_do IS NOT NULL THEN 'skipped'", "WHEN t.ly_do <> 'bai-doi-chu' THEN 'skipped'"]])
    await soE6(c, ids, thes, await duyet(c, "lo-100"))
  }), /ghi giá trị của bài đã đổi/)
  await assert.rejects(thu(c, async () => {
    await dotBien(c, ham, [["UPDATE enrichment_proposals SET decided_by = NULL WHERE id IN", "UPDATE enrichment_proposals SET decided_by = decided_by WHERE id IN"]])
    await soE6(c, ids, thes, await duyet(c, "lo-100"))
  }), /dòng ngoài mẫu mang bậc người/)

  // Hai người chấp thuận cùng lúc: một người ghi, người kia bị từ chối.
  const db = String((await c.query("SELECT current_database() AS d")).rows[0].d)
  const { MAY_CHU } = (await import(pathToFileURL(path.join(GOC, "pipeline/scripts/db-thu-dbv.mjs")).href)) as { MAY_CHU: string }
  const c2 = new pg.Client({ connectionString: `${MAY_CHU}/${db}` })
  await c2.connect()
  const hai = await Promise.allSettled([duyet(c, "lo-100"), duyet(c2, "lo-100")])
  await c2.end()
  const xong = hai.filter((x) => x.status === "fulfilled"), hong = hai.filter((x) => x.status === "rejected")
  assert.deepEqual([xong.length, hong.length], [1, 1], "phải đúng một lượt ghi")
  assert.match(String((hong[0] as PromiseRejectedResult).reason), /chưa đạt hay đã quyết/)
  await soE6(c, ids, thes, (xong[0] as PromiseFulfilledResult<Record<string, unknown>>).value)
  const { rows: [d] } = await c.query("SELECT count(*)::int AS n, count(*) FILTER (WHERE evidence ->> 'proposal_id' IS NOT NULL)::int AS dx FROM field_assertions WHERE field = 'bathrooms' AND retracted_at IS NULL")
  assert.deepEqual(d, { n: 93 + 1, dx: 93 }, "mỗi đề xuất đã ghi một phát biểu, cộng giá trị có sẵn của t20")
})

test("NB5-AC-6 lô chưa đạt bị từ chối, giá trị không lên tin thì không để lại dấu", async () => {
  const c = await dbMoi()
  await tin(c, "a"); const a = await deXuat(c, "a", "bathrooms", "2"); await the(c, "a")
  const goc = await anh(c)
  for (const [ma, chot] of [["lo-again", "again"], ["lo-mo", null]] as const) {
    await lo(c, ma, "bathrooms", [{ id: a }], { chot })
    await assert.rejects(duyet(c, ma), /chưa đạt hay đã quyết/)
    await c.query("DELETE FROM enrichment_batch_rows"); await c.query("DELETE FROM enrichment_batches")
  }
  await assert.rejects(duyet(c, "khong-co"), /không có lô/)
  // Giữa lúc xét và lúc phân xử tin nhận giá trị khác: giả bằng trigger chèn phát biểu người ngay trước phát biểu của lô.
  await lo(c, "lo-hong", "bathrooms", [{ id: a, vong: null }])
  await c.query(`CREATE FUNCTION nb5_chen() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.evidence ? 'proposal_id' THEN
    INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, observed_at, changed_by) VALUES (NEW.subject_key, NEW.field, '9', 'fact', 'hitl', now(), 'hitl:x'); END IF; RETURN NEW; END $$`)
  await c.query("CREATE TRIGGER nb5_chen BEFORE INSERT ON field_assertions FOR EACH ROW EXECUTE FUNCTION nb5_chen()")
  const kq = await duyet(c, "lo-hong")
  assert.deepEqual([kq.written_fact, kq.written_observed, kq.skipped], [0, 0, [{ proposal_id: a, reason: "tin-giu-gia-tri-khac" }]])
  assert.equal((await phatBieuCua(c, a)).length, 0)
  const sau = await anh(c)
  assert.deepEqual([sau.de_xuat, sau.the], [goc.de_xuat, goc.the], "dòng không ghi được phải còn nguyên như trước")
})

test("NB5-AC-6 vòng hai: dòng vòng một không bao giờ mang bậc người, lô nhỏ chỉ ghi dòng vừa soát", async () => {
  for (const chiMau of [false, true]) {
    const c = await dbMoi(), ids: number[] = []
    for (let i = 0; i < 12; i++) { await tin(c, `v${i}`); ids.push(await deXuat(c, `v${i}`, "bathrooms", "2")); await the(c, `v${i}`) }
    // 0–3 lên màn ở vòng một (0 bị đánh Sai), 4–7 ở vòng hai (4 bị đánh Sai), 8–11 chưa lên màn.
    await lo(c, "lo-v2", "bathrooms", ids.map((id, i) => ({ id, vong: i < 4 ? 1 : i < 8 ? 2 : null, sai: i === 0 || i === 4 })), { vong: 2, chiMau })
    const kq = await duyet(c, "lo-v2")
    assert.deepEqual([kq.written_fact, kq.written_observed, kq.left_wrong, kq.left_unreviewed], chiMau ? [3, 0, 2, 7] : [3, 7, 2, 0])
    for (const [i, id] of ids.entries()) {
      const bac = (await phatBieuCua(c, id)).map((x) => x.method)
      assert.deepEqual(bac, i === 0 || i === 4 ? [] : i > 4 && i < 8 ? ["hitl"] : chiMau ? [] : ["e2_llm"], `dòng ${i}, chiMau=${chiMau}`)
    }
    if (chiMau) {
      // Lô chỉ ghi dòng vừa soát: mọi dòng còn lại, kể cả dòng chưa lên màn, không vào lô mới khi chưa đọc lại (E5).
      const sau = await vaoLo(c, "bathrooms")
      assert.deepEqual([0, 1, 2, 3, 4, 8, 11].map((i) => sau.get(ids[i])?.reason ?? null),
        ["tung-bi-danh-sai", "da-soat-khong-ghi", "da-soat-khong-ghi", "da-soat-khong-ghi", "tung-bi-danh-sai", "da-soat-khong-ghi", "da-soat-khong-ghi"])
    }
  }
})

// ---- E8 ----
/** Lô nhỏ có đủ hình của E8. Trả mã đề xuất, thẻ, căn theo tên. */
async function gieoE8(c: C) {
  const id: Record<string, number> = {}, q: Record<string, number> = {}, p: Record<string, number> = {}
  const mot = async (t: string, o: Parameters<typeof deXuat>[4] = {}, tinO: Parameters<typeof tin>[2] = {}, theO: Parameters<typeof the>[2] = {}) => {
    await tin(c, t, tinO)
    id[t] = await deXuat(c, t, "bathrooms", "2", o)
    if (t === "ba-o") { await deXuat(c, t, "bedrooms", "3"); await deXuat(c, t, "street_raw", "Phố Thử Một") }
    if (t === "co-thay") id.thay = await deXuat(c, t, "bathrooms", "4", { nguon: "e1_rule", status: "superseded" })
    q[t] = await the(c, t, theO)
  }
  await mot("don"); p.don = await can(c, ["don"])
  await mot("can-co-san"); p["can-co-san"] = await can(c, ["can-co-san"], { bathrooms: 2, bedrooms: 7 })
  await mot("chung-1", {}, { bai: ["bc"] }); await mot("chung-2", {}, { bai: ["bc"] }); p.chung = await can(c, ["chung-1", "chung-2"])
  await tin(c, "chung-ngoai", { bai: ["bc"] }); p["chung-ngoai"] = await can(c, ["chung-ngoai"])
  await mot("ba-o"); p["ba-o"] = await can(c, ["ba-o"])
  await mot("co-thay"); await mot("doi-chieu", {}, {}, { doi_chieu: [{ loai: "gia" }] }); await mot("de-sau", {}, {}, { status: "deferred" })
  await mot("dau-cu", { decided_by: "hitl:nguoi-cu" })
  await mot("them-o", {}, { co: { bedrooms: "4", street_raw: "Phố Thử Hai" } }); p["them-o"] = await can(c, ["them-o"]) // hàm ghi điền cả ba ô của căn
  const trong = new Set(["dau-cu", "chung-2", "don"])
  await lo(c, "lo-e8", "bathrooms", Object.keys(q).map((t) => ({ id: id[t], vong: trong.has(t) ? null : 1 })))
  return { id, q, p }
}

for (const b of [false, true]) test(`NB5-AC-8 rút lô trả đúng như trước, thân ${b ? "063" : "066"}`, async () => {
  const c = await dbMoi(b)
  const { id, q, p } = await gieoE8(c)
  const goc = await anh(c)
  const kq = await duyet(c, "lo-e8")
  assert.deepEqual(kq.skipped, [])
  const daGhi = await anh(c)
  assert.notDeepEqual(daGhi.tin, goc.tin)
  assert.deepEqual(daGhi.can[p["them-o"]], [4, 2, "Phố Thử Hai"], "hàm ghi điền cả ba ô của căn")

  // Chiều đỏ: gọi thẳng hàm hoàn tác. Cũng là mốc so: hàm rút làm một lần cho cả lô phải để lại tin và phát biểu sống đúng như hàm ấy.
  const song = async () => (await c.query("SELECT subject_key, field, value, method FROM field_assertions WHERE retracted_at IS NULL ORDER BY 1, 2, 3, 4")).rows
  let thang: { tin: unknown; song: unknown } | null = null
  await thu(c, async () => {
    await c.query("SELECT revert_enrichment(ARRAY(SELECT proposal_id FROM enrichment_batch_rows WHERE result IS NOT NULL ORDER BY 1), 'hitl:u2', 'thẳng')")
    const t = await anh(c)
    thang = { tin: t.tin, song: await song() }
    assert.throws(() => assert.deepEqual(t.de_xuat, goc.de_xuat, "đề xuất không về chờ"), /đề xuất không về chờ/)
    assert.throws(() => assert.deepEqual(t.can[p["can-co-san"]], goc.can[p["can-co-san"]], "căn mất giá trị vốn có"), /căn mất giá trị vốn có/)
  })

  const r = await rut(c, "lo-e8")
  assert.deepEqual([r.restored, r.kept, r.cards_rebuilt, r.already], [10, [], 0, false])
  const sau = await anh(c)
  assert.deepEqual({ tin: sau.tin, song: await song() }, thang, "rút lô khác hàm hoàn tác ở tin hay phát biểu")
  for (const k of ["tin", "can", "de_xuat", "the"]) assert.deepEqual(sau[k], goc[k], `rút lô mà ${k} khác trước khi chấp thuận`)
  const dem = async () => (await c.query("SELECT (SELECT count(*)::int FROM field_assertions) AS pb, (SELECT count(*)::int FROM ops_audit) AS nk")).rows[0]
  const truocLan2 = await dem(), lan2 = await rut(c, "lo-e8")
  assert.deepEqual([lan2.already, lan2.restored], [true, 0])
  assert.deepEqual([await anh(c), await dem()], [sau, truocLan2], "rút lần hai phải không đổi gì")
  assert.equal((await vaoLo(c, "bathrooms")).get(id.don)?.reason, "tung-o-lo-rut")
  // Duyệt lại từng thẻ sau khi rút: đúng bậc người.
  await c.query("SELECT apply_enrichment(ARRAY[$1::bigint], 'hitl:u3')", [id.don])
  assert.deepEqual((await phatBieuCua(c, id.don)).map((x) => [x.method, x.evidence_tier]), [["hitl", "fact"]])
  assert.ok(q.don)
})

test("NB5-AC-8 việc làm sau khi chấp thuận không bị đè", async () => {
  const c = await dbMoi()
  const { id, q, p } = await gieoE8(c)
  await duyet(c, "lo-e8")
  const theDong = async (i: number) => (await c.query("SELECT to_jsonb(r) AS r FROM review_queue r WHERE id = $1", [i])).rows[0].r
  const dx = async (i: number) => (await deXuatDong(c, [i])).get(i)!

  // Người sửa số của một tin.
  await thu(c, async () => {
    const moi = await deXuat(c, "don", "bathrooms", "6", { nguon: "e1_rule" })
    await c.query("SELECT apply_enrichment(ARRAY[$1::bigint], 'hitl:u9')", [moi])
    const r = await rut(c, "lo-e8")
    assert.deepEqual([r.restored, r.kept], [9, [{ proposal_id: id.don, reason: "nguoi-sua-sau" }]])
    assert.equal(await wc(c, "don"), 6, "số người sửa phải còn")
    assert.equal((await dx(id.don)).status, "applied")
  })
  // Người duyệt nốt hai ô còn lại của thẻ ba ô.
  await thu(c, async () => {
    await c.query("SELECT apply_enrichment(ARRAY(SELECT id FROM enrichment_proposals WHERE offer_id = 'ba-o' AND status = 'queued'), 'hitl:u9')")
    await c.query("UPDATE review_queue SET status = 'approved', decided_by = 'u9', decided_at = now() WHERE id = $1", [q["ba-o"]])
    const truoc = await theDong(q["ba-o"])
    const r = await rut(c, "lo-e8")
    assert.deepEqual([r.restored, r.cards_rebuilt], [10, 1])
    assert.deepEqual(await theDong(q["ba-o"]), truoc, "quyết định của người trên thẻ cũ phải còn")
    const moi = await theDong(Number((await dx(id["ba-o"])).review_id))
    assert.deepEqual([moi.status, moi.title, moi.evidence.fields.map((x: { proposal_id: number }) => x.proposal_id)], ["pending", "Bổ sung dữ liệu: ba-o (1 trường)", [id["ba-o"]]])
    const { rows: [o] } = await c.query("SELECT bedrooms, bathrooms, street_raw FROM sale_offer_records WHERE offer_id = 'ba-o'")
    assert.deepEqual(o, { bedrooms: 3, bathrooms: null, street_raw: "Phố Thử Một" })
  })
  // Lượt đêm thêm đối chiếu vào thẻ còn chờ.
  await thu(c, async () => {
    await c.query(`UPDATE review_queue SET evidence = evidence || '{"doi_chieu":[{"loai":"m2"}]}' WHERE id = $1`, [q["ba-o"]])
    await rut(c, "lo-e8")
    const t = await theDong(q["ba-o"])
    assert.deepEqual([t.status, t.evidence.doi_chieu, t.evidence.fields.length, t.title], ["pending", [{ loai: "m2" }], 3, "Bổ sung dữ liệu: ba-o (4 trường)"])
  })
  // Đã có thẻ chờ mới cho cùng tin.
  await thu(c, async () => {
    await deXuat(c, "don", "bedrooms", "3")
    const moi = await the(c, "don")
    const r = await rut(c, "lo-e8")
    assert.equal(r.cards_rebuilt, 1)
    assert.equal(Number((await dx(id.don)).review_id), moi)
    assert.equal((await theDong(moi)).evidence.fields.length, 2)
    assert.equal((await theDong(q.don)).status, "approved")
  })
  // Căn có thêm tin sống khác mang đúng số ấy, và ô khác của căn được điền sau đó.
  await thu(c, async () => {
    await tin(c, "them", { co: { bathrooms: "2" } })
    await c.query("INSERT INTO property_offers (property_id, offer_id) VALUES ($1, 'them')", [p.don])
    await c.query("UPDATE properties SET bedrooms = 5 WHERE id = $1", [p.don])
    await rut(c, "lo-e8")
    const { rows: [x] } = await c.query("SELECT bedrooms, bathrooms FROM properties WHERE id = $1", [p.don])
    assert.deepEqual(x, { bedrooms: 5, bathrooms: 2 })
  })
  // Căn mới gắn vào tin sau khi chấp thuận, lấy số từ tin: rút thì số ấy cũng đi; căn có tin khác mang số ấy thì giữ.
  await thu(c, async () => {
    const moi = await can(c, ["co-thay"], { bathrooms: 2, bedrooms: 3 })
    await tin(c, "kem", { co: { bathrooms: "2" } })
    const giu = await can(c, ["doi-chieu", "kem"], { bathrooms: 2 })
    await rut(c, "lo-e8")
    const { rows } = await c.query("SELECT id::int AS id, bedrooms, bathrooms FROM properties WHERE id = ANY ($1) ORDER BY id", [[moi, giu]])
    assert.deepEqual(rows, [{ id: moi, bedrooms: 3, bathrooms: null }, { id: giu, bedrooms: null, bathrooms: 2 }])
  })
  // Đối soát đêm gộp tin giữa chấp thuận và rút.
  await thu(c, async () => {
    await c.query("UPDATE sale_offer_records SET source = 'S06' WHERE offer_id LIKE 'chung%'") // ngoài lượt đối soát của S03
    await tin(c, "ke", { bai: ["b-don", "b-ke"] }); await tin(c, "ke-2", { bai: ["b-dau-cu", "b-ke-2"] })
    await deXuat(c, "ke-2", "bathrooms", "2", { status: "applied", doc: [] })
    const song = (await c.query("SELECT array_agg(offer_id) AS a FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL AND offer_id NOT IN ('don', 'dau-cu')")).rows[0].a
    await c.query("SELECT reconcile_stale_offers('S03', $1, 'may:doi-soat')", [song])
    await c.query("UPDATE sale_offer_records SET source = 'S03' WHERE offer_id LIKE 'chung%'")
    const r = await rut(c, "lo-e8")
    assert.deepEqual(r.kept, [{ proposal_id: id.don, reason: "da-chuyen-tin" }, { proposal_id: id["dau-cu"], reason: "da-gop" }])
    assert.equal(r.restored, 8)
  })
})

// Năm ca của bản soát độc lập 02/01. Cả hai thân hàm ghi, vì máy thu chạy 063 còn DB dựng mới chạy 066.
for (const b of [false, true]) test(`NB5-AC-8 rút lô không để sót số ở tin chung bài và căn, thân ${b ? "063" : "066"}`, async () => {
  const c = await dbMoi(b)
  const o3 = async (p: number) => { const { rows: [x] } = await c.query("SELECT bedrooms, bathrooms, street FROM properties WHERE id = $1", [p]); return [x.bedrooms, x.bathrooms, x.street] }
  const doiSoat = async (nghi: string[]) => {
    const { rows: [s] } = await c.query("SELECT array_agg(offer_id) AS a FROM sale_offer_records WHERE retired_at IS NULL AND offer_id <> ALL ($1)", [nghi])
    await c.query("SELECT reconcile_stale_offers('S03', $1, 'may:doi-soat')", [s.a])
  }
  const mot = async (t: string, o: Parameters<typeof tin>[2] = {}) => { await tin(c, t, o); const i = await deXuat(c, t, "bathrooms", "2"); await the(c, t); return i }

  const cac: [string, () => Promise<void>][] = []
  const ca = (ten: string, viec: () => Promise<void>) => cac.push([ten, viec])

  // Hai tin chung bài cùng trong lô, đêm gộp làm một: phát biểu của dòng đã gộp còn đỡ số, nên dòng kia cũng không trả sạch được.
  ca("đêm gộp hai tin chung bài", async () => {
    const x = await mot("gop-x", { bai: ["bx"] }), y = await mot("gop-y", { bai: ["by", "bx"] }), le = await mot("gop-le")
    await lo(c, "lo-1", "bathrooms", [x, y, le].map((i) => ({ id: i })))
    await duyet(c, "lo-1"); await doiSoat(["gop-x"])
    const r = await rut(c, "lo-1")
    assert.deepEqual([r.restored, new Set((r.kept as { reason: string }[]).map((k) => k.reason))], [1, new Set(["da-gop", "tin-chung-con-giu"])])
    assert.deepEqual([await wc(c, "gop-y"), await wc(c, "gop-le")], [2, null], "dòng giữ lại thì số còn và được liệt ra, dòng lẻ thì sạch")
  })
  // Căn của tin chung bài ngoài lô nhận số từ một lượt duyệt khác; và căn chỉ gắn vào tin ấy sau khi chấp thuận.
  for (const sau of [false, true]) ca(sau ? "căn gắn sau khi chấp thuận" : "căn gắn từ trước", async () => {
    const a = await mot("ca", { bai: ["bc2"] }); await tin(c, "cb", { bai: ["bc2"] })
    let q = sau ? 0 : await can(c, ["cb"])
    await lo(c, "lo-2", "bathrooms", [{ id: a }]); await duyet(c, "lo-2")
    if (sau) q = await can(c, ["cb"])
    await c.query("SELECT apply_enrichment(ARRAY[$1::bigint], 'hitl:u9')", [await deXuat(c, "cb", "street_raw", "Phố Thử Ba")])
    assert.deepEqual(await o3(q), [null, 2, "Phố Thử Ba"], "lượt duyệt khác điền cả số của lô")
    await rut(c, "lo-2")
    assert.deepEqual([await wc(c, "cb"), await o3(q)], [null, [null, null, "Phố Thử Ba"]], "không tin nào còn mang số thì căn cũng không")
  })
  // Đêm chuyển đề xuất và căn sang tin kế: ô khác của căn cũng được giữ.
  ca("đêm chuyển đề xuất và căn", async () => {
    const x = await mot("ch-x", { bai: ["bh1", "bh2"], co: { bedrooms: "4" } }), le = await mot("ch-le"), p = await can(c, ["ch-x"])
    await lo(c, "lo-3", "bathrooms", [{ id: x }, { id: le }]); await duyet(c, "lo-3")
    assert.deepEqual(await o3(p), [4, 2, null])
    await tin(c, "ch-y", { bai: ["bh2", "bh1"], co: { bedrooms: "4" } }); await doiSoat(["ch-x"])
    const r = await rut(c, "lo-3")
    assert.deepEqual([r.restored, r.kept, await o3(p)], [1, [{ proposal_id: x, reason: "da-chuyen-tin" }], [4, 2, null]])
  })
  // Ô khác của căn: tin sống khác còn mang đúng số thì giữ, không thì về như trước.
  for (const [pn, kv] of [["3", 3], ["5", null]] as const) ca(`ô khác của căn, tin khác mang ${pn}`, async () => {
    const a = await mot("ok-a", { co: { bedrooms: "3" } }), p = await can(c, ["ok-a"])
    await lo(c, "lo-4", "bathrooms", [{ id: a }]); await duyet(c, "lo-4")
    await tin(c, "ok-b", { co: { bedrooms: pn } }); await c.query("INSERT INTO property_offers (property_id, offer_id) VALUES ($1, 'ok-b')", [p])
    await rut(c, "lo-4")
    assert.deepEqual(await o3(p), [kv, null, null])
  })
  // Người duyệt một đề xuất khác cùng giá trị sau lô: số ấy là của người.
  ca("người duyệt đề xuất song sinh", async () => {
    const a = await mot("ss"); await lo(c, "lo-5", "bathrooms", [{ id: a }]); await duyet(c, "lo-5")
    const hai = await deXuat(c, "ss", "bathrooms", "2", { nguon: "e1_rule" })
    await c.query("SELECT apply_enrichment(ARRAY[$1::bigint], 'hitl:u9')", [hai])
    const r = await rut(c, "lo-5")
    assert.deepEqual([r.kept, await wc(c, "ss")], [[{ proposal_id: a, reason: "nguoi-sua-sau" }], 2])
  })

  for (const [, viec] of cac) await thu(c, viec)
  // Chiều đỏ: thân cũ của 195, trên thân ghi 063 (bản máy thu). Ca cuối của «ô khác» là ca giữ, xanh ở cả hai thân.
  if (!b) return
  await c.query(MIG)
  const xanh: string[] = []
  for (const [ten, viec] of cac) await thu(c, viec).then(() => xanh.push(ten), (e) => assert.equal(e.code, "ERR_ASSERTION", String(e)))
  assert.deepEqual(xanh, ["ô khác của căn, tin khác mang 5"], "thân cũ phải đỏ ở mọi ca còn lại")
})

test("NB5-AC-8 hai lô trên cùng một thẻ, rút lần lượt", async () => {
  const c = await dbMoi()
  await tin(c, "h")
  const w = await deXuat(c, "h", "bathrooms", "2"), n = await deXuat(c, "h", "bedrooms", "3")
  await the(c, "h")
  const goc = await anh(c)
  await lo(c, "lo-wc", "bathrooms", [{ id: w }]); await lo(c, "lo-pn", "bedrooms", [{ id: n }])
  await duyet(c, "lo-wc"); await duyet(c, "lo-pn")
  await rut(c, "lo-wc"); await rut(c, "lo-pn", "other", "")
  const sau = await anh(c)
  assert.deepEqual([sau.tin, sau.can], [goc.tin, goc.can])
  const { rows } = await c.query("SELECT id, evidence, title FROM review_queue WHERE item_id = 'enrich:h' AND status = 'pending'")
  assert.equal(rows.length, 1)
  assert.deepEqual([rows[0].title, rows[0].evidence.fields.map((x: { proposal_id: number }) => x.proposal_id)], ["Bổ sung dữ liệu: h (2 trường)", [w, n]])
  for (const d of (await deXuatDong(c, [w, n])).values()) assert.deepEqual([d.status, d.decided_by, d.review_id], ["queued", null, rows[0].id])
})
