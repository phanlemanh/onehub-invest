/**
 * oneinvest-zalo-pipe — message:received (zalouser)
 * K1 (claudedp-2111-9): KHÔNG gọi cổng chấm nhãn nữa (mục 52 bỏ Kev; điểm kev cũ
 * chỉ để GẮN NHÃN, không lọc — nhãn vẫn gửi với p=null, khuôn trường kev giữ nguyên).
 * đẩy vào collector kèm điểm kev; quyết định dùng p nằm ở transform. Không
 * ném lỗi — hook quan sát, tác dụng phụ phải tự im lặng.
 *
 * ZC6 (claudedp-2310-5 mở lại): TỰ CHỨA toàn bộ logic spool/kev — hook chạy
 * trong tiến trình gateway, KHÔNG import từ bản build collector (đường tương
 * đối chết khi cài vào ~/.openclaw/hooks/; build collector đổi giữa chừng
 * cũng không ảnh hưởng hook). Tên file spool là HASH RIÊNG (không tự đoán
 * sourceId của server — server tự dedup khi gửi lại).
 */
import { appendFile, readFile, writeFile, mkdir, readdir, rename, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { join } from "node:path";

const API = process.env.ONEINVEST_API_URL ?? "http://127.0.0.1:9210";
const KEY_FILE = join(homedir(), ".openclaw/credentials/oneinvest-agent.key");
const LOG = join(homedir(), ".openclaw/logs/oneinvest-zalo-pipe.log");
// Spool từng-tin-một-file (append-only, O_EXCL). Chỉ máy local (PII tầng A).
const SPOOL_DIR = process.env.ONEINVEST_HOOK_SPOOL ?? join(homedir(), ".openclaw/spool/oneinvest-zalo-pipe");
const THRESHOLD = 0.9;

const log = (line) =>
  appendFile(LOG, `${new Date().toISOString()} ${line}\n`).catch(() => {});

// ---- spool ZC6: hash riêng chỉ để ĐẶT TÊN file (idempotent khi gửi lại
// trùng) — dedup thật nằm ở collector (sourceId server), không sao chép
// công thức của server (mở lại 2310-5: hai công thức sẽ lệch khi server đổi).
const normRef = (s) => String(s ?? "").trim().replace(/[?#]+$/, "");
const spoolFileFor = (group, message) => {
  const urls = (message.media ?? [])
    .map((m) => normRef(m.url ?? m.path))
    .filter(Boolean)
    .sort()
    .join(",");
  const h = createHash("sha256")
    .update([group, message.ts, message.text, message.senderId ?? "", urls].join("|"))
    .digest("hex")
    .slice(0, 32);
  return join(SPOOL_DIR, `${h}.json`);
};

async function spoolPut(group, message) {
  await mkdir(SPOOL_DIR, { recursive: true }).catch(() => {});
  await writeFile(spoolFileFor(group, message), JSON.stringify({ group, message }), {
    flag: "wx",
  }).catch((e) => {
    if (e?.code !== "EEXIST") throw e; // tin trùng đã nằm spool — im
  });
}

// Trả {status, body, ok} — body 60 ký tự đầu cho KHUÔN LOG CŨ
// 'post <status> <body> group=…' (vòng 3: 5 nơi đọc ' post 202' + '"accepted":'
// gồm push-ops-facts, collections-queries silent-gate, audit-all, harness kev-nhan).
async function postOne(key, group, message) {
  try {
    const r = await fetch(`${API}/agent-report`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({ agent_id: "openclaw-hook", group, messages: [message] }),
      signal: AbortSignal.timeout(8_000),
    });
    const body = (await r.text()).slice(0, 60);
    return { status: r.status, body, ok: r.ok };
  } catch {
    return { status: 0, body: "", ok: false }; // status 0 = mạng/timeout
  }
}

// ZC7 (claudedp-1712-6): beat «lượt thu không có bài mới» — khi xả spool mà
// KHÔNG có tin nào (spool rỗng/chưa có thư mục) vẫn POST một lô rỗng để
// collector ghi mốc lần thu gần nhất của nguồn. CHỈ POST tới collector API
// tại máy (API = 127.0.0.1:9210) — tuyệt đối KHÔNG gửi gì vào nhóm hay hội
// thoại Zalo (luật 8); không đổi cấu hình gateway/OpenClaw đang chạy.
async function beatLanThuRong(key) {
  try {
    const r = await fetch(`${API}/agent-report`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({ agent_id: "openclaw-hook", group: "lan-thu-beat", messages: [] }),
      signal: AbortSignal.timeout(8_000),
    });
    await log(`lan-thu beat ${r.status}`); // một dòng mỗi lượt beat rỗng
  } catch {
    // collector không lên — im lặng như phần còn lại của hook
  }
}

/**
 * Xả spool (vòng 3 claudedp-2310-5; 2410-23 claudedp):
 * - DỪNG ở file hỏng ĐẦU TIÊN (collector treo → mỗi file hết 8s; chờ tuần tự
 *   cả hàng làm gateway chờ theo) và CAP SPOOL_DRAIN_MAX file mỗi lượt (50).
 * - 2410-23: chỉ 400/413/422 là 4xx VĨNH VIỄN → rejected/ (không chặn hàng,
 *   không gửi lại). 401/403/404 và mọi 4xx khác (kể cả 408/429) là TẠM THỜI —
 *   giữ lại spool thử lượt sau, log 'spool-held <status>' MỘT dòng mỗi lượt.
 * - 2410-23: TRẦN THỜI GIAN cho CẢ LƯỢT xả (mặc định 10s từ đầu lượt,
 *   ONEINVEST_HOOK_DRAIN_BUDGET_MS) — hết trần thì dừng xả, phần còn lại để
 *   lượt sau; tin mới vẫn gửi một lần với timeout hiện có.
 * - Mạng/timeout/5xx (status 0/5xx): giữ lại đợi lượt sau.
 */
const SPOOL_DRAIN_MAX = 50;
const SPOOL_DRAIN_BUDGET_MS = Number(process.env.ONEINVEST_HOOK_DRAIN_BUDGET_MS ?? 10_000);
const REJECT_4XX = new Set([400, 413, 422]);
const SPOOL_REJECTED = join(SPOOL_DIR, "rejected");
async function drainSpool(key) {
  let files = [];
  let spoolRong = false;
  try {
    files = (await readdir(SPOOL_DIR)).filter((f) => f.endsWith(".json")).sort();
    spoolRong = files.length === 0;
  } catch {
    spoolRong = true; // chưa có spool
  }
  // ZC7: spool rỗng = lượt thu không có bài mới — beat để collector ghi mốc
  if (spoolRong) {
    await beatLanThuRong(key);
    return;
  }
  const batDau = Date.now();
  const giuLai = new Set(); // log 'spool-held <status>' một dòng mỗi lượt
  for (const f of files.slice(0, SPOOL_DRAIN_MAX)) {
    if (Date.now() - batDau >= SPOOL_DRAIN_BUDGET_MS) break; // hết trần lượt — phần còn lại để lượt sau
    let rec;
    try {
      rec = JSON.parse(await readFile(join(SPOOL_DIR, f), "utf8"));
    } catch {
      continue; // file hỏng định dạng — bỏ qua file này, không tính là 'hỏng đầu'
    }
    const r = await postOne(key, rec.group, rec.message);
    if (r.ok) {
      await rm(join(SPOOL_DIR, f)).catch(() => {});
      continue;
    }
    if (r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 429) {
      if (REJECT_4XX.has(r.status)) {
        // vĩnh viễn — chuyển rejected, KHÔNG chặn hàng
        await mkdir(SPOOL_REJECTED, { recursive: true }).catch(() => {});
        await rename(join(SPOOL_DIR, f), join(SPOOL_REJECTED, f)).catch(() => {});
        await log(`spool-rejected ${r.status} ${r.body.slice(0, 40)} file=${f}`);
        continue;
      }
      // 401/403/404 + 4xx khác (2410-23): tạm thời — giữ file, không chặn hàng
      giuLai.add(r.status);
      continue;
    }
    // collector treo/lỗi tạm thời — DỪNG ở file hỏng đầu, đợi lượt sau
    // (break, không return: log 'spool-held' đã thu trong lượt vẫn phải ra)
    break;
  }
  for (const st of [...giuLai].sort((a, b) => a - b)) {
    await log(`spool-held ${st}`);
  }
}

export default async function (context) {
  // Hình dạng lời gọi khác nhau theo phiên bản runtime: InternalHookEvent đặt
  // payload ở .context; một số đường cũ bọc .event. Đọc phòng thủ cả ba.
  const ev = context?.event ?? context?.context ?? context ?? {};
  if (ev.channelId !== "zalouser") return;
  const meta = ev.metadata ?? {};
  // đa tài khoản: gán nguồn cho mọi dòng log (_phase 2 attribution)
  const account = ev.accountId ?? meta.accountId ?? meta.account ?? "?";
  const group0 = meta.channelName || meta.threadId || ev.conversationId || "zalo-group";

  // DEBUG (tạm): bắt event shape media thật — user xác nhận nhóm có tin kèm
  // ảnh nhưng mediaFacts luôn rỗng ⇒ field name khác dự kiến. Ghi mọi key
  // trông giống media/ảnh; bỏ khi đã map xong.
  try {
    const mediaish = {};
    for (const k of Object.keys(ev)) {
      // ma-album-s03 (AC-3): khoá «media» chỉ bỏ qua khi KHÔNG có mục ảnh thật (mediaPath/mediaUrl) — mục chỉ chứa albumMeta,
      // media không phải mảng hay albumMeta sai kiểu không kích dbg-media; tin ảnh thường vẫn ghi dbg-media như trước vá (review 10/11)
      if (k === "media" && !(Array.isArray(ev.media) && ev.media.some((m) => m && (m.mediaPath || m.mediaUrl)))) continue;
      if (/media|attach|image|photo|file|thumb/i.test(k)) {
        mediaish[k] = JSON.stringify(ev[k])?.slice(0, 300);
      }
    }
    if (Object.keys(mediaish).length > 0) {
      await log(`dbg-media keys=[${Object.keys(ev).join(",")}] ${JSON.stringify(mediaish).slice(0, 600)} group=${group0}`);
    }
  if (meta.__pregate) {
    await log(`dbg-pregate reason=${meta.__pregate} raw=${String(meta.__raw ?? "").slice(0, 400)} group=${group0}`);
  }
  } catch {}

  const text = (ev.content ?? "").trim();
  // ma-album-s03 (AC-3): mục media CHỈ chứa albumMeta (không mediaPath/
  // mediaUrl) là khoá album của tin ảnh từ monitor mới — tách riêng, KHÔNG
  // tính thành ảnh; ev.media không phải mảng hoặc albumMeta sai kiểu thì bỏ
  // qua (tin vẫn đi tiếp), không kích dbg-media.
  const mediaRaw = Array.isArray(ev.media) ? ev.media : (Array.isArray(ev.originalMedia) ? ev.originalMedia : []);
  const albumMeta = mediaRaw
    .filter((m) => m && typeof m === "object" && m.albumMeta && typeof m.albumMeta === "object"
      && typeof m.albumMeta.group_layout_id === "string" && typeof m.albumMeta.id_in_group === "string")
    .map((m) => m.albumMeta)[0] ?? null;
  // Media Zalo: môi giới dán URL ảnh zdn.vn TRỰC TIẾP trong text (khám phá
  // 2026-10-22 nhờ pregate __raw) — extract bổ sung vào media facts.
  const textImageUrls = [...new Set(
    (text.match(/https?:\/\/[a-z0-9.-]+\/(?:[^\s"]+)\.(?:jpe?g|png|webp)(?:\?[^\s]*)?/gi) ?? [])
  )].slice(0, 5);
  const mediaFacts = mediaRaw
    .filter((m) => m && (m.mediaPath || m.mediaUrl))
    .slice(0, 10)
    .map((m) => ({ path: m.mediaPath ?? null, url: m.mediaUrl ?? null, type: m.mediaType ?? null }));
  for (const u of textImageUrls) {
    mediaFacts.push({ path: null, url: u, type: "image/jpeg" });
  }
  const hasMedia = mediaFacts.length > 0;
  if (!text && !hasMedia) {
    await log(`skip (rỗng) group=${group0} account=${account}`);
    return;
  }
  if (!text && hasMedia) {
    await log(`media-only captured (${mediaFacts.length} ảnh) group=${group0} account=${account}`);
  }
  const group = group0;
  // MessageReceivedHookContext.timestamp là Unix ms (number) — API collector
  // cần ISO string; đőd đủ mọi dạng đầu vào.
  const ts =
    typeof ev.timestamp === "number"
      ? new Date(ev.timestamp).toISOString()
      : (ev.timestamp ?? new Date().toISOString());

  // K1: không gọi cổng chấm nhãn — nhãn kev gửi p=null (gate down khuôn cũ).
  // NHÃN thay BỘ LỌC (claudedp-2310-11): mọi tin phải vào raw; p đi kèm.
  const message = {
    text,
    ts,
    // G1: người đăng + media + luồng — PII tầng A, chỉ máy local
    senderName: ev.metadata?.senderName ?? null,
    senderId: ev.metadata?.senderId ?? ev.from ?? null,
    conversationId: ev.conversationId ?? null,
    media: mediaFacts.length ? mediaFacts : undefined,
    // ma-album-s03: khoá album đi cùng tin qua API (AC-4 ghi RawItem.meta); không có khoá thì body giống hệt bản trước vá
    ...(albumMeta ? { albumMeta } : {}),
    kev: { p: null, model: "kev-off", threshold: THRESHOLD, at: new Date().toISOString() },
  };

  try {
    const key = (await readFile(KEY_FILE, "utf8")).trim();
    // drain spool cũ trước, rồi đẩy tin mới; fail thì vào spool (ZC6)
    await drainSpool(key);
    const r = await postOne(key, group, message);
    if (!r.ok) {
      await spoolPut(group, message);
      await log(`spool +1 group=${group} account=${account}`);
      return;
    }
    // KHUÔN LOG CŨ — 'post <status> <body60>' (5 nơi đọc chuỗi này, vòng 3). «kev=off» đứng SAU account=: hai bên
    // đọc tên nhóm (pipeline/lib/ops-flow.mjs parseLog, app collections-queries gateByGroup) dừng ở « p=» hay « account=».
    await log(`post ${r.status} ${r.body} group=${group} account=${account} kev=off by=${ev.metadata?.senderName ?? "?"}${hasMedia ? ` media=${mediaFacts.length}` : ""}`);
  } catch (e) {
    // bất kỳ lỗi ngoài (đọc key/đĩa) — cố spool lại để không mất tin ở nguồn
    try {
      await spoolPut(group, message);
      await log(`post-error → spool ${e.message} group=${group} account=${account}`);
    } catch (e2) {
      await log(`post-error (spool cũng lỗi) ${e.message}/${e2.message} group=${group} account=${account}`);
    }
  }
}
