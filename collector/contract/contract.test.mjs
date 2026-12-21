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

/** Snapshot thật gần nhất của một nguồn đang thu — quét MỌI thư mục thành phố,
 *  chỉ chọn thư mục thành phố thuộc city khai trong bảng (2112-5: S01 listing
 *  khai 'hanoi' thì bản cũ ở hcmc ngoài hợp đồng không được chọn làm mẫu đúng khuôn). */
function snapshotGanNhat(nguon) {
  const khai = HOP_DONG.nguon[nguon];
  const cityHopLe = khai ? (Array.isArray(khai.city) ? khai.city : [khai.city]) : null;
  const cac = [];
  for (const thanh of readdirSync(KHO_MAY_THU)) {
    if (thanh.startsWith(".")) continue;
    if (cityHopLe && !cityHopLe.includes(thanh)) continue;
    const d = join(KHO_MAY_THU, thanh);
    try { cac.push(...readdirSync(d).filter((t) => t.startsWith(`${thanh}__${nguon}__`) && existsSync(join(d, t, "manifest.json"))).map((t) => join(d, t))); } catch { /* bỏ qua */ }
  }
  cac.sort();
  return cac.length ? cac[cac.length - 1] : null;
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
  const thieuKho = !existsSync(KHO_MAY_THU);
  test(`(1) ${nguon}: mọi snapshot thật trên máy thu mang schemaVersion thuộc bảng hợp lệ [${khai.schemaVersions.join(", ")}]`, { skip: thieuKho && "kho snapshot máy thu không có" }, () => {
    // 2112-5: đếm MỌI thư mục thành phố trong kho (không chỉ vn)
    const cac = [];
    for (const thanh of readdirSync(KHO_MAY_THU)) {
      if (thanh.startsWith(".")) continue;
      const d = join(KHO_MAY_THU, thanh);
      try { cac.push(...readdirSync(d).filter((t) => t.startsWith(`${thanh}__${nguon}__`)).map((t) => join(d, t))); } catch { /* bỏ qua */ }
    }
    assert.ok(cac.length > 0, `${nguon}: kho máy thu phải có ít nhất một snapshot của nguồn đang thu`);
    const cacVersion = new Set();
    for (const t of cac) {
      const m = docManifest(t);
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

test("(1b) mọi nguồn có snapshot 30 ngày phải nằm trong bảng hoặc danh sách không thu (tự liệt kê, không viết tay)", () => {
  // 2112-5: test tự liệt kê mọi nguồn có snapshot trong 30 ngày từ kho (mọi thư mục thành phố);
  // nguồn nào không có trong bảng phải nằm ở danh sách không thu kèm lý do; thiếu cả hai thì đỏ
  const cach30 = Date.now() - 30 * 24 * 3600 * 1000;
  const nguon30 = new Set();
  for (const thanh of readdirSync(KHO_MAY_THU)) {
    if (thanh.startsWith(".")) continue;
    const d = join(KHO_MAY_THU, thanh);
    let ds = [];
    try { ds = readdirSync(d); } catch { continue; }
    for (const t of ds) {
      const phan = t.split("__");
      if (phan.length < 3) continue;
      const tep = join(d, t, "manifest.json");
      if (!existsSync(tep)) continue;
      const m = JSON.parse(readFileSync(tep, "utf8"));
      const ts = m.finishedAt ?? m.startedAt ?? "";
      if (ts && Date.parse(ts) >= cach30) nguon30.add(phan[1]);
    }
  }
  const khuyet = [];
  for (const nguon of nguon30) {
    const trongBang = nguon in HOP_DONG.nguon;
    const trongKhongThu = nguon in (HOP_DONG.khongThu ?? {});
    if (!trongBang && !trongKhongThu)
      khuyet.push(`${nguon}: không có trong bảng hợp đồng và cũng không có trong danh sách không thu`);
  }
  assert.deepEqual(khuyet, [], `nguón thiếu khai báo: ${khuyet.join(" · ")}`);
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

// ---- (2b) snapshot gần nhất CÓ item mỗi nguồn qua bộ kiểm (2112-5 điểm 5: bản 0 item thì xanh mà không chứng gì) ----
for (const nguon of CAC_NGUON_DANG_THU) {
  test(`(2b) ${nguon}: snapshot gần nhất CÓ item qua bộ kiểm — đạt/tổng + in số item`, { skip: !existsSync(KHO_MAY_THU) && "kho snapshot máy thu không có" }, () => {
    let chon = null; // bản gần nhất CÓ tệp items
    let batKy = null; // bản gần nhất bất kỳ — dự phòng nguồn tạm chưa có bản có item (vd s16 chờ Mạnh)
    for (const thanh of readdirSync(KHO_MAY_THU)) {
      if (thanh.startsWith(".")) continue;
      const d = join(KHO_MAY_THU, thanh);
      let ds = [];
      try { ds = readdirSync(d); } catch { continue; }
      for (const t of ds.filter((x) => x.startsWith(`${thanh}__${nguon}__`))) {
        const duong = join(d, t);
        const m = docManifest(duong);
        const coItem = (m.files ?? []).some((f) => /^items-\d+\.json\.gz$/.test(f.name));
        const tg = m.finishedAt ?? m.startedAt ?? "";
        if (!batKy || tg > batKy.tg) batKy = { duong, tg, m };
        if (coItem && (!chon || tg > chon.tg)) chon = { duong, tg, m };
      }
    }
    // nguồn chưa có bản có item trong kho → rơi về kiểm HÌNH DẠNG bản gần nhất
    // (bản 0 item hợp lệ về hình dạng) thay vì đỏ — kho thiếu bản có item là
    // trạng thái vận hành (vd s16 chờ duyệt), không phải lệch hợp đồng
    const chiKhuon = !chon;
    if (!chon) {
      assert.ok(batKy, `${nguon}: kho máy thu không có snapshot nào của nguồn đang thu`);
      chon = batKy;
    }
    const r = kiem(chon.duong);
    const dongLech = r.stdout.split("\n").filter((d) => d.startsWith("LỆCH")).length;
    const soItem = chon.m.counts?.items ?? 0;
    console.log(`  ${nguon}: snapshot ${chiKhuon ? "dự phòng (kho chưa có bản có item)" : "có item"} ${basename(chon.duong)} — items ${soItem}, ${dongLech} LỆCH`);
    if (chiKhuon || soItem === 0) {
      assert.equal(r.thoat, 0, `bộ kiểm phải thoát 0 (hình dạng hợp lệ): ${r.stdout.slice(0, 400)}`);
      assert.equal(dongLech, 0, `không được có dòng LỆCH: ${r.stdout.slice(0, 400)}`);
      if (chiKhuon) console.log(`  (nguon ${nguon}: kho chua co ban co item — chi kiem hinh dang)`);
    } else {
      assert.equal(r.thoat, 0, `bộ kiểm phải thoát 0: ${r.stdout.slice(0, 400)}`);
      assert.equal(dongLech, 0, `không được có dòng LỆCH: ${r.stdout.slice(0, 400)}`);
    }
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

test("(0) khuôn hợp đồng tự nhất quán: meta khai đủ, mọi kiểu nằm trong danh sách hỗ trợ", () => {
  for (const [nguon, k] of Object.entries(HOP_DONG.nguon)) {
    assert.ok(Array.isArray(k.schemaVersions) && k.schemaVersions.length > 0
      && k.schemaVersions.every((v) => Number.isInteger(v) && v > 0), `${nguon}: schemaVersions phải là mảng số dương`);
    assert.ok(k.kinds.length > 0, `${nguon}: phải khai ít nhất một kind`);
    // metaBatBuoc rỗng toàn nguồn ({}) = meta tuỳ chọn (vd S01/S03/S06 —
    // nhóm khuôn chung đã kiểm) — chỉ đòi khai theo kind khi nguồn khai có nội dung
    const metaTheoKind = Object.keys(k.metaBatBuoc ?? {}).length > 0;
    for (const kind of k.kinds)
      if (metaTheoKind)
        assert.ok(k.metaBatBuoc[kind] !== undefined, `${nguon}: kind '${kind}' thiếu khai metaBatBuoc`);
  }
});
