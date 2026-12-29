// e2.mjs — AC-2: mọi lượt con của tệp KDM nhận trần 2.700 giây, trần mỗi ca bằng số lượt con THẬT SỰ gọi nhân 2.700. Lượt con là bản giả, thoát ngay.
import path from "node:path";
import { KDM, RANG, banGoc, chayTep, chuThichTren, docTep, ket, loiNguon, thay, tranCa } from "./chung.mjs";

const TRAN = 2_700_000;
const SO_LUOT = { "KDM-AC-3": 3, "HT5-AC-2": 3, "HT5-AC-3": 1 };
async function loiE2(nguon) {
  const { ma, ra, dong } = await chayTep(KDM, { nguon, than: "that", canh: "nhanh", kiemGia: path.join(RANG, "kiem-gia.mjs") });
  if (ma !== 0) return [`tệp test không xanh với lượt con giả (mã ${ma}): ${ra.slice(-600)}`];
  const co = tranCa(dong);
  const luot = dong.filter((o) => o.k === "luot");
  const loi = [];
  if (Object.keys(co).sort().join() !== Object.keys(SO_LUOT).sort().join()) loi.push(`ca có trần: ${Object.keys(co)}, phải ${Object.keys(SO_LUOT)}`);
  for (const l of luot) if (l.tran !== TRAN) loi.push(`lượt con «${l.lenh}» của ${l.ca.split(" ")[0]}: trần ${l.tran} ms, phải ${TRAN}`);
  for (const [c, mong] of Object.entries(SO_LUOT)) {
    const n = luot.filter((l) => l.ca.startsWith(`${c} `)).length;
    if (n !== mong) loi.push(`${c}: gọi ${n} lượt con, phải ${mong}`);
    if (co[c] !== n * TRAN) loi.push(`${c}: trần ca ${co[c]} ms, phải ${n} × ${TRAN}`);
  }
  return [...loi, ...loiNguon(KDM, chuThichTren(nguon, /^const DB_THU = /), () => luot[0]?.tran)];
}
const that = docTep(KDM);
const [xanh, luotCu, caCu, goc] = await Promise.all([
  loiE2(that),
  loiE2(thay(that, "const TRAN_LUOT = 2_700_000;", "const TRAN_LUOT = 1_800_000;")),
  loiE2(thay(that, 'test("KDM-AC-3 ba chiều trên cùng DB", { timeout: 8_100_000 }', 'test("KDM-AC-3 ba chiều trên cùng DB", { timeout: 5_400_000 }')),
  loiE2(banGoc(KDM)),
]);
const loi = [...xanh];
if (luotCu.filter((l) => /^lượt con .* trần 1800000 ms/.test(l)).length !== 7) loi.push(`tự kiểm: trần lượt con 1.800.000 phải đỏ ở cả bảy lượt con: ${JSON.stringify(luotCu)}`);
if (caCu.length !== 1 || !caCu[0].startsWith("KDM-AC-3: trần ca 5400000 ms")) loi.push(`tự kiểm: trần ca cũ phải đỏ đúng KDM-AC-3: ${JSON.stringify(caCu)}`);
if (!goc.some((l) => /trần 1800000 ms/.test(l)) || !goc.some((l) => /thiếu nguồn/.test(l))) loi.push(`tự kiểm: bản trước HT78 phải đỏ: ${JSON.stringify(goc)}`);
ket("E2", loi, "bảy lượt con nhận 2.700 giây; trần ca 8.100, 8.100, 2.700 giây; ba bản sao hỏng đỏ đúng chỗ");
