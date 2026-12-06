// du-an-can.mjs — DS2 (s06-du-an-len-tin-can): căn nhận dự án từ các tin sống của nó, cuối Stage A của resolve-properties.
// Nút của tin đọc từ view s06_offer_project (nút bí danh trỏ tới), đi parent_id lên nút `project` GẦN NHẤT (luật L2 mục 71: tin so
// giá theo dự án con; bí danh trỏ phân khu → dự án chứa phân khu), không đọc offer_project (view đó quy về gốc). Luật ô ở
// _acceptance/s06-du-an-len-tin-can/design.md §3.1. Chỉ ghi properties(project_node, enrichment_log); công tắc ops_audit
// `danh-ba:du-an-can`, mặc định TẮT (nếp `danh-ba:gop-sdt` của HD13). `q` là client đã bọc thử lại deadlock.

import { docCongTac } from "./danh-ba-nguoi.mjs";

/** action của dòng công tắc trong ops_audit; detail = { bat: boolean, ly_do }. */
export const CONG_TAC_DU_AN = "danh-ba:du-an-can";
const SRC = "resolve-properties";

/** @returns {Promise<boolean>} dòng công tắc id lớn nhất có `detail.bat === true` */
export async function docCongTacDuAn(q) {
  const { rows } = await q.query(`SELECT id, detail FROM ops_audit WHERE action = $1 ORDER BY id`, [CONG_TAC_DU_AN]);
  return docCongTac(rows) === "bat";
}

/** Ghi một dòng công tắc. Không bước điền nào chạy ở đây. */
export async function ghiCongTacDuAn(q, bat, lyDo) {
  if (typeof bat !== "boolean") throw new Error("công tắc dự án căn chỉ nhận bat | tat");
  const ly = String(lyDo ?? "").trim();
  if (!ly) throw new Error("thieu --ly-do");
  await q.query(`INSERT INTO ops_audit (actor, action, env, detail) VALUES ($1, $2, 'local', $3::jsonb)`,
    [SRC, CONG_TAC_DU_AN, JSON.stringify({ bat, ly_do: ly })]);
}

// Một câu theo tập. Ô «do bộ này ghi» = mục project_node cuối của căn có src này và value bằng giá trị đang có; ô có giá trị mà không
// thế là của nguồn khác (hay sửa tay) và luôn giữ. Căn không còn tin sống nào không vào `theo_can` nên giữ nguyên (Hỏi-3).
const SQL_DIEN = `
WITH RECURSIVE len AS (
  SELECT id AS nut, id AS cur, node_type, parent_id, 0 AS sau FROM asset_nodes
  UNION ALL
  SELECT l.nut, n.id, n.node_type, n.parent_id, l.sau + 1
    FROM len l JOIN asset_nodes n ON n.id = l.parent_id
   WHERE l.node_type <> 'project' AND l.sau < 16
),
du_an AS (SELECT nut, cur AS du_an FROM len WHERE node_type = 'project'),
tin_song AS (
  SELECT po.property_id, o.offer_id
    FROM property_offers po JOIN sale_offers o ON o.offer_id = po.offer_id
   WHERE o.offer_status = 'active'
),
theo_can AS (
  SELECT t.property_id, count(DISTINCT d.du_an)::int AS so_du_an, min(d.du_an) AS du_an
    FROM tin_song t
    LEFT JOIN s06_offer_project s ON s.offer_id = t.offer_id
    LEFT JOIN du_an d ON d.nut = s.node_id
   GROUP BY t.property_id
),
o AS (
  SELECT p.id, p.project_node AS cu, k.so_du_an, k.du_an,
         p.project_node IS NULL AS trong,
         p.project_node IS NOT NULL AND m.muc->>'src' = $1 AND m.muc->>'value' = p.project_node::text AS cua_bo
    FROM theo_can k
    JOIN properties p ON p.id = k.property_id
    LEFT JOIN LATERAL (
      SELECT x AS muc FROM jsonb_array_elements(p.enrichment_log) WITH ORDINALITY t(x, i)
       WHERE x->>'field' = 'project_node' ORDER BY i DESC LIMIT 1) m ON true
),
quyet AS (
  SELECT id, cu, CASE WHEN so_du_an = 1 THEN du_an ELSE NULL END AS moi, so_du_an >= 2 AS xung_dot
    FROM o WHERE trong OR cua_bo),
ghi AS (
  UPDATE properties p
     SET project_node = q.moi,
         enrichment_log = p.enrichment_log || jsonb_build_array(jsonb_build_object(
           'src', $1::text, 'field', 'project_node', 'value', q.moi, 'prev', q.cu, 'at', now()))
    FROM quyet q
   WHERE p.id = q.id AND p.project_node IS DISTINCT FROM q.moi
  RETURNING q.cu, q.moi
)
SELECT (SELECT count(*) FROM ghi WHERE cu IS NULL AND moi IS NOT NULL)::int AS dien,
       (SELECT count(*) FROM ghi WHERE cu IS NOT NULL AND moi IS NOT NULL)::int AS doi,
       (SELECT count(*) FROM ghi WHERE moi IS NULL)::int AS rut,
       (SELECT count(*) FROM quyet WHERE xung_dot)::int AS xung_dot`;

/**
 * Điền dự án căn khi công tắc bật. Một câu, nên trọn hay không gì.
 * @returns {Promise<{tat: true} | {dien: number, doi: number, rut: number, xungDot: number}>}
 */
export async function dienDuAnCan(q) {
  if (!(await docCongTacDuAn(q))) return { tat: true };
  const { rows: [r] } = await q.query(SQL_DIEN, [SRC]);
  return { dien: r.dien, doi: r.doi, rut: r.rut, xungDot: r.xung_dot };
}

/** Dòng in của bước, cho stdout job đêm. */
export function dongDuAnCan(kq) {
  return kq.tat
    ? "Stage A: dự án căn — công tắc tắt"
    : `Stage A: điền dự án ${kq.dien} căn · đổi ${kq.doi} · rút ${kq.rut} · xung đột ${kq.xungDot}`;
}

const cungGiaTri = (a, b) => (a == null ? null : Number(a)) === (b == null ? null : Number(b));

/**
 * Lùi MỌI mục project_node của bộ này, căn theo căn, theo thứ tự ngược (nhiều đêm đổi ô vẫn lùi về trước lượt đầu). Mỗi bước chỉ khi
 * giá trị đang có bằng `value` của mục đang lùi; khác thì căn bị sửa tay sau lượt điền — dừng ở căn ấy, giữ nguyên. Mỗi bước thêm
 * một mục `hoan_tac`, log không bị xoá; mục `hoan_tac` triệt mục gần nhất chưa lùi, nên lùi lần hai không lùi lại. Người gọi giữ
 * giao dịch.
 * @returns {Promise<{buoc: number, dungTay: number}>}
 */
export async function hoanTacDuAn(q) {
  const { rows } = await q.query(
    `SELECT id, project_node, enrichment_log FROM properties
      WHERE enrichment_log @> jsonb_build_array(jsonb_build_object('src', $1::text, 'field', 'project_node'))
      ORDER BY id FOR UPDATE`,
    [SRC],
  );
  let buoc = 0;
  let dungTay = 0;
  for (const p of rows) {
    const ngan = [];
    for (const e of p.enrichment_log) {
      if (e.src !== SRC || e.field !== "project_node") continue;
      if (e.hoan_tac) ngan.pop();
      else ngan.push(e);
    }
    let cur = p.project_node == null ? null : Number(p.project_node);
    const them = [];
    while (ngan.length) {
      const e = ngan.at(-1);
      if (!cungGiaTri(cur, e.value)) {
        dungTay++;
        break;
      }
      const ve = e.prev == null ? null : Number(e.prev);
      them.push({ src: SRC, field: "project_node", value: ve, prev: cur, hoan_tac: true, at: new Date().toISOString() });
      cur = ve;
      ngan.pop();
    }
    if (!them.length) continue;
    buoc += them.length;
    await q.query(`UPDATE properties SET project_node = $2, enrichment_log = enrichment_log || $3::jsonb WHERE id = $1`,
      [p.id, cur, JSON.stringify(them)]);
  }
  return { buoc, dungTay };
}
