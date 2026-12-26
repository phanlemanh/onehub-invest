import { readFileSync } from "node:fs";
const r = JSON.parse(readFileSync("_acceptance/phan-khu-thay-cum/evidence/do-nen.json", "utf8"));
const LOAI = new Set(["tmdv", "parkingzone", "nhadexe", "technopark"]);
// khoaTrung: chỉ khác hoa thường, dấu, khoảng trắng → cùng một tên. khoa: bỏ thêm «The» đầu, dấu gạch — chỉ dùng để nhận bí danh của cụm.
const khoaTrung = (s) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
const khoa = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase().replace(/^the\s+/, "").replace(/[^a-z0-9]/g, "");
const dauToa = (s) => /^[A-Z]{1,2}\d{1,2}$/i.test(s.trim());
const loaiHang = (s) => LOAI.has(khoa(s).replace(/^(tmdv)\d+$/, "$1"));
const tinO = {}; for (const x of r.tin) (tinO[x.nut] ??= {})[x.muc] = x.tin;
for (const da of [...new Set(r.nut.map((x) => x.du_an_id))]) {
  const n = r.nut.filter((x) => x.du_an_id === da && x.node_type === "subzone"); if (!n.length) continue;
  const kCum = new Set(n.filter((x) => dauToa(x.name)).flatMap((x) => [x.name, ...(x.aliases ?? [])]).map(khoa));
  const bo = {}, giu = new Map(); const b = (k, x) => (bo[k] ??= []).push(x.name);
  for (const x of n) { if (x.nghi) b("nghỉ", x); else if (dauToa(x.name)) b("đầu tên toà", x); else if (loaiHang(x.name)) b("loại hàng", x); else if (kCum.has(khoa(x.name))) b("bí danh của cụm", x);
    else { if (giu.has(khoaTrung(x.name))) b("tên trùng", x); else giu.set(khoaTrung(x.name), x.name); } }
  console.log(`\n${n[0].du_an}: ${n.length} → ${giu.size}\n  giữ: ${[...giu.values()].join(", ")}\n  bỏ: ${JSON.stringify(bo)}`);
}
const S = r.nut.filter((x) => x.node_type === "subzone" && !x.nghi);
const t = (f, m) => S.filter(f).reduce((a, x) => a + (m ? tinO[x.id]?.[m] ?? 0 : x.toa), 0);
console.log("\ncụm có meta mà tên không dạng mã:", S.filter((x) => x.cum && !dauToa(x.name)).length, "· tên dạng mã mà không meta:", S.filter((x) => !x.cum && dauToa(x.name)).map((x) => x.du_an + "/" + x.name));
console.log("mức:", [...new Set(r.tin.map((x) => x.muc))], "· tin gắn thẳng cụm:", t((x) => dauToa(x.name), "vung"), "· tin gắn thẳng loại hàng:", t((x) => loaiHang(x.name), "vung"), "· toà dưới loại hàng:", t((x) => loaiHang(x.name)), "căn", S.filter((x) => loaiHang(x.name)).reduce((a, x) => a + x.can, 0));
