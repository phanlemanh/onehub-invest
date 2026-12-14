// khong-gian-upi-rao.test.mjs — hồ sơ data-api-doi-khong-gian-ma-nha (PB37 đổi không gian tên mã nhà): E6 · AC-6, rào kho.
// Mã nhà cũ (tiền tố không gian tên cũ) chỉ được còn ở vùng lịch sử khai dưới đây, mỗi mục một glob và một lý do. Danh sách tệp
// đọc bằng `git ls-files -z` (không chép tay), bỏ tệp nhị phân. Mẫu tìm ghép lúc chạy, để chính tệp này không mang chuỗi cũ trơn.
// Thuần: không DB, không mạng.
//   node --test --test-concurrency=1 pipeline/tests/khong-gian-upi-rao.test.mjs
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const GOC = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Tiền tố cũ, ghép lúc chạy. */
const CU = ["urn", "one" + "hub", "upi"].join(":");
const MAU_CU = new RegExp(CU);

/**
 * Vùng lịch sử: nơi chuỗi cũ được phép còn. Cấm mục `**` và mục phủ mã (pipeline/, app/, agent/, data-api/, docs/adr/,
 * CONTEXT.md); mục không còn khớp tệp nào mang chuỗi cũ thì đỏ «miễn thừa».
 */
export const VUNG_LICH_SU = [
  { glob: "db/migrations/082_danh_ba_vat_the.sql", ly_do: "migration đã commit, không sửa (luật 2)" },
  { glob: "db/migrations/088_iso_tinh.sql", ly_do: "migration đã commit, không sửa (luật 2)" },
  { glob: "db/migrations/172_doi_khong_gian_upi.sql", ly_do: "migration đổi của PB37 đọc tiền tố cũ để thay và tự kiểm" },
  {
    glob: "_acceptance/**",
    ly_do: "hồ sơ nghiệm thu là vật lịch sử: hồ sơ các hàng trước, hồ sơ PB37 và tệp lùi lui.sql của nó",
  },
  { glob: "docs/superpowers/**", ly_do: "spec, kế hoạch đã viết của các hàng trước và của PB37" },
  { glob: "docs/research/**", ly_do: "nghiên cứu cũ, không viết lại" },
  { glob: "docs/plan/lo-trinh.json", ly_do: "câu giao đã chốt của hàng PB36/PB37 nêu tên chuỗi cũ (dòng sổ S2 d-20261214T034412Z-17)" },
  {
    glob: "docs/plan/pham-vi-cong-nha-phat-trien-1212.md",
    ly_do: "bản phạm vi đã cắt, câu giao PB37 nêu tên chuỗi cũ (dòng sổ S2 d-20261214T034412Z-17)",
  },
  { glob: "LO-TRINH.html", ly_do: "máy sinh từ docs/plan/lo-trinh.json (dòng sổ S2 d-20261214T034412Z-17)" },
  { glob: "PRODUCT-MAP.md", ly_do: "máy sinh từ docs/plan/lo-trinh.json (dòng sổ S2 d-20261214T034412Z-17)" },
];

/** Đường mẫu của vùng mã: một mục vùng lịch sử khớp đường nào trong đây là phủ mã. */
const TIEN_TO_MA = ["pipeline/", "app/", "agent/", "data-api/", "docs/adr/"];
const DUONG_MA_MAU = [
  ...TIEN_TO_MA.flatMap((t) => [`${t}x.mjs`, `${t}tests/x.test.mjs`, `${t}src/lib/x.ts`]),
  "docs/adr/0016-danh-ba-vat-the-va-nguoi.md",
  "CONTEXT.md",
];
const laDuongMa = (p) => p === "CONTEXT.md" || TIEN_TO_MA.some((t) => p.startsWith(t));

/** Glob → RegExp: `**` qua thư mục, `*` và `?` trong một đoạn. */
function globRegExp(glob) {
  let re = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*" && glob[i + 1] === "*") {
      if (glob[i + 2] === "/") {
        re += "(?:.*/)?";
        i += 2;
      } else {
        re += ".*";
        i += 1;
      }
    } else if (c === "*") re += "[^/]*";
    else if (c === "?") re += "[^/]";
    else re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`);
}

/**
 * Soát rào: `tep` là Map đường → nội dung. Trả mảng thông điệp lỗi (rỗng = xanh).
 * @param {Map<string,string>} tep
 * @param {{glob: string, ly_do: string}[]} vung
 * @returns {string[]}
 */
export function soatRao(tep, vung = VUNG_LICH_SU) {
  const loi = [];
  const mau = vung.map((v) => ({ ...v, re: globRegExp(v.glob) }));

  for (const v of mau) {
    if (!v.ly_do || !v.ly_do.trim()) loi.push(`PB37 vùng lịch sử thiếu lý do: ${v.glob}`);
    const phuMa =
      v.glob.trim() === "**" ||
      DUONG_MA_MAU.some((p) => v.re.test(p)) ||
      [...tep.keys()].some((p) => laDuongMa(p) && v.re.test(p));
    if (phuMa) loi.push(`PB37 vùng lịch sử phủ mã: ${v.glob}`);
  }

  const daKhop = new Set();
  for (const [duong, noiDung] of tep) {
    if (!MAU_CU.test(noiDung)) continue;
    const vungKhop = mau.filter((v) => v.re.test(duong));
    if (vungKhop.length > 0) {
      for (const v of vungKhop) daKhop.add(v.glob);
      continue;
    }
    noiDung.split("\n").forEach((dong, i) => {
      if (MAU_CU.test(dong)) loi.push(`PB37 mã cũ ngoài vùng lịch sử: ${duong}:${i + 1}`);
    });
  }

  for (const v of mau) if (!daKhop.has(v.glob)) loi.push(`PB37 miễn thừa: ${v.glob}`);
  return loi;
}

/** Đọc mọi tệp của `git ls-files -z` (bản trên đĩa), bỏ nhị phân, tệp vắng, thư mục (submodule) và symlink hỏng. */
function docKho() {
  const ds = execFileSync("git", ["-C", GOC, "ls-files", "-z"], { maxBuffer: 64 * 1024 * 1024 })
    .toString("utf8")
    .split("\0")
    .filter(Boolean);
  const tep = new Map();
  for (const duong of ds) {
    let buf;
    try {
      buf = readFileSync(join(GOC, duong));
    } catch {
      continue;
    }
    if (buf.subarray(0, 8000).includes(0)) continue; // nhị phân
    tep.set(duong, buf.toString("utf8"));
  }
  return tep;
}

test("PB37-AC-6 rào kho", () => {
  const tep = docKho();
  assert.ok(tep.size > 1000, `danh sách tệp từ git ls-files quá ít: ${tep.size}`);

  // Tệp này sạch chuỗi cũ trơn.
  const chinhNo = "pipeline/tests/khong-gian-upi-rao.test.mjs";
  if (tep.has(chinhNo)) assert.ok(!MAU_CU.test(tep.get(chinhNo)), "tệp rào mang chuỗi cũ trơn");

  // Chiều xanh: cây git hiện tại.
  assert.deepEqual(soatRao(tep), []);

  // Chiều đỏ 1: tệp chép tạm dưới pipeline/tests mang mã cũ.
  const tam = new Map(tep);
  tam.set("pipeline/tests/tam.mjs", `const a = 1;\nconst upi = "${CU}:1:VN:VN-HN:bld_01JD0000000000000000000001";\n`);
  const loi1 = soatRao(tam);
  assert.deepEqual(loi1, ["PB37 mã cũ ngoài vùng lịch sử: pipeline/tests/tam.mjs:2"]);

  // Chiều đỏ 2: vùng lịch sử thêm mục phủ mã.
  const loi2 = soatRao(tep, [...VUNG_LICH_SU, { glob: "pipeline/**", ly_do: "thử" }]);
  assert.ok(loi2.includes("PB37 vùng lịch sử phủ mã: pipeline/**"), loi2.join("\n"));
  const loi2b = soatRao(tep, [...VUNG_LICH_SU, { glob: "**", ly_do: "thử" }]);
  assert.ok(loi2b.includes("PB37 vùng lịch sử phủ mã: **"), loi2b.join("\n"));
  const loi2c = soatRao(tep, [...VUNG_LICH_SU, { glob: "CONTEXT.md", ly_do: "thử" }]);
  assert.ok(loi2c.includes("PB37 vùng lịch sử phủ mã: CONTEXT.md"), loi2c.join("\n"));

  // Chiều đỏ 3: mục không khớp tệp nào mang chuỗi cũ.
  const loi3 = soatRao(tep, [...VUNG_LICH_SU, { glob: "docs/khong-co/**", ly_do: "thử" }]);
  assert.deepEqual(loi3, ["PB37 miễn thừa: docs/khong-co/**"]);
});
