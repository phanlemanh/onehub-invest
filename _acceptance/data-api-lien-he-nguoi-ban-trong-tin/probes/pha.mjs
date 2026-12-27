#!/usr/bin/env node
// pha.mjs — chiều đỏ của PB18 (AC-9, eval E9). Chép data-api sang thư mục tạm (KHÔNG ghi cây nguồn), cấy một lỗi mỗi ô, rồi chạy
// test/lien-he-nguoi-ban.test.ts của bản chép trên một cụm PostGIS dùng một lần (db/db-thu.sh --chay-trong). Tám ô:
//   goc              — không đổi: bảy ca PB18 xanh.
//   bo-l3            — khối cho mọi khoá: AC-2 đỏ «PB18 lộ liên hệ khi thiếu L3».
//   bo-tran          — không giới hạn số khối: AC-3 đỏ «PB18 hạn mức liên hệ sai».
//   doc-sao          — đọc người bán bằng to_jsonb(o) trả mọi cột: AC-5 đỏ «PB18 lộ trường cấm».
//   s02-lot          — điều kiện nguồn hiển thị của route và câu liên hệ luôn đúng: AC-5 đỏ «PB18 lộ trường cấm».
//   sai-can-cu       — phoneBasis luôn posted: AC-4 đỏ «PB18 phoneBasis sai: linked».
//   khong-khoa-khach — bỏ khoá tư vấn của câu giành: AC-3 đỏ «PB18 hạn mức liên hệ sai: dong-thoi».
//   bo-tran-chi-tiet — đường chi tiết không so trần: AC-3 đỏ «PB18 hạn mức liên hệ sai: chi-tiet».
// Mỗi ô một dòng JSON; cuối «pha: đủ 8 ô; cây nguồn không đổi» (thoát 0) hay «pha: ô <tên> sai» (thoát 1); mẫu cấy không khớp đúng
// một chỗ → thoát 2. Cụm dùng một lần dựng hỏng trước khi ca nào chạy → dựng lại tối đa hai lần, in ra; vẫn hỏng → thoát 2, không
// tính là ô sai. Đã có dù chỉ một dòng ca (✔ hay ✖) thì không chạy lại (HT106).
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
// Ca PB18-AC-7 đọc README của data-api và pipeline/mappings.yaml theo gốc cây, nên bản chép tạm phải có cả hai.
const VUNG = ["data-api/src", "data-api/test", "data-api/scripts", "data-api/package.json", "data-api/tsconfig.json",
  "data-api/README.md", "pipeline/mappings.yaml",
  // Ca AC-5 rút tên cột cấm thứ ba từ db/migrations qua bộ đọc tầng A (hồ sơ ci-main-do-sau-pb16-pb18, 06/12).
  "scripts/lib/tier-a-source-names.mjs", "pipeline/lib/mask-source-names.mjs", "db/migrations"];
const trangThai = () => execFileSync("git", ["-C", ROOT, "status", "--porcelain", "--untracked-files=all", "--", ...VUNG], { encoding: "utf8" });
const truoc = trangThai();
const LH = "data-api/src/lib/lien-he.ts";
const RT = "data-api/src/routes/listings.ts";
const CA_TEST = ["PB18-AC-1", "PB18-AC-2", "PB18-AC-3", "PB18-AC-4", "PB18-AC-5", "PB18-AC-6", "PB18-AC-7"];

const O = [
  { o: "goc" },
  { o: "bo-l3", sua: [[LH, '  if (!k || !k.layers.includes("L3") || k.dailyContactQuota == null) return;', '  if (!k || k.dailyContactQuota == null) return;']],
    ca: ["PB18-AC-2"], mong: ["PB18 lộ liên hệ khi thiếu L3"] },
  { o: "bo-tran", sua: [[LH, "  const duoc = new Set(can.slice(0, lay).map((r) => String(r.k)));", "  const duoc = new Set(can.map((r) => String(r.k)));"]],
    ca: ["PB18-AC-3"], mong: ["PB18 hạn mức liên hệ sai"] },
  { o: "doc-sao", sua: [[LH, "`SELECT o.offer_id, o.seller_name, o.seller_phone, o.seller_phone_inferred FROM sale_offers o", "`SELECT o.offer_id, o.seller_name, o.seller_phone, o.seller_phone_inferred, to_jsonb(o) AS goc FROM sale_offers o"],
      [LH, "  return { memberFullName: ten, memberPreferredPhone: so,", "  return { goc: r.goc, memberFullName: ten, memberPreferredPhone: so,"],
      [LH, "export type ListAgent = { memberFullName", "export type ListAgent = { goc?: unknown; memberFullName"]],
    ca: ["PB18-AC-5"], mong: ["PB18 lộ trường cấm"] },
  { o: "s02-lot", sua: [[RT, "const dieuKienNguon = (ds: readonly string[], cot = \"o.source\") => `${cot} = ANY(ARRAY[${ds.map((s) => `'${s}'`).join(\", \")}]::text[])`;", "const dieuKienNguon = (ds: readonly string[], cot = \"o.source\") => (ds.length && cot ? \"true\" : \"true\");"]],
    ca: ["PB18-AC-5"], mong: ["PB18 lộ trường cấm"] },
  { o: "sai-can-cu", sua: [[LH, '(r.seller_phone_inferred === true ? "linked" : "posted")', '"posted"']], ca: ["PB18-AC-4"], mong: ["PB18 phoneBasis sai: linked"] },
  { o: "khong-khoa-khach", sua: [[LH, "    await c.query(\"SELECT pg_advisory_xact_lock(hashtextextended('lh:' || $1, 15))\", [clientId]);\n", ""]],
    ca: ["PB18-AC-3"], mong: ["PB18 hạn mức liên hệ sai: dong-thoi"] },
  { o: "bo-tran-chi-tiet", sua: [[RT, "  const data = await dungTrang(rows, quyen.media);\n  await ganLienHe(c, rows, data, NGUON_HIEN.ban);\n  return c.json({ data: data[0] });",
      "  const data = await dungTrang(rows, quyen.media);\n  await ganLienHe(c, rows, data, NGUON_HIEN.ban);\n  { const b = (await import(\"../lib/lien-he.js\")); const q = await pool.query(\"SELECT seller_name, seller_phone, seller_phone_inferred FROM sale_offers WHERE offer_id = $1\", [rows[0].k]); const kb = b.khoiLienHe(q.rows[0] ?? {}); if (kb && c.get(\"apiKey\")?.layers.includes(\"L3\")) data[0].listAgent = kb; }\n  return c.json({ data: data[0] });"]],
    ca: ["PB18-AC-3"], mong: ["PB18 hạn mức liên hệ sai: chi-tiet"] },
];

function thayMot(s, a, b) {
  if (typeof a === "string") return s.split(a).length === 2 ? s.split(a).join(b) : null;
  const g = new RegExp(a.source, a.flags.includes("g") ? a.flags : `${a.flags}g`);
  return [...s.matchAll(g)].length === 1 ? s.replace(a, () => b) : null;
}

/** Lượt hỏng ở bước dựng cụm, chưa ca nào chạy: không nói gì về ô đang đo. */
const chuaDo = (ra) => /^db-thu: dựng (DB trống từ migration|container \S+) lỗi/m.test(ra) && !/^\s*[✔✖] /m.test(ra);
if (!chuaDo("db-thu: dựng DB trống từ migration lỗi (mã 1)\nError: x") || chuaDo("✖ PB18-AC-5 x (1ms)\ndb-thu: dựng DB trống từ migration lỗi (mã 1)") || chuaDo("✖ PB18-AC-5 x (1ms)")) {
  console.log("pha: thước không đỏ — ca đã chạy mà vẫn được dựng lại"); process.exit(1);
}
const env = { ...process.env };
delete env.DATABASE_URL;
let sai = "";
let ma = 0;
for (const o of O) {
  const tam = mkdtempSync(path.join(os.tmpdir(), "pb18-pha-"));
  try {
    for (const p of VUNG) {
      mkdirSync(path.dirname(path.join(tam, p)), { recursive: true });
      cpSync(path.join(ROOT, p), path.join(tam, p), { recursive: true });
    }
    symlinkSync(path.join(ROOT, "data-api", "node_modules"), path.join(tam, "data-api", "node_modules"));
    for (const [tep, a, b] of o.sua ?? []) {
      const f = path.join(tam, tep);
      const moi = thayMot(readFileSync(f, "utf8"), a, b);
      if (moi === null) { console.log(`pha: không cấy được ô ${o.o} (${tep}: mẫu sửa không khớp đúng một chỗ)`); sai = o.o; ma = 2; break; }
      writeFileSync(f, moi);
    }
    if (ma === 2) break;
    const k = o.o.replace(/-/g, "");
    const chay = () => spawnSync("bash", [path.join(ROOT, "db", "db-thu.sh"), `oneinvest_suite_pb18pha${k}`, "--chay-trong", "sh", "-c",
      `cd '${path.join(tam, "data-api")}' && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/lien-he-nguoi-ban.test.ts`],
      { cwd: ROOT, env, encoding: "utf8", maxBuffer: 64 << 20 });
    let r = chay(), ra = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
    for (let lan = 1; lan <= 2 && chuaDo(ra); lan++) {
      console.log(`pha: ô ${o.o} — cụm dùng một lần dựng hỏng, chưa ca nào chạy; dựng lại lần ${lan}`);
      r = chay(); ra = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
    }
    if (chuaDo(ra)) { console.log(`pha: không đo được ô ${o.o} — cụm dùng một lần dựng hỏng ba lần`); sai = o.o; ma = 2; break; }
    const coCa = (dau, c) => new RegExp(`^\\s*${dau} ${c.replace(/[-]/g, "\\-")} `, "m").test(ra);
    const dong = { o: o.o, rc: r.status };
    let dat;
    if (!o.sua) dat = r.status === 0 && CA_TEST.every((c) => coCa("✔", c));
    else {
      dong.ca_do = o.ca.every((c) => coCa("✖", c));
      dong.thieu = o.mong.filter((m) => !ra.includes(m));
      dat = r.status !== 0 && dong.ca_do && dong.thieu.length === 0;
    }
    dong.dat = dat;
    console.log(JSON.stringify(dong));
    if (!dat) {
      console.log(ra.split("\n").filter((l) => /^\s*[✔✖] |PB18 |ℹ (pass|fail)|db-thu|Error/.test(l)).slice(0, 40).join("\n"));
      sai = o.o; ma = 1;
    }
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
  if (sai) break;
}
if (trangThai() !== truoc) { console.log("pha: probe để tạo phẩm trong cây nguồn"); ma = ma || 1; sai = sai || "cay-nguon"; }
if (sai) { console.log(ma === 2 ? `pha: không đo được ô ${sai}` : `pha: ô ${sai} sai`); process.exitCode = ma; }
else console.log(`pha: đủ ${O.length} ô; cây nguồn không đổi`);
