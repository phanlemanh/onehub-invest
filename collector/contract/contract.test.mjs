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
import { HOP_DONG, CAC_NGUON_DANG_THU, KHOA_TRA_SO, khopKind, ngoaiKhuon } from "./hop-dong.mjs";
import { kiemSnapshot, docBangTen } from "./kiem.mjs";

const KHO_MAY_THU = process.env.ZK_SNAPSHOT_ROOT
  ?? "/Users/manhphan/dev/onehub-invest/collector/snapshots";
const SNAP_10 = join(KHO_MAY_THU, "vn", "vn__s10-bang-hang__2026-12-10T103851528");
const CO_SNAP_10 = existsSync(SNAP_10);

// Bảng tên (tên thư mục → mã sổ) đọc MỘT lần lúc nạp; null = không nối được sổ.
const BANG_TEN = await docBangTen();
const CA_KHO_SO = BANG_TEN === null ? "sổ nguồn không nối được (2112-22: bỏ qua có tên)" : false;
/** Mã nguồn bảng của một nguồn từ tên thư mục: khoá sNN khớp thẳng (s08-…,
 *  s09-…, ghi thẳng trong bảng theo 2112-22), còn lại tra bảng tên sổ. */
const maCuaTen = (ten) => (ten in HOP_DONG.nguon ? ten : BANG_TEN?.get(ten) ?? null);

// 2012-4 lần 4 (1): trạng thái kho máy thu tính MỘT lần lúc nạp, KHÔNG ném —
// vắng kho hay kho rỗng thì mọi ca đụng kho SKIP (0 ca đỏ, có số ca bỏ qua)
const trangThaiKho = (() => {
  try {
    const con = readdirSync(KHO_MAY_THU).filter((t) => !t.startsWith("."));
    return { thieu: false, trong: con.length === 0 };
  } catch {
    return { thieu: true, trong: true };
  }
})();
const skipKho = trangThaiKho.thieu
  ? "kho snapshot máy thu không có"
  : trangThaiKho.trong ? "kho snapshot máy thu rỗng" : false;
/** Danh sách thư mục thành phố hiển thị của kho — vắng kho trả rỗng, không ném. */
const docKho = () => {
  try { return readdirSync(KHO_MAY_THU).filter((t) => !t.startsWith(".")); } catch { return []; }
};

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

// ---- (1) bảng nguồn × schemaVersion — đếm từ snapshot thật trên máy thu ----

for (const nguon of CAC_NGUON_DANG_THU) {
  const khai = HOP_DONG.nguon[nguon];
  // nguồn tra-sổ (không phải sNN) cần bảng tên — sổ không nối thì skip (0 đỏ)
  const skip = skipKho || (KHOA_TRA_SO(nguon) && CA_KHO_SO);
  test(`(1) ${nguon}: mọi snapshot thật trên máy thu mang schemaVersion thuộc bảng hợp lệ [${khai.schemaVersions.join(", ")}]`, { skip }, () => {
    // 2112-5: đếm MỌI thư mục thành phố trong kho (không chỉ vn)
    const cac = cacSnapshotCua(nguon);
    if (cac.length === 0) {
      // mã đang thu chưa có bản thật — báo bằng console (đếm qua (2b)/(2)) thay vì đỏ
      console.warn(`  CẢNH BÁO: ${nguon}: chưa có trong sổ nguồn hoặc kho chưa có bản (bỏ qua có tên)`);
      return;
    }
    const cacVersion = new Set();
    for (const t of cac) {
      const m = docManifest(t);
      cacVersion.add(m.schemaVersion);
      assert.ok(
        khai.schemaVersions.includes(m.schemaVersion),
        `${nguon}: một snapshot mang schemaVersion ${m.schemaVersion} — ngoài bảng hợp lệ [${khai.schemaVersions.join(", ")}]`,
      );
    }
    for (const v of cacVersion)
      assert.ok(khai.schemaVersions.includes(v), `bảng hợp lệ thiếu version ${v} đang có trên máy`);
    console.log(`  ${nguon}: ${cac.length} snapshot, versions trên máy [${[...cacVersion].sort().join(", ")}]`);
  });
}

test("(1b) mọi nguồn có snapshot 30 ngày phải nằm trong bảng hoặc danh sách không thu (tự liệt kê, không viết tay)", { skip: skipKho }, () => {
  // 2112-5: tự liệt kê mọi nguồn có snapshot trong 30 ngày từ kho (mọi thư mục
  // thành phố); trong bảng HOẶC khongThu thì qua; thiếu khai thì đỏ.
  // 2112-22: nguồn không phân được mã (không sNN, không có trong sổ) → in
  // cảnh báo kèm số đếm rồi bỏ qua có tên (không tự ghi vào sổ nguồn).
  const cach30 = Date.now() - 30 * 24 * 3600 * 1000;
  const nguon30 = new Set();
  const khongTrongSo = new Set();
  for (const thanh of docKho()) {
    const d = join(KHO_MAY_THU, thanh);
    let ds = [];
    try { ds = readdirSync(d); } catch { continue; }
    for (const t of ds) {
      const phan = t.split("__");
      if (phan.length < 3 || phan[0] !== thanh) continue;
      const tep = join(d, t, "manifest.json");
      if (!existsSync(tep)) continue;
      const m = JSON.parse(readFileSync(tep, "utf8"));
      const ts = m.finishedAt ?? m.startedAt ?? "";
      if (ts && Date.parse(ts) >= cach30) {
        const ma = maCuaTen(phan[1]);
        if (ma) nguon30.add(ma);
        else khongTrongSo.add(phan[1]);
      }
    }
  }
  if (khongTrongSo.size)
    console.warn(`  CẢNH BÁO: ${khongTrongSo.size} nguồn chưa có trong sổ nguồn (bỏ qua có tên, cần BÁO LL)`);
  const khuyet = [];
  for (const nguon of nguon30) {
    const trongBang = nguon in HOP_DONG.nguon;
    const trongKhongThu = Object.values(HOP_DONG.khongThu ?? {}).some((k) => k.ma === nguon);
    if (!trongBang && !trongKhongThu)
      khuyet.push(`${nguon}: không có trong bảng hợp đồng và cũng không có trong danh sách không thu`);
  }
  assert.deepEqual(khuyet, [], `nguồn thiếu khai báo: ${khuyet.join(" · ")}`);
});

// ---- (2) snapshot thật gần nhất mỗi nguồn qua bộ kiểm ----

for (const nguon of CAC_NGUON_DANG_THU) {
  const skip = skipKho || (KHOA_TRA_SO(nguon) && CA_KHO_SO);
  test(`(2) ${nguon}: snapshot gần nhất qua bộ kiểm — chỉ đọc, đạt/tổng`, { skip }, () => {
    const snap = snapshotGanNhat(nguon);
    assert.ok(snap, `${nguon}: không tìm thấy snapshot thật trong kho máy thu`);
    const kq = kiemSnapshot(snap, BANG_TEN ?? new Map());
    const m = docManifest(snap);
    const dong = kq.stdout.split("\n");
    const dongDat = dong.filter((d) => d.startsWith("ĐẠT") || /: đạt \d+\//.test(d)).length;
    const dongLech = dong.filter((d) => d.startsWith("LỆCH")).length;
    assert.equal(kq.thoat, 0, `bộ kiểm phải thoát 0 (đạt) cho snapshot đúng khuôn:\n${kq.stdout}`);
    assert.ok(dongDat >= 1, "phải có ít nhất một nhóm ĐẠT in ra");
    assert.equal(dongLech, 0, `không được có dòng LỆCH:\n${kq.stdout}`);
    console.log(`  ${nguon}: ${basename(snap)} — ${dongDat} nhóm ĐẠT, ${dongLech} LỆCH, schemaVersion ${m.schemaVersion}, items ${m.counts?.items ?? 0}`);
  });
}

// ---- (2b) snapshot gần nhất CÓ item mỗi nguồn qua bộ kiểm (bản 0 item thì
//      xanh mà không chứng gì — nguồn chưa có bản có item rơi về kiểm hình dạng) ----
for (const nguon of CAC_NGUON_DANG_THU) {
  const skip = skipKho || (KHOA_TRA_SO(nguon) && CA_KHO_SO);
  test(`(2b) ${nguon}: snapshot gần nhất CÓ item qua bộ kiểm — đạt/tổng + in số item`, { skip }, () => {
    let chon = banCoItemGanNhat(nguon);
    // bản dự phòng bất kỳ — nguồn tạm chưa có bản có item (vd S16 chờ duyệt)
    let batKy = null;
    for (const duong of cacSnapshotCua(nguon)) {
      const m = docManifest(duong);
      const tg = m.finishedAt ?? m.startedAt ?? "";
      if (!batKy || tg > batKy.tg) batKy = { duong, tg, m };
    }
    const chiKhuon = !chon;
    if (!chon) {
      assert.ok(batKy, `${nguon}: kho máy thu không có snapshot nào của nguồn đang thu`);
      chon = batKy;
    }
    const kq = kiemSnapshot(chon.duong, BANG_TEN ?? new Map());
    const dongLech = kq.stdout.split("\n").filter((d) => d.startsWith("LỆCH")).length;
    const soItem = chon.m.counts?.items ?? 0;
    console.log(`  ${nguon}: snapshot ${chiKhuon ? "dự phòng (kho chưa có bản có item)" : "có item"} ${basename(chon.duong)} — items ${soItem}, ${dongLech} LỆCH`);
    assert.equal(kq.thoat, 0, `bộ kiểm phải thoát 0: ${kq.stdout.slice(0, 400)}`);
    assert.equal(dongLech, 0, `không được có dòng LỆCH: ${kq.stdout.slice(0, 400)}`);
    if (chiKhuon) console.log(`  (nguon ${nguon}: kho chua co ban co item — chi kiem hinh dang)`);
  });
}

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
      const kqGoc = kiemSnapshot(fx.tam, BANG_TEN ?? new Map());
      assert.equal(kqGoc.thoat, 0, `bản giả nguyên bản phải đạt:\n${kqGoc.stdout.slice(0, 400)}`);
      const { m, i, giuSha } = sua(fx.m, fx.items, fx.tepTen);
      const zip = gzipSync(Buffer.from(JSON.stringify(i)));
      const f = m.files.find((x) => x.name === fx.tepTen);
      // giuSha: ghi bytes mới nhưng GIỮ checksum cũ — checksum phải sai
      f.sha256 = giuSha ? m.files.find((x) => x.name === fx.tepTen).sha256 : bam(zip);
      f.bytes = zip.length;
      writeFileSync(join(tam, fx.tepTen), zip);
      writeFileSync(join(tam, "manifest.json"), JSON.stringify(m));
      const kq = kiemSnapshot(tam, BANG_TEN ?? new Map());
      assert.notEqual(kq.thoat, 0, `lỗi đã cấy phải bị từ chối:\n${kq.stdout.slice(0, 400)}`);
      assert.ok(kyVong(kq.stdout), `phải gọi đúng tên trường:\n${kq.stdout.slice(0, 400)}`);
    } finally { don(); }
  });
}

test("(3b) đối chứng không-red: snapshot nguyên bản qua bộ kiểm vẫn thoát 0", { skip: !CO_SNAP_10 && "không có snapshot 10/12 trên máy" }, () => {
  const { tam, don } = banChep(SNAP_10);
  try {
    const kq = kiemSnapshot(tam, BANG_TEN ?? new Map());
    assert.equal(kq.thoat, 0, `snapshot nguyên bản phải đạt:\n${kq.stdout.slice(0, 400)}`);
  } finally { don(); }
});

test("(3c) cấy city 'hcm' khác bảng ('vn') → từ chối gọi city khai trong bảng", { skip: !CO_SNAP_10 && "không có snapshot 10/12 trên máy" }, () => {
  const { tam, don } = banChep(SNAP_10);
  try {
    const m = docManifest(tam); m.city = "hcm";
    writeFileSync(join(tam, "manifest.json"), JSON.stringify(m));
    const kq = kiemSnapshot(tam, BANG_TEN ?? new Map());
    assert.notEqual(kq.thoat, 0, "city lệch bảng phải từ chối");
    assert.ok(kq.stdout.includes("city"), `phải gọi tên city:\n${kq.stdout.slice(0, 400)}`);
  } finally { don(); }
});

// 2012-4 lần 4 (1): module-level KHÔNG ném khi vắng kho — vắng thì rỗng, ca tự skip
const SNAP_S08 = (() => {
  try {
    return join(KHO_MAY_THU, "vn", readdirSync(join(KHO_MAY_THU, "vn"))
      .filter((t) => t.startsWith("vn__s08-danh-muc__")).sort().pop() ?? "");
  } catch { return ""; }
})();

test("(3d) cấy meta.state lạ vào item S08 → từ chối gọi metaEnum", { skip: !(SNAP_S08 && existsSync(join(SNAP_S08, "manifest.json"))) && "không có snapshot S08 trên máy" }, () => {
  const { tam, don } = banChep(SNAP_S08);
  try {
    const tepTen = readdirSync(tam).find((x) => /^items-\d+\.json\.gz$/.test(x));
    const items = JSON.parse(gunzipSync(readFileSync(join(tam, tepTen))).toString("utf8"));
    const vi = items.findIndex((it) => it.meta?.state !== undefined && it.kind === "inventory_unit");
    assert.ok(vi >= 0, "phải có item inventory_unit trong snapshot S08");
    items[vi].meta.state = "da-ban-x";
    ghiLai(tam, items, tepTen);
    const kq = kiemSnapshot(tam, BANG_TEN ?? new Map());
    assert.notEqual(kq.thoat, 0, "meta.state lạ phải từ chối");
    assert.ok(kq.stdout.includes("meta.state"), `phải gọi meta.state:\n${kq.stdout.slice(0, 400)}`);
  } finally { don(); }
});

const SNAP_S09 = (() => {
  try {
    return join(KHO_MAY_THU, "vn", readdirSync(join(KHO_MAY_THU, "vn"))
      .filter((t) => t.startsWith("vn__s09-danh-ba__")).sort().pop() ?? "");
  } catch { return ""; }
})();

test("(3e) cấy payload thiếu trường bắt buộc vào item S09 → từ chối gọi payloadBatBuoc", { skip: !(SNAP_S09 && existsSync(join(SNAP_S09, "manifest.json"))) && "không có snapshot S09 trên máy" }, () => {
  const { tam, don } = banChep(SNAP_S09);
  try {
    const tepTen = readdirSync(tam).find((x) => /^items-\d+\.json\.gz$/.test(x));
    const items = JSON.parse(gunzipSync(readFileSync(join(tam, tepTen))).toString("utf8"));
    // 2012-4 lần 4: chọn kind CÓ khai payloadBatBuoc trong snapshot gần nhất
    // (bản gần nhất không cố định là kind nào — quỹ căn chỉ có quy-can)
    const payloadKhai = HOP_DONG.nguon["s09-danh-ba"].payloadBatBuoc ?? {};
    const vi = items.findIndex((it) => (payloadKhai[it.kind] ?? []).length > 0);
    assert.ok(vi >= 0, `phải có item thuộc kind có khai payloadBatBuoc trong snapshot S09 gần nhất (kinds khai: ${Object.keys(payloadKhai).join(", ")})`);
    const truongBo = payloadKhai[items[vi].kind][0];
    delete items[vi].payload[truongBo];
    ghiLai(tam, items, tepTen);
    const kq = kiemSnapshot(tam, BANG_TEN ?? new Map());
    assert.notEqual(kq.thoat, 0, `payload thiếu '${truongBo}' phải từ chối`);
    assert.ok(kq.stdout.includes(`'${truongBo}'`), `phải gọi tên trường '${truongBo}':\n${kq.stdout.slice(0, 400)}`);
  } finally { don(); }
});

// 2012-4: ca cấy city lệch bảng — đổi CẢ tên thư mục lẫn manifest sang hcm
test("(3f) cấy city 'hcm': đổi cả tên thư mục lẫn manifest → từ chối gọi 'city khai trong bảng'", { skip: !CO_SNAP_10 && "không có snapshot 10/12 trên máy" }, () => {
  const tamCha = join(tmpdir(), `bt3-hcm-${Math.random().toString(36).slice(2)}`);
  mkdirSync(tamCha, { recursive: true });
  const tam = join(tamCha, basename(SNAP_10).replace(/^vn__/, "hcm__"));
  cpSync(SNAP_10, tam, { recursive: true });
  const m = docManifest(tam); m.city = "hcm";
  writeFileSync(join(tam, "manifest.json"), JSON.stringify(m));
  try {
    const kq = kiemSnapshot(tam, BANG_TEN ?? new Map());
    assert.notEqual(kq.thoat, 0, "city hcm lệch bảng phải từ chối");
    assert.ok(kq.stdout.includes("city khai trong bảng"), `phải gọi 'city khai trong bảng':\n${kq.stdout.slice(0, 400)}`);
  } finally { rmSync(tamCha, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }); }
});

// ---- (3h) 2012-4 lần 5 (1): cấy meta RỖNG vào item can-thap-tang (khai
// metaBatBuoc [] + có metaMotTrongHai) → phải ĐỎ — không khớp bộ nào
test("(3h) cấy meta rỗng vào item can-thap-tang S09 → từ chối kèm tên trường bộ một-trong-hai", { skip: skipKho }, () => {
  // quét các bản gần nhất tìm item can-thap-tang (bản 16/12 quỹ-can không có kind này)
  const cac09 = cacSnapshotCua("s09-danh-ba")
    .map((duong) => ({ duong, tg: docManifest(duong).finishedAt ?? docManifest(duong).startedAt ?? "" }))
    .sort((a, b) => (a.tg < b.tg ? 1 : -1));
  let ban = null, vi = -1, tepTen = null, items = null;
  for (const c of cac09.slice(0, 40)) {
    const tep = readdirSync(c.duong).find((x) => /^items-\d+\.json\.gz$/.test(x));
    if (!tep) continue;
    const it = JSON.parse(gunzipSync(readFileSync(join(c.duong, tep))).toString("utf8"));
    const mang = Array.isArray(it) ? it : it.items;
    const vt = mang.findIndex((x) => x.kind === "can-thap-tang");
    if (vt >= 0) { ban = c; vi = vt; tepTen = tep; items = mang; break; }
  }
  assert.ok(ban, "kho phải có snapshot S09 có item can-thap-tang (ca 3h cần mẫu)");
  const { tam, don } = banChep(ban.duong);
  try {
    // tepTen/items/vi đã chọn từ bản nguồn
    items[vi].meta = {}; // cấy meta rỗng
    ghiLai(tam, items, tepTen);
    const kq = kiemSnapshot(tam, BANG_TEN ?? new Map());
    assert.notEqual(kq.thoat, 0, `meta rỗng với khai một-trong-hai phải từ chối:\n${kq.stdout.slice(0, 400)}`);
    assert.ok(kq.stdout.includes("'duAnId'"), `phải gọi tên trường bộ:\n${kq.stdout.slice(0, 400)}`);
  } finally { don(); }
});

// ---- (3g) 2012-4 lần 4 (3): mỗi nguồn mới một ca cấy lỗi thiếu trường meta
//      RIÊNG của nguồn → bộ kiểm từ chối kèm tên trường (đỏ trước xanh sau) ----
const CA_CAY = [["S01", "listing"], ["S02", null], ["S03", "post"], ["S06", "ad"]];
for (const [nguon, kindMuon] of CA_CAY) {
  const skip = skipKho || (KHOA_TRA_SO(nguon) && CA_KHO_SO);
  test(`(3g) ${nguon}: cấy thiếu trường meta riêng của nguồn → từ chối kèm tên trường`, { skip }, () => {
    const khai = HOP_DONG.nguon[nguon];
    // quét các bản gần nhất (theo mốc) tìm item thuộc kind có khai — kho đổi liên tục,
    // bản gần nhất có items không chắc chứa kind có khai
    const cac = cacSnapshotCua(nguon)
      .map((duong) => ({ duong, tg: docManifest(duong).finishedAt ?? docManifest(duong).startedAt ?? "" }))
      .sort((a, b) => (a.tg < b.tg ? 1 : -1));
    let ban = null, vi = -1, tepTen = null, items = null;
    for (const c of cac.slice(0, 40)) {
      const tep = readdirSync(c.duong).find((x) => /^items-\d+\.json\.gz$/.test(x));
      if (!tep) continue;
      const it = JSON.parse(gunzipSync(readFileSync(join(c.duong, tep))).toString("utf8"));
      const mang = Array.isArray(it) ? it : it.items;
      const vt = mang.findIndex((x) => {
        const bo = khai.metaBatBuoc[x.kind] ?? khai.metaBatBuoc["*"];
        return kindMuon ? x.kind === kindMuon : bo !== undefined;
      });
      if (vt >= 0) { ban = c; vi = vt; tepTen = tep; items = mang; break; }
    }
    assert.ok(ban, `${nguon}: không tìm thấy item thuộc kind có khai metaBatBuoc trong 40 bản gần nhất`);
    const { tam, don } = banChep(ban.duong);
    try {
      // tepTen/items/vi đã chọn từ bản nguồn — dùng đúng bản đó
      const kind = items[vi].kind;
      const bo = khai.metaBatBuoc[kind] ?? khai.metaBatBuoc["*"];
      assert.ok(Array.isArray(bo) && bo.length > 0, `${nguon}: kind '${kind}' phải khai ít nhất một trường meta bắt buộc`);
      // đối chứng xanh trước: nguyên bản phải thoát 0
      const kq0 = kiemSnapshot(ban.duong, BANG_TEN ?? new Map());
      assert.equal(kq0.thoat, 0, `nguyên bản phải đạt (đỏ trước xanh sau):\n${kq0.stdout.slice(0, 400)}`);
      // cấy: bỏ trường meta đầu của khai → bộ kiểm phải từ chối kèm tên trường
      const truongBo = bo[0];
      delete items[vi].meta[truongBo];
      ghiLai(tam, items, tepTen);
      const kq = kiemSnapshot(tam, BANG_TEN ?? new Map());
      assert.notEqual(kq.thoat, 0, `thiếu meta.${truongBo} phải từ chối`);
      assert.ok(kq.stdout.includes(`'${truongBo}'`), `phải gọi tên trường '${truongBo}':\n${kq.stdout.slice(0, 400)}`);
    } finally { don(); }
  });
}

// ---- (3k) 2012-4 lần 6 (4): mỗi cặp thành phố × nguồn × schemaVersion mà bảng
// khai hợp lệ — bản ĐẦU và bản CUỐI phải ĐẠT (chạy bộ kiểm trên bản thật)
// In bảng từng cặp để XONG ghi số đạt/hỏng/bỏ qua.
/** Khai hợp đồng của một cặp key "thành phố · nguồn-máy-kiểm · vN": khoá sNN
 *  khớp thẳng, mã gộp tra bảng tên. */
function timKhai(key) {
  const phan = key.split(" · ");
  const ten = phan[1];
  const ma = maCuaTen(ten);
  return ma ? HOP_DONG.nguon[ma] ?? null : null;
}

test("(3k) bản đầu và bản cuối của mọi cặp thành phố × nguồn × schemaVersion khai hợp lệ phải ĐẠT", { skip: skipKho }, () => {
  const pairs = new Map();
  for (const thanh of docKho()) {
    const d = join(KHO_MAY_THU, thanh);
    let ds = [];
    try { ds = readdirSync(d); } catch { continue; }
    for (const t of ds) {
      const phan = t.split("__");
      if (phan.length < 3 || phan[0] !== thanh) continue;
      const duong = join(d, t);
      const mp = join(duong, "manifest.json");
      if (!existsSync(mp)) continue;
      const m = JSON.parse(readFileSync(mp, "utf8"));
      const ma = maCuaTen(phan[1]);
      if (!ma || !(ma in HOP_DONG.nguon)) continue;
      const khai = HOP_DONG.nguon[ma];
      const khopCity = Array.isArray(khai.city) ? khai.city.includes(thanh) : khai.city === thanh;
      if (!khopCity || !khai.schemaVersions.includes(m.schemaVersion)) continue;
      const moc = m.finishedAt ?? m.startedAt ?? "";
      if (ngoaiKhuon(khai, m.schemaVersion, moc)) continue; // khoảng ngoài khuôn khai rõ — bỏ qua
      const key = `${thanh} · ${phan[1]} · v${m.schemaVersion}`;
      if (!pairs.has(key)) pairs.set(key, []);
      pairs.get(key).push({ duong, moc });
    }
  }
  const bang = [];
  const boQuaBanKhac = [];
  for (const [key, cac] of [...pairs.entries()].sort()) {
    cac.sort((a, b) => (a.moc < b.moc ? -1 : 1));
    const chon = cac.length === 1 ? [cac[0]] : [cac[0], cac[cac.length - 1]];
    for (const ch of chon) {
      // bản máy-kiểm khác cùng mã sổ (kinds không khớp khai) không thuộc hợp đồng — bỏ qua đếm
      const tep = readdirSync(ch.duong).find((x) => /^items-\d+\.json\.gz$/.test(x));
      let thuocHopDong = true;
      if (tep) {
        const it = JSON.parse(gunzipSync(readFileSync(join(ch.duong, tep))).toString("utf8"));
        const mang = Array.isArray(it) ? it : it.items;
        const khaiCuaKey = timKhai(key);
        if (khaiCuaKey && mang.length > 0 && !mang.some((x) => khopKind(khaiCuaKey, x.kind))) {
          boQuaBanKhac.push(`${key} · ${ch.moc.slice(0, 16)}`);
          continue;
        }
      }
      const kq = kiemSnapshot(ch.duong, BANG_TEN ?? new Map());
      bang.push({ key, moc: ch.moc.slice(0, 16), trangThai: kq.trangThai ?? "hong" });
      assert.equal(kq.thoat, 0, `${key} — bản ${ch.moc.slice(0, 16)} phải ĐẠT:\n${kq.stdout.slice(0, 300)}`);
      assert.equal(kq.trangThai, "dat", `${key} — bản ${ch.moc.slice(0, 16)} phải trạng thái ĐẠT`);
    }
  }
  console.log(`  bảng ${bang.length} lượt kiểm trên ${pairs.size} cặp thành phố × nguồn × version:`);
  for (const b of bang) console.log(`    ${b.key} · ${b.moc} · ${b.trangThai}`);
  if (boQuaBanKhac.length) console.log(`    bỏ qua ${boQuaBanKhac.length} lượt (máy-kiểm khác cùng mã sổ, kinds không thuộc khai): ${boQuaBanKhac.join(", ")}`);
});
