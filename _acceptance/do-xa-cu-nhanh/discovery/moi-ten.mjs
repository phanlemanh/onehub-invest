// HT98: mọi tên xã cũ thật × mọi khuôn câu, hàm cũ và hàm mới, kèm ba bản cố ý làm hỏng. Thuần, không DB. node <tệp này>
import { docDanhBa, dungBiDanhAnToan, thiTruongCuaTinh } from "../../../pipeline/lib/dvhc.mjs";
import { cu } from "../probes/ham-cu.mjs"; // bản chép hàm trước vòng: cây hiện tại đã mang hàm mới
import { matchXaCuCoTienTo as moi } from "./moi.mjs";
import { readFileSync } from "node:fs";
const DB = docDanhBa(), tt = thiTruongCuaTinh;
const { map } = dungBiDanhAnToan(DB.xaCu, DB.xa.map((x) => ({ ma: x.ma, id: `${tt(x.maTinh)}-${x.ma}`, name: x.ten, market: tt(x.maTinh) })));
const hoa = (s) => s.replace(/(^|\s)(\S)/gu, (_, a, b) => a + b.toUpperCase());
// [khuôn, phải ra xã không] — tên một ký tự («Phường 4», 30 tên) luôn ra null; «khác» là tên kế tiếp trong danh sách của cùng thị trường; null = chỉ so hai hàm
const KHUON = [
  ["phường", (t) => `Bán nhà phường ${hoa(t)}, sổ đỏ`, true], ["xã", (t) => `đất xã ${t}`, true], ["thị trấn", (t) => `Thị Trấn ${hoa(t)} giá tốt`, true],
  ["P. sát tên", (t) => `P.${hoa(t)}`, true], ["x. cách", (t) => `(x. ${t})`, true], ["chữ hoa", (t) => `PHƯỜNG ${t.toUpperCase()}!`, true],
  ["nhiều khoảng trắng và xuống dòng", (t) => `xã \n\t ${t}.`, true], ["khoảng trắng không ngắt", (t) => `phường\u00a0${t}`, true], ["dấu tổ hợp", (t) => `xã ${t}`.normalize("NFD"), true],
  ["không tiền tố", (t) => `mặt đường ${t}`, false], ["tiền tố dính chữ trước", (t) => `axã ${t}`, false], ["tiền tố dính số trước", (t) => `1p.${t}`, false],
  ["tên dính chữ sau", (t) => `xã ${t}q`, null], ["tên dính số sau", (t) => `phường ${t}7`, null], ["thiếu chữ cuối", (t) => `xã ${t.slice(0, -1)}`, null],
  ["biểu tượng sát trước và sau", (t) => `🏠xã ${t}🏠`, true], ["hai tên hai chỗ", (t, k) => `xã ${t}, phường ${k}`, null], ["hai tiền tố liền", (t) => `xã phường ${t}`, true],
  ["tên không tiền tố rồi tên có", (t, k) => `${t} phường ${k}`, null], ["chữ kiểu sát sau tên", (t) => `phường ${t}𝗔`, null], ["chữ kiểu sát trước tiền tố", (t) => `𝐁xã ${t}`, false],
  ["tên ngắn trước, tên dài sau", (t, k) => { const [a, b] = [t, k].sort((x, y) => x.length - y.length); return `xã ${a}, xã ${b}`; }, "dai"], ["tên dài trước, tên ngắn sau", (t, k) => { const [a, b] = [t, k].sort((x, y) => y.length - x.length); return `xã ${a}, xã ${b}`; }, "dai"],
  ["hai tên cùng độ dài", (t, k, c) => `phường ${t} gần phường ${c}`, "bang"], ["ba chỗ, lặp tên", (t, k) => `x.${t} p.${k} xã ${t}`, null],
];
const than = readFileSync(new URL("./moi.mjs", import.meta.url), "utf8");
const nap = async (a, b) => { if (than.split(a).length !== 2) throw new Error("không thấy chỗ để làm hỏng: " + a); return (await import("data:text/javascript," + encodeURIComponent(than.replace(a, b)))).matchXaCuCoTienTo; };
const HONG = { "bỏ soát hết tên": await nap("if (!HET_TEN.test(chu)) continue;", ""), "lấy tên ngắn nhất": await nap("(a, b) => b - a", "(a, b) => a - b"),
  "không nhường khi hai xã cùng độ dài": await nap("if (id !== undefined && id !== thay) return null;", ""), "dừng ở chỗ đầu tiên có tên khớp": (t, b) => { for (const x of t.normalize("NFC").toLowerCase().split(/(?<![\p{L}\d])(?=(?:phường|xã|thị trấn|p\.|x\.))/u)) { const r = moi(x, b); if (r) return r; } return null; }, "xét một nửa ký tự kề": await nap("/(?![\\p{L}\\d])/uy", "/(?![\\p{L}\\d])/y".replace("\\p{L}", "a-zà-ỹđ")),
  "bỏ soát chữ đứng trước tiền tố": await nap("(?<![\\p{L}\\d])", "") };
let cap = 0, ra = 0, lech = 0, sai = 0; const hong = Object.fromEntries(Object.keys(HONG).map((k) => [k, 0]));
for (const bd of map.values()) { const ten = [...bd.keys()];
  for (let i = 0; i < ten.length; i++) for (const [, f, phai] of KHUON) {
    const t = ten[i], k = ten[(i + 1) % ten.length], cung = ten.slice(i + 1).find((x) => x.length === t.length) ?? t;
    const chu = f(t, k, cung), a = cu(chu, bd), b = moi(chu, bd); cap++; if (a) ra++; if (a !== b) lech++;
    if (phai === true && a !== (ten[i].length < 2 ? null : bd.get(ten[i])) || phai === false && a !== null) sai++;
    if (phai === "dai" && t.length !== k.length) { const d = t.length > k.length ? t : k; if (a !== (d.length < 2 ? null : bd.get(d))) sai++; }
    if (phai === "bang" && a !== (t.length < 2 || bd.get(t) !== bd.get(cung) ? null : bd.get(t))) sai++;
    for (const k in HONG) if (HONG[k](chu, bd) !== a) hong[k]++;
  } }
const so = [...map.values()].reduce((a, m) => a + m.size, 0);
console.log(`${so} tên × ${KHUON.length} khuôn = ${so * KHUON.length}; đã so ${cap}, ra xã ${ra}, LỆCH ${lech}, trái giá trị viết trước ${sai}`);
for (const k in hong) console.log(`bản hỏng «${k}»: lệch ${hong[k]}`);
