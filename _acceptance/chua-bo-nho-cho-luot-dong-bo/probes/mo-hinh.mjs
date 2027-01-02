// mo-hinh.mjs — HT130: mô hình 1/10 của lượt đồng bộ cloud, để ước bộ nhớ ở bước phạm vi. Dữ liệu giả, không DB, không mạng.
// Dùng soSanh thật; chunkRows lấy từ CHỮ của sync-cloud.mjs, vì nạp tệp ấy là chạy đồng bộ thật.
//   node --expose-gc mo-hinh.mjs <tang-dan|tron|doi-kieu|tron-tung-goi|doi-kieu-tung-goi> <byte mỗi dòng> <NG5: 0|1> [% dòng thêm]
// In heap còn sống (MB) sau từng bước. Dòng thật giả định: 242.376 dòng, 30% có chữ tiếng Việt; 350 byte mỗi dòng cho số khớp số đo ở M5.
// Không có --expose-gc thì số đọc theo nhịp dọn rác tự nhiên: dùng để tìm trần nhỏ nhất chạy lọt và để thử phép đo.
import { readFileSync } from "node:fs";
const W = new URL("../../../pipeline/", import.meta.url);
const { soSanh } = await import(new URL("lib/so-bam-cloud.mjs", W));
const src = readFileSync(new URL("sync-cloud.mjs", W), "utf8");
const a = src.indexOf("export function chunkRows("), b = src.indexOf("\n}\n", a) + 2;
const than = src.slice(a, b).replace("export ", "");
const chunkRows = new Function(than + "; return chunkRows;")();
const tungGoi = new Function(than.replace("function chunkRows", "function* g").replace("const out = [];", "").replaceAll("out.push(", "(yield ").replace("return out;", "") + "; return g;")();
const [, , kieu, DAI_, ng5_, themPt_] = process.argv;
const DAI = +DAI_, NG5 = ng5_ === "1" ? 56452 : 0, THEM = 1 + (+themPt_ || 0) / 100;
const gc = () => { global.gc?.(); return process.memoryUsage().heapUsed / 1048576; };
const nen = gc();
const lamBang = (n, dai, vn, tt) => { const r = []; for (let i = 0; i < n; i++) { const d = `{"offer_id":"${tt}_${String(i).padStart(12, "0")}","n":${i},"t":"`; const them = Math.max(1, dai - d.length - 2);
  r.push(Buffer.from(d + (i % 100 < vn ? "ế" + "x".repeat(them - 1) : "x".repeat(them)) + '"}').toString("utf8")); } return r; };
const sao = (m) => new Map([...m].map(([k, v]) => [Buffer.from(k).toString("utf8"), Buffer.from(v).toString("latin1")]));
const bang = [["x", Math.round(242376 * THEM), DAI, 30]]; if (NG5) bang.push(["p", NG5, 292, 10]);
const coSo = kieu === "tang-dan" || kieu.startsWith("doi-kieu");
let so = null;
// Dựng sổ cũ trong hàm riêng rồi nhường một nhịp: để ở cấp mô-đun thì bộ dòng dựng nháp còn bị giữ và sổ bị tính dư khoảng 110 MB.
const dungSo = () => sao(soSanh(lamBang(bang[0][1], DAI, 30, "x"), ["offer_id"]).moi);
if (coSo) { so = dungSo(); await new Promise((r) => setTimeout(r, 20)); }
const ra = {};
if (so) ra.so_cu = gc() - nen;
const data = bang.map(([t, n, d, vn]) => lamBang(n, d, vn, t));
ra.dong = gc() - nen;
const kq = data.map((rows, i) => soSanh(rows, ["offer_id"], i === 0 && so ? so : new Map()));
ra.so_moi = gc() - nen;
let giu = [];
if (kieu === "tron" || kieu === "doi-kieu") for (const rows of data) for (const j of chunkRows(rows, 1_800_000)) giu.push(j);
else if (kieu.endsWith("-tung-goi")) { let dinh = 0, k = 0; for (const rows of data) for (const j of tungGoi(rows, 1_800_000)) { giu[k % 3] = j; if (++k % 20 === 0) dinh = Math.max(dinh, gc() - nen); } ra.goi = k; ra.dinh = dinh; }
ra.goi_gui = gc() - nen;
globalThis.z = [data, so, kq, giu];
console.log(kieu, `NG5=${NG5 ? "có" : "không"}`, `+${themPt_ || 0}%`, JSON.stringify(Object.fromEntries(Object.entries(ra).map(([k, v]) => [k, Math.round(v)]))));
