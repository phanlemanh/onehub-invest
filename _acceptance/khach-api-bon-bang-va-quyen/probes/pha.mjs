#!/usr/bin/env node
// pha.mjs — chiều đỏ của PB13 (AC-6, eval E6). Chép migration 141, lược đồ mẫu data-api và probe của hàng sang thư mục tạm của hệ
// thống (KHÔNG ghi cây nguồn), rồi ở tám ô chạy luoc-do.test.mjs và mau.mjs của bản chép, mỗi ô một cụm PostGIS dùng một lần (db/db-thu.sh --chay-trong):
//   goc        — không đổi: bốn ca PB13 xanh, mau thoát 0.
//   bo-check   — bỏ CHECK key_hash: AC-2 đỏ «PB13 ràng buộc không chặn: key_hash-khong-hex».
//   cap-delete — cấp DELETE api_usage_daily cho role: AC-3 đỏ «PB13 quyền sai: api_usage_daily DELETE».
//   thieu-mau  — bỏ bảng api_keys khỏi lược đồ mẫu: AC-5 đỏ «PB13 lược đồ mẫu thiếu bảng: api_keys».
//   mau-bo-pk  — bỏ PK (key_id, day) khỏi lược đồ mẫu: AC-5 đỏ «PB13 lược đồ mẫu lệch ràng buộc: api_usage_daily.api_usage_daily_pkey».
//   bo-policy  — bỏ policy SELECT của api_keys: AC-3 đỏ «PB13 role đọc 0 dòng: api_keys», AC-4 đỏ «PB13 thiếu policy: api_keys».
//   bo-revoke  — bỏ khối REVOKE anon/authenticated: AC-4 đỏ «PB13 anon có quyền: api_keys».
//   khoa-tho   — thêm cột key_raw text vào api_keys: AC-1 đỏ «PB13 cột ngoài bảng: api_keys.key_raw».
// In mỗi ô một dòng JSON, cuối «pha: đủ 8 ô; cây nguồn không đổi» (thoát 0) hoặc «pha: ô <tên> sai» (thoát 1); không cấy được
// (mẫu sửa không khớp tệp) → thoát 2 gọi tên ô. Cuối lượt soát `git status --porcelain` của các vùng chép không đổi.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SLUG = "khach-api-bon-bang-va-quyen";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const VUNG = ["db/migrations/141_khach_api.sql", "db/migrations/lui", "data-api/db", "data-api/seed.sql", `_acceptance/${SLUG}/probes`];
const trangThai = () => execFileSync("git", ["-C", ROOT, "status", "--porcelain", "--untracked-files=all", "--", ...VUNG], { encoding: "utf8" });
const truoc = trangThai();
const MIG = "db/migrations/141_khach_api.sql";
const MAU = "data-api/db/schema.sql";
const KHOI_KEYS = /CREATE TABLE IF NOT EXISTS api_keys \([\s\S]*?\n\);\n/;
const CA_TEST = ["PB13-AC-1", "PB13-AC-2", "PB13-AC-3", "PB13-AC-4"];

const O = [
  { o: "goc" },
  { o: "bo-check", sua: [[MIG, "  CONSTRAINT api_keys_key_hash_check CHECK (key_hash ~ '^[0-9a-f]{64}$'),\n", ""]],
    ca: ["PB13-AC-2"], mong: ["PB13 ràng buộc không chặn: key_hash-khong-hex"] },
  { o: "cap-delete", sua: [[MIG, "GRANT SELECT, INSERT, UPDATE ON api_usage_daily TO onehub_data_api;", "GRANT SELECT, INSERT, UPDATE, DELETE ON api_usage_daily TO onehub_data_api;"]],
    ca: ["PB13-AC-3"], mong: ["PB13 quyền sai: api_usage_daily DELETE"] },
  { o: "thieu-mau", sua: [[MAU, KHOI_KEYS, ""]], mau_do: true, mong: ["PB13 lược đồ mẫu thiếu bảng: api_keys"] },
  { o: "mau-bo-pk", sua: [[MAU, "  CONSTRAINT api_usage_daily_pkey PRIMARY KEY (key_id, day),\n", ""]], mau_do: true,
    mong: ["PB13 lược đồ mẫu lệch ràng buộc: api_usage_daily.api_usage_daily_pkey"] },
  { o: "bo-policy", sua: [[MIG, "CREATE POLICY p_data_api_select ON api_keys FOR SELECT TO onehub_data_api USING (true);\n", ""]],
    ca: ["PB13-AC-3", "PB13-AC-4"], mong: ["PB13 role đọc 0 dòng: api_keys", "PB13 thiếu policy: api_keys"] },
  { o: "bo-revoke", sua: [[MIG, /\nDO \$\$\nDECLARE\n  roles text;[\s\S]*$/, "\n"]], ca: ["PB13-AC-4"], mong: ["PB13 anon có quyền: api_keys"] },
  { o: "khoa-tho", sua: [[MIG, "  revoked_by text,\n", "  revoked_by text,\n  key_raw    text,\n"]], ca: ["PB13-AC-1"],
    mong: ["PB13 cột ngoài bảng: api_keys.key_raw"] },
];

/** Thay đúng MỘT chỗ khớp (chuỗi hay biểu thức); không khớp hoặc khớp nhiều chỗ → null. split/join để «$'» trong chuỗi thay không bị
 *  String.replace hiểu là mẫu thay. */
function thayMot(s, a, b) {
  if (typeof a === "string") return s.split(a).length === 2 ? s.split(a).join(b) : null;
  const g = new RegExp(a.source, a.flags.includes("g") ? a.flags : `${a.flags}g`);
  const n = [...s.matchAll(g)].length;
  return n === 1 ? s.replace(a, () => b) : null;
}

const env = { ...process.env };
delete env.DATABASE_URL;
const chay = (ten, lenh) => spawnSync("bash", [path.join(ROOT, "db", "db-thu.sh"), ten, "--chay-trong", ...lenh], { cwd: ROOT, env, encoding: "utf8", maxBuffer: 64 << 20 });
let sai = "";
let ma = 0;
for (const o of O) {
  const tam = mkdtempSync(path.join(os.tmpdir(), "pb13-pha-"));
  try {
    for (const p of VUNG) {
      mkdirSync(path.dirname(path.join(tam, p)), { recursive: true });
      cpSync(path.join(ROOT, p), path.join(tam, p), { recursive: true });
    }
    symlinkSync(path.join(ROOT, "app"), path.join(tam, "app")); // pg mượn từ app/ như bản thật
    for (const [tep, a, b] of o.sua ?? []) {
      const f = path.join(tam, tep);
      const moi = thayMot(readFileSync(f, "utf8"), a, b);
      if (moi === null) { console.log(`pha: không cấy được ô ${o.o} (${tep}: mẫu sửa không khớp đúng một chỗ)`); sai = o.o; ma = 2; break; }
      writeFileSync(f, moi);
    }
    if (ma === 2) break;
    const k = o.o.replace(/-/g, "");
    const rt = chay(`oneinvest_suite_pb13pha${k}`, ["node", "--test", "--test-reporter=spec", "--test-concurrency=1", path.join(tam, `_acceptance/${SLUG}/probes/luoc-do.test.mjs`)]);
    const rm = chay(`oneinvest_suite_pb13phm${k}`, ["node", path.join(tam, `_acceptance/${SLUG}/probes/mau.mjs`)]);
    const ra = `${rt.stdout ?? ""}\n${rt.stderr ?? ""}\n${rm.stdout ?? ""}\n${rm.stderr ?? ""}`;
    const dong = { o: o.o, test_rc: rt.status, mau_rc: rm.status };
    let dat;
    if (!o.sua) dat = rt.status === 0 && rm.status === 0 && CA_TEST.every((c) => new RegExp(`^\\s*✔ ${c} `, "m").test(ra));
    else {
      dong.ca_do = (o.ca ?? []).every((c) => new RegExp(`^\\s*✖ ${c} `, "m").test(ra)) && (!o.mau_do || rm.status === 1);
      dong.thieu = o.mong.filter((m) => !ra.includes(m));
      dat = dong.ca_do && dong.thieu.length === 0;
    }
    dong.dat = dat;
    console.log(JSON.stringify(dong));
    if (!dat) {
      console.log(ra.split("\n").filter((l) => /^\s*[✔✖] |PB13 |mau:|ℹ (pass|fail)|db-thu|Error/.test(l)).slice(0, 30).join("\n"));
      sai = o.o; ma = 1;
    }
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
  if (sai) break;
}
if (trangThai() !== truoc) { console.log("pha: probe để tạo phẩm trong cây nguồn"); ma = ma || 1; sai = sai || "cay-nguon"; }
if (sai) { console.log(`pha: ô ${sai} sai`); process.exitCode = ma; }
else console.log(`pha: đủ ${O.length} ô; cây nguồn không đổi`);
