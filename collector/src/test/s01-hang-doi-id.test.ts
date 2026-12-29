import { strict as assert } from "node:assert";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright-core";

import {
  parseIdList,
  classifyPage,
  shouldStopOnErrors,
  batchSizeFor,
  doneKeyFor,
  remainingCount,
  collectBatch,
  airbnbListing,
  type LoadPage,
  type LoadedPage,
} from "../collectors/airbnb-listing.js";

/**
 * Nấc 1 (claudedp-2911-5): bộ thu chi tiết S01 chạy theo tệp ID đưa từ ngoài — thử 100 căn lấy mã từ
 * danh sách S02 (ngoại lệ luật 5, Mạnh chốt 03/11). Chỉ test hàm thuần, vòng lặp đã tách (nạp trang giả),
 * và collect() thật với trình duyệt giả; không mở trình duyệt, không gọi nguồn. Tên miền trong trang giả
 * là .test (RFC 2606).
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

// ---------- doneKeyFor, remainingCount (claudedp-0812-4, AC-5) ----------

test("doneKeyFor: lượt cũ giữ khoá doneIds; lối tệp ID có khoá riêng theo đúng tệp — hai lối không cắt nhau", () => {
  assert.equal(doneKeyFor(""), "doneIds", "hàng đợi cũ đọc tiếp state đã có");
  assert.equal(doneKeyFor("/tmp/a/ds-100.txt"), "doneIds:id-file:/tmp/a/ds-100.txt");
  assert.notEqual(doneKeyFor("/tmp/a/ds-100.txt"), doneKeyFor("/tmp/a/ds-200.txt"), "hai tệp khác nhau");
  assert.notEqual(doneKeyFor("/tmp/a/ds-100.txt"), "doneIds");
});

test("remainingCount: số còn chỉ tính trên ID của danh sách hiện tại — ID đã thu của danh sách khác không làm số âm", () => {
  // Lượt tuần 06/12 ghi «còn -445 id»: danh sách của lượt nhỏ hơn danh sách đã thu nằm trong checkpoint.
  assert.equal(remainingCount(new Set(["1001", "1002", "1003"]), new Set(["1001", "9001", "9002", "9003"])), 2);
  assert.equal(remainingCount(new Set(["1001", "1002", "1003"]), new Set()), 3);
  assert.equal(remainingCount(new Set(["1001", "1002", "1003"]), new Set(["1003", "1002", "1001"])), 0);
  assert.equal(remainingCount(new Set(), new Set(["1001"])), 0);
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
  assert.equal(thuocTinh(items[0]).pageOutcome, "live");
  assert.deepEqual(got, ["1001", "1002"]);
  assert.equal(stats.attempted, 2);
  assert.equal(stats.hasCalendar, 2);
  assert.equal(stats.hasPrice, 1);
  assert.equal(stats.errors, 0);
  assert.equal(stats.blockedAt, null);
});

/** payload của một item — đọc ba khoá bộ thu ghi kèm (httpStatus, pageTitle, pageOutcome). */
const thuocTinh = (it: { payload: unknown }): Record<string, unknown> => it.payload as Record<string, unknown>;

test("collectBatch (tệp ID): 404 là «đã rời» không tính lỗi; 200 trống nạp lại đúng một lần rồi mới kết luận «trống»", async () => {
  const calls: string[] = [];
  const { items, stats } = await collectBatch(
    base(fakeLoad({ 1003: empty({ status: 404 }), 1004: empty() }, calls), { batch: ["1003", "1004"] }),
  );
  assert.deepEqual(items.map((i) => thuocTinh(i).pageOutcome), ["gone", "empty"]);
  assert.equal(count(calls, "1003"), 1, "404 không nạp lại");
  assert.equal(count(calls, "1004"), 2, "trống nạp lại đúng một lần");
  assert.equal(stats.gone, 1);
  assert.equal(stats.empty, 1);
  assert.equal(stats.emptyRetried, 1);
  assert.equal(stats.errors, 0);
  assert.equal(stats.stoppedForErrors, false);
});

test("collectBatch (tệp ID): căn đã rời trả 200 kèm JSON nhúng lỗi là «đã rời» — thành item, giữ JSON nhúng, không nạp lại", async () => {
  const calls: string[] = [];
  const { items, stats } = await collectBatch(
    base(fakeLoad({ 1003: page({ state: stateDaRoi(), pdp: null, cal: null, title: "Trang chủ" }), 1002: page() }, calls), {
      batch: ["1003", "1002"],
    }),
  );
  assert.deepEqual(items.map((i) => i.sourceId), ["1003", "1002"]);
  assert.equal(thuocTinh(items[0]).pageOutcome, "gone");
  assert.equal(stats.gone, 1);
  assert.equal(stats.errors, 0);
  assert.equal(count(calls, "1003"), 1, "không nạp lại");
});

test("collectBatch (tệp ID): AC-7 — căn đã rời, căn trống vẫn thành item: giữ nguyên dữ liệu trang (dấu hiệu lệnh đo), kèm cờ phân loại, không tính lỗi", async () => {
  // Lỗi lượt chấm 1 (claudedp-0812-4): bộ thu tự kết luận rồi bỏ căn khỏi bản thô, nên stg không bao giờ có
  // căn đã rời và lệnh đo AC-7 (đếm «Permission denied» trong payload trên stg) luôn ra 0.
  const got: string[] = [];
  const calls: string[] = [];
  const { items, stats } = await collectBatch(
    base(
      fakeLoad(
        {
          1003: page({ state: stateDaRoi(), pdp: null, cal: null, title: "Trang chủ" }),
          1004: empty({ status: 404 }),
          1005: empty({ title: "Đang tải" }),
          1002: page(),
        },
        calls,
      ),
      { batch: ["1003", "1004", "1005", "1002"], onCaptured: (id) => got.push(id) },
    ),
  );
  assert.deepEqual(items.map((i) => i.sourceId), ["1003", "1004", "1005", "1002"], "căn đã rời, căn trống không bị bỏ khỏi bản thô");

  const [daRoiJson, daRoi404, trong, song] = items.map(thuocTinh);
  // Dấu hiệu lệnh đo AC-7 dùng: JSON nhúng lỗi vẫn nằm nguyên trong payload.
  assert.match(JSON.stringify(daRoiJson.deferredState), /Permission denied/u);
  assert.equal(daRoiJson.pageOutcome, "gone");
  assert.equal(daRoiJson.httpStatus, 200);
  assert.equal(daRoiJson.pageTitle, "Trang chủ");
  assert.equal(daRoi404.pageOutcome, "gone");
  assert.equal(daRoi404.httpStatus, 404);
  assert.equal(daRoi404.deferredState, null, "404 không có JSON nhúng thì ghi rỗng, không bịa dấu hiệu");
  assert.equal(trong.pageOutcome, "empty");
  assert.equal(trong.httpStatus, 200);
  assert.equal(trong.pageTitle, "Đang tải");
  assert.equal(song.pageOutcome, "live");
  assert.equal(song.httpStatus, 200);
  // Căn còn sống giữ đúng hình payload như trước (bốn khoá cũ đứng đầu).
  assert.deepEqual(Object.keys(song).slice(0, 4), ["url", "deferredState", "pdpSections", "calendar"]);

  assert.deepEqual(got, ["1003", "1004", "1005", "1002"], "căn đã rời, căn trống cũng được đánh dấu đã thu");
  assert.equal(stats.gone, 2);
  assert.equal(stats.empty, 1);
  assert.equal(stats.alive, 1, "còn sống đếm riêng — mẫu số của hai số có lịch, có giá");
  assert.equal(stats.errors, 0);
  assert.equal(stats.stoppedForErrors, false);
  assert.equal(count(calls, "1003"), 1, "căn đã rời có JSON nhúng không nạp lại");
  assert.equal(count(calls, "1004"), 1, "404 không nạp lại");
  assert.equal(count(calls, "1005"), 2, "trống nạp lại đúng một lần");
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
  assert.deepEqual(
    Object.keys(items[0].payload as object),
    ["url", "deferredState", "pdpSections", "calendar", "pdpBookIt"],
    "lượt cũ ghi payload như trước, cộng khoá pdpBookIt của DATA-CONTRACT v17 — không có cờ phân loại",
  );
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

test("collectBatch (tệp ID): checkpoint định kỳ cũng tính căn đã rời, căn trống — chúng đã được đánh dấu đã thu", async () => {
  // Trước claudedp-0812-4 chúng không thành item nên nhịp lưu bỏ qua; giờ một tệp toàn căn đã rời cũng phải
  // lưu định kỳ, không thì đứt giữa chừng là mất hết tiến độ.
  let saves = 0;
  const pages: Pages = {};
  const batch = Array.from({ length: 12 }, (_, i) => String(6000 + i));
  for (const id of batch) pages[id] = empty({ status: 404 });
  const { stats } = await collectBatch(
    base(fakeLoad(pages), { batch, onCheckpoint: async () => { saves++; } }),
  );
  assert.equal(saves, 1, "căn thứ 10");
  assert.equal(stats.gone, 12);
  assert.equal(stats.errors, 0);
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

// ---------- collect() thật theo tệp ID: checkpoint riêng, số còn (claudedp-0812-4, AC-5) ----------
// Lỗi lượt chấm 1 nằm ở đoạn nối trong collect(), chỗ không có test vì hàm mở trình duyệt thật. Ở đây chạy
// collect() thật bằng ctx giả và trình duyệt giả: thay chromium.launch trên chính đối tượng của playwright-core
// (hai import cùng một bản thể) — không mở Chrome, không gọi nguồn, không ghi state ra đĩa.

type CheckpointGia = {
  get: <T>(key: string) => T | undefined;
  set: (key: string, value: unknown) => void;
  save: () => Promise<void>;
};

/** Checkpoint trong bộ nhớ, cùng hình CheckpointLike. Việc lưu ra đĩa là của scheduler, ở sau collect(). */
function memCheckpoint(banDau: Record<string, unknown> = {}): CheckpointGia {
  const kho = new Map<string, unknown>(Object.entries(banDau));
  return {
    get: <T>(key: string): T | undefined => kho.get(key) as T | undefined,
    set: (key, value) => void kho.set(key, value),
    save: async () => {},
  };
}

/** Tệp ID tạm trong thư mục tạm riêng. `ghi()` soạn lại nội dung (người điều hành sửa tệp giữa hai lượt);
 *  `don()` dọn sau khi test xong. */
async function tepIdTam(ids: string[]): Promise<{ idFile: string; ghi: (idsMoi: string[]) => Promise<void>; don: () => Promise<void> }> {
  const dir = await mkdtemp(join(tmpdir(), "s01-tep-id-"));
  const idFile = join(dir, "ds.txt");
  const ghi = async (ds: string[]) => writeFile(idFile, `${ds.join("\n")}\n`, "utf8");
  await ghi(ids);
  return { idFile, ghi, don: () => rm(dir, { recursive: true, force: true }) };
}

/** Một snapshot discovery giả trong thư mục tạm, đúng hình bộ thu tìm kiếm ghi (một tệp items-*.json.gz) — để
 *  chạy collect() thật ở lượt cũ. Tên thư mục suy từ id của bộ thu nên test không chép tên nguồn. */
async function snapshotDiscoveryTam(ids: string[]): Promise<{ snapshotRoot: string; don: () => Promise<void> }> {
  const snapshotRoot = await mkdtemp(join(tmpdir(), "s01-discovery-"));
  const dir = join(snapshotRoot, "hanoi", `hanoi__${airbnbListing.id.replace(/-listing$/u, "-discovery")}__2026-12-06T000000000`);
  await mkdir(dir, { recursive: true });
  await writeFile(
    join(dir, "items-0001.json.gz"),
    gzipSync(Buffer.from(JSON.stringify(ids.map((sourceId) => ({ sourceId }))), "utf8")),
  );
  return { snapshotRoot, don: () => rm(snapshotRoot, { recursive: true, force: true }) };
}

/** Một trang giả cho một ID: mã trạng thái của tài liệu chính và chữ của JSON nhúng (null = không có). */
type TrangGia = { status: number; stateText?: string | null };

const ghiChu = (coverage: { notes?: string[] }): string => (coverage.notes ?? []).join("\n");

/** Chạy collect() thật với trình duyệt giả. Có `idFile` → lối tệp ID; không có → lượt cũ, đọc snapshot discovery
 *  giả trong `snapshotRoot`. Trả về kết quả, các ID đã gọi (kể cả lần nạp lại) và số lần «mở trình duyệt». */
async function collectGia(args: {
  checkpoint: CheckpointGia;
  trang: Record<string, TrangGia>;
  idFile?: string;
  snapshotRoot?: string;
}) {
  const goi: string[] = [];
  const mo = { so: 0 };
  let idHienTai = "";
  const page = {
    waitForResponse: async () => null,
    goto: async (url: string) => {
      idHienTai = String(new URL(url).pathname.split("/").pop() ?? "");
      goi.push(idHienTai);
      return { status: () => args.trang[idHienTai]?.status ?? 404 };
    },
    evaluate: async () => {},
    $eval: async () => args.trang[idHienTai]?.stateText ?? null,
    title: async () => "Trang giả",
  };
  const launchGoc = chromium.launch;
  const launchGia = async () => {
    mo.so++;
    return { newPage: async () => page, close: async () => {} };
  };
  chromium.launch = launchGia as never;
  assert.equal(chromium.launch, launchGia, "phải thay được chromium.launch trước khi gọi collect() — không được mở Chrome thật");
  // Lối chạy và quy mô chỉ do biến môi trường quyết định: gỡ các biến đó khỏi môi trường ngoài trong lúc test.
  const cuTep = process.env.S01_LISTING_ID_FILE;
  const cuQuyMo = Object.entries(process.env).filter(([k]) => /LISTING_BATCH$/u.test(k));
  for (const [k] of cuQuyMo) delete process.env[k];
  if (args.idFile) process.env.S01_LISTING_ID_FILE = args.idFile;
  else delete process.env.S01_LISTING_ID_FILE;
  try {
    const ketQua = await airbnbListing.collect({
      city: { id: "hanoi", name: "Hà Nội", country: "vn", center: [105.8, 21.0] },
      checkpoint: args.checkpoint,
      rateLimit: { take: async () => {} },
      log: () => {},
      paths: { snapshotRoot: args.snapshotRoot ?? tmpdir(), stateDir: tmpdir() },
    } as never);
    return { ...ketQua, goi, mo: mo.so };
  } finally {
    chromium.launch = launchGoc;
    if (cuTep === undefined) delete process.env.S01_LISTING_ID_FILE;
    else process.env.S01_LISTING_ID_FILE = cuTep;
    for (const [k, v] of cuQuyMo) process.env[k] = v;
  }
}

test("collect (tệp ID): AC-5 — thử đủ mọi ID trong tệp dù ID đã nằm trong doneIds của lượt discovery; checkpoint ghi ở khoá riêng", async () => {
  // Checkpoint của bộ thu là một tệp cho hai lối (khoá `<city>__<collector>` ở scheduler). Trước khi sửa, lối tệp
  // ID đọc chung doneIds với lượt discovery nên 1001, 1002 đã thu ở lượt discovery trước bị bỏ qua âm thầm —
  // lượt vẫn ghi «hàng đợi=12» nhưng chỉ thử mười căn, không dòng log nào báo. Mười hai căn để lượt chạm tới
  // lần lưu checkpoint định kỳ (mỗi 10 căn).
  const ids = Array.from({ length: 12 }, (_, i) => String(1001 + i));
  const daThuDiscovery = ["1001", "1002", "9001", "9002"];
  const checkpoint = memCheckpoint({ doneIds: daThuDiscovery });
  const tep = await tepIdTam(ids);
  try {
    const { items, goi, coverage } = await collectGia({
      checkpoint,
      idFile: tep.idFile,
      trang: {
        1001: { status: 404 },
        1002: { status: 200 },
        1003: { status: 200, stateText: JSON.stringify(stateDaRoi()) },
      },
    });
    assert.deepEqual([...new Set(goi)], ids, "mọi ID trong tệp đều được thử, kể cả ID đã thu ở lượt discovery");
    assert.deepEqual(items.map((i) => i.sourceId), ids, "căn đã rời (404), căn trống, căn đã rời (200 + JSON lỗi) đều vào bản thô");
    assert.deepEqual(
      items.map((i) => thuocTinh(i).pageOutcome),
      ["gone", "empty", ...Array(10).fill("gone")],
    );
    assert.match(JSON.stringify(thuocTinh(items[2]).deferredState), /Permission denied/u, "dấu hiệu lệnh đo AC-7 còn nguyên");
    assert.match(ghiChu(coverage), /còn 0 id cho lần chạy sau/u);
    assert.deepEqual(
      checkpoint.get<string[]>("doneIds"),
      daThuDiscovery,
      "không ghi vào khoá của lượt discovery — kể cả lần lưu định kỳ",
    );
    assert.deepEqual([...(checkpoint.get<string[]>(doneKeyFor(tep.idFile)) ?? [])].sort(), ids, "ghi vào khoá riêng của tệp");
  } finally {
    await tep.don();
  }
});

test("collect (tệp ID): AC-5 — số «còn» chỉ tính trên ID của tệp (không âm); chạy lại cùng tệp thì tiếp tục từ chỗ dừng, không gọi lại căn đã rời", async () => {
  const ids = ["1001", "1002", "1003"];
  const daThuDiscovery = Array.from({ length: 10 }, (_, i) => String(9001 + i));
  const checkpoint = memCheckpoint({ doneIds: daThuDiscovery });
  const tep = await tepIdTam(ids);
  try {
    // Lượt 1: 1001 đã rời (404); 1002 bị chặn (403) nên dừng; 1003 chưa được thử.
    const lan1 = await collectGia({ checkpoint, idFile: tep.idFile, trang: { 1001: { status: 404 }, 1002: { status: 403 } } });
    assert.deepEqual(lan1.items.map((i) => i.sourceId), ["1001"], "giữ căn đã thu trước điểm chặn");
    assert.match(ghiChu(lan1.coverage), /còn 2 id cho lần chạy sau/u, "trước khi sửa: 3 − 11 = «còn -8 id»");
    // Lượt 2: hết chặn — chỉ thử hai căn còn lại, không gọi lại căn đã rời.
    const lan2 = await collectGia({ checkpoint, idFile: tep.idFile, trang: {} });
    assert.deepEqual(lan2.goi, ["1002", "1003"], "tiếp tục từ chỗ dừng");
    assert.deepEqual(lan2.items.map((i) => i.sourceId), ["1002", "1003"]);
    assert.match(ghiChu(lan2.coverage), /còn 0 id cho lần chạy sau/u);
    // Lượt 3: đã fetch hết — không mở trình duyệt.
    const lan3 = await collectGia({ checkpoint, idFile: tep.idFile, trang: {} });
    assert.equal(lan3.mo, 0);
    assert.equal(lan3.items.length, 0);
    assert.deepEqual(lan3.coverage.notes, ["đã fetch hết — không còn việc"]);
    // Lượt 4: tệp được soạn lại (bớt 1001, 1003; thêm 1004). Số đã thu của tệp nay có ID nằm ngoài tệp —
    // công thức cũ ra 2 − 4 = «còn -2 id»; đúng ra là 0 (1004 vừa thu, 1002 đã thu từ trước).
    await tep.ghi(["1002", "1004"]);
    const lan4 = await collectGia({ checkpoint, idFile: tep.idFile, trang: {} });
    assert.deepEqual(lan4.goi, ["1004"], "ID đã thu trong tệp không gọi lại");
    assert.match(ghiChu(lan4.coverage), /còn 0 id cho lần chạy sau/u);
    assert.deepEqual(checkpoint.get<string[]>("doneIds"), daThuDiscovery, "khoá của lượt discovery nguyên vẹn qua bốn lượt");
  } finally {
    await tep.don();
  }
});

test("collect (hàng đợi cũ): AC-5 — số «còn» chỉ tính trên ID của snapshot discovery hiện có; ID đã thu của snapshot cũ không làm số âm", async () => {
  // Lượt tuần 06/12 thật ghi «còn -445 id»: snapshot discovery mới có ít ID hơn danh sách đã thu đang nằm trong
  // checkpoint, và công thức cũ lấy số ID của lượt trừ cả số đã thu nằm ngoài lượt.
  const ids = Array.from({ length: 30 }, (_, i) => String(7001 + i));
  const daThuCu = Array.from({ length: 40 }, (_, i) => String(8001 + i));
  const checkpoint = memCheckpoint({ doneIds: daThuCu });
  const snapshot = await snapshotDiscoveryTam(ids);
  try {
    // Lượt cũ mặc định 25 căn; mọi trang đều còn sống.
    const song = { status: 200, stateText: JSON.stringify(stateSong()) };
    const { items, coverage } = await collectGia({
      checkpoint,
      snapshotRoot: snapshot.snapshotRoot,
      trang: Object.fromEntries(ids.map((id) => [id, song])),
    });
    assert.equal(items.length, 25, "quy mô mặc định của lượt cũ");
    assert.deepEqual(
      Object.keys(items[0].payload as object),
      ["url", "deferredState", "pdpSections", "calendar", "pdpBookIt"],
      "payload như trước, cộng khoá pdpBookIt của DATA-CONTRACT v17 — không có cờ phân loại",
    );
    assert.match(ghiChu(coverage), /còn 5 id cho lần chạy sau/u, "30 − 25 = 5; công thức cũ ra 30 − 65 = «còn -35 id»");
    assert.equal(checkpoint.get<string[]>("doneIds")?.length, 65, "lượt cũ ghi tiếp vào khoá doneIds như trước");
  } finally {
    await snapshot.don();
  }
});
