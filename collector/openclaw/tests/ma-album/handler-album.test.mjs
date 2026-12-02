// E3/AC-3 (ma-album-s03): đưa ĐẦU RA THẬT của E2 (canonical AC-1 qua đúng
// toInternalMessageReceivedContext của runtime phát hành) vào handler.js
// THẬT của collector, chạy trong TIẾN TRÌNH CON với HOME giả + API giả —
// không đụng ~/.openclaw thật. Chứng minh: body gửi đi có albumMeta, mục
// đó KHÔNG tính thành ảnh; sự kiện không có → body giống hệt bản trước vá;
// albumMeta sai kiểu / ev.media không mảng → tin không mất; log không thêm
// dbg-media.
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, spawn } from "node:child_process";
import { RUNTIME_DIR } from "./home-thu.mjs"; // đặt HOME thử trước khi nạp mô-đun runtime

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, "../../../..");                        // gốc kho (worktree)
const HANDLER = join(REPO, "collector/openclaw/handler.js");    // handler THẬT
const RUNNER = join(HERE, "handler-runner.mjs");

// — đầu ra thật của E2: đúng mapper runtime phát hành —
const distDir = join(RUNTIME_DIR, "lib/node_modules/openclaw/dist");
const mapperFile = readdirSync(distDir).find((f) => /^message-hook-mappers-.*\.mjs$/.test(f));
const mapper = await import(join(distDir, mapperFile));
const toInternal = mapper.a;

const ALBUM_META = {
  group_layout_id: "g-456", id_in_group: "123",
  total_item_in_group: 3, is_group_layout: true, child_number: 2, msg_type: "chat.photo",
};
const canonicalAlbum = {
  channelId: "zalouser", accountId: "default", conversationId: "200", threadId: "200",
  from: "zalouser:group:200", content: "https://cdn.example/anh.jpg", isGroup: true,
  groupId: "200", channelName: "NhomX", timestamp: Date.now(), messageId: `m-${Date.now()}`,
  senderId: "100", senderName: "S", media: [{ albumMeta: { ...ALBUM_META } }],
};

// — API giả: trả 202 cho agent-report, trả {} cho kev (fail-open) —
function startApiGia() {
  const nhan = [];
  const srv = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      nhan.push({ url: req.url, body });
      if (req.url.includes("/v1/systemone")) { res.writeHead(200); res.end("{}"); return; }
      res.writeHead(202); res.end('{"accepted":1}');
    });
  });
  return new Promise((res) => srv.listen(0, "127.0.0.1", () => res({ srv, nhan, port: srv.address().port })));
}

// Handler TRƯỚC vá = bản ở điểm rẽ nhánh với main (S4 vòng 1: «giống hệt bản trước vá» phải so với bản trước vá thật, không chỉ
// kiểm vắng khoá). Chép ra tệp tạm — handler không import tương đối.
const BASE = execFileSync("git", ["-C", REPO, "merge-base", "HEAD", "origin/main"], { encoding: "utf8" }).trim();
const HANDLER_TRUOC = join(mkdtempSync(join(tmpdir(), "e3-truoc-")), "handler.js");
writeFileSync(HANDLER_TRUOC, execFileSync("git", ["-C", REPO, "show", `${BASE}:collector/openclaw/handler.js`], { encoding: "utf8" }));
// Bỏ trường đổi theo lần chạy (giờ chấm) để so hai body.
const chuan = (body) => { const b = structuredClone(body); for (const m of b.messages ?? []) if (m.kev) delete m.kev.at; return b; };
const bodyCua = (r) => { const p = r.nhan.find((x) => x.url.includes("agent-report")); assert.ok(p, `handler phải POST agent-report (log=${r.log.slice(0, 160)})`); return JSON.parse(p.body); };

async function chayHandler(ev, handler = HANDLER) {
  const S = mkdtempSync(join(tmpdir(), "e3-home-"));
  mkdirSync(join(S, ".openclaw/credentials"), { recursive: true });
  mkdirSync(join(S, ".openclaw/logs"), { recursive: true });
  writeFileSync(join(S, ".openclaw/credentials/oneinvest-agent.key"), "k-gia");
  const evF = join(S, "ev.json");
  writeFileSync(evF, JSON.stringify(ev));
  const { srv, nhan, port } = await startApiGia();
  const url = `http://127.0.0.1:${port}`;
  // spawn ASYNC: spawnSync đóng băng event loop của test → API giả (chạy
  // cùng tiến trình) không respond được → handler timeout 8s vào spool oan
  // (bẫy đã trả giá khi viết ca).
  const r = await new Promise((resolve) => {
    const c = spawn(process.execPath, [RUNNER, handler, evF], {
      env: {
        ...process.env,
        HOME: S,
        ONEINVEST_API_URL: url,
        ONEINVEST_KEV_URL: url,
        ONEINVEST_HOOK_SPOOL: join(S, ".openclaw/spool"),
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let err = "";
    c.stderr.on("data", (d) => (err += d));
    const t = setTimeout(() => c.kill(), 30_000);
    c.on("exit", (code) => { clearTimeout(t); resolve({ status: code, err: err.slice(0, 300) }); });
  });
  await new Promise((res2) => setTimeout(res2, 250));
  srv.close();
  const logF = join(S, ".openclaw/logs/oneinvest-zalo-pipe.log");
  const log = existsSync(logF) ? readFileSync(logF, "utf8") : "";
  const spoolDir = join(S, ".openclaw/spool");
  const spool = existsSync(spoolDir) ? readdirSync(spoolDir).filter((f) => f.endsWith(".json")) : [];
  rmSync(S, { recursive: true, force: true });
  return { nhan, log, spool, rc: r.status, err: (r.stderr || "").slice(0, 300) };
}

test("E3a: đầu ra E2 (internal thật) → handler thật + API giả: body CÓ albumMeta, mục KHÔNG thành ảnh (media y hệt bản trước vá)", async () => {
  const ev = toInternal(canonicalAlbum);
  const moi = await chayHandler(ev);
  const truoc = await chayHandler(ev, HANDLER_TRUOC);
  const msg = bodyCua(moi).messages[0];
  assert.deepEqual(msg.albumMeta, ALBUM_META, "body gửi đi giữ albumMeta nguyên vẹn (cấp message)");
  // Quan hệ: bỏ khoá albumMeta thì body mới phải y hệt body của bản trước vá trên CÙNG sự kiện — nếu mục albumMeta bị tính
  // thành ảnh (media dài thêm, đổi số ảnh) hay đổi bất cứ trường nào khác thì đỏ.
  const { albumMeta: _bo, ...conLai } = msg;
  assert.deepEqual(chuan({ messages: [conLai] }), chuan({ messages: [bodyCua(truoc).messages[0]] }), "ngoài albumMeta, body phải y hệt bản trước vá");
  assert.ok(moi.log.includes("post 202"), "log ghi 'post 202' như khuôn cũ");
});

test("E3b: sự kiện KHÔNG albumMeta → body giống hệt bản trước vá (so với handler trước vá trên cùng sự kiện)", async () => {
  const c = { ...canonicalAlbum, messageId: `k-${Date.now()}` };
  delete c.media;
  const ev = toInternal(c);
  const moi = bodyCua(await chayHandler(ev));
  const truoc = bodyCua(await chayHandler(ev, HANDLER_TRUOC));
  assert.deepEqual(chuan(moi), chuan(truoc), "body khác bản trước vá");
  // ảnh thường (mediaPath) cũng phải y hệt bản trước vá
  const evAnh = toInternal({ ...c, media: [{ mediaPath: "/tmp/anh-thu.jpg", mediaType: "image/jpeg" }] });
  assert.deepEqual(chuan(bodyCua(await chayHandler(evAnh))), chuan(bodyCua(await chayHandler(evAnh, HANDLER_TRUOC))), "tin ảnh thường khác bản trước vá");
});

test("E3c: ev.media KHÔNG mảng / albumMeta SAI KIỂU → tin KHÔNG MẤT, không dbg-media", async () => {
  // media string làm MAPPER lõi ném (projectHookMediaState) — monitor mới
  // không bao giờ sinh dạng này; ca này đưa THẲNG tới handler (giả sử mapper
  // của tương lai hở) để chứng minh handler không mất tin.
  const evMediaString = toInternal({ ...canonicalAlbum });
  evMediaString.media = "khong-phai-mang";
  const r1 = await chayHandler(evMediaString);
  const r2 = await chayHandler(toInternal({ ...canonicalAlbum, media: [{ albumMeta: "chuoi-sai-kieu" }, {}] }));
  const duocGui = (r) => r.nhan.some((x) => x.url.includes("agent-report"));
  const vaoSpool = (r) => r.spool.length > 0;
  assert.ok(duocGui(r1) || vaoSpool(r1), `ca media-string: tin vẫn được gửi/spool (log=${r1.log.slice(0, 120)})`);
  assert.ok(duocGui(r2) || vaoSpool(r2), "ca albumMeta sai kiểu: tin vẫn được gửi/spool");
  assert.ok(!r1.log.includes("dbg-media") && !r2.log.includes("dbg-media"), "không thêm dòng dbg-media");
});

test("E3d: log handler không chứa dbg-media cho ca album hợp lệ", async () => {
  const { log } = await chayHandler(toInternal(canonicalAlbum));
  assert.ok(!log.includes("dbg-media"), "mục albumMeta không kích hoạt dbg-media");
});

test("E3e: tin ảnh THƯỜNG (mediaPath) vẫn ghi dbg-media như trước vá (review 10/11 — bản trước bỏ hẳn khoá media)", async () => {
  const { log } = await chayHandler(toInternal({ ...canonicalAlbum, media: [{ mediaPath: "/tmp/anh-thu.jpg", mediaType: "image/jpeg" }] }));
  assert.ok(log.includes("dbg-media"), "tin ảnh thường mất dòng dbg-media");
});
