// mau.test.mjs — BT4 lần 2 E1 (claudedp-2512-17): test KHUÔN BỘ MẪU, không cần kho
// bản thu, sổ nguồn hay khoá máy thu. Đọc mau/**/v*.json + rut-mau/dung.mjs:
// đủ mọi cặp khoa@phien của bảng khuôn; goc đúng hai cặp bo-thu-gia; mốc giờ
// ngày giả; item.source = {TEN}; giá trị + khoá JSON theo quy ước giả (cùng bảng
// dạng với phép đo mau-tinh, viết độc lập); vangThu ở dạng <loại>.<đường>;
// trần 120 KB một tệp; không đường máy, không chép cứng tên nguồn trong .mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readdirSync, readFileSync, existsSync, rmSync, statSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { HOP_DONG } from "../hop-dong.mjs";
import { kiemSnapshot } from "../kiem.mjs";
import { boKhoaChuaTen } from "./rut-mau.mjs";

const MAU = join(dirname(fileURLToPath(import.meta.url)));
const TRAN_BYTE = 120_000;
// Hai cặp dựng từ bộ thu (thiết kế §3) — goc "bo-thu-gia", còn lại "ban-that".
const BO_THU_GIA = new Set(["S01@17", "s16-thuoc-tinh@14"]);

const soGia = (x) => {
  const a = Math.abs(x);
  return a === 0 || [1, 1e3, 1e6].some((h) => a / h >= 900001 && a / h < 901000) ||
    (a >= 900 && a < 1000 && a % 1 === 0.5) ||
    (a >= 978307200 && a < 978393600) || (a >= 978307200e3 && a < 978393600e3);
};
const DANG = [/^mau-\d{1,6}$/, /^\{TEN(_DAU)?\}$/, /^\{TEN_DAU\}-v2-[a-z-]+$/, /^\+8490000\d{4}$/,
  /^2001-01-0[1-9]([T ][\d:.]+(Z|\+07:00)?)?$/, /^[1-9]\/1\/2001$/, /^https:\/\/example\.invalid\/?(\/?(mau-\d{1,6}|900\d{3}))*\/?$/];
const laGia = (v) => v === null || typeof v === "boolean" || v === "" ||
  (typeof v === "number" ? soGia(v) : DANG.some((r) => r.test(v)) || (/^-?\d+(\.\d+)?$/.test(v) && soGia(Number(v))));
const KHOA_TINH = /^[A-Za-z_$][\w$-]*$/;
const tapDong = JSON.parse(readFileSync(join(MAU, "tap-dong.json"), "utf8"));
const khopDuong = (mau, duong) => { const a = mau.split("."), b = duong.split("."); return a.length === b.length && a.every((x, i) => x === "*" || x === b[i]); };

/** Đọc toàn bộ tệp mẫu + soát giá trị/khoá một cặp. */
const cacCap = new Map();
for (const khoa of readdirSync(MAU, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)) {
  for (const tep of readdirSync(join(MAU, khoa)).filter((f) => /^v\d+\.json$/.test(f))) {
    const m = JSON.parse(readFileSync(join(MAU, khoa, tep), "utf8"));
    cacCap.set(`${m.khoa}@${m.phienBan}`, m);
  }
}

/** Giá trị + khoá lạ của một cặp — trả danh sách đường. Giá trị khai tập đóng được miễn. */
function giaLac(m) {
  const cap = `${m.khoa}@${m.phienBan}`, lac = [];
  const di = (v, duong) => {
    if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v)) {
        if (!Array.isArray(v) && !laGia(k) && !(KHOA_TINH.test(k) && !/\d{4}/.test(k))) lac.push(`${duong}.<khoá>`);
        di(x, `${duong}.${Array.isArray(v) ? "*" : k}`);
      }
      return;
    }
    if (duong.startsWith("banThu.coverage.") && Number.isInteger(v) && v > 0 && v < 10) return;
    if (laGia(v)) return;
    if (Object.entries(tapDong[cap] ?? {}).some(([k, ds]) => khopDuong(k, duong) && ds.includes(v))) return;
    lac.push(duong);
  };
  for (const b of m.banThu ?? []) {
    di(b.coverage ?? {}, "banThu.coverage");
    if (b.error != null) di(b.error, "banThu.error");
    // đi từng nhóm của item như phép đo (kind/source là ô khuôn, không soi giá trị)
    for (const it of b.items ?? [])
      for (const n of ["sourceId", "fetchedAt", "payload", "meta", "seller"])
        if (it[n] !== undefined) di(it[n], `${it.kind ?? b.ten}.${n}`);
  }
  return lac;
}

test("E1: đủ mọi cặp khoa@phien của bảng khuôn, tên tệp khớp", (t) => {
  const thieu = [];
  for (const [khoa, khai] of Object.entries(HOP_DONG.nguon))
    for (const phien of khai.schemaVersions) {
      const tep = join(MAU, khoa, `v${phien}.json`);
      assert.ok(existsSync(tep), `thiếu mẫu ${khoa}@${phien} (${tep})`);
      const m = JSON.parse(readFileSync(tep, "utf8"));
      assert.equal(m.khoa, khoa);
      assert.equal(m.phienBan, phien);
      assert.equal(m.goc, BO_THU_GIA.has(`${khoa}@${phien}`) ? "bo-thu-gia" : "ban-that", `${khoa}@${phien}: goc sai`);
    }
  const soBang = Object.values(HOP_DONG.nguon).reduce((s, v) => s + v.schemaVersions.length, 0);
  assert.equal(cacCap.size, soBang, "không có mẫu thừa");
  // VIỆC 6 (claudedp-2512-23): phép đo CI đọc dòng này trong nhật ký — các số ĐẾM lúc chạy
  const thieuBo = thieuLoai(cacCap), soBo = Object.entries(CAN).reduce((n, [c, ds]) => n + (BO_THU_GIA.has(c) ? 0 : ds.length), 0);
  assert.deepEqual(thieuBo, []);
  assert.deepEqual(thieuMau(HOP_DONG), []);
  assert.deepEqual(Object.keys(CAN).sort(), [...cacCap.keys()].sort(), "bảng loại phải phủ đúng các cặp của mẫu");
  const kq = dungRoiKiem(MAU);
  assert.deepEqual(kq.hong, []);
  assert.equal(soBo, 31);
  t.diagnostic(`bộ mẫu: ${cacCap.size}/${soBang} cặp, ${soBo - thieuBo.length}/31 bộ có bản ghi thật, mọi bản dựng ĐẠT (${kq.dat}/${kq.tong})`);
  const duongKhai = Object.entries(tapDong).flatMap(([c, o]) => Object.entries(o).map(([d, ds]) => `${c} ${d}: ${JSON.stringify(ds)}`));
  t.diagnostic(`tập đóng: ${duongKhai.length} đường khai`);
  for (const d of duongKhai) t.diagnostic(d);
  void thieu;
});

test("E1: khuôn banThu — mốc ngày giả, hauTo có ở nguồn chữ-S, error giả hoặc null, source {TEN}", () => {
  for (const [cap, m] of cacCap) {
    assert.ok((m.banThu ?? []).length >= 1, `${cap}: không có banThu`);
    for (const b of m.banThu) {
      assert.match(String(b.startedAt ?? ""), /^2001-01-0/, `${cap} «${b.ten}»: startedAt không phải ngày giả`);
      assert.match(String(b.finishedAt ?? ""), /^2001-01-0/, `${cap} «${b.ten}»: finishedAt không phải ngày giả`);
      if (/^S/.test(m.khoa)) assert.ok(b.hauTo, `${cap} «${b.ten}»: thiếu hauTo — lệnh dựng không chọn được tên`);
      assert.ok(b.error === null || /^mau-\d+$/.test(String(b.error)), `${cap} «${b.ten}»: error phải null hoặc chữ giả`);
      for (const it of b.items ?? []) {
        assert.equal(it.source, m.khoa.startsWith("s") ? m.khoa : "{TEN}", `${cap} «${b.ten}»: source sai khuôn`);
        assert.ok(it.kind === undefined || typeof it.kind === "string", `${cap}: kind sai kiểu`);
        assert.match(String(it.fetchedAt ?? "2001-01-01T00:00:00.000Z"), /2001-01-0/, `${cap}: fetchedAt không phải ngày giả`);
      }
    }
  }
});

test("E1: giá trị và khoá JSON theo quy ước giả (trừ đường khai tập đóng)", () => {
  for (const [cap, m] of cacCap) {
    const lac = giaLac(m);
    assert.deepEqual(lac, [], `${cap}: ${lac.length} giá trị/khoá ngoài dạng giả và tập đóng (vd ${lac[0] ?? "—"})`);
  }
});

test("E1: vangThu ở dạng <bộ ghi>.<loại>.<đường>, không lấy ô itemN/coverage", () => {
  for (const [cap, m] of cacCap) {
    for (const [bo, o] of Object.entries(m.vangThu ?? {})) {
      assert.ok(o && typeof o === "object", `${cap}: ô vàng «${bo}» không phải khối`);
      for (const k of Object.keys(o)) {
        assert.doesNotMatch(k, /^(item\d|coverage)/, `${cap}: ô «${bo}» «${k}» không ở dạng <loại>.<đường>`);
        assert.ok(k.includes("."), `${cap}: ô «${bo}» «${k}» thiếu dấu chấm đường`);
      }
    }
  }
});

test("E1: trần 120 KB một tệp; không đường máy; .mjs không chép cứng tên nguồn", () => {
  const quet = (d) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) { quet(p); continue; }
      const chu = readFileSync(p, "utf8");
      assert.ok(!/\/Users\/|\/home\//.test(chu), `${p.slice(MAU.length + 1)}: có đường thư mục của máy`);
      if (/\.mjs$/.test(f)) assert.doesNotMatch(chu, /\bnguon:\s*["'`](?!s\d\d-)/, `${f}: chép cứng tên nguồn — phải đọc từ sổ lúc chạy`);
      if (/\.json$/.test(f) && !/^tap-dong\.json$/.test(f)) assert.ok(chu.length <= TRAN_BYTE, `${f}: ${Math.round(chu.length / 1000)} KB vượt trần ${TRAN_BYTE / 1000} KB`);
    }
  };
  quet(MAU);
});

test("E1 (đỏ): boKhoaChuaTen bỏ mọi khóa JSON chứa tên trong sổ, giữ khóa thường", () => {
  const boKhoa = boKhoaChuaTen(["maunguon-listing", "maunguon-discovery", "ten-nguon-gia"]);
  const ban = {
    "isMaunguonManaged": { a: 1 }, // khóa nguồn đặt mang tên — phải bị bỏ
    "reviewedBy_ten_nguon_gia": 1, // cùng bản chất
    "is_ten_nguon_gia_show": "x", // cùng bản chất, kiểu gạch dưới
    "truongThuong": { "khoaCon": 1 },
    "discoverySnapshot": "mau-1",
  };
  const so = boKhoa(ban);
  assert.equal(so, 3, `phải bỏ đúng ba khóa mang tên (bỏ ${so})`);
  assert.deepEqual(Object.keys(ban).sort(), ["discoverySnapshot", "truongThuong"], "khóa thường phải giữ nguyên");
});

// ---- Đủ loại bản ghi và mọi bản dựng qua lệnh kiểm; kèm chiều đỏ trên bản chép ----

/** Loại bản ghi phải có trong mẫu của từng cặp: 31 bộ rút từ bản thật, cộng hai cặp dựng từ bộ thu. Viết tay, không suy từ mẫu. */
const CAN = {
  "S01@1": ["listing", "listing-ref"], "S01@2": ["listing", "listing-ref"], "S01@3": ["listing-ref"], "S01@4": ["listing", "listing-ref"], "S01@17": ["listing"],
  "S02@1": ["*"], "S02@2": ["*"], "S02@3": ["*"], "S02@4": ["*"],
  "S03@1": ["post"], "S03@3": ["post"], "S03@4": ["post"], "S03@6": ["post", "tai-bu-anh-2511"],
  "S06@1": ["ad"], "S06@5": ["ad"],
  "s08-danh-muc@4": ["inventory_unit", "inventory_unit/detail", "project_catalog"],
  "s09-danh-ba@15": ["danh-muc", "toa", "tang", "khu-thap-tang", "can-thap-tang"], "s09-danh-ba@16": ["quy-can", "can-cao-tang"],
  "s10-bang-hang@4": ["stock_table", "project_tree"], "s10-bang-hang@8": ["stock_table"],
  "s16-thuoc-tinh@14": ["mngt-can-chi-tiet"],
};
function loaiCua(m) {
  const khai = HOP_DONG.nguon[m.khoa], co = new Set();
  for (const b of m.banThu) for (const it of b.items) {
    const nh = khai.nhanhTheoMeta?.[it.kind];
    co.add(khai.khuonTheoLoai?.[b.coverage?.loai] ? b.coverage.loai : Array.isArray(khai.kinds) ? nh?.nhanh[it.meta?.[nh.truong]] ?? it.kind : "*");
  }
  return co;
}
const thieuLoai = (cac) => Object.entries(CAN).flatMap(([c, ds]) => { const co = cac.has(c) ? loaiCua(cac.get(c)) : new Set(); return ds.filter((l) => !co.has(l)).map((l) => `${c}/${l}`); });
const thieuMau = (H) => Object.entries(H.nguon).flatMap(([k, x]) => x.schemaVersions.filter((v) => !cacCap.has(`${k}@${v}`)).map((v) => `thiếu mẫu ${x.ma} v${v}`));

/** Dựng bộ mẫu ở `goc` bằng chính dung.mjs, tên nguồn giả, rồi đưa từng bản qua lệnh kiểm. */
function dungRoiKiem(goc, chi) {
  const duoi = {};
  for (const m of cacCap.values()) if (/^S/.test(m.khoa)) for (const b of m.banThu) (duoi[m.khoa] ??= new Set()).add(b.hauTo);
  const ten = Object.fromEntries(Object.entries(duoi).map(([k, ds]) => [k, [...ds].map((d) => `maunguon${k.toLowerCase()}-${d}`)]));
  const bangTen = new Map(Object.entries(ten).flatMap(([k, ds]) => ds.map((t) => [t, k])));
  const ra = mkdtempSync(join(tmpdir(), "mau-dung-"));
  try {
    const r = spawnSync(process.execPath, [join(MAU, "dung.mjs"), "--ra", ra, "--ten", "-", ...(chi ? ["--chi", chi] : [])], { input: JSON.stringify(ten), encoding: "utf8", env: { ...process.env, MAU_GOC: goc } });
    assert.equal(r.status, 0, r.stderr);
    const ban = r.stdout.split("\n").filter(Boolean).map((x) => JSON.parse(x));
    const hong = ban.map((d) => [d, kiemSnapshot(d.duong, bangTen)]).filter(([, k]) => k.trangThai !== "dat").map(([d, k]) => `${d.khoa}@${d.phienBan} «${d.ten}»: ${k.stdout.split("\n").filter((x) => /^LỆCH/.test(x)).join(" | ")}`);
    return { tong: ban.length, dat: ban.length - hong.length, hong };
  } finally { rmSync(ra, { recursive: true, force: true }); }
}
const banChep = (cap) => structuredClone(cacCap.get(cap));

test("E1 (đỏ): thêm phiên bản 99 vào bảng khuôn → «thiếu mẫu S10 v99»", () => {
  const H = { nguon: { ...HOP_DONG.nguon, "s10-bang-hang": { ...HOP_DONG.nguon["s10-bang-hang"], schemaVersions: [4, 8, 99] } } };
  assert.deepEqual(thieuMau(H), ["thiếu mẫu S10 v99"]);
});

test("E1 (đỏ): bỏ từng loại khỏi mẫu → gọi tên đúng bộ", () => {
  let so = 0;
  for (const [cap, ds] of Object.entries(CAN)) for (const l of ds) {
    const m = banChep(cap);
    for (const b of m.banThu) b.items = b.items.filter((it) => !loaiCua({ khoa: m.khoa, banThu: [{ ...b, items: [it] }] }).has(l));
    assert.deepEqual(thieuLoai(new Map([...cacCap, [cap, m]])), [`${cap}/${l}`]);
    so++;
  }
  assert.equal(so, 33);
});

test("E1 (đỏ): bỏ một trường bắt buộc khỏi bản ghi của mẫu → lệnh kiểm HỎNG, nêu trường", () => {
  const tam = mkdtempSync(join(tmpdir(), "mau-hong-"));
  try {
    cpSync(MAU, tam, { recursive: true });
    const m = banChep("s10-bang-hang@4");
    const it = m.banThu.flatMap((b) => b.items).find((x) => x.kind === "project_tree");
    delete it.meta.from;
    writeFileSync(join(tam, "s10-bang-hang/v4.json"), JSON.stringify(m));
    const kq = dungRoiKiem(tam, "s10-bang-hang@4");
    assert.equal(kq.hong.length, 1);
    assert.match(kq.hong[0], /'from'/);
  } finally { rmSync(tam, { recursive: true, force: true }); }
});

test("E1 (đỏ): tên ba ký tự, số năm chữ số, chữ lạ ở đường tập đóng, mã làm khoá JSON → gọi đúng đường", () => {
  for (const [ten, lam, duong] of [
    ["tên ba ký tự", (m) => { m.banThu[0].items[0].payload.maThu = "Anh"; }, "payload.maThu"],
    ["số năm chữ số", (m) => { m.banThu[0].items[0].payload.giaThu = 12345; }, "payload.giaThu"],
    ["chữ lạ ở đường tập đóng", (m) => { m.banThu[0].items[0].meta.state = "la"; }, "meta.state"],
    ["mã làm khoá JSON", (m) => { m.banThu[0].items[0].payload.x = { 123456789: 1 }; }, "payload.x.<khoá>"],
  ]) {
    const m = banChep("s08-danh-muc@4"), truoc = new Set(giaLac(m));
    lam(m);
    const moi = giaLac(m).filter((d) => !truoc.has(d));
    assert.ok(moi.some((d) => d.endsWith(duong)), `${ten}: cần gọi ${duong}, có ${moi.join(", ") || "không gì"}`);
  }
});
