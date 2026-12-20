// contract.test.mjs — test bản máy kiểm hợp đồng thu (BT3, claudedp-1712-4).
// (1) Bảng nguồn × schemaVersion hợp lệ đối chiếu với snapshot THẬT trên máy thu
//     (đếm từ kho, không viết tay); (2) snapshot thật gần nhất mỗi nguồn đang thu
//     qua bộ kiểm — chỉ đọc, ghi số đạt trên tổng; (3) ca cấy lỗi: thiếu trường
//     bắt buộc, sai kiểu, schemaVersion lạ → bộ kiểm từ chối kèm tên trường
//     (đỏ trước xanh sau). Chỉ đọc mọi snapshot; không đụng DB.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, mkdirSync, writeFileSync, rmSync, cpSync, existsSync, chmodSync } from "node:fs";
import { join, basename } from "node:path";
import { execFileSync } from "node:child_process";
import { gunzipSync, gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { HOP_DONG, CAC_NGUON_DANG_THU, khopKieu } from "./hop-dong.mjs";

const KHO_MAY_THU = process.env.ZK_SNAPSHOT_ROOT
  ?? "/Users/manhphan/dev/onehub-invest/collector/snapshots";
const GOC = new URL(".", import.meta.url).pathname;
const KIEM_MJS = join(GOC, "kiem.mjs");
const SNAP_10 = join(KHO_MAY_THU, "vn", "vn__s10-bang-hang__2026-12-10T103851528");
const CO_SNAP_10 = existsSync(SNAP_10);

const bam = (buf) => createHash("sha256").update(buf).digest("hex");

/** Chạy bộ kiểm một snapshot, trả { thoat, stdout }. */
function kiem(duong) {
  try {
    const out = execFileSync(process.execPath, [KIEM_MJS, duong], { encoding: "utf8" });
    return { thoat: 0, stdout: out };
  } catch (e) {
    return { thoat: e.status ?? 1, stdout: String(e.stdout ?? "") + String(e.stderr ?? "") };
  }
}

const docManifest = (duong) => JSON.parse(readFileSync(join(duong, "manifest.json"), "utf8"));

/** Snapshot thật gần nhất của một nguồn đang thu trong kho máy thu (không viết tay). */
function snapshotGanNhat(nguon) {
  const vn = join(KHO_MAY_THU, "vn");
  if (!existsSync(vn)) return null;
  const cac = readdirSync(vn)
    .filter((t) => t.startsWith(`vn__${nguon}__`) && existsSync(join(vn, t, "manifest.json")))
    .sort();
  return cac.length ? join(vn, cac[cac.length - 1]) : null;
}

/** Bản chép snapshot trong thư mục tạm; sửa(m, items, tepItems) trả {m, i} — caller tự ghi. */
function banChep(snapshotNguon) {
  // thư mục tạm GIỮ TÊN SNAPSHOT GỐC (`vn__<nguồn>__<mốc>`) — bộ kiểm lấy tên
  // nguồn từ TÊN THƯ MỚC (claudedp-1712-4 mở lại điểm 1); thư mục tạm sai khuôn
  // thì bộ kiểm không chạy được phần sâu
  const tamCha = join(tmpdir(), `bt3-cai-${Math.random().toString(36).slice(2)}`);
  mkdirSync(tamCha, { recursive: true });
  const tam = join(tamCha, basename(snapshotNguon));
  cpSync(snapshotNguon, tam, { recursive: true });
  // snapshot ở thư mục chờ/thigh thường là chỉ-đọc — bản chép phải ghi được để cấy lỗi
  for (const t of readdirSync(tam)) { try { chmodSync(join(tam, t), 0o644); } catch { /* thư mục con bỏ qua */ } }
  const don = () => rmSync(tamCha, { recursive: true, force: true });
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
  test(`(1) ${nguon}: mọi snapshot thật trên máy thu mang schemaVersion thuộc bảng hợp lệ [${khai.schemaVersions.join(", ")}]`, () => {
    const vn = join(KHO_MAY_THU, "vn");
    assert.ok(existsSync(vn), `kho snapshot máy thu không có: ${vn}`);
    const cac = readdirSync(vn).filter((t) => t.startsWith(`vn__${nguon}__`));
    assert.ok(cac.length > 0, `${nguon}: kho máy thu phải có ít nhất một snapshot của nguồn đang thu`);
    const cacVersion = new Set();
    for (const t of cac) {
      const m = docManifest(join(vn, t));
      cacVersion.add(m.schemaVersion);
      assert.ok(
        khai.schemaVersions.includes(m.schemaVersion),
        `${nguon}: snapshot ${t} mang schemaVersion ${m.schemaVersion} — ngoài bảng hợp lệ [${khai.schemaVersions.join(", ")}]`,
      );
    }
    for (const v of cacVersion)
      assert.ok(khai.schemaVersions.includes(v), `bảng hợp lệ thiếu version ${v} đang có trên máy`);
    console.log(`  ${nguon}: ${cac.length} snapshot, versions trên máy [${[...cacVersion].sort().join(", ")}]`);
  });
}

test("(1b) các nguồn đang thu đúng bốn nguồn (S07 ngừng không có trong bảng)", () => {
  assert.deepEqual([...CAC_NGUON_DANG_THU].sort(), ["s08-danh-muc", "s09-danh-ba", "s10-bang-hang", "s16-thuoc-tinh"]);
  assert.ok(!("s07-danh-muc" in HOP_DONG.nguon), "S07 ngừng theo lệnh — không được xuất hiện trong bản máy kiểm");
});

// ---- (2) snapshot thật gần nhất mỗi nguồn qua bộ kiểm ----

for (const nguon of CAC_NGUON_DANG_THU) {
  test(`(2) ${nguon}: snapshot gần nhất qua bộ kiểm — chỉ đọc, đạt/tổng`, () => {
    const snap = snapshotGanNhat(nguon);
    assert.ok(snap, `${nguon}: không tìm thấy snapshot thật trong kho máy thu`);
    const r = kiem(snap);
    const m = docManifest(snap);
    const dong = r.stdout.split("\n");
    const dongDat = dong.filter((d) => d.startsWith("ĐẠT") || /: đạt \d+\//.test(d)).length;
    const dongLech = dong.filter((d) => d.startsWith("LỆCH")).length;
    assert.equal(r.thoat, 0, `bộ kiểm phải thoát 0 (đạt) cho snapshot đúng khuôn:\n${r.stdout}`);
    assert.ok(dongDat >= 1, "phải có ít nhất một nhóm ĐẠT in ra");
    assert.equal(dongLech, 0, `không được có dòng LỆCH:\n${r.stdout}`);
    console.log(`  ${nguon}: ${basename(snap)} — ${dongDat} nhóm ĐẠT, ${dongLech} LỆCH, schemaVersion ${m.schemaVersion}, items ${m.counts?.items ?? 0}`);
  });
}

// ---- (3) cấy lỗi vào bản chép fixture — bộ kiểm từ chối kèm tên trường ----

const CAC_CA = CO_SNAP_10 ? [
  ["thiếu trường bắt buộc 'sourceId' trên item đầu", (m, items) => {
    const i = structuredClone(items); delete i[0].sourceId; return { m, i };
  }, (out) => out.includes("'sourceId'")],
  ["sai kiểu: fetchedAt không phải ISO", (m, items) => {
    const i = structuredClone(items); i[0].fetchedAt = "khong-phai-iso"; return { m, i };
  }, (out) => out.includes("'fetchedAt'")],
  ["schemaVersion lạ 99 (ngoài bảng hợp lệ)", (m, items) => {
    const mm = structuredClone(m); mm.schemaVersion = 99; return { m: mm, i: items };
  }, (out) => out.includes("schemaVersion")],
] : [];

for (const [tenCa, sua, kyVong] of CAC_CA) {
  test(`(3) cấy lỗi: ${tenCa} → bộ kiểm từ chối kèm tên trường (đỏ trước xanh sau)`, () => {
    const { tam, don } = banChep(SNAP_10);
    try {
      const tepTen = readdirSync(tam).find((x) => /^items-\d+\.json\.gz$/.test(x));
      const items = JSON.parse(gunzipSync(readFileSync(join(tam, tepTen))).toString("utf8"));
      // sua() trả {m: manifest đã cấy lỗi (schemaVersion), i: items đã cấy lỗi};
      // ghi zip items mới + manifest ĐÃ CẤY (kèm sha256 mới) — một lần ghi
      const { m, i } = sua(docManifest(tam), items, tepTen);
      const zip = gzipSync(Buffer.from(JSON.stringify(i)));
      const shaMoi = bam(zip);
      writeFileSync(join(tam, tepTen), zip);
      const f = m.files.find((x) => x.name === tepTen);
      f.sha256 = shaMoi; f.bytes = zip.length;
      writeFileSync(join(tam, "manifest.json"), JSON.stringify(m));
      const r = kiem(tam);
      assert.notEqual(r.thoat, 0, "bộ kiểm phải thoát khác 0 khi snapshot hỏng");
      assert.ok(kyVong(r.stdout), `thông báo phải gọi đúng trường/lỗi:\n${r.stdout.slice(0, 500)}`);
    } finally { don(); }
  });
}

// 1712-4 mở lại lần 2: ba ca mới — city lệch bảng, metaEnum S08, payloadBatBuoc S09
test("(3c) cấy city 'hcm' khác bảng ('vn') → từ chối gọi tên city", { skip: !CO_SNAP_10 && "không có snapshot 10/12 trên máy" }, () => {
  const { tam, don } = banChep(SNAP_10);
  try {
    const m = docManifest(tam); m.city = "hcm";
    writeFileSync(join(tam, "manifest.json"), JSON.stringify(m));
    const r = kiem(tam);
    assert.notEqual(r.thoat, 0, "city lệch bảng phải từ chối");
    assert.ok(r.stdout.includes("city"), `phải gọi tên city:\n${r.stdout.slice(0, 400)}`);
  } finally { don(); }
});

const SNAP_S08 = join(KHO_MAY_THU, "vn", readdirSync(join(KHO_MAY_THU, "vn"))
  .filter((t) => t.startsWith("vn__s08-danh-muc__")).sort().pop() ?? "");

test("(3d) cấy meta.state lạ vào item S08 → từ chối gọi metaEnum", { skip: !(SNAP_S08 && existsSync(join(SNAP_S08, "manifest.json"))) && "không có snapshot S08 trên máy" }, () => {
  const { tam, don } = banChep(SNAP_S08);
  try {
    const tepTen = readdirSync(tam).find((x) => /^items-\d+\.json\.gz$/.test(x));
    const items = JSON.parse(gunzipSync(readFileSync(join(tam, tepTen))).toString("utf8"));
    const vi = items.findIndex((it) => it.meta?.state !== undefined && it.kind === "inventory_unit");
    assert.ok(vi >= 0, "phải có item inventory_unit trong snapshot S08");
    items[vi].meta.state = "da-ban-x";
    ghiLai(tam, items, tepTen);
    const r = kiem(tam);
    assert.notEqual(r.thoat, 0, "meta.state lạ phải từ chối");
    assert.ok(r.stdout.includes("meta.state"), `phải gọi meta.state:\n${r.stdout.slice(0, 400)}`);
  } finally { don(); }
});

const SNAP_S09 = join(KHO_MAY_THU, "vn", readdirSync(join(KHO_MAY_THU, "vn"))
  .filter((t) => t.startsWith("vn__s09-danh-ba__")).sort().pop() ?? "");

test("(3e) cấy payload thiếu data vào item S09 → từ chối gọi payloadBatBuoc", { skip: !(SNAP_S09 && existsSync(join(SNAP_S09, "manifest.json"))) && "không có snapshot S09 trên máy" }, () => {
  const { tam, don } = banChep(SNAP_S09);
  try {
    const tepTen = readdirSync(tam).find((x) => /^items-\d+\.json\.gz$/.test(x));
    const items = JSON.parse(gunzipSync(readFileSync(join(tam, tepTen))).toString("utf8"));
    const vi = items.findIndex((it) => it.kind === "can-cao-tang");
    assert.ok(vi >= 0, "phải có item can-cao-tang trong snapshot S09 gần nhất");
    items[vi].payload = { code: 200 }; // bỏ data
    ghiLai(tam, items, tepTen);
    const r = kiem(tam);
    assert.notEqual(r.thoat, 0, "payload thiếu data phải từ chối");
    assert.ok(r.stdout.includes("payload"), `phải gọi payload:\n${r.stdout.slice(0, 400)}`);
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
    const r = kiem(tam);
    assert.notEqual(r.thoat, 0, "city hcm lệch bảng phải từ chối");
    assert.ok(r.stdout.includes("city khai trong bảng"), `phải gọi 'city khai trong bảng':\n${r.stdout.slice(0, 400)}`);
  } finally { rmSync(tamCha, { recursive: true, force: true }); }
});

test("(3b) đối chứng không-red: snapshot nguyên bản qua bộ kiểm vẫn thoát 0", { skip: !CO_SNAP_10 && "không có snapshot 10/12 trên máy" }, () => {
  const { tam, don } = banChep(SNAP_10);
  try {
    const r = kiem(tam);
    assert.equal(r.thoat, 0, "snapshot nguyên bản phải đạt");
  } finally { don(); }
});

// ---- (0) khuôn hợp đồng tự nhất quán ----

test("(0) khuôn hợp đồng tự nhất quán: mọi kind có khai meta, mọi kiểu nằm trong danh sách hỗ trợ", () => {
  for (const [nguon, k] of Object.entries(HOP_DONG.nguon)) {
    assert.ok(Array.isArray(k.schemaVersions) && k.schemaVersions.length > 0
      && k.schemaVersions.every((v) => Number.isInteger(v) && v > 0), `${nguon}: schemaVersions phải là mảng số dương`);
    assert.ok(k.kinds.length > 0, `${nguon}: phải khai ít nhất một kind`);
    for (const kind of k.kinds)
      assert.ok(k.metaBatBuoc[kind] !== undefined, `${nguon}: kind '${kind}' thiếu khai metaBatBuoc`);
  }
});
