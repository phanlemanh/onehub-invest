// VH4 E5 (AC-8): soát .github/workflows/dead-man.yml bằng bộ đọc YAML thật (js-yaml mượn của app/, bẫy kỹ thuật 6).
// Thuần, không mạng. Đột biến làm trên bản chép trong bộ nhớ, mỗi cái phải đỏ gọi tên.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const GOC = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const yaml = createRequire(path.join(GOC, "app/package.json"))("js-yaml");
const TEP = path.join(GOC, ".github/workflows/dead-man.yml");
const BUOC_CHAY = "scripts/dead-man.mjs";

/** Lỗi có tên của workflow; rỗng = đạt AC-8. */
export function soat(doc) {
  const loi = [];
  const on = doc?.on ?? {};
  const trigger = Object.keys(on).sort();
  if (JSON.stringify(trigger) !== JSON.stringify(["schedule", "workflow_dispatch"])) loi.push(`trigger lạ: ${trigger.join(", ")}`);
  const cron = (on.schedule ?? []).map((s) => s?.cron);
  if (JSON.stringify(cron) !== JSON.stringify(["*/30 * * * *"])) loi.push(`cron lệch: ${cron.join(", ")}`);
  if (!("permissions" in (doc ?? {}))) loi.push("thiếu permissions");
  else if (JSON.stringify(doc.permissions) !== "{}") loi.push(`permissions không rỗng: ${JSON.stringify(doc.permissions)}`);
  const jobs = Object.entries(doc?.jobs ?? {});
  if (jobs.length === 0) loi.push("không có job");
  let coBuoc = false;
  for (const [ten, job] of jobs) {
    if (!String(job?.if ?? "").includes("vars.DEAD_MAN_BAT == '1'")) loi.push(`job ${ten}: if thiếu vars.DEAD_MAN_BAT == '1'`);
    if (!(Number(job?.["timeout-minutes"]) <= 10)) loi.push(`job ${ten}: timeout-minutes thiếu hay > 10`);
    if (!doc.concurrency && !job?.concurrency) loi.push(`job ${ten}: thiếu concurrency`);
    for (const buoc of job?.steps ?? []) {
      if (!String(buoc?.run ?? "").includes(BUOC_CHAY)) continue;
      coBuoc = true;
      for (const s of ["DEAD_MAN_TOKEN", "COORD_ISSUE_TOKEN"]) {
        if (!Object.values(buoc.env ?? {}).some((v) => String(v).includes(`secrets.${s}`))) loi.push(`bước ${BUOC_CHAY} thiếu secrets.${s} trong env`);
      }
    }
  }
  if (!coBuoc) loi.push(`không có bước chạy ${BUOC_CHAY}`);
  // Mọi biểu thức secrets (secrets.<tên>, toJSON(secrets), khoá `secrets: inherit`) chỉ được nằm trong env của bước ấy.
  const di = (v, duong, trongEnvChay) => {
    if (typeof v === "string") {
      if (/\bsecrets\b/.test(v) && !trongEnvChay) loi.push(`secrets ngoài env của bước ${BUOC_CHAY}: ${duong}`);
      return;
    }
    if (Array.isArray(v)) return v.forEach((x, i) => di(x, `${duong}[${i}]`, trongEnvChay));
    if (!v || typeof v !== "object") return;
    const laBuocChay = String(v.run ?? "").includes(BUOC_CHAY);
    for (const [k, x] of Object.entries(v)) {
      const d = duong ? `${duong}.${k}` : k;
      if (/\bsecrets\b/.test(k)) loi.push(`secrets ngoài env của bước ${BUOC_CHAY}: ${d}`);
      di(x, d, trongEnvChay || (laBuocChay && k === "env"));
    }
  };
  di(doc, "", false);
  return loi;
}

const that = () => yaml.load(readFileSync(TEP, "utf8"));
const buocChay = (d) => d.jobs["dead-man"].steps.find((s) => String(s.run ?? "").includes(BUOC_CHAY));

test("AC-8 workflow thật đạt soát", () => {
  assert.deepEqual(soat(that()), []);
});

const DOT_BIEN = [
  ["thêm pull_request", (d) => (d.on.pull_request = {}), /trigger lạ: .*pull_request/],
  ["thêm pull_request_target", (d) => (d.on.pull_request_target = {}), /trigger lạ: .*pull_request_target/],
  ["chép secret sang bước khác", (d) => (d.jobs["dead-man"].steps[0].env = { T: "${{ secrets.DEAD_MAN_TOKEN }}" }), /secrets ngoài env .*steps\[0\]\.env\.T/],
  ["bỏ permissions", (d) => delete d.permissions, /thiếu permissions/],
  ["toJSON(secrets) ở bước khác", (d) => (d.jobs["dead-man"].steps[1].with.x = "${{ toJSON(secrets) }}"), /secrets ngoài env .*steps\[1\]\.with\.x/],
  ["secrets.OTHER ở bước khác", (d) => (d.jobs["dead-man"].steps[0].with.token = "${{ secrets.OTHER }}"), /secrets ngoài env .*steps\[0\]\.with\.token/],
  ["secrets: inherit ở job", (d) => (d.jobs["dead-man"].secrets = "inherit"), /secrets ngoài env .*jobs\.dead-man\.secrets/],
  ["secret ở run của bước chạy", (d) => (buocChay(d).run += " ${{ secrets.DEAD_MAN_TOKEN }}"), /secrets ngoài env .*\.run/],
];

for (const [ten, sua, mau] of DOT_BIEN) {
  test(`AC-8 đột biến «${ten}» đỏ gọi tên`, () => {
    const d = that();
    sua(d);
    const loi = soat(d);
    assert.ok(loi.some((l) => mau.test(l)), `không đỏ đúng tên: ${loi.join(" | ") || "(rỗng)"}`);
  });
}
