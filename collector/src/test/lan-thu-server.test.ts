// ZC7 (claudedp-1712-6) — ca tích hợp: server ghi mốc lần thu gần nhất khi
// nhận POST /agent-report, KỂ CẢ lô toàn tin trùng (lượt thu không có bài
// mới). KHÔNG có snapshotId trong khuôn (snapshot zalo-agent gộp tin nhiều
// nguồn nên không gán nguồn riêng được); mốc v2 phân biệt lần kiểm gần nhất
// (moc) và lần cuối CÓ tin mới (mocCoTin) — beat lượt-rỗng không xoá mất.
// KHÔNG đụng stg_*: tín hiệu sống trong stateDir máy thu.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createAgentServer } from "../api/server.js";
import { docLanThu } from "../core/lan-thu.js";

const fresh = async () => {
  const root = await mkdtemp(join(tmpdir(), "lan-thu-srv-root-"));
  const state = await mkdtemp(join(tmpdir(), "lan-thu-srv-state-"));
  return { root, state };
};

const lo = (group: string, n: number, textBase: string) => ({
  agent_id: "openclaw-hook",
  group,
  messages: Array.from({ length: n }, (_, i) => ({
    text: `${textBase} ${i}`,
    ts: new Date(Date.UTC(2026, 11, 17, 1, i)).toISOString(),
  })),
});

test("ZC7: lô tin mới — server ghi mốc lần thu với tinMoi đúng, mocCoTin = mốc lượt đó", async () => {
  const { root, state } = await fresh();
  try {
    const s = await createAgentServer({ snapshotRoot: root, stateDir: state, city: "hanoi", keys: ["k1"], flushAfterItems: 10_000 });
    const r = s.ingest(lo("nhóm-a", 3, "bài"), "Bearer k1");
    assert.equal(r.status, 202);
    await s.lanThuXong();
    const doc = await docLanThu(state, "S03");
    assert.ok(doc, "mốc lần thu phải có sau lô tin mới");
    assert.equal(doc.tinMoi, 3);
    assert.equal(doc.tinTrung, 0);
    assert.ok(!Number.isNaN(Date.parse(doc.moc)));
    assert.equal(doc.mocCoTin, doc.moc, "lô có tin mới — mocCoTin đi cùng mốc");
  } finally { await rm(root, { recursive: true, force: true }); await rm(state, { recursive: true, force: true }); }
});

test("ZC7: lô TOÀN trùng (lượt thu không bài mới) — mốc nhích, GIỮ số + giờ của lần có tin gần nhất", async () => {
  const { root, state } = await fresh();
  try {
    const s = await createAgentServer({ snapshotRoot: root, stateDir: state, city: "hanoi", keys: ["k1"], flushAfterItems: 10_000 });
    const truoc = s.ingest(lo("nhóm-a", 2, "bài"), "Bearer k1");
    assert.equal(truoc.status, 202);
    await s.lanThuXong();
    const docTruoc = await docLanThu(state, "S03");
    assert.ok(docTruoc);
    // lô GIỐNG HỆT lần hai — mọi tin trùng: lượt thu không bài mới.
    // Mở lại 1712-6: chờ vài mili giây để mốc lần hai lớn hơn HẲN (assert >)
    // — hai lô rơi cùng mili giây thì so > đỏ oan
    await new Promise((r) => setTimeout(r, 5));
    const sau = s.ingest(lo("nhóm-a", 2, "bài"), "Bearer k1");
    assert.equal(sau.status, 202);
    assert.equal((sau.body as { accepted: number }).accepted, 0);
    assert.equal((sau.body as { duplicates: number }).duplicates, 2);
    await s.lanThuXong();
    const doc = await docLanThu(state, "S03");
    assert.ok(doc, "mốc phải được GHI MỚI cả khi 0 tin mới");
    assert.ok(doc.moc > docTruoc.moc, `mốc phải được GHI MỚI lớn hơn hẳn (${doc.moc} > ${docTruoc.moc})`);
    assert.equal(doc.tinMoi, 2, "tinMoi của lần có tin gần nhất KHÔNG bị đè 0");
    assert.equal(doc.tinTrung, 0, "tinTrung của lần có tin gần nhất giữ nguyên");
    assert.equal(doc.mocCoTin, docTruoc.mocCoTin, "giờ lần có tin gần nhất KHÔNG bị xoá bởi lô toàn trùng");
  } finally { await rm(root, { recursive: true, force: true }); await rm(state, { recursive: true, force: true }); }
});

test("ZC7: hai nguồn ghi riêng theo agent_id; agent_id lạ không ghi", async () => {
  const { root, state } = await fresh();
  try {
    const s = await createAgentServer({ snapshotRoot: root, stateDir: state, city: "hanoi", keys: ["k1"], flushAfterItems: 10_000 });
    s.ingest({ agent_id: "apify-facebook", group: "fb", messages: [{ text: "x", ts: "2026-12-17T01:00:00Z" }] }, "Bearer k1");
    s.ingest({ agent_id: "ai-khac", group: "g", messages: [{ text: "y", ts: "2026-12-17T01:00:00Z" }] }, "Bearer k1");
    await s.lanThuXong();
    assert.ok(await docLanThu(state, "S05"), "S05 ghi riêng");
    assert.equal(await docLanThu(state, "S03"), null, "agent_id lạ không ghi mốc S03");
  } finally { await rm(root, { recursive: true, force: true }); await rm(state, { recursive: true, force: true }); }
});

test("ZC7: beat lượt-rỗng (messages rỗng) — 202, ghi mốc mới tinMoi 0, không buffer gì", async () => {
  const { root, state } = await fresh();
  try {
    const s = await createAgentServer({ snapshotRoot: root, stateDir: state, city: "hanoi", keys: ["k1"], flushAfterItems: 10_000 });
    const r = s.ingest({ agent_id: "openclaw-hook", group: "lan-thu-beat", messages: [] }, "Bearer k1");
    assert.equal(r.status, 202);
    assert.equal((r.body as { accepted: number }).accepted, 0);
    await s.lanThuXong();
    const doc = await docLanThu(state, "S03");
    assert.ok(doc, "beat phải ghi mốc lần thu");
    assert.equal(doc.tinMoi, 0);
    assert.equal(doc.tinTrung, 0);
    assert.equal(doc.mocCoTin, null, "chưa từng có tin mới → mocCoTin null");
    assert.equal(s.stats().buffered, 0, "beat không buffer tin");
    // thiếu agent_id/group ở lô rỗng vẫn 400 (mở lại 1712-6: đủ hai biến thể)
    assert.equal(s.ingest({ agent_id: "openclaw-hook", messages: [] }, "Bearer k1").status, 400);
    assert.equal(s.ingest({ group: "g", messages: [] }, "Bearer k1").status, 400, "lô rỗng thiếu agent_id → 400");
  } finally { await rm(root, { recursive: true, force: true }); await rm(state, { recursive: true, force: true }); }
});

test("ZC7 mở lại: agent_id constructor/__proto__ → 202 nhưng KHÔNG sinh tệp rác trong stateDir", async () => {
  const { root, state } = await fresh();
  try {
    const s = await createAgentServer({ snapshotRoot: root, stateDir: state, city: "hanoi", keys: ["k1"], flushAfterItems: 10_000 });
    // tra bằng Record kế thừa Object.prototype thì hai tên này trúng qua
    // prototype chain → sinh tệp rác; Map chỉ trả đúng khoá khai
    assert.equal(s.ingest({ agent_id: "constructor", group: "g", messages: [] }, "Bearer k1").status, 202);
    assert.equal(s.ingest({ agent_id: "__proto__", group: "g", messages: [] }, "Bearer k1").status, 202);
    await s.lanThuXong();
    const conLai = (await (await import("node:fs/promises")).readdir(state)).filter((t) => !t.startsWith("."));
    assert.deepEqual(conLai, [], "stateDir phải rỗng — không tệp rác");
  } finally { await rm(root, { recursive: true, force: true }); await rm(state, { recursive: true, force: true }); }
});
