// HT98 dò xã cũ nhanh hơn: matchXaCuCoTienTo phải cho đúng kết quả của bản trước vòng. Thuần, không DB.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { docDanhBa, dungBiDanhAnToan, matchXaCuCoTienTo as moi, thiTruongCuaTinh } from "./dvhc.mjs";

// Bản trước vòng, chép nguyên văn từ f173b6062; probe của hồ sơ do-xa-cu-nhanh so băm này với tệp ở sha ấy.
const BAN_CU = String.raw`export function matchXaCuCoTienTo(text, biDanh) {
  if (!biDanh || !biDanh.size || !text) return null;
  const chu = text.normalize("NFC").toLowerCase();
  let best = null, bestLen = 0, tranh = false;
  for (const [ten, id] of biDanh) {
    if (ten.length < 2) continue;
    const re = new RegExp(${"`"}(?<![\\p{L}\\d])(?:phường|xã|thị trấn|p\\.|x\\.)\\s*${"$"}{thoat(ten)}(?![\\p{L}\\d])${"`"}, "u");
    if (!re.test(chu)) continue;
    if (ten.length > bestLen) { best = id; bestLen = ten.length; tranh = false; }
    else if (ten.length === bestLen && id !== best) tranh = true;
  }
  return tranh ? null : best;
}`;
const BAM_BAN_CU = "3f66ce9cd9d98efe553e59111e8d981b696e50cb4955ce5e3b6f2ab9f3b6c165";
const nap = async (ma) => (await import("data:text/javascript," + encodeURIComponent(ma))).matchXaCuCoTienTo;
const cu = await nap(String.raw`const thoat = (s) => s.replace(/[.*+?^${"$"}{}()|[\]\\]/g, "\\$&");` + "\n" + BAN_CU);

const than = (() => {
  const s = readFileSync(new URL("./dvhc.mjs", import.meta.url), "utf8");
  const dau = s.indexOf("const GOI_XA ="), het = s.indexOf("\n}\n", dau);
  return dau < 0 ? "" : s.slice(dau, het + 3);
})();

test("HT98-AC-3 hàm cũ là bản chép nguyên văn, hàm đang chạy là bản khác", () => {
  assert.equal(createHash("sha256").update(BAN_CU).digest("hex"), BAM_BAN_CU);
  assert.notEqual(moi.toString(), cu.toString(), "hai hàm cùng một thân thì phép so không chứng được gì");
});

// Mỗi luật một ca, giá trị viết trước; chạy ở cả hai hàm.
const BD = new Map([["xuân", "A"], ["xuân đỉnh", "B"], ["mai dịch", "C"], ["cầu dền", "D"], ["yên hoà", "Y"], ["yên bái", "Y2"], ["4", "S"], ["a.b", "K"]]);
const CA = [
  ["viết hoa", "Bán nhà PHƯỜNG MAI DỊCH", "C"], ["viết tắt dính liền", "P.Mai Dịch", "C"], ["viết tắt có cách", "(x. mai dịch)", "C"],
  ["thị trấn", "Thị Trấn Mai Dịch giá tốt", "C"], ["nhiều khoảng trắng, xuống dòng", "xã \n\t mai dịch.", "C"], ["khoảng trắng không ngắt", "phường\u00a0mai dịch", "C"],
  ["dấu tổ hợp", "phường Mai Dịch".normalize("NFD"), "C"], ["biểu tượng đứng sát", "🏠xã mai dịch🏠", "C"], ["hai tiền tố liền", "xã phường mai dịch", "C"],
  ["không gọi đích danh", "mặt đường Mai Dịch", null], ["tiền tố dính chữ trước", "axã mai dịch", null], ["tiền tố dính số trước", "1p.mai dịch", null],
  ["tên dính chữ sau", "xã mai dịchq", null], ["tên dính số sau", "phường mai dịch7", null], ["tên cụt ở cuối bài", "phường mai dịc", null],
  ["chữ kiểu sát sau tên", "phường mai dịch𝗔", null], ["chữ kiểu sát trước tiền tố", "𝐁xã mai dịch", null],
  ["tên này là đầu tên kia", "phường xuân đỉnh", "B"], ["tên ngắn khi tên dài không trọn", "phường xuân đỉ", "A"], ["ngắn trước dài sau", "phường xuân, xã xuân đỉnh", "B"], ["dài trước ngắn sau", "xã xuân đỉnh, phường xuân", "B"],
  ["cùng độ dài, hai xã", "phường yên hoà gần phường yên bái", null], ["cùng độ dài nhường, dù có tên ngắn", "phường xuân, phường yên hoà, xã yên bái", null], ["dài hơn thắng hai tên cùng độ dài", "p.yên hoà p.yên bái xã xuân đỉnh", "B"],
  ["một tên hai lần", "x.mai dịch, phường mai dịch", "C"], ["tên một ký tự", "phường 4", null], ["ký tự đặc biệt", "xã a.b", "K"], ["ký tự đặc biệt không là khuôn", "xã axb", null],
  ["có tiền tố, không tên", "phường đẹp, x. lắm", null], ["chữ rỗng", "", null], ["vắng chữ", null, null],
];
test("HT98-AC-3 từng luật, giá trị viết trước", () => {
  for (const [ten, chu, ra] of CA) { assert.equal(cu(chu, BD), ra, `hàm cũ: ${ten}`); assert.equal(moi(chu, BD), ra, `hàm mới: ${ten}`); }
  for (const bd of [new Map(), undefined, null]) for (const f of [cu, moi]) assert.equal(f("phường mai dịch", bd), null, "danh sách rỗng hay vắng");
  const dich = new Map([["yên hoà", "Y"], ["yên bái", "Y"]]);
  for (const f of [cu, moi]) assert.equal(f("phường yên hoà, phường yên bái", dich), "Y", "hai tên cùng độ dài, cùng một xã");
});

const hoa = (s) => s.replace(/(^|\s)(\S)/gu, (_, a, b) => a + b.toUpperCase());
const xep = (t, k, d) => [t, k].sort((x, y) => d * (x.length - y.length));
// [khuôn, dựng chữ]: t là tên đang xét, k tên kế tiếp, c một tên khác cùng độ dài, đều của cùng thị trường.
const KHUON = [
  (t) => `Bán nhà phường ${hoa(t)}, sổ đỏ`, (t) => `đất xã ${t}`, (t) => `Thị Trấn ${hoa(t)} giá tốt`, (t) => `P.${hoa(t)}`, (t) => `(x. ${t})`, (t) => `PHƯỜNG ${t.toUpperCase()}!`,
  (t) => `xã \n\t ${t}.`, (t) => `phường\u00a0${t}`, (t) => `xã ${t}`.normalize("NFD"), (t) => `🏠xã ${t}🏠`, (t) => `xã phường ${t}`,
  (t) => `mặt đường ${t}`, (t) => `axã ${t}`, (t) => `1p.${t}`, (t) => `𝐁xã ${t}`,
  (t) => `xã ${t}q`, (t) => `phường ${t}7`, (t) => `phường ${t}𝗔`, (t) => `xã ${t.slice(0, -1)}`,
  (t, k) => `xã ${t}, phường ${k}`, (t, k) => `${t} phường ${k}`, (t, k) => xep(t, k, 1).map((x) => `xã ${x}`).join(", "), (t, k) => xep(t, k, -1).map((x) => `xã ${x}`).join(", "),
  (t, _, c) => `phường ${t} gần phường ${c}`, (t, k) => `x.${t} p.${k} xã ${t}`,
];
const RA_XA = 11; // mười một khuôn đầu gọi đích danh đúng một tên: phải ra xã của tên ấy; bốn khuôn kế phải ra null

test("HT98-AC-3 mọi tên xã cũ thật × mọi khuôn, hai hàm bằng nhau; sáu bản hỏng đều bị bắt", async () => {
  const thay = async (a, b) => { assert.equal(than.split(a).length, 2, `chỗ để làm hỏng: ${a}`); return nap(than.replace(a, b)); };
  const HONG = {
    "bỏ soát hết tên": await thay("if (!HET_TEN.test(chu)) continue;", ""),
    "lấy tên ngắn nhất": await thay("(a, b) => b - a", "(a, b) => a - b"),
    "không nhường khi hai xã cùng độ dài": await thay("if (ra !== undefined && ra !== id) return null;", ""),
    "dừng ở chỗ đầu tiên có tên khớp": (t, b) => { for (const x of t.normalize("NFC").toLowerCase().split(/(?<![\p{L}\d])(?=(?:phường|xã|thị trấn|p\.|x\.))/u)) { const r = moi(x, b); if (r) return r; } return null; },
    "xét một nửa ký tự kề": await thay(String.raw`/(?![\p{L}\d])/uy`, String.raw`/(?![a-zà-ỹđ\d])/y`),
    "bỏ soát chữ đứng trước tiền tố": await thay(String.raw`(?<![\p{L}\d])`, ""),
  };
  const DB = docDanhBa(), tt = thiTruongCuaTinh;
  const { map } = dungBiDanhAnToan(DB.xaCu, DB.xa.map((x) => ({ ma: x.ma, id: `${tt(x.maTinh)}-${x.ma}`, name: x.ten, market: tt(x.maTinh) })));
  const so = [...map.values()].reduce((a, m) => a + m.size, 0), bat = Object.fromEntries(Object.keys(HONG).map((k) => [k, 0]));
  let cap = 0, ra = 0, du = 0;
  for (const bd of map.values()) {
    const muc = [...bd], ten = [...bd.keys()];
    ten.forEach((t, i) => {
      const k = ten[(i + 1) % ten.length], c = ten.slice(i + 1).find((x) => x.length === t.length) ?? t;
      KHUON.forEach((f, j) => {
        // Hàm cũ chỉ khớp được tên có mặt trong chữ, nên chỉ đưa cho nó các tên ấy (72 giây còn vài giây); cứ 97 cặp thì gọi với danh sách đủ.
        const chu = f(t, k, c), thuong = chu.normalize("NFC").toLowerCase(), a = cu(chu, new Map(muc.filter(([x]) => thuong.includes(x))));
        if (cap % 97 === 0) { assert.equal(cu(chu, bd), a, `danh sách rút gọn làm đổi hàm cũ: «${chu}»`); du++; }
        cap++; if (a) ra++;
        if (moi(chu, bd) !== a) assert.fail(`lệch ở khuôn ${j}: «${chu}» cũ ${a}, mới ${moi(chu, bd)}`);
        if (j < RA_XA) assert.equal(a, t.length < 2 ? null : bd.get(t), `khuôn ${j}: «${chu}»`);
        else if (j < RA_XA + 4) assert.equal(a, null, `khuôn ${j}: «${chu}»`);
        for (const h in HONG) if (HONG[h](chu, bd) !== a) bat[h]++;
      });
    });
  }
  assert.equal(map.size, 34); assert.equal(so, 8572); assert.equal(cap, 8572 * 25); assert.ok(ra > cap / 2);
  for (const h in bat) assert.ok(bat[h] > 0, `bản hỏng không bị bắt: ${h}`);
  console.log(`${so} tên × ${KHUON.length} khuôn = ${cap} cặp, ra xã ${ra}, lệch 0, ${du} cặp gọi hàm cũ với danh sách đủ; bản hỏng lệch: ${Object.entries(bat).map(([h, n]) => `${h} ${n}`).join(" · ")}`);
});
