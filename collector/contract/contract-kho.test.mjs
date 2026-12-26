// contract-kho.test.mjs — BT3 ca trên KHO MÁY THU THẬT (chỉ đọc).
// Chạy riêng: npm run kiem-kho (không nằm trong npm test — 2012-4 lần 7 điểm 5).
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
import { test as caGoc } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, mkdirSync, writeFileSync, rmSync, cpSync, existsSync, chmodSync } from "node:fs";
import { join, basename } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { tmpdir, homedir } from "node:os";
import { HOP_DONG, CAC_NGUON_DANG_THU, KHOA_TRA_SO, khongThuCua, conMien, mocCua } from "./hop-dong.mjs";
import { kiemSnapshot, docBangTen, cheTen } from "./kiem.mjs";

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

// Mọi dòng in ra và mọi dòng lỗi chỉ gọi nguồn bằng mã S0x: che tên thật lấy từ sổ và từ chính kho.
const TEN_KIN = new Map(BANG_TEN ?? []);
for (const thanh of docKho()) {
  let ds = [];
  try { ds = readdirSync(join(KHO_MAY_THU, thanh)); } catch { continue; }
  for (const t of ds) { const phan = t.split("__"); if (phan.length >= 3 && phan[0] === thanh && !TEN_KIN.has(phan[1])) TEN_KIN.set(phan[1], null); }
}
const che = (chu) => cheTen(String(chu), TEN_KIN);
const inRa = (chu) => console.log(che(chu));
/** Ca test: lỗi ném ra (kể cả lỗi đọc tệp mang đường dẫn) được che trước khi bộ chạy test in. */
const test = (ten, tuyChon, chay) => caGoc(ten, tuyChon, () => {
  try { chay(); } catch (e) {
    const loi = new Error(che(e.message)); loi.stack = che(e.stack ?? "");
    for (const k of ["actual", "expected"]) if (e[k] !== undefined) loi[k] = JSON.parse(che(JSON.stringify(e[k])));
    throw loi;
  }
});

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
      inRa(`  CẢNH BÁO: ${nguon}: chưa có trong sổ nguồn hoặc kho chưa có bản (bỏ qua có tên)`);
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
    inRa(`  ${nguon}: ${cac.length} snapshot, versions trên máy [${[...cacVersion].sort().join(", ")}]`);
  });
}

test("(1b) mọi thư mục nguồn có bản trong 30 ngày phải có khuôn trong bảng; dòng không thu chỉ miễn bản tới ngày cuối đã khai", { skip: skipKho || CA_KHO_SO }, () => {
  // so theo TỪNG thư mục nguồn, không theo mã: một mã có thể vừa có thư mục đang thu, vừa có thư mục đã ngừng
  const cach30 = Date.now() - 30 * 24 * 3600 * 1000;
  const khuyet = new Set(); const ngoaiSo = new Set();
  for (const thanh of docKho()) {
    let ds = [];
    try { ds = readdirSync(join(KHO_MAY_THU, thanh)); } catch { continue; }
    for (const t of ds) {
      const phan = t.split("__");
      if (phan.length < 3 || phan[0] !== thanh || !existsSync(join(KHO_MAY_THU, thanh, t, "manifest.json"))) continue;
      if (maCuaTen(phan[1]) in HOP_DONG.nguon) continue;
      const m = docManifest(join(KHO_MAY_THU, thanh, t));
      const moc = mocCua(m, t); // không có mốc nào (hai mốc lẫn tên thư mục) thì không chứng được là bản cũ: tính như bản mới
      if (moc && Date.parse(moc) < cach30) continue;
      const dong = khongThuCua(phan[1], BANG_TEN);
      if (dong && conMien(dong, moc)) continue;
      const ma = dong?.ma ?? BANG_TEN.get(phan[1]);
      if (ma) khuyet.add(ma); else ngoaiSo.add(phan[1]);
    }
  }
  assert.deepEqual([...khuyet].sort(), [], "nguồn đang có bản mới mà không có khuôn trong bảng");
  assert.equal(ngoaiSo.size, 0, `${ngoaiSo.size} thư mục có bản mới mà chưa có trong sổ nguồn`);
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
    inRa(`  ${nguon}: ${basename(snap).split("__")[2]} — ${dongDat} nhóm ĐẠT, ${dongLech} LỆCH, schemaVersion ${m.schemaVersion}, items ${m.counts?.items ?? 0}`);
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
    inRa(`  ${nguon}: snapshot ${chiKhuon ? "dự phòng (kho chưa có bản có item)" : "có item"} ${basename(chon.duong).split("__")[2]} — items ${soItem}, ${dongLech} LỆCH`);
    assert.equal(kq.thoat, 0, `bộ kiểm phải thoát 0: ${kq.stdout.slice(0, 400)}`);
    assert.equal(dongLech, 0, `không được có dòng LỆCH: ${kq.stdout.slice(0, 400)}`);
    if (chiKhuon) inRa(`  (nguon ${nguon}: kho chua co ban co item — chi kiem hinh dang)`);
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
test("(3k) bản đầu, bản cuối và 5 bản rải (cặp ≤ 12 bản thì kiểm toàn bộ) của mọi cặp thành phố × nguồn × version khai hợp lệ phải ĐẠT", { skip: skipKho }, () => {
  const pairs = new Map();
  const ngoaiBang = [];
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
      // bản ngoài bảng thì đỏ và gọi tên mã, không lặng lẽ bỏ qua
      if (!khopCity || !khai.schemaVersions.includes(m.schemaVersion)) { ngoaiBang.push(`${ma} · ${thanh} · v${m.schemaVersion}`); continue; }
      const moc = m.finishedAt ?? m.startedAt ?? "";
      const key = `${thanh} · ${phan[1]} · v${m.schemaVersion}`;
      if (!pairs.has(key)) pairs.set(key, []);
      pairs.get(key).push({ duong, moc });
    }
  }
  assert.deepEqual([...new Set(ngoaiBang)], [], "bản thu có thành phố hay phiên bản ngoài bảng");
  const bang = [];
  for (const [key, cac] of [...pairs.entries()].sort()) {
    cac.sort((a, b) => (a.moc < b.moc ? -1 : 1));
    // 2012-4 lần 7 (1): đầu + cuối + 5 bản rải đều; cặp ≤ 12 bản kiểm TOÀN BỘ
    // (S02 v1 có đúng 12 bản — LL đòi kiểm cả 12)
    let chon;
    if (cac.length <= 12) chon = cac;
    else {
      const giua = [];
      for (let i = 1; i <= 5; i++) giua.push(cac[Math.round((i * (cac.length - 1)) / 6)]);
      chon = [cac[0], ...giua, cac[cac.length - 1]];
    }
    // 2012-4 lần 8 (C): bỏ lọc kinds — gọi kiemSnapshot thẳng, chỉ nhận ĐẠT
    // hoặc BỎ QUA có lý do khai rõ (ngoài khuôn / không-thu / ngoài bảng)
    for (const ch of chon) {
      const kq = kiemSnapshot(ch.duong, BANG_TEN ?? new Map());
      bang.push({ key, moc: ch.moc.slice(0, 16), trangThai: kq.trangThai ?? "hong" });
      assert.equal(kq.thoat, 0, `${key} — bản ${ch.moc.slice(0, 16)} phải thoát 0:\n${kq.stdout.slice(0, 300)}`);
      assert.ok(kq.trangThai === "dat" || kq.trangThai === "bo-qua",
        `${key} — bản ${ch.moc.slice(0, 16)} phải ĐẠT hoặc BỎ QUA:\n${kq.stdout.slice(0, 300)}`);
      if (kq.trangThai === "bo-qua")
        assert.ok(kq.stdout.includes("BỎ QUA ("), `bỏ qua phải kèm lý do khai:\n${kq.stdout.slice(0, 300)}`);
    }
  }
  inRa(`  bảng ${bang.length} lượt kiểm trên ${pairs.size} cặp thành phố × nguồn × version:`);
  for (const b of bang) inRa(`    ${b.key} · ${b.moc} · ${b.trangThai}`);
});

// ---- (3m) 2012-4 lần 8 (C): TRỌN các bản S02 v1 và S03 v1 — đòi 0 HỎNG ----
test("(3m) trọn các bản S02 v1 và S03 v1 qua bộ kiểm — 0 HỎNG", { skip: skipKho }, () => {
  const cac = [];
  for (const thanh of docKho()) {
    const d = join(KHO_MAY_THU, thanh);
    let ds = [];
    try { ds = readdirSync(d); } catch { continue; }
    for (const t of ds) {
      const phan = t.split("__");
      if (phan.length < 3 || phan[0] !== thanh) continue;
      const ma = maCuaTen(phan[1]);
      if (ma !== "S02" && ma !== "S03") continue;
      const duong = join(d, t);
      const mp = join(duong, "manifest.json");
      if (!existsSync(mp)) continue;
      const m = JSON.parse(readFileSync(mp, "utf8"));
      if (m.schemaVersion !== 1) continue;
      cac.push({ duong, moc: m.finishedAt ?? m.startedAt ?? "", key: `${thanh} · ${phan[1]}` });
    }
  }
  assert.ok(cac.length >= 3000, `hai họ bản v1 phải đủ lớn (thấy ${cac.length})`);
  const dem = { dat: 0, "bo-qua": 0, hong: 0 };
  const hong = [];
  for (const c of cac) {
    const kq = kiemSnapshot(c.duong, BANG_TEN ?? new Map());
    const tt = kq.trangThai ?? "hong";
    dem[tt] = (dem[tt] ?? 0) + 1;
    if (tt === "hong") hong.push(`${c.key} · ${c.moc.slice(0, 16)}`);
  }
  inRa(`  trọn hai họ v1: ${cac.length} bản — ĐẠT ${dem.dat} · BỎ QUA ${dem["bo-qua"]} · HỎNG ${dem.hong}`);
  if (hong.length) inRa(`  lượt hỏng: ${hong.join(", ")}`);
  assert.equal(dem.hong, 0, `hai họ bản v1 phải 0 HỎNG:\n${hong.join(", ")}`);
});

// ---- (2c) kênh số người bán S06: kho riêng ngoài collector/snapshots, lịch ba lượt mỗi ngày ----
const KHO_SO_S06 = join(homedir(), ".oneinvest", "thu-so-s06", "seller-v5", "vn");
test("(2c) trọn kho số người bán S06 (phiên bản 5) qua bộ kiểm — 0 HỎNG", {
  skip: skipKho || CA_KHO_SO || (!existsSync(KHO_SO_S06) && "không có kho số S06 trên máy"),
}, () => {
  const cac = readdirSync(KHO_SO_S06).filter((t) => t.split("__").length >= 3 && existsSync(join(KHO_SO_S06, t, "manifest.json")));
  assert.ok(cac.length > 0, "kho số S06 phải có bản");
  let soItem = 0;
  for (const t of cac) {
    const kq = kiemSnapshot(join(KHO_SO_S06, t), BANG_TEN);
    assert.equal(kq.trangThai, "dat", kq.stdout.slice(0, 400));
    soItem += docManifest(join(KHO_SO_S06, t)).counts.items;
  }
  inRa(`  kho số S06: ${cac.length} bản ĐẠT, ${soItem} bản ghi`);
});
