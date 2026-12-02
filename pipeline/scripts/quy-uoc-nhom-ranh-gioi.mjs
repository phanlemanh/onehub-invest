// quy-uoc-nhom-ranh-gioi.mjs — hồ sơ quy-uoc-nhom-do-theo-nhom (GCQ1), AC-8: vòng này KHÔNG ghi tin, phát biểu, nhãn, thẻ địa chỉ, và
// transform không đọc quy ước. Ba luật trên diff của nhánh so với điểm tách khỏi base (đếm cả tệp chưa theo dõi):
//   ghi_bang_cam — dòng thêm mang câu ghi (INSERT INTO · UPDATE · DELETE FROM) nhắm sale_offer_records, field_assertions, eval_labels,
//                  eval_label_items, group_address_cards. Không ngoại lệ cho mã chạy: lát mới đi qua câu chèn eval_label_items đã có
//                  trên base. Tệp thước (tests/, *.test.mjs, *.itest.mjs, *-fixture.mjs) và chính tệp này không tính: fixture phải
//                  chèn thẻ, nhãn để dựng ca, và chúng chạy trong BEGIN … ROLLBACK trên DB của riêng lượt.
//   tep_cam      — pipeline/transform-zalo.mjs hay pipeline/sync-cloud.mjs đổi.
//   ten_nguon    — tên nguồn thật MỚI theo tệp: với mỗi tệp đổi và mỗi tên, số lần xuất hiện ở cây làm việc trừ số lần ở merge-base;
//                  phần tăng cộng dồn (đọc source_registry local, chỉ đọc, không in tên; danh sách rỗng → thoát 1). Tên có sẵn trên
//                  main mà tệp sinh chép lại (LO-TRINH.html) không tính — đó là nợ riêng (GS phán 02/12, sổ quyết định GCQ1).
//   node pipeline/scripts/quy-uoc-nhom-ranh-gioi.mjs --base origin/main
//   node pipeline/scripts/quy-uoc-nhom-ranh-gioi.mjs --doi-chung   ba cây tạm, mỗi luật một bản phá; mỗi bản phải đỏ đúng tên luật của nó
//                                                                  và chỉ luật đó, thiếu một là cả lệnh đỏ; thêm bản xanh «chép lại»:
//                                                                  tệp có sẵn tên, viết lại dòng giữ đúng số lần tên → 0 luật đỏ
// Khuôn: gia-tot-toa-ranh-gioi.mjs (CG11).
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

const git = (root, ...a) => execFileSync("git", ["-C", root, ...a], { encoding: "utf8", maxBuffer: 64 << 20 });

export const BANG_CAM = Object.freeze(["sale_offer_records", "field_assertions", "eval_labels", "eval_label_items", "group_address_cards"]);
export const TEP_CAM = Object.freeze([/^pipeline\/transform-zalo\.mjs$/, /^pipeline\/sync-cloud\.mjs$/]);
const CAU_GHI = new RegExp(`\\b(?:INSERT\\s+INTO|UPDATE|DELETE\\s+FROM)\\s+(?:ONLY\\s+)?(?:public\\.)?(?:${BANG_CAM.join("|")})\\b`, "i");
const TEP_THUOC = /(?:^|\/)tests\/|\.i?test\.mjs$|-fixture\.mjs$|^pipeline\/scripts\/quy-uoc-nhom-ranh-gioi\.mjs$/;
export const LUAT = Object.freeze(["ghi_bang_cam", "tep_cam", "ten_nguon"]);

/** Số lần một mẫu tên khớp trong chữ (chữ thường). */
const demLan = (m, chu) => (chu.toLowerCase().match(m) ?? []).length;

/**
 * Đếm thuần trên danh sách tệp đổi + dòng thêm theo tệp + nội dung trước/sau theo tệp.
 * ten_nguon = Σ tệp Σ tên max(0, lần ở sau − lần ở trước): chỉ tên nhánh thêm vào, tên có sẵn ở merge-base không tính.
 */
export function dem({ tep, themTheoTep, noiDungTheoTep, tenNguon }) {
  const mau = tenNguon.map((t) => new RegExp(`(?<![a-z0-9_./-])${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9_./-])`, "g"));
  const ghi = Object.entries(themTheoTep).filter(([f]) => !TEP_THUOC.test(f))
    .flatMap(([f, d]) => d.filter((l) => CAU_GHI.test(l)).map(() => f));
  let ten = 0;
  for (const { truoc, sau } of Object.values(noiDungTheoTep)) {
    for (const m of mau) ten += Math.max(0, demLan(m, sau) - demLan(m, truoc));
  }
  const cham = tep.filter((f) => TEP_CAM.some((m) => m.test(f)));
  return { ghi_bang_cam: ghi.length, tep_cam: cham.length, ten_nguon: ten, tep_ghi: [...new Set(ghi)], cham };
}

export function docDiff(root, base) {
  const moi = git(root, "ls-files", "--others", "--exclude-standard").split("\n").filter(Boolean);
  const tep = [...new Set([...git(root, "diff", "--name-only", base).split("\n"), ...moi].filter(Boolean))];
  const themTheoTep = {};
  let hien = null;
  for (const l of git(root, "diff", "-U0", base).split("\n")) {
    if (l.startsWith("+++ ")) hien = l.slice(6);
    else if (l.startsWith("+") && hien) (themTheoTep[hien] ??= []).push(l.slice(1));
  }
  for (const f of moi) themTheoTep[f] = readFileSync(join(root, f), "utf8").split("\n");
  const doc = (f) => { try { return readFileSync(join(root, f), "utf8"); } catch { return ""; } };
  const docBase = (f) => {
    try {
      return execFileSync("git", ["-C", root, "show", `${base}:${f}`], { encoding: "utf8", maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "ignore"] });
    } catch {
      return ""; // tệp mới của nhánh: không có ở merge-base
    }
  };
  const noiDungTheoTep = Object.fromEntries(tep.map((f) => [f, { truoc: docBase(f), sau: doc(f) }]));
  return { tep, themTheoTep, noiDungTheoTep };
}

async function tenNguonLocal() {
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  try {
    await c.query("SET default_transaction_read_only = on");
    const { rows } = await c.query("SELECT real_name FROM source_registry WHERE real_name IS NOT NULL");
    return rows.map((r) => String(r.real_name).toLowerCase().trim()).filter((t) => t.length >= 4);
  } finally {
    await c.end();
  }
}

function cayTam(fn, goc) {
  const tam = mkdtempSync(join(tmpdir(), "gcq1-ranh-gioi-"));
  try {
    git(tam, "init", "-q");
    const tz = join(tam, "pipeline/transform-zalo.mjs");
    mkdirSync(dirname(tz), { recursive: true });
    writeFileSync(tz, "// goc\n");
    if (goc) goc(tam);
    git(tam, "add", ".");
    git(tam, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "base");
    fn(tam, tz);
    return docDiff(tam, "HEAD");
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
}

/**
 * Ba bản phá, mỗi luật một bản, cộng một bản xanh «chép lại» (tệp sinh viết lại dòng có sẵn tên, số lần không đổi → 0 luật đỏ);
 * trả kết quả từng bản và cờ «đúng cả bốn». Tên nguồn chỉ đi vào cây tạm, không in.
 */
export function doiChung(tenNguon) {
  const cauGhi = ["INSERT", "INTO", BANG_CAM[1]].join(" "); // dựng chuỗi để tệp này không tự mang câu ghi
  const ban = {
    ghi_bang_cam: cayTam((t) => {
      mkdirSync(join(t, "pipeline/lib"), { recursive: true });
      writeFileSync(join(t, "pipeline/lib/pha.mjs"), `await c.query("${cauGhi} (subject_key) VALUES ($1)");\n`);
    }),
    tep_cam: cayTam((_t, tz) => writeFileSync(tz, "// sua\n")),
    ten_nguon: cayTam((t) => writeFileSync(join(t, "moi.mjs"), `const x = "${tenNguon[0]}";\n`)),
  };
  const kq = {};
  let ok = true;
  for (const luat of LUAT) {
    const d = dem({ ...ban[luat], tenNguon });
    kq[luat] = d;
    const dungTen = d[luat] > 0 && LUAT.filter((l) => l !== luat).every((l) => d[l] === 0);
    if (!dungTen) ok = false;
  }
  const chepLai = cayTam(
    (t) => writeFileSync(join(t, "sinh.html"), `<p>tien do 5</p><p>${tenNguon[0]} ${tenNguon[0]}</p>\n`),
    (t) => writeFileSync(join(t, "sinh.html"), `<p>tien do 4</p><p>${tenNguon[0]} ${tenNguon[0]}</p>\n`),
  );
  kq.chep_lai = dem({ ...chepLai, tenNguon });
  if (LUAT.some((l) => kq.chep_lai[l] !== 0)) ok = false;
  return { ok, kq };
}

async function main() {
  const a = process.argv.slice(2);
  const tenNguon = await tenNguonLocal();
  if (tenNguon.length === 0) {
    console.log("KẾT: không đọc được tên nguồn nào từ source_registry — không soát được, không cho qua");
    return 1;
  }
  if (a.includes("--doi-chung")) {
    const { ok, kq } = doiChung(tenNguon);
    for (const luat of LUAT) {
      const d = kq[luat];
      console.log(`doi-chung ${luat}: ghi_bang_cam=${d.ghi_bang_cam} tep_cam=${d.tep_cam} ten_nguon=${d.ten_nguon} → ${d[luat] > 0 ? `đỏ ${luat}` : "KHÔNG đỏ"}`);
    }
    const x = kq.chep_lai;
    console.log(`doi-chung chep_lai: ghi_bang_cam=${x.ghi_bang_cam} tep_cam=${x.tep_cam} ten_nguon=${x.ten_nguon} → ${LUAT.every((l) => x[l] === 0) ? "xanh" : "ĐỎ"}`);
    console.log(ok ? "KẾT: đối chứng đỏ đúng cả ba luật, bản chép lại xanh" : "KẾT: đối chứng hỏng — có luật không đỏ, đỏ sai tên, hay bản chép lại đỏ");
    return ok ? 0 : 1;
  }
  const i = a.indexOf("--base");
  const root = git(process.cwd(), "rev-parse", "--show-toplevel").trim();
  const base = git(root, "merge-base", "HEAD", i >= 0 ? a[i + 1] : "origin/main").trim();
  const kq = dem({ ...docDiff(root, base), tenNguon });
  console.log(`ghi_bang_cam=${kq.ghi_bang_cam}${kq.tep_ghi.length ? ` (${kq.tep_ghi.join(", ")})` : ""}`);
  console.log(`tep_cam=${kq.tep_cam}${kq.cham.length ? ` (${kq.cham.join(", ")})` : ""}`);
  console.log(`ten_nguon=${kq.ten_nguon}`);
  const hong = kq.ghi_bang_cam || kq.tep_cam || kq.ten_nguon;
  console.log(hong ? "KẾT: vượt ranh giới" : "KẾT: trong ranh giới");
  return hong ? 1 : 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((m) => process.exit(m), (e) => { console.error(e.message ?? e); process.exit(2); });
}
