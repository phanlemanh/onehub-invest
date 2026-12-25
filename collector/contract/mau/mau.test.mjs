// mau.test.mjs — BT4 lần 2 E1 (claudedp-2512-17): test KHUÔN BỘ MẪU, không cần kho
// bản thu, sổ nguồn hay khoá máy thu. Đọc mau/**/v*.json + rut-mau/dung.mjs:
// đủ mọi cặp khoa@phien của bảng khuôn; goc đúng hai cặp bo-thu-gia; mốc giờ
// ngày giả; item.source = {TEN}; giá trị + khoá JSON theo quy ước giả (cùng bảng
// dạng với phép đo mau-tinh, viết độc lập); vangThu ở dạng <loại>.<đường>;
// trần 120 KB một tệp; không đường máy, không chép cứng tên nguồn trong .mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { HOP_DONG } from "../hop-dong.mjs";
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
  // VIỆC 6 (claudedp-2512-23): phép đo CI đọc dòng này trong nhật ký — hai số ĐẾM lúc chạy
  t.diagnostic(`bộ mẫu: ${cacCap.size}/${soBang} cặp`);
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
