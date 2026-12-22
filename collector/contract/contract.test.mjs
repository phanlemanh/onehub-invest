// contract.test.mjs — BT3 ca trên BẢN THU GIẢ (không kho, không sổ, không DB).
// Chạy trong npm test — CI chứng được mà không cần kho máy thu.
// Ca kho thật ở contract-kho.test.mjs (npm run kiem-kho).
// contract.test.mjs — test bản máy kiểm hợp đồng thu (BT3, claudedp-1712-4).
// (1) Bảng nguồn × schemaVersion hợp lệ đối chiếu với snapshot THẬT trên máy thu
//     (đếm từ kho, không viết tay); (2) snapshot thật gần nhất mỗi nguồn đang thu
//     qua bộ kiểm — chỉ đọc, ghi số đạt trên tổng; (2b) bản gần nhất CÓ item;
//     (3) ca cấy lỗi: thiếu trường bắt buộc, sai kiểu, schemaVersion lạ → bộ kiểm
//     từ chối kèm tên trường (đỏ trước xanh sau); (3g) mỗi nguồn mới một ca cấy
//     thiếu trường meta riêng của nguồn.
// Tên nguồn trên git chỉ mã S0x (2112-22): tên thư mục thật tra SỔ NGUỒN
// (source_registry.source_ids) lúc chạy — docBangTen() một truy vấn chỉ đọc;
// khoá sNN (s08-…) khớp thẳng. Sổ không nối → nguồn tra-sổ SKIP, 0 đỏ.
// Chỉ đọc mọi snapshot; không đụng DB ngoài truy vấn đọc sổ.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, mkdirSync, writeFileSync, rmSync, cpSync, existsSync, chmodSync } from "node:fs";
import { join, basename } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { HOP_DONG, khopKind } from "./hop-dong.mjs";
import { kiemSnapshot } from "./kiem.mjs";

// 2012-4 lần 7 (5): tệp này CHỈ chạy trên bản thu GIẢ — không kho, không sổ, không DB.
const bam = (buf) => createHash("sha256").update(buf).digest("hex");

const docManifest = (duong) => JSON.parse(readFileSync(join(duong, "manifest.json"), "utf8"));

/** Mọi snapshot của một MÃ đang thu (quét MỌI thư mục thành phố; tên thư mục
 *  tra bảng tên/sNN ra mã; chỉ chọn thư mục thành phố thuộc city khai). */
function cacSnapshotCua(ma) {
  const khai = HOP_DONG.nguon[ma];
  const cityHopLe = Array.isArray(khai.city) ? khai.city : [khai.city];
  const cac = [];
  for (const thanh of docKho()) {
    if (!cityHopLe.includes(thanh)) continue;
    const d = join(KHO_MAY_THU, thanh);
    let ds = [];
    try { ds = readdirSync(d); } catch { continue; }
    for (const t of ds) {
      const phan = t.split("__");
      if (phan.length < 3 || phan[0] !== thanh) continue;
      if (maCuaTen(phan[1]) !== ma) continue;
      if (existsSync(join(d, t, "manifest.json"))) cac.push(join(d, t));
    }
  }
  return cac;
}

/** Snapshot gần nhất của một mã đang thu — theo MỐC finishedAt (không sort tên
 *  đầy đủ: tên nguồn máy kiểm khác cùng mã sẽ vượt lên mẫu "gần nhất" sai). */
function snapshotGanNhat(ma) {
  const cac = cacSnapshotCua(ma)
    .map((duong) => ({ duong, tg: docManifest(duong).finishedAt ?? docManifest(duong).startedAt ?? "" }))
    .sort((a, b) => (a.tg < b.tg ? -1 : 1));
  return cac.length ? cac[cac.length - 1].duong : null;
}

/** Snapshot gần nhất CÓ item của một mã (dùng (2b) và ca cấy nguồn mới). */
function banCoItemGanNhat(ma) {
  let chon = null;
  for (const duong of cacSnapshotCua(ma)) {
    const m = docManifest(duong);
    const coItem = (m.files ?? []).some((f) => /^items-\d+\.json\.gz$/.test(f.name));
    const tg = m.finishedAt ?? m.startedAt ?? "";
    if (coItem && (!chon || tg > chon.tg)) chon = { duong, tg, m };
  }
  return chon;
}

/** Bản chép snapshot trong thư mục tạm GIỮ TÊN GỐC (bộ kiểm phân nguồn từ tên
 *  thư mục); snapshot chỉ-đọc thì bản chép phải ghi được để cấy lỗi. */
function banChep(snapshotNguon) {
  const tamCha = join(tmpdir(), `bt3-cai-${Math.random().toString(36).slice(2)}`);
  mkdirSync(tamCha, { recursive: true });
  const tam = join(tamCha, basename(snapshotNguon));
  cpSync(snapshotNguon, tam, { recursive: true });
  // chmod ĐỆ QUY: snapshot S03 có thư mục media/ chỉ-đọc — rm không unlink được bên trong
  const chmodDeQuy = (d) => {
    for (const t of readdirSync(d, { withFileTypes: true })) {
      const duong = join(d, t.name);
      try { chmodSync(duong, t.isDirectory() ? 0o755 : 0o644); } catch { /* bỏ qua */ }
      if (t.isDirectory()) chmodDeQuy(duong);
    }
  };
  try { chmodSync(tam, 0o755); chmodDeQuy(tam); } catch { /* bỏ qua */ }
  // ENOTEMPTY: macOS Spotlight/race tạo mục mới giữa lúc rm liệt kê — xoá lại
  // đồng bộ vài lần (Atomics.wait = sleep đồng bộ an toàn trong node --test)
  const cho = (ms) => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };
  const don = () => {
    for (let lan = 0; lan < 5; lan++) {
      try { rmSync(tamCha, { recursive: true, force: true }); return; } catch { cho(200); }
    }
    rmSync(tamCha, { recursive: true, force: true });
  };
  return { tam, don };
}

function ghiLai(tam, items, tepItemsTen) {
  const zip = gzipSync(Buffer.from(JSON.stringify(items)));
  const sha = bam(zip);
  writeFileSync(join(tam, tepItemsTen), zip);
  const m = JSON.parse(readFileSync(join(tam, "manifest.json"), "utf8"));
  const f = m.files.find((x) => x.name === tepItemsTen);
  f.sha256 = sha; f.bytes = zip.length;
  writeFileSync(join(tam, "manifest.json"), JSON.stringify(m));
}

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
    fetchedAt: "2026-12-21T12:00:00.000Z", payload: { doi: 1 },
    meta: { request: "yeu-cau-gia", endpoint: "/duong-dan-gia", rows: 1, projectLabel: "du-an-gia" },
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

// ---- (5) meta bắt buộc bằng null GIỮ là hợp lệ; thiếu trường thì đỏ ----

test("(5a) item meta null với kind khai meta bắt buộc → vẫn ĐẠT (giữ hợp lệ)", () => {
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
    assert.equal(kq.thoat, 0, `meta null phải giữ hợp lệ:\n${kq.stdout.slice(0, 300)}`);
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

// ---- (7) CLI mất sổ truyền NULL → lý do đúng «không nối được sổ nguồn» ----

function dungFixtureS01Gia() {
  const goc = join(tmpdir(), `bt3-gia-s01-${Math.random().toString(36).slice(2)}`);
  const tam = join(goc, "hanoi__bo-thu-gia-s01__gia-b");
  mkdirSync(tam, { recursive: true });
  const items = [{
    source: "bo-thu-gia-s01", sourceId: "ma-gia-2", kind: "listing",
    fetchedAt: "2026-12-21T12:00:00.000Z",
    payload: { calendar: {}, deferredState: {}, pdpSections: {}, url: "u", pdpBookIt: null },
    meta: { discoverySnapshot: "d", hasCalendar: true, hasPdp: true, hasPrice: null, hasState: true },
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

// ---- (9) 2012-4 lần 8 (B): bản ngoài khuôn khai rõ → BỎ QUÁ và KHÔNG kiểm item ----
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

test("(9a) bản ngoài khuôn khai rõ → BỎ QUÁ, không kiểm item (0 lệch, thoát 0)", () => {
  const fx = dungFixtureS02Gia();
  try {
    const kq = kiemSnapshot(fx.tam, new Map([["bo-thu-gia-s02", "S02"]]));
    assert.equal(kq.thoat, 0, "ngoài khuôn khai vẫn thoát 0");
    assert.equal(kq.trangThai, "bo-qua", `trạng thái phải bo-qua:\n${kq.stdout.slice(0, 300)}`);
    assert.equal(kq.stdout.split("\n").filter((d) => d.startsWith("LỆCH")).length, 0,
      `ngoài khuôn không được có LỆCH:\n${kq.stdout.slice(0, 300)}`);
    assert.ok(kq.stdout.includes("BỎ QUA (ngoài khuôn khai rõ"), `kết luận phải BỎ QUÁ kèm lý do:\n${kq.stdout.slice(0, 300)}`);
  } finally { fx.don(); }
});
