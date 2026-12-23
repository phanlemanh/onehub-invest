// contract.test.mjs — BT3 ca trên BẢN THU GIẢ (không kho, không sổ, không DB).
// Chạy trong npm test — CI chứng được mà không cần kho máy thu.
// Ca kho thật ở contract-kho.test.mjs (npm run kiem-kho).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync, rmSync, chmodSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { HOP_DONG, khopKind } from "./hop-dong.mjs";
import { kiemSnapshot } from "./kiem.mjs";

// 2012-4 lần 7 (5): tệp này CHỈ chạy trên bản thu GIẢ — không kho, không sổ, không DB.
const bam = (buf) => createHash("sha256").update(buf).digest("hex");

// ---- (0) khuôn hợp đồng tự nhất quán ----

test("(0) khuôn hợp đồng tự nhất quán: meta khai đủ, kinds khai đúng khuôn", () => {
  for (const [nguon, k] of Object.entries(HOP_DONG.nguon)) {
    assert.ok(Array.isArray(k.schemaVersions) && k.schemaVersions.length > 0
      && k.schemaVersions.every((v) => Number.isInteger(v) && v > 0), `${nguon}: schemaVersions phải là mảng số dương`);
    const ks = k.kinds;
    if (Array.isArray(ks)) assert.ok(ks.length > 0, `${nguon}: phải khai ít nhất một kind`);
    else assert.ok(Array.isArray(ks?.chua) && ks.chua.length > 0, `${nguon}: kinds phải là mảng hoặc khai chứa`);
    // metaBatBuoc rỗng toàn nguồn = meta tuỳ chọn; khai "*" áp mọi kind (S02);
    // khai theo kind thì kind nào trong kinds phải có bộ khai tương ứng
    const metaTheoKind = Object.keys(k.metaBatBuoc ?? {}).length > 0;
    if (metaTheoKind && Array.isArray(ks))
      for (const kind of ks)
        assert.ok(k.metaBatBuoc[kind] !== undefined, `${nguon}: kind '${kind}' thiếu khai metaBatBuoc`);
  }
  // 2012-4 lần 5 (3): khuôn chứa của S02 — đúng nghĩa contains, chặt phần sau mẫu
  const khop02 = khopKind(HOP_DONG.nguon["S02"], "x-v2-loai");
  assert.equal(khop02, true, "kind chứa v2- và còn loại sau mẫu phải khớp");
  assert.equal(khopKind(HOP_DONG.nguon["S02"], "x-v2-"), false, "chuỗi kết thúc ngay sau v2- phải từ chối");
  assert.equal(khopKind(HOP_DONG.nguon["S02"], "khong-co-mau"), false, "kind không chứa mẫu phải từ chối");
});

// ---- (3) cấy lỗi vào bản chép fixture — bộ kiểm từ chối kèm tên trường ----

// 2012-4 lần 6 (5): bộ bản thu GIẢ nhỏ trong thư mục tạm (không chữ thật, chỉ
// mã S0x) — ca cấy lỗi luôn chạy kể cả khi không có kho (CI chứng được)
function dungFixtureS10() {
  const goc = join(tmpdir(), `bt3-gia-${Math.random().toString(36).slice(2)}`);
  const tam = join(goc, "vn__s10-bang-hang__gia-a");
  mkdirSync(tam, { recursive: true });
  const items = [{
    source: "s10-bang-hang", sourceId: "ma-gia-1", kind: "stock_table",
    fetchedAt: "2026-12-21T12:00:00.000Z", payload: { html: "<tr>", order_by: null, total_record: 1, html_options_TCBG: "" },
    meta: { request: { q: 1 }, endpoint: "/duong-dan-gia", rows: 1, projectLabel: "du-an-gia" },
  }];
  const zip = gzipSync(Buffer.from(JSON.stringify(items)));
  const m = {
    snapshotId: "vn__s10-bang-hang__gia-a", city: "vn", source: "s10-bang-hang",
    startedAt: "2026-12-21T11:59:00.000Z", finishedAt: "2026-12-21T12:00:00.000Z",
    schemaVersion: 4, counts: { items: 1 }, coverage: {},
    files: [{ name: "items-0001.json.gz", sha256: bam(zip), bytes: zip.length }],
  };
  writeFileSync(join(tam, "items-0001.json.gz"), zip);
  writeFileSync(join(tam, "manifest.json"), JSON.stringify(m));
  const don = () => rmSync(goc, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  return { tam, don, m, items, tepTen: "items-0001.json.gz" };
}

const CAC_CA = [
  ["thiếu trường bắt buộc 'sourceId' trên item đầu", (m, items) => {
    const i = structuredClone(items); delete i[0].sourceId; return { m, i };
  }, (out) => out.includes("'sourceId'")],
  ["sai kiểu: fetchedAt không phải ISO", (m, items) => {
    const i = structuredClone(items); i[0].fetchedAt = "khong-phai-iso"; return { m, i };
  }, (out) => out.includes("'fetchedAt'")],
  ["schemaVersion lạ 99 (ngoài bảng hợp lệ)", (m, items) => {
    const mm = structuredClone(m); mm.schemaVersion = 99; return { m: mm, i: items };
  }, (out) => out.includes("schemaVersion")],
  ["sha lệch: đổi bytes items không cập nhật checksum", (m, items) => {
    const i = structuredClone(items); i[0].meta.rows = 999; return { m, i, giuSha: true };
  }, (out) => out.includes("checksum")],
];

for (const [tenCa, sua, kyVong] of CAC_CA) {
  test(`(3) cấy lỗi trên bản thu giả: ${tenCa} → bộ kiểm từ chối kèm tên trường (đỏ trước xanh sau)`, () => {
    const fx = dungFixtureS10();
    const { tam, don } = { tam: fx.tam, don: fx.don };
    try {
      // bản giả nguyên bản phải ĐẠT (đỏ trước xanh sau)
      const kqGoc = kiemSnapshot(fx.tam, null);
      assert.equal(kqGoc.thoat, 0, `bản giả nguyên bản phải đạt:\n${kqGoc.stdout.slice(0, 400)}`);
      const { m, i, giuSha } = sua(fx.m, fx.items, fx.tepTen);
      const zip = gzipSync(Buffer.from(JSON.stringify(i)));
      const f = m.files.find((x) => x.name === fx.tepTen);
      // giuSha: ghi bytes mới nhưng GIỮ checksum cũ — checksum phải sai
      f.sha256 = giuSha ? m.files.find((x) => x.name === fx.tepTen).sha256 : bam(zip);
      f.bytes = zip.length;
      writeFileSync(join(tam, fx.tepTen), zip);
      writeFileSync(join(tam, "manifest.json"), JSON.stringify(m));
      const kq = kiemSnapshot(tam, null);
      assert.notEqual(kq.thoat, 0, `lỗi đã cấy phải bị từ chối:\n${kq.stdout.slice(0, 400)}`);
      assert.ok(kyVong(kq.stdout), `phải gọi đúng tên trường:\n${kq.stdout.slice(0, 400)}`);
    } finally { don(); }
  });
}


// ---- (4) 2012-4 lần 7 (2): thắt bốn chỗ hỏng-mà-vẫn-ĐẠT — mỗi chỗ một ca đỏ ----
// (chỉnh manifest/items trên bản giả, chạy lại bộ kiểm, đòi từ chối kèm tên trường)

test("(4a) counts.items khai sai số item thật → từ chối gọi counts.items", () => {
  const fx = dungFixtureS10();
  try {
    const m = { ...fx.m, counts: { items: 2 } }; // khai 2, tệp thật 1 item
    writeFileSync(join(fx.tam, "manifest.json"), JSON.stringify(m));
    const kq = kiemSnapshot(fx.tam, null);
    assert.notEqual(kq.thoat, 0, "counts.items sai số phải từ chối");
    assert.ok(kq.stdout.includes("counts"), `phải gọi counts.items:\n${kq.stdout.slice(0, 300)}`);
  } finally { fx.don(); }
});

test("(4b) bytes khai sai kích thước tệp thật → từ chối gọi bytes", () => {
  const fx = dungFixtureS10();
  try {
    const m = structuredClone(fx.m);
    m.files[0].bytes = m.files[0].bytes + 7; // sai số bytes
    writeFileSync(join(fx.tam, "manifest.json"), JSON.stringify(m));
    const kq = kiemSnapshot(fx.tam, null);
    assert.notEqual(kq.thoat, 0, "bytes sai phải từ chối");
    assert.ok(kq.stdout.includes("bytes"), `phải gọi bytes:\n${kq.stdout.slice(0, 300)}`);
  } finally { fx.don(); }
});

test("(4c) snapshotId khác tên thư mục → từ chối gọi snapshotId", () => {
  const fx = dungFixtureS10();
  try {
    const m = { ...fx.m, snapshotId: "vn__s10-bang-hang__ten-khac" };
    writeFileSync(join(fx.tam, "manifest.json"), JSON.stringify(m));
    const kq = kiemSnapshot(fx.tam, null);
    assert.notEqual(kq.thoat, 0, "snapshotId lệch tên thư mục phải từ chối");
    assert.ok(kq.stdout.includes("snapshotId"), `phải gọi snapshotId:\n${kq.stdout.slice(0, 300)}`);
  } finally { fx.don(); }
});

test("(4d) sourceId rỗng → từ chối gọi sourceId", () => {
  const fx = dungFixtureS10();
  try {
    const items = structuredClone(fx.items);
    items[0].sourceId = "";
    const zip = gzipSync(Buffer.from(JSON.stringify(items)));
    const m = structuredClone(fx.m);
    m.files[0].sha256 = bam(zip); m.files[0].bytes = zip.length;
    writeFileSync(join(fx.tam, fx.tepTen), zip);
    writeFileSync(join(fx.tam, "manifest.json"), JSON.stringify(m));
    const kq = kiemSnapshot(fx.tam, null);
    assert.notEqual(kq.thoat, 0, "sourceId rỗng phải từ chối");
    assert.ok(kq.stdout.includes("sourceId"), `phải gọi sourceId:\n${kq.stdout.slice(0, 300)}`);
  } finally { fx.don(); }
});

// ---- (5) meta là đối tượng bắt buộc của mọi bản ghi: null hay thiếu trường đều đỏ ----
// Quét trọn kho máy thu 22/12: 0 bản ghi nào mang meta null, nên null là mất dữ liệu.

test("(5a) item meta null → từ chối gọi tên meta", () => {
  const fx = dungFixtureS10();
  try {
    const items = structuredClone(fx.items);
    items[0].meta = null;
    const zip = gzipSync(Buffer.from(JSON.stringify(items)));
    const m = structuredClone(fx.m);
    m.files[0].sha256 = bam(zip); m.files[0].bytes = zip.length;
    writeFileSync(join(fx.tam, fx.tepTen), zip);
    writeFileSync(join(fx.tam, "manifest.json"), JSON.stringify(m));
    const kq = kiemSnapshot(fx.tam, null);
    assert.equal(kq.thoat, 1, `meta null phải từ chối:\n${kq.stdout.slice(0, 300)}`);
    assert.ok(kq.stdout.includes("'meta'"), `phải gọi tên 'meta':\n${kq.stdout.slice(0, 300)}`);
  } finally { fx.don(); }
});

test("(5b) đối chứng đỏ: meta thiếu trường (không null) → từ chối", () => {
  const fx = dungFixtureS10();
  try {
    const items = structuredClone(fx.items);
    delete items[0].meta.rows;
    const zip = gzipSync(Buffer.from(JSON.stringify(items)));
    const m = structuredClone(fx.m);
    m.files[0].sha256 = bam(zip); m.files[0].bytes = zip.length;
    writeFileSync(join(fx.tam, fx.tepTen), zip);
    writeFileSync(join(fx.tam, "manifest.json"), JSON.stringify(m));
    const kq = kiemSnapshot(fx.tam, null);
    assert.notEqual(kq.thoat, 0, "meta thiếu trường phải từ chối");
    assert.ok(kq.stdout.includes("'rows'"), `phải gọi 'rows':\n${kq.stdout.slice(0, 300)}`);
  } finally { fx.don(); }
});

// ---- (6) item null / tệp không phải mảng → HỎNG kèm lệch, không ném ----

test("(6a) tệp items là JSON không phải mảng bản ghi → HỎNG kèm lệch", () => {
  const fx = dungFixtureS10();
  try {
    const zip = gzipSync(Buffer.from(JSON.stringify({ khong: "mang" })));
    const m = structuredClone(fx.m);
    m.files[0].sha256 = bam(zip); m.files[0].bytes = zip.length;
    writeFileSync(join(fx.tam, fx.tepTen), zip);
    writeFileSync(join(fx.tam, "manifest.json"), JSON.stringify(m));
    const kq = kiemSnapshot(fx.tam, null);
    assert.notEqual(kq.thoat, 0, "tệp không phải mảng phải HỎNG");
    assert.ok(kq.stdout.includes("không phải mảng"), `phải in lệch khuôn tệp:\n${kq.stdout.slice(0, 300)}`);
  } finally { fx.don(); }
});

test("(6b) item là null → HỎNG kèm lệch, không ném", () => {
  const fx = dungFixtureS10();
  try {
    const zip = gzipSync(Buffer.from(JSON.stringify([null])));
    const m = structuredClone(fx.m);
    m.files[0].sha256 = bam(zip); m.files[0].bytes = zip.length;
    writeFileSync(join(fx.tam, fx.tepTen), zip);
    writeFileSync(join(fx.tam, "manifest.json"), JSON.stringify(m));
    const kq = kiemSnapshot(fx.tam, null);
    assert.notEqual(kq.thoat, 0, "item null phải HỎNG");
    assert.ok(kq.stdout.includes("null"), `phải in lệch item null:\n${kq.stdout.slice(0, 300)}`);
  } finally { fx.don(); }
});

test("(6c) manifest.json không đọc được JSON → HỎNG kèm lệch, không ném", () => {
  const fx = dungFixtureS10();
  try {
    writeFileSync(join(fx.tam, "manifest.json"), '{"snapshotId": "vn__s10');
    const kq = kiemSnapshot(fx.tam, null);
    assert.equal(kq.trangThai, "hong");
    assert.equal(kq.thoat, 1);
    assert.ok(kq.stdout.includes("LỆCH manifest: không đọc được JSON"), kq.stdout);
  } finally { fx.don(); }
});

test("(6d) manifest.files không phải mảng, hay có dòng null → HỎNG kèm lệch, không ném", () => {
  for (const files of [{}, [null]]) {
    const fx = dungFixtureS10();
    try {
      writeFileSync(join(fx.tam, "manifest.json"), JSON.stringify({ ...fx.m, files }));
      const kq = kiemSnapshot(fx.tam, null);
      assert.equal(kq.thoat, 1);
      assert.match(kq.stdout, /LỆCH manifest.*files/);
    } finally { fx.don(); }
  }
});

// ---- (7) CLI mất sổ truyền NULL → lý do đúng «không nối được sổ nguồn» ----

function dungFixtureS01Gia() {
  const goc = join(tmpdir(), `bt3-gia-s01-${Math.random().toString(36).slice(2)}`);
  const tam = join(goc, "hanoi__bo-thu-gia-s01__gia-b");
  mkdirSync(tam, { recursive: true });
  const items = [{
    source: "bo-thu-gia-s01", sourceId: "ma-gia-2", kind: "listing",
    fetchedAt: "2026-12-21T12:00:00.000Z",
    payload: { calendar: {}, deferredState: {}, pdpSections: {}, url: "u", pdpBookIt: null },
    meta: { discoverySnapshot: "d", hasCalendar: true, hasPdp: true, hasPrice: true, hasState: true },
  }];
  const zip = gzipSync(Buffer.from(JSON.stringify(items)));
  const m = {
    snapshotId: "hanoi__bo-thu-gia-s01__gia-b", city: "hanoi", source: "bo-thu-gia-s01",
    startedAt: "2026-12-21T11:59:00.000Z", finishedAt: "2026-12-21T12:00:00.000Z",
    schemaVersion: 17, counts: { items: 1 }, coverage: {},
    files: [{ name: "items-0001.json.gz", sha256: bam(zip), bytes: zip.length }],
  };
  writeFileSync(join(tam, "items-0001.json.gz"), zip);
  writeFileSync(join(tam, "manifest.json"), JSON.stringify(m));
  const don = () => rmSync(goc, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  return { tam, don, m, items, tepTen: "items-0001.json.gz" };
}

test("(7a) mất sổ truyền null → lý do đúng «không nối được sổ nguồn» (không phải «ngoài sổ»)", () => {
  const fx = dungFixtureS01Gia();
  try {
    const bangTenNull = null; // CLI truyền null khi không nối được sổ
    const kq = kiemSnapshot(fx.tam, bangTenNull);
    assert.equal(kq.thoat, 0, "mất sổ vẫn thoát 0");
    assert.equal(kq.trangThai, "bo-qua", "trạng thái bỏ qua");
    assert.ok(kq.stdout.includes("không nối được sổ nguồn"), `lý do phải đúng:\n${kq.stdout.slice(0, 300)}`);
    // đối chứng: truyền Map rỗng thì lý do là «ngoài sổ nguồn» — hai lý do phải tách bạch
    const kq2 = kiemSnapshot(fx.tam, new Map());
    assert.ok(kq2.stdout.includes("ngoài sổ nguồn"), `Map rỗng phải ra lý do ngoài sổ:\n${kq2.stdout.slice(0, 300)}`);
  } finally { fx.don(); }
});

// ---- (8) S01 version 17: payload như v4 cộng khoá phụ — hai hình (giá trị / null) ----

test("(8a) bản giả S01 v17 khoá phụ có giá trị → ĐẠT", () => {
  const fx = dungFixtureS01Gia();
  try {
    const items = structuredClone(fx.items);
    items[0].payload.pdpBookIt = { gia: 1 }; // hình có giá trị ((8b) là hình null)
    const zip = gzipSync(Buffer.from(JSON.stringify(items)));
    const m = structuredClone(fx.m);
    m.files[0].sha256 = bam(zip); m.files[0].bytes = zip.length;
    writeFileSync(join(fx.tam, fx.tepTen), zip);
    writeFileSync(join(fx.tam, "manifest.json"), JSON.stringify(m));
    const bangTenGia = new Map([["bo-thu-gia-s01", "S01"]]); // bảng tên giả — không DB
    const kq = kiemSnapshot(fx.tam, bangTenGia);
    assert.equal(kq.thoat, 0, `v17 hình giá trị phải ĐẠT:\n${kq.stdout.slice(0, 300)}`);
  } finally { fx.don(); }
});

test("(8b) bản giả S01 v17 khoá phụ null → vẫn ĐẠT", () => {
  const fx = dungFixtureS01Gia();
  try {
    const items = structuredClone(fx.items);
    items[0].payload.pdpBookIt = null; // mặt nhưng null
    const zip = gzipSync(Buffer.from(JSON.stringify(items)));
    const m = structuredClone(fx.m);
    m.files[0].sha256 = bam(zip); m.files[0].bytes = zip.length;
    writeFileSync(join(fx.tam, fx.tepTen), zip);
    writeFileSync(join(fx.tam, "manifest.json"), JSON.stringify(m));
    const kq = kiemSnapshot(fx.tam, new Map([["bo-thu-gia-s01", "S01"]]));
    assert.equal(kq.thoat, 0, `v17 hình null phải ĐẠT:\n${kq.stdout.slice(0, 300)}`);
  } finally { fx.don(); }
});

test("(8c) đỏ trước khai mới: v17 thiếu khoá phụ → từ chối gọi tên khoá", () => {
  const fx = dungFixtureS01Gia();
  try {
    const items = structuredClone(fx.items);
    delete items[0].payload.pdpBookIt;
    const zip = gzipSync(Buffer.from(JSON.stringify(items)));
    const m = structuredClone(fx.m);
    m.files[0].sha256 = bam(zip); m.files[0].bytes = zip.length;
    writeFileSync(join(fx.tam, fx.tepTen), zip);
    writeFileSync(join(fx.tam, "manifest.json"), JSON.stringify(m));
    const kq = kiemSnapshot(fx.tam, new Map([["bo-thu-gia-s01", "S01"]]));
    assert.notEqual(kq.thoat, 0, "v17 thiếu khoá phụ phải từ chối");
    assert.ok(kq.stdout.includes("pdpBookIt"), `phải gọi tên khoá phụ thật:\n${kq.stdout.slice(0, 300)}`);
  } finally { fx.don(); }
});

// ---- (9) 2012-4 lần 8 (B): bản ngoài khuôn khai rõ → BỎ QUA và KHÔNG kiểm item ----
function dungFixtureS02Gia() {
  const goc = join(tmpdir(), `bt3-gia-s02-${Math.random().toString(36).slice(2)}`);
  const tam = join(goc, "hanoi__bo-thu-gia-s02__gia-c");
  mkdirSync(tam, { recursive: true });
  const items = [{
    source: "bo-thu-gia-s02", sourceId: "ma-gia-3", kind: "loai-khac",
    fetchedAt: "2026-10-18T05:30:00.000Z", payload: { x: 1 }, meta: { apiPath: "/gia" },
  }];
  const zip = gzipSync(Buffer.from(JSON.stringify(items)));
  const m = {
    snapshotId: "hanoi__bo-thu-gia-s02__gia-c", city: "hanoi", source: "bo-thu-gia-s02",
    startedAt: "2026-10-18T05:29:00.000Z", finishedAt: "2026-10-18T05:30:00.000Z",
    schemaVersion: 1, counts: { items: 1 }, coverage: {},
    files: [{ name: "items-0001.json.gz", sha256: bam(zip), bytes: zip.length }],
  };
  writeFileSync(join(tam, "items-0001.json.gz"), zip);
  writeFileSync(join(tam, "manifest.json"), JSON.stringify(m));
  const don = () => rmSync(goc, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  return { tam, don };
}

test("(9a) bản ngoài khuôn khai rõ → BỎ QUA, không kiểm item (0 lệch, thoát 0)", () => {
  const fx = dungFixtureS02Gia();
  try {
    const kq = kiemSnapshot(fx.tam, new Map([["bo-thu-gia-s02", "S02"]]));
    assert.equal(kq.thoat, 0, "ngoài khuôn khai vẫn thoát 0");
    assert.equal(kq.trangThai, "bo-qua", `trạng thái phải bo-qua:\n${kq.stdout.slice(0, 300)}`);
    assert.equal(kq.stdout.split("\n").filter((d) => d.startsWith("LỆCH")).length, 0,
      `ngoài khuôn không được có LỆCH:\n${kq.stdout.slice(0, 300)}`);
    assert.ok(kq.stdout.includes("BỎ QUA (ngoài khuôn khai rõ"), `kết luận phải BỎ QUA kèm lý do:\n${kq.stdout.slice(0, 300)}`);
  } finally { fx.don(); }
});

// ---- (10) kênh số người bán S06 (schemaVersion 5): không có meta, có seller, thành phố «vn» ----
function dungFixtureS06So(sua, version = 5) {
  const goc = join(tmpdir(), `bt3-gia-s06-${Math.random().toString(36).slice(2)}`);
  const id = "vn__bo-thu-gia-s06__gia-d"; const tam = join(goc, id);
  mkdirSync(tam, { recursive: true });
  const item = {
    source: "bo-thu-gia-s06", sourceId: "ma-gia-4", kind: "ad", fetchedAt: "2026-12-22T01:00:00.000Z", payload: { list_id: "1" },
    seller: { accountRef: "S06:1", displayName: null, phone: "+84900000000", phoneStatus: "available", seenAt: "2026-12-22T01:00:00.000Z" },
  };
  sua?.(item);
  const zip = gzipSync(Buffer.from(JSON.stringify([item])));
  writeFileSync(join(tam, "items-0001.json.gz"), zip);
  writeFileSync(join(tam, "manifest.json"), JSON.stringify({
    snapshotId: id, city: "vn", source: "bo-thu-gia-s06", startedAt: "2026-12-22T01:00:00.000Z", finishedAt: "2026-12-22T01:01:00.000Z",
    schemaVersion: version, counts: { items: 1, failed: 0 }, coverage: {}, files: [{ name: "items-0001.json.gz", sha256: bam(zip), bytes: zip.length }],
  }));
  const kq = kiemSnapshot(tam, new Map([["bo-thu-gia-s06", "S06"]]));
  rmSync(goc, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  return kq;
}

test("(10a) S06 phiên bản 5: có số, và lấy số lỗi (phone null) → ĐẠT", () => {
  for (const sua of [undefined, (i) => { i.seller.phone = null; i.seller.phoneStatus = "error"; }]) {
    const kq = dungFixtureS06So(sua);
    assert.equal(kq.trangThai, "dat", kq.stdout);
  }
});

test("(10b) S06 phiên bản 5: thiếu seller, thiếu trường, số sai khuôn, trạng thái lạ → từ chối gọi tên trường", () => {
  for (const [sua, chu] of [
    [(i) => { delete i.seller; }, "'seller'"],
    [(i) => { delete i.seller.accountRef; }, "seller.accountRef"],
    [(i) => { i.seller.phone = "0900000000"; }, "seller.phone"],
    [(i) => { i.seller.phoneStatus = "co-so"; }, "seller.phoneStatus"],
    [(i) => { delete i.payload.list_id; }, "'list_id'"],
  ]) {
    const kq = dungFixtureS06So(sua);
    assert.equal(kq.thoat, 1, `${chu} phải từ chối`);
    assert.ok(kq.stdout.split("\n").some((d) => d.startsWith("LỆCH") && d.includes(chu)), `phải gọi ${chu}:\n${kq.stdout}`);
  }
});

test("(10c) phần nới của phiên bản 5 không lan sang phiên bản 1 của S06", () => {
  const kq = dungFixtureS06So(undefined, 1);
  assert.equal(kq.thoat, 1);
  assert.ok(kq.stdout.includes("'meta'") && kq.stdout.includes("city khai trong bảng"), kq.stdout);
});

// ---- (11) trường bắt buộc: không null, đúng kiểu (kiểu và quyền null khai theo số đếm trọn kho 22/12) ----
const ghiBan = (fx, items, suaM) => {
  const zip = gzipSync(Buffer.from(JSON.stringify(items)));
  const m = structuredClone(fx.m);
  m.counts.items = items.length; m.files[0].sha256 = bam(zip); m.files[0].bytes = zip.length;
  suaM?.(m);
  writeFileSync(join(fx.tam, fx.tepTen), zip);
  writeFileSync(join(fx.tam, "manifest.json"), JSON.stringify(m));
};
const tuChoi = (kq, chu) => {
  assert.equal(kq.thoat, 1, `${chu} phải từ chối:\n${kq.stdout}`);
  assert.ok(kq.stdout.split("\n").some((d) => d.startsWith("LỆCH") && d.includes(chu)), `phải gọi ${chu}:\n${kq.stdout}`);
};

test("(11a) trường payload hay meta bắt buộc mang null, sai kiểu → từ chối gọi tên; trường được phép null thì ĐẠT", () => {
  for (const [sua, chu] of [
    [(i) => { i.payload = {}; }, "'html'"],
    [(i) => { i.payload.html = null; }, "'html'"],
    [(i) => { i.payload.total_record = "9"; }, "'total_record'"],
    [(i) => { i.meta.rows = null; }, "'rows'"],
    [(i) => { i.meta.request = "chữ"; }, "'request'"],
  ]) {
    const fx = dungFixtureS10();
    try { const it = structuredClone(fx.items); sua(it[0]); ghiBan(fx, it); tuChoi(kiemSnapshot(fx.tam, null), chu); } finally { fx.don(); }
  }
  const fx = dungFixtureS10();
  try { const it = structuredClone(fx.items); it[0].payload.order_by = null; ghiBan(fx, it); assert.equal(kiemSnapshot(fx.tam, null).trangThai, "dat"); } finally { fx.don(); }
});

test("(11b) counts.items thiếu hay sai kiểu → từ chối gọi counts.items", () => {
  for (const counts of [{}, { items: "1" }, { items: null }]) {
    const fx = dungFixtureS10();
    try { ghiBan(fx, fx.items, (m) => { m.counts = counts; }); tuChoi(kiemSnapshot(fx.tam, null), "counts.items"); } finally { fx.don(); }
  }
});

// ---- (12) kênh tải bù ảnh S03 (coverage.loai): bản ghi không có kind, vẫn hợp lệ ----
function dungFixtureS03(loai, sua) {
  const goc = join(tmpdir(), `bt3-gia-s03-${Math.random().toString(36).slice(2)}`);
  const id = "hanoi__bo-thu-gia-s03__gia-e"; const tam = join(goc, id);
  mkdirSync(tam, { recursive: true });
  const item = {
    source: "bo-thu-gia-s03", sourceId: "ma-gia-5", fetchedAt: "2026-11-22T01:00:00.000Z",
    payload: { group: "g", author: "a", text: "", senderName: "n", senderId: "1", conversationId: "2", media: [], agent_id: "x" },
    meta: { mediaFiles: [] },
  };
  sua?.(item);
  const zip = gzipSync(Buffer.from(JSON.stringify([item])));
  writeFileSync(join(tam, "items-0001.json.gz"), zip);
  writeFileSync(join(tam, "manifest.json"), JSON.stringify({
    snapshotId: id, city: "hanoi", source: "bo-thu-gia-s03", startedAt: "2026-11-25T01:00:00.000Z", finishedAt: "2026-11-25T01:01:00.000Z",
    schemaVersion: 6, counts: { items: 1, failed: 0 }, coverage: loai ? { loai } : {}, files: [{ name: "items-0001.json.gz", sha256: bam(zip), bytes: zip.length }],
  }));
  const kq = kiemSnapshot(tam, new Map([["bo-thu-gia-s03", "S03"]]));
  rmSync(goc, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  return kq;
}
test("(12) S03 bản tải bù ảnh 25/11: ĐẠT; thiếu mediaFiles thì đỏ; cùng bản ghi ấy ở lượt thường thì đỏ vì thiếu kind", () => {
  const kq = dungFixtureS03("tai-bu-anh-2511");
  assert.equal(kq.trangThai, "dat", kq.stdout);
  tuChoi(dungFixtureS03("tai-bu-anh-2511", (i) => { delete i.meta.mediaFiles; }), "'mediaFiles'");
  tuChoi(dungFixtureS03(null), "'kind'");
});

// ---- (13) nguồn đã khai không thu: chỉ miễn cho bản tới ngày cuối đã khai ----
function dungNguonNgung(ten, ngay, bang, moc, duoi = "gia-f") {
  const goc = join(tmpdir(), `bt3-gia-ngung-${Math.random().toString(36).slice(2)}`);
  const id = `vn__${ten}__${duoi}`; const tam = join(goc, id);
  mkdirSync(tam, { recursive: true });
  writeFileSync(join(tam, "manifest.json"), JSON.stringify({
    snapshotId: id, city: "vn", source: ten, startedAt: ngay ? `${ngay}T00:00:00.000Z` : moc, finishedAt: ngay ? `${ngay}T00:01:00.000Z` : moc, schemaVersion: 4, counts: { items: 0 }, coverage: {}, files: [],
  }));
  const kq = kiemSnapshot(tam, new Map(bang));
  rmSync(goc, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  return kq;
}
test("(13) nguồn không thu: bản cũ BỎ QUA; bản mới hơn ngày cuối thì HỎNG gọi mã nguồn; nguồn lạ cùng mã không được miễn lây", () => {
  assert.equal(dungNguonNgung("s07-danh-muc", "2026-12-01", []).trangThai, "bo-qua");
  tuChoi(dungNguonNgung("s07-danh-muc", "2026-12-20", []), "S07");
  tuChoi(dungNguonNgung("bo-thu-gia-s05", "2026-12-20", [["bo-thu-gia-s05", "S05"]]), "S05");
  const la = dungNguonNgung("s09-kenh-moi", "2026-11-01", [["s09-kenh-moi", "S09"]]);
  assert.ok(la.stdout.includes("BỎ QUA (nguồn S09 ngoài bảng máy kiểm)"), la.stdout);
});

// ---- (14) dòng tệp trong manifest: thiếu, sai kiểu, đường tệp ra ngoài bản thu → gọi tên trường, không ném ----
test("(14) manifest.files: name, sha256, bytes thiếu hay sai kiểu, name trỏ thư mục hay ra ngoài bản thu → HỎNG gọi tên trường, không ném", () => {
  for (const [sua, chu] of [
    [(f) => { delete f.name; }, "'name'"], [(f) => { f.name = 5; }, "'name'"], [(f) => { f.name = null; }, "'name'"], [(f) => { f.name = ""; }, "'name'"],
    [(f) => { f.name = "."; }, "'name'"], [(f) => { f.name = "../manifest.json"; }, "'name'"], [(f) => { f.name = "/etc/hosts"; }, "'name'"], [(f) => { f.name = "media"; }, "'name'"],
    [(f) => { delete f.sha256; }, "'sha256'"], [(f) => { f.sha256 = 5; }, "'sha256'"], [(f) => { delete f.bytes; }, "'bytes'"], [(f) => { f.bytes = "9"; }, "'bytes'"],
  ]) {
    const fx = dungFixtureS10();
    try { mkdirSync(join(fx.tam, "media")); ghiBan(fx, fx.items, (m) => sua(m.files[0])); tuChoi(kiemSnapshot(fx.tam, null), chu); } finally { fx.don(); }
  }
  // tệp ảnh nằm trong thư mục con của bản thu là đường hợp lệ (kho thật có hơn 547.000 dòng như vậy)
  const fx = dungFixtureS10();
  try {
    mkdirSync(join(fx.tam, "media")); const anh = Buffer.from("anh"); writeFileSync(join(fx.tam, "media", "a.jpg"), anh);
    ghiBan(fx, fx.items, (m) => m.files.push({ name: "media/a.jpg", sha256: bam(anh), bytes: anh.length }));
    assert.equal(kiemSnapshot(fx.tam, null).trangThai, "dat");
  } finally { fx.don(); }
});

// ---- (15) mốc giờ ISO 8601 có Z; error là chữ; bản không có mốc giờ thì không được miễn ----
test("(15) mốc giờ không phải ISO 8601 có Z, error sai kiểu → từ chối gọi tên; nguồn không thu mà bản không có mốc giờ → HỎNG", () => {
  for (const xau of ["1", "Dec 21 2026", "hom qua 1", "2026-12-21", "2026-12-21T12:00:00+07:00", "2026-13-40T12:00:00Z"]) {
    for (const t of ["startedAt", "finishedAt"]) {
      const fx = dungFixtureS10();
      try { ghiBan(fx, fx.items, (m) => { m[t] = xau; }); tuChoi(kiemSnapshot(fx.tam, null), `'${t}'`); } finally { fx.don(); }
    }
    const fx = dungFixtureS10();
    try { const it = structuredClone(fx.items); it[0].fetchedAt = xau; ghiBan(fx, it); tuChoi(kiemSnapshot(fx.tam, null), "'fetchedAt'"); } finally { fx.don(); }
  }
  for (const g of [5, null, {}]) {
    const fx = dungFixtureS10();
    try { ghiBan(fx, fx.items, (m) => { m.error = g; }); tuChoi(kiemSnapshot(fx.tam, null), "'error'"); } finally { fx.don(); }
  }
  const fx = dungFixtureS10();
  try { ghiBan(fx, fx.items, (m) => { m.error = "đứt giữa chừng"; m.finishedAt = "2026-12-21T12:00:00Z"; }); assert.equal(kiemSnapshot(fx.tam, null).trangThai, "dat"); } finally { fx.don(); }
  for (const moc of [null, undefined, "1", "2026-12-01 lạ"]) {
    const kq = dungNguonNgung("s07-danh-muc", null, [], moc);
    tuChoi(kq, "S07"); assert.ok(kq.stdout.includes("mốc giờ"), kq.stdout);
  }
  // lượt đứt ghi null cả hai mốc (kho thật có một bản S16 như vậy): lấy ngày trong tên thư mục
  assert.equal(dungNguonNgung("s07-danh-muc", null, [], null, "2026-12-01T001036198").trangThai, "bo-qua");
  tuChoi(dungNguonNgung("s07-danh-muc", null, [], null, "2026-12-20T001036198"), "S07");
});

// ---- (16) S09 nhà thấp tầng: meta theo một trong hai bộ, trường của bộ khớp cũng phải khác null và đúng kiểu ----
function dungFixtureThapTang(meta) {
  const fx = dungFixtureS10(); const id = "vn__s09-danh-ba__gia-g"; const tam = join(fx.tam, "..", id); mkdirSync(tam);
  const item = { source: "s09-danh-ba", sourceId: "ma-gia-9", kind: "can-thap-tang", fetchedAt: "2026-12-21T12:00:00.000Z", payload: { code: 0, data: [], meta: {} }, meta };
  const zip = gzipSync(Buffer.from(JSON.stringify([item])));
  writeFileSync(join(tam, "items-0001.json.gz"), zip);
  writeFileSync(join(tam, "manifest.json"), JSON.stringify({ ...fx.m, snapshotId: id, source: "s09-danh-ba", schemaVersion: 15, files: [{ name: "items-0001.json.gz", sha256: bam(zip), bytes: zip.length }] }));
  const kq = kiemSnapshot(tam, null); fx.don(); return kq;
}
test("(16) S09 can-thap-tang: từng trường của cả hai bộ meta bị bỏ, đặt null, sai kiểu → từ chối gọi tên trường", () => {
  const cacBo = [
    { duAnId: "1", khuId: "2", khuTen: null, size: 50, soCanNhan: 3, canDuTrang: true }, // 91 bản ghi 19/11, khuTen null ở cả 91
    { duAnId: "1", khuId: "2", tienTo: "A", tongNguon: 9, soCanNhan: 3 }, // 8.215 bản ghi bù 20/11
  ];
  for (const bo of cacBo) {
    const lanh = dungFixtureThapTang(bo); assert.equal(lanh.trangThai, "dat", lanh.stdout);
    for (const t of Object.keys(bo)) {
      const thieu = { ...bo }; delete thieu[t]; tuChoi(dungFixtureThapTang(thieu), `'${t}'`);
      tuChoi(dungFixtureThapTang({ ...bo, [t]: {} }), `'${t}'`);
      if (t !== "khuTen") tuChoi(dungFixtureThapTang({ ...bo, [t]: null }), `'${t}'`);
    }
  }
});

// ---- (17) seller phiên bản 5: giá trị của mọi trường, không chỉ số máy ----
test("(17) seller: accountRef, displayName, seenAt sai giá trị, «available» mà không có số → từ chối gọi tên trường", () => {
  for (const [sua, chu] of [
    [(s) => { s.accountRef = null; }, "seller.accountRef"], [(s) => { s.accountRef = ""; }, "seller.accountRef"], [(s) => { s.accountRef = 7; }, "seller.accountRef"],
    [(s) => { s.displayName = 5; }, "seller.displayName"], [(s) => { s.seenAt = "rac"; }, "seller.seenAt"], [(s) => { s.seenAt = null; }, "seller.seenAt"],
    [(s) => { s.phone = 84900000000; }, "seller.phone"], [(s) => { s.phone = null; }, "seller.phone"], [(s) => { s.phoneStatus = null; }, "seller.phoneStatus"],
  ]) tuChoi(dungFixtureS06So((i) => sua(i.seller)), chu);
  assert.equal(dungFixtureS06So((i) => { i.seller.displayName = "Tên giả"; }).trangThai, "dat");
});

// ---- (18) lệnh chạy như tiến trình thật: đường tương đối, đầu ra dài qua ống, tệp nhiều bản ghi ----
const LENH = fileURLToPath(new URL("./kiem.mjs", import.meta.url));
const chayLenh = (doiSo, cwd) => spawnSync(process.execPath, [LENH, doiSo], { cwd, encoding: "utf8", maxBuffer: 1 << 28, timeout: 60000,
  env: { PATH: process.env.PATH, DATABASE_URL: "postgres://127.0.0.1:1/x", ZK_SNAPSHOT_ROOT: join(tmpdir(), "khong-co-kho", "collector", "snapshots") } });

test("(18a) gọi lệnh bằng đường tương đối «.»: bản hỏng vẫn HỎNG, bản lành vẫn ĐẠT", () => {
  const fx = dungFixtureS10();
  try {
    const a = chayLenh(".", fx.tam); assert.equal(a.status, 0, a.stdout); assert.ok(a.stdout.includes("KẾT QUẢ: ĐẠT"), a.stdout);
    const it = structuredClone(fx.items); delete it[0].meta.rows; ghiBan(fx, it);
    const b = chayLenh(".", fx.tam); assert.equal(b.status, 1, b.stdout); assert.match(b.stdout, /LỆCH .*'rows'/);
  } finally { fx.don(); }
});

test("(18b) tên thư mục không tách được thành phố, nguồn, giờ → HỎNG, không bỏ qua", () => {
  for (const ten of ["ban-thu", "vn__s10-bang-hang", "vn____gia-a", "__s10-bang-hang__gia-a", "vn__s10-bang-hang__"]) {
    const goc = join(tmpdir(), `bt3-gia-ten-${Math.random().toString(36).slice(2)}`); const tam = join(goc, ten); mkdirSync(tam, { recursive: true });
    try {
      writeFileSync(join(tam, "manifest.json"), JSON.stringify({ snapshotId: ten, city: "vn", source: "s10-bang-hang", startedAt: "2026-12-21T12:00:00Z", finishedAt: "2026-12-21T12:00:00Z", schemaVersion: 4, counts: { items: 0 }, coverage: {}, files: [] }));
      for (const bang of [null, new Map()]) tuChoi(kiemSnapshot(tam, bang), "tên thư mục");
    } finally { rmSync(goc, { recursive: true, force: true }); }
  }
});

test("(18c) nhiều lệch, đầu ra hơn 64 KB qua ống: in đủ từng dòng LỆCH và dòng KẾT QUẢ", () => {
  const fx = dungFixtureS10();
  try {
    const n = 20000; ghiBan(fx, Array.from({ length: n }, () => { const i = structuredClone(fx.items[0]); delete i.meta.rows; return i; }));
    const r = chayLenh(fx.tam, tmpdir()); const dong = r.stdout.split("\n");
    assert.equal(r.status, 1); assert.ok(r.stdout.length > 1 << 20);
    assert.equal(dong.filter((d) => d.startsWith("LỆCH")).length, n);
    assert.ok(dong.includes(`KẾT QUẢ: HỎNG — ${n} lệch`), dong.at(-2));
  } finally { fx.don(); }
});

test("(18d) một tệp 200.000 bản ghi: vẫn ra kết luận, không ném", () => {
  const fx = dungFixtureS10();
  try { ghiBan(fx, Array(200000).fill(fx.items[0])); const kq = kiemSnapshot(fx.tam, null); assert.equal(kq.trangThai, "dat", kq.stdout.slice(0, 300)); } finally { fx.don(); }
});

// ---- (19) kết quả chỉ gọi nguồn bằng mã S0x ----
test("(19a) loại bản ghi, tên tệp mang tên nguồn → kết quả in mã nguồn, không in tên", () => {
  const goc = join(tmpdir(), `bt3-gia-kin-${Math.random().toString(36).slice(2)}`); const ten = "hanggia-bo-thu"; const id = `hanoi__${ten}__gia-h`; const tam = join(goc, id);
  mkdirSync(tam, { recursive: true });
  try {
    const zip = gzipSync(JSON.stringify([{ source: ten, sourceId: "1", kind: "hangGia-v2-loai", fetchedAt: "2026-12-21T12:00:00.000Z", payload: {}, meta: {} }]));
    writeFileSync(join(tam, "items-0001.json.gz"), zip);
    writeFileSync(join(tam, "manifest.json"), JSON.stringify({ snapshotId: id, city: "hanoi", source: ten, startedAt: "2026-12-21T12:00:00Z", finishedAt: "2026-12-21T12:00:00Z", schemaVersion: 4, counts: { items: 1 }, coverage: {},
      files: [{ name: "items-0001.json.gz", sha256: bam(zip), bytes: zip.length }, { name: `${ten}.txt`, bytes: 1 }] }));
    const kq = kiemSnapshot(tam, new Map([[ten, "S02"]]));
    tuChoi(kq, "'apiPath'"); assert.ok(kq.stdout.includes("cho kind 'S02-v2-loai'") && kq.stdout.includes("'S02.txt'"), kq.stdout);
    assert.ok(!/hanggia/i.test(kq.stdout), "không được in tên nguồn");
  } finally { rmSync(goc, { recursive: true, force: true }); }
});

test("(19b) tệp của bản thu không đọc được → HỎNG gọi trường, không vết lỗi máy mang đường dẫn", () => {
  const fx = dungFixtureS10();
  try {
    chmodSync(join(fx.tam, fx.tepTen), 0o000);
    const r = chayLenh(fx.tam, tmpdir());
    assert.equal(r.status, 1); assert.match(r.stdout, /LỆCH files 'items-0001\.json\.gz': không đọc được tệp/); assert.ok(r.stdout.includes("KẾT QUẢ: HỎNG"));
    assert.ok(!r.stderr.includes(fx.tam) && !r.stderr.includes("    at "), r.stderr);
  } finally { fx.don(); }
});
