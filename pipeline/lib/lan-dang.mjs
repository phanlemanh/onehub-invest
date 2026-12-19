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
  // Luật 1: mỗi ảnh theo luật thời gian của ganBaiAnh.
  const ganGio = ganBaiAnh(chu, anh, { cuaSoGiay });
  // Luật 2, 3: ảnh cùng khoá album vào CÙNG một lần đăng; bài chữ của album là bài chữ gần nhất với BẤT KỲ ảnh nào (luật 1),
  // album thắng khi luật thời gian cho một ảnh của album về bài chữ khác.
  const album = new Map();
  for (const a of anh) {
    const k = khoaAlbum(a);
    if (!k) continue;
    if (!album.has(k)) album.set(k, []);
    album.get(k).push(a);
  }
  const chuCuaAnh = new Map(ganGio);
  const khoaCuaAnh = new Map();
  for (const [k, ds] of album) {
    let best = null;
    for (const a of ds) {
      const c = theoId.get(ganGio.get(a.post_id));
      if (!c) continue;
      const ta = giay(a.posted_at), tc = giay(c.posted_at);
      const d = Math.abs(ta - tc);
      if (!best || d < best.d || (d === best.d && totHon(tc, c.post_id, ta, best))) best = { d, tc, ta, id: c.post_id };
    }
    const lanId = best?.id ?? `${LAN_KHONG_CHU}${ds.map((a) => a.post_id).sort()[0]}`;
    for (const a of ds) { chuCuaAnh.set(a.post_id, lanId); khoaCuaAnh.set(a.post_id, k); }
  }
  const cum = new Map();
  for (const [anhId, lanId] of chuCuaAnh) {
    if (!cum.has(lanId)) cum.set(lanId, []);
    cum.get(lanId).push(anhId);
  }
  const lan = new Map();
  const theoBai = new Map();
  for (const [khoaLan, ds] of cum) {
    const khongChu = khoaLan.startsWith(LAN_KHONG_CHU);
    const lanId = khongChu ? khoaLan.slice(LAN_KHONG_CHU.length) : khoaLan;
    ds.sort((x, y) => giay(theoId.get(x).posted_at) - giay(theoId.get(y).posted_at) || x.localeCompare(y));
    // Số bài chữ gần của cả lần là số lớn nhất trên các ảnh, như ghepChoMau: một ảnh mơ hồ đủ làm cả lần mơ hồ.
    const so = Math.max(...ds.map((id) => {
      const a = theoId.get(id);
      return soChuGan(chuTheoNguoi.get(khoaNguoi(a)) ?? [], a, { cuaSoGiay });
    }));
    const keys = [...new Set(ds.map((id) => khoaCuaAnh.get(id)).filter(Boolean))];
    lan.set(lanId, { chu_ref: khongChu ? null : lanId, anh_refs: ds, album_keys: keys, so_chu_gan: so, cach: keys.length ? "album" : "suy-ra" });
    if (!khongChu) theoBai.set(lanId, { lan_id: lanId, vai: "chu", cach: "rieng" });
    for (const id of ds) theoBai.set(id, { lan_id: lanId, vai: "anh", cach: khoaCuaAnh.has(id) ? "album" : "suy-ra" });
  }
  return { lan, theoBai };
}

// Tiền tố nội bộ của lần đăng album không chữ khi gom (post_id không bao giờ bắt đầu bằng ký tự NUL).
const LAN_KHONG_CHU = "\u0000";

/** Hoà khoảng cách giữa hai ứng viên chữ của album: như ganBaiAnh — bài chữ đứng sau ảnh thắng, rồi post_id nhỏ hơn. */
function totHon(tc, id, ta, best) {
  const sau = tc > ta, bestSau = best.tc > best.ta;
  if (sau !== bestSau) return sau;
  return String(id) < String(best.id);
}

/**
 * Khoá album của một bài: `[conversation_id, sender_id, group_layout_id]`, cùng khuôn `khoaGom` của GT0 (do-anh-roi-s03.mjs; không
 * import vì tệp đó kéo pg). Không có album_meta hợp lệ → null.
 */
export function khoaAlbum(p) {
  const a = p.album_meta;
  if (!a || typeof a.group_layout_id !== "string") return null;
  return JSON.stringify([p.conversation_id ?? null, p.sender_id ?? null, a.group_layout_id]);
}

/** Số ảnh album mà luật thời gian (ganBaiAnh) gán bài chữ khác bài chữ của lần đăng — ca «album thắng luật thời gian». */
export function demAlbumThang(posts, { lan, theoBai }, { cuaSoGiay = CUA_SO_GIAY } = {}) {
  const gan = ganBaiAnh(posts.filter((p) => !laChiAnh(p.text)), posts.filter((p) => laChiAnh(p.text)), { cuaSoGiay });
  let n = 0;
  for (const [id, chuId] of gan) {
    const v = theoBai.get(id);
    if (v?.cach === "album" && lan.get(v.lan_id)?.chu_ref !== chuId) n++;
  }
  return n;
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
