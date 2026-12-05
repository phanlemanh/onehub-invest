// lan-dang.mjs — hồ sơ _acceptance/lop-bai-dang-chung (GT2): lớp «lần đăng» S03 duy nhất. Một lần đăng là một bài chữ cùng các
// bài chỉ-ảnh đi kèm. transform-media, đọc ảnh bằng model (vlm-anh) và màn gắn nhãn (ghep-mau) cùng đọc từ đây.
// Hàm thuần, không import pg (Hỏi-1, Mạnh duyệt 05/12: tính lại mỗi lần, không bảng). Luật ghép thời gian vẫn là `ganBaiAnh`
// (PL28) — lớp gọi lại nó, không viết luật thứ hai. Không có album_meta thì đầu ra trùng `ganBaiAnh` từng cặp (AC-1).
import { CUA_SO_GIAY, ganBaiAnh, laChiAnh, soChuGan } from "./gop-anh.mjs";

const giay = (v) => new Date(v).getTime();
const khoaNguoi = (p) => `${p.conversation_id}|${p.sender_id}`;

/**
 * @typedef {{ chu_ref: string|null, anh_refs: string[], album_keys: string[], so_chu_gan: number, cach: "suy-ra"|"album" }} Lan
 * @typedef {{ lan_id: string, vai: "chu"|"anh", cach: "rieng"|"suy-ra"|"album" }} ViTri
 * @param {{ post_id: string, text?: string|null, posted_at: unknown, sender_id?: string|null, conversation_id?: string|null, album_meta?: object|null }[]} posts
 *   dòng stg như loadStgPosts trả; hàm tự tách bài chữ và bài chỉ-ảnh.
 * @returns {{ lan: Map<string, Lan>, theoBai: Map<string, ViTri> }} lần đăng theo lan_id (post_id bài chữ) và vị trí từng bài.
 *   Lần đăng chỉ sinh khi có ít nhất một ảnh; ảnh không có chữ trong cửa sổ không có lần đăng.
 */
export function lanDang(posts, { cuaSoGiay = CUA_SO_GIAY } = {}) {
  const chu = posts.filter((p) => !laChiAnh(p.text));
  const anh = posts.filter((p) => laChiAnh(p.text));
  const theoId = new Map(posts.map((p) => [p.post_id, p]));
  const chuTheoNguoi = new Map();
  for (const c of chu) {
    if (!c.sender_id || !c.conversation_id) continue;
    const k = khoaNguoi(c);
    if (!chuTheoNguoi.has(k)) chuTheoNguoi.set(k, []);
    chuTheoNguoi.get(k).push(c);
  }
  const cum = new Map();
  for (const [anhId, chuId] of ganBaiAnh(chu, anh, { cuaSoGiay })) {
    if (!cum.has(chuId)) cum.set(chuId, []);
    cum.get(chuId).push(anhId);
  }
  const lan = new Map();
  const theoBai = new Map();
  for (const [chuId, ds] of cum) {
    ds.sort((x, y) => giay(theoId.get(x).posted_at) - giay(theoId.get(y).posted_at) || x.localeCompare(y));
    // Số bài chữ gần của cả lần là số lớn nhất trên các ảnh, như ghepChoMau: một ảnh mơ hồ đủ làm cả lần mơ hồ.
    const so = Math.max(...ds.map((id) => {
      const a = theoId.get(id);
      return soChuGan(chuTheoNguoi.get(khoaNguoi(a)) ?? [], a, { cuaSoGiay });
    }));
    lan.set(chuId, { chu_ref: chuId, anh_refs: ds, album_keys: [], so_chu_gan: so, cach: "suy-ra" });
    theoBai.set(chuId, { lan_id: chuId, vai: "chu", cach: "rieng" });
    for (const id of ds) theoBai.set(id, { lan_id: chuId, vai: "anh", cach: "suy-ra" });
  }
  return { lan, theoBai };
}

/** Cặp ảnh → chữ từ kết quả lanDang (chỉ lần có bài chữ): cùng dạng với đầu ra `ganBaiAnh` để so và để bên gọi cũ dùng. */
export function capAnhChu({ lan }) {
  const out = new Map();
  for (const l of lan.values()) {
    if (!l.chu_ref) continue;
    for (const id of l.anh_refs) out.set(id, l.chu_ref);
  }
  return out;
}

/**
 * Khoá album của bài S03 theo post_id. DB chưa áp migration 077 của GT0 (chưa có cột) → Map rỗng, không lỗi (AC-10).
 * Kiểm cột như bộ nạp GT0 (`import-airbnb.mjs`); dòng mới nhất của mỗi post_id như loadStgPosts.
 * @param {{ query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> }} client
 * @returns {Promise<Map<string, object>>}
 */
export async function docAlbum(client) {
  const { rows: cot } = await client.query(
    `SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema()
       AND table_name = 'stg_zalo_posts' AND column_name = 'album_meta'`);
  if (!cot.length) return new Map();
  const { rows } = await client.query(
    `SELECT post_id, album_meta FROM (
       SELECT DISTINCT ON (post_id) post_id, album_meta FROM stg_zalo_posts ORDER BY post_id, captured_at DESC
     ) d WHERE album_meta IS NOT NULL`);
  return new Map(rows.map((r) => [r.post_id, r.album_meta]));
}

/** Gắn album_meta vào bài theo post_id; bài không có khoá album giữ nguyên đối tượng. */
export function kemAlbum(posts, album) {
  if (!album.size) return posts;
  return posts.map((p) => (album.has(p.post_id) ? { ...p, album_meta: album.get(p.post_id) } : p));
}
