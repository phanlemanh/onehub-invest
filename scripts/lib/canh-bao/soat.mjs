// soat.mjs — soát tầng A TRƯỚC khi gửi (AC-5, luật 6): tên nguồn thật (bộ soát chung tier-a-guard) + định danh tài khoản
// thu. Báo bằng đường + mã, KHÔNG BAO GIỜ trả tên. Danh sách tên rỗng = chặn (fail-closed, như factsChan).
import { guardValues } from "../../../pipeline/lib/tier-a-guard.mjs";
import { sourceRegistrySeeds } from "../tier-a-source-names.mjs";

export const MAU_TAI_KHOAN = Object.freeze([
  { code: "tai-khoan:account", re: /\baccount=\S+/ },
  { code: "tai-khoan:group-id", re: /\bgroup:\d+/ },
  { code: "tai-khoan:sdt", re: /(?<![\d.])(?:\+84|0)\d{9,10}(?!\d)/ },
  { code: "tai-khoan:email", re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/ },
]);

/** Danh sách tên nguồn từ sổ nguồn của kho (migration đã commit) — không cần DB, không viết tay. */
export function docEntries(root) {
  return sourceRegistrySeeds(root).map((s) => ({ code: s.code, realName: s.realName, wholeOnly: false }));
}

/** @returns {{chan: {path: string, code: string}[]}} */
export function soat(goiTin, entries) {
  if (!entries || entries.length === 0) return { chan: [{ path: "", code: "khong-co-danh-sach-ten" }] };
  const chan = guardValues(goiTin, entries).map((h) => ({ path: h.path, code: h.code }));
  const walk = (v, p) => {
    if (typeof v === "string") for (const m of MAU_TAI_KHOAN) if (m.re.test(v)) chan.push({ path: p, code: m.code });
    if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${p}[${i}]`));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, p ? `${p}.${k}` : k);
  };
  walk(goiTin, "");
  return { chan };
}
