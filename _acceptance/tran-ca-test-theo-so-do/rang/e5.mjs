// e5.mjs — AC-5: đọc đầu ra lượt thật trên M5 (m5-luot.sh). Đủ ca, xanh, không ca hay lượt con nào quá 80% trần mới. Chiều đỏ trên bản sao của chính hai tệp.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { GOC, KDM, POSTS, chayTep, docTep, ket } from "./chung.mjs";

const EV = "_acceptance/tran-ca-test-theo-so-do/evidence";
const MUC = 0.8;
const caCua = async (tep) => (await chayTep(tep)).dong.filter((o) => o.k === "ca");
const [caPosts, caKdm] = await Promise.all([caCua(POSTS), caCua(KDM)]);
const tenAc2 = caPosts.find((c) => c.ten.startsWith("AC-2 ")).ten;
// Ca chỉ chạy được trên máy thu thì chay-that bỏ có tên ở M5 (vai-may); mọi ca còn lại của danh sách phải có mặt.
const DS = JSON.parse(docTep("scripts/ci-bo-qua.json")).pipeline;
const PHAN = {
  that: { ten: DS.filter((c) => !c.may_thu).map((c) => c.ca), tran: caPosts.filter((c) => c.tran != null && c.ten !== tenAc2) },
  ac2: { ten: [tenAc2], tran: caPosts.filter((c) => c.ten === tenAc2) },
  kdm: { ten: caKdm.map((c) => c.ten), tran: caKdm.filter((c) => c.tran != null) },
};
const bam = (t) => createHash("sha256").update(docTep(t)).digest("hex");
const ms = (so, dv) => Number(so) * (dv === "ms" ? 1 : 1000);
let caoNhat = [];

function loiE5(that, kdm) {
  const loi = [];
  caoNhat = [];
  const vuot = (ten, da, tran) => { caoNhat.push([da / tran, ten, da]); if (!(da <= MUC * tran)) loi.push(`${ten}: ${Math.round(da / 1000)} giây là ${Math.round((100 * da) / tran)}% trần ${tran / 1000} giây, phải tối đa ${MUC * 100}%`); };
  for (const [tep, txt] of [["m5-pipeline-that.txt", that], ["m5-kdm.txt", kdm]]) {
    for (const t of [POSTS, KDM]) if (!txt.includes(`bam ${t} ${bam(t)}\n`)) loi.push(`${tep}: băm ${t} của lượt khác tệp trong cây`);
    if (!/^vai may-phat-trien$/m.test(txt)) loi.push(`${tep}: không chạy trên máy phát triển`);
  }
  for (const [p, txt] of [["that", that], ["ac2", that], ["kdm", kdm]]) {
    const k = txt.split(`=== phần ${p} ===\n`)[1]?.split("\n--- hết ---\n");
    if (!k || k.length < 2) { loi.push(`phần ${p}: không có trong đầu ra`); continue; }
    if (!/^ma 0$/m.test(k[1].split("\n===")[0])) loi.push(`phần ${p}: mã ${k[1].match(/^ma (\d+)/m)?.[1] ?? "?"}`);
    for (const c of ["fail", "skipped", "cancelled"]) {
      const so = [...k[0].matchAll(new RegExp(`^ℹ ${c} (\\d+)$`, "gm"))].map((m) => m[1]);
      if (so.length !== 1 || so[0] !== "0") loi.push(`phần ${p}: ℹ ${c} ${so.join(",") || "(không có dòng)"}`);
    }
    const than = k[0].split(/^── tổng |^✖ failing tests:/m)[0];
    const co = [...than.matchAll(/^\s*([✔✖﹣]) (.+?) \((\d[\d.]*)(m?s)\)/gm)].map((m) => ({ dau: m[1], ten: m[2], ms: ms(m[3], m[4]) }));
    for (const ten of PHAN[p].ten) {
      const c = co.filter((x) => x.ten === ten);
      if (c.length !== 1 || c[0].dau !== "✔") loi.push(`phần ${p}: ca «${ten}» có ${c.map((x) => x.dau).join("") || "0 dòng kết quả"}`);
    }
    for (const t of PHAN[p].tran) for (const c of co.filter((x) => x.ten === t.ten)) vuot(t.ten.split(" ")[0], c.ms, t.tran);
  }
  const luot = [...kdm.matchAll(/^luot_con ([\d.]+) ma (\S+) tran (\d+) «(.*)»$/gm)];
  if (luot.length !== 5) loi.push(`có ${luot.length} lượt con KDM, phải năm`); // HT83: KDM-AC-3 một lượt con
  for (const l of luot) { if (l[3] !== "2700000") loi.push(`lượt con «${l[4]}» chạy với trần ${l[3]} ms`); vuot(`lượt con «${l[4]}»`, Number(l[1]) * 1000, 2_700_000); }
  return loi;
}
const [T, K] = ["m5-pipeline-that.txt", "m5-kdm.txt"].map((t) => path.join(GOC, EV, t));
if (!existsSync(T) || !existsSync(K)) ket("E5", [`chưa có đầu ra lượt M5 trong ${EV}`]);
else {
  const that = readFileSync(T, "utf8");
  const kdm = readFileSync(K, "utf8");
  const loi = loiE5(that, kdm);
  const top = caoNhat.sort((a, b) => b[0] - a[0]).slice(0, 3).map(([r, t, d]) => `${t} ${Math.round(d / 1000)} giây (${Math.round(r * 100)}%)`).join(", ");
  const O = [
    ["ca 85% trần", that.replace(/^(\s*✔ AC-6 bait gap tính lại \()[\d.]+ms\)/m, "$11147500ms)"), kdm, /^AC-6: 1148 giây là 85%/],
    ["lượt con 85% trần", that, kdm.replace(/^luot_con [\d.]+/m, "luot_con 2295.0"), /^lượt con «.*»: 2295 giây là 85%/],
    ["băm lệch", that, kdm.replace(/^(bam scripts\/\S+ )[0-9a-f]{64}$/m, `$1${"0".repeat(64)}`), /m5-kdm\.txt: băm scripts\/kiem-tin-rao/],
    ["thiếu ca", that.replace(/^\s*✔ AC-9 stg không đổi .*\n/m, ""), kdm, /ca «AC-9 stg không đổi» có 0 dòng/],
    ["có ca bỏ qua", that, kdm.replace(/^ℹ skipped 0$/m, "ℹ skipped 1"), /phần kdm: ℹ skipped 1/],
  ];
  for (const [ten, a, b, mong] of O) {
    if (a === that && b === kdm) loi.push(`tự kiểm: bản hỏng «${ten}» không đổi được tệp`);
    else if (!loiE5(a, b).some((l) => mong.test(l))) loi.push(`tự kiểm: bản hỏng «${ten}» không đỏ đúng chỗ`);
  }
  ket("E5", loi, `đủ ca, 0 đỏ, 0 bỏ qua; cao nhất ${top}`);
}
