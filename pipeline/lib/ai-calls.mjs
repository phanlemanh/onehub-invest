// ai-calls.mjs — PL29 `so-cuoc-goi-ai`: tổng hợp sổ cuộc gọi AI (bảng ai_calls + ai_model_prices, migration 052) theo
// ngày (giờ Việt Nam) × việc × model: số cuộc, số lỗi, token vào/ra, chi phí (USD), độ trễ p50/p95.
// Hai bên dùng: push-ops-facts (khối `aiCalls` lên cloud) và trang /ops/ai-calls ở máy thu — app CHÉP NGUYÊN VĂN
// AI_CALLS_SQL vào app/src/lib/ai-calls-queries.ts (app không import pipeline); test so hai chuỗi.
// Chi phí tính TỪNG LỜI rồi mới cộng (HT87): token × giá / 1e6, lời quá nguong_token token vào thì cả lời dùng giá _tren; lời lỗi không
// token là 0. Model không có dòng giá → NULL (không phải 0).
// Hai số tiền của ngày và tháng (HT87) đọc từ ai_spend bằng AI_SPEND_SQL, cũng là bản app chép nguyên văn; trần ở agent/config/tran-chung.json.
// `tongHopDong` là bản thuần cùng phép tính, để test ma trận không cần DB và để đầu dò đối chiếu với câu SQL.

import { readFileSync } from "node:fs"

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

/** Ngày giờ Việt Nam (UTC+7, không đổi giờ) của một mốc. */
export function ngayVN(at) {
  return new Date(new Date(at).getTime() + 7 * 3600_000).toISOString().slice(0, 10)
}

/** Phân vị nội suy tuyến tính — cùng định nghĩa percentile_cont của Postgres. */
export function phanVi(xs, p) {
  const s = [...xs].sort((a, b) => a - b)
  if (!s.length) return null
  const k = (s.length - 1) * p
  const lo = Math.floor(k)
  const hi = Math.ceil(k)
  return s[lo] + (s[hi] - s[lo]) * (k - lo)
}

const lam4 = (x) => Math.round(x * 1e4) / 1e4
/** Tiền của một lời, theo phần triệu USD. */
const tienLoi = (c, p) => {
  const vao = c.input_tokens ?? 0, ra = c.output_tokens ?? 0
  return p.nguong_token && vao > p.nguong_token ? vao * p.gia_vao_tren + ra * p.gia_ra_tren : vao * p.gia_vao + ra * p.gia_ra
}

/** Chuẩn một dòng kết quả của AI_CALLS_SQL thành nhóm (số thay cho chuỗi bigint/numeric). */
export function dongNhom(r) {
  return {
    ngay: r.ngay,
    viec: r.viec,
    model: r.model,
    cuoc: Number(r.cuoc),
    loi: Number(r.loi),
    tokenVao: Number(r.token_vao),
    tokenRa: Number(r.token_ra),
    chiPhi: r.chi_phi == null ? null : Number(r.chi_phi),
    p50Ms: r.p50_ms == null ? null : Number(r.p50_ms),
    p95Ms: r.p95_ms == null ? null : Number(r.p95_ms),
  }
}

/** Bản thuần của AI_CALLS_SQL: `calls` = [{at, viec, model, input_tokens, output_tokens, latency_ms, ok}],
 * `gia` = {model: {gia_vao, gia_ra, nguong_token?, gia_vao_tren?, gia_ra_tren?}}. Trả nhóm cùng khuôn `dongNhom`, cùng thứ tự (ngày giảm, việc, model). */
export function tongHopDong(calls, gia) {
  const m = new Map()
  for (const c of calls) {
    const k = `${ngayVN(c.at)}\u0000${c.viec}\u0000${c.model}`
    if (!m.has(k)) m.set(k, { ngay: ngayVN(c.at), viec: c.viec, model: c.model, ds: [] })
    m.get(k).ds.push(c)
  }
  const nhom = [...m.values()].map(({ ngay, viec, model, ds }) => {
    const tokenVao = ds.reduce((a, c) => a + (c.input_tokens ?? 0), 0)
    const tokenRa = ds.reduce((a, c) => a + (c.output_tokens ?? 0), 0)
    const p = gia[model]
    return {
      ngay, viec, model,
      cuoc: ds.length,
      loi: ds.filter((c) => !c.ok).length,
      tokenVao, tokenRa,
      chiPhi: p ? lam4(ds.reduce((a, c) => a + tienLoi(c, p), 0) / 1e6) : null,
      p50Ms: Math.round(phanVi(ds.map((c) => c.latency_ms), 0.5)),
      p95Ms: Math.round(phanVi(ds.map((c) => c.latency_ms), 0.95)),
    }
  })
  return nhom.sort((a, b) => (a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : a.viec.localeCompare(b.viec) || a.model.localeCompare(b.model)))
}

/** Tóm tắt cả cửa sổ: tổng cuộc, token, chi phí (cộng nhóm có giá), số nhóm chưa có giá. */
export function tomTat(nhom) {
  const coGia = nhom.filter((n) => n.chiPhi != null)
  return {
    cuoc: nhom.reduce((a, n) => a + n.cuoc, 0),
    loi: nhom.reduce((a, n) => a + n.loi, 0),
    tokenVao: nhom.reduce((a, n) => a + n.tokenVao, 0),
    tokenRa: nhom.reduce((a, n) => a + n.tokenRa, 0),
    chiPhi: coGia.length ? lam4(coGia.reduce((a, n) => a + n.chiPhi, 0)) : null,
    nhomChuaCoGia: nhom.length - coGia.length,
  }
}

// Bản có mốc (HT68): cửa sổ là (mốc − days, mốc] — cả hai đầu theo tham số $2 thay cho now() của DB, để hai lần chụp cùng mốc
// OPS_FACTS_NOW ra cùng số kể cả khi có cuộc gọi mới ghi giữa hai lần. Dựng từ AI_CALLS_SQL chứ không sửa hằng: bản chép
// nguyên văn trong app phải còn khớp. Thay không trúng thì chuỗi rỗng; readAiCalls ném lỗi lúc gọi để measure() của
// push-ops-facts chỉ đánh lỗi khối aiCalls, không làm chết cả lượt lúc nạp module.
const CHO_MOC = "where c.at >= now() - make_interval(days => $1::int)"
export const AI_CALLS_SQL_MOC = AI_CALLS_SQL.includes(CHO_MOC)
  ? AI_CALLS_SQL.replace(CHO_MOC, "where c.at >= $2::timestamptz - make_interval(days => $1::int) and c.at <= $2::timestamptz")
  : ""

/** Tổng mọi nhóm của AI_SPEND_SQL đặt cạnh trần. */
function tongTran(rows, tran) {
  const cong = (cot) => lam4(rows.reduce((a, r) => a + Number(r[cot]), 0))
  return { ngayUsd: cong("ngay_usd"), ngayTran: tran.ngay, thangUsd: cong("thang_usd"), thangTran: tran.thang }
}
/** Tiền của ngày và tháng chứa `luc` (Date), trần, và các nhóm đã có lời bị từ chối trong kỳ — bản tin máy thu và bộ cảnh báo. */
export async function docTienTran(client, luc) {
  const c = JSON.parse(readFileSync(new URL("../../agent/config/tran-chung.json", import.meta.url), "utf8"))
  const { rows } = await client.query(AI_SPEND_SQL, [luc])
  const dung = (cot) => rows.filter((r) => Number(r[cot]) > 0).map((r) => r.nhom)
  return { ...tongTran(rows, { ngay: c.ngay_usd, thang: c.thang_usd }), dungNgay: dung("tu_choi_ngay"), dungThang: dung("tu_choi_thang") }
}

/** Đọc sổ qua client pg (máy thu): { days, nhom, tong, tran }. `now` vắng → cửa sổ theo now() của DB như cũ; có → theo mốc ấy. */
export async function readAiCalls(client, days = 30, now = null) {
  if (now != null && !AI_CALLS_SQL_MOC) throw new Error("ai-calls: không dựng được bản có mốc từ AI_CALLS_SQL")
  const { rows } = now == null
    ? await client.query(AI_CALLS_SQL, [days])
    : await client.query(AI_CALLS_SQL_MOC, [days, new Date(now).toISOString()])
  const nhom = rows.map(dongNhom)
  const { ngayUsd, ngayTran, thangUsd, thangTran } = await docTienTran(client, new Date(now ?? Date.now()))
  return { days, nhom, tong: tomTat(nhom), tran: { ngayUsd, ngayTran, thangUsd, thangTran } }
}

// HT87 trần chung tiền model: tổng tiền theo nhóm của ngày và tháng (giờ Việt Nam) chứa mốc $1, đọc từ ai_spend (migration 183). Một câu
// cho mọi bên: lớp trần (agent/src/runtime/tran-chung.ts), trang Cuộc gọi AI, bản tin máy thu, bộ cảnh báo. Lời chưa chốt tính ở mức giữ.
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
