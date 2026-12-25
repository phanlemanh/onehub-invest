import { strict as assert } from "node:assert";
import { readFileSync, readdirSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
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
async function thuRoiKiem(trang: Trang, fromIdFile: boolean, sua: (payload: Record<string, unknown>) => void = () => {}): Promise<{ manifest: { schemaVersion: number; counts: { items: number } }; kq: { thoat: number; trangThai: string; stdout: string }; items: Array<{ meta: Record<string, unknown>; payload: Record<string, unknown> }> }> {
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
    // đọc items trước khi finally xoá thư mục tạm — ca BT4 dùng sau
    const tep = readdirSync(duong).find((n) => /^items-\d+\.json\.gz$/.test(n));
    const items = tep ? (JSON.parse(gunzipSync(readFileSync(join(duong, tep))).toString("utf8")) as Array<{ meta: Record<string, unknown>; payload: Record<string, unknown> }>) : [];
    return { manifest, kq: kiemSnapshot(duong, new Map([[airbnbListing.id, "S01"]])), items };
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

// BT4 lần 2 (claudedp-2512-9): ca «bên thu · S01 chi tiết» — chạy bộ thu thật với
// nguồn giả dựng TỪ MẪU mau/S01/v17.json (hai hình khoá phụ), so tập trường meta +
// tầng một payload với mẫu cùng phiên bản, ô tự tính so vangThu.
const MAU_S01 = JSON.parse(
  readFileSync(fileURLToPath(new URL("../../contract/mau/S01/v17.json", import.meta.url)), "utf8"),
) as { banThu: Array<{ items: Array<{ meta: Record<string, unknown>; payload: Record<string, unknown> }> }>; vangThu: Record<string, Record<string, unknown>> };

test("bên thu · S01 chi tiết", async () => {
  const ban = MAU_S01.banThu[0];
  const mauIt = ban.items[0];
  const trang: Trang = {
    state: { a: 1 },
    pdp: mauIt.payload.pdpSections,
    cal: { data: mauIt.payload.calendar },
    bookIt: mauIt.payload.pdpBookIt,
    status: 200,
    title: String(mauIt.payload.url ?? "Căn thử"),
  };
  const { kq, items } = await thuRoiKiem(trang, true);
  assert.equal(kq.trangThai, "dat", kq.stdout);
  assert.ok(items.length > 0, "bản thu phải có item");
  const metaThuc = Object.keys(items[0].meta).sort();
  const metaMau = Object.keys(ban.items[0].meta).sort();
  assert.deepEqual(metaThuc, metaMau, `meta lệch mẫu: bộ thu ${metaThuc.join(",")} · mẫu ${metaMau.join(",")}`);
  const plThuc = Object.keys(items[0].payload).sort();
  const plMau = Object.keys(ban.items[0].payload).sort();
  assert.deepEqual(plThuc, plMau, `payload tầng một lệch mẫu: ${plThuc.join(",")} · mẫu ${plMau.join(",")}`);
  // ô vàng «S01 chi tiết»: so ĐÚNG Ô của phiên bản — thiếu ô thì ca đỏ (không có vế mặc định)
  const vang = MAU_S01.vangThu["S01 chi tiết"] ?? {};
  const vangPdp = vang["listing.0.payload.pdpBookIt"] as Record<string, unknown> | null | undefined;
  assert.ok(vangPdp !== undefined, "mẫu thiếu ô vàng listing.0.payload.pdpBookIt");
  const pdp = (items[0].payload.pdpBookIt ?? null) as Record<string, unknown> | null;
  assert.deepEqual(pdp, vangPdp, `pdpBookIt lệch vàng: bản thu ${JSON.stringify(pdp)} · mẫu ${JSON.stringify(vangPdp)}`);
  const vangHas = vang["listing.0.meta.hasPrice"] as boolean | undefined;
  assert.ok(typeof vangHas === "boolean", "mẫu thiếu ô vàng listing.0.meta.hasPrice");
  assert.equal(items[0].meta.hasPrice, vangHas, `hasPrice lệch vàng: bản thu ${items[0].meta.hasPrice} · mẫu ${vangHas}`);
});
