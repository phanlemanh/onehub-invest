import { strict as assert } from "node:assert";
import { readdirSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import { chromium } from "playwright-core";

import { airbnbListing, collectBatch, type LoadPage, type LoadedPage } from "../collectors/airbnb-listing.js";
import * as boThu from "../collectors/airbnb-listing.js";

/**
 * claudedp-2112-28 (nấc 0b) — chỗ bắt giá của bộ thu chi tiết S01. Từ 13/12/2026 trang căn không còn mang giá trong
 * phản hồi StaysPdpSections (nơi bộ thu đọc): giá nằm ở phản hồi riêng StaysPdpBookItQuery (khối đặt phòng). Ở đây:
 * đọc giá (readPrice: mới trước, cũ sau, không lấy giá căn tương tự), vòng thu collectBatch theo bốn ca của lời
 * giao, và collect() thật với trình duyệt giả (phản hồi tới sau khi cuộn vẫn bắt được). Fixture là thân phản hồi
 * đã ghi ở máy thu (21/12) và bản thu 08/12, rút gọn, bỏ mã phiên và dữ liệu căn khác. Không mở trình duyệt, không
 * gọi nguồn. Tên miền trong trang giả là .test (RFC 2606).
 *
 * Tệp này phải biên dịch được cả trên MÃ CŨ (đo «đỏ trước»): hàm mới đọc qua bảng tên, trang giả mang khoá mới
 * được ép kiểu — lúc đó các ca của hành vi mới đỏ, ca giữ hành vi cũ vẫn xanh.
 */

// ---------- fixture ----------

const fixture = (ten: string): unknown =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`../../src/test/fixtures/${ten}.json`, import.meta.url)), "utf8"));

/** Phản hồi khối đặt phòng (21/12): mang giá «3.030.982 ₫» — giá tổng cho 2 đêm. */
const BOOK_IT_GIA: unknown = fixture("s01-khoi-dat-phong-gia");
/** pdpSections bản 08/12: hai khối BookItSection còn mang giá «3.030.982 ₫». */
const PDP_GIA_CU: unknown = fixture("s01-pdp-gia-cu");
/** pdpSections hình 21/12: khối BookItSection chỉ còn __typename; node.pdpPresentation.bookIt rỗng. */
const PDP_KHONG_GIA: unknown = fixture("s01-pdp-khong-gia");
/** Danh sách căn tương tự (phản hồi gợi ý, 21/12): bốn giá của căn KHÁC. */
const GIA_CAN_TUONG_TU: unknown = fixture("s01-can-tuong-tu-gia");

/** Khoảng trắng giữa số và dấu ₫ trong chuỗi giá của nguồn là U+00A0 (không ngắt dòng), không phải dấu cách thường —
 *  như vậy ở bản thu 08/12 lẫn bản ghi 21/12. Chuỗi giá so sánh trong tệp này viết tường minh theo mã điểm. */
const NBSP = "\u00a0";
const GIA = `3.030.982${NBSP}₫`;
const GIA_CAN_KHAC = `2.000.000${NBSP}₫`;
const GIA_LOG = (nguon: string): RegExp => new RegExp(`price=3\\.030\\.982${NBSP}₫ \\(${nguon}\\)`, "u");

// ---------- hàm mới đọc qua bảng tên (mã cũ chưa xuất) ----------

type DocGia = { price: string; from: "bookIt" | "pdpSections" } | null;
type HamReadPrice = (pdp: unknown, bookIt?: unknown) => DocGia;
const readPrice = (boThu as unknown as { readPrice?: HamReadPrice }).readPrice;
const priceOf = (boThu as unknown as { priceOf?: (pdp: unknown, bookIt?: unknown) => string | null }).priceOf;
type SoDoMoi = { noPrice?: number; priceFromBookIt?: number; priceFromSections?: number };
const soDo = (s: unknown): SoDoMoi => s as SoDoMoi;

const sanSang = () => assert.equal(typeof readPrice, "function", "bộ thu phải xuất hàm readPrice");

// ---------- dựng dữ liệu ----------

/** Bản sao JSON (không dùng structuredClone để không phụ thuộc lib). */
const banSao = <T>(v: T): T => JSON.parse(JSON.stringify(v) as string) as T;

const canTuongTu = (): unknown[] =>
  (GIA_CAN_TUONG_TU as { data: { node: { pdpPresentation: { similarListings: unknown[] } } } }).data.node.pdpPresentation
    .similarListings;

/** Phản hồi khối đặt phòng không có giá (chỉ còn phần khả năng đặt) — hình stub trong pdpSections 21/12. */
const BOOK_IT_RONG: unknown = {
  data: { node: { __typename: "DemandStayListing", pdpPresentation: { bookIt: { __typename: "StandardBookIt", availability: { __typename: "BookItAvailability", eligibility: null } } } } },
};

type Node = { __typename?: string; pdpPresentation?: Record<string, unknown> };
type Pdp = { data: Record<string, unknown> & { node?: Node } };

/** Hình GHÉP: nhánh «căn tương tự» nằm trong pdpSections (đúng chỗ nó nằm trong phản hồi gợi ý thật:
 *  data.node.pdpPresentation). Trên trang thật danh sách gợi ý là một phản hồi riêng mà bộ thu không bắt — ở đây ghép
 *  vào để thử luật «không lấy giá căn tương tự» ở nơi giá được đọc. `truoc` = nhánh đứng trước các khối của căn. */
const pdpCoCanTuongTu = (pdp: unknown, truoc: boolean, ds: unknown[] = canTuongTu()): unknown => {
  const g = banSao(pdp as Pdp);
  const node: Node = g.data.node ?? { __typename: "DemandStayListing" };
  node.pdpPresentation = { ...node.pdpPresentation, similarListings: ds };
  const conLai = Object.fromEntries(Object.entries(g.data).filter(([k]) => k !== "node"));
  g.data = truoc ? { node, ...conLai } : { ...conLai, node };
  return g;
};

/** Căn tương tự mang khối giá CÓ CẤU TRÚC như khối của căn (hình dựng; bản ghi 21/12 chỉ có một khoá `price` đứng lẻ):
 *  cách đọc theo cấu trúc chỉ thấy hình này, nên thiếu nó thì lớp lọc ở cách đọc ấy không được thử. */
const canTuongTuCoKhoiGia = (): unknown[] =>
  canTuongTu().map((x) => ({ ...(x as object), structuredDisplayPrice: { primaryLine: { price: GIA_CAN_KHAC, qualifier: "cho 2 đêm" } } }));

type Container = { section: Record<string, unknown> };

/** pdpSections bản cũ với giá đổi thành `gia` (mọi khối BookItSection có giá). */
const pdpGiaCuVoGia = (gia: string): unknown => {
  const g = banSao(PDP_GIA_CU as Pdp);
  const ds = (g.data.presentation as { stayProductDetailPage: { sections: { sections: Container[] } } }).stayProductDetailPage
    .sections.sections;
  for (const c of ds) {
    const s = c.section.structuredDisplayPrice as { primaryLine: Record<string, unknown> } | undefined;
    if (s) s.primaryLine.price = gia;
  }
  return g;
};

/** pdpSections bản cũ đã bỏ mọi khối giá (hình «khối rỗng» của 21/12 nhưng giữ các khoá khác). */
const pdpCuBoKhoiGia = (): unknown => {
  const g = banSao(PDP_GIA_CU as Pdp);
  const ds = (g.data.presentation as { stayProductDetailPage: { sections: { sections: Container[] } } }).stayProductDetailPage
    .sections.sections;
  for (const c of ds) delete c.section.structuredDisplayPrice;
  return g;
};

/** Phản hồi khối đặt phòng với một khối structuredDisplayPrice cho trước — GHÉP để thử đúng vị trí cấu trúc. */
const bookItVoGia = (sdp: Record<string, unknown>): unknown => ({
  data: { node: { pdpPresentation: { bookIt: { structuredDisplayPrice: sdp } } } },
});
type Line = { primaryLine: Record<string, unknown> };
type GiaCu = Pdp & { data: { presentation: { stayProductDetailPage: { sections: { sections: Container[] } } } } };

const lichRong = (): unknown => ({ data: { node: { pdpAvailabilityCalendar: { calendarMonths: [] } } } });
/** Lịch có hai đêm trống liền kề (xa hơn 7 ngày tới) → bộ thu sẽ nạp lại theo cửa sổ này. */
const cuaSo = (): { ci: string; co: string } => {
  const d = new Date(Date.now() + 90 * 864e5);
  return { ci: d.toISOString().slice(0, 10), co: new Date(d.getTime() + 864e5).toISOString().slice(0, 10) };
};
const lichCoCuaSo = (): unknown => {
  const w = cuaSo();
  return {
    data: {
      node: {
        pdpAvailabilityCalendar: {
          calendarMonths: [{ days: [{ calendarDate: w.ci, available: true }, { calendarDate: w.co, available: true }] }],
        },
      },
    },
  };
};

// ---------- readPrice: đọc giá ----------

test("readPrice: có phản hồi khối đặt phòng mang giá → đọc giá của căn, nguồn bookIt", () => {
  sanSang();
  assert.deepEqual(readPrice?.(PDP_KHONG_GIA, BOOK_IT_GIA), { price: GIA, from: "bookIt" });
  assert.deepEqual(readPrice?.(null, BOOK_IT_GIA), { price: GIA, from: "bookIt" }, "pdpSections không bắt được vẫn có giá");
});

test("readPrice: chỉ có phản hồi cũ (pdpSections bản 08/12) mang giá → vẫn đọc được, nguồn pdpSections", () => {
  sanSang();
  assert.deepEqual(readPrice?.(PDP_GIA_CU), { price: GIA, from: "pdpSections" });
  assert.deepEqual(readPrice?.(PDP_GIA_CU, undefined), { price: GIA, from: "pdpSections" });
  assert.deepEqual(readPrice?.(PDP_GIA_CU, null), { price: GIA, from: "pdpSections" }, "phản hồi mới không tới (null)");
});

test("readPrice: phản hồi mới không có giá (rỗng, hỏng, không phải JSON) mà phản hồi cũ có giá → lấy giá cũ", () => {
  sanSang();
  assert.deepEqual(readPrice?.(PDP_GIA_CU, BOOK_IT_RONG), { price: GIA, from: "pdpSections" });
  assert.deepEqual(readPrice?.(PDP_GIA_CU, {}), { price: GIA, from: "pdpSections" });
  assert.deepEqual(readPrice?.(PDP_GIA_CU, "không phải JSON"), { price: GIA, from: "pdpSections" });
});

test("readPrice: cả hai phản hồi đều có giá → giá của phản hồi khối đặt phòng thắng", () => {
  sanSang();
  assert.deepEqual(readPrice?.(pdpGiaCuVoGia(`1.234.567${NBSP}₫`), BOOK_IT_GIA), { price: GIA, from: "bookIt" });
});

test("readPrice: ca 4 — không có giá nào, danh sách căn tương tự có giá → null, không lấy giá căn tương tự", () => {
  sanSang();
  assert.equal(readPrice?.(pdpCoCanTuongTu(PDP_KHONG_GIA, false), BOOK_IT_RONG), null, "nhánh căn tương tự sau các khối của căn");
  assert.equal(readPrice?.(pdpCoCanTuongTu(PDP_KHONG_GIA, true), BOOK_IT_RONG), null, "nhánh căn tương tự đứng trước");
  assert.equal(readPrice?.(pdpCoCanTuongTu(pdpCuBoKhoiGia(), true)), null, "mẫu chữ lối cũ cũng không vớ giá căn tương tự");
  assert.equal(readPrice?.(GIA_CAN_TUONG_TU), null, "chỉ có danh sách căn tương tự");
});

test("readPrice: nhánh căn tương tự đứng trước khối giá → vẫn lấy đúng giá của căn", () => {
  sanSang();
  assert.deepEqual(readPrice?.(pdpCoCanTuongTu(PDP_GIA_CU, true)), { price: GIA, from: "pdpSections" });
  assert.deepEqual(readPrice?.(pdpCoCanTuongTu(PDP_GIA_CU, false)), { price: GIA, from: "pdpSections" });
});

test("readPrice: căn tương tự mang khối giá có cấu trúc → không lấy ở cách đọc theo cấu trúc, đứng trước hay sau khối của căn", () => {
  sanSang();
  for (const truoc of [true, false]) {
    const nhan = truoc ? "đứng trước" : "đứng sau";
    assert.equal(readPrice?.(pdpCoCanTuongTu(PDP_KHONG_GIA, truoc, canTuongTuCoKhoiGia()), BOOK_IT_RONG), null, `căn không có giá, nhánh ${nhan}`);
    assert.deepEqual(readPrice?.(pdpCoCanTuongTu(PDP_GIA_CU, truoc, canTuongTuCoKhoiGia())), { price: GIA, from: "pdpSections" }, `căn có giá, nhánh ${nhan}`);
  }
});

test("readPrice: trang giả cũ (một cặp price đứng lẻ) và biến thể khoá giá → vẫn đọc được", () => {
  sanSang();
  assert.deepEqual(readPrice?.({ price: "640.000 ₫" }), { price: "640.000 ₫", from: "pdpSections" });
  assert.deepEqual(readPrice?.({ a: { discountedPrice: "640.000 ₫" } }), { price: "640.000 ₫", from: "pdpSections" });
  // Biến thể khoá giá ở khối đặt phòng — GHÉP (bản đo 21/12 chỉ có primaryLine.price).
  assert.deepEqual(readPrice?.(PDP_KHONG_GIA, bookItVoGia({ primaryLine: { discountedPrice: "640.000 ₫" } })), { price: "640.000 ₫", from: "bookIt" });
  assert.deepEqual(readPrice?.(PDP_KHONG_GIA, bookItVoGia({ primaryLine: { priceString: "640.000 ₫" } })), { price: "640.000 ₫", from: "bookIt" });
  assert.deepEqual(readPrice?.(PDP_KHONG_GIA, bookItVoGia({ priceString: "640.000 ₫" })), { price: "640.000 ₫", from: "bookIt" });
});

test("readPrice: giá không hợp lệ (chữ, số, rỗng, chỉ dấu tiền) ở đúng vị trí của hai phản hồi và ở cặp đứng lẻ → null", () => {
  sanSang();
  const khongHop: Record<string, unknown>[] = [{ price: 640000 }, { price: "" }, { price: "Liên hệ chủ nhà" }, { price: "₫" }, { price: null }, {}];
  for (const x of khongHop) {
    const nhan = JSON.stringify(x);
    // đúng vị trí cấu trúc của khối đặt phòng (primaryLine)
    assert.equal(readPrice?.(PDP_KHONG_GIA, bookItVoGia({ primaryLine: x })), null, `khối đặt phòng primaryLine=${nhan}`);
    // đúng vị trí cấu trúc của pdpSections bản cũ (BookItSection.structuredDisplayPrice.primaryLine); bỏ phần giải thích
    // để giá chỉ còn ở primaryLine — lối cũ (mẫu chữ) vẫn đọc được priceString ở phần giải thích, như mã cũ.
    const g = banSao(PDP_GIA_CU as GiaCu);
    for (const c of g.data.presentation.stayProductDetailPage.sections.sections) {
      const s = c.section.structuredDisplayPrice as Line & { explanationData?: unknown } | undefined;
      if (!s) continue;
      s.primaryLine = { ...x, __typename: "QualifiedDisplayPriceLine" };
      delete s.explanationData;
    }
    assert.equal(readPrice?.(g), null, `pdpSections primaryLine=${nhan}`);
    // cặp khoá giá đứng lẻ (trang giả của các test cũ)
    assert.equal(readPrice?.(x), null, `pdp=${nhan}`);
    assert.equal(readPrice?.(PDP_KHONG_GIA, x), null, `bookIt=${nhan}`);
  }
  assert.equal(readPrice?.(null), null);
  assert.equal(readPrice?.(undefined, undefined), null);
});

test("priceOf: trả chuỗi giá hoặc null — vỏ của readPrice", () => {
  assert.equal(typeof priceOf, "function", "bộ thu phải xuất hàm priceOf");
  assert.equal(priceOf?.(PDP_KHONG_GIA, BOOK_IT_GIA), GIA);
  assert.equal(priceOf?.(PDP_GIA_CU), GIA);
  assert.equal(priceOf?.(PDP_KHONG_GIA), null);
  assert.equal(priceOf?.(pdpCoCanTuongTu(PDP_KHONG_GIA, true), BOOK_IT_RONG), null);
});

// ---------- collectBatch: vòng thu theo bốn ca ----------

const CI = "2027-01-20";
const CO = "2027-01-22";

/** Trang căn giả — có thể mang phản hồi khối đặt phòng (khoá mới; ép kiểu để mã cũ cũng biên dịch được). */
const trang = (x: Record<string, unknown>): LoadedPage =>
  ({
    url: "https://example.test/rooms/1",
    state: { listing: true },
    pdp: { price: "640.000 ₫" },
    cal: lichRong(),
    status: 200,
    title: "Căn mẫu",
    ...x,
  }) as unknown as LoadedPage;

type Args = Parameters<typeof collectBatch>[0];

/** Nạp trang giả: mỗi id một trang; ghi lại mỗi lời gọi `<id>|<ci>|<co>` để soi số lần nạp và cửa sổ hỏi giá. */
type TrangGia = Record<string, Record<string, unknown> | Record<string, unknown>[]>;
function loadGia(trangTheoId: TrangGia, calls?: string[]): LoadPage {
  const daGoi = new Map<string, number>();
  return async (id, ci, co) => {
    calls?.push(`${id}|${ci}|${co}`);
    const n = (daGoi.get(id) ?? 0) + 1;
    daGoi.set(id, n);
    const ds = trangTheoId[id];
    const x = Array.isArray(ds) ? ds[n - 1] : n === 1 ? ds : undefined;
    if (!x) throw new Error(`thiếu trang giả cho ${id} lần ${n}`);
    return trang(x);
  };
}

function base(load: LoadPage, over: Partial<Args> = {}): Args {
  return { batch: ["1001"], fromIdFile: false, idSource: "ban-gia", defaultCi: CI, defaultCo: CO, log: () => {}, load, ...over };
}

const thuLog = (): { log: (...a: unknown[]) => void; dong: string[] } => {
  const dong: string[] = [];
  return { log: (...a: unknown[]) => void dong.push(a.join(" ")), dong };
};

test("collectBatch: ca 1 — có phản hồi giá mới → item có giá, hasPrice 1, nguồn «khối đặt phòng» 1, không nạp lại", async () => {
  const calls: string[] = [];
  const { log, dong } = thuLog();
  const { items, stats } = await collectBatch(
    base(loadGia({ "1001": { pdp: PDP_KHONG_GIA, cal: lichRong(), bookIt: BOOK_IT_GIA } }, calls), { log }),
  );
  assert.equal(stats.hasPrice, 1, "trang hình mới phải đọc được giá");
  assert.equal(stats.priceRetried, 0);
  assert.equal(calls.length, 1);
  assert.equal(items[0]?.meta?.hasPrice, true);
  assert.equal(soDo(stats).priceFromBookIt, 1);
  assert.equal(soDo(stats).priceFromSections, 0);
  assert.equal(soDo(stats).noPrice, 0);
  assert.match(dong.join("\n"), GIA_LOG("bookIt"));
});

test("collectBatch: ca 2 — chỉ phản hồi cũ mang giá → item có giá như trước, không nạp lại (ca giữ hành vi cũ)", async () => {
  const calls: string[] = [];
  const { log, dong } = thuLog();
  const { items, stats } = await collectBatch(
    base(loadGia({ "1001": { pdp: PDP_GIA_CU, cal: lichRong(), bookIt: null } }, calls), { log }),
  );
  assert.equal(stats.hasPrice, 1);
  assert.equal(stats.priceRetried, 0);
  assert.equal(calls.length, 1);
  assert.equal(items[0]?.meta?.hasPrice, true);
  assert.match(dong.join("\n"), new RegExp(`price=3\\.030\\.982${NBSP}₫`, "u"), "log in giá đọc được");
});

test("collectBatch: ca 2 — số đo nguồn ghi «phản hồi trang» 1, «khối đặt phòng» 0, log nêu nguồn pdpSections", async () => {
  const { log, dong } = thuLog();
  const { stats } = await collectBatch(base(loadGia({ "1001": { pdp: PDP_GIA_CU, cal: lichRong(), bookIt: null } }), { log }));
  assert.match(dong.join("\n"), GIA_LOG("pdpSections"));
  assert.equal(soDo(stats).priceFromSections, 1);
  assert.equal(soDo(stats).priceFromBookIt, 0);
  assert.equal(soDo(stats).noPrice, 0);
});

test("collectBatch: ba căn ba nguồn giá → khối đặt phòng 1, phản hồi trang 1, không có giá 1; tổng bằng hasPrice và alive", async () => {
  const { stats } = await collectBatch(
    base(
      loadGia({
        "1001": { pdp: PDP_KHONG_GIA, cal: lichRong(), bookIt: BOOK_IT_GIA },
        "1002": { pdp: PDP_GIA_CU, cal: lichRong(), bookIt: null },
        "1003": { pdp: PDP_KHONG_GIA, cal: lichRong(), bookIt: BOOK_IT_RONG },
      }),
      { batch: ["1001", "1002", "1003"] },
    ),
  );
  assert.equal(stats.alive, 3);
  assert.equal(stats.hasPrice, 2);
  assert.equal(soDo(stats).priceFromBookIt, 1);
  assert.equal(soDo(stats).priceFromSections, 1);
  assert.equal(soDo(stats).noPrice, 1);
  assert.equal(soDo(stats).priceFromBookIt! + soDo(stats).priceFromSections!, stats.hasPrice);
  assert.equal(soDo(stats).noPrice! + stats.hasPrice, stats.alive);
});

test("collectBatch: ca 4 — không có giá nào → item vẫn được ghi, hasPrice false, log ghi «price=—» (ca giữ hành vi cũ)", async () => {
  const calls: string[] = [];
  const { log, dong } = thuLog();
  const { items, stats } = await collectBatch(
    base(loadGia({ "1001": { pdp: PDP_KHONG_GIA, cal: lichRong(), bookIt: BOOK_IT_RONG } }, calls), { log }),
  );
  assert.equal(calls.length, 1);
  assert.equal(stats.hasPrice, 0);
  assert.equal(stats.priceRetried, 0);
  assert.equal(items.length, 1);
  assert.equal(items[0]?.meta?.hasPrice, false);
  assert.match(dong.join("\n"), /price=—$/mu);
});

test("collectBatch: ca 4 — không có giá nào, lịch không có cửa sổ → đếm riêng noPrice 1, không trộn vào số thử lại", async () => {
  const calls: string[] = [];
  const { stats } = await collectBatch(base(loadGia({ "1001": { pdp: PDP_KHONG_GIA, cal: lichRong(), bookIt: BOOK_IT_RONG } }, calls)));
  assert.equal(soDo(stats).noPrice, 1);
  assert.equal(soDo(stats).priceFromBookIt, 0);
  assert.equal(soDo(stats).priceFromSections, 0);
  assert.equal(stats.priceRetried, 0);
  assert.equal(calls.length, 1);
});

test("collectBatch: ca 4 — danh sách căn tương tự có giá mà không có giá nào → item vẫn trống, hasPrice 0, noPrice 1", async () => {
  const calls: string[] = [];
  const { log, dong } = thuLog();
  const { items, stats } = await collectBatch(
    base(
      loadGia(
        { "1001": { pdp: pdpCoCanTuongTu(PDP_KHONG_GIA, false), cal: lichRong(), bookIt: BOOK_IT_RONG } },
        calls,
      ),
      { log },
    ),
  );
  assert.equal(stats.hasPrice, 0, "giá của căn tương tự không được tính là giá của căn");
  assert.equal(items[0]?.meta?.hasPrice, false);
  assert.equal(soDo(stats).noPrice, 1);
  assert.doesNotMatch(dong.join("\n"), /price=2\./u, "log không in giá căn tương tự");
});

test("collectBatch: ca 4 — không có giá, lịch có cửa sổ → nạp lại một lần theo cửa sổ; lần hai có phản hồi giá mới thì lấy", async () => {
  const calls: string[] = [];
  const { log, dong } = thuLog();
  const w = cuaSo();
  const { items, stats } = await collectBatch(
    base(
      loadGia(
        {
          "1001": [
            { pdp: PDP_KHONG_GIA, cal: lichCoCuaSo(), bookIt: BOOK_IT_RONG },
            { pdp: PDP_KHONG_GIA, cal: lichCoCuaSo(), bookIt: BOOK_IT_GIA },
          ],
        },
        calls,
      ),
      { log },
    ),
  );
  assert.equal(calls.length, 2);
  assert.equal(calls[1], `1001|${w.ci}|${w.co}`);
  assert.equal(stats.priceRetried, 1);
  assert.equal(stats.hasPrice, 1);
  assert.equal(soDo(stats).noPrice, 0);
  assert.equal(soDo(stats).priceFromBookIt, 1);
  assert.equal(items.length, 1);
  assert.equal(items[0]?.meta?.hasPrice, true);
  assert.match(dong.join("\n"), GIA_LOG("bookIt"));
});

test("collectBatch: ca 4 — nạp lại vẫn không có giá → trống, noPrice 1, priceRetried 1, vẫn ghi một item", async () => {
  const calls: string[] = [];
  const { items, stats } = await collectBatch(
    base(
      loadGia(
        { "1001": [
          { pdp: PDP_KHONG_GIA, cal: lichCoCuaSo(), bookIt: BOOK_IT_RONG },
          { pdp: PDP_KHONG_GIA, cal: lichCoCuaSo(), bookIt: BOOK_IT_RONG },
        ] },
        calls,
      ),
    ),
  );
  assert.equal(calls.length, 2);
  assert.equal(stats.priceRetried, 1);
  assert.equal(stats.hasPrice, 0);
  assert.equal(soDo(stats).noPrice, 1);
  assert.equal(items.length, 1);
  assert.equal(items[0]?.meta?.hasPrice, false);
});

test("collectBatch (tệp ID): trang chỉ có phản hồi khối đặt phòng → còn sống, không nạp lại, có giá", async () => {
  const calls: string[] = [];
  const { items, stats } = await collectBatch(
    base(loadGia({ "1001": { state: null, pdp: null, cal: null, bookIt: BOOK_IT_GIA } }, calls), { fromIdFile: true }),
  );
  assert.equal(calls.length, 1);
  assert.equal(stats.empty, 0);
  assert.equal(stats.emptyRetried, 0);
  assert.equal(stats.alive, 1);
  assert.equal(stats.hasPrice, 1);
  assert.equal(items[0]?.meta?.hasPrice, true);
  assert.equal((items[0]?.payload as { pageOutcome?: string } | undefined)?.pageOutcome, "live");
});

test("collectBatch (tệp ID): trang trống lần đầu, nạp lại có phản hồi khối đặt phòng → đọc được giá sau lần nạp lại", async () => {
  const calls: string[] = [];
  const { items, stats } = await collectBatch(
    base(
      loadGia(
        {
          "1001": [{ state: null, pdp: null, cal: null, bookIt: undefined }, { pdp: PDP_KHONG_GIA, cal: lichRong(), bookIt: BOOK_IT_GIA }],
        },
        calls,
      ),
      { fromIdFile: true },
    ),
  );
  assert.equal(calls.length, 2);
  assert.equal(stats.emptyRetried, 1);
  assert.equal(stats.empty, 0);
  assert.equal(stats.hasPrice, 1);
  assert.equal(items[0]?.meta?.hasPrice, true);
});

// ---------- collect() thật với trình duyệt giả ----------

const DISCOVERY_ID = airbnbListing.id.replace(/-listing$/u, "-discovery");
const TEN_BAN = `hanoi__${DISCOVERY_ID}__2026-12-20T125849571`;
/** Ba URL API của trang giả — cùng tên truy vấn với trang thật, tên miền .test. */
const URL_PDP = "https://example.test/api/v3/StaysPdpSections/ma";
const URL_BOOKIT = "https://example.test/api/v3/StaysPdpBookItQuery/ma";
const URL_CAL = "https://example.test/api/v3/StaysPdpAtomicAvailabilityCalendarV2Query/ma";

type Kieu = "pdp" | "cal" | "bookIt" | "khac";
/** Kịch bản mạng của trang giả: sau khi cuộn bao lâu miligiây thì mỗi phản hồi tới; «khong-toi» = phản hồi không tới. */
type KichBan = { pdp: number; cal: number; bookIt: number | "khong-toi" };
type TrangMang = { pdp: unknown; cal: unknown; bookIt: unknown };

/** Lỗi hết thời gian chờ như trình duyệt thật: waitForResponse của playwright NÉM TimeoutError, không trả null. */
const loiHetGio = (): Error => Object.assign(new Error("page.waitForResponse: Timeout exceeded"), { name: "TimeoutError" });

/** Trình duyệt giả cho collect(): phản hồi chỉ tới SAU khi cuộn (evaluate). Lời chờ phải đặt trước goto — đặt sau thì
 *  ghi vi phạm vào `loi` (lỗi ném trong lời chờ bị bộ thu nuốt nên không dùng lỗi). */
function browserGia(kich: KichBan, the: TrangMang) {
  const st = {
    daGoto: false,
    tCuon: 0,
    tDanhGia: 0,
    loi: [] as string[],
    dangKy: [] as Kieu[],
    daToi: new Set<Kieu>(),
    tGiai: {} as Partial<Record<Kieu, number>>,
    goi: [] as string[],
    url: [] as string[],
  };
  const doi = {} as Partial<Record<Kieu, { resolve: (v: unknown) => void; reject: (e: Error) => void }>>;
  /** Phân loại lời chờ của bộ thu bằng cách thử đúng một URL cho mỗi loại — bộ thu gọi r.url() như với Response thật. */
  const phanLoai = (pred: (r: { url: () => string }) => boolean): Kieu => {
    if (pred({ url: () => URL_BOOKIT })) return "bookIt";
    if (pred({ url: () => URL_PDP })) return "pdp";
    if (pred({ url: () => URL_CAL })) return "cal";
    return "khac";
  };
  const giai = (k: "pdp" | "cal" | "bookIt", than: unknown) => {
    st.tGiai[k] = performance.now();
    st.daToi.add(k);
    doi[k]?.resolve({ json: async () => than });
  };
  const page = {
    waitForResponse: (pred: (r: { url: () => string }) => boolean, opts?: { timeout?: number }) => {
      const k = phanLoai(pred);
      st.dangKy.push(k);
      if (st.daGoto) st.loi.push(`lời chờ ${k} đặt sau goto`);
      if (k === "khac") {
        st.loi.push("có lời chờ không khớp URL nào");
        return Promise.resolve(null);
      }
      // Phản hồi đã đi qua rồi thì lời chờ đặt sau đó không bao giờ thấy nó — hết giờ ngay.
      if (st.daToi.has(k)) return Promise.reject(loiHetGio());
      return new Promise((resolve, reject) => {
        doi[k] = { resolve: (v: unknown) => resolve(v), reject };
        // Hết thời gian chờ thì lời chờ ném lỗi — test không bao giờ treo.
        const hen = setTimeout(() => reject(loiHetGio()), opts?.timeout ?? 20_000);
        hen.unref?.();
      });
    },
    goto: async (url: string) => {
      st.daGoto = true;
      st.goi.push(String(new URL(url).pathname.split("/").pop() ?? ""));
      st.url.push(url);
      return { status: () => 200 };
    },
    evaluate: async () => {
      st.tCuon = performance.now();
      setTimeout(() => giai("pdp", the.pdp), kich.pdp);
      setTimeout(() => giai("cal", the.cal), kich.cal);
      if (kich.bookIt === "khong-toi")
        // Phản hồi không tới: lời chờ hết giờ và ném lỗi như trình duyệt thật (rút 20 giây còn 5 ms).
        setTimeout(() => {
          st.tGiai.bookIt = performance.now();
          doi.bookIt?.reject(loiHetGio());
        }, 5);
      else setTimeout(() => giai("bookIt", the.bookIt), kich.bookIt);
    },
    $eval: async () => {
      st.tDanhGia = performance.now();
      return '{"listing":true}';
    },
    title: async () => {
      st.daGoto = false; // cuối một lượt nạp: lời chờ của căn kế phải đặt trước goto kế
      return "Trang giả";
    },
  };
  return { page, st };
}

type CheckpointGia = {
  get: <T>(key: string) => T | undefined;
  set: (key: string, value: unknown) => void;
  save: () => Promise<void>;
};

function memCheckpoint(): CheckpointGia {
  const kho = new Map<string, unknown>();
  return {
    get: <T>(key: string): T | undefined => kho.get(key) as T | undefined,
    set: (key, value) => void kho.set(key, value),
    save: async () => {},
  };
}

/** Chạy collect() thật với trình duyệt giả: thay chromium.launch trên bản thể của playwright-core (không mở Chrome);
 *  hàng đợi là một bản danh sách giả trong thư mục tạm; gỡ các biến đường chạy khỏi môi trường ngoài trong lúc test. */
async function collectGia(kich: KichBan, the: TrangMang, ids: string[]) {
  const { page, st } = browserGia(kich, the);
  const dongLog: string[] = [];
  const launchGoc = chromium.launch;
  const mo = { so: 0 };
  const launchGia = async () => {
    mo.so++;
    return { newPage: async () => page, close: async () => {} };
  };
  chromium.launch = launchGia as never;
  assert.equal(chromium.launch, launchGia, "phải thay được chromium.launch trước khi gọi collect() — không được mở Chrome thật");
  const snapshotRoot = await mkdtemp(join(tmpdir(), "s01-bat-gia-"));
  const dir = join(snapshotRoot, "hanoi", TEN_BAN);
  await mkdir(dir, { recursive: true });
  await writeFile(
    join(dir, "items-0001.json.gz"),
    gzipSync(Buffer.from(JSON.stringify(ids.map((sourceId) => ({ sourceId }))), "utf8")),
  );
  const cuTep = process.env.S01_LISTING_ID_FILE;
  const cuGhim = process.env.S01_DISCOVERY_SNAPSHOT;
  const cuQuyMo = Object.entries(process.env).filter(([k]) => /LISTING_BATCH$/u.test(k));
  for (const [k] of cuQuyMo) delete process.env[k];
  delete process.env.S01_LISTING_ID_FILE;
  delete process.env.S01_DISCOVERY_SNAPSHOT;
  try {
    const ketQua = await airbnbListing.collect({
      city: { id: "hanoi", name: "Hà Nội", country: "vn", center: [105.8, 21.0] },
      checkpoint: memCheckpoint(),
      rateLimit: { take: async () => {} },
      log: (...a: unknown[]) => void dongLog.push(a.join(" ")),
      paths: { snapshotRoot, stateDir: tmpdir() },
    } as never);
    return { ...ketQua, st, dongLog, soLanMo: mo.so };
  } finally {
    chromium.launch = launchGoc;
    if (cuTep === undefined) delete process.env.S01_LISTING_ID_FILE;
    else process.env.S01_LISTING_ID_FILE = cuTep;
    if (cuGhim === undefined) delete process.env.S01_DISCOVERY_SNAPSHOT;
    else process.env.S01_DISCOVERY_SNAPSHOT = cuGhim;
    for (const [k, v] of cuQuyMo) process.env[k] = v;
    await rm(snapshotRoot, { recursive: true, force: true });
  }
}

const theMoi = (): TrangMang => ({ pdp: PDP_KHONG_GIA, cal: lichRong(), bookIt: BOOK_IT_GIA });

test("collect (trang giả): ca 3 — phản hồi khối đặt phòng tới SAU khi đã cuộn vẫn bắt được; lời chờ đặt trước goto", async () => {
  const kq = await collectGia({ pdp: 15, cal: 40, bookIt: 5 }, theMoi(), ["1001"]);
  assert.deepEqual(kq.st.loi, [], "mọi lời chờ phải đặt trước goto và khớp đúng một URL");
  assert.deepEqual([...kq.st.dangKy].sort(), ["bookIt", "cal", "pdp"], "bộ thu phải chờ đủ ba phản hồi API, kể cả khối đặt phòng");
  assert.ok(
    kq.st.tGiai.bookIt! > kq.st.tCuon && kq.st.tGiai.pdp! > kq.st.tCuon && kq.st.tGiai.cal! > kq.st.tCuon,
    "kịch bản: mọi phản hồi tới sau khi cuộn",
  );
  assert.equal(kq.soLanMo, 1, "mở trình duyệt đúng một lần");
  assert.deepEqual(kq.st.goi, ["1001"]);
  assert.equal(kq.items.length, 1);
  assert.equal(kq.items[0]?.meta?.hasPrice, true);
  assert.match(String(kq.coverage.notes?.[1]), /khối đặt phòng 1 · phản hồi trang 0 · không có giá: 0/u);
  assert.match(kq.dongLog.join("\n"), GIA_LOG("bookIt"));
});

test("collect (trang giả): phản hồi khối đặt phòng không tới → để trống, ghi chú «không có giá: 1», không treo", async () => {
  const kq = await collectGia({ pdp: 15, cal: 40, bookIt: "khong-toi" }, theMoi(), ["1001"]);
  assert.deepEqual(kq.st.loi, []);
  assert.deepEqual([...kq.st.dangKy].sort(), ["bookIt", "cal", "pdp"]);
  assert.equal(kq.items.length, 1);
  assert.equal(kq.items[0]?.meta?.hasPrice, false);
  assert.match(String(kq.coverage.notes?.[1]), /khối đặt phòng 0 · phản hồi trang 0 · không có giá: 1/u);
  assert.equal(kq.st.goi.length, 1, "lịch không có cửa sổ thì không nạp lại");
});

test("collect (trang giả): địa chỉ trang mang cửa sổ ngày mặc định — nhận phòng 30 ngày tới, trả phòng 32 ngày tới (ca giữ hành vi cũ)", async () => {
  const ngay = (n: number): string => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const truoc = [ngay(30), ngay(32)];
  const kq = await collectGia({ pdp: 15, cal: 40, bookIt: 5 }, theMoi(), ["1001"]);
  const q = new URL(kq.st.url[0] ?? "").searchParams;
  const co = [q.get("check_in"), q.get("check_out")];
  // Lượt chạy vắt qua nửa đêm UTC thì ngày tính sau lượt cũng đúng.
  assert.ok([truoc, [ngay(30), ngay(32)]].some((x) => x.join() === co.join()), `cửa sổ ngày trong địa chỉ: ${co.join(" → ")}`);
});

test("collect (trang giả): thời gian chờ — phản hồi khối đặt phòng tới trước lịch thì collect trở về sau lịch; tới sau cùng thì chờ nó", async () => {
  // a) khối đặt phòng tới TRƯỚC lịch (như đo 21/12: sớm hơn hai phản hồi kia): collect chờ lịch, không kéo dài thêm.
  const a = await collectGia({ pdp: 15, cal: 40, bookIt: 5 }, theMoi(), ["1001"]);
  assert.deepEqual(a.st.loi, []);
  assert.ok(a.st.tDanhGia >= a.st.tGiai.cal!, `phải chờ lịch (${a.st.tDanhGia} >= ${a.st.tGiai.cal})`);
  assert.ok(a.st.tDanhGia - a.st.tGiai.cal! < 5_000, `không kéo dài thêm sau phản hồi cuối (${(a.st.tDanhGia - a.st.tGiai.cal!).toFixed(0)} ms)`);
  // b) khối đặt phòng tới SAU CÙNG: bộ thu chờ nó — phần chờ thêm đúng bằng khoảng từ phản hồi cuối khác tới nó.
  const b = await collectGia({ pdp: 15, cal: 40, bookIt: 150 }, theMoi(), ["1001"]);
  assert.deepEqual(b.st.loi, []);
  assert.ok(b.st.tGiai.bookIt! > b.st.tGiai.cal!, "kịch bản: khối đặt phòng tới sau lịch");
  assert.ok(b.st.tDanhGia >= b.st.tGiai.bookIt!, `phải chờ khối đặt phòng (${b.st.tDanhGia} >= ${b.st.tGiai.bookIt})`);
  assert.ok(b.st.tDanhGia - b.st.tGiai.bookIt! < 5_000);
  assert.equal(b.items[0]?.meta?.hasPrice, true);
});

// ---------- khoá payload.pdpBookIt (DATA-CONTRACT v17) và schemaVersion 17 ----------

// Bộ lập lịch thật bỏ lượt ngoài cửa sổ giờ hoạt động và ngủ jitter sau mỗi nhịp: tắt cả hai cho hai ca manifest.
process.env.CONDUCT_WINDOW = "off";
process.env.CONDUCT_JITTER = "0";

const KHOA_MOI = "pdpBookIt";
type Payload = Record<string, unknown>;
const payloadCua = (item: { payload: unknown } | undefined): Payload | undefined => item?.payload as Payload | undefined;

test("pdpBookIt: hàng đợi bản danh sách — item mang thân phản hồi khối đặt phòng nguyên vẹn ở payload.pdpBookIt", async () => {
  const kq = await collectGia({ pdp: 15, cal: 40, bookIt: 5 }, theMoi(), ["1001"]);
  const pl = payloadCua(kq.items[0]);
  assert.ok(pl && KHOA_MOI in pl, "khoá pdpBookIt phải có mặt trong payload");
  assert.deepEqual(pl[KHOA_MOI], BOOK_IT_GIA);
  assert.deepEqual(pl.pdpSections, PDP_KHONG_GIA, "cùng lần nạp với pdpSections");
});

test("pdpBookIt: phản hồi không tới — khoá vẫn có và bằng null, ở cả lối hàng đợi và lối tệp ID", async () => {
  const kq = await collectGia({ pdp: 15, cal: 40, bookIt: "khong-toi" }, theMoi(), ["1001"]);
  const pl = payloadCua(kq.items[0]);
  assert.ok(pl && KHOA_MOI in pl, "không bỏ khoá khi phản hồi không tới");
  assert.equal(pl[KHOA_MOI], null);
  for (const fromIdFile of [false, true]) {
    const { items } = await collectBatch(
      base(loadGia({ "1001": { pdp: PDP_KHONG_GIA, cal: lichRong(), bookIt: null } }), { fromIdFile }),
    );
    const p = payloadCua(items[0]);
    assert.ok(p && KHOA_MOI in p, `lối ${fromIdFile ? "tệp ID" : "hàng đợi"}: khoá có mặt`);
    assert.equal(p?.[KHOA_MOI], null, `lối ${fromIdFile ? "tệp ID" : "hàng đợi"}: null`);
  }
});

/** Trang căn đã rời: nguồn trả trang thường kèm JSON nhúng có lỗi và chỗ chuyển hướng /404 (đo 29/11) — không có mã căn thật. */
const stateDaRoi = (): unknown => {
  const sections = { sections: [], metadata: { errorData: { redirectUrl: "https://example.test/404" } } };
  const page = { stayProductDetailPage: { sections } };
  const loi = { name: "NiobeError", graphQLErrors: [{ message: "Permission denied for id gia" }] };
  return { niobeClientData: [{ 0: "StaysPdpSections:{…}", 1: { data: { presentation: page }, error: loi } }] };
};

test("pdpBookIt: lối tệp ID — căn còn sống mang thân phản hồi; căn đã rời, căn trống vẫn có khoá (thân nếu bắt được, nếu không null)", async () => {
  const song = await collectBatch(
    base(loadGia({ "1001": { pdp: PDP_KHONG_GIA, cal: lichRong(), bookIt: BOOK_IT_GIA } }), { fromIdFile: true }),
  );
  assert.deepEqual(payloadCua(song.items[0])?.[KHOA_MOI], BOOK_IT_GIA);
  // căn đã rời: JSON nhúng báo lỗi, không có phản hồi các phần của trang; khối đặt phòng bắt được nhưng không có giá
  const daRoi = await collectBatch(
    base(
      loadGia({ "1001": { state: stateDaRoi(), pdp: null, cal: null, status: 200, title: "Oups", bookIt: BOOK_IT_RONG } }),
      { fromIdFile: true },
    ),
  );
  assert.equal(payloadCua(daRoi.items[0])?.pageOutcome, "gone");
  assert.ok(KHOA_MOI in (payloadCua(daRoi.items[0]) ?? {}), "căn đã rời vẫn có khoá");
  assert.deepEqual(payloadCua(daRoi.items[0])?.[KHOA_MOI], BOOK_IT_RONG);
  // căn trống: trang 200 không có dữ liệu, nạp lại vẫn trống
  const trong = await collectBatch(
    base(
      loadGia({
        "1001": [
          { state: null, pdp: null, cal: null, status: 200 },
          { state: null, pdp: null, cal: null, status: 200 },
        ],
      }),
      { fromIdFile: true },
    ),
  );
  assert.equal(payloadCua(trong.items[0])?.pageOutcome, "empty");
  assert.ok(KHOA_MOI in (payloadCua(trong.items[0]) ?? {}), "căn trống vẫn có khoá");
  assert.equal(payloadCua(trong.items[0])?.[KHOA_MOI], null);
});

test("pdpBookIt: lối nạp lại trang trống (tệp ID) — thân phản hồi thuộc lần nạp được ghi (lần hai), không lẫn lần một", async () => {
  const { items } = await collectBatch(
    base(
      loadGia({
        "1001": [
          // lần một trống hẳn (không bắt được nguồn nào — có khối đặt phòng thì trang không còn là «trống»)
          { state: null, pdp: null, cal: null, status: 200, bookIt: null },
          { state: { listing: true }, pdp: PDP_GIA_CU, cal: lichRong(), status: 200, bookIt: BOOK_IT_GIA },
        ],
      }),
      { fromIdFile: true },
    ),
  );
  const pl = payloadCua(items[0]);
  assert.deepEqual(pl?.[KHOA_MOI], BOOK_IT_GIA, "thân phản hồi của lần hai");
  assert.deepEqual(pl?.pdpSections, PDP_GIA_CU, "pdpSections cũng của lần hai");
  assert.deepEqual(pl?.deferredState, { listing: true });
});

test("pdpBookIt: lối nạp lại theo cửa sổ — lần hai có giá thì ghi thân phản hồi và pdpSections của lần hai; lần hai không có giá thì giữ cả hai của lần một", async () => {
  const pdpLanHai = { ...banSao(PDP_KHONG_GIA as object), lan: 2 };
  // lần hai có giá: item là của lần hai
  const a = await collectBatch(
    base(
      loadGia({
        "1001": [
          { pdp: PDP_KHONG_GIA, cal: lichCoCuaSo(), bookIt: BOOK_IT_RONG },
          { pdp: pdpLanHai, cal: lichRong(), bookIt: BOOK_IT_GIA },
        ],
      }),
    ),
  );
  const pa = payloadCua(a.items[0]);
  assert.deepEqual(pa?.[KHOA_MOI], BOOK_IT_GIA, "thân phản hồi của lần hai");
  assert.deepEqual(pa?.pdpSections, pdpLanHai, "pdpSections của lần hai");
  // lần hai vẫn không có giá: item là của lần một
  const b = await collectBatch(
    base(
      loadGia({
        "1001": [
          { pdp: PDP_KHONG_GIA, cal: lichCoCuaSo(), bookIt: BOOK_IT_RONG },
          { pdp: pdpLanHai, cal: null, bookIt: null },
        ],
      }),
    ),
  );
  const pb = payloadCua(b.items[0]);
  assert.deepEqual(pb?.[KHOA_MOI], BOOK_IT_RONG, "thân phản hồi của lần một");
  assert.deepEqual(pb?.pdpSections, PDP_KHONG_GIA, "pdpSections của lần một");
  assert.ok(pb?.calendar, "lịch lần một được giữ");
});

// ---------- thân phản hồi báo lỗi của khối đặt phòng (claudedp-2112-28, chấm vòng 7 trả lại) ----------
// Thân báo lỗi của nguồn không có data.node.pdpPresentation.bookIt nên KHÔNG phải là dữ liệu của căn. Nếu tính nó là
// «có nguồn» thì căn lỗi thành «live», ID vào danh sách đã thu và lượt sau không thu lại. Ở cả hai lối, thân lỗi phải
// cho đúng kết quả như khi phản hồi không tới (bookIt null); thân lỗi vẫn ghi nguyên vẹn ở payload.pdpBookIt.

const THAN_LOI: { nhan: string; than: unknown }[] = [
  { nhan: "thân lỗi, data null", than: { errors: [{ message: "Could not resolve listing" }], data: null } },
  { nhan: "thân lỗi, data không có khối của căn", than: { errors: [{ message: "Could not resolve listing" }], data: { node: null } } },
];
/** Đối chứng: cùng trang mà phản hồi khối đặt phòng không tới. */
const KHONG_TOI = { nhan: "phản hồi không tới", than: null };
const TRANG_KHONG_NGUON = (bookIt: unknown): Record<string, unknown> => ({ state: null, pdp: null, cal: null, status: 200, bookIt });

/** Nạp trang giả trả CÙNG một trang ở mọi lần gọi (để thử «nạp lại vẫn vậy»); `lan` nhận một phần tử mỗi lần gọi. */
function loadMotTrang(trangX: Record<string, unknown>, lan: number[]): LoadPage {
  return async () => {
    lan.push(1);
    return trang(trangX);
  };
}

test("thân lỗi (tệp ID): trang 200, không có nguồn nào, khối đặt phòng trả thân báo lỗi → nạp lại một lần, vẫn vậy thì «empty», vẫn ghi item và vẫn đánh dấu đã thu như khi phản hồi không tới", async () => {
  for (const { nhan, than } of [...THAN_LOI, KHONG_TOI]) {
    const lan: number[] = [];
    const daThu: string[] = [];
    const { items, stats } = await collectBatch(
      base(loadMotTrang(TRANG_KHONG_NGUON(than), lan), { fromIdFile: true, onCaptured: (id) => void daThu.push(id) }),
    );
    assert.equal(lan.length, 2, `${nhan}: phải nạp lại đúng một lần`);
    assert.equal(stats.emptyRetried, 1, nhan);
    assert.equal(stats.empty, 1, nhan);
    assert.equal(stats.alive, 0, `${nhan}: không được tính là còn sống`);
    assert.equal(stats.errors, 0, `${nhan}: căn trống không tính là lỗi`);
    assert.equal(items.length, 1, `${nhan}: căn trống vẫn thành item`);
    const pl = payloadCua(items[0]);
    assert.equal(pl?.pageOutcome, "empty", nhan);
    assert.deepEqual(daThu, ["1001"], `${nhan}: căn trống ở lối tệp ID vẫn được đánh dấu đã thu (thiết kế cũ)`);
    assert.deepEqual(pl?.[KHOA_MOI], than, `${nhan}: payload.pdpBookIt ghi đúng thân bắt được — thân lỗi cũng ghi nguyên`);
  }
});

test("thân lỗi (hàng đợi): trang 200, không có nguồn nào, khối đặt phòng trả thân báo lỗi → 0 item, lỗi 1, không đánh dấu đã thu — y như khi phản hồi không tới", async () => {
  for (const { nhan, than } of [...THAN_LOI, KHONG_TOI]) {
    const lan: number[] = [];
    const daThu: string[] = [];
    const { log, dong } = thuLog();
    const { items, stats } = await collectBatch(
      base(loadMotTrang(TRANG_KHONG_NGUON(than), lan), { log, onCaptured: (id) => void daThu.push(id) }),
    );
    assert.equal(lan.length, 1, `${nhan}: lối hàng đợi không nạp lại`);
    assert.equal(items.length, 0, `${nhan}: căn không có dữ liệu không thành item`);
    assert.equal(stats.errors, 1, nhan);
    assert.equal(stats.alive, 0, nhan);
    assert.deepEqual(daThu, [], `${nhan}: ID không vào danh sách đã thu — lượt sau thu lại`);
    assert.match(dong.join("\n"), /FAIL không bắt được nguồn nào/u, `${nhan}: log ghi lỗi như khi không có nguồn nào`);
  }
});

test("chiều ngược: khối đặt phòng có hình căn nhưng chưa có giá, đứng một mình → vẫn «live» ở cả lối tệp ID và lối hàng đợi", async () => {
  // lối tệp ID: có dữ liệu căn nên không nạp lại, không xếp vào «trống»
  const calls: string[] = [];
  const tepId = await collectBatch(
    base(loadGia({ "1001": { state: null, pdp: null, cal: null, bookIt: BOOK_IT_RONG } }, calls), { fromIdFile: true }),
  );
  assert.equal(calls.length, 1, "có dữ liệu căn thì không nạp lại");
  assert.equal(tepId.stats.alive, 1);
  assert.equal(tepId.stats.empty, 0);
  assert.equal(tepId.stats.errors, 0);
  assert.equal(tepId.items[0]?.meta?.hasPrice, false, "chưa có giá");
  assert.equal(payloadCua(tepId.items[0])?.pageOutcome, "live");
  // lối hàng đợi: thành item, đếm vào noPrice, không tính là lỗi
  const hangDoi = await collectBatch(base(loadGia({ "1001": { state: null, pdp: null, cal: null, bookIt: BOOK_IT_RONG } })));
  assert.equal(hangDoi.items.length, 1);
  assert.equal(hangDoi.stats.errors, 0);
  assert.equal(soDo(hangDoi.stats).noPrice, 1);
});

/** Chạy BỘ LẬP LỊCH THẬT (lõi ghi manifest và tệp item) với trình duyệt giả hoặc bộ thu giả; thư mục tạm; không mạng. */
async function chayLichGia(args: { collector: unknown; tienTo: string; kichBan?: KichBan; the?: TrangMang }) {
  const { runCollector } = await import("../core/scheduler.js");
  const snapshotRoot = await mkdtemp(join(tmpdir(), "s01-bat-gia-lich-"));
  const launchGoc = chromium.launch;
  if (args.kichBan && args.the) {
    const { page } = browserGia(args.kichBan, args.the);
    chromium.launch = (async () => ({ newPage: async () => page, close: async () => {} })) as never;
    assert.notEqual(chromium.launch, launchGoc, "phải thay được chromium.launch — không được mở Chrome thật");
    const dir = join(snapshotRoot, "hanoi", TEN_BAN);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "items-0001.json.gz"), gzipSync(Buffer.from(JSON.stringify([{ sourceId: "1001" }]))));
  }
  const cu = Object.entries(process.env).filter(([k]) => k === "S01_LISTING_ID_FILE" || k === "S01_DISCOVERY_SNAPSHOT" || /LISTING_BATCH$/u.test(k));
  for (const [k] of cu) delete process.env[k];
  const an = console.log;
  console.log = () => {};
  try {
    await runCollector({
      city: { id: "hanoi", name: "Hà Nội", country: "vn", center: [105.8, 21.0] },
      collector: args.collector as never,
      snapshotRoot,
      stateDir: snapshotRoot,
    });
    const ten = readdirSync(join(snapshotRoot, "hanoi")).find((n) => n.startsWith(args.tienTo));
    assert.ok(ten, "bộ lập lịch đã sinh snapshot của bộ thu này");
    const thuMucBan = join(snapshotRoot, "hanoi", ten ?? "");
    const manifest = JSON.parse(readFileSync(join(thuMucBan, "manifest.json"), "utf8"));
    const items = JSON.parse(gunzipSync(readFileSync(join(thuMucBan, "items-0001.json.gz"))).toString("utf8"));
    return { manifest, items };
  } finally {
    console.log = an;
    chromium.launch = launchGoc;
    for (const [k, v] of cu) process.env[k] = v;
    await rm(snapshotRoot, { recursive: true, force: true });
  }
}

test("manifest: bộ lập lịch thật ghi schemaVersion 17 cho bộ thu chi tiết S01; item trong bản ghi mang payload.pdpBookIt", async () => {
  const { manifest, items } = await chayLichGia({
    collector: airbnbListing,
    tienTo: `hanoi__${airbnbListing.id}__`,
    kichBan: { pdp: 15, cal: 40, bookIt: 5 },
    the: theMoi(),
  });
  assert.equal(manifest.schemaVersion, 17);
  assert.equal(items.length, 1);
  assert.deepEqual(payloadCua(items[0])?.[KHOA_MOI], BOOK_IT_GIA);
});

test("manifest: bộ thu không khai schemaVersion vẫn ghi 4, hằng mặc định của lõi vẫn 4; bộ thu danh sách S01 không khai số", async () => {
  const { SNAPSHOT_SCHEMA_VERSION } = await import("../core/storage.js");
  const { airbnbDiscovery } = await import("../collectors/airbnb-discovery.js");
  assert.equal(SNAPSHOT_SCHEMA_VERSION, 4, "hằng mặc định của lõi không đổi");
  assert.equal(airbnbDiscovery.schemaVersion, undefined, "bộ thu danh sách S01 không khai số riêng");
  const boThuGia = {
    id: "gia-khong-khai",
    description: "bộ thu giả không khai schemaVersion",
    requestsPerSecond: 1,
    collect: async () => ({
      items: [{ source: "gia-khong-khai", sourceId: "1", kind: "listing", fetchedAt: new Date().toISOString(), payload: { a: 1 } }],
      coverage: { discovered: 1, captured: 1, failed: 0, methods: {}, notes: [] },
    }),
  };
  const { manifest } = await chayLichGia({ collector: boThuGia, tienTo: "hanoi__gia-khong-khai__" });
  assert.equal(manifest.schemaVersion, 4);
});
