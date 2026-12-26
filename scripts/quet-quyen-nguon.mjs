#!/usr/bin/env node
// quet-quyen-nguon.mjs — BT11: tìm chỗ mã tự ghi nguồn nào được hiện, thay vì đọc sổ `source_rights` (pipeline/mappings.yaml).
// Lối ra (app, API, đồng bộ cloud, dựng ảnh): mọi phép so hay danh sách có mã nguồn. Nơi khác: phép loại trừ và danh sách từ hai mã.
// Chỗ không phải quyền hiển thị khai ở quet-quyen-nguon.mien.json, khớp theo CHỮ của dòng; dòng có tên
// nguồn thật thì khai `bam` (băm của dòng) thay cho chữ. Chạy: node scripts/quet-quyen-nguon.mjs
// [--root <cây>]; thoát 0 sạch · 1 có chỗ lạ hay miễn hỏng. CI chạy qua quet-quyen-nguon.test.mjs.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, realpathSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const TEP_MIEN = "scripts/quet-quyen-nguon.mien.json";
const VUNG = ["app/src", "data-api/src", "agent/src", "pipeline", "pipeline/lib", "pipeline/sql", "db/migrations"];
const TEP_SO = "pipeline/mappings.yaml"; // chỉ để thấy danh sách cấm cũ quay lại
const MOT_TANG = new Set(["pipeline"]); // chỉ *.mjs ngay trong pipeline/
const BO = /(^|\/)(node_modules|\.next)\/|\.(test|itest)\.|vocab\.generated\./;
/** Lối ra: chỗ quyết dữ liệu nào rời máy thu hoặc hiện cho người ngoài. */
const LOI_RA = /^(app\/src|data-api\/src)\/|^pipeline\/(sync-cloud|push-ops[\w-]*|anh-cong-khai)\.mjs$|^pipeline\/lib\/(anh-cong-khai|s16-soat)\.mjs$/;

const MA = String.raw`['"\x60]S\d\d['"\x60]`;
const BIEN = String.raw`[\w.?$\[\]]+`; // vế trái của phép so: x, o.source, r?.code
const DANG = [
  // Thứ tự là thứ tự ưu tiên khi hai dạng trùng một chỗ.
  { ten: "khác một mã", moiNoi: true, re: new RegExp(String.raw`(?:!==?|<>)\s*${MA}|${MA}\s*(?:!==?|<>)|(?<!NOT\s+)DISTINCT\s+FROM\s+${MA}|NOT\s+I?LIKE\s+'S\d\d|!\s*\(\s*${BIEN}\s*===?\s*${MA}\s*\)|!\s*\[\s*${MA}\s*\]\s*\.includes`, "gi") },
  { ten: "không thuộc danh sách", moiNoi: true, re: new RegExp(String.raw`NOT\s+IN\s*\(\s*${MA}|(?:<>|!=)\s*ALL\s*\([^)]*?${MA}`, "gi") },
  { ten: "danh sách từ hai mã", moiNoi: true, re: new RegExp(String.raw`${MA}\s*,\s*${MA}|=\s*${MA}\s*(?:\|\||\bOR\b)\s*${BIEN}\s*={1,3}\s*${MA}|['"\x60]\{?S\d\d(?:\s*,\s*S\d\d)+\}?['"\x60]`, "gi") },
  { ten: "bảng bật tắt theo mã", moiNoi: true, re: /['"]?\bS\d\d\b['"]?\s*:\s*(?:true|false)\b/g },
  // «S[0-9]{2}», «S0[1-9]» chỉ kiểm khuôn mã, không chọn nguồn.
  { ten: "khuôn chữ nhiều mã", moiNoi: true, re: /(?<![A-Za-z])S\d?\[(?!0-9\]|1-9\])[\d-]+\]|S\d\d\|S\d\d/g },
  { ten: "danh sách cấm cũ", moiNoi: true, re: /\b(?:SOURCE_HIDDEN|OFFER_HIDDEN_SOURCES|nguon_khong_hien_thi)\b/g },
  { ten: "số bù ở lại máy thu", moiNoi: true, re: /LIKE\s+'ttc-/gi },
  { ten: "trả ảnh không hỏi quyền", moiNoi: true, chiTep: (p, t) => p.startsWith("data-api/src/routes/") && !/quyen\.media|sourcesAllowed\("media"/.test(t), re: /\bsoAnh\(/g },
  { ten: "mã viết thẳng làm cột nguồn", moiNoi: true, chiTep: (p) => p.startsWith("data-api/src/"), re: /'S\d\d'(?:::text)?\s+AS\s+source\b/gi },
  { ten: "bảng riêng của một nguồn", moiNoi: true, chiTep: (p) => p.startsWith("pipeline/") && LOI_RA.test(p), re: /stg_s\d\d/g },
  { ten: "bằng một mã", moiNoi: false, re: new RegExp(String.raw`(?:===?|(?<![<>!=])=)\s*${MA}|${MA}\s*===?|\bIN\s*\(\s*${MA}|\bcase\s+${MA}|startsWith\(\s*['"\x60]S\d\d|NOT\s+DISTINCT\s+FROM\s+${MA}|I?LIKE\s+'S\d\d|\.(?:add|delete)\(\s*${MA}|'\{S\d\d\}'`, "g") },
  { ten: "danh sách một mã", moiNoi: false, re: new RegExp(String.raw`\[\s*${MA}\s*\]`, "g") },
];

const trang = (s) => s.replace(/[^\n]/g, " ");
const TRUOC_REGEX = /(?:^|[=(,:;!&|?{}[+~]|=>|\breturn|\btypeof|\bcase)\s*$/;

/** Bỏ chú thích của JS/TS mà không nhầm «/*», «//» nằm trong chuỗi, khuôn chữ hay biểu thức chính quy. */
function boChuThichJs(chu) {
  let ra = "", i = 0;
  const tang = []; // mỗi `${` đang mở: số ngoặc nhọn chưa đóng bên trong
  const den = (j) => { ra += chu.slice(i, j); i = j; };
  const khuon = () => { // i đứng sau ` mở hoặc sau } đóng một ${…}
    let j = i;
    while (j < chu.length) {
      if (chu[j] === "\\") { j += 2; continue; }
      if (chu[j] === "`") { den(j + 1); return; }
      if (chu[j] === "$" && chu[j + 1] === "{") { den(j + 2); tang.push(0); return; }
      j++;
    }
    den(chu.length);
  };
  while (i < chu.length) {
    const c = chu[i], hai = chu.slice(i, i + 2);
    if (hai === "/*") {
      const k = chu.indexOf("*/", i + 2), j = k < 0 ? chu.length : k + 2;
      ra += trang(chu.slice(i, j)); i = j;
    } else if (hai === "//" && /(?:^|[\s;{}(),])$/.test(ra.slice(-1))) {
      const k = chu.indexOf("\n", i), j = k < 0 ? chu.length : k;
      ra += trang(chu.slice(i, j)); i = j;
    } else if (c === "/" && TRUOC_REGEX.test(ra.slice(ra.lastIndexOf("\n") + 1))) {
      const m = /^\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\[\n])+\//.exec(chu.slice(i, i + 2000));
      den(i + (m ? m[0].length : 1));
    } else if (c === '"' || c === "'") {
      // Chuỗi không qua dòng; dấu nháy lẻ (chữ trong JSX) chỉ được tính là chính nó.
      const m = (c === '"' ? /^"(?:\\[\s\S]|[^"\\\n])*"/ : /^'(?:\\[\s\S]|[^'\\\n])*'/).exec(chu.slice(i, i + 20000));
      den(i + (m ? m[0].length : 1));
    } else if (c === "`") { den(i + 1); khuon(); }
    else if (c === "{" && tang.length) { tang[tang.length - 1]++; den(i + 1); }
    else if (c === "}" && tang.length) {
      if (tang.at(-1) === 0) { tang.pop(); den(i + 1); khuon(); } else { tang[tang.length - 1]--; den(i + 1); }
    } else den(i + 1);
  }
  return ra.replace(/^\s*--[^\n]*/gm, trang); // chú thích của câu SQL nằm trong khuôn chữ
}

/** Bỏ chú thích mà giữ nguyên vị trí dòng. Câu lùi của migration nằm trong chú thích nên cũng rời theo. */
export function boChuThich(chu, sql) {
  if (sql === null) return chu.replace(/#[^\n]*/g, trang);
  if (sql) return chu.replace(/'(?:[^']|'')*'|--[^\n]*|\/\*[\s\S]*?\*\//g, (m) => (m[0] === "'" ? m : trang(m)));
  return boChuThichJs(chu);
}

/** Mọi chỗ ghi cứng trong chữ một tệp: { path, line, dong, dang }, mỗi dòng một chỗ. */
export function quetChu(duong, chu) {
  const t = boChuThich(chu, duong.endsWith(".yaml") ? null : duong.endsWith(".sql")), goc = chu.split("\n"), thay = new Map();
  for (const d of DANG) {
    if ((!d.moiNoi && !LOI_RA.test(duong)) || (d.chiTep && !d.chiTep(duong, t))) continue;
    for (const m of t.matchAll(d.re)) {
      const dau = m.index + Math.max(0, m[0].search(/S\d|S\[/));
      const line = t.slice(0, dau).split("\n").length;
      if (!thay.has(line)) thay.set(line, { path: duong, line, dong: goc[line - 1].trim(), dang: d.ten });
    }
  }
  return [...thay.values()].sort((a, b) => a.line - b.line);
}

function tepCua(root) {
  const ra = [];
  const di = (d, sau) => {
    for (const e of readdirSync(path.join(root, d), { withFileTypes: true })) {
      const p = `${d}/${e.name}`;
      if (BO.test(e.isDirectory() ? `${p}/` : p)) continue;
      if (e.isDirectory()) { if (sau) di(p, true); } else if (/\.(ts|tsx|mts|mjs|js|sql)$/.test(e.name)) ra.push(p);
    }
  };
  for (const v of VUNG) if (existsSync(path.join(root, v))) di(v, !MOT_TANG.has(v));
  return [...new Set([...ra, TEP_SO])].filter((p) => existsSync(path.join(root, p)));
}

export function quet(root = GOC) {
  return tepCua(root).flatMap((p) => quetChu(p, readFileSync(path.join(root, p), "utf8")));
}

export const bam = (dong) => createHash("sha256").update(dong).digest("hex").slice(0, 16);
/** Khoá khớp chỗ quét được với mục miễn. */
export const khoa = (x) => `${x.path}\0${x.bam ?? bam(x.dong)}`;

/** So chỗ quét được với danh sách miễn. */
export function doiChieu(cho, mien) {
  const loi = [], con = new Map(), thayMien = new Set(), goi = (m) => `miễn «${m.path}» · ${m.dong ?? `băm ${m.bam}`}`;
  for (const m of mien) {
    if (!["bt11b", "khac"].includes(m.loai)) loi.push(`${goi(m)}: loại «${m.loai}» lạ, chỉ nhận bt11b, khac`);
    if (!String(m.ly_do ?? "").trim()) loi.push(`${goi(m)}: thiếu lý do`);
    if (thayMien.has(khoa(m))) loi.push(`${goi(m)}: khai hai lần`);
    thayMien.add(khoa(m));
    con.set(khoa(m), { ...m, thay: 0 });
  }
  const la = [];
  for (const c of cho) {
    const m = con.get(khoa(c));
    if (m && m.thay < m.so_lan) m.thay++; else la.push(c);
  }
  for (const m of con.values()) if (m.thay !== m.so_lan) loi.push(`${goi(m)}: khai ${m.so_lan} lần, thấy ${m.thay} — sửa so_lan hoặc xoá mục`);
  return { la, loi, bt11b: mien.filter((m) => m.loai === "bt11b"), khac: mien.filter((m) => m.loai === "khac") };
}

/** Lời báo đỏ: đủ để người gặp nó sửa được mà không phải mở mã của bộ quét. */
export function loiBao({ la, loi }) {
  const ra = la.map((c) => [
    `${c.path}:${c.line}  ${c.dong}`,
    "  là quyền hiển thị thì đọc từ sổ bằng `sourcesAllowed(loại, mặt)`, sổ ở `pipeline/mappings.yaml` khối `source_rights`",
    `  vì lý do khác thì thêm mục này vào \`${TEP_MIEN}\`:`,
    `  ${JSON.stringify({ path: c.path, dong: c.dong, so_lan: la.filter((x) => x.path === c.path && x.dong === c.dong).length, loai: "khac", ly_do: "" })}`,
    `  dòng có tên nguồn thật thì thay "dong" bằng "bam":"${bam(c.dong)}"`,
  ].join("\n"));
  return [...ra, ...loi, ...(ra.length || loi.length ? ["Chạy lại: node --test scripts/quet-quyen-nguon.test.mjs"] : [])].join("\n");
}

export const docMien = (root = GOC) => JSON.parse(readFileSync(path.join(root, TEP_MIEN), "utf8"));

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf("--root");
  const root = i > 0 ? path.resolve(process.argv[i + 1]) : GOC;
  const kq = doiChieu(quet(root), docMien());
  const bao = loiBao(kq);
  if (bao) console.error(bao);
  const dem = (ds) => ds.reduce((n, m) => n + m.so_lan, 0);
  console.log(`chỗ khai quyền ngoài sổ: ${kq.la.length} · BT11b: ${dem(kq.bt11b)} · lý do khác: ${dem(kq.khac)}`);
  process.exit(bao ? 1 : 0);
}
