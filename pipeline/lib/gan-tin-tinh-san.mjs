// gan-tin-tinh-san.mjs — NG1 noi-gan-doc-theo-mot-tin: áp 148 + migration bảng tính sẵn cho mọi chỗ đang áp lại 148.
// Sau migration *_gan_tin_bang_tinh_san.sql, `offer_registry_link` là BẢNG (đọc nhanh) làm tươi từ view `v_offer_registry_link`
// (thân 148). Áp lại 148 nguyên văn lên bảng lỗi «"offer_registry_link" is not a view», nên ở đây đổi đích sang `v_offer_registry_link`.
// Bản đột biến 148 (VT1_MIG_148 của lượt phá thử) đi cùng đường: nó thay view mà bảng làm tươi từ đó.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const THU_MUC_MIG = fileURLToPath(new URL("../../db/migrations/", import.meta.url));

export const MIG_148 = `${THU_MUC_MIG}148_gan_tin_len_cloud.sql`;

// Rút bằng tên đuôi để đổi số migration không phải sửa helper.
export const MIG_MOI = (() => {
  const tep = readdirSync(THU_MUC_MIG).filter((t) => /^\d+_gan_tin_bang_tinh_san\.sql$/.test(t));
  if (tep.length !== 1) throw new Error(`gan-tin-tinh-san: cần đúng một tệp *_gan_tin_bang_tinh_san.sql, có ${tep.length}`);
  return `${THU_MUC_MIG}${tep[0]}`;
})();

/** Đổi đích của văn bản 148 từ view `offer_registry_link` sang `v_offer_registry_link` (cả CREATE lẫn COMMENT). */
export function doiDichSangView(sql148) {
  return sql148.replace(/\bVIEW offer_registry_link\b/g, "VIEW v_offer_registry_link");
}

async function relkind(client) {
  const r = await client.query(`SELECT c.relkind FROM pg_class c WHERE c.oid = to_regclass('public.offer_registry_link')`);
  return r.rows[0]?.relkind ?? null;
}

/**
 * Áp 148 (hoặc bản đột biến) rồi migration bảng tính sẵn; idempotent.
 * - `offer_registry_link` vắng hay là view → áp 148 nguyên văn, rồi migration mới (đổi tên view, dựng bảng, làm tươi lần đầu).
 * - đã là bảng → áp 148 với đích đổi sang `v_offer_registry_link`, rồi migration mới, rồi làm tươi để bảng theo view mới.
 */
export async function apGanTin(client, { mig148Sql } = {}) {
  const sql148 = mig148Sql ?? readFileSync(MIG_148, "utf8");
  const laBang = (await relkind(client)) === "r";
  await client.query(laBang ? doiDichSangView(sql148) : sql148);
  await client.query(readFileSync(MIG_MOI, "utf8"));
  if (laBang) await client.query(`SELECT * FROM lam_tuoi_offer_registry_link()`);
}

/** Làm tươi khi hàm có; hàm vắng (DB chưa áp migration) → null. */
export async function lamTuoiNeuCo(client) {
  const co = await client.query(`SELECT to_regprocedure('public.lam_tuoi_offer_registry_link()') IS NOT NULL AS co`);
  if (!co.rows[0].co) return null;
  const r = await client.query(`SELECT them, sua, xoa FROM lam_tuoi_offer_registry_link()`);
  const { them, sua, xoa } = r.rows[0];
  return { them: Number(them), sua: Number(sua), xoa: Number(xoa) };
}

/** Tuổi bảng (phút) đọc từ chú thích «làm tươi <ISO UTC>»; không có bảng hay chú thích → null. */
export async function tuoiPhut(client) {
  const r = await client.query(`SELECT obj_description(to_regclass('public.offer_registry_link'), 'pg_class') AS cm`);
  const m = /làm tươi (\S+)/.exec(r.rows[0]?.cm ?? "");
  if (!m) return null;
  const t = Date.parse(m[1]);
  return Number.isNaN(t) ? null : (Date.now() - t) / 60000;
}
