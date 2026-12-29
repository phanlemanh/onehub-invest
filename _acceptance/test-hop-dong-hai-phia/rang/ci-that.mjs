// ci-that.mjs — BT4 E13 · AC-9: đọc bốn lượt CI thật ghi trong ci-luot.json qua gh (chỉ đọc). Lượt sạch phải xanh và có đủ dòng chứng của
// ba phần; ba lượt cấy lỗi phải đỏ ĐÚNG job, đúng bước, gọi đúng tên. Không in nguyên nhật ký.
//   node ci-that.mjs [--nhat-ky <thư mục>]    (thư mục <mã lượt>.json + <mã lượt>-<job>.log: thử chính phép đo, không gọi gh)
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { GOC, thoat } from "./chung.mjs";
import { BO_GHI } from "./dot-bien.mjs";

const CO = process.argv.indexOf("--nhat-ky"), THU = CO > 0 ? process.argv[CO + 1] : null;
const L = JSON.parse(readFileSync(THU ? join(THU, "ci-luot.json") : join(GOC, "_acceptance/test-hop-dong-hai-phia/rang/ci-luot.json"), "utf8"));
const BO = ["sach", "bo_ghi_hong", "khuon_cu_bi_sua", "bo_nap_hong"];
for (const k of BO) if (!L[k]?.luot) thoat(2, `ci-luot.json chưa có lượt «${k}»`);
const gh = (...a) => { try { return execFileSync("gh", a, { cwd: GOC, encoding: "utf8", maxBuffer: 1 << 28 }); } catch (e) { return thoat(2, `gh ${a.slice(0, 3).join(" ")} lỗi: ${String(e.stderr).trim().split("\n")[0]}`); } };
const docLuot = (id) => JSON.parse(THU ? readFileSync(join(THU, `${id}.json`), "utf8") : gh("run", "view", String(id), "--json", "conclusion,headSha,headBranch,workflowName,jobs"));
const nhatKy = (id, job) => {
  if (THU) { const t = join(THU, `${id}-${job.name}.log`); return existsSync(t) ? readFileSync(t, "utf8") : ""; }
  // Bỏ cột «job⇥bước⇥giờ» và màu chữ của gh, giữ tên bước ở đầu dòng.
  // eslint-disable-next-line no-control-regex
  return gh("run", "view", "--job", String(job.databaseId), "--log").replace(/\x1b\[[\d;]*m/g, "").split("\n").map((d) => { const [, buoc, chu] = d.split("\t"); return chu === undefined ? d : `${buoc}| ${chu.replace(/^\S+Z /, "")}`; }).join("\n");
};
const loi = [];
const can = (dung, chu) => { console.log(`${dung ? "ok  " : "SAI "} ${chu}`); if (!dung) loi.push(chu); };
const luot = Object.fromEntries(BO.map((k) => {
  const r = docLuot(L[k].luot);
  console.log(`${k}: lượt ${L[k].luot}, commit ${r.headSha}`);
  can(r.workflowName === "ci-test" && /^ci-probe\//.test(r.headBranch), `${k}: là lượt ci-test của nhánh ci-probe`);
  return [k, { ...r, job: (n) => r.jobs.find((j) => j.name === n) ?? thoat(2, `${k}: lượt không có job ${n}`) }];
}));
const caDat = (s, ten) => new RegExp(`✔ .*${ten.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\d])`, "u").test(s);

// Lượt sạch
const S = luot.sach;
for (const j of S.jobs) can(j.conclusion === "success", `sạch: job ${j.name} xanh`);
const thu = nhatKy(L.sach.luot, S.job("collector")), nap = nhatKy(L.sach.luot, S.job("pipeline"));
const trongThu = BO_GHI.filter((b) => b.thuMuc !== "pipeline"), trongOng = BO_GHI.filter((b) => b.thuMuc === "pipeline");
can(trongThu.every((b) => caDat(thu, `bên thu · ${b.nhan}`)), `sạch: ${trongThu.length} ca bên thu xanh ở collector`);
can(trongOng.every((b) => caDat(nap, `bên thu · ${b.nhan}`)), `sạch: ${trongOng.length} ca bên thu xanh ở pipeline`);
can(/bộ mẫu: 21\/21 cặp/.test(thu), "sạch: bộ mẫu 21/21 cặp");
can(/bên nạp: 21\/21 cặp/.test(nap), "sạch: bên nạp 21/21 cặp");
can(/gốc [0-9a-f]{40} · \d+ cặp khuôn/.test(thu), "sạch: luật chỉ thêm có chạy, in sha gốc");
// Ca bỏ qua trên CI: của collector thì phải có lý do; bên thu, bên nạp không ca nào được bỏ.
for (const [ten, s] of [["collector", thu], ["pipeline", nap]]) {
  const bo = s.split("\n").filter((d) => /﹣ |# SKIP/.test(d) && !/^\S+\| *ℹ/.test(d));
  can(!bo.some((d) => /bên thu|bên nạp|BT4-/.test(d)), `sạch: không ca hợp đồng thu nào bị bỏ qua ở ${ten}`);
  if (ten === "collector") can(bo.every((d) => /# \S/.test(d)), `sạch: ${bo.length} ca collector bỏ qua, ca nào cũng có lý do`);
}

/** Ba lượt cấy lỗi: đúng một job đỏ, ở đúng bước, nhật ký có đủ chữ phải nêu. */
function hong(k, tenJob, buoc, chu) {
  const r = luot[k];
  for (const j of r.jobs) can(j.conclusion === (j.name === tenJob ? "failure" : "success"), `${k}: job ${j.name} ${j.name === tenJob ? "đỏ" : "không đỏ"}`);
  const doBuoc = (r.job(tenJob).steps ?? []).filter((s) => s.conclusion === "failure").map((s) => s.name);
  can(doBuoc.length === 1 && doBuoc[0] === buoc, `${k}: đỏ ở bước «${buoc}»`);
  const s = nhatKy(L[k].luot, r.job(tenJob));
  for (const c of chu) can(s.includes(c), `${k}: nhật ký nêu «${c}»`);
}
for (const k of BO.slice(1)) if (!Array.isArray(L[k].ten) || L[k].ten.length === 0) thoat(2, `${k}: ci-luot.json chưa ghi «ten», chữ nhật ký đỏ phải nêu`);
if (!/^[0-9a-f]{40}$/.test(L.khuon_cu_bi_sua.main ?? "")) thoat(2, "khuon_cu_bi_sua: thiếu «main», đầu main lúc đẩy");
hong("bo_ghi_hong", "collector", "test", L.bo_ghi_hong.ten);
hong("khuon_cu_bi_sua", "collector", "luật chỉ thêm của khuôn bản thu", [`gốc ${L.khuon_cu_bi_sua.main}`, ...L.khuon_cu_bi_sua.ten]);
hong("bo_nap_hong", "pipeline", "test", L.bo_nap_hong.ten);
thoat(loi.length ? 1 : 0, loi.length ? `ĐỎ: ${loi.length} chỗ` : "XANH: bốn lượt CI thật đúng như khai");
