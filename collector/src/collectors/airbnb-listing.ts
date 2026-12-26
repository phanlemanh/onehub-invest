import { readdir, readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { basename, join } from "node:path";
import { chromium } from "playwright-core";
import type { Collector, RawItem } from "../core/types.js";

/**
 * Chi tiết listing + calendar 12 tháng từ trang /rooms/<id> (public).
 * Bắt 4 nguồn mỗi trang (kỹ thuật Scrapfly 2026):
 *  1. #data-deferred-state-0  — JSON nhúng: chi tiết listing
 *  2. XHR StaysPdpSections     — các phần của trang; tới trước 13/12/2026 còn mang giá (khối BookItSection)
 *  3. XHR lịch — availability 12 tháng theo ngày. Nguồn có hơn một tên truy vấn lịch
 *     (isCalendarResponseUrl), cùng hình dữ liệu theo ngày.
 *  4. XHR StaysPdpBookItQuery  — khối đặt phòng: nơi duy nhất trên trang còn mang giá từ 13/12/2026 (đo ngày
 *     21/12/2026, claudedp-2112-25; sửa ở claudedp-2112-28). Giá đọc ở readPrice: phản hồi này trước, rồi pdpSections
 *     của bản cũ; không đọc giá trong danh sách căn tương tự. Thân phản hồi lưu nguyên vẹn ở payload.pdpBookIt
 *     (DATA-CONTRACT v17; null khi không tới), cùng lần nạp với pdpSections.
 *
 * ID đầu vào lấy từ snapshot tìm kiếm (discovery) mới nhất của cùng city; hoặc — từ 29/11 (claudedp-2911-5,
 * nấc 1) — từ tệp danh sách ID đặt ở S01_LISTING_ID_FILE (một ID mỗi dòng): thử 100 căn lấy mã từ
 * danh sách S02 theo ngoại lệ luật 5 (Mạnh chốt 03/11). Theo tệp ID, lượt mặc định thử đủ số ID trong tệp
 * (danh sách đưa vào là phạm vi đã chọn, không cắt âm thầm); biến quy mô có sẵn của bộ thu vẫn ghi đè nếu đặt.
 * checkpoint ghi các id đã fetch, mỗi lối một khoá (doneKeyFor) → mỗi lần chạy xử lý một batch (resume được).
 *
 * Hàng đợi discovery lấy từ đúng một bản danh sách (claudedp-2112-12): biến S01_DISCOVERY_SNAPSHOT ghim tên bản
 * cho cả vòng lô của lượt tuần; không đặt thì lấy bản mới nhất theo tên, như trước.
 *
 * Theo tệp ID, căn đã rời và căn trống vẫn thành item (claudedp-0812-4): bản thô giữ đủ dữ liệu trang, diễn giải
 * và việc lọc nằm ở pipeline. payload của căn có thêm ba khoá bộ thu ghi kèm: `httpStatus`, `pageTitle` (mã trạng
 * thái và tiêu đề của tài liệu chính — căn cứ phân loại) và cờ `pageOutcome` («live» còn sống, «gone» đã rời,
 * «empty» trang 200 không có dữ liệu căn). Bộ nạp chỉ chép payload vào stg nên cờ phải nằm trong payload. Lượt cũ
 * (hàng đợi discovery) ghi payload như trước, không có ba khoá này.
 */
const BATCH_ENV = "AIRBNB_LISTING_BATCH";
const DEFAULT_BATCH = 25;
const NAV_TIMEOUT = 45_000;
const DISCOVERY_PIN_ENV = "S01_DISCOVERY_SNAPSHOT";

/** Quy mô một lượt. Hàng đợi cũ: biến môi trường BATCH_ENV, mặc định 25. Theo tệp ID: mặc định bằng đúng
 *  số ID của tệp — lần đầu chạy nấc 1 (29/11 10:40) điều hành đặt nhầm tên biến nên lượt chỉ 25 căn và phải dừng. */
export function batchSizeFor(fromIdFile: boolean, idCount: number, envValue: string | undefined): number {
  if (envValue !== undefined && envValue !== "") return Number(envValue);
  return fromIdFile ? idCount : DEFAULT_BATCH;
}

/**
 * Lời gọi lịch của nguồn. Đo mạng 29/11/2026 (claudedp-2911-8): trang gọi một trong hai tên —
 * /api/v3/PdpAvailabilityCalendarV2Query/… hoặc /api/v3/StaysPdpAtomicAvailabilityCalendarV2Query/….
 * Trước đây chỉ chờ URL chứa «PdpAvailabilityCalendar» nên trang rơi vào tên còn lại thì mất sạch
 * lịch (nấc 1 thử 100 căn: 0/100). Chỉ nhận lời gọi API dạng /api/v<N>/<tên>AvailabilityCalendar…/
 * để không nhầm URL theo dõi có chữ lịch.
 */
export function isCalendarResponseUrl(url: string): boolean {
  return /\/api\/v\d+\/[A-Za-z0-9]*AvailabilityCalendar[A-Za-z0-9]*\//iu.test(url);
}

/**
 * Khoá checkpoint của danh sách đã thu, theo lối. Bộ thu và city chia một tệp checkpoint (scheduler đặt khoá
 * `<city>__<collector>`), nên hai lối phải dùng hai khoá (claudedp-0812-4, AC-5): lối tệp ID có khoá riêng theo
 * đúng tệp — doneIds của lượt discovery không loại âm thầm ID của tệp, và số đã thu của tệp không làm hỏng lượt
 * discovery. Chạy lại cùng một tệp thì tiếp tục từ chỗ dừng.
 */
export function doneKeyFor(idFile: string): string {
  return idFile ? `doneIds:id-file:${idFile}` : "doneIds";
}

/** Số ID còn cho lần sau: chỉ tính trên ID của danh sách hiện tại. ID đã thu của danh sách khác (lượt discovery
 *  trước, tệp ID khác) không trừ vào — lượt tuần 06/12 từng ghi «còn -445 id» vì trừ cả số nằm ngoài danh sách. */
export function remainingCount(ids: ReadonlySet<string>, doneIds: ReadonlySet<string>): number {
  let n = 0;
  for (const id of ids) if (!doneIds.has(id)) n++;
  return n;
}

/**
 * Bản danh sách (snapshot discovery) nào tạo hàng đợi của lượt discovery (claudedp-2112-12). `dirs` đã xếp theo
 * tên. Không ghim → bản mới nhất, như trước. Ghim → đúng bản đó: lượt tuần chạy từng lô bằng một tiến trình riêng,
 * và bản thử 20:00 hằng ngày (1 trang, 18 căn) xếp sau bản tuần (15 trang, khoảng 250 căn) — lô nào bắt đầu sau
 * 20:00:05 lấy nhầm bản thử (lượt 20/12: hàng đợi còn 7 căn thay vì 110). Ghim tên không có trong thư mục thì dừng
 * ở đây, trước khi gọi nguồn — không lặng lẽ rơi về bản mới nhất.
 */
export function pickDiscoveryDir(dirs: readonly string[], pin: string | undefined): string {
  if (!pin) return dirs[dirs.length - 1];
  if (!dirs.includes(pin)) throw new Error(`bản danh sách được ghim không có trong thư mục: «${pin}»`);
  return pin;
}

export const airbnbListing: Collector = {
  id: "airbnb-listing",
  description:
    "Listing details + 12-month calendar (airbnb.com.vn /rooms, system Chrome headful, batch + resume)",
  // BT12 nấc 1: mã sổ cho cổng quyền thu — null nếu bộ thu không phải nguồn trong sổ.
  nguon: "S01",
  requestsPerSecond: 0.35, // trang listing nặng hơn search
  // DATA-CONTRACT v17 (claudedp-2112-28): bản ghi căn thêm khoá payload.pdpBookIt. Chỉ bộ thu chi tiết S01 ghi 17 —
  // khai ở đây, hằng mặc định của lõi (core/storage.ts) không đổi nên bộ thu danh sách S01 và nguồn khác vẫn ghi số cũ.
  schemaVersion: 17,
  async collect(ctx) {
    const { city, rateLimit, log, checkpoint, paths } = ctx;

    // ---- Hàng đợi: tệp ID đưa từ ngoài, hoặc ID từ bản discovery được ghim (không ghim thì bản mới nhất) ----
    const idFile = process.env.S01_LISTING_ID_FILE ?? "";
    let ids = new Set<string>();
    let idSource: string;
    if (idFile) {
      ids = new Set(parseIdList(await readFile(idFile, "utf8")));
      idSource = `id-file:${basename(idFile)}`;
    } else {
      const cityDir = join(paths.snapshotRoot, city.id);
      const dirs = (await readdir(cityDir).catch(() => [] as string[]))
        .filter((d) => d.startsWith(`${city.id}__airbnb-discovery__`))
        .sort();
      if (dirs.length === 0) throw new Error(`không có snapshot airbnb-discovery cho ${city.id}`);
      const discoveryDirName = pickDiscoveryDir(dirs, process.env[DISCOVERY_PIN_ENV]);
      const discoveryDir = join(cityDir, discoveryDirName);

      for (const f of (await readdir(discoveryDir)).filter((f) => f.startsWith("items-"))) {
        const batch: RawItem[] = JSON.parse(
          gunzipSync(await readFile(join(discoveryDir, f))).toString("utf8"),
        );
        for (const it of batch) ids.add(it.sourceId);
      }
      idSource = discoveryDirName;
    }

    // Danh sách đã thu của ĐÚNG lối: lối tệp ID có khoá riêng, không đọc và không ghi doneIds của lượt discovery.
    const doneKey = doneKeyFor(idFile);
    const doneIds = new Set<string>(checkpoint.get<string[]>(doneKey) ?? []);
    const todo = [...ids].filter((id) => !doneIds.has(id));
    // Quy mô lượt theo hai lối; theo tệp ID mà biến ghi đè là số hỏng thì dừng ở đây, trước khi gọi nguồn.
    const batchSize = batchSizeFor(Boolean(idFile), ids.size, process.env[BATCH_ENV]);
    if (idFile && !(Number.isInteger(batchSize) && batchSize > 0)) {
      throw new Error(`quy mô lượt không hợp lệ: «${process.env[BATCH_ENV]}»`);
    }
    log(
      `${idFile ? `hàng đợi=${ids.size} (từ ${idSource})` : `discovery=${ids.size} (từ ${idSource})`}, đã fetch=${doneIds.size}, còn=${todo.length}`,
    );
    if (todo.length === 0) {
      return {
        items: [],
        coverage: {
          discovered: ids.size,
          captured: 0,
          failed: 0,
          methods: { roomsPage: 0 },
          notes: ["đã fetch hết — không còn việc"],
        },
      };
    }

    // Cửa sổ ngày để giá resolve (Scrapfly: không ngày → không giá). Nếu window
    // mặc định hết chỗ → trang KHÔNG có giá (đã verify 22/25 listings hụt) →
    // đọc calendar, tự tìm 2 đêm available đầu tiên rồi load lại với window đó.
    const defaultCi = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
    const defaultCo = new Date(Date.now() + 32 * 864e5).toISOString().slice(0, 10);

    const browser = await chromium.launch({ channel: "chrome", headless: false });
    const page = await browser.newPage({
      locale: "vi-VN",
      viewport: { width: 1280, height: 800 },
    });

    /** Một lượt goto + bắt bốn nguồn. Kèm mã trạng thái và tiêu đề của tài liệu chính để phân loại
     *  căn đã rời (404) và nguồn chặn (403/429, trang thử thách).
     *  Khối đặt phòng (StaysPdpBookItQuery) là phản hồi riêng, nơi duy nhất còn mang giá từ 13/12/2026; đo 21/12/2026
     *  (claudedp-2112-25) trên một trang: nó tới 0,09 giây TRƯỚC StaysPdpSections, sau phản hồi đầu 2,46 giây. Lời chờ
     *  đặt trước goto như hai lời kia nên phản hồi tới sau khi cuộn vẫn bắt được; ba lời chờ chạy song song nên thời gian
     *  chờ mỗi trang không thêm (lời dài nhất vẫn là 25 giây của lịch). */
    const fetchOnce: LoadPage = async (id, ci, co) => {
      const url = `https://www.airbnb.com.vn/rooms/${id}?adults=1&check_in=${ci}&check_out=${co}`;
      await rateLimit.take();
      const pdpP = page
        .waitForResponse((r) => r.url().includes("StaysPdpSections"), { timeout: 20_000 })
        .catch(() => null);
      const calP = page
        .waitForResponse((r) => isCalendarResponseUrl(r.url()), { timeout: 25_000 })
        .catch(() => null);
      const bookItP = page
        .waitForResponse((r) => r.url().includes("StaysPdpBookItQuery"), { timeout: 20_000 })
        .catch(() => null);
      const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: NAV_TIMEOUT });
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)).catch(() => {});
      const [pdpR, calR, bookItR] = await Promise.all([pdpP, calP, bookItP]);
      const stateText = await page
        .$eval("#data-deferred-state-0", (el) => el.textContent)
        .catch(() => null);
      let stateJson: unknown = null;
      try {
        stateJson = stateText ? JSON.parse(stateText) : null;
      } catch {
        stateJson = null;
      }
      return {
        url,
        state: stateJson,
        pdp: pdpR ? await pdpR.json().catch(() => null) : null,
        cal: calR ? await calR.json().catch(() => null) : null,
        bookIt: bookItR ? await bookItR.json().catch(() => null) : null,
        status: response?.status() ?? null,
        title: await page.title().catch(() => ""),
      };
    };

    let batch: string[] = [];
    let todoSize = 0;
    let items: RawItem[] = [];
    let stats: RunStats = emptyStats();
    try {
      batch = todo.slice(0, batchSize);
      todoSize = todo.length;
      const run = await collectBatch({
        batch,
        load: fetchOnce,
        fromIdFile: Boolean(idFile),
        idSource,
        defaultCi,
        defaultCo,
        log,
        onCaptured: (id) => {
          doneIds.add(id);
        },
        onCheckpoint: async () => {
          checkpoint.set(doneKey, [...doneIds]);
          await checkpoint.save();
        },
      });
      items = run.items;
      stats = run.stats;
      await browser.close();
    } catch (err) {
      await browser.close().catch(() => {});
      throw err;
    }

    checkpoint.set(doneKey, [...doneIds]);
    // Số còn chỉ tính trên ID của danh sách của lượt này, không trừ số đã thu của danh sách khác.
    const remaining = remainingCount(ids, doneIds);
    const seconds = Math.round(stats.wallMs / 1000);
    return {
      items,
      coverage: {
        discovered: ids.size,
        captured: items.length,
        failed: stats.errors,
        methods: { roomsPage: batch.length },
        notes: [
          `batch ${batch.length}/${todoSize} còn lại; còn ${remaining} id cho lần chạy sau`,
          // Mẫu số là số căn còn sống: items giờ gồm cả căn đã rời, căn trống. Căn không có giá được đếm riêng.
          `calendar: ${stats.hasCalendar}/${stats.alive} · giá: ${stats.hasPrice}/${stats.alive} (retry window: ${stats.priceRetried}) · nguồn giá: khối đặt phòng ${stats.priceFromBookIt} · phản hồi trang ${stats.priceFromSections} · không có giá: ${stats.noPrice}`,
          // Số đo của nấc thử — chỉ để đọc; số dùng để quyết định tính lại từ bản thô và log.
          ...(idFile
            ? [
                `nấc thử: đã thử ${stats.attempted}/${batch.length} căn · còn sống ${stats.alive} · đã rời ${stats.gone} · trống ${stats.empty} (nạp lại ${stats.emptyRetried}) · lỗi ${stats.errors}`,
                `thời gian: ${(stats.wallMs / 1000 / Math.max(1, stats.attempted)).toFixed(1)} giây/căn (${seconds} s cho ${stats.attempted} căn)`,
              ]
            : []),
          ...(stats.stoppedForErrors
            ? [`DỪNG: lỗi đạt 10% quy mô lượt sau ${stats.attempted} căn — không lách`]
            : []),
          ...(stats.blockedAt
            ? [`DỪNG: nguồn chặn tại căn ${stats.blockedAt} (${stats.blockedDetail}) — không lách`]
            : []),
        ],
      },
    };
  },
};

/** Một chuỗi giá của nguồn: số rồi tới dấu ₫ («640.000 ₫»). */
const laGia = (v: unknown): v is string => typeof v === "string" && /^[\d.,\s]+\s*₫/u.test(v);

/** Giá ở phản hồi khối đặt phòng (StaysPdpBookItQuery): data.node.pdpPresentation.bookIt.structuredDisplayPrice.
 *  Từ 13/12/2026 khối này là nơi duy nhất trên trang còn mang giá (đo 21/12/2026, claudedp-2112-25); displayPriceStyle
 *  TOTAL_ONLY nghĩa là đây là giá tổng cho cửa sổ ngày; giá mỗi đêm do pipeline chia theo số đêm ở qualifier, không
 *  lấy đơn giá in sẵn ở explanationData. */
const giaTuKhoiDatPhong = (bookIt: unknown): string | null => {
  const sdp = (bookIt as any)?.data?.node?.pdpPresentation?.bookIt?.structuredDisplayPrice;
  const line = sdp?.primaryLine;
  for (const v of [line?.price, line?.discountedPrice, line?.priceString, sdp?.discountedPrice, sdp?.priceString]) {
    if (laGia(v)) return v;
  }
  return null;
};

/** Khoá nào của pdpSections là «căn tương tự» (danh sách gợi ý) — giá trong nhánh ấy không phải giá của căn này. */
const laNhanhGoiY = (khoa: string): boolean => /similar/iu.test(khoa);

/** Quét pdpSections theo cấu trúc, tìm một khối structuredDisplayPrice còn mang giá (bản cũ: bốn khối BookItSection
 *  45 khoá ở data.presentation…sections[]). Bỏ mọi nhánh «similar…». */
function giaTuKhoiGia(pdp: unknown): string | null {
  let ketQua: string | null = null;
  const seen = new Set<unknown>();
  const visit = (v: unknown, depth: number): void => {
    if (ketQua || depth > 14 || v === null || typeof v !== "object" || seen.has(v)) return;
    seen.add(v);
    if (Array.isArray(v)) {
      for (const x of v) visit(x, depth + 1);
      return;
    }
    const o = v as Record<string, unknown>;
    const sdp = o.structuredDisplayPrice;
    if (sdp && typeof sdp === "object") {
      const line = (sdp as Record<string, unknown>).primaryLine as Record<string, unknown> | undefined;
      for (const x of [line?.price, line?.discountedPrice, line?.priceString]) {
        if (laGia(x)) {
          ketQua = x;
          return;
        }
      }
    }
    for (const [k, x] of Object.entries(o)) if (!laNhanhGoiY(k)) visit(x, depth + 1);
  };
  visit(pdp, 0);
  return ketQua;
}

/** Bản sao của JSON đã bỏ mọi nhánh «similar…», để mẫu chữ của lối cũ không vớ giá của căn tương tự. Không giới hạn
 *  độ sâu: JSON quá sâu thì JSON.stringify ném lỗi như mã cũ (căn tính là lỗi), chứ không bỏ lọc nhánh nào. */
function boNhanhGoiY(v: unknown): unknown {
  if (v === null || typeof v !== "object") return v;
  if (Array.isArray(v)) return v.map((x) => boNhanhGoiY(x));
  const ra: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v as Record<string, unknown>)) if (!laNhanhGoiY(k)) ra[k] = boNhanhGoiY(x);
  return ra;
}

/** Nguồn gốc của giá đọc được: phản hồi khối đặt phòng (mới) hay pdpSections (bản cũ). */
export type PriceReading = { price: string; from: "bookIt" | "pdpSections" } | null;

/** Đọc giá của một trang căn: phản hồi khối đặt phòng trước, rồi pdpSections của bản cũ. Không đọc giá trong
 *  danh sách căn tương tự. Trả null khi không có giá nào — kẻ gọi để trống và đếm riêng. */
export function readPrice(pdp: unknown, bookIt?: unknown): PriceReading {
  const moi = giaTuKhoiDatPhong(bookIt);
  if (moi) return { price: moi, from: "bookIt" };
  const cu = giaTuKhoiGia(pdp);
  if (cu) return { price: cu, from: "pdpSections" };
  // Lối cũ nhất: một cặp "price"/"priceString"/"discountedPrice" đứng lẻ (vẫn gặp ở trang giả và các bản thu đầu).
  const m = JSON.stringify(boNhanhGoiY(pdp) ?? null).match(/"(?:discountedPrice|priceString|price)":"([\d.,\s]+₫[^"]{0,8})"/);
  return m ? { price: m[1], from: "pdpSections" } : null;
}

/** Chuỗi giá của trang căn, hoặc null. Xem readPrice. */
export function priceOf(pdp: unknown, bookIt?: unknown): string | null {
  return readPrice(pdp, bookIt)?.price ?? null;
}

/** Tìm 2 đêm liền kề còn trống đầu tiên trong calendar (từ hôm nay +7). */
const firstWindow = (cal: unknown): { ci: string; co: string } | null => {
  const months = (cal as any)?.data?.node?.pdpAvailabilityCalendar?.calendarMonths ?? [];
  const days = ([] as any[]).concat(...months.map((m: any) => m.days ?? []));
  const minDate = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  for (let i = 0; i + 1 < days.length; i++) {
    if (days[i].available && days[i + 1].available) {
      if (days[i].calendarDate >= minDate) {
        return { ci: days[i].calendarDate, co: days[i + 1].calendarDate };
      }
    }
  }
  return null;
};

// ---- Nấc 1 (claudedp-2911-5): hàng đợi từ tệp ID, phân loại trang, luật dừng, số đo ----

/** Trang căn đã nạp: bốn nguồn bắt được, mã trạng thái và tiêu đề của tài liệu chính. `bookIt` là phản hồi khối
 *  đặt phòng — tùy chọn để trang giả của các test cũ vẫn hợp lệ. */
export type LoadedPage = {
  url: string;
  state: unknown;
  pdp: unknown;
  cal: unknown;
  bookIt?: unknown;
  status: number | null;
  title: string;
};

export type LoadPage = (id: string, ci: string, co: string) => Promise<LoadedPage>;

/** Kết quả phân loại một trang căn. «chan» = nguồn chặn: dừng cả lượt, không lách. */
export type PageOutcome = "chan" | "song" | "daRoi" | "trong";

/** Số đo một lượt — mẫu số của bốn số đo nấc 1 (còn sống, giây/căn, có lịch, có giá). */
export type RunStats = {
  /** Số căn đã thử (căn đã rời, căn trống, căn lỗi đều tính). */
  attempted: number;
  /** Nguồn trả 404/410: căn đã rời. */
  gone: number;
  /** Trang 200 không có dữ liệu căn sau một lần nạp lại. */
  empty: number;
  /** Số lần nạp lại vì trang 200 chưa có dữ liệu căn. */
  emptyRetried: number;
  /** Lỗi mạng, thời gian chờ, trình duyệt chết — tính vào luật dừng. */
  errors: number;
  stoppedForErrors: boolean;
  blockedAt: string | null;
  blockedDetail: string | null;
  /** Tổng thời gian của các căn đã thử: gồm chờ nhịp, jitter và nạp trang. */
  wallMs: number;
  hasCalendar: number;
  hasPrice: number;
  priceRetried: number;
  /** Căn còn sống mà không đọc được giá nào: để trống, đếm riêng — không trộn vào số thử lại cửa sổ. */
  noPrice: number;
  /** Giá đọc từ phản hồi khối đặt phòng / từ pdpSections — chỉ để đọc, tổng bằng hasPrice. */
  priceFromBookIt: number;
  priceFromSections: number;
  /** Số căn còn sống (phân loại «song») — mẫu số của hai số có lịch, có giá. Căn đã rời, căn trống cũng thành
   *  item nên không lấy items.length. */
  alive: number;
};

const emptyStats = (): RunStats => ({
  attempted: 0,
  gone: 0,
  empty: 0,
  emptyRetried: 0,
  errors: 0,
  stoppedForErrors: false,
  blockedAt: null,
  blockedDetail: null,
  wallMs: 0,
  hasCalendar: 0,
  hasPrice: 0,
  priceRetried: 0,
  noPrice: 0,
  priceFromBookIt: 0,
  priceFromSections: 0,
  alive: 0,
});

/** Đọc tệp danh sách ID: một ID mỗi dòng, bỏ dòng trống và dòng trùng, giữ thứ tự. ID của nguồn là
 *  chuỗi số — dòng nào khác số là lỗi nhập, dừng ở đây trước khi gọi nguồn. */
export function parseIdList(text: string): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();
  text.split(/\r?\n/u).forEach((raw, i) => {
    const id = raw.trim();
    if (!id) return;
    if (!/^\d+$/u.test(id)) {
      throw new Error(`danh sách ID dòng ${i + 1}: không phải mã số («${id.slice(0, 40)}»)`);
    }
    if (!seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  });
  return ids;
}

// Tiêu đề của trang thử thách/phản đối mà nguồn trả khi nghi ngờ tự động hoá (200, không có dữ liệu căn).
const BLOCKED_TITLE = /pardon our interruption|access denied|unusual activity|captcha|request blocked|too many requests/iu;

/** Trang căn đã rời: nguồn vẫn trả 200 (đôi khi 410) kèm JSON nhúng, nhưng trong đó có lỗi và chỗ chuyển
 *  hướng về /404. Đo 29/11 (claudedp-2911-8): 30/100 căn của nấc 1 ở dạng này — trước đây bị tính là còn
 *  sống chỉ vì «có JSON nhúng». Tìm hai dấu theo cấu trúc, không phụ thuộc khoá; quét tới độ sâu 8. */
export function isGoneState(state: unknown): boolean {
  let gone = false;
  const seen = new Set<unknown>();
  const visit = (v: unknown, depth: number): void => {
    if (gone || depth > 8 || v === null || typeof v !== "object" || seen.has(v)) return;
    seen.add(v);
    if (Array.isArray(v)) {
      for (const x of v) visit(x, depth + 1);
      return;
    }
    const o = v as Record<string, unknown>;
    if (typeof o.redirectUrl === "string" && /\/404\/?$/u.test(o.redirectUrl)) {
      gone = true;
      return;
    }
    const loi = o.graphQLErrors;
    if (Array.isArray(loi) && loi.some((e) => /permission denied/iu.test(String((e as { message?: unknown })?.message ?? "")))) {
      gone = true;
      return;
    }
    for (const x of Object.values(o)) visit(x, depth + 1);
  };
  visit(state, 0);
  return gone;
}

/** Phân loại một trang căn. Chặn xét trước hết: 403/429 hay trang thử thách là «chan» dù có bắt được nguồn.
 *  Rồi tới căn đã rời (JSON nhúng chứa lỗi và chuyển /404 — kể cả khi mã là 200). Còn lại: bắt được nguồn
 *  nào → «song»; 404/410 → «daRoi»; trang thường mà không có dữ liệu → «trong». */
export function classifyPage(
  status: number | null,
  hasSource: boolean,
  title: string,
  state: unknown = undefined,
): PageOutcome {
  if (status === 403 || status === 429 || BLOCKED_TITLE.test(title)) return "chan";
  if (isGoneState(state)) return "daRoi";
  if (hasSource) return "song";
  if (status === 404 || status === 410) return "daRoi";
  return "trong";
}

/** Luật dừng của lượt theo tệp ID: lỗi đạt 10% quy mô lượt (làm tròn lên, ít nhất 1) thì dừng. */
export function shouldStopOnErrors(errors: number, batchSize: number): boolean {
  return batchSize > 0 && errors >= Math.max(1, Math.ceil(0.1 * batchSize));
}

/** Thân phản hồi khối đặt phòng có DỮ LIỆU CỦA CĂN: có đối tượng ở data.node.pdpPresentation.bookIt — kể cả khi chưa có
 *  giá (khối chỉ còn phần khả năng đặt). Thân báo lỗi của nguồn ({ errors: [...], data: null }) không tính: tính nó thì căn
 *  lỗi thành «live», ID vào danh sách đã thu và lượt sau không thu lại (claudedp-2112-28, chấm vòng 7 trả lại). Thân lỗi
 *  vẫn được ghi nguyên vẹn ở payload.pdpBookIt. */
const bookItCoDuLieu = (bookIt: unknown): boolean => {
  const k = (bookIt as any)?.data?.node?.pdpPresentation?.bookIt;
  return typeof k === "object" && k !== null && !Array.isArray(k);
};

const hasSource = (r: LoadedPage): boolean => Boolean(r.state || r.pdp || r.cal || bookItCoDuLieu(r.bookIt));

/** Kết quả phân loại được ghi vào bản thô — «chan» không ghi item (lượt dừng ở căn bị chặn). */
type KetQuaGhi = Exclude<PageOutcome, "chan">;

/** Cờ `payload.pageOutcome`: giá trị tiếng Anh, ổn định cho pipeline đọc trên stg. */
const PAGE_OUTCOME: Record<KetQuaGhi, string> = { song: "live", daRoi: "gone", trong: "empty" };

/** Một item căn: dữ liệu trang nguyên vẹn + meta có sẵn. `pdpBookIt` là thân phản hồi khối đặt phòng (DATA-CONTRACT
 *  v17) của CÙNG một lần nạp với `pdpSections` — mọi lối vào vòng thu đều dựng item bằng hàm này từ một trang đã nạp
 *  nguyên vẹn, kể cả căn đã rời, căn trống; phản hồi không tới thì ghi null, không bỏ khoá. Có `outcome` (lối tệp ID)
 *  thì thêm ba khoá bộ thu ghi kèm (xem đầu tệp); lượt cũ không có nên payload như trước. */
const listingItem = (
  id: string,
  r: LoadedPage,
  pdpStr: string | null,
  idSource: string,
  outcome?: KetQuaGhi,
): RawItem => ({
  source: airbnbListing.id,
  sourceId: id,
  kind: "listing",
  fetchedAt: new Date().toISOString(),
  payload: {
    url: r.url,
    deferredState: r.state,
    pdpSections: r.pdp,
    calendar: r.cal,
    pdpBookIt: r.bookIt ?? null,
    ...(outcome ? { httpStatus: r.status, pageTitle: r.title, pageOutcome: PAGE_OUTCOME[outcome] } : {}),
  },
  meta: {
    discoverySnapshot: idSource,
    hasState: !!r.state,
    hasPdp: !!r.pdp,
    hasCalendar: !!r.cal,
    hasPrice: !!pdpStr,
  },
});

/**
 * Thu từng căn của một batch. `load` là hàm nạp một trang (thật: goto + bắt 4 nguồn; test: trang giả).
 * Hai lối:
 *  - hàng đợi cũ (snapshot tìm kiếm): trang không có nguồn nào tính là lỗi, chạy hết batch — như trước.
 *  - theo tệp ID (nấc 1): phân loại căn đã rời / trống / chặn; lỗi đạt 10% hay gặp chặn thì dừng và
 *    giữ các căn đã thu. Căn đã rời, căn trống KHÔNG tính là lỗi — chúng là số đo «còn sống» — và vẫn thành
 *    item kèm cờ phân loại trong payload (claudedp-0812-4): bản thô giữ đủ dữ liệu trang để pipeline lọc;
 *    chúng cũng được đánh dấu đã thu nên chạy lại không gọi nguồn lần nữa. Căn bị chặn không ghi item.
 */
export async function collectBatch(args: {
  batch: string[];
  load: LoadPage;
  fromIdFile: boolean;
  /** Giá trị ghi vào meta.discoverySnapshot: tên snapshot tìm kiếm, hoặc `id-file:<tệp>`. */
  idSource: string;
  defaultCi: string;
  defaultCo: string;
  log: (...a: unknown[]) => void;
  /** Gọi ngay khi một căn được ghi vào items (để checkpoint định kỳ thấy đủ). */
  onCaptured?: (id: string) => void;
  /** Mỗi 10 căn, kể cả căn lỗi. */
  onCheckpoint?: () => Promise<void>;
  now?: () => number;
}): Promise<{ items: RawItem[]; stats: RunStats }> {
  const { batch, load, fromIdFile, idSource, defaultCi, defaultCo, log } = args;
  const now = args.now ?? Date.now;
  const items: RawItem[] = [];
  const stats = emptyStats();

  for (let i = 0; i < batch.length; i++) {
    const id = batch[i];
    const t0 = now();
    stats.attempted = i + 1;
    let stop = false;
    // Căn đã rời / căn trống: đã ghi item kèm cờ, không đi tiếp bước giá và lịch.
    let khongSong = false;
    try {
      let r = await load(id, defaultCi, defaultCo);
      let gia = readPrice(r.pdp, r.bookIt);
      if (fromIdFile && !hasSource(r) && r.status === 200) {
        // Trang thường mà chưa thấy dữ liệu căn: nạp lại đúng một lần cho qua lúc chậm,
        // rồi mới kết luận «trống».
        stats.emptyRetried++;
        r = await load(id, defaultCi, defaultCo);
        gia = readPrice(r.pdp, r.bookIt);
      }
      // Kết quả phân loại ghi vào payload (chỉ lối tệp ID).
      let ketQua: KetQuaGhi | undefined;
      if (fromIdFile) {
        const outcome = classifyPage(r.status, hasSource(r), r.title, r.state);
        if (outcome === "chan") {
          stats.blockedAt = id;
          stats.blockedDetail = `${r.status ?? "?"} · ${r.title}`;
          log(`[${i + 1}/${batch.length}] ${id}: DỪNG — nguồn chặn (${stats.blockedDetail})`);
          stop = true;
        } else if (outcome !== "song") {
          if (outcome === "daRoi") stats.gone++;
          else stats.empty++;
          log(
            `[${i + 1}/${batch.length}] ${id}: ${outcome === "daRoi" ? "đã rời" : "trống"} (${r.status ?? "?"} · ${r.title})`,
          );
          // Vẫn ghi item, giữ nguyên dữ liệu trang (kể cả JSON nhúng lỗi — dấu hiệu lệnh đo dùng), kèm cờ.
          items.push(listingItem(id, r, null, idSource, outcome));
          args.onCaptured?.(id);
          khongSong = true;
        } else {
          ketQua = outcome;
        }
      } else if (!hasSource(r)) {
        throw new Error("không bắt được nguồn nào");
      }
      if (!stop && !khongSong) {
        if (!gia && r.cal) {
          // window mặc định hết chỗ → thử window available từ calendar
          const w = firstWindow(r.cal);
          if (w) {
            stats.priceRetried++;
            const r2 = await load(id, w.ci, w.co);
            const g2 = readPrice(r2.pdp, r2.bookIt);
            if (g2) {
              gia = g2;
              r = { ...r2, cal: r2.cal ?? r.cal };
            }
          }
        }
        if (r.cal) stats.hasCalendar++;
        // Không có giá nào thì để trống và đếm riêng (noPrice) — không lấy giá của căn tương tự, không trộn
        // với số thử lại cửa sổ. Giá trong danh sách gợi ý không bao giờ đi vào item.
        if (gia) {
          stats.hasPrice++;
          if (gia.from === "bookIt") stats.priceFromBookIt++;
          else stats.priceFromSections++;
        } else {
          stats.noPrice++;
        }
        stats.alive++;
        items.push(listingItem(id, r, gia?.price ?? null, idSource, ketQua));
        args.onCaptured?.(id);
        log(`[${i + 1}/${batch.length}] ${id}: state=${!!r.state} cal=${!!r.cal} price=${gia?.price ?? "—"}${gia ? ` (${gia.from})` : ""}`);
      }
    } catch (err) {
      stats.errors++;
      log(`[${i + 1}/${batch.length}] ${id}: FAIL ${err instanceof Error ? err.message : err}`);
      if (fromIdFile && shouldStopOnErrors(stats.errors, batch.length)) {
        stats.stoppedForErrors = true;
        log(`DỪNG: lỗi ${stats.errors}/${batch.length} đạt 10% quy mô lượt — không lách, hỏi người giao`);
        stop = true;
      }
    }
    stats.wallMs += now() - t0;
    if (stop) break;
    // checkpoint định kỳ để đứt giữa chừng không mất tiến độ — kể cả căn đã rời, căn trống (đã đánh dấu đã thu)
    if ((i + 1) % 10 === 0) await args.onCheckpoint?.();
  }
  return { items, stats };
}
