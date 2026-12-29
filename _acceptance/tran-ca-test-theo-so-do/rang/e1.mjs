// e1.mjs — AC-1: trần bốn ca test-posts nới lên 1.350 giây, AC-3 và AC-9 giữ 900, cạnh trần có số đo, máy, ngày. Không chạy thân ca, không nối DB.
import { POSTS, banGoc, chayTep, chuThichTren, docTep, ket, loiNguon, thay, tranCa } from "./chung.mjs";

const MONG = { "AC-2": 1_350_000, "AC-4": 1_350_000, "AC-5": 1_350_000, "AC-6": 1_350_000, "AC-8": 1_350_000, "AC-3": 900_000, "AC-9": 900_000 };
async function loiE1(nguon) {
  const { ma, ra, dong } = await chayTep(POSTS, { nguon });
  if (ma !== 0) return [`không nạp được tệp test (mã ${ma}): ${ra.slice(-400)}`];
  const co = tranCa(dong);
  const loi = Object.entries(MONG).filter(([c, t]) => co[c] !== t).map(([c, t]) => `${c}: trần ${co[c] ?? "không khai"} ms, phải ${t}`);
  for (const c of Object.keys(co)) if (!(c in MONG)) loi.push(`${c}: ca có trần mà phép đo chưa biết`);
  return [...loi, ...loiNguon(POSTS, chuThichTren(nguon, /^test\("AC-2 /), (d) => co[d.ca])];
}
const that = docTep(POSTS);
const [xanh, con900, thieuNguon, goc] = await Promise.all([
  loiE1(that),
  loiE1(thay(that, 'test("AC-6 bait gap tính lại", { timeout: 1_350_000 }', 'test("AC-6 bait gap tính lại", { timeout: 900_000 }')),
  loiE1(thay(that, "AC-5 682 s (Mac mini, 2026-12-22), ", "")),
  loiE1(banGoc(POSTS)),
]);
const loi = [...xanh];
if (!con900.length || !con900.every((l) => l.startsWith("AC-6:"))) loi.push(`tự kiểm: bản còn 900.000 phải đỏ đúng AC-6: ${JSON.stringify(con900)}`);
if (thieuNguon.length !== 1 || !/^AC-5: thiếu nguồn/.test(thieuNguon[0])) loi.push(`tự kiểm: bản bỏ số đo phải đỏ «thiếu nguồn» đúng AC-5: ${JSON.stringify(thieuNguon)}`);
for (const c of ["AC-2", "AC-4", "AC-5", "AC-6"]) if (!goc.some((l) => l === `${c}: trần 900000 ms, phải 1350000`)) loi.push(`tự kiểm: bản trước HT78 phải đỏ ở ${c}`);
ket("E1", loi, "năm ca 1.350 giây, AC-3 và AC-9 900 giây, đủ nguồn số đo; ba bản sao hỏng đỏ đúng chỗ");
