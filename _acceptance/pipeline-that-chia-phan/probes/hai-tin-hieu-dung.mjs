// hai-tin-hieu-dung.mjs — HT72, lỗi AC-2 của vòng 2: hai SIGTERM cách nhau 0–5 ms tới db-thu.sh lúc DB đang chép (docker giả, không chạm DB nào).
// Cần cu/db/ và moi/db/ cạnh tệp này: db-thu.sh, dau-luoc-do.sql lấy bằng git show từ 2488d292d và d7066efcb. Kết quả: evidence/hai-tin-hieu-dung.txt.
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs"; import { spawn } from "node:child_process"; import path from "node:path"; import { tmpdir } from "node:os";
function dockerGia({ song = 1, co = 8, dia = 100, createdbHong = "", cham = null } = {}) {
  const d = mkdtempSync(path.join(tmpdir(), "ptc-dk-"));
  mkdirSync(path.join(d, "co"));
  mkdirSync(path.join(d, "dang"));
  const log = path.join(d, "docker.log");
  writeFileSync(log, "");
  writeFileSync(path.join(d, "docker"), `#!/usr/bin/env bash
printf '%s\\n' "$(printf '%s' "$*" | tr '\\n' ' ')" >> ${JSON.stringify(log)}
D=${JSON.stringify(d)}; CUOI="\${*: -1}"
case "$*" in
  *db-thu-cat-chep*) n=0; for f in "$D"/dang/*; do [ -e "$f" ] || continue; case "$*" in *"DATABASE \${f##*/} "*) n=1; rm -f "$f" ;; esac; done; echo "$n" ;;
  inspect*) echo true ;;
  *shobj_description*) echo "d1 $(date +%s)" ;;
  *md5*) echo d1 ;;
  *chay-that-dem*) echo "${song}|${co}" ;;
  *"datname ~"*) : ;;
  *" df "*) printf 'Avail\\n%sG\\n' ${dia} ;;
  *createdb*) ${createdbHong ? `case "$*" in *${createdbHong}*) echo "createdb hỏng cố ý" >&2; exit 1 ;; esac` : ":"}
    ${cham ? `case "$CUOI" in ${cham.mau}) touch "$D/dang/$CUOI"
      ( ( trap '' TERM INT; for _ in $(seq 1 ${cham.giay * 10}); do [ -e "$D/dang/$CUOI" ] || exit 1; sleep 0.1; done; touch "$D/co/$CUOI"; rm -f "$D/dang/$CUOI" ) >/dev/null 2>&1 & )
      while [ -e "$D/dang/$CUOI" ]; do sleep 0.1; done; [ -e "$D/co/$CUOI" ]; exit $? ;; esac` : ":"}
    touch "$D/co/$CUOI" ;;
  *dropdb*) rm -f "$D/co/$CUOI" ;;
esac
exit 0
`);
  chmodSync(path.join(d, "docker"), 0o755);
  writeFileSync(path.join(d, "hai-may.env"), "VAI=may-phat-trien\n");
  return { d, log };
}
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
for (const v of ["cu", "moi"]) {
  let sot = 0, tong = 0, khongChep = 0;
  for (let dot = 0; dot < 15; dot++) await Promise.all(Array.from({ length: 20 }, async () => {
    const dk = dockerGia({ cham: { mau: "*_thu_*", giay: 4 } });
    const env = { ...process.env, PATH: `${dk.d}:${process.env.PATH}`, ONEHUB_HAI_MAY_TEP: path.join(dk.d, "hai-may.env"), HAI_MAY_ENV: path.join(dk.d, "khong.env"), DB_THU_KHOA: path.join(dk.d, "khoa") };
    for (const k of ["DATABASE_URL", "TEST_DATABASE_URL_ADMIN", "DB_THU_DB", "DB_THU_NGUON", "CI"]) delete env[k];
    const p = spawn("/bin/bash", [path.join(import.meta.dirname, v, "db/db-thu.sh"), "oneinvest_suite_thu", "--chay", "true"], { env, stdio: "ignore" });
    const het = new Promise((r) => p.on("exit", r));
    for (let i = 0; i < 300 && !readdirSync(path.join(dk.d, "dang")).length; i++) await ngu(20);
    if (!readdirSync(path.join(dk.d, "dang")).length) { khongChep++; p.kill("SIGKILL"); return; }
    process.kill(p.pid, "SIGTERM");
    const t = process.hrtime.bigint() + BigInt(Math.round(Math.random() * 5e6)); while (process.hrtime.bigint() < t);
    try { process.kill(p.pid, "SIGTERM"); } catch {}
    await het; for (let i = 0; i < 70 && readdirSync(path.join(dk.d, "dang")).length; i++) await ngu(100);
    tong++; if (readdirSync(path.join(dk.d, "co")).length) sot++;
  }));
  console.log(`db-thu.sh bản ${v}: sót DB ${sot}/${tong}${khongChep ? `, không bắt được lúc chép ${khongChep}` : ""}`);
}
