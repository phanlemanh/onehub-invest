import { strict as assert } from "node:assert";
import { readFileSync, readdirSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { airbnbListing, collectBatch, type LoadedPage } from "../collectors/airbnb-listing.js";

/**
 * ZC34 + BT3: bản thu do CHÍNH bộ thu chi tiết S01 ghi ra phải qua lệnh kiểm hợp đồng thu (`collector/contract/kiem.mjs`).
 * Vòng thu thật (collectBatch) và bộ lập lịch thật ghi snapshot v17 vào thư mục tạm; chỉ hàm nạp trang là giả. Test của
 * BT3 dựng bản lành từ chính bảng khuôn nên không lộ chỗ bộ thu ghi khác bảng; tệp này nối hai đầu. Không mạng, không DB.
 */

type KetQuaKiem = { thoat: number; trangThai: string; stdout: string };
const { kiemSnapshot } = (await import(new URL("../../contract/kiem.mjs", import.meta.url).href)) as {
  kiemSnapshot: (duong: string, bangTen: Map<string, string>) => KetQuaKiem;
};

// Bộ lập lịch đọc hai biến này lúc nạp mô-đun, nên phải đặt trước rồi mới nạp.
process.env.CONDUCT_WINDOW = "off";
process.env.CONDUCT_JITTER = "0";
const { runCollector } = await import("../core/scheduler.js");

const fixture = (ten: string): unknown =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`../../src/test/fixtures/${ten}.json`, import.meta.url)), "utf8"));
const BOOK_IT = fixture("s01-khoi-dat-phong-gia");
const PDP = fixture("s01-pdp-khong-gia");
const LICH = { data: { node: { pdpAvailabilityCalendar: { calendarMonths: [] } } } };

/** `bookIt` khai thêm ở đây để tệp này biên dịch được cả trên mã cũ (phép đo «đỏ trước» của hồ sơ biên dịch cả cây). */
type Trang = Omit<LoadedPage, "url"> & { bookIt?: unknown };
const RONG = { state: null, pdp: null, cal: null, bookIt: null };
const TRANG: Record<string, Trang> = {
  "đủ bốn phản hồi": { state: { a: 1 }, pdp: PDP, cal: LICH, bookIt: BOOK_IT, status: 200, title: "Căn thử" },
  "khối đặt phòng không tới": { state: { a: 1 }, pdp: PDP, cal: LICH, bookIt: null, status: 200, title: "Căn thử" },
  "chỉ có khối đặt phòng": { ...RONG, bookIt: BOOK_IT, status: 200, title: "Căn thử" },
};
/** Hai hình chỉ thành item ở lối tệp ID; lối hàng đợi tính là lỗi và không ghi item. */
const TRANG_TEP_ID: Record<string, Trang> = {
  ...TRANG,
  "căn đã rời (404, không có dữ liệu nào)": { ...RONG, status: 404, title: "Không tìm thấy" },
  "trang trống (200, không có dữ liệu nào)": { ...RONG, status: 200, title: "" },
};

/** Ghi một bản thu bằng bộ lập lịch thật rồi chạy lệnh kiểm trên bản ấy. `sua` làm hỏng item trước khi ghi (chiều đỏ). */
async function thuRoiKiem(trang: Trang, fromIdFile: boolean, sua: (payload: Record<string, unknown>) => void = () => {}) {
  const goc = await mkdtemp(join(tmpdir(), "s01-hop-dong-"));
  const an = console.log;
  console.log = () => {};
  try {
    await runCollector({
      city: { id: "hanoi", name: "Hà Nội", country: "vn", center: [105.8, 21.0] },
      collector: {
        ...airbnbListing,
        collect: async () => {
          const { items } = await collectBatch({
            batch: ["1001"],
            load: async (id) => ({ url: `https://example.test/rooms/${id}`, ...trang }),
            fromIdFile,
            idSource: fromIdFile ? "id-file:danh-sach.txt" : "ban-danh-sach",
            defaultCi: "2027-01-10",
            defaultCo: "2027-01-12",
            log: () => {},
          });
          for (const it of items) sua(it.payload as Record<string, unknown>);
          return { items, coverage: { discovered: 1, captured: items.length, failed: 0, methods: { roomsPage: 1 }, notes: [] } };
        },
      },
      snapshotRoot: goc,
      stateDir: goc,
    });
    const ten = readdirSync(join(goc, "hanoi")).find((n) => n.startsWith("hanoi__"));
    assert.ok(ten, "bộ lập lịch đã ghi một bản thu");
    const duong = join(goc, "hanoi", ten);
    const manifest = JSON.parse(readFileSync(join(duong, "manifest.json"), "utf8")) as { schemaVersion: number; counts: { items: number } };
    return { manifest, kq: kiemSnapshot(duong, new Map([[airbnbListing.id, "S01"]])) };
  } finally {
    console.log = an;
    await rm(goc, { recursive: true, force: true });
  }
}

for (const [loi, fromIdFile, bang] of [["hàng đợi", false, TRANG], ["tệp ID", true, TRANG_TEP_ID]] as const) {
  for (const [ten, trang] of Object.entries(bang)) {
    test(`hợp đồng thu S01 v17: ${loi} · ${ten} → lệnh kiểm ĐẠT`, async () => {
      const { manifest, kq } = await thuRoiKiem(trang, fromIdFile);
      assert.equal(manifest.schemaVersion, 17);
      assert.equal(manifest.counts.items, 1, "bản thu phải có một item, không thì lệnh kiểm không xét payload");
      assert.equal(kq.trangThai, "dat", kq.stdout);
    });
  }
}

test("hợp đồng thu S01 v17: bộ thu quên khoá pdpBookIt → lệnh kiểm HỎNG, gọi tên khoá", async () => {
  const { kq } = await thuRoiKiem(TRANG["đủ bốn phản hồi"]!, true, (p) => delete p.pdpBookIt);
  assert.equal(kq.trangThai, "hong", kq.stdout);
  assert.match(kq.stdout, /payload thiếu trường bắt buộc 'pdpBookIt'/u);
});

test("hợp đồng thu S01 v17: deferredState sai kiểu (chuỗi) → lệnh kiểm vẫn HỎNG, gọi tên trường", async () => {
  const { kq } = await thuRoiKiem(TRANG["đủ bốn phản hồi"]!, true, (p) => void (p.deferredState = "{}"));
  assert.equal(kq.trangThai, "hong", kq.stdout);
  assert.match(kq.stdout, /payload trường 'deferredState' sai kiểu/u);
});
