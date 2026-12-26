import { createHash, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { dirname, join } from "node:path";
import { mkdir, readFile, writeFile } from "node:fs/promises";

import { SnapshotWriter, HO_SO_SCHEMA_VERSION, KENH_TIN_SCHEMA_VERSION } from "../core/storage.js";
// U1(9): hằng schemaVersion hai kênh S03 khai ở core/storage.ts — server không
// khai lại giá trị, chỉ re-export cho người dùng cũ của API này.
export { HO_SO_SCHEMA_VERSION, KENH_TIN_SCHEMA_VERSION } from "../core/storage.js";
import { ghiLanThu, NGUON_THEO_AGENT } from "../core/lan-thu.js";
import { DEFAULTS as MEDIA_DEFAULTS, fetchMessageMedia, parseHostSuffixes, type MediaFetchOptions } from "../core/media-fetch.js";
import type { RawItem } from "../core/types.js";

/**
 * Collector API — POST /agent-report (ADR-0006 sửa đổi bởi ADR-0007).
 *
 * Agent (OpenClaw) đẩy tin nhóm S03: KHÔNG ghi DB trực tiếp — buffer in-memory
 * rồi flush thành raw snapshot theo DATA-CONTRACT (source S03, gzip +
 * sha256 manifest). Transform/canonical là việc của pipeline, chạy trên raw.
 *
 * Fail closed: không có key nào được cấu hình → từ chối mọi request.
 * Dedup: sourceId = sha256(group|ts|text) — agent retry mạng không nhân bản.
 * `extracted` của agent là dữ liệu ngoài → lưu NGUYÊN VẬN trong payload để
 * benchmark đối chiếu; canonical không bao giờ tin nó.
 */

export type AgentMediaFact = { path?: string | null; url?: string | null; type?: string | null };
/** Kev-nhãn (claudedp-2310-11): điểm gate đi CÙNG tin — p=null khi gate down. */
export type AgentKevFact = { p: number | null; model: string; threshold: number; at: string };
export type AgentMessage = {
  id?: string;
  text: string;
  ts: string;
  extracted?: unknown;
  senderName?: string | null;
  senderId?: string | null;
  conversationId?: string | null;
  media?: AgentMediaFact[];
  kev?: AgentKevFact | null;
  // ma-album-s03 (AC-4): khoá album từ handler — sai dạng bị bỏ ở albumMetaOf
  albumMeta?: unknown;
};

export type AgentReportBody = {
  agent_id: string;
  group: string;
  messages: AgentMessage[];
};

export type IngestResult = { status: number; body: Record<string, unknown> };

export type AgentServerOptions = {
  snapshotRoot: string;
  /** Dedup sống qua restart: id đã thấy lưu stateDir/agent-seen.json. */
  stateDir?: string;
  city: string;
  keys: string[];
  flushAfterItems?: number; // default 50
  /** Trần số tin mỗi lô ở tầng HTTP — vượt thì 413 rõ ràng để agent chia nhỏ
   *  gửi lại (claudedp-2510-2). ingest() nội bộ không bị trần này. */
  maxBatchItems?: number; // default 1000
  /** Ghi đè tuỳ chọn tải media (mặc định: *.zdn.vn + *.r2.dev, ≤10MB, timeout 10s). */
  media?: MediaFetchOptions;
  /** Ghi một dòng log vận hành (mặc định console.log). */
  log?: (line: string) => void;
};

/** ZC15: tệp hậu tố host ảnh thêm của máy thu, trong stateDir (gitignored). */
export const MEDIA_HOST_SUFFIXES_FILE = "media-host-suffixes.txt";
/** ZC15: biến môi trường hậu tố host ảnh thêm (phẩy). */
export const MEDIA_HOST_SUFFIXES_ENV = "ONEINVEST_MEDIA_HOST_SUFFIXES";

/** Đọc body gộp BUFFER rồi decode một lần — nối chuỗi từng chunk sẽ corrupt
 *  ký tự đa byte bị chặn ngang ranh giới chunk (payload phải NGUYÊN VẬN). */
export async function readBody(req: { on: Function }): Promise<string> {
  const chunks: Buffer[] = [];
  req.on("data", (c: Buffer) => chunks.push(c));
  await new Promise<void>((done) => req.on("end", done));
  return Buffer.concat(chunks).toString("utf8");
}

const SEEN_CAP = 5000;

/** Còn ít hơn ngưỡng này tới deadline shutdown → bỏ/huỷ bước media (tin > ảnh). */
const MEDIA_CUTOFF_MS = 10_000;

function keyOk(keys: string[], auth: string | null): boolean {
  if (keys.length === 0 || !auth) return false; // fail closed
  const given = Buffer.from(auth.replace(/^Bearer\s+/i, ""));
  return keys.some((k) => {
    const want = Buffer.from(k);
    return given.length === want.length && timingSafeEqual(given, want);
  });
}

export async function createAgentServer(opts: AgentServerOptions) {
  const { snapshotRoot, city, keys } = opts;
  const flushAfterItems = opts.flushAfterItems ?? 50;
  const maxBatchItems = opts.maxBatchItems ?? 1000;

  let buffer: RawItem[] = [];
  const seen = new Set<string>();
  /** Mirror `seen` theo thứ tự recency (cũ → mới): id từ state load vào trước,
   *  id ingest vào sau. Cap 5000 id MỚI NHẤT thực hiện ở flush — mỗi vòng xoá
   *  đúng 1 phần tử nên luôn kết thúc (claudedp-2510-2). */
  const seenOrder: string[] = [];
  let writer: SnapshotWriter | null = null;
  let flushing: Promise<{ snapshotId: string } | null> | null = null;
  /** AbortController của lượt flush ĐANG CHẠY (P2): caller muộn truyền
   *  deadlineAt vẫn huỷ được ảnh của chính lượt đó qua flush(). */
  let flushAbort: AbortController | null = null;
  let duplicatesTotal = 0;
  let acceptedTotal = 0;
  /** ZC7: hàng đợi ghi mốc lần thu per nguồn — cùng nguồn ghi tuần tự,
   *  khác nguồn song song; test đợi qua lanThuXong(). */
  const lanThuChain: Record<string, Promise<void>> = {};

  // Dedup sống qua restart (review I3): nạp id đã thấy từ stateDir
  const stateFile = opts.stateDir ? join(opts.stateDir, "agent-seen.json") : null;
  if (stateFile) {
    try {
      const arr = JSON.parse(await readFile(stateFile, "utf8")) as string[];
      // 2510-2 MỞ LẠI: bản state CŨ ghi [...seen, ...newIds] có id TRÙNG —
      // nạp thô làm seenOrder dài hơn seen; khi cắt cap xoá MỘT bản thì id
      // biến mất khỏi seen dù bản sao mới còn trong hàng → mất khử trùng,
      // gửi lại được nhận thêm và tự lặp. Bỏ trùng lúc nạp, GIỮ LẦN CUỐI.
      const lanCuoi = new Map<string, number>();
      arr.forEach((id, i) => lanCuoi.set(id, i));
      for (const [i, id] of arr.entries()) {
        if (lanCuoi.get(id) !== i) continue;
        seen.add(id);
        seenOrder.push(id);
      }
    } catch { /* chưa có file — lần đầu */ }
  }

  // ZC15: hậu tố host ảnh thêm do máy thu khai — tên miền nguồn là tầng A
  // nên chỉ nằm trong tệp local / biến môi trường, không trong mã. Log chỉ
  // in SỐ hậu tố, không in tên.
  let hostFile = "";
  if (opts.stateDir) {
    try {
      hostFile = await readFile(join(opts.stateDir, MEDIA_HOST_SUFFIXES_FILE), "utf8");
    } catch { /* không có tệp — chỉ danh sách mặc định */ }
  }
  const extraHosts = parseHostSuffixes(
    [hostFile, process.env[MEDIA_HOST_SUFFIXES_ENV] ?? ""].join("\n"),
  );
  const baseHosts = opts.media?.allowedHostSuffixes ?? MEDIA_DEFAULTS.allowedHostSuffixes;
  const mediaOpts: MediaFetchOptions = {
    ...(opts.media ?? {}),
    allowedHostSuffixes: [...baseHosts, ...extraHosts.filter((h) => !baseHosts.includes(h))],
  };
  (opts.log ?? console.log)(
    `media: ${baseHosts.length} hậu tố mặc định + ${extraHosts.length} hậu tố thêm từ máy`,
  );

  // ZC1 (claudedp-2310-14): tin CHỈ CÓ ẢNH (text rỗng) — hai tin cùng nhóm
  // cùng ts đụng nhau ở công thức cũ, tin sau bị bỏ ở dedup. Thêm sender +
  // danh sách URL/path media PHỤ SAU text rỗng để tách. Tin CÓ TEXT (dù kèm
  // ảnh) GIỮ NGUYÊN id cũ — không đổi id các tin đã có.
  // ZC1 nối tiếp (claudedp-2310-6): media hỏng (không mảng / phần tử rác)
  // bị LỌC làm lành thay vì làm 500 cả lô; url/path chuẩn hoá (trim + bỏ
  // query/fragment rỗng) và SORT trước băm — thứ tự media không ổn định
  // phải không tạo id mới. Tin CÓ TEXT giữ nguyên công thức legacy.
  const normMedia = (media: unknown): AgentMediaFact[] => {
    if (!Array.isArray(media)) return [];
    return media.filter(
      (m): m is AgentMediaFact =>
        typeof m === "object" &&
        m !== null &&
        (typeof (m as AgentMediaFact).url === "string" || typeof (m as AgentMediaFact).path === "string"),
    );
  };
  // An toàn kiểu (vòng 2 mở lại): đầu vào có thể là số/object từ media rác;
  // chọn CHUỖI ĐẦU TIÊN — url string có nội dung (sau norm) thì dùng, không thì
  // path string, không thì rỗng. Giải quyết {url:5} (5.trim() nổ) và
  // {url:"",path:"/a"} vs {url:"",path:"/b"} (url rỗng che path → gộp nhầm).
  const normRef = (x: unknown): string =>
    typeof x === "string" ? x.trim().replace(/[?#]+$/, "") : "";
  const mediaRefOf = (m: AgentMediaFact): string => {
    const u = normRef(m.url);
    if (u) return u;
    return normRef(m.path);
  };
  const sourceIdOf = (
    group: string,
    ts: string,
    text: string,
    extra?: { senderId?: string | null; media?: AgentMediaFact[] },
  ) => {
    const h = createHash("sha256").update(`${group}|${ts}|${text}`);
    if (!text && extra) {
      const urls = (extra.media ?? [])
        .map((m) => mediaRefOf(m))
        .filter(Boolean)
        .sort()
        .join(",");
      h.update(`|${extra.senderId ?? ""}|${urls}`);
    }
    return h.digest("hex").slice(0, 32);
  };

  function ingest(body: unknown, auth: string | null): IngestResult {
    if (!keyOk(keys, auth)) return { status: 401, body: { error: "unauthorized" } };
    if (typeof body !== "object" || body === null) {
      return { status: 400, body: { error: "body phải là JSON object" } };
    }
    const b = body as Partial<AgentReportBody>;
    // ZC7 (claudedp-1712-6): messages CÓ THỂ RỖNG — lô rỗng là beat «lượt thu
    // không có bài mới» từ nguồn (hook Zalo xả spool rỗng): không buffer gì,
    // chỉ ghi mốc lần thu gần nhất. Lô rỗng thiếu agent_id/group vẫn 400.
    if (!b.agent_id || !b.group || !Array.isArray(b.messages)) {
      return { status: 400, body: { error: "cần agent_id, group, messages (mảng, có thể rỗng để beat lượt-rỗng)" } };
    }
    for (const m of b.messages) {
      if (!m || typeof m.text !== "string" || typeof m.ts !== "string") {
        return { status: 400, body: { error: "mỗi message cần text + ts" } };
      }
    }
    // ma-album-s03 (AC-4): khoá album hợp lệ = object có group_layout_id +
    // id_in_group dạng chuỗi (handler đã lọc thô; đây là lớp cuối). Sai dạng
    // → bỏ trường, bài VẪN được nhận.
    const albumMetaOf = (m: { albumMeta?: unknown }) => {
      const a = m?.albumMeta;
      if (!a || typeof a !== "object" || Array.isArray(a)) return null;
      const r = a as Record<string, unknown>;
      if (typeof r.group_layout_id !== "string" || typeof r.id_in_group !== "string") return null;
      // chỉ giữ đúng 6 khoá DATA-CONTRACT khai — snapshot bất biến không mang khoá lạ
      const kq: Record<string, unknown> = { group_layout_id: r.group_layout_id, id_in_group: r.id_in_group };
      if (typeof r.total_item_in_group === "number") kq.total_item_in_group = r.total_item_in_group;
      if (typeof r.is_group_layout === "boolean") kq.is_group_layout = r.is_group_layout;
      if (typeof r.child_number === "number") kq.child_number = r.child_number;
      if (typeof r.msg_type === "string") kq.msg_type = r.msg_type;
      return kq;
    };
    let accepted = 0;
    let duplicates = 0;
    for (const m of b.messages!) {
      // ZC1 nối tiếp (mở lại 2310-6): trim CHỈ để quyết định media-only;
      // băm tin chữ bằng text NGUYÊN BẢN (giữ id legacy), media làm lành
      // CHỈ dùng cho băm — payload giữ nguyên vẹn như nhận (DATA-CONTRACT).
      const textTrimmedEmpty = m.text.trim() === "";
      const mediaForHash = textTrimmedEmpty ? normMedia(m.media) : undefined;
      const sourceId = sourceIdOf(
        b.group!,
        m.ts,
        textTrimmedEmpty ? "" : m.text,
        { senderId: m.senderId, media: mediaForHash },
      );
      if (seen.has(sourceId)) {
        duplicates++;
        continue;
      }
      // Không cap seen ở đây: cap tại ingest làm rối thứ tự recency (id chưa
      // flush bị xoá sớm rồi phải thêm lại). Bộ nhớ tự gián: buffer flush ở
      // flushAfterItems và lô HTTP bị trần maxBatchItems; seen chỉ vượt
      // SEEN_CAP tạm thời tới lượt flush gần nhất, tại đó bị cap về 5000.
      seen.add(sourceId);
      seenOrder.push(sourceId);
      buffer.push({
        source: "zalo-agent",
        sourceId,
        kind: "post",
        fetchedAt: new Date().toISOString(),
        payload: {
          text: m.text,
          group: b.group,
          agent_id: b.agent_id,
          extracted: m.extracted,
          // G1: người đăng + media (PII tầng A — chỉ máy local, không sync)
          senderName: m.senderName ?? null,
          senderId: m.senderId ?? null,
          conversationId: m.conversationId ?? null,
          media: m.media ?? null,
        },
        meta: {
          city,
          agent: b.agent_id,
          group: b.group,
          ts: m.ts,
          // Kev-nhãn: điểm gate là DỮ LIỆU đi cùng tin (p=null = gate down),
          // quyết định dùng p ở đâu nằm ở transform — không lọc ở collector.
          ...(m.kev ? { kev: m.kev } : {}),
          ...(albumMetaOf(m) ? { albumMeta: albumMetaOf(m) } : {}),
        },
      });
      accepted++;
    }
    acceptedTotal += accepted;
    duplicatesTotal += duplicates;
    // ZC7 (claudedp-1712-6): mốc lần thu gần nhất của nguồn — ghi cho MỌI lô
    // hợp lệ, kể cả lô toàn tin trùng (lượt thu không có bài mới vẫn là một
    // lượt thu). Fire-and-forget qua hàng đợi tuần tự per nguồn (mốc cùng
    // nguồn không đảo thứ tự); agent_id lạ → không thuộc nguồn theo dõi, bỏ.
    // Lỗi ghi chỉ ra log — tín hiệu hỏng không được che mất tin.
    const nguonZc7 = NGUON_THEO_AGENT.get(b.agent_id); // Map.get — không trúng prototype chain (mở lại 1712-6)
    if (nguonZc7 && opts.stateDir) {
      lanThuChain[nguonZc7] = (lanThuChain[nguonZc7] ?? Promise.resolve())
        .then(async () => {
          await ghiLanThu(opts.stateDir!, nguonZc7, { tinMoi: accepted, tinTrung: duplicates });
        })
        .catch((err: unknown) => {
          (opts.log ?? console.log)(
            `lan-thu: ghi mốc nguồn ${nguonZc7} hỏng — ${err instanceof Error ? err.message : String(err)}`,
          );
        });
    }
    return { status: 202, body: { accepted, duplicates } };
  }

  async function doFlush(
    flushOpts?: { skipMedia?: boolean; deadlineAt?: number },
  ): Promise<{ snapshotId: string } | null> {
    if (buffer.length === 0) return null; // không ghi snapshot rỗng (Review Focus #4)
    writer ??= new SnapshotWriter(snapshotRoot, city, "zalo-agent", { schemaVersion: KENH_TIN_SCHEMA_VERSION });
    // BẢN CHÉP mảng: tin ingest vào giữa chừng (đang tải ảnh) không lọt vào
    // lượt này — nó nằm lại buffer cho lần flush sau, có ảnh của nó.
    const items = buffer.slice();
    // N1 media: URL ảnh CDN S03 CÓ HẠN — tải về máy TRƯỚC khi gzip items
    // để meta.mediaFiles nằm trong items-*.json.gz. Fail-open: lỗi tải chỉ ghi
    // error trong meta; lỗi hệ thống bỏ qua bước media, tin vẫn phải chảy.
    // Shutdown: sát deadline → skipMedia (không bắt đầu tải); ĐANG tải thì
    // AbortSignal huỷ ở mốc còn MEDIA_CUTOFF tới deadlineAt — không để ảnh
    // treo kéo flush vượt deadline (claudedp-2310-3).
    // ac LUÔN được tạo (kể cả lượt không deadline — định kỳ/auto-flush) và
    // exposures qua flushAbort để một caller muộn truyền deadlineAt vẫn huỷ
    // được ảnh của CHÍNH lượt đang chạy (P2 vòng 3).
    const ac = new AbortController();
    flushAbort = ac;
    let mediaNote = "";
    if (flushOpts?.skipMedia) {
      mediaNote = "; media skipped: sát deadline shutdown";
    } else {
      let abortT: ReturnType<typeof setTimeout> | undefined;
      if (flushOpts?.deadlineAt) {
        const inMs = flushOpts.deadlineAt - Date.now() - MEDIA_CUTOFF_MS;
        abortT = setTimeout(() => ac.abort(), Math.max(0, inMs));
      }
      try {
        const w = writer;
        const stats = await fetchMessageMedia({
          items,
          putFile: (name, bytes) => w.addExtraFile(name, bytes),
          options: mediaOpts,
          signal: ac.signal,
        });
        if (stats.fetched > 0 || stats.failed > 0) {
          mediaNote = `; media fetched=${stats.fetched} failed=${stats.failed}`;
        }
      } catch (err) {
        mediaNote = `; media skipped: ${err instanceof Error ? err.message : String(err)}`;
      } finally {
        if (abortT) clearTimeout(abortT);
      }
    }
    if (flushAbort === ac) flushAbort = null;
    const ids = items.map((i) => i.sourceId);
    // KHÔNG clear buffer trước khi ghi xong — flush fail giữ items cho lần
    // sau (đã ack 202 không được mất âm thầm — review I1a)
    await writer.write(items);
    const manifest = await writer.finalize({
      discovered: items.length,
      captured: items.length,
      failed: 0,
      methods: { agentReport: items.length },
      notes: [`agent ingest; duplicates bỏ từ đầu chạy: ${duplicatesTotal}${mediaNote}`],
    });
    writer = null; // snapshot mới cho lần flush sau
    buffer = buffer.filter((i) => !ids.includes(i.sourceId));
    if (stateFile) {
      // Cap 5000 id MỚI NHẤT (claudedp-2510-2). Vòng cũ đếm seen.size +
      // newIds.length trong khi id mới ĐÃ nằm trong seen từ lúc ingest —
      // đếm trùng, và thân vòng chỉ xoá seen nên lượt flush >5000 id mới
      // xoá seen tới rỗng rồi quay mãi (chặn event loop, SIGTERM không chạy).
      // Giờ: một mảng thứ tự duy nhất, mỗi vòng xoá đúng 1 phần tử khỏi mảng
      // hữu hạn → luôn kết thúc; giữ đúng 5000 id mới nhất theo thứ tự ingest.
      while (seenOrder.length > SEEN_CAP) {
        seen.delete(seenOrder.shift() as string);
      }
      await mkdir(dirname(stateFile), { recursive: true });
      await writeFile(stateFile, JSON.stringify(seenOrder));
    }
    return { snapshotId: manifest.snapshotId };
  }

  /**
   * Single-flight: flush giờ chờ tải ảnh (vài chục giây tới vài phút) nên
   * hai nguồn kích — interval 60s và POST đủ flushAfterItems — có thể chồng
   * nhau. Đang có flush chạy thì caller sau chung đúng promise đó; không ghi
   * đôi snapshot, không finalize manifest hai lần. (Lượt đang chạy không đổi
   * theo flushOpts — shutdown sát deadline sẽ gọi lại lượt mới sau lượt này.)
   */
  function flush(
    flushOpts?: { skipMedia?: boolean; deadlineAt?: number },
  ): Promise<{ snapshotId: string } | null> {
    if (flushing) {
      // P2 (claudedp-2310-3 vòng 3): lượt ĐANG CHẠY (định kỳ 60s hoặc
      // auto-flush ≥50 tin) được bắt đầu KHÔNG deadline — shutdown tới muộn
      // truyền deadlineAt thì single-flight trả đúng promise cũ. Gắn nốt hẹn
      // giờ abort vào AbortController của chính lượt đó: còn < MEDIA_CUTOFF
      // tới mốc thì ảnh đang tải bị huỷ, tin vẫn chảy.
      if (flushOpts?.deadlineAt) {
        const ac = flushAbort;
        if (ac) {
          const inMs = flushOpts.deadlineAt - Date.now() - MEDIA_CUTOFF_MS;
          const t = setTimeout(() => ac.abort(), Math.max(0, inMs));
          t.unref?.(); // không giữ process vì timer này
        }
      }
      return flushing;
    }
    flushing = doFlush(flushOpts).finally(() => {
      flushing = null;
    });
    return flushing;
  }

  /** Bọc http: parse JSON, gọi ingest, auto-flush khi đủ flushAfterItems. */
  /** link-nguoi-ban-s03 (AC-5): nhận lô kết quả tra hồ sơ người bán — mỗi lô
   * thành MỘT snapshot S03 RIÊNG loại hồ sơ (source s03-ho-so), ghi mới
   * không sửa bản cũ; mỗi dòng chỉ mã tài khoản + username (hoặc rỗng) +
   * loại kết quả + thời điểm lấy — không PII nào khác (AC-4/AC-5). */
  async function handleHoSo(
    body: unknown,
    auth: string | null,
  ): Promise<{ status: number; body: unknown }> {
    if (!keyOk(keys, auth)) return { status: 401, body: { error: "unauthorized" } };
    const dong = (body as { dong?: unknown } | null)?.dong;
    if (!Array.isArray(dong) || dong.length === 0) {
      return { status: 400, body: { error: "dong phải là mảng không rỗng" } };
    }
    if (dong.length > maxBatchItems) {
      return { status: 413, body: { error: `lô quá lớn: ${dong.length} dòng vượt trần ${maxBatchItems}` } };
    }
    const LOAI = new Set(["co-username", "khong-username", "khong-ro", "khong-tim-thay"]);
    const items: RawItem[] = [];
    for (const row of dong) {
      const r = row as Record<string, unknown>;
      if (
        typeof r?.ma_tai_khoan !== "string" ||
        !/^\d{1,32}$/.test(r.ma_tai_khoan) ||
        typeof r?.username !== "string" ||
        r.username.length > 120 ||
        typeof r?.loai !== "string" ||
        !LOAI.has(r.loai) ||
        typeof r?.lay_luc !== "string" ||
        Number.isNaN(Date.parse(r.lay_luc))
      ) {
        return { status: 422, body: { error: "dong sai khuôn: cần ma_tai_khoan (số), username (chuỗi ≤120), loai (4 loại hợp lệ), lay_luc (ISO)" } };
      }
      items.push({
        source: "s03-ho-so",
        sourceId: `${r.ma_tai_khoan}__${r.lay_luc}`,
        kind: "ho-so",
        fetchedAt: r.lay_luc,
        payload: { ma_tai_khoan: r.ma_tai_khoan, username: r.username, loai: r.loai },
        meta: { city, loai_ket_qua: r.loai, ts: r.lay_luc },
      });
    }
    const writer = new SnapshotWriter(snapshotRoot, city, "s03-ho-so", { schemaVersion: HO_SO_SCHEMA_VERSION });
    await writer.write(items);
    await writer.finalize({
      discovered: items.length,
      captured: items.length,
      failed: 0,
      methods: { sellerLookup: items.length },
    });
    return { status: 202, body: { accepted: items.length, snapshotId: writer.snapshotId } };
  }

  async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const json = (status: number, body: unknown) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(body));
    };
    if (req.method === "POST" && req.url?.startsWith("/s03-ho-so")) {
      let hoSoBody: unknown;
      try {
        hoSoBody = JSON.parse(await readBody(req as unknown as { on: Function }));
      } catch {
        return json(400, { error: "JSON không hợp lệ" });
      }
      const r = await handleHoSo(hoSoBody, req.headers.authorization ?? null);
      return json(r.status, r.body);
    }
    if (req.method !== "POST" || !req.url?.startsWith("/agent-report")) {
      return json(404, { error: "not found" });
    }
    let body: unknown;
    try {
      body = JSON.parse(await readBody(req as unknown as { on: Function }));
    } catch {
      return json(400, { error: "JSON không hợp lệ" });
    }
    // 2510-2 MỞ LẠI: null là JSON hợp lệ — đọc .messages trên null ném
    // TypeError → 500, hook spool coi 5xx là tạm thời nên giữ tin gửi lại
    // mãi. Thân không phải object → 400 ngay.
    if (!body || typeof body !== "object") {
      return json(400, { error: "thân yêu cầu phải là object JSON" });
    }
    // Trần lô (claudedp-2510-2): chặn TRƯỚC ingest — lô khổng lồ không đầy
    // buffer/seen; 413 kèm giới hạn để agent chia nhỏ gửi lại.
    const msgCount = Array.isArray((body as Partial<AgentReportBody>).messages)
      ? (body as Partial<AgentReportBody>).messages!.length
      : 0;
    if (msgCount > maxBatchItems) {
      return json(413, {
        error: `lô quá lớn: ${msgCount} tin vượt trần ${maxBatchItems} tin mỗi lô — chia nhỏ rồi gửi lại`,
      });
    }
    const r = ingest(body, req.headers.authorization ?? null);
    if (r.status === 202 && buffer.length >= flushAfterItems) {
      const m = await flush();
      return json(r.status, { ...r.body, flushed: m?.snapshotId });
    }
    return json(r.status, r.body);
  }

  return { ingest, flush, handle, stats: () => ({ accepted: acceptedTotal, duplicates: duplicatesTotal, buffered: buffer.length }), ingestHoSo: handleHoSo, /** ZC7: đợi mọi mốc lần thu đang ghi (test dùng). */ lanThuXong: async () => { await Promise.all(Object.values(lanThuChain)); } };
}

export type AgentServer = ReturnType<typeof createAgentServer>;
