import { strict as assert } from "node:assert";
import { test } from "node:test";

import {
  parseIdList,
  classifyPage,
  shouldStopOnErrors,
  batchSizeFor,
  collectBatch,
  airbnbListing,
  type LoadPage,
  type LoadedPage,
} from "../collectors/airbnb-listing.js";

/**
 * Nấc 1 (claudedp-2911-5): bộ thu chi tiết S01 chạy theo tệp ID đưa từ ngoài — thử 100 căn lấy mã từ
 * danh sách S02 (ngoại lệ luật 5, Mạnh chốt 03/11). Chỉ test hàm thuần và vòng lặp đã tách (nạp trang giả),
 * không mở trình duyệt, không gọi nguồn. Tên miền trong trang giả là .test (RFC 2606).
 */

const CI = "2026-12-29";
const CO = "2026-12-31";

const page = (over: Partial<LoadedPage> = {}): LoadedPage => ({
  url: "https://example.test/rooms/1",
  state: { listing: true },
  pdp: { price: "640.000 ₫" },
  cal: { data: { node: { pdpAvailabilityCalendar: { calendarMonths: [] } } } },
  status: 200,
  title: "Căn mẫu",
  ...over,
});

/** Trang 200 không có dữ liệu căn — căn đã rời (nguồn trả trang thường) hoặc trang chưa kịp tải. */
const empty = (over: Partial<LoadedPage> = {}): LoadedPage =>
  page({ state: null, pdp: null, cal: null, ...over });

type Pages = Record<string, LoadedPage | Error>;
type Args = Parameters<typeof collectBatch>[0];

/** Nạp trang giả: ghi lại mỗi lời gọi `<id>|<ci>|<co>` để soi số lần nạp và khung hỏi giá. */
function fakeLoad(pages: Pages, calls?: string[]): LoadPage {
  return async (id, ci, co) => {
    calls?.push(`${id}|${ci}|${co}`);
    const p = pages[id];
    if (!p) throw new Error(`thiếu trang giả cho ${id}`);
    if (p instanceof Error) throw p;
    return p;
  };
}

function base(load: LoadPage, over: Partial<Args> = {}): Args {
  return {
    batch: ["1001"],
    fromIdFile: true,
    idSource: "id-file:ds.txt",
    defaultCi: CI,
    defaultCo: CO,
    log: () => {},
    load,
    ...over,
  };
}

const count = (calls: string[], id: string) => calls.filter((c) => c.startsWith(`${id}|`)).length;

// ---------- parseIdList ----------

test("parseIdList: một ID mỗi dòng, bỏ dòng trống và dòng trùng, giữ thứ tự", () => {
  assert.deepEqual(parseIdList(" 1001 \n\n1002\r\n1001\n"), ["1001", "1002"]);
});

test("parseIdList: dòng không phải mã số thì từ chối kèm số dòng — dừng trước khi gọi nguồn", () => {
  assert.throws(() => parseIdList("1001\nabx_1002\n"), /dòng 2/u);
});

test("parseIdList: tệp rỗng trả danh sách rỗng", () => {
  assert.deepEqual(parseIdList(""), []);
});

// ---------- classifyPage ----------

test("classifyPage: 403, 429 và trang thử thách là «chan» dù có bắt được nguồn", () => {
  assert.equal(classifyPage(403, true, "Căn mẫu"), "chan");
  assert.equal(classifyPage(429, false, ""), "chan");
  assert.equal(classifyPage(200, false, "Pardon Our Interruption"), "chan");
  assert.equal(classifyPage(200, true, "Access Denied"), "chan");
});

test("classifyPage: bắt được nguồn là «song»; 404/410 là «daRoi»; còn lại là «trong»", () => {
  assert.equal(classifyPage(200, true, "Căn mẫu"), "song");
  assert.equal(classifyPage(null, true, ""), "song");
  assert.equal(classifyPage(404, false, "Oups"), "daRoi");
  assert.equal(classifyPage(410, false, ""), "daRoi");
  assert.equal(classifyPage(200, false, "Trang chủ"), "trong");
});

/** Trang căn đã rời: nguồn trả 200 (đôi khi 410) kèm JSON nhúng có lỗi và chỗ chuyển hướng /404 — đo 29/11. */
const stateDaRoi = () => ({
  niobeClientData: [
    {
      "0": "StaysPdpSections:{…}",
      "1": {
        data: { presentation: { stayProductDetailPage: { sections: { sections: [], metadata: { errorData: { redirectUrl: "https://example.test/404" } } } } } },
        error: { name: "NiobeError", graphQLErrors: [{ message: "Permission denied for id RGFr" }] },
      },
    },
  ],
});
const stateSong = () => ({
  niobeClientData: [{ "0": "StaysPdpSections:{…}", "1": { data: { presentation: { stayProductDetailPage: { sections: { sections: [{ id: "TITLE_DEFAULT" }] } } } } } }],
});

test("classifyPage: trang 200 nhưng JSON nhúng chứa lỗi «Permission denied» hoặc chuyển /404 là «daRoi»", () => {
  // Ở nấc 1 (29/11) 30 căn đã rời bị tính là còn sống chỉ vì trang có JSON nhúng (nhưng là JSON lỗi).
  assert.equal(classifyPage(200, true, "Trang chủ", stateDaRoi()), "daRoi");
  assert.equal(classifyPage(410, true, "Trang chủ", stateDaRoi()), "daRoi");
  assert.equal(classifyPage(200, true, "Căn mẫu", stateSong()), "song", "state còn sống thì vẫn «song»");
  assert.equal(classifyPage(200, true, "Căn mẫu"), "song", "không có state thì «song» như cũ");
  assert.equal(classifyPage(403, true, "Căn mẫu", stateDaRoi()), "chan", "chặn vẫn xét trước đã rời");
});

test("classifyPage: chỉ có một trong hai dấu (chuyển /404, hoặc lỗi Permission denied) vẫn là «daRoi»; lỗi khác thì không", () => {
  assert.equal(classifyPage(200, true, "", { metadata: { errorData: { redirectUrl: "https://example.test/404" } } }), "daRoi");
  assert.equal(classifyPage(200, true, "", { error: { graphQLErrors: [{ message: "Permission denied for id X" }] } }), "daRoi");
  assert.equal(classifyPage(200, true, "", { error: { graphQLErrors: [{ message: "Lỗi khác" }] } }), "song");
});

// ---------- shouldStopOnErrors ----------

test("shouldStopOnErrors: dừng khi lỗi đạt 10% quy mô lượt (làm tròn lên, ít nhất 1)", () => {
  assert.equal(shouldStopOnErrors(9, 100), false);
  assert.equal(shouldStopOnErrors(10, 100), true);
  assert.equal(shouldStopOnErrors(2, 25), false);
  assert.equal(shouldStopOnErrors(3, 25), true);
  assert.equal(shouldStopOnErrors(0, 5), false);
  assert.equal(shouldStopOnErrors(1, 5), true);
  assert.equal(shouldStopOnErrors(0, 0), false);
});

// ---------- batchSizeFor ----------

test("batchSizeFor: hàng đợi cũ mặc định 25 căn, biến môi trường ghi đè", () => {
  assert.equal(batchSizeFor(false, 0, undefined), 25);
  assert.equal(batchSizeFor(false, 999, "50"), 50);
});

test("batchSizeFor: theo tệp ID mặc định thử đủ số ID trong tệp — danh sách đưa vào là phạm vi đã chọn", () => {
  assert.equal(batchSizeFor(true, 100, undefined), 100);
  assert.equal(batchSizeFor(true, 100, ""), 100);
  assert.equal(batchSizeFor(true, 100, "30"), 30);
});

// ---------- collectBatch: theo tệp ID ----------

test("collectBatch (tệp ID): căn còn sống thành item với meta, báo onCaptured từng căn", async () => {
  const got: string[] = [];
  const { items, stats } = await collectBatch(
    base(fakeLoad({ 1001: page(), 1002: page({ pdp: null }) }), {
      batch: ["1001", "1002"],
      onCaptured: (id) => got.push(id),
    }),
  );
  assert.deepEqual(items.map((i) => i.sourceId), ["1001", "1002"]);
  assert.equal(items[0].source, airbnbListing.id);
  assert.equal(items[0].kind, "listing");
  assert.equal(items[0].meta?.discoverySnapshot, "id-file:ds.txt");
  assert.equal(items[0].meta?.hasState, true);
  assert.equal(items[0].meta?.hasCalendar, true);
  assert.equal(items[0].meta?.hasPrice, true);
  assert.equal(items[1].meta?.hasPrice, false);
  assert.deepEqual(got, ["1001", "1002"]);
  assert.equal(stats.attempted, 2);
  assert.equal(stats.hasCalendar, 2);
  assert.equal(stats.hasPrice, 1);
  assert.equal(stats.errors, 0);
  assert.equal(stats.blockedAt, null);
});

test("collectBatch (tệp ID): 404 là «đã rời» không tính lỗi; 200 trống nạp lại một lần rồi mới kết luận", async () => {
  const calls: string[] = [];
  const { items, stats } = await collectBatch(
    base(fakeLoad({ 1003: empty({ status: 404 }), 1004: empty() }, calls), { batch: ["1003", "1004"] }),
  );
  assert.equal(items.length, 0, "căn đã rời và căn trống không sinh item");
  assert.equal(count(calls, "1003"), 1, "404 không nạp lại");
  assert.equal(count(calls, "1004"), 2, "trống nạp lại đúng một lần");
  assert.equal(stats.gone, 1);
  assert.equal(stats.empty, 1);
  assert.equal(stats.emptyRetried, 1);
  assert.equal(stats.errors, 0);
  assert.equal(stats.stoppedForErrors, false);
});

test("collectBatch (tệp ID): căn đã rời trả 200 kèm JSON nhúng lỗi là «đã rời» — không sinh item, không nạp lại", async () => {
  const calls: string[] = [];
  const { items, stats } = await collectBatch(
    base(fakeLoad({ 1003: page({ state: stateDaRoi(), pdp: null, cal: null, title: "Trang chủ" }), 1002: page() }, calls), {
      batch: ["1003", "1002"],
    }),
  );
  assert.deepEqual(items.map((i) => i.sourceId), ["1002"], "căn đã rời không sinh item");
  assert.equal(stats.gone, 1);
  assert.equal(stats.errors, 0);
  assert.equal(count(calls, "1003"), 1, "không nạp lại");
});

test("collectBatch (tệp ID): gặp 403 thì dừng ngay, giữ căn đã thu, không tính lỗi", async () => {
  const calls: string[] = [];
  const { items, stats } = await collectBatch(
    base(fakeLoad({ 1001: page(), 1005: empty({ status: 403 }), 1002: page() }, calls), {
      batch: ["1001", "1005", "1002"],
    }),
  );
  assert.equal(items.length, 1);
  assert.equal(stats.attempted, 2);
  assert.equal(stats.blockedAt, "1005");
  assert.match(stats.blockedDetail ?? "", /403/u);
  assert.equal(stats.errors, 0);
  assert.equal(count(calls, "1002"), 0, "căn sau điểm chặn không được thử");
});

test("collectBatch (tệp ID): lỗi mạng đạt 10% quy mô thì dừng, không thử căn kế", async () => {
  const calls: string[] = [];
  const pages: Pages = {};
  const batch = Array.from({ length: 100 }, (_, i) => String(2000 + i));
  for (const id of batch) pages[id] = new Error("net::ERR_TIMED_OUT");
  pages["2010"] = page(); // căn thứ 11 vẫn sống nhưng lượt đã dừng
  const { items, stats } = await collectBatch(base(fakeLoad(pages, calls), { batch }));
  assert.equal(calls.length, 10);
  assert.equal(items.length, 0);
  assert.equal(stats.errors, 10);
  assert.equal(stats.attempted, 10);
  assert.equal(stats.stoppedForErrors, true);
  assert.equal(stats.blockedAt, null);
});

test("collectBatch (tệp ID): 9 lỗi trong 100 căn thì chưa dừng, chạy hết lượt", async () => {
  const pages: Pages = {};
  const batch = Array.from({ length: 100 }, (_, i) => String(3000 + i));
  for (const id of batch.slice(0, 9)) pages[id] = new Error("navigation timeout");
  for (const id of batch.slice(9)) pages[id] = page();
  const { items, stats } = await collectBatch(base(fakeLoad(pages), { batch }));
  assert.equal(items.length, 91);
  assert.equal(stats.errors, 9);
  assert.equal(stats.attempted, 100);
  assert.equal(stats.stoppedForErrors, false);
});

// ---------- collectBatch: hàng đợi cũ (snapshot tìm kiếm) — hành vi cũ phải y nguyên ----------

test("collectBatch (hàng đợi cũ): 200 trống và 404 đều tính là lỗi, không nạp lại, chạy hết lượt", async () => {
  const calls: string[] = [];
  const { items, stats } = await collectBatch(
    base(fakeLoad({ 1003: empty(), 1004: empty({ status: 404 }), 1002: page() }, calls), {
      batch: ["1003", "1004", "1002"],
      fromIdFile: false,
      idSource: "hanoi__snapshot-tim-kiem__x",
    }),
  );
  assert.equal(items.length, 1);
  assert.equal(items[0].meta?.discoverySnapshot, "hanoi__snapshot-tim-kiem__x");
  assert.equal(stats.errors, 2);
  assert.equal(stats.emptyRetried, 0);
  assert.equal(count(calls, "1003"), 1);
  assert.equal(stats.stoppedForErrors, false);
});

test("collectBatch (hàng đợi cũ): lỗi quá 10% vẫn chạy hết — luật dừng chỉ áp cho lượt theo tệp ID", async () => {
  const pages: Pages = {};
  const batch = Array.from({ length: 10 }, (_, i) => String(4000 + i));
  for (const id of batch) pages[id] = new Error("navigation timeout");
  const { stats } = await collectBatch(base(fakeLoad(pages), { batch, fromIdFile: false }));
  assert.equal(stats.errors, 10);
  assert.equal(stats.attempted, 10);
  assert.equal(stats.stoppedForErrors, false);
});

// ---------- collectBatch: chung cho hai lối ----------

test("collectBatch: hết chỗ ở khung mặc định thì hỏi lại với hai đêm trống đầu tiên từ lịch", async () => {
  const calls: string[] = [];
  const d1 = new Date(Date.now() + 8 * 864e5).toISOString().slice(0, 10);
  const d2 = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10);
  const cal = {
    data: {
      node: {
        pdpAvailabilityCalendar: {
          calendarMonths: [{ days: [{ calendarDate: d1, available: true }, { calendarDate: d2, available: true }] }],
        },
      },
    },
  };
  const { items, stats } = await collectBatch(base(fakeLoad({ 1001: page({ pdp: null, cal }) }, calls)));
  assert.deepEqual(calls, [`1001|${CI}|${CO}`, `1001|${d1}|${d2}`]);
  assert.equal(stats.priceRetried, 1);
  assert.equal(items[0].meta?.hasPrice, false, "nạp lại vẫn không có giá thì giữ kết quả lần đầu");
  assert.equal(items[0].meta?.hasCalendar, true);
});

test("collectBatch: lưu checkpoint mỗi 10 căn, kể cả căn lỗi", async () => {
  let saves = 0;
  const pages: Pages = {};
  const batch = Array.from({ length: 25 }, (_, i) => String(5000 + i));
  for (const id of batch) pages[id] = Number(id) % 3 === 0 ? new Error("lỗi giả") : page();
  const { stats } = await collectBatch(
    base(fakeLoad(pages), { batch, fromIdFile: false, onCheckpoint: async () => { saves++; } }),
  );
  assert.equal(saves, 2, "căn thứ 10 và thứ 20");
  assert.equal(stats.attempted, 25);
});

test("collectBatch: thời gian tính theo đồng hồ đưa vào, cộng cho mọi căn kể cả căn lỗi", async () => {
  let clock = 0;
  // hàng đợi cũ để cả ba căn đều được thử (lượt 3 căn mà theo tệp ID thì một lỗi đã đạt luật dừng)
  const { stats } = await collectBatch(
    base(fakeLoad({ 1001: page(), 1002: new Error("lỗi giả"), 1003: empty({ status: 404 }) }), {
      batch: ["1001", "1002", "1003"],
      fromIdFile: false,
      now: () => (clock += 1000),
    }),
  );
  assert.equal(stats.attempted, 3);
  // đồng hồ giả tiến 1000 ms mỗi lần đọc; mỗi căn đọc hai lần (trước, sau) nên đóng góp 1000 ms
  assert.equal(stats.wallMs, 3000, "căn sống và căn lỗi đều được tính");
});
