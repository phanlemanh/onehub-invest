// ghi-luot-con.mjs — nạp trước tệp KDM trong lượt đo thật: chỉ ghi giờ từng lượt con vào LUOT_CON_TEP, không đổi đối số hay trần.
import { appendFileSync } from "node:fs";
import { createRequire, syncBuiltinESMExports } from "node:module";

const cp = createRequire(import.meta.url)("node:child_process");
const that = cp.spawnSync;
cp.spawnSync = (lenh, doi, opt) => {
  const t0 = Date.now();
  const r = that(lenh, doi, opt);
  const i = (doi ?? []).findIndex((a) => String(a).endsWith("/scripts/kiem-tin-rao-gan-khu-vuc.mjs"));
  if (i >= 0) appendFileSync(process.env.LUOT_CON_TEP, `luot_con ${((Date.now() - t0) / 1000).toFixed(1)} ma ${r.status} tran ${opt?.timeout} «${doi.slice(i + 1).join(" ")}»\n`);
  return r;
};
syncBuiltinESMExports();
