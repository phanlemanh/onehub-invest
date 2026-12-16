#!/usr/bin/env node
// sau-so.mjs — BT1 bảng sáu số của nền: in sáu số của chặng 2 (ADR-0020), chế độ CHỈ ĐO.
//
//   node scripts/ranh-gioi/sau-so.mjs                 bảng sáu số
//   node scripts/ranh-gioi/sau-so.mjs --chi-tiet 4    từng mục của số 2, 3, 4, 6 (hoặc «test»: tệp xếp vào test nhờ mẫu thư mục)
//   node scripts/ranh-gioi/sau-so.mjs --json          máy đọc (không mang giờ chạy: hai lượt trên cùng cây ra cùng byte)
//   node scripts/ranh-gioi/sau-so.mjs --so-moc        kèm chênh lệch so mốc nền (moc-nen.json)
//   node scripts/ranh-gioi/sau-so.mjs --ci            dùng trong CI: in bảng, chênh lệch, ghi $GITHUB_STEP_SUMMARY, LUÔN thoát 0
//   node scripts/ranh-gioi/sau-so.mjs --goc <dir> --ghi-moc   đo cây khác (worktree ở sha của main), ghi mốc nền
//   --luat <tệp>                                       dùng bảng luật khác (thử thước hỏng)
//
// Thoát 0 với mọi giá trị số; thoát 2 khi thước hỏng (bảng luật sai khuôn, không nạp được TypeScript, không đọc được git).
// Nhập mã đọc bằng cây cú pháp của TypeScript (ts.createSourceFile), không regex: chuỗi, chú thích, template, path.join
// không phải nút nhập nên không vào số 4. Bảng luật: luat.json cạnh tệp này. Hồ sơ: _acceptance/bang-sau-so-cua-nen/.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const KHO_CONG_CU = path.resolve(DAY, "../..");
export const TEP_LUAT = path.join(DAY, "luat.json");
export const TEP_MOC = path.join(DAY, "moc-nen.json");

export class LoiThuoc extends Error {
  constructor(msg) {
    super(msg);
    this.name = "LoiThuoc";
  }
}

const LA_MA = /\.(mjs|cjs|js|jsx|ts|tsx|mts|cts)$/;
const LA_SHELL = /\.sh$/;
const DUOI_GIAI = ["", ".ts", ".tsx", ".mts", ".mjs", ".cjs", ".js", ".jsx", "/index.ts", "/index.tsx", "/index.mjs", "/index.js"];

// ---------- bảng luật ----------

const laMangChuoi = (x) => Array.isArray(x) && x.every((v) => typeof v === "string");

export function napLuat(tep = TEP_LUAT) {
  let raw;
  try {
    raw = readFileSync(tep, "utf8");
  } catch (e) {
    throw new LoiThuoc(`không đọc được bảng luật ${tep}: ${e.message}`);
  }
  let luat;
  try {
    luat = JSON.parse(raw);
  } catch (e) {
    throw new LoiThuoc(`bảng luật ${tep} không phải JSON: ${e.message}`);
  }
  kiemLuat(luat, tep);
  return luat;
}

export function kiemLuat(luat, tep = "bảng luật") {
  const sai = (m) => {
    throw new LoiThuoc(`bảng luật ${tep} sai khuôn: ${m}`);
  };
  if (!luat || typeof luat !== "object") sai("không phải đối tượng");
  if (!laMangChuoi(luat.khoi) || luat.khoi.length === 0) sai("«khoi» phải là danh sách tên khối");
  for (const k of luat.khoi) {
    if (typeof luat.tang?.[k] !== "string") sai(`khối «${k}» chưa gắn tầng trong «tang»`);
    if (!laMangChuoi(luat.duoc_phep?.[k])) sai(`khối «${k}» thiếu danh sách «duoc_phep»`);
    for (const d of luat.duoc_phep[k]) if (!luat.khoi.includes(d)) sai(`«duoc_phep.${k}» trỏ khối lạ «${d}»`);
  }
  if (!luat.ngoai_khoi || typeof luat.ngoai_khoi !== "object") sai("thiếu «ngoai_khoi»");
  if (!laMangChuoi(luat.mau_test?.thu_muc) || !laMangChuoi(luat.mau_test?.duoi)) sai("«mau_test» cần «thu_muc» và «duoi»");
  const g = luat.goi_model;
  if (!laMangChuoi(g?.goi) || !laMangChuoi(g?.tien_to_goi) || !laMangChuoi(g?.chuoi)) sai("«goi_model» cần «goi», «tien_to_goi», «chuoi»");
  if (!laMangChuoi(luat.tep_thu)) sai("«tep_thu» phải là danh sách tên tệp");
  if (!laMangChuoi(luat.buoc_thu)) sai("«buoc_thu» phải là danh sách chuỗi");
  if (!luat.khong_phai_che_bien || typeof luat.khong_phai_che_bien !== "object") sai("thiếu «khong_phai_che_bien»");
  const b = luat.so_luot_chay?.bang;
  if (!luat.so_luot_chay || !(b === null || (typeof b === "string" && /^[a-z_][a-z0-9_]*$/.test(b)))) sai("«so_luot_chay.bang» phải là null hoặc tên bảng");
  const h = luat.hop_dong_thu;
  if (!laMangChuoi(h?.ban_may_kiem) || !laMangChuoi(h?.test_ben_thu) || !laMangChuoi(h?.test_ben_nap)) sai("«hop_dong_thu» cần ba danh sách");
  if (!Array.isArray(luat.sau_so) || luat.sau_so.length !== 6) sai("«sau_so» phải có đúng sáu số");
  luat.sau_so.forEach((s, i) => {
    if (s?.so !== i + 1 || typeof s.ten !== "string" || typeof s.dich !== "string") sai(`«sau_so[${i}]» cần so=${i + 1}, ten, dich`);
  });
  return luat;
}

export const bamLuat = (luat) => createHash("sha256").update(JSON.stringify(luat)).digest("hex");

// ---------- TypeScript mượn ----------

export function napTs(goc = KHO_CONG_CU) {
  const ung = [path.join(goc, "app/package.json")];
  try {
    const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], {
      cwd: goc,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    ung.push(path.join(path.dirname(common), "app/package.json"));
  } catch {
    /* không phải git checkout — chỉ thử app/ cạnh công cụ */
  }
  for (const p of ung) {
    try {
      const ts = createRequire(p)("typescript");
      if (typeof ts?.createSourceFile === "function") return ts;
    } catch {
      /* thử ứng viên kế */
    }
  }
  throw new LoiThuoc(`không nạp được TypeScript (đã thử ${ung.join(", ")}) — chạy \`cd app && npm ci\``);
}

// ---------- đọc chỗ nhập ----------

const laChuoiTinh = (ts, n) => n && (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n));

/**
 * Đọc một tệp mã bằng cây cú pháp. Trả về:
 *  nhap: mọi chỗ nhập (cả gói lẫn đường tương đối) {duong, dong, chiKieu, dang}
 *  chuoi: chữ của mọi nút chuỗi và template (dùng cho dấu hiệu gọi model)
 *  loi: số lỗi cú pháp (khác 0 → tệp đọc được một phần, báo cảnh báo)
 */
export function phanTich(ts, tep, noiDung) {
  const kind = tep.endsWith(".tsx")
    ? ts.ScriptKind.TSX
    : /\.(ts|mts|cts)$/.test(tep)
      ? ts.ScriptKind.TS
      : tep.endsWith(".jsx")
        ? ts.ScriptKind.JSX
        : ts.ScriptKind.JS;
  const sf = ts.createSourceFile(tep, noiDung, ts.ScriptTarget.Latest, true, kind);
  const dongCua = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const khaiBao = tep.endsWith(".d.ts");

  // tên biến do createRequire tạo: `const require = createRequire(import.meta.url)`, `const req = createRequire(...)`
  const tenRequire = new Set(["require"]);
  const gomTen = (n) => {
    if (
      ts.isVariableDeclaration(n) &&
      ts.isIdentifier(n.name) &&
      n.initializer &&
      ts.isCallExpression(n.initializer) &&
      ts.isIdentifier(n.initializer.expression) &&
      n.initializer.expression.text === "createRequire"
    ) {
      tenRequire.add(n.name.text);
    }
    ts.forEachChild(n, gomTen);
  };
  gomTen(sf);

  const nhap = [];
  const chuoi = [];
  const them = (duong, n, chiKieu, dang) => nhap.push({ duong, dong: dongCua(n), chiKieu: khaiBao || chiKieu, dang });
  const di = (n) => {
    if (ts.isImportDeclaration(n) && laChuoiTinh(ts, n.moduleSpecifier)) {
      them(n.moduleSpecifier.text, n, !!n.importClause?.isTypeOnly, "import");
    } else if (ts.isExportDeclaration(n) && n.moduleSpecifier && laChuoiTinh(ts, n.moduleSpecifier)) {
      them(n.moduleSpecifier.text, n, !!n.isTypeOnly, "export");
    } else if (
      ts.isImportEqualsDeclaration(n) &&
      ts.isExternalModuleReference(n.moduleReference) &&
      laChuoiTinh(ts, n.moduleReference.expression)
    ) {
      them(n.moduleReference.expression.text, n, !!n.isTypeOnly, "require");
    } else if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument) && laChuoiTinh(ts, n.argument.literal)) {
      them(n.argument.literal.text, n, true, "import()");
    } else if (ts.isCallExpression(n) && n.arguments.length >= 1 && laChuoiTinh(ts, n.arguments[0])) {
      if (n.expression.kind === ts.SyntaxKind.ImportKeyword) them(n.arguments[0].text, n, false, "import()");
      else if (ts.isIdentifier(n.expression) && tenRequire.has(n.expression.text)) them(n.arguments[0].text, n, false, "require");
    }
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) {
      chuoi.push(n.text);
    }
    ts.forEachChild(n, di);
  };
  di(sf);
  return { nhap, chuoi, loi: sf.parseDiagnostics?.length ?? 0 };
}

export const docNhap = (ts, tep, noiDung) => phanTich(ts, tep, noiDung).nhap;

// ---------- tiện ích cây ----------

function lietTep(goc) {
  try {
    return execFileSync("git", ["ls-files", "-z"], { cwd: goc, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] })
      .split("\0")
      .filter(Boolean)
      .sort();
  } catch (e) {
    throw new LoiThuoc(`không liệt được tệp của ${goc} bằng git ls-files: ${String(e.stderr || e.message).trim()}`);
  }
}

function shaCua(goc) {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { cwd: goc, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

/** "thu_muc" khi tệp nằm dưới thư mục mẫu test, "duoi" khi tên khớp đuôi test, false khi là tệp chạy thật. */
export function laTest(p, luat) {
  const phan = p.split("/");
  if (phan.slice(0, -1).some((d) => luat.mau_test.thu_muc.includes(d))) return "thu_muc";
  const ten = phan[phan.length - 1];
  if (luat.mau_test.duoi.some((s) => ten.includes(s))) return "duoi";
  return false;
}

function giai(tu, duong, coTep) {
  const goc = path.posix.normalize(path.posix.join(path.posix.dirname(tu), duong));
  if (goc.startsWith("../")) return null;
  for (const d of DUOI_GIAI) if (coTep.has(goc + d)) return goc + d;
  const boJs = goc.replace(/\.(js|mjs|cjs|jsx)$/, "");
  for (const d of [".ts", ".tsx", ".mts", ".cts"]) if (coTep.has(boJs + d)) return boJs + d;
  return null;
}

// bỏ chú thích dòng của shell: dòng mở bằng #, và « # …» cuối dòng
const boChuThichShell = (d) => {
  if (d.trimStart().startsWith("#")) return "";
  const i = d.search(/\s#\s/);
  return i >= 0 ? d.slice(0, i) : d;
};
// bỏ chú thích của plist/XML
const boChuThichXml = (s) => s.replace(/<!--[\s\S]*?-->/g, "");

const docTep = (goc, p) => readFileSync(path.join(goc, p), "utf8");

// ---------- đo ----------

export function doSauSo(goc, { luat, ts }) {
  kiemLuat(luat);
  const tep = lietTep(goc);
  const coTep = new Set(tep);
  const khoiCua = (p) => {
    const k = p.split("/")[0];
    return p.includes("/") && luat.khoi.includes(k) ? k : null;
  };
  const canhBao = [];
  const tepThu = new Set(luat.tep_thu);

  // khối lạ: thư mục cấp một có mã mà không là khối, không ngoài khối khai, không là thư mục ẩn
  const khoiLa = new Set();
  for (const p of tep) {
    if (!p.includes("/") || !LA_MA.test(p)) continue;
    const k = p.split("/")[0];
    if (k.startsWith(".") || luat.khoi.includes(k) || k in luat.ngoai_khoi) continue;
    khoiLa.add(k);
  }

  const so2 = new Set();
  const so4 = [];
  let so4Test = 0;
  let so4ChiKieu = 0;
  const g = luat.goi_model;
  const laGoiModel = (d) => g.goi.includes(d) || g.tien_to_goi.some((t) => d.startsWith(t));
  const coChuoiModel = (s) => g.chuoi.some((c) => s.includes(c));

  for (const p of tep) {
    const tu = khoiCua(p);
    if (!tu) continue;
    const ma = LA_MA.test(p);
    const shell = LA_SHELL.test(p);
    if (!ma && !shell) continue;
    let s;
    try {
      s = docTep(goc, p);
    } catch (e) {
      canhBao.push(`không đọc được ${p}: ${e.code || e.message}`);
      continue;
    }
    const test = laTest(p, luat);
    const xetSo2 = tu !== "agent" && !test;
    if (shell) {
      if (xetSo2 && s.split("\n").some((d) => coChuoiModel(boChuThichShell(d)))) so2.add(p);
      continue;
    }
    if (s.length > 4_000_000) {
      canhBao.push(`bỏ qua ${p}: tệp quá lớn (${s.length} ký tự)`);
      continue;
    }
    const { nhap, chuoi, loi } = phanTich(ts, p, s);
    if (loi > 0) canhBao.push(`${p}: ${loi} lỗi cú pháp — đọc được một phần`);
    if (xetSo2 && (nhap.some((n) => laGoiModel(n.duong)) || chuoi.some(coChuoiModel))) so2.add(p);
    for (const n of nhap) {
      if (!n.duong.startsWith("./") && !n.duong.startsWith("../")) continue;
      const dich = giai(p, n.duong, coTep);
      const den = dich && khoiCua(dich);
      if (!den || den === tu || luat.duoc_phep[tu].includes(den)) continue;
      if (test) so4Test++;
      else if (n.chiKieu) so4ChiKieu++;
      else so4.push({ tep: p, dong: n.dong, dich, canh: `${tu}→${den}` });
    }
  }
  so4.sort((a, b) => a.tep.localeCompare(b.tep) || a.dong - b.dong || a.dich.localeCompare(b.dich));

  // số 3: tệp thu nằm ngoài khối thu
  const so3 = tep.filter((p) => tepThu.has(path.posix.basename(p)) && !p.startsWith("collector/"));
  const thay = new Set(tep.map((p) => path.posix.basename(p)));
  for (const t of luat.tep_thu) if (!thay.has(t)) canhBao.push(`tệp thu đã khai không có trong kho: ${t}`);

  // số 6: tệp mà một lịch pipeline/cron/*.plist chạy, vừa có bước thu vừa có bước chế biến của đường ống
  // (tệp của pipeline/ không phải tệp thu, không nằm trong «khong_phai_che_bien» — cổng vòng đời chỉ hỏi, không chế biến)
  const so6 = new Set();
  const timTep = (chuoiPlist) => {
    if (chuoiPlist.startsWith("__ROOT__/")) {
      const p = chuoiPlist.slice("__ROOT__/".length);
      return coTep.has(p) ? p : null;
    }
    if (coTep.has(chuoiPlist)) return chuoiPlist;
    let tot = null;
    for (const p of tep) if (chuoiPlist.endsWith("/" + p) && (!tot || p.length > tot.length)) tot = p;
    return tot;
  };
  for (const pl of tep.filter((p) => /^pipeline\/cron\/[^/]+\.plist$/.test(p))) {
    const xml = boChuThichXml(docTep(goc, pl));
    const m = xml.match(/<key>ProgramArguments<\/key>\s*<array>([\s\S]*?)<\/array>/);
    if (!m) continue;
    for (const [, sv] of m[1].matchAll(/<string>([^<]*)<\/string>/g)) {
      const dich = timTep(sv.trim());
      if (!dich || dich.endsWith(".plist")) continue;
      let noi;
      try {
        noi = docTep(goc, dich);
      } catch {
        continue;
      }
      const dong = noi.split("\n").map((d) => (d.trimStart().startsWith("//") ? "" : boChuThichShell(d)));
      const coThu = dong.some((d) => luat.tep_thu.some((t) => d.includes(t)) || luat.buoc_thu.some((b) => d.includes(b)));
      const coOng = dong.some((d) =>
        [...d.matchAll(/pipeline\/[A-Za-z0-9_.\/-]*[A-Za-z0-9_-]\.[a-z]{2,4}/g)].some(
          ([x]) => coTep.has(x) && !tepThu.has(path.posix.basename(x)) && !(x in luat.khong_phai_che_bien),
        ),
      );
      if (coThu && coOng) so6.add(dich);
    }
  }

  // số 1: sổ lượt chạy
  const bang = luat.so_luot_chay.bang;
  let hang1;
  const cot = (so) => luat.sau_so[so - 1];
  const hang = (so, gia_tri, trang_thai, ly_do) => ({
    so,
    ten: cot(so).ten,
    gia_tri,
    dich: cot(so).dich,
    trang_thai,
    ...(ly_do ? { ly_do } : {}),
  });
  if (bang === null) {
    hang1 = hang(1, "0%", "chưa có", "chưa có sổ lượt chạy");
  } else {
    const rx = new RegExp(`create\\s+table\\s+(if\\s+not\\s+exists\\s+)?(public\\.)?"?${bang}"?(\\s|\\()`, "i");
    const coMig = tep.some((p) => /^db\/migrations\/[^/]+\.sql$/.test(p) && rx.test(docTep(goc, p)));
    hang1 = coMig
      ? hang(1, null, "chưa đo ở đây", "có sổ; cần DB máy thu, chưa đo ở đây")
      : hang(1, "0%", "chưa có", `chưa có sổ lượt chạy: bảng ${bang} khai trong bảng luật mà không migration nào tạo`);
  }

  // số 5: hợp đồng thu có bản máy kiểm và test ở cả hai phía
  const h = luat.hop_dong_thu;
  const thieu = [];
  for (const [k, ten] of [
    ["ban_may_kiem", "bản máy kiểm"],
    ["test_ben_thu", "test bên thu"],
    ["test_ben_nap", "test bên nạp"],
  ]) {
    if (h[k].length === 0) thieu.push(`chưa khai ${ten}`);
    for (const p of h[k]) if (!coTep.has(p)) thieu.push(`${ten} không có trong kho: ${p}`);
  }
  const hang5 = thieu.length ? hang(5, "chưa có", "chưa có", thieu.join("; ")) : hang(5, "có", "đo được");

  return {
    sha: shaCua(goc),
    luat_bam: bamLuat(luat),
    so: [
      hang1,
      hang(2, so2.size, "đo được"),
      hang(3, so3.length, "đo được"),
      hang(4, so4.length, "đo được"),
      hang5,
      hang(6, so6.size, "đo được"),
    ],
    chi_tiet: {
      so_2: [...so2].sort(),
      so_3: so3,
      so_4: so4,
      so_4_test: so4Test,
      so_4_chi_kieu: so4ChiKieu,
      so_6: [...so6].sort(),
    },
    khoi_la: [...khoiLa].sort(),
    canh_bao: canhBao.sort(),
  };
}

// ---------- in ----------

const giaTriChu = (h) => (h.gia_tri === null ? "—" : String(h.gia_tri));
const trangThaiChu = (h) => (h.ly_do ? `${h.trang_thai} — ${h.ly_do}` : h.trang_thai);

export function inBang(kq) {
  const dong = [
    `Sáu số của nền — chặng 2 (ADR-0020) · cây ${kq.sha ? kq.sha.slice(0, 9) : "chưa commit"} · bảng luật ${kq.luat_bam.slice(0, 8)}`,
    "| # | Số | Giá trị | Đích | Trạng thái |",
    "|---|---|---|---|---|",
    ...kq.so.map((h) => `| ${h.so} | ${h.ten} | ${giaTriChu(h)} | ${h.dich} | ${trangThaiChu(h)} |`),
    `Số 4 đếm riêng, không vào số: trái luật trong test ${kq.chi_tiet.so_4_test} · nhập chỉ kiểu ${kq.chi_tiet.so_4_chi_kieu}`,
  ];
  if (kq.khoi_la.length) dong.push(`Khối lạ (thư mục có mã chưa khai trong luat.json): ${kq.khoi_la.join(", ")}`);
  for (const c of kq.canh_bao) dong.push(`Cảnh báo: ${c}`);
  return dong.join("\n");
}

const khoaSo4 = (x) => `${x.tep} → ${x.dich}`;
const DS = { so_2: (x) => x, so_3: (x) => x, so_4: khoaSo4, so_6: (x) => x };

/** Chênh lệch so mốc nền: giá trị từng số, mục thêm và mục bớt của số 2, 3, 4, 6 (số 4 so theo «tệp → đích»). */
export function soMoc(kq, moc) {
  const so = kq.so.map((h, i) => ({ so: h.so, truoc: moc.so[i]?.gia_tri ?? null, sau: h.gia_tri }));
  const them = {};
  const bot = {};
  for (const [k, khoa] of Object.entries(DS)) {
    const dem = (ds) => ds.reduce((m, x) => m.set(khoa(x), (m.get(khoa(x)) ?? 0) + 1), new Map());
    const a = dem(moc.chi_tiet?.[k] ?? []);
    const b = dem(kq.chi_tiet[k]);
    them[k] = [...b].flatMap(([x, n]) => Array(Math.max(0, n - (a.get(x) ?? 0))).fill(x));
    bot[k] = [...a].flatMap(([x, n]) => Array(Math.max(0, n - (b.get(x) ?? 0))).fill(x));
  }
  // Mốc mang băm bảng luật: khác băm thì hai bên đo theo hai định nghĩa — chênh lệch không chỉ do mã đổi.
  const luat_khac = Boolean(moc.luat_bam) && moc.luat_bam !== kq.luat_bam;
  return { moc_sha: moc.sha, moc_luat_bam: moc.luat_bam ?? null, luat_bam: kq.luat_bam, luat_khac, so, them, bot };
}

/** Câu cảnh báo khi bảng luật lúc đo khác bảng luật của mốc nền; null khi cùng bảng. */
export function canhBaoLuatKhac(chenh) {
  if (!chenh?.luat_khac) return null;
  return `bảng luật đã đổi so với mốc nền (mốc ${chenh.moc_luat_bam.slice(0, 8)}, nay ${chenh.luat_bam.slice(0, 8)}): chênh lệch gồm cả phần do đổi định nghĩa số đo, không chỉ do mã đổi`;
}

const chenhChu = ({ truoc, sau }) =>
  typeof truoc === "number" && typeof sau === "number" ? (sau - truoc === 0 ? "0" : `${sau - truoc > 0 ? "+" : ""}${sau - truoc}`) : truoc === sau ? "0" : "đổi";

export function inChenh(chenh) {
  const dong = [`So mốc nền (cây ${chenh.moc_sha ? chenh.moc_sha.slice(0, 9) : "?"}):`];
  const cb = canhBaoLuatKhac(chenh);
  if (cb) dong.push(`  Cảnh báo: ${cb}`);
  for (const s of chenh.so) dong.push(`  số ${s.so}: ${s.truoc ?? "—"} → ${s.sau ?? "—"} (${chenhChu(s)})`);
  for (const k of Object.keys(DS)) {
    for (const x of chenh.them[k]) dong.push(`  + ${k.replace("_", " ")}: ${x}`);
    for (const x of chenh.bot[k]) dong.push(`  − ${k.replace("_", " ")}: ${x}`);
  }
  return dong.join("\n");
}

export function inTomTatCi(kq, chenh) {
  const dong = [
    "### Sáu số của nền (chỉ đo — ADR-0020, BT1)",
    "",
    `Cây \`${kq.sha ? kq.sha.slice(0, 9) : "?"}\` · mốc nền \`${chenh?.moc_sha ? chenh.moc_sha.slice(0, 9) : "chưa có"}\``,
    "",
    ...(canhBaoLuatKhac(chenh) ? [`> Cảnh báo: ${canhBaoLuatKhac(chenh)}`, ""] : []),
    "| # | Số | Mốc | Bây giờ | Chênh | Đích |",
    "|---|---|---|---|---|---|",
    ...kq.so.map((h, i) => {
      const c = chenh?.so[i];
      return `| ${h.so} | ${h.ten} | ${c ? (c.truoc ?? "—") : "—"} | ${giaTriChu(h)} | ${c ? chenhChu(c) : "—"} | ${h.dich} |`;
    }),
  ];
  if (chenh) {
    const moi = Object.keys(DS).flatMap((k) => chenh.them[k].map((x) => `- mới ở ${k.replace("_", " ")}: \`${x}\``));
    if (moi.length) dong.push("", ...moi);
  }
  if (kq.khoi_la.length) dong.push("", `Khối lạ: ${kq.khoi_la.join(", ")}`);
  return dong.join("\n") + "\n";
}

// ---------- lệnh ----------

/** Giá trị của cờ ở vị trí i; thiếu (hết đối số hoặc gặp cờ khác) thì thước hỏng, không rơi về mặc định. */
function giaTriCo(argv, i, co) {
  const v = argv[i];
  if (v === undefined || v.startsWith("--")) throw new LoiThuoc(`${co} thiếu giá trị`);
  return v;
}

function docCo(argv) {
  const co = { json: false, ci: false, soMoc: false, ghiMoc: false, chiTiet: null, goc: null, luat: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") co.json = true;
    else if (a === "--ci") co.ci = true;
    else if (a === "--so-moc") co.soMoc = true;
    else if (a === "--ghi-moc") co.ghiMoc = true;
    else if (a === "--chi-tiet") co.chiTiet = giaTriCo(argv, ++i, a);
    else if (a === "--goc") co.goc = giaTriCo(argv, ++i, a);
    else if (a === "--luat") co.luat = giaTriCo(argv, ++i, a);
    else throw new LoiThuoc(`cờ lạ: ${a}`);
  }
  // Mốc nền đo trên main: ghi mốc mà không nêu cây thì sẽ ghi số đo của nhánh đang đứng.
  if (co.ghiMoc && co.goc === null) throw new LoiThuoc("--ghi-moc cần --goc <worktree ở sha của main>: mốc nền không đo trên nhánh đang đứng");
  if (co.chiTiet !== null && !["2", "3", "4", "6", "test"].includes(co.chiTiet)) throw new LoiThuoc(`--chi-tiet nhận 2, 3, 4, 6 hoặc test, không nhận «${co.chiTiet}»`);
  return co;
}

function napMoc() {
  if (!existsSync(TEP_MOC)) return null;
  try {
    return JSON.parse(readFileSync(TEP_MOC, "utf8"));
  } catch (e) {
    throw new LoiThuoc(`mốc nền ${TEP_MOC} không đọc được: ${e.message}`);
  }
}

function chay(co) {
  const luat = napLuat(co.luat ?? TEP_LUAT);
  const ts = napTs();
  const goc = path.resolve(co.goc ?? KHO_CONG_CU);
  const kq = doSauSo(goc, { luat, ts });

  if (co.ghiMoc) {
    const moc = {
      _ghi_chu: "Mốc nền của BT1 bảng sáu số của nền: sáu số đo trên main bằng `sau-so.mjs --goc <worktree ở sha> --ghi-moc`. Chạy lại ở đúng sha ra đúng các số và danh sách này. Không sửa tay.",
      ...kq,
    };
    writeFileSync(TEP_MOC, JSON.stringify(moc, null, 1) + "\n");
    console.log(`đã ghi mốc nền ${path.relative(process.cwd(), TEP_MOC)} (cây ${kq.sha})`);
    console.log(inBang(kq));
    return;
  }
  if (co.json) {
    console.log(JSON.stringify(kq, null, 1));
    return;
  }
  if (co.chiTiet === "test") {
    for (const p of lietTep(goc)) if (LA_MA.test(p) && luat.khoi.includes(p.split("/")[0]) && laTest(p, luat) === "thu_muc") console.log(p);
    return;
  }
  if (co.chiTiet) {
    const ds = kq.chi_tiet[`so_${co.chiTiet}`];
    for (const x of ds) console.log(typeof x === "string" ? x : `${x.tep}:${x.dong} → ${x.dich}  [${x.canh}]`);
    return;
  }
  console.log(inBang(kq));
  const moc = co.soMoc || co.ci ? napMoc() : null;
  const chenh = moc ? soMoc(kq, moc) : null;
  if (co.soMoc || co.ci) console.log(chenh ? inChenh(chenh) : "Chưa có mốc nền (scripts/ranh-gioi/moc-nen.json).");
  if (co.ci && canhBaoLuatKhac(chenh)) console.log(`::warning title=Sáu số của nền::${canhBaoLuatKhac(chenh)}`);
  if (co.ci && process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, inTomTatCi(kq, chenh));
}

// launchd gọi qua symlink ~/dev/one-invest: so bằng đường thật (luật của pipeline/scripts/entrypoint-symlink.test.mjs)
const laLenhChinh = process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
if (laLenhChinh) {
  const argv = process.argv.slice(2);
  const ci = argv.includes("--ci");
  try {
    chay(docCo(argv));
  } catch (e) {
    const msg = e instanceof LoiThuoc ? e.message : `lỗi không lường: ${e?.stack || e}`;
    if (ci) {
      // chế độ chỉ đo: CI không đỏ vì thước — cảnh báo gọi tên lỗi; test của thước (bước test bắt buộc) mới là chỗ đỏ
      console.log(`::warning title=Sáu số của nền::thước hỏng — ${msg.split("\n")[0]}`);
      if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Sáu số của nền (chỉ đo)\n\n⚠ thước hỏng — ${msg.split("\n")[0]}\n`);
      process.exit(0);
    }
    console.error(`sau-so: thước hỏng — ${msg}`);
    process.exit(2);
  }
}
