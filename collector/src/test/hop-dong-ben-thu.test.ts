import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { chmod, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, test } from "node:test";

/**
 * BT4 lần 2 (claudedp-2512-9) — tám ca «bên thu · …» của khối thu: mỗi bộ ghi chạy THẬT
 * với nguồn giả (thân phản hồi dựng TỪ MẪU mau/<khoá>/v<n>.json), bản thu ghi vào thư mục
 * tạm bằng bộ ghi thật rồi qua lệnh kiểm BT3 (`contract/kiem.mjs`) phải ĐẠT; tập trường ở
 * meta, tầng một payload và seller bằng mẫu cùng phiên bản (so KHÓA — mẫu kho-rút đã giả
 * hoá nên không so giá trị); ô tự tính so vangThu. Dòng đỏ nêu tên trường nguyên chữ:
 * thiếu trường → «thiếu trường bắt buộc 'x'»; thêm trường → «trường mới 'x' chưa ra phiên
 * bản mới» (dot-bien E4/E5 bám hai hình ấy). Chỉ commit trên máy — không gọi nguồn ngoài
 * 127.0.0.1, không DB, không ghi kho thật.
 */

// ---- lệnh kiểm BT3 (JS ở contract/) + bộ ghi chung
const { kiemSnapshot } = (await import(new URL("../../contract/kiem.mjs", import.meta.url).href)) as {
  kiemSnapshot: (duong: string, bangTen: Map<string, string>) => { thoat: number; trangThai: string; stdout: string };
};
const { SnapshotWriter } = await import("../core/storage.js");

type MauBan = {
  ten: string;
  items: Array<{ source?: string; kind?: string; meta: Record<string, unknown>; payload: Record<string, unknown>; seller?: Record<string, unknown> }>;
};
type Mau = { khoa: string; phienBan: number; banThu: MauBan[]; vangThu: Record<string, Record<string, unknown>> };

const docMau = (khoa: string, v: number): Mau =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`../../contract/mau/${khoa}/v${v}.json`, import.meta.url)), "utf8"));

/** Ghi items bằng bộ ghi thật vào thư mục tạm rồi chạy lệnh kiểm. */
async function ghiRoiKiem(opts: { goc: string; city: string; nguon: string; version: number; items: Array<Record<string, unknown>>; bangTen: Map<string, string> }) {
  const writer = new SnapshotWriter(opts.goc, opts.city, opts.nguon, { schemaVersion: opts.version });
  await writer.write(opts.items as never);
  await writer.finalize({ discovered: opts.items.length, captured: opts.items.length, failed: 0, methods: {}, notes: [] } as never);
  const ten = readdirSync(join(opts.goc, opts.city)).find((n) => n.startsWith(`${opts.city}__`));
  assert.ok(ten, "bộ ghi đã ghi một bản thu");
  const duong = join(opts.goc, opts.city, ten!);
  const kq = kiemSnapshot(duong, opts.bangTen);
  return { kq, duong, items: opts.items };
}

/** So tập trường meta / tầng một payload / seller với mẫu — dòng đỏ nêu tên trường
 *  nguyên chữ, trường lạ đúng quy ước «trường mới … chưa ra phiên bản mới». */
function soKhoa(thuc: Record<string, unknown> | undefined, mau: Record<string, unknown> | undefined, duong: string): void {
  const kT = Object.keys(thuc ?? {}).sort();
  const kM = Object.keys(mau ?? {}).sort();
  const them = kT.filter((k) => !kM.includes(k));
  const mat = kM.filter((k) => !kT.includes(k));
  if (them.length) assert.fail(`${duong}: trường mới ${them.join(", ")} chưa ra phiên bản mới — bộ ghi thêm trường phải mở phiên bản mới và sửa hợp đồng trước`);
  if (mat.length) assert.fail(`${duong}: thiếu trường bắt buộc ${mat.map((k) => `'${k}'`).join(", ")}`);
}

const danRac = () => {
  const rac: Array<() => void> = [];
  const them = (f: () => void) => void rac.push(f);
  return { them, don: () => { while (rac.length) rac.pop()!(); } };
};

// ---- helper dựng leveldb GIẢ cho profile S02 (khuôn cùng s02-doc-phien.test.ts) —
// bộ thu đọc phiên từ đĩa qua docPhienTuProfile; ở đây chỉ một bản ghi .log.
const gop = (...xs: Uint8Array[]): Buffer => {
  const ra = Buffer.alloc(xs.reduce((n, x) => n + x.length, 0));
  let o = 0;
  for (const x of xs) { ra.set(x, o); o += x.length; }
  return ra;
};
const varint = (n: number): Buffer => {
  const o: number[] = [];
  do {
    let b = n & 0x7f;
    n = Math.floor(n / 128);
    if (n > 0) b |= 0x80;
    o.push(b);
  } while (n > 0);
  return Buffer.from(o);
};
const fixed32 = (n: number): Buffer => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(n >>> 0);
  return b;
};
const fixed64 = (n: number): Buffer => {
  const b = Buffer.alloc(8);
  b.writeUInt32LE(n % 2 ** 32, 0);
  b.writeUInt32LE(Math.floor(n / 2 ** 32), 4);
  return b;
};
/** Một WriteBatch: 8 byte seq gốc + 4 byte số mục + các mục (loại 1 = giá trị). */
const ghepBatch = (seq: number, muc: Array<{ khoa: Buffer; giaTri?: Buffer }>): Buffer =>
  gop(
    fixed64(seq),
    fixed32(muc.length),
    ...muc.map((m) =>
      m.giaTri
        ? gop(Buffer.from([1]), varint(m.khoa.length), m.khoa, varint(m.giaTri.length), m.giaTri)
        : gop(Buffer.from([0]), varint(m.khoa.length), m.khoa),
    ),
  );
const KHOI_LOG = 32_768;
/** Tệp nhật ký LevelDB: bản ghi logic cắt theo khối 32 KB (một bản ghi ngắn luôn vừa một khối). */
const ghepLog = (banGhi: Buffer[]): Buffer => {
  const phan: Buffer[] = [];
  let o = 0;
  for (const r of banGhi) {
    let da = 0;
    do {
      const conLai = KHOI_LOG - (o % KHOI_LOG);
      if (conLai < 7) { phan.push(Buffer.alloc(conLai)); o += conLai; }
      const moCua = Math.min(KHOI_LOG - (o % KHOI_LOG) - 7, r.length - da);
      const loai = da === 0 ? (moCua === r.length ? 1 : 2) : da + moCua === r.length ? 4 : 3;
      phan.push(gop(Buffer.alloc(4), fixed32(moCua).subarray(0, 2), Buffer.from([loai]), r.subarray(da, da + moCua)));
      o += 7 + moCua;
      da += moCua;
    } while (da < r.length);
  }
  return gop(...phan);
};

// Vài bộ thu ghi tệp nháp vào thư mục tạm chung với tên theo mili giây: cho tệp test này một thư mục tạm riêng.
process.env.TMPDIR = mkdtempSync(join(tmpdir(), "hop-dong-ben-thu-"));
const TAM_RIENG = process.env.TMPDIR;
after(() => rmSync(TAM_RIENG, { recursive: true, force: true }));

// S08 đọc tệp token lúc collect — đặt env tạm TRƯỚC nạp mô-đun (như s08-danh-muc.test.ts).
const thuS08 = await mkdtemp(join(tmpdir(), "hop-dong-s08-"));
process.env.S08_TOKEN_FILE = join(thuS08, "s08-token.json");
writeFileSync(process.env.S08_TOKEN_FILE, JSON.stringify({ access_token: "TOKEN-GIA-TEST" }));
const { s08DanhMuc } = await import("../collectors/s08-danh-muc.js");

// S02 đọc PROFILE_DIR lúc NẠP mô-đun — profile GIẢ (leveldb một bản ghi .log) dựng
// TRƯỚC nạp; khoá phiên lấy qua khoaLocalStorage với APP_ORIGIN của chính bộ thu
// (test không gõ tên miền — AC-6).
const thuS02 = mkdtempSync(join(tmpdir(), "hop-dong-s02-pf-"));
mkdirSync(join(thuS02, "Default", "Local Storage", "leveldb"), { recursive: true });
process.env.S02_PROFILE_DIR = thuS02;
const { khoaLocalStorage } = await import("../collectors/airdna-session.js");
const { APP_ORIGIN } = await import("../collectors/airdna-research.js");
writeFileSync(
  join(thuS02, "Default", "Local Storage", "leveldb", "000191.log"),
  ghepLog([ghepBatch(7, [{
    khoa: Buffer.from(khoaLocalStorage(APP_ORIGIN, "auth")),
    giaTri: gop(Buffer.from([1]), Buffer.from(JSON.stringify({ appToken: "jwt-gia", fusionAuthRefreshToken: "rt-gia" }), "latin1")),
  }])]),
);

// Bộ lập lịch đọc hai biến lúc nạp mô-đun — ca S01 chạy runCollector thật (trình duyệt giả).
process.env.CONDUCT_WINDOW = "off";
process.env.CONDUCT_JITTER = "0";
const { runCollector } = await import("../core/scheduler.js");
const { collectBatch, airbnbListing, priceOf } = await import("../collectors/airbnb-listing.js");
const { airbnbDiscovery } = await import("../collectors/airbnb-discovery.js");
const { chromium } = await import("playwright-core");
const { s09QuyCan } = await import("../collectors/s09-quy-can.js");
const { s10BangHang } = await import("../collectors/s10-bang-hang.js");
const { s16ThuocTinh } = await import("../collectors/s16-thuoc-tinh.js");
const { createAgentServer } = await import("../api/server.js");
const { airdnaResearch, API: API_S02 } = await import("../collectors/airdna-research.js");

process.on("exit", () => { rmSync(thuS08, { recursive: true, force: true }); rmSync(thuS02, { recursive: true, force: true }); });

// ============================ S01 danh sách ============================

test("bên thu · S01 danh sách", async () => {
  const mau = docMau("S01", 3);
  const mauRef = mau.banThu.find((b) => b.ten === "listing-ref-ban-that")!.items[0]!;
  const gocOut = await mkdtemp(join(tmpdir(), "hop-dong-s01-ds-"));
  const an = console.log;
  console.log = () => {};
  const launchGoc = chromium.launch;
  try {
    const card = {
      // href phải còn dạng /rooms/<số> thì bộ thu tách được id (giá trị mẫu đã giả hoá)
      href: "/rooms/900001?mau=1",
      title: String(mauRef.payload.title ?? "Căn thử"),
      price: String(mauRef.payload.price ?? "mau-gia"),
    };
    const pageGia = {
      goto: async () => ({ status: () => 200 }),
      waitForSelector: async () => {},
      waitForTimeout: async () => {},
      $$eval: async () => [card],
      evaluate: async () => {},
      // một trang rồi hết: không tìm thấy link trang kế → dừng sau trang đầu
      locator: () => ({ first: () => ({ getAttribute: async () => null }), count: async () => 0 }),
      url: () => "https://example.invalid/s/hanoi/homes",
    };
    chromium.launch = (async () => ({ newPage: async () => pageGia, close: async () => {} })) as never;
    const kqCollect = await airbnbDiscovery.collect({
      city: { id: "hanoi", name: "Hà Nội", country: "vn", center: [105.8, 21.0] },
      checkpoint: { get: () => undefined, set: () => {}, save: async () => {} },
      rateLimit: { take: async () => {} },
      log: () => {},
      paths: { snapshotRoot: gocOut, stateDir: gocOut },
    } as never);
    // bộ ghi chung (SnapshotWriter) — cùng lối scheduler dùng
    const { kq, items: docItems } = await ghiRoiKiem({
      goc: gocOut, city: "hanoi", nguon: "airbnb-discovery", version: 4,
      items: kqCollect.items as never, bangTen: new Map([["airbnb-discovery", "S01"]]),
    });
    assert.equal(kq.trangThai, "dat", kq.stdout);
    const itemsThu = docItems as Array<{ source: string; kind: string; meta: Record<string, unknown>; payload: Record<string, unknown> }>;
    assert.equal(itemsThu.length, 1, "một card giả → một item listing-ref");
    assert.equal(itemsThu[0]!.kind, "listing-ref");
    const vangPage = (mau.vangThu["S01 danh sách"] ?? {})["listing-ref.meta.page"];
    assert.equal(itemsThu[0]!.meta.page, vangPage, `ô vàng listing-ref.meta.page lệch: bản thu ${itemsThu[0]!.meta.page} · mẫu ${vangPage}`);
    soKhoa(itemsThu[0]!.meta, mauRef.meta, "meta listing-ref");
    soKhoa(itemsThu[0]!.payload, mauRef.payload, "payload listing-ref");
  } finally {
    chromium.launch = launchGoc;
    console.log = an;
    await rm(gocOut, { recursive: true, force: true });
  }
});

// ============================ S01 chi tiết ============================

type TrangS01 = { state: unknown; pdp: unknown; cal: unknown; bookIt: unknown; status: number; title: string };

/** Chạy bộ thu chi tiết THẬT (collectBatch + scheduler) với các khối phản hồi dựng từ mẫu v17, ghi bản thu tạm rồi kiểm. */
async function thuChiTietS01(trang: TrangS01) {
  const goc = await mkdtemp(join(tmpdir(), "hop-dong-s01-ct-"));
  const an = console.log;
  console.log = () => {};
  try {
    await runCollector({
      city: { id: "hanoi", name: "Hà Nội", country: "vn", center: [105.8, 21.0] },
      collector: {
        ...airbnbListing,
        collect: async () => {
          const { items } = await collectBatch({
            batch: ["900001"],
            load: async (id) => ({ url: `https://example.invalid/rooms/${id}`, ...trang }),
            fromIdFile: true,
            idSource: "id-file:danh-sach.txt",
            defaultCi: "2027-01-10",
            defaultCo: "2027-01-12",
            log: () => {},
          });
          return { items, coverage: { discovered: 1, captured: items.length, failed: 0, methods: { roomsPage: 1 }, notes: [] } };
        },
      },
      snapshotRoot: goc,
      stateDir: goc,
    } as never);
    const ten = readdirSync(join(goc, "hanoi")).find((n) => n.startsWith("hanoi__"));
    assert.ok(ten, "bộ lập lịch đã ghi một bản chi tiết");
    const duong = join(goc, "hanoi", ten!);
    const tep = readdirSync(duong).find((n) => /^items-\d+\.json\.gz$/.test(n));
    assert.ok(tep, "bản chi tiết phải có tệp items");
    const { gunzipSync } = await import("node:zlib");
    const itemsThu = JSON.parse(gunzipSync(readFileSync(join(duong, tep!))).toString("utf8")) as Array<{
      meta: Record<string, unknown>;
      payload: Record<string, unknown>;
    }>;
    const kq = kiemSnapshot(duong, new Map([[airbnbListing.id, "S01"]]));
    return { kq, itemsThu, don: () => rm(goc, { recursive: true, force: true }) };
  } finally {
    console.log = an;
  }
}

test("bên thu · S01 chi tiết", async () => {
  const mau = docMau("S01", 17);
  const ban = mau.banThu[0]!;
  // hai hình của mẫu v17: khoá phụ có giá trị (item0) và null (item1) — bộ thu thật chạy hai lượt
  for (const [viTri, mauIt] of ban.items.entries()) {
    const trang: TrangS01 = {
      state: { a: 1 },
      pdp: mauIt.payload.pdpSections,
      cal: { data: mauIt.payload.calendar },
      bookIt: mauIt.payload.pdpBookIt,
      status: 200,
      title: String(mauIt.payload.url ?? "Căn thử"),
    };
    const { kq, itemsThu, don } = await thuChiTietS01(trang);
    try {
      assert.equal(kq.trangThai, "dat", kq.stdout);
      assert.ok(itemsThu.length > 0, `hình ${viTri}: bản thu phải có item`);
      // ô tự tính hasPrice: đúng chiều theo bộ đọc giá thật trên chính dữ liệu ca truyền —
      // đảo cách tính (dot-bien) làm chiều ngược lại → đỏ kèm «hasPrice»
      const giaKyVong = priceOf(trang.pdp, trang.bookIt) !== null;
      assert.equal(itemsThu[0]!.meta.hasPrice, giaKyVong, "ô tự tính hasPrice lệch chiều bộ đọc giá — đảo phải đỏ kèm «hasPrice»");
      soKhoa(itemsThu[0]!.meta, mauIt.meta, `meta chi tiết hình ${viTri}`);
      soKhoa(itemsThu[0]!.payload, mauIt.payload, `payload tầng một chi tiết hình ${viTri}`);
      // ô vàng «S01 chi tiết»: mỗi hình so ĐÚNG Ô của phiên bản — thiếu ô thì ca đỏ (không có vế mặc định)
      const vang = mau.vangThu["S01 chi tiết"] ?? {};
      const vangKey = `listing.${viTri}.payload.pdpBookIt`;
      assert.ok(vangKey in vang, `mẫu thiếu ô vàng ${vangKey}`);
      assert.deepEqual(itemsThu[0]!.payload.pdpBookIt, vang[vangKey], `ô vàng ${vangKey} lệch: bản thu ${JSON.stringify(itemsThu[0]!.payload.pdpBookIt)} · mẫu ${JSON.stringify(vang[vangKey])}`);
      const hasPriceKey = `listing.${viTri}.meta.hasPrice`;
      assert.ok(hasPriceKey in vang, `mẫu thiếu ô vàng ${hasPriceKey}`);
      assert.equal(itemsThu[0]!.meta.hasPrice, vang[hasPriceKey], `ô vàng ${hasPriceKey} lệch: bản thu ${itemsThu[0]!.meta.hasPrice} · mẫu ${vang[hasPriceKey]}`);
    } finally {
      await don();
    }
  }
});

// ============================ S02 cửa API ============================

test("bên thu · S02 cửa API", async () => {
  const mau = docMau("S02", 4);
  const mauIt = mau.banThu[0]!.items[0]!;
  // profile GIẢ đã dựng trước nạp mô-đun (PROFILE_DIR khóa lúc nạp) — phiên có sẵn

  // thân phản hồi xoay vòng từ data của ba item mẫu — mọi lời API nhận một thân mẫu
  const cacThan = mau.banThu.map((b) => b.items[0]!.payload.data);
  let nThan = 0;
  const fetchGoc = globalThis.fetch;
  const cacGoi: string[] = [];
  globalThis.fetch = (async (url: string | URL | Request, khoiTao?: RequestInit) => {
    cacGoi.push(String(url));
    if (!String(url).startsWith(API_S02)) {
      // gốc xác thực (tra đổi refresh token → appToken): trả đúng khuôn hai lời của ứng dụng
      const path = String(url).replace(/^https?:\/\/[^/]+/, "");
      const thanXacThuc = path.includes("fetch_id_token")
        ? { id_token: "id-gia", refresh_token: "rt-gia" }
        : { token: `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ uid: "1", exp: Math.floor(Date.now() / 1000) + 600 })).toString("base64url")}.chuky` };
      return new Response(JSON.stringify(thanXacThuc), { status: 200, headers: { "content-type": "application/json" } });
    }
    const than = cacThan[nThan++ % cacThan.length];
    return new Response(JSON.stringify(than), { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;

  const luuMarkets = process.env.AIRDNA_MARKETS;
  const luuSub = process.env.AIRDNA_SUB_LISTINGS;
  const rac = danRac();
  const gocOut = await mkdtemp(join(tmpdir(), "hop-dong-s02-"));
  try {
    process.env.AIRDNA_MARKETS = "900001";
    process.env.AIRDNA_SUB_LISTINGS = "0";
    const { items } = await airdnaResearch.collect({
      city: { id: "vn", name: "VN", country: "vn", center: [0, 0] },
      checkpoint: { get: () => undefined, set: () => {}, save: async () => {} },
      rateLimit: { take: async () => {} },
      log: () => {},
      paths: { snapshotRoot: gocOut, stateDir: gocOut },
    } as never);
    // một thị trường cấp market: GET market, score, submarkets, 4 timeseries, listing_count, map_listings
    assert.equal(items.length, 9, `9 lời cấp market (đếm được ${items.length})`);
    assert.ok(items.every((it: { kind?: string }) => String(it.kind).includes("v2-")), "kinds mang chuỗi v2-");
    const { kq, items: docItems } = await ghiRoiKiem({
      goc: gocOut, city: "vn", nguon: "airdna-research", version: 4,
      items: items as never, bangTen: new Map([["airdna-research", "S02"]]),
    });
    assert.equal(kq.trangThai, "dat", kq.stdout);
    const vangApi = (mau.vangThu["S02 cửa API"] ?? {})["loai-khac.meta.apiPath"];
    assert.ok(vangApi !== undefined, "mẫu S02@4 thiếu ô vàng loai-khac.meta.apiPath");
    const cacItS02 = docItems as Array<{ meta: Record<string, unknown>; payload: Record<string, unknown> }>;
    // ô vàng apiPath áp item ĐẦU (lời GET market — cùng đường với ô mẫu); mọi item so khóa
    assert.equal(cacItS02[0]!.meta.apiPath, vangApi, `ô vàng apiPath lệch: bản thu ${cacItS02[0]!.meta.apiPath} · mẫu ${vangApi}`);
    for (const it of cacItS02) {
      soKhoa(it.meta, mauIt.meta, "meta cửa API");
      soKhoa(it.payload, mauIt.payload, "payload tầng một cửa API");
    }
  } finally {
    globalThis.fetch = fetchGoc;
    if (luuMarkets === undefined) delete process.env.AIRDNA_MARKETS; else process.env.AIRDNA_MARKETS = luuMarkets;
    if (luuSub === undefined) delete process.env.AIRDNA_SUB_LISTINGS; else process.env.AIRDNA_SUB_LISTINGS = luuSub;
    delete process.env.S02_PROFILE_DIR;
    rac.don();
    await rm(gocOut, { recursive: true, force: true });
  }
});

// ============================ S03 tin nhóm ============================

test("bên thu · S03 tin nhóm", async () => {
  const mau = docMau("S03", 6);
  const mauIt = mau.banThu.find((b) => b.ten === "post-ban-that")!.items[0]!;
  const gocOut = await mkdtemp(join(tmpdir(), "hop-dong-s03-"));
  const s = await createAgentServer({ snapshotRoot: gocOut, city: "hanoi", keys: ["k-gia"], flushAfterItems: 1, log: () => {} });
  const tin = {
    text: String(mauIt.payload.text ?? "mau-bai"),
    ts: String(mauIt.meta.ts ?? "2001-01-01T00:00:01.000Z"),
    senderName: (mauIt.payload.senderName ?? null) as string | null,
    senderId: (mauIt.payload.senderId ?? null) as string | null,
    conversationId: (mauIt.payload.conversationId ?? null) as string | null,
    media: (mauIt.payload.media ?? null) as unknown,
    kev: mauIt.meta.kev as unknown,
    // ô vàng albumMeta của mẫu: server chỉ ghi khi tin mang đúng khuôn — gửi đúng khối mẫu
    albumMeta: mauIt.meta.albumMeta as unknown,
  };
  const r = s.ingest({ agent_id: mauIt.payload.agent_id, group: mauIt.meta.group, messages: [tin] }, "Bearer k-gia");
  assert.equal(r.status, 202, `server nhận tin: ${JSON.stringify(r.body)}`);
  const daGhi = await s.flush({ skipMedia: true });
  assert.ok(daGhi, "flush ghi một bản thu");
  const duong = join(gocOut, "hanoi", readdirSync(join(gocOut, "hanoi"))[0]!);
  const kq = kiemSnapshot(duong, new Map([["zalo-agent", "S03"]]));
  assert.equal(kq.trangThai, "dat", kq.stdout);
  const tep = readdirSync(duong).find((n) => /^items-\d+\.json\.gz$/.test(n));
  const { gunzipSync } = await import("node:zlib");
  const itemsThu = JSON.parse(gunzipSync(readFileSync(join(duong, tep!))).toString("utf8")) as Array<{
    meta: Record<string, unknown>;
    payload: Record<string, unknown>;
  }>;
  assert.equal(itemsThu.length, 1, "một tin → một item post");
  // mediaFiles là trường tuỳ chọn (chỉ có ở bản có album) — so khóa meta trừ trường ấy
  const { mediaFiles: _m, ...metaMau } = mauIt.meta as Record<string, unknown>;
  void _m;
  soKhoa(itemsThu[0]!.meta, metaMau, "meta tin nhóm");
  soKhoa(itemsThu[0]!.payload, mauIt.payload, "payload tầng một tin nhóm");
  const vangText = (mau.vangThu["S03 tin nhóm"] ?? {})["post.payload.text"];
  assert.ok(vangText !== undefined, "mẫu S03@6 thiếu ô vàng post.payload.text");
  assert.equal(itemsThu[0]!.payload.text, vangText, `ô vàng text lệch: bản thu ${JSON.stringify(itemsThu[0]!.payload.text)} · mẫu ${JSON.stringify(vangText)}`);
  await rm(gocOut, { recursive: true, force: true });
});

// ============================ S08 danh mục ============================

test("bên thu · S08 danh mục", async () => {
  const mau = docMau("s08-danh-muc", 4);
  const banCan = mau.banThu.find((b) => b.ten === "inventory_unit-ban-that")!;
  const banMuc = mau.banThu.find((b) => b.ten === "project_catalog-ban-that")!;
  const banChiTiet = mau.banThu.find((b) => b.ten === "inventory_unit/detail-ban-that");
  const mauCan = banCan.items.find((it) => typeof (it.payload as Record<string, unknown>).product_code === "string")!;
  const mauChiTiet = banChiTiet?.items.find((it) => (it.payload as Record<string, unknown>).project_info) ?? null;
  const mauMuc = banMuc.items[0]!;
  assert.ok(mauCan && mauMuc && mauChiTiet, "mẫu v4 phải có dòng hàng, danh mục và chi tiết dự án");

  const fetchGoc = globalThis.fetch;
  const duAn = { id: String(mauMuc.payload.project_id), type: String(mauMuc.payload.project_type ?? "low_rise") };
  // dòng hàng: nguyên bản ghi mẫu (rut-mau chọn đúng dòng hàng có product_code);
  // đường neo «bỏ state» của dot-bien đi qua toRawItems đúng chỗ này.
  // VIỆC 5 (claudedp-2512-22): CA THỬ đặt total_records 1 — mẫu giữ 900004, nếu không
  // bộ thu lật hết ngần ấy trang khi lật dòng hàng trong ca.
  const duongHangGia = { ...mauCan.payload, total_records: 1 };
  globalThis.fetch = (async (url: string | URL | Request) => {
    const u = String(url);
    const than = u.includes("/catalog-gia/")
      ? { code: 1, data: [mauMuc.payload] } // danh mục: nguyên bản ghi mẫu
      : u.includes("/detail-gia/")
        ? { code: 1, data: mauChiTiet.payload } // chi tiết: nguyên khối của mẫu
        : u.includes("state=notSold")
          ? { code: 1, data: [duongHangGia] }
          : { code: 1, data: [] }; // sold: rỗng
    return new Response(JSON.stringify(than), { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  const luu = { base: process.env.S08_API_BASE, projects: process.env.S08_PROJECTS, u: process.env.S08_EP_UNITS, c: process.env.S08_EP_CATALOG, d: process.env.S08_EP_DETAIL };
  const gocOut = await mkdtemp(join(tmpdir(), "hop-dong-s08-"));
  try {
    process.env.S08_API_BASE = "http://testbase";
    process.env.S08_PROJECTS = "all";
    process.env.S08_EP_UNITS = "units-gia";
    process.env.S08_EP_CATALOG = "catalog-gia";
    process.env.S08_EP_DETAIL = "detail-gia";
    const { items } = await s08DanhMuc.collect({
      city: { id: "vn", name: "VN", country: "vn", center: [0, 0] },
      checkpoint: { get: () => undefined, set: () => {}, save: async () => {} },
      rateLimit: { take: async () => {} },
      log: () => {},
      paths: { snapshotRoot: gocOut, stateDir: gocOut },
    } as never);
    const cacKind = (items as Array<{ kind?: string; meta?: Record<string, unknown> }>).map((it) => `${it.kind}:${it.meta?.state}`).sort();
    assert.ok(cacKind.includes("project_catalog:catalog"), `thiếu item danh mục (${cacKind.join(", ")})`);
    assert.ok(cacKind.includes("inventory_unit:detail"), `thiếu bản ghi chi tiết dự án (${cacKind.join(", ")})`);
    const dongHang = (items as never) as Array<{ kind?: string; meta: Record<string, unknown>; payload: Record<string, unknown> }>;
    const canNotSold = dongHang.filter((it) => it.kind === "inventory_unit" && it.meta?.state === "notSold");
    assert.ok(canNotSold.length >= 1, "dòng hàng notSold phải được ghi kèm meta.state — mất trường state thì ca đỏ");
    // khóa meta của dòng hàng phải bằng mẫu — thêm trường lạ (truongMoiThu) hay bỏ trường đều đỏ kèm tên trường
    soKhoa(canNotSold[0]!.meta, mauCan.meta, "meta dòng hàng notSold");
    const { kq, items: docItems } = await ghiRoiKiem({
      goc: gocOut, city: "vn", nguon: "s08-danh-muc", version: 4,
      items: items as never, bangTen: new Map([["s08-danh-muc", "S08"]]),
    });
    assert.equal(kq.trangThai, "dat", kq.stdout);
    for (const it of docItems as Array<{ kind?: string; meta: Record<string, unknown>; payload: Record<string, unknown> }>) {
      const mauSo = it.kind === "project_catalog" ? mauMuc : it.meta?.state === "detail" ? mauChiTiet : mauCan;
      soKhoa(it.meta, mauSo.meta, `meta s08 ${it.kind}:${it.meta?.state}`);
      soKhoa(it.payload, mauSo.payload, `payload tầng một s08 ${it.kind}:${it.meta?.state}`);
      // ô tự tính: mã sản phẩm của danh mục và của chi tiết dự án là chuỗi `project-<id>` — so với vàng mẫu, đổi cách tính phải đỏ kèm tên trường
      if (it.kind === "project_catalog" || it.meta?.state === "detail") {
        const vangPc = (mau.vangThu["S08 danh mục"] ?? {})["project_catalog.meta.productCode"];
        assert.ok(vangPc !== undefined, "mẫu s08@4 thiếu ô vàng project_catalog.meta.productCode");
        assert.equal(String(it.meta?.productCode), vangPc, `ô vàng productCode lệch: bản thu ${it.meta?.productCode} · mẫu ${vangPc}`);
      }
    }
  } finally {
    globalThis.fetch = fetchGoc;
    for (const [k, v] of Object.entries(luu)) {
      const ten = { base: "S08_API_BASE", projects: "S08_PROJECTS", u: "S08_EP_UNITS", c: "S08_EP_CATALOG", d: "S08_EP_DETAIL" }[k as keyof typeof luu]!;
      if (v === undefined) delete process.env[ten]; else process.env[ten] = v;
    }
    await rm(gocOut, { recursive: true, force: true });
  }
});

// ============================ S09 quỹ căn ============================

test("bên thu · S09 quỹ căn", async () => {
  const mau = docMau("s09-danh-ba", 16);
  const mauIt = mau.banThu.find((b) => b.ten === "quy-can-ban-that")!.items[0]!;
  const goc = await mkdtemp(join(tmpdir(), "hop-dong-s09-"));
  const tsv = join(goc, "du-an.tsv");
  writeFileSync(tsv, "ma\tten-du-an\n900001\tmau-du-an\n", "utf8");
  // thân từ mẫu: nguyên {code,data,meta} của item mẫu; ghi đè meta.total = số căn trong thân
  // để vòng dừng đúng sau trang 0 (giá trị thân giả của ca — không nằm trong bộ mẫu)
  const soCan = ((mauIt.payload.data as unknown[]) ?? []).length;
  const than = {
    ...(mauIt.payload as Record<string, unknown>),
    meta: { ...((mauIt.payload as Record<string, unknown>).meta as Record<string, unknown>), total: soCan },
  };
  const fetchGoc = globalThis.fetch;
  const thanDaGoi: string[] = [];
  globalThis.fetch = (async (url: string | URL | Request, khoiTao?: RequestInit) => {
    thanDaGoi.push(String(url));
    assert.ok(String(url).includes("page=0"), "bộ thu đánh trang từ 0");
    return new Response(JSON.stringify(than), { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  const luu = { b: process.env.S09_CHANNEL_BASE, t: process.env.S09_QUY_CAN_DU_AN, e: process.env.S09_EP_INVENTORIES, m: process.env.S09_EP_BODY_MAU };
  const gocOut = await mkdtemp(join(tmpdir(), "hop-dong-s09-"));
  try {
    process.env.S09_CHANNEL_BASE = "http://testbase";
    process.env.S09_QUY_CAN_DU_AN = tsv;
    process.env.S09_EP_INVENTORIES = "/inventories-gia";
    process.env.S09_EP_BODY_MAU = '{"du_an_id":<id>}';
    const { items } = await s09QuyCan.collect({
      city: { id: "vn", name: "VN", country: "vn", center: [0, 0] },
      checkpoint: { get: () => undefined, set: () => {}, save: async () => {} },
      rateLimit: { take: async () => {} },
      log: () => {},
      paths: { snapshotRoot: gocOut, stateDir: gocOut },
    } as never);
    assert.equal(items.length, 1, `một dự án đủ căn → một item quy-can (đếm được ${items.length})`);
    const { kq, items: docItems } = await ghiRoiKiem({
      goc: gocOut, city: "vn", nguon: "s09-danh-ba", version: 16,
      items: items as never, bangTen: new Map([["s09-danh-ba", "S09"]]),
    });
    assert.equal(kq.trangThai, "dat", kq.stdout);
    const it = (docItems as Array<{ meta: Record<string, unknown>; payload: Record<string, unknown> }>)[0]!;
    soKhoa(it.meta, mauIt.meta, "meta quỹ căn");
    soKhoa(it.payload, mauIt.payload, "payload tầng một quỹ căn");
    // ô tự tính: soCanNhan đếm từ thân nguồn — so với vàng mẫu; dot-bien cộng 1 phải đỏ kèm tên trường
    const vangSoCan = (mau.vangThu["S09 quỹ căn"] ?? {})["quy-can.meta.soCanNhan"];
    assert.ok(vangSoCan !== undefined, "mẫu s09@16 thiếu ô vàng quy-can.meta.soCanNhan");
    assert.equal(it.meta.soCanNhan, vangSoCan, `ô vàng soCanNhan lệch: bản thu ${it.meta.soCanNhan} · mẫu ${vangSoCan}`);
    assert.equal(it.meta.soCanNhan, soCan, "soCanNhan phải bằng số căn của thân nguồn giả");
    assert.ok(it.payload.meta && typeof it.payload.meta === "object", "payload.meta phải còn nguyên khối của nguồn");
  } finally {
    globalThis.fetch = fetchGoc;
    for (const [k, v] of Object.entries(luu)) {
      const ten = { b: "S09_CHANNEL_BASE", t: "S09_QUY_CAN_DU_AN", e: "S09_EP_INVENTORIES", m: "S09_EP_BODY_MAU" }[k as keyof typeof luu]!;
      if (v === undefined) delete process.env[ten]; else process.env[ten] = v;
    }
    await rm(goc, { recursive: true, force: true });
    await rm(gocOut, { recursive: true, force: true });
  }
});

// ============================ S10 bảng hàng ============================

/** ego-gia: lệnh thay ego-browser — chạy script trong (stdin) với taskSpace giả; callback
 *  evaluate dựng danh sách trả giá trị ca nêu; callback chạy thật được bọc fetch về nguồn
 *  giả local (AbortSignal và document.cookie giữ nguyên hành vi). */
async function ghiEgoGia(thu: string): Promise<string> {
  const gia = join(thu, "ego-gia.mjs");
  await writeFile(gia, `#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const GOC = process.env.__EGO_GOC ?? "";
const src = readFileSync(0, "utf8");
const tep = join(mkdtempSync(join(tmpdir(), "ego-gia-run-")), "trong.mjs");
writeFileSync(tep, src);
const page = {
  goto: async () => ({}),
  waitForLoadState: async () => {},
  url: () => GOC + "/",
  fetch: async (duong, khoiTao) => {
    const r = await fetch(GOC + duong, khoiTao);
    return { status: r.status, body: await r.text() };
  },
  evaluate: async (fn, arg) => {
    const chu = String(fn);
    if (chu.includes("querySelectorAll")) return JSON.parse(process.env.__EGO_GIA_DU_AN ?? "[]");
    if (chu.includes("Đăng xuất")) return true;
    const fetchGoc = globalThis.fetch;
    const docGoc = globalThis.document;
    globalThis.fetch = (duong2, khoiTao2) => fetchGoc(GOC + duong2, khoiTao2);
    globalThis.document = { cookie: process.env.__EGO_GIA_COOKIE ?? "" };
    try { return await fn(arg); } finally {
      globalThis.fetch = fetchGoc;
      if (docGoc === undefined) delete globalThis.document; else globalThis.document = docGoc;
    }
  },
};
globalThis.taskSpace = async () => ({ page: () => page, finish: async () => {} });
await import("file://" + tep);
`, { mode: 0o755 });
  await chmod(gia, 0o755);
  return gia;
}

/** Nguồn giả local cho S10/S16 — PROCESS RIÊNG (bộ ghi gọi bộ thu trong bằng spawnSync,
 *  chặn event-loop process test; server cùng process không bao giờ trả lời được → treo).
 *  Quy tắc phản hồi truyền qua tệp: khớp đường chứa `khop` trả `than`; khớp có
 *  `theoThan` tra `duCua[giá-trị-trường-của-thân-POST]`. */
async function moNguonGia(thu: string, phuHoi: {
  chinh?: Record<string, unknown>;
  khop?: Array<{ khop: string; than?: unknown; theoThan?: string; duCua?: Record<string, unknown> }>;
}): Promise<{ goc: string; dong: () => void }> {
  const tepPhuHoi = join(thu, "nguon-gia-phu-hoi.json");
  writeFileSync(tepPhuHoi, JSON.stringify(phuHoi));
  const tepMay = join(thu, "nguon-gia.mjs");
  writeFileSync(tepMay, `import { createServer } from "node:http";
import { readFileSync } from "node:fs";
const phuHoi = JSON.parse(readFileSync(process.argv[2], "utf8"));
const may = createServer((req, res) => {
  let chu = "";
  req.on("data", (c) => { chu += c.toString("utf8"); });
  req.on("end", () => {
    const u = String(req.url);
    let than = phuHoi.chinh?.[u];
    if (than === undefined) {
      for (const q of phuHoi.khop ?? []) {
        if (!u.includes(q.khop)) continue;
        if (q.theoThan && q.duCua) {
          let khoa = null;
          try { khoa = (JSON.parse(chu || "{}") ?? {})[q.theoThan] ?? null; } catch {}
          than = (khoa !== null && khoa !== undefined) ? (q.duCua[String(khoa)] ?? q.than ?? {}) : (q.than ?? {});
        } else than = q.than;
        break;
      }
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(than ?? {}));
  });
});
may.listen(0, "127.0.0.1", () => console.log("PORT=" + may.address().port));
`, { mode: 0o755 });
  const { spawn } = await import("node:child_process");
  const tre = spawn(process.execPath, [tepMay, tepPhuHoi], { stdio: ["ignore", "pipe", "inherit"] });
  const goc = await new Promise<string>((xong, loi) => {
    let boDem = "";
    tre.stdout!.on("data", (m: Buffer) => {
      boDem += m.toString("utf8");
      const mm = /PORT=(\d+)/.exec(boDem);
      if (mm) xong(`http://127.0.0.1:${mm[1]}`);
    });
    tre.on("exit", (ma) => loi(new Error(`nguồn giả thoát sớm (mã ${ma})`)));
    setTimeout(() => loi(new Error("nguồn giả không mở được cổng sau 5s")), 5000);
  });
  return { goc, dong: () => { try { tre.kill(); } catch { /* đã chết */ } } };
}

test("bên thu · S10 bảng hàng", async () => {
  const mau = docMau("s10-bang-hang", 4);
  const ban = mau.banThu.find((b) => b.ten === "stock_table-ban-that")!;
  const mauIt = ban.items[0]!;
  const thu = await mkdtemp(join(tmpdir(), "hop-dong-s10-"));
  const ego = await ghiEgoGia(thu);
  // nguồn giả process riêng trả đúng thân bảng hàng của mẫu — số p_row trong html quyết định meta.rows
  const { goc, dong } = await moNguonGia(thu, { khop: [{ khop: "load_stock", than: mauIt.payload }] });
  const luu = { base: process.env.S10_BANG_HANG_BASE, ego: process.env.S10_EGO_CMD, han: process.env.S10_TIMEOUT_MS, gioiHan: process.env.S10_GIOI_HAN };
  const gocOut = await mkdtemp(join(tmpdir(), "hop-dong-s10-"));
  const an = console.log;
  console.log = () => {};
  try {
    process.env.S10_BANG_HANG_BASE = goc;
    process.env.S10_EGO_CMD = ego;
    process.env.S10_TIMEOUT_MS = "120000";
    process.env.S10_GIOI_HAN = "1";
    process.env.__EGO_GOC = goc;
    process.env.__EGO_GIA_DU_AN = JSON.stringify([{ id: "900101", t: "mau-du-an" }]);
    const { items } = await s10BangHang.collect({
      city: { id: "vn", name: "VN", country: "vn", center: [0, 0] },
      checkpoint: { get: () => undefined, set: () => {}, save: async () => {} },
      rateLimit: { take: async () => {} },
      log: () => {},
      paths: { snapshotRoot: gocOut, stateDir: thu },
    } as never);
    assert.equal(items.length, 2, `hai loại khối → hai item bảng hàng (đếm được ${items.length})`);
    const { kq, items: docItems } = await ghiRoiKiem({
      goc: gocOut, city: "vn", nguon: "s10-bang-hang", version: 4,
      items: items as never, bangTen: new Map([["s10-bang-hang", "S10"]]),
    });
    assert.equal(kq.trangThai, "dat", kq.stdout);
    const it0 = (docItems as Array<{ meta: Record<string, unknown>; payload: Record<string, unknown> }>)[0]!;
    soKhoa(it0.meta, mauIt.meta, "meta bảng hàng");
    soKhoa(it0.payload, mauIt.payload, "payload tầng một bảng hàng");
    // ô vàng vangThu["bang-hang-s10"]: meta.rows đếm từ html — dot-bien cộng 1 phải đỏ kèm «rows»
    const vang = mau.vangThu["S10 bảng hàng"] ?? {};
    assert.ok("stock_table.meta.rows" in vang, "mẫu phải có ô vàng meta.rows");
    assert.equal(it0.meta.rows, vang["stock_table.meta.rows"], "ô vàng meta.rows lệch số hàng đếm từ html");
  } finally {
    console.log = an;
    for (const [k, v] of Object.entries(luu)) {
      const ten = { base: "S10_BANG_HANG_BASE", ego: "S10_EGO_CMD", han: "S10_TIMEOUT_MS", gioiHan: "S10_GIOI_HAN" }[k as keyof typeof luu]!;
      if (v === undefined) delete process.env[ten]; else process.env[ten] = v;
    }
    delete process.env.__EGO_GOC;
    delete process.env.__EGO_GIA_DU_AN;
    dong();
    await rm(thu, { recursive: true, force: true });
    await rm(gocOut, { recursive: true, force: true });
  }
});

// ============================ S16 thuộc tính ============================

test("bên thu · S16 thuộc tính", async () => {
  const mau = docMau("s16-thuoc-tinh", 14);
  const ban = mau.banThu[0]!;
  const thu = await mkdtemp(join(tmpdir(), "hop-dong-s16-"));
  const ego = await ghiEgoGia(thu);
  // state S16 tạm: hai mã hợp lệ của một (dự án, khu) — đúng hai căn của mẫu
  const duAn = "mau-900";
  const khu = String(ban.items[0]!.meta.khu);
  const dCua = (it: { payload: Record<string, unknown> }): Record<string, unknown> => {
    // data chuẩn bị: nguyên khối mẫu TRỪ bốn khóa bộ thu tự dựng (khu, unit, _ht, _pt);
    // mẫu điền tay có ô null ở các trường tiền/ngày — nguồn giả trả số (tập đóng) vì
    // bảng hợp đồng hiện hành khai number, không nới kiểu trong ca (B.4: null thật thì báo P1)
    const { khu: _k, unit: _u, _ht: _h, _pt: _p, ...d } = it.payload;
    for (const k of ["purchaseDate", "purchasePrice", "investmentCapital", "initialInvestmentCost"])
      if (d[k] === null) d[k] = 900021;
    return d;
  };
  const theoUnit = new Map<string, Record<string, unknown>>(ban.items.map((it) => [String(it.payload.unitNumber), dCua(it)]));
  writeFileSync(join(thu, "ma-kich-ket-qua.jsonl"),
    [...theoUnit.keys()].map((u) => JSON.stringify({ k: `${duAn}|${u}`, hopLe: true })).join("\n") + "\n", "utf8");
  writeFileSync(join(thu, "todo-9-du-an.json"), JSON.stringify({
    todo: { [duAn]: [...theoUnit.keys()].map((u) => ({ unit: u, khuAlias: khu, tower: String(ban.items.find((it) => it.payload.unitNumber === u)!.payload.tower), proj: duAn })) },
  }), "utf8");
  writeFileSync(join(thu, "da-lap-db.jsonl"), "", "utf8");
  // nguồn giả process riêng: phiên OK; aggregate hai loại hình; prepare trả đúng khối của căn theo unitNumber
  // prepare của nguồn trả envelope {data: <khối căn>} — script đòi j2.data
  const duCua: Record<string, unknown> = {};
  for (const it of ban.items) duCua[String(it.payload.unitNumber)] = { data: dCua(it) };
  const { goc, dong } = await moNguonGia(thu, {
    khop: [
      { khop: "/users/me", than: { code: 0 } },
      { khop: "aggregate-fields", than: { data: { heightType: [{ value: "HIGH_RISE" }], propertyType: [{ value: "APARTMENT" }] } } },
      { khop: "property-prepare", theoThan: "unitNumber", duCua },
    ],
  });
  const luu = { thu: process.env.S16_THU_MUC, base: process.env.S16_BASE, ck: process.env.S16_COOKIE_NAME, tuoi: process.env.S16_KHOA_TUOI_PHUT, ego: process.env.S16_EGO_CMD };
  const gocOut = await mkdtemp(join(tmpdir(), "hop-dong-s16-"));
  const an = console.log;
  console.log = () => {};
  try {
    process.env.S16_THU_MUC = thu;
    process.env.S16_BASE = goc;
    process.env.S16_COOKIE_NAME = "ck-gia";
    process.env.S16_KHOA_TUOI_PHUT = "190";
    process.env.S16_EGO_CMD = ego;
    process.env.__EGO_GOC = goc;
    process.env.__EGO_GIA_COOKIE = "ck-gia=token-gia";
    const { items } = await s16ThuocTinh.collect({
      city: { id: "vn", name: "VN", country: "vn", center: [0, 0] },
      checkpoint: { get: () => undefined, set: () => {}, save: async () => {} },
      rateLimit: { take: async () => {} },
      log: () => {},
      paths: { snapshotRoot: gocOut, stateDir: thu },
    } as never);
    assert.equal(items.length, 2, `hai mã hợp lệ → hai item thuộc tính (đếm được ${items.length})`);
    const { kq, items: docItems } = await ghiRoiKiem({
      goc: gocOut, city: "vn", nguon: "s16-thuoc-tinh", version: 14,
      items: items as never, bangTen: new Map([["s16-thuoc-tinh", "S16"]]),
    });
    assert.equal(kq.trangThai, "dat", kq.stdout);
    const itemsThu = docItems as Array<{ source?: string; meta: Record<string, unknown>; payload: Record<string, unknown> }>;
    for (const [viTri, mauIt] of ban.items.entries()) {
      soKhoa(itemsThu[viTri]!.meta, mauIt.meta, `meta thuộc tính item${viTri}`);
      soKhoa(itemsThu[viTri]!.payload, mauIt.payload, `payload tầng một thuộc tính item${viTri}`);
    }
    // ô vàng «import-s16-chi-tiet»: giá trị bộ thu tự tính so với vàng ghi trong mẫu
    const vang = mau.vangThu["S16 thuộc tính"] ?? {};
    assert.equal(itemsThu[0]!.payload.areaUsing, vang["mngt-can-chi-tiet.0.payload.areaUsing"], "ô vàng areaUsing item0 lệch");
    assert.equal(itemsThu[0]!.payload.salePrice, vang["mngt-can-chi-tiet.0.payload.salePrice"], "ô vàng salePrice item0 lệch");
    assert.equal(itemsThu[1]!.payload.unitNumber, vang["mngt-can-chi-tiet.1.payload.unitNumber"], "ô vàng unitNumber item1 lệch");
  } finally {
    console.log = an;
    for (const [k, v] of Object.entries(luu)) {
      const ten = { thu: "S16_THU_MUC", base: "S16_BASE", ck: "S16_COOKIE_NAME", tuoi: "S16_KHOA_TUOI_PHUT", ego: "S16_EGO_CMD" }[k as keyof typeof luu]!;
      if (v === undefined) delete process.env[ten]; else process.env[ten] = v;
    }
    delete process.env.__EGO_GOC;
    delete process.env.__EGO_GIA_COOKIE;
    dong();
    await rm(thu, { recursive: true, force: true });
    await rm(gocOut, { recursive: true, force: true });
  }
});
