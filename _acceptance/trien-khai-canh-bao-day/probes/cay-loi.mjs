#!/usr/bin/env node
// cay-loi.mjs — VH1b: bảng vế × phép đo có cấy lỗi (GS phán trước vòng 3). Mỗi vế máy đo được của AC-1…AC-6: dựng bản chép tạm
// của mã + test, thay ĐÚNG MỘT chuỗi trong bản chép (cấy), chạy đúng ca của vế ấy → phải ĐỎ; bản chép không cấy → phải XANH.
// Không sửa tệp nào trong kho. Không chạm DB, GitHub, launchd thật (test vốn dùng bộ giả). In bảng markdown; thoát 1 nếu có vế
// cấy mà vẫn xanh hoặc bản gốc đỏ.
//   node _acceptance/trien-khai-canh-bao-day/probes/cay-loi.mjs [--chi <mã>]
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const CHI = process.argv.includes("--chi") ? process.argv[process.argv.indexOf("--chi") + 1] : null;

const C = "scripts/canh-bao-day/cai.mjs";
const B = "scripts/canh-bao-day/cai-boc.mjs";
const X = "scripts/canh-bao-day/cai-xu-ly.mjs";
const W = "scripts/canh-bao-day/cai-workflow.yml";
const V = "scripts/canh-bao-day.mjs";
const P1 = "VH1b-AC-1 ";
const P2 = "VH1b-AC-2 ";
const P3 = "VH1b-AC-3 ";
const P4 = "VH1b-AC-4 ";
const P5 = "VH1b-AC-5 ";
const P6 = "VH1b-AC-6 diễn tập:";

// Vế 6g đo bằng đầu ra E6 (evals.yaml: «in StartInterval đọc từ plist và số phút đo được»): bản gốc phải in, bản cấy thì thiếu.
const IN6 = "^StartInterval=300 phut=\\d+$";

// [mã, AC, vế (lời hợp đồng, rút gọn), tệp, tìm, thay, mẫu tên ca]
const CAY = [
  ["1a", "AC-1", "plist qua plutil -lint", C, "</dict>\n</plist>", "</dict>\n</plistx>", P1],
  ["1b", "AC-1", "Label = com.oneinvest.canh-bao-day", C, "<key>Label</key>\n\t${chuoi(TEN)}", "<key>Label</key>\n\t${chuoi(TEN + \".x\")}", P1],
  ["1c", "AC-1", "StartInterval = 300", C, "<integer>${NHIP_GIAY}</integer>", "<integer>600</integer>", P1],
  ["1d", "AC-1", "RunAtLoad = true", C, "<key>RunAtLoad</key>\n\t<true/>", "<key>RunAtLoad</key>\n\t<false/>", P1],
  ["1e", "AC-1", "ProgramArguments = [node, cai-boc.mjs]", C, "\t\t${chuoi(duongBoc(root))}\n", "", P1],
  ["1f", "AC-1", "WorkingDirectory = <ROOT>", C, "<key>WorkingDirectory</key>\n\t${chuoi(root)}", "<key>WorkingDirectory</key>\n\t${chuoi(home)}", P1],
  ["1g", "AC-1", "hai đường log = pipeline/logs/canh-bao-day.log", C, "<key>StandardOutPath</key>\n\t${chuoi(duongLog(root))}", "<key>StandardOutPath</key>\n\t${chuoi(home)}", P1],
  ["1h", "AC-1", "EnvironmentVariables chỉ PATH + CANH_BAO_TOKEN_TEP", C, "\t\t<key>CANH_BAO_TOKEN_TEP</key>", "\t\t<key>X</key>\n\t\t<string>y</string>\n\t\t<key>CANH_BAO_TOKEN_TEP</key>", P1],
  ["1i", "AC-1", "CANH_BAO_TOKEN_TEP là một đường", C, "\t\t${chuoi(duongToken(home))}", "\t\t${chuoi(home)}", P1],
  ["1j", "AC-1", "sentinel không có trong plist", C, "\t<key>StandardOutPath</key>", "\t<!-- ${existsSync(duongToken(home)) ? readFileSync(duongToken(home), \"utf8\").trim() : \"\"} -->\n\t<key>StandardOutPath</key>", P1],
  ["1k", "AC-1", "node mặc định là đường tuyệt đối của tiến trình (chạy không tiêm)", C, "const node = o.node ?? process.execPath;", "const node = o.node ?? \"node\";", P1],
  ["1l", "AC-1", "gốc mặc định = gốc kho (WorkingDirectory, đường bọc)", C, "fileURLToPath(import.meta.url)), \"../..\");", "fileURLToPath(import.meta.url)), \"..\");", P1],
  ["1m", "AC-1", "gốc mặc định theo vị trí cai.mjs, không theo thư mục đang đứng", C, "const ROOT_MAC_DINH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), \"../..\");", "const ROOT_MAC_DINH = process.cwd();", P1],
  ["2a", "AC-2", "cai ghi plist 0600", C, "    chmodSync(plist, 0o600);", "    chmodSync(plist, 0o644);", P2],
  ["2b", "AC-2", "chuỗi plutil -lint → bootout → bootstrap", C, "    if (boChay(\"plutil\", [\"-lint\", plist]).status !== 0) {", "    if (false) {", P2],
  ["2c", "AC-2", "cai lần hai: cùng băm", C, "</plist>\n`;", "</plist>\n<!-- ${Math.random()} -->\n`;", P2],
  ["2d", "AC-2", "go gọi bootout", C, "    boChay(\"launchctl\", [\"bootout\", muc, plist]); // chưa nạp thì bootout lỗi — xét", "    // gỡ bootout — xét", P2],
  ["2e", "AC-2", "go: không còn plist", C, "    rmSync(plist, { force: true });", "", P2],
  ["2f", "AC-2", "go: không còn tệp trạng thái", C, "    rmSync(duongTrangThai(root), { force: true });", "", P2],
  ["2g", "AC-2", "go: log còn nguyên", C, "    rmSync(duongTrangThai(root), { force: true });", "    rmSync(duongTrangThai(root), { force: true });\n    writeFileSync(duongLog(root), \"\");", P2],
  ["2h", "AC-2", "go: token còn nguyên băm", C, "    if (argv.includes(\"--xoa-token\")) {", "    if (true) {", P2],
  ["2i", "AC-2", "go: đúng một dòng nhắc thu hồi", C, "    ghi(\"nhắc: không cài lại thì thu hồi token", "    ghi(\"thu hồi\");\n    ghi(\"nhắc: không cài lại thì thu hồi token", P2],
  ["2j", "AC-2", "go --xoa-token xoá tệp token", C, "    if (argv.includes(\"--xoa-token\")) {", "    if (false) {", P2],
  ["2k", "AC-2", "từ chối khi gốc là worktree", C, "  if (root.split(path.sep).join(\"/\").includes(\"/.claude/worktrees/\")) return", "  if (false) return", P2],
  ["2l", "AC-2", "từ chối khi nhánh khác main", C, "  if (nhanh !== \"main\") return", "  if (false) return", P2],
  ["2m", "AC-2", "từ chối khi token vắng", C, "  if (!existsSync(tep)) return `từ chối: token vắng", "  if (!existsSync(tep)) return null; if (false) return `từ chối: token vắng", P2],
  ["2n", "AC-2", "từ chối khi quyền token khác 0600", C, "  if (quyen !== 0o600) return", "  if (false) return", P2],
  ["2o", "AC-2", "từ chối: không lời gọi launchctl", C, "    const ly = lyDoTuChoi({ root, home, boChay });", "    boChay(\"launchctl\", [\"print\", \"x\"]);\n    const ly = lyDoTuChoi({ root, home, boChay });", P2],
  ["2q", "AC-2", "từ chối khi quyền token khác 0600 (0400, 0700)", C, "  if (quyen !== 0o600) return", "  if ((quyen & 0o077) !== 0) return", P2],
  ["2r", "AC-2", "tệp token ở chỗ đã chốt", C, "\".config/onehub/canh-bao-day.token\"", "\".canh-bao-day.token\"", P2],
  ["2s", "AC-2", "từ chối khi nhánh khác main (kể cả nhánh chứa chữ main)", C, "  if (nhanh !== \"main\") return", "  if (!nhanh.includes(\"main\")) return", P2],
  ["2t", "AC-2", "go xoá đúng tệp trạng thái bộ đẩy VH1 ghi", C, "\"state/canh-bao-day.json\"", "\"state/canh-bao-day-x.json\"", P2],
  ["2u", "AC-2", "bootstrap gui/<uid của tiến trình> (chạy không tiêm uid)", C, "const uid = o.uid ?? process.getuid();", "const uid = o.uid ?? 0;", P2],
  ["2v", "AC-2", "go --xoa-token vẫn gỡ plist, trạng thái (xoá THÊM token)", C, "  if (lenh === \"go\") {\n", "  if (lenh === \"go\" && argv.includes(\"--xoa-token\")) {\n    boChay(\"launchctl\", [\"bootout\", muc, plist]);\n    rmSync(duongToken(home), { force: true });\n    return 0;\n  }\n  if (lenh === \"go\") {\n", P2],
  ["2w", "AC-2", "go --xoa-token vẫn nhắc thu hồi", C, "    ghi(\"nhắc: không cài lại", "    if (!argv.includes(\"--xoa-token\")) ghi(\"nhắc: không cài lại", P2],
  ["2x", "AC-2", "từ chối nhánh tận cùng bằng main", C, "  if (nhanh !== \"main\") return", "  if (!nhanh.endsWith(\"main\")) return", P2],
  ["2y", "AC-2", "từ chối nhánh bắt đầu bằng main", C, "  if (nhanh !== \"main\") return", "  if (!nhanh.startsWith(\"main\")) return", P2],
  ["2z", "AC-2", "cai lần hai trên job đang nạp vẫn cài lại được", C, "    boChay(\"launchctl\", [\"bootout\", muc, plist]); // chưa nạp thì bootout lỗi — bỏ qua", "    if (boChay(\"launchctl\", [\"bootout\", muc, plist]).status === 0) { ghi(\"lỗi: đã nạp\"); return 1; }", P2],
  ["2A", "AC-2", "go: dòng nhắc thu hồi chỉ qua bộ ghi (stdout đúng một dòng)", C, "    ghi(\"nhắc: không cài lại", "    console.log(\"nhắc: thu hồi token\");\n    ghi(\"nhắc: không cài lại", P2],
  ["2B", "AC-2", "từ chối khi HEAD tách rời", C, "  if (nhanh !== \"main\") return", "  if (nhanh !== \"main\" && nhanh !== \"HEAD\") return", P2],
  ["2C", "AC-2", "từ chối khi git lỗi", C, "  const nhanh = (boChay(\"git\", [\"-C\", root, \"rev-parse\", \"--abbrev-ref\", \"HEAD\"]).stdout || \"\").trim();\n  if (nhanh !== \"main\") return", "  const rg = boChay(\"git\", [\"-C\", root, \"rev-parse\", \"--abbrev-ref\", \"HEAD\"]);\n  const nhanh = (rg.stdout || \"\").trim();\n  if (rg.status === 0 && nhanh !== \"main\") return", P2],
  ["2D", "AC-2", "go: đúng một dòng nhắc (không \\n trong lời gọi nhắc)", C, "Fine-grained tokens)\");", "Fine-grained tokens)\\nnhắc lại: thu hồi token trên GitHub\");", P2],
  ["2E", "AC-2", "go: không in thẳng ra stdout ngoài bộ ghi", C, "    ghi(\"nhắc: không cài lại", "    process.stdout.write(\"nhắc: thu hồi token sau khi gỡ\\n\");\n    ghi(\"nhắc: không cài lại", P2],
  ["2F", "AC-2", "từ chối: mỗi ca một thông điệp riêng", C, "function lyDoTuChoi({ root, home, boChay }) {", "function lyDoTuChoi(o) {\n  return lyDoTuChoi0(o) ? \"từ chối: worktree / nhánh / token vắng / quyền token\" : null;\n}\nfunction lyDoTuChoi0({ root, home, boChay }) {", P2],
  ["2G", "AC-2", "plist cai ghi đúng bản ve in", C, "    writeFileSync(plist, vePlist({ root, node, home }));", "    writeFileSync(plist, vePlist({ root, node, home }).replace(\"<true/>\", \"<false/>\"));", P2],
  ["2p", "AC-2", "go: bootout không gỡ được thì thoát 1, plist còn", C, "      return 1;\n    }\n    rmSync(plist", "    }\n    rmSync(plist", P2],
  ["3a", "AC-3", "con nhận GH_TOKEN = giá trị tệp", B, "GH_TOKEN: token }", "GH_TOKEN: token + \"x\" }", P3],
  ["3b", "AC-3", "argv con = đuôi argv của bọc", B, "[conPath, ...argv]", "[conPath]", P3],
  ["3c", "AC-3", "bọc trả đúng mã thoát của con", B, "resolve(tinHieu ? 1 : (m ?? 1))", "resolve(0)", P3],
  ["3d", "AC-3", "token vắng → thoát 5, không chạy con", B, "    log(`token vắng (${tepToken}) — xem docs/ops/canh-bao-day.md`);\n    return MA_TOKEN;", "    st = { mode: 0o100600, uid };", P3],
  ["3e", "AC-3", "quyền khác 0600 → thoát 5", B, "  if ((st.mode & 0o777) !== 0o600) {", "  if (false) {", P3],
  ["3f", "AC-3", "chủ khác → thoát 5", B, "  if (st.uid !== uid) {", "  if (false) {", P3],
  ["3g", "AC-3", "đọc token lỗi → thoát 5 một dòng log", B, "    log(`đọc tệp token lỗi ${e.code ?? \"?\"} — không chạy`);\n    return MA_TOKEN;", "    throw e;", P3],
  ["3i", "AC-3", "quyền khác 0600 (0400, 0700) → thoát 5", B, "  if ((st.mode & 0o777) !== 0o600) {", "  if ((st.mode & 0o077) !== 0) {", P3],
  ["3j", "AC-3", "token vắng → đúng một dòng log", B, "    log(`token vắng (${tepToken}) — xem docs/ops/canh-bao-day.md`);", "    log(`token vắng (${tepToken}) — xem docs/ops/canh-bao-day.md`);\n    log(\"token vắng lần nữa\");", P3],
  ["3k", "AC-3", "sentinel không lọt vào log ca chủ khác", B, "    log(\"chủ tệp token khác người chạy — không chạy\");", "    log(\"chủ tệp token khác người chạy — không chạy \" + readFileSync(tepToken, \"utf8\").trim());", P3],
  ["3l", "AC-3", "sentinel không lọt vào log khi không chạy được con", B, "      log(`không chạy được bộ đẩy: ${e.code ?? e.message}`);", "      log(`không chạy được bộ đẩy: ${e.code ?? e.message} ${token}`);", P3],
  ["3m", "AC-3", "sentinel không lọt ở quyền 0400, 0700", B, "khác 600 — không chạy`);", "khác 600 — không chạy${(st.mode & 0o077) === 0 ? ` (đầu ${readFileSync(tepToken, \"utf8\").trim()})` : \"\"}`);", P3],
  ["3n", "AC-3", "quyền sai: đúng một dòng log (không \\n trong một lời gọi)", B, "khác 600 — không chạy`);", "khác 600 — không chạy\\nsửa: chmod 600 ${tepToken}`);", P3],
  ["3o", "AC-3", "token vắng: đúng một dòng log (không \\n trong một lời gọi)", B, "    log(`token vắng (${tepToken}) — xem docs/ops/canh-bao-day.md`);", "    log(`token vắng (${tepToken})\\nxem docs/ops/canh-bao-day.md`);", P3],
  ["3p", "AC-3", "chủ khác: đúng một dòng log", B, "    log(\"chủ tệp token khác người chạy — không chạy\");", "    log(\"chủ tệp token khác người chạy\\nkhông chạy\");", P3],
  ["3h", "AC-3", "sentinel không có trong stdout, stderr, log", B, "  log(`lượt xong mã ${ma}`);", "  log(`lượt xong mã ${ma} ${token}`);", P3],
  ["4a", "AC-4", "có issue mở → bình luận", X, "    gh([\"issue\", \"comment\", String(so), \"--body\", goi.than]);", "", P4],
  ["4b", "AC-4", "dong × có issue → đóng", X, "      gh([\"issue\", \"close\", String(so)]);", "", P4],
  ["4c", "AC-4", "không có issue: mo/nhac tạo issue", X, "  const url = gh([\"issue\", \"create\", \"--title\", goi.tieu_de, \"--body\", goi.than, \"--label\", NHAN]);", "  const url = \"\";", P4],
  ["4d", "AC-4", "không có issue: dong không làm gì", X, "  if (goi.viec === \"dong\") return \"không có issue mở — bỏ qua\";", "", P4],
  ["4e", "AC-4", "tạo nhãn trước khi tạo issue", X, "  gh([\"label\", \"create\", NHAN, \"--force\"", "  ([\"label\", \"create\", NHAN, \"--force\"", P4],
  ["4f", "AC-4", "hai gói mo cùng khoá → 1 issue", X, "    if (m && m[1] === khoa) return it.number;", "", P4],
  ["4g", "AC-4", "luật: event_type khác canh-bao", X, "if (g?.event_type !== NHAN || ", "if (", P4],
  ["4h", "AC-4", "luật: thiếu client_payload", X, "|| !p || p.v !== PHIEN_BAN", "|| (p && p.v !== PHIEN_BAN)", P4],
  ["4i", "AC-4", "luật: v khác 1", X, "|| !p || p.v !== PHIEN_BAN", "|| !p", P4],
  ["4j", "AC-4", "luật: khoá lệch khuôn", X, "  if (!RE_KHOA.test(p.khoa ?? \"\")) throw", "  if (false) throw", P4],
  ["4k", "AC-4", "luật: việc ngoài mo/nhac/dong", X, "  if (!VIEC.has(p.viec)) throw", "  if (false) throw", P4],
  ["4l", "AC-4", "luật: trạng thái ngoài do/hoi", X, "  if (![\"do\", \"hoi\"].includes(p.trang_thai)) throw", "  if (false) throw", P4],
  ["4m", "AC-4", "luật: nguồn khác null và khác Sdd", X, "  if (p.nguon !== null && !/^S\\d{2}$/.test(p.nguon)) throw", "  if (false) throw", P4],
  ["4n", "AC-4", "luật: tieu_de không phải chuỗi", X, "typeof p.tieu_de !== \"string\" || ", "", P4],
  ["4o", "AC-4", "luật: than không phải chuỗi", X, "typeof p.than !== \"string\" || !p.than.startsWith", "String(p.than) === \"null\" ? false : !String(p.than).startsWith", P4],
  ["4p", "AC-4", "luật: than không mở đầu bằng dòng khoá", X, "!p.than.startsWith(`canh-bao-khoa: ${p.khoa}\\n`)", "!p.than.includes(`canh-bao-khoa: ${p.khoa}`)", P4],
  ["4q", "AC-4", "gói lệch khuôn → thoát 1, 0 lời gọi gh", X, "    console.error(`canh-bao-xu-ly: gói tin lệch khuôn — ${e.message}`);", "    spawnSync(\"gh\", [\"lech\"]);\n    console.error(`canh-bao-xu-ly: gói tin lệch khuôn — ${e.message}`);", P4],
  ["4s", "AC-4", "khoá hợp lệ l5b-db, facts-cu, model-hong qua được bộ đọc workflow", X, "s03|l5b-db|facts-cu|model-hong|", "s03|", P4],
  ["4t", "AC-4", "tra issue MỞ (--state open)", X, "\"--state\", \"open\"", "\"--state\", \"all\"", P4],
  ["4u", "AC-4", "đúng lời gọi gh từng ô (không lời gọi thừa)", X, "  const so = timIssue(gh, goi.khoa);", "  gh([\"label\", \"create\", NHAN, \"--force\"]);\n  const so = timIssue(gh, goi.khoa);", P4],
  ["4v", "AC-4", "luật than: dòng khoá phải ở ĐẦU thân", X, "!p.than.startsWith(`canh-bao-khoa: ${p.khoa}\\n`)", "!p.than.includes(`canh-bao-khoa: ${p.khoa}\\n`)", P4],
  ["4w", "AC-4", "luật khoá: neo đầu khuôn", X, "const RE_KHOA = /^(?:", "const RE_KHOA = /(?:", P4],
  ["4F", "AC-4", "luật khoá: neo cuối khuôn", X, "|khoa-luot-hong)$/;", "|khoa-luot-hong)/;", P4],
  ["4G", "AC-4", "issue create mang đúng tiêu đề gói", X, "\"--title\", goi.tieu_de", "\"--title\", goi.khoa", P4],
  ["4H", "AC-4", "bình luận mang đúng thân gói", X, "\"comment\", String(so), \"--body\", goi.than", "\"comment\", String(so), \"--body\", \"\"", P4],
  ["4I", "AC-4", "issue create không đối số thừa", X, "\"--label\", NHAN]);", "\"--label\", NHAN, \"--assignee\", \"@me\"]);", P4],
  ["4J", "AC-4", "luật than: dòng khoá trọn dòng (không nhận khoá dài hơn)", X, "startsWith(`canh-bao-khoa: ${p.khoa}\\n`)", "startsWith(`canh-bao-khoa: ${p.khoa}`)", P4],
  ["4K", "AC-4", "luật v: thiếu khoá v bị từ chối", X, "p.v !== PHIEN_BAN)", "(p.v !== undefined && p.v !== PHIEN_BAN))", P4],
  ["4L", "AC-4", "luật việc: thiếu khoá viec bị từ chối", X, "if (!VIEC.has(p.viec))", "if (p.viec && !VIEC.has(p.viec))", P4],
  ["4M", "AC-4", "luật trạng thái: thiếu khoá trang_thai bị từ chối", X, "if (![\"do\", \"hoi\"].includes(p.trang_thai))", "if (p.trang_thai !== undefined && ![\"do\", \"hoi\"].includes(p.trang_thai))", P4],
  ["4N", "AC-4", "luật khoá: thiếu khoá khoa bị từ chối", X, "if (!RE_KHOA.test(p.khoa ?? \"\"))", "if (p.khoa !== undefined && !RE_KHOA.test(p.khoa))", P4],
  ["4O", "AC-4", "luật nguồn: neo đầu khuôn Sdd", X, "/^S\\d{2}$/.test(p.nguon)", "/S\\d{2}$/.test(p.nguon)", P4],
  ["4P", "AC-4", "luật nguồn: hai CHỮ SỐ sau S", X, "/^S\\d{2}$/.test(p.nguon)", "/^S\\w{2}$/.test(p.nguon)", P4],
  ["4Q", "AC-4", "luật event_type: đúng canh-bao", X, "g?.event_type !== NHAN", "!String(g?.event_type).startsWith(NHAN)", P4],
  ["4R", "AC-4", "luật khoá: job-fail không rỗng", X, "job-fail:[a-z0-9-]+", "job-fail:[a-z0-9-]*", P4],
  ["4S", "AC-4", "luật khoá: job-fail không dấu hai chấm", X, "job-fail:[a-z0-9-]+", "job-fail:[a-z0-9:-]+", P4],
  ["4x", "AC-4", "luật khoá: auth-fail-S đúng hai chữ số", X, "auth-fail-S\\d{2}", "auth-fail-S\\d+", P4],
  ["4y", "AC-4", "luật khoá: job-fail chữ thường", X, "job-fail:[a-z0-9-]+", "job-fail:[A-Za-z0-9-]+", P4],
  ["4z", "AC-4", "luật v: đúng số 1 (không ép kiểu)", X, "p.v !== PHIEN_BAN", "p.v != PHIEN_BAN", P4],
  ["4A", "AC-4", "luật nguồn: Sdd đúng hai chữ số", X, "/^S\\d{2}$/.test(p.nguon)", "/^S\\d+$/.test(p.nguon)", P4],
  ["4B", "AC-4", "luật nguồn: thiếu khoá nguon bị từ chối", X, "p.nguon !== null &&", "p.nguon != null &&", P4],
  ["4C", "AC-4", "đường vào thật đọc loại ở action của sự kiện", X, "su.action ?? su.event_type", "su.event_type", P4],
  ["4D", "AC-4", "đường vào thật gọi xuLy với gh của kho", X, "xuLy(goi, { gh: ghThat(process.env.GITHUB_REPOSITORY) })", "\"bỏ\"", P4],
  ["4E", "AC-4", "một issue mỗi khoá: khớp nguyên khoá, không tiền tố", X, "    if (m && m[1] === khoa) return it.number;", "    if (m && m[1].startsWith(khoa)) return it.number;", P4],
  ["4r", "AC-4", "docGoiTin VH1 và bộ đọc workflow cùng kết quả", X, "  return { khoa: p.khoa, trang_thai: p.trang_thai,", "  return { khoa: p.khoa.toUpperCase(), trang_thai: p.trang_thai,", P4],
  ["5a", "AC-5", "chỉ kích bởi repository_dispatch", W, "on:\n  repository_dispatch:", "on:\n  workflow_dispatch:\n  repository_dispatch:", P5],
  ["5b", "AC-5", "loại canh-bao", W, "    types: [canh-bao]", "    types: [canh-bao, khac]", P5],
  ["5c", "AC-5", "permissions issues: write", W, "  issues: write", "  issues: read", P5],
  ["5d", "AC-5", "permissions contents: read", W, "  contents: read", "  contents: write", P5],
  ["5e", "AC-5", "concurrency theo client_payload.khoa", W, "  group: canh-bao-${{ github.event.client_payload.khoa }}", "  group: canh-bao", P5],
  ["5f", "AC-5", "không secrets.* ngoài GITHUB_TOKEN", W, "          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}", "          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}\n          X: ${{ secrets.KHAC }}", P5],
  ["5g", "AC-5", "không pull_request_target", W, "on:\n  repository_dispatch:", "on:\n  pull_request_target:\n  repository_dispatch:", P5],
  ["5h", "AC-5", "xuat-workflow chép đúng hai tệp, băm bằng nguồn", C, "      copyFileSync(nguon, den);", "      writeFileSync(den, readFileSync(nguon, \"utf8\") + \"\\n\");", P5],
  ["5i", "AC-5", "xuat-workflow không gọi git", C, "    const here = path.dirname(fileURLToPath(import.meta.url));", "    boChay(\"git\", [\"status\"]);\n    const here = path.dirname(fileURLToPath(import.meta.url));", P5],
  ["5j", "AC-5", "concurrency đúng nhóm theo khoá (không thêm run_id)", W, "client_payload.khoa }}", "client_payload.khoa }}-${{ github.run_id }}", P5],
  ["5k", "AC-5", "không lấy secret kiểu toJSON(secrets)", W, "          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}", "          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}\n          TAT_CA: ${{ toJSON(secrets) }}", P5],
  ["5l", "AC-5", "xuat-workflow chép đúng hai tệp (không tệp thứ ba)", C, "      [path.join(here, \"cai-xu-ly.mjs\"), path.join(dich, \".github/canh-bao/xu-ly.mjs\")],", "      [path.join(here, \"cai-xu-ly.mjs\"), path.join(dich, \".github/canh-bao/xu-ly.mjs\")],\n      [path.join(here, \"cai-boc.mjs\"), path.join(dich, \".github/canh-bao/boc.mjs\")],", P5],
  ["5m", "AC-5", "xuat-workflow không gọi git kể cả đi thẳng", C, "      ghi(`đã chép ${path.relative(dich, den)}`);\n    }\n    return 0;", "      ghi(`đã chép ${path.relative(dich, den)}`);\n    }\n    boChayThat(\"git\", [\"-C\", dich, \"add\", \"-A\"]);\n    return 0;", P5],
  ["5n", "AC-5", "xuat-workflow không gọi git đi vòng (đường tuyệt đối)", C, "      ghi(`đã chép ${path.relative(dich, den)}`);\n    }\n    return 0;", "      ghi(`đã chép ${path.relative(dich, den)}`);\n    }\n    spawnSync(\"/usr/bin/git\", [\"-C\", dich, \"add\", \"-A\"]);\n    return 0;", P5],
  ["5o", "AC-5", "xuat-workflow không chạy git nào, kể cả lệnh chỉ đọc bằng đường tuyệt đối", C, "    const here = path.dirname(fileURLToPath(import.meta.url));", "    spawnSync(\"/usr/bin/git\", [\"-C\", dich, \"rev-parse\", \"--is-inside-work-tree\"]);\n    const here = path.dirname(fileURLToPath(import.meta.url));", P5],
  ["6a", "AC-6", "lượt xanh 0 gói tin", V, "  const moi = { ...trangThaiMoi };", "  if (!thu) boGui.gui(dongGoi({ khoa: \"s03\", trang_thai: \"do\", nguon: \"S03\", viec: \"nhac\" }, { tieu_de: \"x\", than: \"canh-bao-khoa: s03\\nx\" }));\n  const moi = { ...trangThaiMoi };", P6],
  ["6b", "AC-6", "lượt xanh ghi log", B, "  log(`lượt xong mã ${ma}`);", "", P6],
  ["6c", "AC-6", "đúng 1 issue mở, giờ mở − giờ cấy ≤ 35′ (nhịp đọc từ plist)", C, "<integer>${NHIP_GIAY}</integer>", "<integer>600</integer>", P6],
  ["6d", "AC-6", "đúng 1 issue (không mở trùng)", X, "    if (m && m[1] === khoa) return it.number;", "", P6],
  ["6e", "AC-6", "issue đóng sau hai lượt hồi", X, "      gh([\"issue\", \"close\", String(so)]);", "", P6],
  ["6f", "AC-6", "sau go sổ launchctl giả không còn nhãn", C, "    boChay(\"launchctl\", [\"bootout\", muc, plist]); // chưa nạp thì bootout lỗi — xét", "    // gỡ bootout — xét", P6],
  ["6g", "AC-6", "in nhịp đọc từ plist và số phút đo (đầu ra E6)", "scripts/canh-bao-day/cai.test.mjs", "    console.log(`StartInterval=${kq.nhip} phut=${kq.phut}`);\n", "", P6, "^StartInterval=300 phut=\\d+$"],
];

/** Bản chép tạm: mã + test của hàng chép thật; node_modules và migration trỏ symlink. */
function banChep() {
  const m = mkdtempSync(path.join(realpathSync(tmpdir()), "vh1b-cay-"));
  for (const p of ["scripts/canh-bao-day", "scripts/canh-bao-day.mjs", "scripts/canh-bao-day.test.mjs", "scripts/lib", "pipeline/lib"]) {
    cpSync(path.join(REPO, p), path.join(m, p), { recursive: true });
  }
  mkdirSync(path.join(m, "db"), { recursive: true });
  symlinkSync(path.join(REPO, "db/migrations"), path.join(m, "db/migrations"));
  symlinkSync(path.join(REPO, "pipeline/node_modules"), path.join(m, "pipeline/node_modules"));
  return m;
}

function chay(m, mau) {
  const r = spawnSync(process.execPath, ["--test", "--test-name-pattern", mau, path.join(m, "scripts/canh-bao-day/cai.test.mjs")], {
    encoding: "utf8",
    timeout: 180_000,
    env: { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR ?? "/tmp" },
  });
  const dau = (r.stdout.match(/^\s*✖ (.+?) \(\d/m) ?? [])[1] ?? "";
  const pass = Number((r.stdout.match(/^ℹ pass (\d+)/m) ?? [])[1] ?? 0);
  return { ma: r.status, dau, pass, out: r.stdout };
}

const dong = [];
let hong = 0;
const goc = banChep();
for (const mau of [P1, P2, P3, P4, P5, P6]) {
  const r = chay(goc, mau);
  const thieuIn = mau === P6 && !new RegExp(IN6, "m").test(r.out);
  if (r.ma !== 0 || r.pass === 0 || thieuIn) {
    hong++;
    dong.push(`BẢN GỐC ĐỎ hoặc rỗng ở «${mau.trim()}»: mã ${r.ma}, ${r.pass} ca đạt — ${r.dau}`);
  }
}
rmSync(goc, { recursive: true, force: true });

const bang = ["| Mã | AC | Vế | Cấy (tệp) | Ca đỏ khi cấy | Kết quả |", "|---|---|---|---|---|---|"];
for (const [ma, ac, ve, tep, tim, thay, mau, canIn] of CAY) {
  if (CHI && ma !== CHI) continue;
  const m = banChep();
  const f = path.join(m, tep);
  const van = readFileSync(f, "utf8");
  const so = van.split(tim).length - 1;
  let kq;
  if (so !== 1) {
    kq = { nhan: `KHÔNG CẤY ĐƯỢC (chuỗi gặp ${so} lần)`, xau: true, dau: "" };
  } else {
    writeFileSync(f, van.replace(tim, thay));
    const r = chay(m, mau);
    const mat = canIn && !new RegExp(canIn, "m").test(r.out);
    kq = r.ma !== 0 ? { nhan: "đỏ (bắt được)", xau: false, dau: r.dau }
      : mat ? { nhan: "đỏ (bắt được)", xau: false, dau: `đầu ra E6 thiếu dòng /${canIn}/` }
      : { nhan: "XANH (vế chưa có phép đo phân biệt)", xau: true, dau: "" };
  }
  if (kq.xau) hong++;
  bang.push(`| ${ma} | ${ac} | ${ve} | \`${path.basename(tep)}\` | ${kq.dau.replace(/\|/g, "\\|")} | ${kq.nhan} |`);
  rmSync(m, { recursive: true, force: true });
}
console.log(dong.join("\n"));
console.log(bang.join("\n"));
console.log(`\ncay-loi: ${CAY.length} vế, ${hong} hỏng`);
process.exit(hong ? 1 : 0);
