// ci-bo-qua-data-api.test.mjs — HT61 ci-chay-test-data-api AC-8: khoá `data-api` của scripts/ci-bo-qua.json đúng bảy ca cần dữ
// liệu thật (đường nền 05/12), mỗi mục một tên ca đầy đủ, lý do trỏ hàng gỡ HT62. Danh sách không được phình: thêm mục là đỏ.
// Hàng HT62 (bay-ca-data-api-tu-cay-du-lieu) cho bảy ca tự cấy dữ liệu, gỡ cả bảy mục và đổi ca này thành «0 mục».
// Chạy: node --test scripts/ci-bo-qua-data-api.test.mjs (thuần, không DB)
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { DANH_SACH, loiDanhSach } from "./lib/ci-can-du-lieu.mjs";

/** Tiền tố tên bảy ca, theo đường nền HT61 (`_acceptance/ci-chay-test-data-api/duong-nen.md`). */
export const BAY_CA = ["PB4-AC-1", "PB4-AC-2", "PB4-AC-3", "PB4-AC-4", "DRL-PB6", "PB20-AC-1", "PB20-AC-2"];
const MAU = /[*?[\]^$]/;
const ROOT = path.resolve(path.dirname(DANH_SACH), "..");

/** Tên ca có đúng là tiêu đề một ca trong tệp (`test("<ca>"`) không — tên đầy đủ, không phải mẫu hay tiền tố. */
export function laTenCaThat(m, root = ROOT) {
  const f = path.join(root, m.tep ?? "");
  if (!m.tep || !existsSync(f)) return false;
  const src = readFileSync(f, "utf8");
  return [`test("${m.ca}"`, `test('${m.ca}'`, `test(\`${m.ca}\``].some((x) => src.includes(x));
}

/** Lỗi của khoá data-api: số mục, tiền tố thiếu hay lặp, mục không trỏ HT62, tên ca viết bằng mẫu. Rỗng = đúng. */
export function loiBoQuaDataApi(list) {
  const out = [];
  if (!Array.isArray(list)) return ["khoá data-api không phải danh sách"];
  if (list.length !== BAY_CA.length) out.push(`${list.length} mục, phải ${BAY_CA.length}`);
  for (const m of list) {
    if (typeof m?.ca !== "string" || !m.ca.trim()) {
      out.push(`mục thiếu ca (${m?.tep ?? "?"})`);
      continue;
    }
    // Ký tự mẫu chỉ được khi chính tên ca thật mang nó (DRL-PB6 có «stg_*»): mục phải là tiêu đề ca nguyên văn trong tệp.
    const that = laTenCaThat(m);
    if (MAU.test(m.ca) && !that) out.push(`«${m.ca}»: mẫu thay tên ca`);
    else if (!that) out.push(`«${m.ca}»: không phải tên đầy đủ của một ca trong ${m.tep}`);
    if (!BAY_CA.some((p) => m.ca === p || m.ca.startsWith(`${p} `))) out.push(`«${m.ca}»: không thuộc bảy ca của đường nền`);
    if (!String(m.ly_do ?? "").includes("HT62")) out.push(`«${m.ca}»: lý do không trỏ HT62`);
  }
  for (const p of BAY_CA) {
    const n = list.filter((m) => typeof m?.ca === "string" && (m.ca === p || m.ca.startsWith(`${p} `))).length;
    if (n === 0) out.push(`thiếu ${p}`);
    else if (n > 1) out.push(`${p} có ${n} mục`);
  }
  return out;
}

const THAT = JSON.parse(readFileSync(DANH_SACH, "utf8"))["data-api"];

test("HT61-AC-8 khoá data-api đúng bảy ca, trỏ HT62", () => {
  assert.deepEqual(loiBoQuaDataApi(THAT), []);
  assert.equal(THAT.length, 7);
  assert.deepEqual(loiDanhSach(THAT), [], "mỗi tên ca phải còn nguyên văn trong tệp của nó");
});

test("HT61-AC-8-do chiều đỏ trên bản sao danh sách", () => {
  const sao = () => structuredClone(THAT);
  const coLoi = (list, mau) => {
    const loi = loiBoQuaDataApi(list);
    assert.ok(loi.some((l) => l.includes(mau)), `phải báo «${mau}», được: ${loi.join(" | ") || "(rỗng)"}`);
  };
  const them = sao();
  them.push({ tep: "data-api/test/listings-tham-so.test.ts", ca: "PB20-AC-3 limit, offset ở biên", ly_do: "thử — HT62" });
  coLoi(them, "8 mục, phải 7");
  coLoi(sao().filter((m) => !m.ca.startsWith("DRL-PB6")), "thiếu DRL-PB6");
  const khongHt62 = sao();
  khongHt62[0].ly_do = "cần dữ liệu thật";
  coLoi(khongHt62, "không trỏ HT62");
  const mau = sao();
  mau[0].ca = "PB4-AC-*";
  coLoi(mau, "mẫu thay tên ca");
});
