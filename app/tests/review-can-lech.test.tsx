// review-can-lech.test.tsx — DA43 nap-s09-can-cao-tang-vao-danh-ba AC-6 (lối B, GS phán 03/12): thẻ «Căn lệch» trên /ops/review.
// Dựng ReviewCard thật trong jsdom, fetch giả ghi body gửi route decide; không DB (tên toà đọc qua kết nối giả).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://localhost:3456/ops/review" });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true });

const EV = { nguon: "S09", loai: "can-lech", building_keys: ["bld_q43"], so_lech_tang: 12, so_khong_co: 1234, so_khop_nhieu: 0,
  so_tang_ngoai_khuon: 3, so_chi_s09_con_lai: 5 };
const the = (status = "pending", extra: Record<string, unknown> = {}) => ({ id: 77, item_type: "data_quality", item_id: "s09-can-lech:q43-toa",
  title: "S09: căn cao tầng không khớp căn có sẵn của toà", evidence: EV, ai_suggestion: null, ai_reasoning: null, status, created_at: null,
  buildings: [{ name: "Q43A", project: "Dự án q43" }], ...extra });

async function ve(item: Record<string, unknown>, Card?: unknown) {
  const React = await import("react");
  Object.assign(globalThis, { React });
  const { createRoot } = await import("react-dom/client");
  const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
  const C = (Card ?? (await import("../src/components/ops/review-card")).ReviewCard) as React.ComponentType<{ item: never }>;
  const sent: { url: string; body: Record<string, unknown> }[] = [];
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    sent.push({ url, body: JSON.parse(String(init?.body ?? "null")) });
    return { ok: true, json: async () => ({ ok: true }) };
  }) as unknown as typeof fetch;
  const router = { refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} };
  document.body.innerHTML = "<div id=root></div>";
  const root = createRoot(document.getElementById("root")!);
  await React.act(async () => root.render(<AppRouterContext.Provider value={router as never}><C item={item as never} /></AppRouterContext.Provider>));
  return { sent, text: () => document.body.textContent ?? "", o: (k: string) => document.querySelector(`[data-loai="${k}"] td:last-child`)?.textContent,
    bam: (n: string) => React.act(async () => { nut(n)!.click(); await new Promise((r) => setTimeout(r, 0)); }), go: () => React.act(async () => root.unmount()) };
}
const nut = (n: string) => [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === n);
const NUT: [string, string][] = [["Đã xem, giữ nguyên dữ liệu", "approved"], ["Báo số sai, giữ nguyên dữ liệu", "rejected"], ["Để sau", "deferred"]];

test("AC-6 thẻ hiện tên toà, số lệch theo loại, và nói rõ bấm nút không đổi dữ liệu", async () => {
  const r = await ve(the());
  assert.match(r.text(), /Toà Q43A/, "thiếu tên toà");
  assert.deepEqual(["so_lech_tang", "so_khong_co", "so_khop_nhieu", "so_tang_ngoai_khuon", "so_chi_s09_con_lai", "tong"].map(r.o),
    ["12", "1.234", "0", "3", "5", "1.254"], "số lệch theo loại");
  assert.match(r.text(), /Bấm nút nào cũng không đổi dữ liệu/);
  assert.doesNotMatch(r.text(), /chưa có giao diện duyệt/);
  await r.go();
});

test("AC-6 ba nút gửi đúng trạng thái; thẻ đã quyết hiện nhãn, không còn nút", async () => {
  for (const [n, st] of NUT) {
    const r = await ve(the());
    await r.bam(n);
    assert.equal(r.sent.length, 1);
    assert.match(r.sent[0].url, /\/api\/v1\/ops\/review\/77\/decide$/);
    assert.equal(r.sent[0].body.status, st, `nút «${n}» gửi sai trạng thái`);
    await r.go();
  }
  for (const [st, nhan] of [["approved", "Đã xem, giữ nguyên"], ["rejected", "Báo số sai"], ["deferred", "Để sau"]]) {
    const r = await ve(the(st));
    assert.ok(r.text().includes(nhan), `thẻ ${st} thiếu nhãn «${nhan}»`);
    assert.equal(nut(NUT[0][0]), undefined, "thẻ đã quyết còn nút");
    await r.go();
  }
});

test("AC-6 thẻ hết căn lệch và thẻ thiếu tên toà vẫn dựng được", async () => {
  const r = await ve(the("pending", { evidence: { ...EV, so_lech_tang: 0, so_khong_co: 0, so_tang_ngoai_khuon: 0, so_chi_s09_con_lai: 0 }, buildings: undefined }));
  assert.match(r.text(), /Toà này không còn căn lệch/);
  assert.match(r.text(), /Chưa có tên toà/);
  await r.go();
});

test("AC-6 hạng mục «Căn lệch» riêng; thẻ data_quality khác không bị vẽ như Căn lệch", async () => {
  const hm = await import("../src/lib/ops/review-hang-muc");
  assert.equal(hm.reviewCategory(the()), "unit_mismatch");
  assert.equal(hm.reviewCategory({ item_type: "data_quality", item_id: "nguoi:S03:x" }), "party_merge");
  assert.equal(hm.reviewCategory({ item_type: "data_quality", item_id: "dq:x" }), "other");
  const r = await ve(the("pending", { item_id: "dq:x" }));
  assert.match(r.text(), /chưa có giao diện duyệt/);
  await r.go();
});

test("AC-6 tên toà đọc từ danh bạ lúc nạp; không có thẻ Căn lệch thì không truy vấn", async () => {
  const { ganTenToa } = await import("../src/lib/ops/review-can-lech");
  const cau: unknown[][] = [];
  const q = { query: async (_s: string, p: unknown[]) => { cau.push(p); return { rows: [{ building_key: "bld_q43", ten: "Q43A", khu: "Dự án q43" }] }; } };
  const khac = the("pending", { item_id: "dq:x", buildings: undefined });
  const [a, b] = await ganTenToa([the("pending", { buildings: undefined }) as never, khac as never], q as never);
  assert.deepEqual([a.title, a.buildings], ["Căn lệch S09: toà Q43A", [{ name: "Q43A", project: "Dự án q43" }]]);
  assert.equal(b.title, khac.title);
  assert.deepEqual(cau, [[["bld_q43"]]]);
  await ganTenToa([khac as never], { query: async () => { throw new Error("không được truy vấn"); } } as never);
});

test("AC-6 chiều đỏ: bỏ nhánh Căn lệch thì thẻ rơi về «chưa có giao diện duyệt»", async () => {
  const goc = readFileSync(join(import.meta.dirname, "../src/components/ops/review-card.tsx"), "utf8");
  const DONG = "if (laTheCanLech(item)) return <CanLechCard item={item} render={children} />;";
  assert.ok(goc.includes(DONG), "không thấy nhánh Căn lệch");
  const tep = join(import.meta.dirname, "../src/components/ops/_db-review-card-can-lech.tsx");
  writeFileSync(tep, goc.replace(DONG, ""));
  try {
    const r = await ve(the(), (await import(tep)).ReviewCard);
    assert.match(r.text(), /chưa có giao diện duyệt/);
    await r.go();
  } finally { rmSync(tep, { force: true }); }
});
