// judge-run.ts — A2/PL25: chấm cặp ghép căn và ghi đề xuất vào hàng duyệt (review_queue, item_type='entity_match').
// Tập chấm = cặp property_candidates 'needs_llm' ∪ thẻ entity_match đang chờ. Kết luận do LUẬT (`apNguong`); model chỉ
// viết lời giải thích. Mỗi lần chấm ghi model + trace của cuộc gọi vào evidence.cham (sổ ai_calls vẫn nhận dòng của nó).
// Cặp chưa có thẻ → sinh thẻ; thẻ đang chờ → cập nhật tại chỗ; thẻ người đã quyết → bỏ qua. KHÔNG tự quyết (status
// vẫn pending, người quyết ở /ops/review) và KHÔNG ghi property_candidates / sale_offers (luật 7).
// HD3: cặp có tin rời kho (khoá không còn trong sale_offers) → rút thẻ chờ sang deferred bởi máy, lý do «tin rời kho»,
// một dòng ops_audit mỗi thẻ; tin quay lại → trả thẻ máy đã rút về chờ rồi chấm lại (044: «gỡ khi tin quay lại»).
// Chạy: npx tsx scripts/judge-run.ts [--khong-llm]
import { realpathSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import type { LanguageModel } from "ai";
import { runAgent } from "../src/runtime/loop.js";
import { dungVoiTran, hetTranChung, laLoiTran } from "../src/runtime/tran-chung.js";
import { recordCallDb, tenLop, type AiCallRecord, type RecordCall } from "../src/runtime/ai-call-log.js";
import {
  PHIEN_BAN_NGUONG,
  apNguong,
  buildJudgeInput,
  judgeEntityAgent,
  lyDoChu,
  parseGiaiThich,
  type KetQuaLuat,
} from "../src/agents/judge-entity.js";
import { queryPair, type PairData } from "../src/tools/native.js";
import { LoiCauHinhModel, LoiThieuKhoa, khoaThieuAgent, modelCuaAgent, taoTran, tranTuArgv, uocTokenVao, type Tran } from "../src/runtime/model-agent.js";

const DB_URL =
  process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";

export type ChamDeps = {
  queryPair: (a: string, b: string) => Promise<PairData | null>;
  model?: LanguageModel;
  recordCall?: RecordCall;
  khongLlm?: boolean;
  /** Trần tiền của lượt (MH1 AC-5): lời gọi kế có thể vượt trần thì dừng vòng trước lời gọi ấy, ghi dem.hetTran. */
  tran?: Tran;
};

export type Cham = {
  phien_ban_nguong: string;
  ket_luan: KetQuaLuat["same_house"];
  ly_do: KetQuaLuat["ly_do"];
  lech: KetQuaLuat["lech"];
  model: string | null;
  trace: string | null;
  ok: boolean;
  loi: string | null;
  luc: string;
};

/** Đường đo «mọi ứng viên needs_llm có thẻ»: số cặp needs_llm chưa có thẻ entity_match nào (hai chiều, mọi trạng thái). */
export const CAU_DEM_THIEU_THE = `SELECT count(*)::int AS n FROM property_candidates pc
WHERE pc.status = 'needs_llm'
  AND NOT EXISTS (SELECT 1 FROM review_queue r WHERE r.item_type = 'entity_match'
    AND r.item_id IN ('pair:' || pc.offer_a || '|' || pc.offer_b, 'pair:' || pc.offer_b || '|' || pc.offer_a))`;

/** Xin model lời giải thích; bản bọc chép bản ghi cuộc gọi rồi gọi tiếp writer sổ thật. */
async function giaiThich(
  pair: PairData,
  kq: KetQuaLuat,
  deps: ChamDeps,
): Promise<{ giai: string | null; cuocGoi: Pick<Cham, "model" | "trace" | "ok" | "loi"> }> {
  if (deps.khongLlm) return { giai: null, cuocGoi: { model: null, trace: null, ok: false, loi: "khong-llm" } };
  let ban: AiCallRecord | null = null;
  const so = deps.recordCall ?? recordCallDb;
  const boc: RecordCall = async (r) => {
    ban = r;
    await so(r);
  };
  const daGhi = () => ban as AiCallRecord | null;
  const vao = buildJudgeInput(pair, kq);
  try {
    const res = await runAgent(judgeEntityAgent, vao, {}, { model: deps.model, recordCall: boc });
    deps.tran?.ghi(res.usage.inputTokens ?? uocTokenVao(vao), res.usage.outputTokens);
    const giai = parseGiaiThich(res.output);
    return {
      giai,
      cuocGoi: { model: daGhi()?.model ?? null, trace: daGhi()?.trace ?? res.tracePath, ok: giai !== null, loi: giai === null ? "sai-khuon" : null },
    };
  } catch (e) {
    if (e instanceof LoiCauHinhModel || e instanceof LoiThieuKhoa || laLoiTran(e)) throw e;
    deps.tran?.ghi(uocTokenVao(vao), 0);
    return { giai: null, cuocGoi: { model: daGhi()?.model ?? null, trace: daGhi()?.trace ?? null, ok: false, loi: tenLop(e) } };
  }
}

/** Lời căn cứ cho người duyệt — cùng khuôn basisOf của enrich: «… · LLM <model> · trace <tệp>». */
function canCu(kq: KetQuaLuat, giai: string | null, c: Pick<Cham, "model" | "trace" | "ok" | "loi">): string {
  const phan = [lyDoChu(kq)];
  if (giai) phan.push(giai);
  if (c.model) phan.push(c.ok ? `LLM ${c.model}` : `LLM ${c.model} lỗi ${c.loi}`);
  if (c.model && c.trace) phan.push(`trace ${basename(c.trace)}`);
  return phan.join(" · ");
}

/** Nội dung thẻ duyệt từ kết luận của luật và lời giải thích model — MỘT hàm cho cả hai nhánh ghi (cập nhật, gieo) và cho
 *  phép đo AC-8 của MH1 (kết luận ghi lên thẻ sau khi đọc đầu ra model phải bằng kết luận luật trước lời gọi). */
export function noiDungThe(kq: KetQuaLuat, giai: string | null, cuocGoi: Pick<Cham, "model" | "trace" | "ok" | "loi">, luc = new Date().toISOString()) {
  const cham: Cham = { phien_ban_nguong: PHIEN_BAN_NGUONG, ket_luan: kq.same_house, ly_do: kq.ly_do, lech: kq.lech, ...cuocGoi, luc };
  return { ketLuan: cham.ket_luan, lyDo: canCu(kq, giai, cuocGoi), cham };
}

/** Dữ liệu hai tin trên thẻ — đúng bộ khoá thẻ seed 029 (bên đọc /ops/review). */
export function evidenceThe(p: PairData) {
  const tin = (t: PairData["a"] | PairData["b"]) => ({
    offer_id: t.offerId,
    source: t.source,
    price_vnd: t.priceVnd,
    area_m2: t.areaM2,
    price_perm2: t.pricePerm2,
    bedrooms: t.bedrooms,
    phuong: t.phuong,
    property_type: t.propertyType,
    // Bốn hàng còn lại của bảng so (TRUONG_GHEP_CAN, review-can-cu.ts) — tên khoá theo bên đọc, null tường minh.
    bathrooms: t.bathrooms ?? null,
    street: t.street ?? null,
    block: t.block ?? null,
    floor: t.floor ?? null,
  });
  return {
    offer_a: { ...tin(p.a), text: p.a.text },
    offer_b: { ...tin(p.b), subject: p.b.subject },
    stage_b_score: p.score,
  };
}

/** Ghi kết quả chấm lên thẻ của cặp — chỉ khi MỌI thẻ của cặp còn chờ. Người quyết một thẻ giữa lúc đọc thẻ và lúc
 *  ghi (model mất vài giây) thì không thẻ nào của cặp bị sửa: cùng luật «người đã quyết cặp này — không sửa» áp lúc
 *  đọc. CTE khoá mọi thẻ của cặp (`FOR UPDATE`) ngay trong câu ghi, chỉ vài ms chứ không giữ suốt cuộc gọi model:
 *  người đang quyết dở giao dịch thì câu ghi chờ người commit rồi đọc trạng thái mới. Chỉ dựa NOT EXISTS theo ảnh chụp
 *  câu lệnh thì vẫn thấy thẻ người đang quyết là «chờ» và ghi lên thẻ anh em (S4 r1, AC-2). */
export const SQL_CAP_NHAT = `WITH khoa AS (SELECT id, status FROM review_queue WHERE id = ANY($4) FOR UPDATE)
   UPDATE review_queue SET ai_suggestion = $1, ai_reasoning = $2, ai_confidence = NULL,
     evidence = evidence || jsonb_build_object('cham', $3::jsonb)
   WHERE id = ANY($4) AND status = 'pending'
     AND NOT EXISTS (SELECT 1 FROM khoa WHERE khoa.status <> 'pending')`;

export const MAY = "machine:judge-run";
/** Thẻ máy rút vì tin rời kho — không tính là người đã quyết. */
const mayRut = (t: { status: string; decided_by: string | null }) => t.status === "deferred" && t.decided_by === MAY;

/** Tin sống của cặp — sale_offers là view tin chưa nghỉ (044). */
export const SQL_TIN_SONG = `SELECT offer_id FROM sale_offers WHERE offer_id = ANY($1)`;

/** Vế khoá cặp chung cho rút và trả lại: một thẻ của cặp do NGƯỜI quyết (kể cả giữa lúc đọc và lúc ghi) thì không thẻ
 *  nào của cặp bị đụng — cùng luật và cùng cách khoá `FOR UPDATE` như SQL_CAP_NHAT. */
const KHOA_CAP = `khoa AS (SELECT id, status, decided_by FROM review_queue WHERE id = ANY($1) FOR UPDATE)`;
const KHONG_NGUOI_QUYET = `NOT EXISTS (SELECT 1 FROM khoa WHERE khoa.status <> 'pending'
       AND NOT (khoa.status = 'deferred' AND khoa.decided_by = '${MAY}'))`;

/** Rút thẻ chờ của cặp rời kho: $1 id thẻ của cặp, $2 decision_note, $3 roi_kho (jsonb mảng khoá). Ghi ops_audit cùng câu. */
export const SQL_RUT_ROI_KHO = `WITH ${KHOA_CAP},
   rut AS (UPDATE review_queue SET status = 'deferred', decided_by = '${MAY}', decided_at = now(), decision_note = $2
     WHERE id = ANY($1) AND status = 'pending' AND ${KHONG_NGUOI_QUYET}
     RETURNING id, item_id),
   ghi AS (INSERT INTO ops_audit (actor, action, env, detail)
     SELECT '${MAY}', 'review-queue:rut-roi-kho', 'local',
       jsonb_build_object('review_id', id, 'item_id', item_id, 'ly_do', 'tin rời kho', 'roi_kho', $3::jsonb) FROM rut
     RETURNING 1)
   SELECT id, item_id FROM rut`;

/** Trả thẻ máy đã rút về chờ khi hai tin đã sống lại: $1 id thẻ của cặp. Ghi ops_audit cùng câu. */
export const SQL_TRA_LAI = `WITH ${KHOA_CAP},
   tra AS (UPDATE review_queue SET status = 'pending', decided_by = NULL, decided_at = NULL, decision_note = NULL
     WHERE id = ANY($1) AND status = 'deferred' AND decided_by = '${MAY}' AND ${KHONG_NGUOI_QUYET}
     RETURNING id, item_id),
   ghi AS (INSERT INTO ops_audit (actor, action, env, detail)
     SELECT '${MAY}', 'review-queue:tra-lai-tin-ve-kho', 'local',
       jsonb_build_object('review_id', id, 'item_id', item_id, 'ly_do', 'tin về kho') FROM tra
     RETURNING 1)
   SELECT id, item_id FROM tra`;

export type DemLuot = {
  sinh: number; capNhat: number; boQua: number; loi: number; roiKho: number; rut: number; traLai: number;
  /** Lượt dừng vì lời gọi kế có thể vượt trần tiền (MH1 AC-5); null khi chạy hết tập. */
  hetTran: { daChiUsd: number; tranUsd: number } | null;
};

const tieuDe = (p: PairData) =>
  `Cùng căn? ${p.a.phuong ?? "?"} ${p.a.areaM2 ?? 0}m² ↔ ${p.b.areaM2 ?? 0}m² (score ${p.score})`;

export async function chamMotLuot(
  db: pg.ClientBase,
  deps: ChamDeps,
): Promise<DemLuot> {
  const dem: DemLuot = { sinh: 0, capNhat: 0, boQua: 0, loi: 0, roiKho: 0, rut: 0, traLai: 0, hetTran: null };
  const caps = new Map<string, [string, string]>();
  const them = (a: string, b: string) => {
    const k = [a, b].sort().join("|");
    if (!caps.has(k)) caps.set(k, [a, b]);
  };
  const { rows: ung } = await db.query(
    `SELECT offer_a, offer_b FROM property_candidates WHERE status = 'needs_llm' ORDER BY id`,
  );
  for (const u of ung) them(u.offer_a, u.offer_b);
  const { rows: cho } = await db.query(
    `SELECT item_id FROM review_queue WHERE item_type = 'entity_match'
       AND (status = 'pending' OR (status = 'deferred' AND decided_by = $1)) ORDER BY id`,
    [MAY],
  );
  for (const t of cho) {
    const m = String(t.item_id).match(/^pair:(.+)\|(.+)$/);
    if (m) them(m[1], m[2]);
  }

  for (const [a, b] of caps.values()) {
    const { rows: the } = await db.query(
      `SELECT id, status, decided_by FROM review_queue WHERE item_type = 'entity_match' AND item_id = ANY($1) ORDER BY id`,
      [[`pair:${a}|${b}`, `pair:${b}|${a}`]],
    );
    if (the.some((t) => t.status !== "pending" && !mayRut(t))) {
      dem.boQua++; // người đã quyết cặp này — không sửa, không sinh lại
      continue;
    }
    const { rows: song } = await db.query(SQL_TIN_SONG, [[a, b]]);
    const conSong = new Set(song.map((r) => String(r.offer_id)));
    const roi = [a, b].filter((k) => !conSong.has(k));
    if (roi.length > 0) {
      // tin rời kho — không đọc cặp, không sinh thẻ, không tính lỗi; rút thẻ còn chờ
      dem.roiKho++;
      if (the.length > 0) {
        const { rowCount } = await db.query(SQL_RUT_ROI_KHO, [
          the.map((t) => t.id),
          `tin rời kho: ${roi.join(", ")} không còn trong kho`,
          JSON.stringify(roi),
        ]);
        dem.rut += rowCount ?? 0;
      }
      continue;
    }
    if (the.some(mayRut)) {
      const { rowCount } = await db.query(SQL_TRA_LAI, [the.map((t) => t.id)]);
      dem.traLai += rowCount ?? 0;
    }
    const pair = await deps.queryPair(a, b);
    if (!pair) {
      dem.loi++;
      continue;
    }
    const kq = apNguong(pair);
    if (!deps.khongLlm && deps.tran && !deps.tran.coTheGoi(buildJudgeInput(pair, kq))) {
      dem.hetTran = { daChiUsd: deps.tran.daChi(), tranUsd: deps.tran.tranUsd };
      break;
    }
    let loiGiai: Awaited<ReturnType<typeof giaiThich>>;
    try {
      loiGiai = await giaiThich(pair, kq, deps);
    } catch (e) {
      const het = hetTranChung(e);
      if (!het) throw e;
      dem.hetTran = { daChiUsd: het.daChiUsd, tranUsd: het.tranUsd };
      break;
    }
    const { giai, cuocGoi } = loiGiai;
    const { ketLuan, lyDo, cham } = noiDungThe(kq, giai, cuocGoi);
    if (the.length > 0) {
      const { rowCount } = await db.query(SQL_CAP_NHAT, [
        ketLuan,
        lyDo,
        JSON.stringify(cham),
        the.map((t) => t.id),
      ]);
      if (rowCount === 0) dem.boQua++; // người quyết cặp này trong lúc máy chấm — giữ nguyên quyết định
      else dem.capNhat++;
    } else {
      await db.query(
        `INSERT INTO review_queue (item_type, item_id, title, evidence, ai_suggestion, ai_reasoning, ai_confidence)
         VALUES ('entity_match', $1, $2, $3::jsonb, $4, $5, NULL)
         ON CONFLICT DO NOTHING`,
        [`pair:${a}|${b}`, tieuDe(pair), JSON.stringify({ ...evidenceThe(pair), cham }), ketLuan, lyDo],
      );
      dem.sinh++;
    }
  }
  return dem;
}

/** Dòng in khi lệnh bị gọi (V7). */
export const JUDGE_RUN_DONG_BANG = "judge-run: Ghép căn đóng băng (V7) — không chấm, không gieo hay rút thẻ";

/** Ghép căn đóng băng (V7, Mạnh chốt Q1 08/11 — gắn căn = nhận diện duy nhất): duyệt thẻ không gắn tin vào căn nào, nên lệnh
 *  không chấm, không gieo, không rút thẻ, không mở DB, không gọi model. `chamMotLuot` giữ nguyên làm mẫu cho chuỗi gắn căn
 *  GC0–GC3; phần dưới `return` là đường cũ, chỉ chạy lại khi gỡ đóng băng. */
async function main() {
  console.log(JUDGE_RUN_DONG_BANG);
  if (JUDGE_RUN_DONG_BANG) return;
  const khongLlm = process.argv.includes("--khong-llm");
  // Model, giá, trần đọc trước khi mở DB: tệp cấu hình sai → mã 2 (MH1 AC-2). --tran-usd vắng → tran_usd của judge-entity.
  const m = modelCuaAgent(judgeEntityAgent.name);
  const tran = taoTran(tranTuArgv(process.argv, m.tranUsd), m.gia);
  // Thiếu khoá của mọi đường gọi được → mã 5 trước lời gọi đầu, chưa mở DB (MH1 AC-2). --khong-llm không gọi model.
  const thieu = khongLlm ? [] : khoaThieuAgent(m);
  if (thieu.length) throw new LoiThieuKhoa(thieu);
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try {
    const dem = await chamMotLuot(c, { queryPair, khongLlm, tran });
    const { rows } = await c.query(CAU_DEM_THIEU_THE);
    console.log(`═══ JUDGE RUN XONG ═══`);
    console.log(`thẻ mới ${dem.sinh} | cập nhật ${dem.capNhat} | bỏ qua (người đã quyết) ${dem.boQua} | lỗi đọc cặp ${dem.loi}`);
    console.log(`cặp có tin rời kho ${dem.roiKho} · thẻ rút ${dem.rut} · thẻ trả lại ${dem.traLai}`);
    console.log(`cặp needs_llm chưa có thẻ: ${rows[0].n}`);
    console.log(`→ Mở /ops/review để phán quyết`);
    if (dem.hetTran) {
      console.log(`✗ hết trần: đã chi ${dem.hetTran.daChiUsd.toFixed(4)} USD / trần ${dem.hetTran.tranUsd} USD — dừng trước lời gọi kế`);
      process.exitCode = 4;
    }
  } finally {
    await c.end();
  }
}

const isMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main().catch((e) => {
  const ma = dungVoiTran(e, "judge-run", 4);
  if (ma !== null) process.exit(ma);
  const biet = e instanceof LoiCauHinhModel || e instanceof LoiThieuKhoa;
  console.error(biet ? e.message : e);
  process.exit(e instanceof LoiThieuKhoa ? 5 : e instanceof LoiCauHinhModel ? 2 : 1);
});
