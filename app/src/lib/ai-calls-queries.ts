// ai-calls-queries.ts — PL29 `so-cuoc-goi-ai`: số cho trang /ops/ai-calls «Cuộc gọi AI».
// Máy thu đọc thẳng bảng ai_calls + ai_model_prices (migration 052); máy chủ (VERCEL=1) đọc khối `aiCalls` của bản tin
// (ops_heartbeat, do pipeline/push-ops-facts.mjs đẩy). Hai bên cùng một phép tính: AI_CALLS_SQL và AI_SPEND_SQL (HT87, tiền
// hôm nay và tháng này từ ai_spend, migration 183) là BẢN CHÉP NGUYÊN VĂN của pipeline/lib/ai-calls.mjs, TRAN_USD là bản chép của
// agent/config/tran-chung.json (app không import ngoài app/) — app/tests/ai-calls.test.tsx so từng bản.
import { pool } from "./db"
import { readOpsFacts, type FactsState } from "./ops-facts"

export const AI_CALLS_SQL = `
with g as (
  select (c.at at time zone 'Asia/Ho_Chi_Minh')::date::text as ngay, c.viec, c.model,
         count(*)::int as cuoc,
         count(*) filter (where not c.ok)::int as loi,
         coalesce(sum(c.input_tokens), 0)::bigint as token_vao,
         coalesce(sum(c.output_tokens), 0)::bigint as token_ra,
         percentile_cont(0.5) within group (order by c.latency_ms) as p50,
         percentile_cont(0.95) within group (order by c.latency_ms) as p95,
         bool_and(p.model is not null) as co_gia,
         sum(case when c.input_tokens > p.nguong_token
                  then coalesce(c.input_tokens, 0) * p.gia_vao_tren + coalesce(c.output_tokens, 0) * p.gia_ra_tren
                  else coalesce(c.input_tokens, 0) * p.gia_vao + coalesce(c.output_tokens, 0) * p.gia_ra end) as tien
  from ai_calls c left join ai_model_prices p on p.model = c.model
  where c.at >= now() - make_interval(days => $1::int)
  group by 1, 2, 3
)
select g.ngay, g.viec, g.model, g.cuoc, g.loi, g.token_vao::text, g.token_ra::text,
       case when g.co_gia then round(g.tien / 1000000.0, 4)::text end as chi_phi,
       round(g.p50::numeric)::int as p50_ms, round(g.p95::numeric)::int as p95_ms
from g
order by g.ngay desc, g.viec, g.model`

export const AI_SPEND_SQL = `
with m as (select ($1::timestamptz at time zone 'Asia/Ho_Chi_Minh')::date as ngay),
g as (
  select s.nhom,
         sum(coalesce(s.chi_usd, s.giu_usd)) filter (where s.ngay = m.ngay) as ngay_usd,
         sum(coalesce(s.chi_usd, s.giu_usd)) as thang_usd,
         count(*) filter (where s.trang_thai = 'tu-choi' and s.ky = 'ngay' and s.ngay = m.ngay) as tu_choi_ngay,
         count(*) filter (where s.trang_thai = 'tu-choi' and s.ky = 'thang') as tu_choi_thang
  from ai_spend s, m
  where s.ngay >= date_trunc('month', m.ngay::timestamp)::date and s.ngay <= m.ngay
  group by s.nhom
)
select n.nhom, coalesce(g.ngay_usd, 0)::float8 as ngay_usd, coalesce(g.thang_usd, 0)::float8 as thang_usd,
       coalesce(g.tu_choi_ngay, 0)::int as tu_choi_ngay, coalesce(g.tu_choi_thang, 0)::int as tu_choi_thang
from unnest(array['doc_lan_mot', 'viec_khac', 'doc_lan_hai']) with ordinality as n(nhom, stt) left join g using (nhom)
order by n.stt`

export const AI_CALLS_DAYS = 30
/** Trần chi model, USD. */
export const TRAN_USD = { ngay: 20, thang: 500 }

export type AiCallGroup = {
  ngay: string
  viec: string
  model: string
  cuoc: number
  loi: number
  tokenVao: number
  tokenRa: number
  /** USD; null = model chưa có dòng giá (không phải 0). */
  chiPhi: number | null
  p50Ms: number | null
  p95Ms: number | null
}

export type AiCallTotals = {
  cuoc: number
  loi: number
  tokenVao: number
  tokenRa: number
  chiPhi: number | null
  nhomChuaCoGia: number
}

/** Tiền model đã chi (kể cả phần đang giữ chỗ) và trần, USD, theo ngày và tháng giờ Việt Nam. */
export type AiSpend = { ngayUsd: number; ngayTran: number; thangUsd: number; thangTran: number }

export type AiCalls = {
  mode: "local" | "cloud"
  /** none: chưa có số (máy chủ chưa nhận khối) · error: không đo được · fresh/stale theo mốc đo (ADR-0014). */
  state: FactsState | "error"
  measuredAt: string | null
  error: string | null
  nhom: AiCallGroup[]
  tong: AiCallTotals
  /** Vắng khi không đo được, hay khi bản tin do máy thu đời trước HT87 đẩy. */
  tran?: AiSpend
}

type Row = Record<string, unknown>

/** Chuẩn một dòng của AI_CALLS_SQL (bigint/numeric về dạng chuỗi) thành nhóm số. */
export function dongNhom(r: Row): AiCallGroup {
  const so = (x: unknown) => (x == null ? null : Number(x))
  return {
    ngay: String(r.ngay),
    viec: String(r.viec),
    model: String(r.model),
    cuoc: Number(r.cuoc),
    loi: Number(r.loi),
    tokenVao: Number(r.token_vao),
    tokenRa: Number(r.token_ra),
    chiPhi: so(r.chi_phi),
    p50Ms: so(r.p50_ms),
    p95Ms: so(r.p95_ms),
  }
}

const lam4 = (x: number) => Math.round(x * 1e4) / 1e4

export function tomTat(nhom: AiCallGroup[]): AiCallTotals {
  const coGia = nhom.filter((n) => n.chiPhi != null)
  return {
    cuoc: nhom.reduce((a, n) => a + n.cuoc, 0),
    loi: nhom.reduce((a, n) => a + n.loi, 0),
    tokenVao: nhom.reduce((a, n) => a + n.tokenVao, 0),
    tokenRa: nhom.reduce((a, n) => a + n.tokenRa, 0),
    chiPhi: coGia.length ? lam4(coGia.reduce((a, n) => a + (n.chiPhi ?? 0), 0)) : null,
    nhomChuaCoGia: nhom.length - coGia.length,
  }
}

function tongTran(rows: Row[]): AiSpend {
  const cong = (cot: string) => lam4(rows.reduce((a, r) => a + Number(r[cot]), 0))
  return { ngayUsd: cong("ngay_usd"), ngayTran: TRAN_USD.ngay, thangUsd: cong("thang_usd"), thangTran: TRAN_USD.thang }
}

/** Trần trong khối bản tin; thiếu một số thì coi như không có. */
function docTran(v: unknown): { tran?: AiSpend } {
  const r = (v ?? {}) as Row
  const { ngayUsd, ngayTran, thangUsd, thangTran } = r as AiSpend
  return [ngayUsd, ngayTran, thangUsd, thangTran].every((x) => typeof x === "number" && Number.isFinite(x))
    ? { tran: { ngayUsd, ngayTran, thangUsd, thangTran } }
    : {}
}

const RONG: AiCallTotals = { cuoc: 0, loi: 0, tokenVao: 0, tokenRa: 0, chiPhi: null, nhomChuaCoGia: 0 }

type QueryFn = (text: string, values: unknown[]) => Promise<{ rows: Row[] }>

/** Số trang «Cuộc gọi AI». `mode`/`query`/`readFacts` tiêm được cho phép đo; mặc định nơi chạy theo VERCEL. */
export async function getAiCalls(
  opts: {
    mode?: "local" | "cloud"
    query?: QueryFn
    readFacts?: typeof readOpsFacts
    now?: Date
  } = {},
): Promise<AiCalls> {
  const mode = opts.mode ?? (process.env.VERCEL === "1" ? "cloud" : "local")
  if (mode === "local") {
    const q: QueryFn = opts.query ?? ((text, values) => pool.query(text, values))
    try {
      const nhom = (await q(AI_CALLS_SQL, [AI_CALLS_DAYS])).rows.map(dongNhom)
      const tran = tongTran((await q(AI_SPEND_SQL, [opts.now ?? new Date()])).rows)
      return { mode, state: "fresh", measuredAt: null, error: null, nhom, tong: tomTat(nhom), tran }
    } catch (err) {
      // Thiếu bảng hay cột của 052, 183 ở máy thu: nói rõ, không vẽ 0.
      if (["42P01", "42703"].includes((err as { code?: string }).code ?? ""))
        return { mode, state: "error", measuredAt: null, error: "máy thu chưa áp đủ migration 052 và 183 (ai_calls, ai_spend)", nhom: [], tong: RONG }
      throw err
    }
  }
  const facts = await (opts.readFacts ?? readOpsFacts)({ now: opts.now })
  const b = facts.blocks.aiCalls
  if (!b) return { mode, state: "none", measuredAt: null, error: null, nhom: [], tong: RONG }
  if (b.state === "error") return { mode, state: "error", measuredAt: b.measuredAt, error: b.error, nhom: [], tong: RONG }
  const raw = Array.isArray(b.data?.nhom) ? (b.data.nhom as Row[]) : []
  // Khối đã ở dạng nhóm (camelCase) do bên ghi tính — đọc theo khoá của AiCallGroup.
  const nhom: AiCallGroup[] = raw.map((r) => ({
    ngay: String(r.ngay),
    viec: String(r.viec),
    model: String(r.model),
    cuoc: Number(r.cuoc),
    loi: Number(r.loi),
    tokenVao: Number(r.tokenVao),
    tokenRa: Number(r.tokenRa),
    chiPhi: r.chiPhi == null ? null : Number(r.chiPhi),
    p50Ms: r.p50Ms == null ? null : Number(r.p50Ms),
    p95Ms: r.p95Ms == null ? null : Number(r.p95Ms),
  }))
  return { mode, state: b.state, measuredAt: b.measuredAt, error: null, nhom, tong: tomTat(nhom), ...docTran(b.data?.tran) }
}
