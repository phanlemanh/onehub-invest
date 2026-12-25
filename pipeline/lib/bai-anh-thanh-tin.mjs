// bai-anh-thanh-tin.mjs — GT9 `bai-anh-thanh-tin-s03`: bài S03 chỉ có ảnh, chưa ghép vào tin chữ, thành tin từ nhãn đọc gộp
// đã có (`silver_labels`, `dg3-s03-v3`) qua bộ luật xác định. Ngoại lệ luật 7 do Mạnh chốt «Tự vào kho» 18/11 (ADR-0018).
// Không gọi model, không gọi mạng. Công tắc `s03_image_read_switch` mặc định tắt; tắt hoặc thiếu bảng thì không làm gì.
// Lỗi đọc hay ghi thì ném lỗi: danh sách rỗng giữa lượt sẽ làm đối soát cho nghỉ hàng loạt tin đọc từ ảnh (thiết kế, QĐ9).
import { laChiAnh, ganBaiAnh } from "./gop-anh.mjs";
import { extractPhones, repostKey } from "../transform-zalo.mjs";
import { KIND } from "./vocab.generated.mjs";

export const RULE_VERSION = "bai-anh@1";
export const PROMPT_VERSION = "dg3-s03-v3";

const LOAI = new Set(Object.values(KIND));
// Tiền giảm trong trích dẫn giá: «cắt hẳn 1,7 tỉ», «tiền giảm», «hoàn lại», «hỗ trợ». «cắt lỗ» là lời rao, giá căn vẫn đúng.
const TIEN_GIAM = /(?<![\p{L}])(?:cắt(?!\s*lỗ)|tiền giảm|hoàn lại|hỗ trợ)(?![\p{L}])/iu;
const LECH_GIA_TRUNG = 0.02;
const KHOANG_GIA_TRAN = 0.1;

const giaTri = (o, k) => o?.[k]?.v ?? null;
const soNguyenDuong = (v) => (typeof v === "number" && Number.isInteger(v) && v > 0 ? v : null);
const soDuong = (v) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);
const soPhong = (v) => (typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : null);

/** Lý do giá phi lý theo loại tin (cùng trần với lyDoGiaPhiLy của transform, thêm sàn). */
function giaPhiLy(kind, gia) {
  if (kind === KIND.rent_lt) return gia >= 1e9 || gia < 1e6;
  return gia > 100e9 || gia < 2e8;
}

/**
 * Xét một nhãn đọc gộp. Hàm thuần.
 * @param {{ listing_intent: string, json_ok: boolean, o: object|null }} nhan
 * @returns {{ ok: true, doc: { kind: string, priceVnd: number, areaM2: number|null, bedrooms: number|null, phone: string|null, ma: string[] } }
 *         | { ok: false, reason: string }}
 */
export function xetNhan(nhan) {
  const o = nhan?.o;
  if (!nhan?.json_ok || !o || typeof o !== "object") return { ok: false, reason: "nhan-loi" };
  if (nhan.listing_intent !== "offer") return { ok: false, reason: "khong-phai-tin-rao" };
  const kind = giaTri(o, "kind");
  if (!LOAI.has(kind)) return { ok: false, reason: "thieu-loai" };
  const gia = soNguyenDuong(giaTri(o, "price_min_vnd"));
  if (gia == null) return { ok: false, reason: "thieu-gia" };
  if (giaPhiLy(kind, gia)) return { ok: false, reason: "gia-phi-ly" };
  const giaMax = soNguyenDuong(giaTri(o, "price_max_vnd"));
  if (giaMax != null && giaMax > gia * (1 + KHOANG_GIA_TRAN)) return { ok: false, reason: "khoang-gia-rong" };
  if (TIEN_GIAM.test(`${o.price_min_vnd?.trich ?? ""}`)) return { ok: false, reason: "nghi-tien-giam" };
  // Bảng tính của chủ đầu tư ghi giá tới từng đồng; giá chào thật tròn tới chục nghìn.
  if (gia % 10_000 !== 0) return { ok: false, reason: "nghi-bang-tinh" };
  if (giaTri(o, "multi_unit") === "yes") return { ok: false, reason: "nhieu-can" };
  const sdt = giaTri(o, "seller_phone");
  const toa = giaTri(o, "building");
  return {
    ok: true,
    doc: {
      kind, priceVnd: gia, areaM2: soDuong(giaTri(o, "area_m2")), bedrooms: soPhong(giaTri(o, "bedrooms")),
      phone: typeof sdt === "string" ? extractPhones(sdt)[0] ?? null : null,
      ma: typeof toa === "string" && toa.trim() ? [toa.trim()] : [],
    },
  };
}

/** Dấu nội dung của nhãn để nhận ra hai nhãn khác nhau trên cùng tệp. */
const dauNhan = (n) => `${n.listing_intent}|${giaTri(n.o, "kind")}|${giaTri(n.o, "price_min_vnd")}|${giaTri(n.o, "bedrooms")}`;

/**
 * Nhãn cho một bài: nhãn riêng của bài thắng; không có thì nhãn qua băm tệp. Tệp mang các nhãn khác nội dung là xung đột.
 * @param {{ post_id: string, bam: string[] }} bai
 * @param {Map<string, object>} nhanBai post_id → nhãn
 * @param {Map<string, object[]>} nhanBam sha256 → các nhãn (theo labeled_at)
 * @returns {{ nhan: object, xungDot: boolean } | null}
 */
export function chonNhanChoBai(bai, nhanBai, nhanBam) {
  const rieng = nhanBai.get(bai.post_id);
  const ds = (bai.bam ?? []).flatMap((b) => nhanBam.get(b) ?? []);
  // Các nhãn cùng nội dung trên một bộ ảnh là cùng một căn; chọn nhãn có label_id nhỏ nhất để mọi bài của bộ ảnh ra cùng
  // một khoá gom — model đọc mã toà khác nhau giữa các nhãn từng tách một căn thành hai tin (E10 30/11: 63 căn).
  const nhoNhat = (xs) => xs.reduce((a, b) => (b.label_id < a.label_id ? b : a));
  if (rieng) {
    const cung = ds.filter((n) => dauNhan(n) === dauNhan(rieng));
    return { nhan: nhoNhat([rieng, ...cung]), xungDot: false };
  }
  if (!ds.length) return null;
  const xungDot = new Set(ds.map(dauNhan)).size > 1;
  return { nhan: xungDot ? ds[0] : nhoNhat(ds), xungDot };
}

/**
 * Bài ảnh trùng một tin chữ: cùng người đăng hoặc cùng SĐT, cùng loại tin, giá lệch trong 2%, số phòng không mâu thuẫn.
 * @param {{ kind: string, priceVnd: number, bedrooms: number|null }} doc
 * @param {{ senderId: string|null, phone: string|null }} nguoi
 * @param {{ kind: string, priceVnd: number|null, bedrooms: number|null, phones?: string[]|null, post: { sender_id?: string|null } }[]} baiChu
 */
export function trungTinChu(doc, nguoi, baiChu) {
  return baiChu.some((c) => {
    const cungNguoi = (nguoi.senderId && c.post?.sender_id === nguoi.senderId) || (nguoi.phone && (c.phones ?? []).includes(nguoi.phone));
    if (!cungNguoi || c.kind !== doc.kind || !c.priceVnd) return false;
    if (Math.abs(c.priceVnd - doc.priceVnd) / doc.priceVnd > LECH_GIA_TRUNG) return false;
    return doc.bedrooms == null || c.bedrooms == null || c.bedrooms === doc.bedrooms;
  });
}

/** Mốc đầu ngày Việt Nam (UTC+7) của `from_date`; null là không chặn ngày. */
export function tuNgayVn(fromDate) {
  return fromDate ? new Date(`${fromDate}T00:00:00+07:00`) : null;
}

/** Dòng parsed cho bước gom, cùng hình với dòng của tin chữ trong transform-zalo. */
function dongParsed(doc, post, senderId) {
  return {
    kind: doc.kind, priceVnd: doc.priceVnd, areaM2: doc.areaM2, bedrooms: doc.bedrooms,
    pricePerm2Vnd: doc.areaM2 ? Math.round(doc.priceVnd / doc.areaM2) : null,
    phuong: null, areaId: null, phone: doc.phone, phones: doc.phone ? [doc.phone] : [], ma: doc.ma,
    block: null, unit: null, floor: null, floorBand: null, trichTang: null, loaiHinh: null, nguonLoaiHinh: null,
    confidence: "medium", nguonBai: "doc-tu-anh",
    post: { ...post, sender_id: senderId },
  };
}

/**
 * Lõi xét cả lượt, hàm thuần.
 * @param {{ posts: object[], parsed: object[], nhan: object[], tep: Map<string, string[]>, fromDate: string|null, khoaChu?: Set<string> }} vao
 *   `parsed` là dòng tin chữ của lượt; `nhan` theo labeled_at tăng dần; `tep` post_id → băm tệp ảnh.
 * @returns {{ parsed: object[], so: object[], dem: Record<string, number>, khoaBai: Map<string, string> }}
 */
export function xetBaiAnh({ posts, parsed, nhan, tep, fromDate, khoaChu }) {
  const baiChu = parsed.filter((p) => p.confidence !== "low" && p.nguonBai !== "doc-tu-anh");
  const coTin = new Set(baiChu.map((p) => p.post.post_id));
  // Chỉ mục tin chữ theo người đăng và SĐT: trungTinChu chỉ xét tin chữ cùng người, nên dò cả danh sách cho mỗi bài ảnh là
  // O(bài ảnh × tin chữ) — E10 30/11 đo phần này là chỗ chậm thêm chính của lượt bật.
  const chuTheo = new Map();
  const them = (k, c) => { if (!chuTheo.has(k)) chuTheo.set(k, []); chuTheo.get(k).push(c); };
  for (const c of baiChu) {
    if (c.post?.sender_id) them(`s:${c.post.sender_id}`, c);
    for (const sdt of new Set(c.phones ?? [])) them(`p:${sdt}`, c);
  }
  const chuCua = (senderId, phone) => [...new Set([...(senderId ? chuTheo.get(`s:${senderId}`) ?? [] : []),
    ...(phone ? chuTheo.get(`p:${phone}`) ?? [] : [])])];
  const khoa = khoaChu ?? new Set(baiChu.map((p) => repostKey(p, p.post)));
  const chu = posts.filter((p) => !laChiAnh(p.text));
  const anh = posts.filter((p) => laChiAnh(p.text));
  const gan = ganBaiAnh(chu, anh);
  const moc = tuNgayVn(fromDate);
  const bamCua = (id) => [...new Set((tep.get(id) ?? []).filter((b) => typeof b === "string" && b))];

  const nhanBai = new Map();
  const nhanBam = new Map();
  const baiTheoId = new Map(posts.map((p) => [p.post_id, p]));
  for (const n of nhan) {
    nhanBai.set(n.post_id, n);
    if (!baiTheoId.has(n.post_id)) continue;
    for (const b of bamCua(n.post_id)) {
      if (!nhanBam.has(b)) nhanBam.set(b, []);
      nhanBam.get(b).push(n);
    }
  }

  const chuaGhep = anh
    .filter((p) => !(gan.has(p.post_id) && coTin.has(gan.get(p.post_id))))
    .filter((p) => !moc || new Date(p.posted_at) >= moc)
    .sort((a, b) => new Date(a.posted_at) - new Date(b.posted_at) || (a.post_id < b.post_id ? -1 : 1));

  const out = [], so = [], dem = {}, khoaBai = new Map();
  const neo = new Map(); // label_id → người đăng bài sớm nhất mang nhãn đó
  const ghi = (p, chon, bam, reason) => {
    const n = chon.nhan;
    so.push({
      post_id: p.post_id, label_id: n.label_id, label_post_id: n.post_id, model: n.model, prompt_version: n.prompt_version,
      file_sha256: bam, rule_version: RULE_VERSION, outcome: reason ? "rejected" : "accepted", reason,
    });
    const k = reason ?? "nhan";
    dem[k] = (dem[k] ?? 0) + 1;
  };
  for (const p of chuaGhep) {
    const bam = bamCua(p.post_id);
    const chon = chonNhanChoBai({ post_id: p.post_id, bam }, nhanBai, nhanBam);
    if (!chon) continue;
    if (!neo.has(chon.nhan.label_id)) neo.set(chon.nhan.label_id, p.sender_id ?? null);
    if (chon.xungDot) { ghi(p, chon, bam, "nhan-xung-dot"); continue; }
    const r = xetNhan(chon.nhan);
    if (!r.ok) { ghi(p, chon, bam, r.reason); continue; }
    const senderId = neo.get(chon.nhan.label_id) ?? p.sender_id ?? null;
    if (!senderId && !r.doc.phone) { ghi(p, chon, bam, "thieu-nguoi-dang"); continue; }
    // GT17 AC-10: dấu bộ ảnh cho bước gom hai tầng — trọn tập băm tệp cộng nhãn đã chọn. Trùng một phần hay lồng nhau thì khác dấu; không có băm thì không có dấu.
    const dong = { ...dongParsed(r.doc, p, senderId), boAnh: bam.length ? `${chon.nhan.label_id}|${[...bam].sort().join(",")}` : null };
    const k = repostKey(dong, dong.post);
    khoaBai.set(p.post_id, k);
    // So trùng theo CẢ người neo (người của tin gộp, AC-4) lẫn người đăng thật của bài: B đăng lại bộ ảnh A đăng trước mà B có tin
    // chữ riêng cho đúng căn đó thì bài của B vẫn phải đụng tin chữ của B (S4 vòng 2, AC-5). Bài không có người đăng: chỉ người neo.
    const nguoiSo = [...new Set([senderId, p.sender_id ?? senderId])];
    const trung = nguoiSo.some((s) => khoa.has(repostKey(dong, { ...dong.post, sender_id: s }))
      || trungTinChu(r.doc, { senderId: s, phone: r.doc.phone }, chuCua(s, r.doc.phone)));
    if (trung) { ghi(p, chon, bam, "trung-tin-chu"); continue; }
    ghi(p, chon, bam, null);
    out.push(dong);
  }
  return { parsed: out, so, dem, khoaBai };
}

/**
 * Đọc công tắc, nhãn, băm tệp; xét; ghi sổ dấu vết. Công tắc tắt hoặc thiếu bảng: trả rỗng, không ghi gì.
 * Người gọi giữ transaction. Lỗi đọc hay ghi thì ném.
 * @param {import("pg").Client} client
 * @param {{ posts: object[], parsed: object[] }} vao
 */
export async function baiAnhThanhBaiDoc(client, { posts, parsed }) {
  // Lỗi mang tên điểm hỏng để log của lượt nêu rõ (AC-7); vẫn ném để transaction của transform hoàn lại.
  const buoc = async (diem, fn) => {
    try { return await fn(); } catch (e) { throw new Error(`GT9 bài ảnh: lỗi ${diem}: ${e.message}`, { cause: e }); }
  };
  const rong = { parsed: [], dem: {} };
  const { rows: [co] } = await client.query(
    "SELECT to_regclass('s03_image_read_switch') IS NOT NULL AND to_regclass('s03_image_post_reads') IS NOT NULL AS ok",
  );
  if (!co.ok) return rong;
  const { rows: [cong] } = await client.query(
    "SELECT enabled, to_char(from_date, 'YYYY-MM-DD') AS from_date FROM s03_image_read_switch LIMIT 1",
  );
  if (!cong?.enabled) return rong;

  const { rows: nhan } = await buoc("đọc nhãn", () => client.query(
    `SELECT label_id, post_id, model, prompt_version, listing_intent, json_ok, probabilities->'o' AS o
       FROM silver_labels WHERE source_code = 'S03' AND prompt_version = $1
      ORDER BY labeled_at, label_id`,
    [PROMPT_VERSION],
  ));
  const { rows: tepBai } = await buoc("đọc băm", () => client.query(
    `SELECT DISTINCT ON (post_id) post_id,
            CASE WHEN jsonb_typeof(media_files) = 'array'
                 THEN (SELECT coalesce(array_agg(f->>'sha256') FILTER (WHERE f->>'sha256' IS NOT NULL), '{}')
                         FROM jsonb_array_elements(media_files) f)
                 ELSE '{}'::text[] END AS bam
       FROM stg_zalo_posts WHERE media_files IS NOT NULL
      ORDER BY post_id, captured_at DESC`,
  ));
  const tep = new Map(tepBai.map((r) => [r.post_id, r.bam]));
  const r = xetBaiAnh({ posts, parsed, nhan, tep, fromDate: cong.from_date });
  if (r.so.length) {
    await buoc("ghi sổ", () => client.query(
      `INSERT INTO s03_image_post_reads AS s
              (post_id, label_id, label_post_id, model, prompt_version, file_sha256, rule_version, outcome, reason)
       SELECT post_id, label_id, label_post_id, model, prompt_version, file_sha256, rule_version, outcome, reason
         FROM jsonb_to_recordset($1::jsonb) AS x(post_id text, label_id bigint, label_post_id text, model text,
              prompt_version text, file_sha256 text[], rule_version text, outcome text, reason text)
       ON CONFLICT (post_id) DO UPDATE SET
              label_id = EXCLUDED.label_id, label_post_id = EXCLUDED.label_post_id, model = EXCLUDED.model,
              prompt_version = EXCLUDED.prompt_version, file_sha256 = EXCLUDED.file_sha256,
              rule_version = EXCLUDED.rule_version, outcome = EXCLUDED.outcome, reason = EXCLUDED.reason, read_at = now()`,
      [JSON.stringify(r.so)],
    ));
  }
  console.log(`bài ảnh đọc từ nhãn (GT9): ${r.parsed.length} vào bước gom, sổ ${r.so.length} dòng ${JSON.stringify(r.dem)}`);
  return { parsed: r.parsed, dem: r.dem };
}
