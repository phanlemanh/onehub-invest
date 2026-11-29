// phieu-doc-lap.test.ts — NB13 `phieu-doc-lap-theo-gia-tri`, AC-1…AC-6. Ma trận ca VIẾT TAY ở đây: tệp này không đọc danh
// sách nhãn hay hàm chuẩn hoá của doc-lap.ts (AC-7 — probe quét import). Mỗi ca âm có đối chứng dương trên cùng lời nhắc; mọi
// thông điệp ghim mã NB13-AC-n để probe đột biến (_acceptance/phieu-doc-lap-theo-gia-tri/probes/dot-bien.mjs) đọc được.
import { test } from "node:test";
import assert from "node:assert/strict";
import type pg from "pg";

import { resolveContext, resetContextCache, type ContextResult } from "../src/agents/context-resolver.js";
import { buildEnrichInput, type EnrichResult } from "../src/agents/enrich-text.js";
import { xetDocLap } from "../src/enrich/ghi-tam/doc-lap.js";
import { runEnrich, type LlmFn, type ResolveFn } from "../src/enrich/run.js";
import { insertOffer, withTx } from "./helpers/db.js";

const ctx = (o: Partial<ContextResult> = {}): ContextResult => ({
  projectSlug: null, projectName: null, projectCandidates: [], propertyType: null,
  buildingHint: null, areaHint: null, matchedBy: "group_name", ...o,
});
const TIN = "Bán căn góc 2pn toà S7, sẵn sổ, giá thương lượng";
/** Lời nhắc thật của bộ dựng (bối cảnh có dự án và khu vực) cộng một dòng cấy ở cuối phần bối cảnh. */
const loiNhac = (cay?: string, tin = TIN) =>
  buildEnrichInput(tin, ctx({ projectName: "Vinhomes Ocean Park", areaHint: "Gia Lâm" })) + (cay ? `\n${cay}` : "");
const xet = (p: string | null | undefined, dapAn?: Parameters<typeof xetDocLap>[1]) => xetDocLap(p, dapAn);
const toa = (v: string, tin = TIN) => ({ tin, block_raw: [v] });
const loai = (vs: string[], tin = TIN) => ({ tin, property_type: vs });

// ---------- AC-1: mã toà ở phần ngoài chữ tin, dưới nhãn bất kỳ ----------
const NHAN_LA = ["- Gợi ý: S10", "- toà: S10", "S10"];
test("NB13-AC-1 mã toà luật ở bối cảnh dưới nhãn lạ thì không độc lập; bỏ giá trị thì độc lập", () => {
  for (const dong of NHAN_LA) {
    const r = xet(loiNhac(dong), toa("S10"));
    assert.deepEqual([r.docLap, r.lyDo], [false, "gia_tri:block_raw"], `NB13-AC-1 nhãn «${dong}»: mã toà ở bối cảnh lọt qua`);
    const sach = xet(loiNhac(dong.replace("S10", "")), toa("S10"));
    assert.equal(sach.docLap, true, `NB13-AC-1 đối chứng nhãn «${dong}»: bỏ giá trị mà vẫn bị chặn (${sach.lyDo})`);
  }
});

// ---------- AC-2: mã loại hoặc cụm luật ở phần ngoài chữ tin ----------
const LOAI_CAY: [string, string[]][] = [
  ["- Loại: apartment", ["apartment", "chung cư"]],
  ["- Ghi chú: chung cư cao cấp", ["apartment", "chung cư"]],
  ["- house", ["house", "nhà phố"]],
  ["- Hình thức: nhà phố", ["house", "nhà phố"]],
];
test("NB13-AC-2 mã loại hay cụm luật ở bối cảnh thì không độc lập; bỏ giá trị thì độc lập", () => {
  for (const [dong, ds] of LOAI_CAY) {
    const r = xet(loiNhac(dong), loai(ds));
    assert.deepEqual([r.docLap, r.lyDo], [false, "gia_tri:property_type"], `NB13-AC-2 dòng «${dong}»: loại hình ở bối cảnh lọt qua`);
    const sach = xet(loiNhac("- Ghi chú: giá tốt"), loai(ds));
    assert.equal(sach.docLap, true, `NB13-AC-2 đối chứng «${dong}»: lời nhắc sạch bị chặn (${sach.lyDo})`);
  }
});

// ---------- AC-3: giá trị chỉ trong chữ tin ----------
test("NB13-AC-3 giá trị luật chỉ nằm trong chữ tin thì độc lập (lời nhắc thật của bộ dựng)", () => {
  const tinCo = "Bán căn chung cư 2pn toà S7, sẵn sổ";
  const o: [string, Parameters<typeof xetDocLap>[1]][] = [
    ["toà", toa("S7", tinCo)],
    ["loại", loai(["apartment", "chung cư"], tinCo)],
    ["cả hai", { tin: tinCo, block_raw: ["S7"], property_type: ["apartment", "chung cư"] }],
  ];
  for (const [ten, dapAn] of o) {
    assert.equal(xet(buildEnrichInput(tinCo, ctx()), dapAn).docLap, true, `NB13-AC-3 ô ${ten} không bối cảnh: chữ tin bị tính là rò`);
    assert.equal(xet(loiNhac(undefined, tinCo), dapAn).docLap, true, `NB13-AC-3 ô ${ten} có bối cảnh dự án: chữ tin bị tính là rò`);
  }
});

// ---------- AC-4: biên chữ, hoa thường, Unicode ----------
test("NB13-AC-4 so nguyên chữ: mảnh của chữ dài hơn không tính; hoa thường và dạng Unicode vẫn tính", () => {
  assert.equal(xet(loiNhac("- Gần toà S70"), toa("S7")).docLap, true, "NB13-AC-4 S7 trong S70 bị tính là rò");
  assert.equal(xet(loiNhac("- ký hiệu ccc"), loai(["cc"])).docLap, true, "NB13-AC-4 cc trong ccc bị tính là rò");
  assert.equal(xet(loiNhac("- gợi ý s7"), toa("S7")).docLap, false, "NB13-AC-4 s7 viết thường lọt qua");
  assert.equal(xet(loiNhac("- toà S2.02 view hồ"), toa("S2.02")).docLap, false, "NB13-AC-4 S2.02 có chấm lọt qua");
  assert.equal(xet(loiNhac("- Chung Cư".normalize("NFD")), loai(["chung cư"])).docLap, false, "NB13-AC-4 «Chung Cư» dạng NFD lọt qua");
});

// ---------- AC-5: rỗng, vắng, không tách được, nhãn cũ ----------
test("NB13-AC-5 lời nhắc rỗng, vắng, không tách được, hay mang nhãn cũ thì không độc lập", () => {
  assert.deepEqual(xet("", toa("S7")), { docLap: false, lyDo: "rong" }, "NB13-AC-5 lời nhắc rỗng tính là độc lập");
  assert.deepEqual(xet(undefined, toa("S7")), { docLap: false, lyDo: "rong" }, "NB13-AC-5 lời nhắc vắng tính là độc lập");
  assert.deepEqual(xet(loiNhac(), toa("S7", "một chữ tin khác hẳn")), { docLap: false, lyDo: "khong-tach-duoc" },
    "NB13-AC-5 không tách được chữ tin mà tính là độc lập");
  for (const n of ["Loại hình từ nhóm", "Mã tòa phát hiện"]) {
    assert.equal(xet(loiNhac(`- ${n}: x`), toa("S99")).lyDo, "nhan", `NB13-AC-5 nhãn cũ «${n}» lọt qua`);
  }
  assert.equal(xet(loiNhac(), toa("S99")).docLap, true, "NB13-AC-5 đối chứng: lời nhắc thật bị chặn");
});

// ---------- AC-6: lượt làm giàu đêm, DB của riêng lượt ----------
let seq = 0;
async function tinDb(c: pg.Client, chu: string) {
  const id = `t_nb13_${process.pid}_${++seq}`;
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('t', 'test', 'S03', '{}')
                 ON CONFLICT (snapshot_id) DO NOTHING`);
  await c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, group_name) VALUES ($1, 't', $2, 'Nhóm thử NB13')`,
    [`p_${id}`, chu]);
  await insertOffer(c, { offer_id: id, post_ids: [`p_${id}`], property_type: "unknown", bedrooms: 2, block_raw: null });
  return id;
}
const kq = (o: Partial<EnrichResult>): EnrichResult => ({ confidence: 0.9, ...o });
const llmCay = (r: EnrichResult, cay?: string): LlmFn =>
  async (text, c) => ({ result: r, model: "gia-lap", tracePath: null, prompt: buildEnrichInput(text, c) + (cay ? `\n${cay}` : "") });
const deXuat = async (c: pg.Client, id: string, field: string) =>
  (await c.query(`SELECT * FROM enrichment_proposals WHERE offer_id = $1 AND field = $2 ORDER BY id`, [id, field])).rows;
const LBV = [{ slug: "gpk-lumiere-boulevard", name: "Lumiere Boulevard", aliases: ["lbv"] }];

test("NB13-AC-6 lượt đêm: lời nhắc cấy giá trị luật vào bối cảnh thì không ghi tạm; không cấy thì ghi tạm như NB10", async () => {
  await withTx(async (c) => {
    resetContextCache();
    const chu = "Chính chủ bán căn chung cư 2pn, sẵn sổ, giá tốt";
    const goc = await resolveContext("Nhóm thử NB13", chu); // typeBasis thật của luật E1, không viết tay
    assert.equal(goc.propertyType, "apartment", "NB13-AC-6 tiền đề: luật E1 phải đọc ra apartment");
    const resolveThat: ResolveFn = async () => goc;
    const resolveToa: ResolveFn = async () => ctx({ buildingHint: "LBV" });
    const [cayLoai, cayToa, sach] = [await tinDb(c, chu), await tinDb(c, "Bán căn 2pn view sông, sẵn sổ"), await tinDb(c, chu)];
    const runId = `enrich-nb13-e6-${seq}`;
    const chay = (ids: string[], llm: LlmFn, resolve: ResolveFn) =>
      runEnrich({ client: c, runId, dry: false, limit: 50, offerIds: ids, llm, resolve, buildings: LBV });
    await chay([cayLoai], llmCay(kq({ property_type: "apartment" }), "- Ghi chú: chung cư"), resolveThat);
    await chay([cayToa], llmCay(kq({ building: "LBV" }), "- Gợi ý: LBV"), resolveToa);
    await chay([sach], llmCay(kq({ property_type: "apartment" })), resolveThat);

    const [pl] = await deXuat(c, cayLoai, "property_type");
    assert.deepEqual([pl.status, pl.ghi_tam, pl.lo_id, pl.evidence.doc_lap, pl.evidence.doc_lap_ly_do],
      ["queued", false, null, false, "gia_tri:property_type"], `NB13-AC-6 cấy cụm luật: đề xuất ${pl.status}/${pl.evidence.doc_lap_ly_do}`);
    const [pt] = await deXuat(c, cayToa, "block_raw");
    assert.deepEqual([pt.status, pt.ghi_tam, pt.evidence.doc_lap, pt.evidence.doc_lap_ly_do],
      ["queued", false, false, "gia_tri:block_raw"], `NB13-AC-6 cấy mã toà: đề xuất ${pt.status}/${pt.evidence.doc_lap_ly_do}`);
    const [ps] = await deXuat(c, sach, "property_type");
    assert.deepEqual([ps.route, ps.status, ps.ghi_tam, ps.evidence.doc_lap, ps.evidence.doc_lap_ly_do],
      ["corroborated", "applied", true, true, "doc-lap"], `NB13-AC-6 đối chứng không cấy: đề xuất ${ps.route}/${ps.status}`);
    for (const p of [pl, pt, ps]) {
      assert.ok(!/chung cư|LBV|apartment/i.test(String(p.evidence.doc_lap_ly_do)), "NB13-AC-6 lý do mang giá trị đáp án");
    }
  });
});
