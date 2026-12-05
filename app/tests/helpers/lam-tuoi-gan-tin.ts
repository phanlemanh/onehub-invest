// lam-tuoi-gan-tin.ts — NG1 noi-gan-doc-theo-mot-tin (AC-10): test cấy nguồn gắn rồi đọc lại qua app phải làm tươi bảng tính sẵn
// offer_registry_link trước khi đọc. Gọi trên đúng client của giao dịch đang cấy (thấy dòng chưa commit). DB chưa áp migration
// (hàm vắng) → không làm gì.
type CoQuery = { query: (sql: string) => Promise<{ rows: Array<Record<string, unknown>> }> }

export async function lamTuoiNeuCo(c: CoQuery): Promise<void> {
  const { rows } = await c.query("SELECT to_regprocedure('public.lam_tuoi_offer_registry_link()') IS NOT NULL AS co")
  if (rows[0]?.co) await c.query("SELECT * FROM lam_tuoi_offer_registry_link()")
}
