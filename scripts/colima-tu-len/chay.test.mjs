// HT73 — tác vụ gỡ chay.sh. Mọi lệnh ngoài (docker, launchctl, ps, sysctl, date, sleep) là bản giả trên PATH, có đồng hồ giả; không
// chạm Docker, launchd hay DB. Chạy được trên Linux.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CHAY = path.join(path.dirname(fileURLToPath(import.meta.url)), "chay.sh");
const KHOI_DONG = 1_000_000; // giờ khởi động máy giả
const DAU = KHOI_DONG + 100; // lúc tác vụ chạy
const LA = 4242; // số của một tiến trình lạ còn sống

// Bản giả đọc và ghi trạng thái ở $GIA: dong-ho, ps, db (giờ container khởi động; vắng = chưa lên), runs, pid, nap, so (sổ lời gọi), khi-goi (chạy khi kickstart).
const LENH = {
  len: `perl -MPOSIX -e 'print strftime("%Y-%m-%dT%H:%M:%SZ", gmtime(shift))' "$(cat "$GIA/dong-ho")" > "$GIA/db"`, // DB lên đúng lúc này
  date: `case "$1" in +%s) cat "$GIA/dong-ho";; *) echo "gio-$(cat "$GIA/dong-ho")";; esac`,
  sleep: `echo $(( $(cat "$GIA/dong-ho") + $1 )) > "$GIA/dong-ho"`,
  sysctl: `echo "{ sec = ${KHOI_DONG}, usec = 5 } Thu Dec 17"`,
  ps: `cat "$GIA/ps"`,
  docker: `echo "docker $*" >> "$GIA/so"; [ -f "$GIA/db" ] && echo "true $(cat "$GIA/db")" || { echo "Cannot connect" >&2; exit 1; }`,
  colima: `echo "colima $*" >> "$GIA/so"`,
  limactl: `echo "limactl $*" >> "$GIA/so"`,
  launchctl: `case "$1" in
  print) [ -f "$GIA/nap" ] || exit 113
    printf 'x = {\\n\\truns = %s\\n' "$(cat "$GIA/runs")"; [ -s "$GIA/pid" ] && printf '\\tpid = %s\\n' "$(cat "$GIA/pid")"; printf '\\tlast exit code = 1\\n}\\n';;
  kickstart) echo "$(cat "$GIA/dong-ho") kickstart $2" >> "$GIA/so"; . "$GIA/khi-goi";;
  *) echo "launchctl $*" >> "$GIA/so";;
esac`,
};

function dung(t, { ps = `${LA} /usr/libexec/AudioConverterService`, db = false, pid = "", nap = true, khiGoi = 'echo $(( $(cat "$GIA/runs") + 1 )) > "$GIA/runs"', tep = {} } = {}) {
  const goc = mkdtempSync(path.join(os.tmpdir(), "ht73-"));
  t.after(() => rmSync(goc, { recursive: true, force: true }));
  const gia = path.join(goc, "gia"), bin = path.join(goc, "bin"), lima = path.join(goc, "lima"), luu = path.join(goc, "luu");
  for (const d of [gia, bin, path.join(lima, "colima"), path.join(lima, "_networks/user-v2")]) mkdirSync(d, { recursive: true });
  for (const [ten, than] of Object.entries(LENH)) {
    writeFileSync(path.join(bin, ten), `#!/bin/bash\n${than}\n`);
    chmodSync(path.join(bin, ten), 0o755);
  }
  const g = (ten, v) => writeFileSync(path.join(gia, ten), v);
  g("dong-ho", String(DAU)); g("ps", ps.replaceAll("LIMA", lima) + "\n"); g("runs", "1"); g("pid", pid); g("so", ""); g("khi-goi", khiGoi);
  if (db) g("db", new Date((DAU - 5000) * 1000).toISOString()); if (nap) g("nap", "");
  const duong = { vz: path.join(lima, "colima/vz.pid"), ha: path.join(lima, "colima/ha.pid"), net: path.join(lima, "_networks/user-v2/usernet_user-v2.pid") };
  for (const [k, { so = LA, gio }] of Object.entries(tep)) { writeFileSync(duong[k], `${so}\n`); utimesSync(duong[k], gio, gio); }
  return { gia, bin, lima, luu, duong, g };
}

function chay(m, { tepLenh = CHAY } = {}) {
  const r = spawnSync("bash", [tepLenh], {
    encoding: "utf8", timeout: 60_000,
    env: { PATH: `${m.bin}:/usr/bin:/bin:/usr/sbin:/sbin`, HOME: m.gia, GIA: m.gia, CTL_LIMA_HOME: m.lima, CTL_LUU: m.luu, CTL_NHIP: "15" },
  });
  const so = readFileSync(path.join(m.gia, "so"), "utf8").split("\n").filter(Boolean);
  const goi = so.filter((d) => d.includes("kickstart"));
  // Luật chung cho mọi ca: không dừng gì cả.
  assert.deepEqual(so.filter((d) => /^(colima|limactl) /.test(d)), [], "không được gọi thẳng colima hay limactl");
  assert.equal(r.stderr, "");
  return { ma: r.status, ra: r.stdout, so, goi, giay: Number(readFileSync(path.join(m.gia, "dong-ho"), "utf8")) - DAU, luu: existsSync(m.luu) ? readdirSync(m.luu) : [] };
}

const CU = KHOI_DONG - 1, MOI = KHOI_DONG + 1;
const BA_TEP_CU = { vz: { gio: CU }, ha: { gio: CU }, net: { gio: CU } };
const MAY_AO = "77 /opt/homebrew/bin/limactl hostagent --pidfile LIMA/colima/ha.pid --socket LIMA/colima/ha.sock colima";
const conDu = (m) => assert.ok(Object.values(m.duong).every((d) => existsSync(d)), "ba tệp số phải còn nguyên chỗ");

test("HT73-AC-3 lỗi mãi: thôi ở 5 lượt chạy thật, thoát 1, mỗi lượt một dòng log mang giờ", (t) => {
  const r = chay(dung(t, { tep: BA_TEP_CU }));
  assert.equal(r.ma, 1);
  assert.equal(r.goi.length, 5);
  assert.equal(r.ra.split("\n").filter((d) => /^gio-\d+ gọi lại colima/.test(d)).length, 5);
  assert.match(r.ra, /THÔI: colima đã chạy lại 5 lượt/);
  assert.doesNotMatch(r.ra, /xong/);
});

test("HT73-AC-3 gọi mà launchd không chạy thật thì không tính là một lượt", (t) => {
  const r = chay(dung(t, { khiGoi: "true" }));
  assert.equal(r.ma, 1);
  assert.ok(r.goi.length > 5, `gọi ${r.goi.length} lần`);
  assert.match(r.ra, /THÔI: quá 600 giây/);
});

test("HT73-AC-3 hai lần gọi cách nhau ít nhất 30 giây, lần đầu nhường launchd 15 giây", (t) => {
  const gio = chay(dung(t)).goi.map((d) => Number(d.split(" ")[0]));
  assert.ok(gio[0] - DAU >= 15);
  for (let i = 1; i < gio.length; i++) assert.ok(gio[i] - gio[i - 1] >= 30, `cách ${gio[i] - gio[i - 1]} giây`);
});

test("HT73-AC-3 lên ở lượt 2: gọi đúng 2 lần, ghi xong, thoát 0", (t) => {
  const r = chay(dung(t, { khiGoi: 'n=$(( $(cat "$GIA/runs") + 1 )); echo $n > "$GIA/runs"; [ $n -ge 3 ] && len; true', tep: BA_TEP_CU }));
  assert.equal(r.ma, 0);
  assert.equal(r.goi.length, 2);
  assert.match(r.ra, /xong: DB chạy liền \d+ giây/);
});

test("HT73-AC-3 máy ảo lên mà DB không lên: không ghi xong, thoát 1", (t) => {
  const m = dung(t, { khiGoi: 'echo 2 > "$GIA/runs"; cp "$GIA/ps-song" "$GIA/ps"', tep: BA_TEP_CU });
  m.g("ps-song", MAY_AO.replaceAll("LIMA", m.lima) + "\n");
  const r = chay(m);
  assert.equal(r.ma, 1);
  assert.equal(r.goi.length, 1);
  assert.match(r.ra, /máy ảo đang sống, DB chưa lên/);
  assert.doesNotMatch(r.ra, /xong/);
  // DB lên rồi chết trước 60 giây (colima khởi động lại Docker mà Docker không lên lại): cũng không được ghi xong.
  const m2 = dung(t, { khiGoi: 'echo 2 > "$GIA/runs"; cp "$GIA/ps-song" "$GIA/ps"; len', tep: BA_TEP_CU });
  m2.g("ps-song", MAY_AO.replaceAll("LIMA", m2.lima) + "\n");
  writeFileSync(path.join(m2.bin, "sleep"), `#!/bin/bash\n${LENH.sleep}\n[ "$(cat "$GIA/runs")" = 2 ] && [ -f "$GIA/da-ngu" ] && rm -f "$GIA/db"\n[ "$(cat "$GIA/runs")" = 2 ] && touch "$GIA/da-ngu"; true\n`);
  const r2 = chay(m2);
  assert.equal(r2.ma, 1);
  assert.match(r2.ra, /DB vừa lên: chờ đủ 60 giây/);
  assert.doesNotMatch(r2.ra, /xong/);
});

test("HT73-AC-3 tác vụ colima chưa nạp: chờ rồi thôi sau 10 phút, không gọi", (t) => {
  const r = chay(dung(t, { nap: false, tep: BA_TEP_CU }));
  assert.equal(r.ma, 1);
  assert.equal(r.goi.length, 0);
  assert.ok(r.giay >= 600 && r.giay <= 615, `${r.giay} giây`);
});

test("HT73-AC-2 colima đang khởi động: chờ, không dời, không gọi", (t) => {
  for (const o of [{ pid: "900" }, { ps: "901 /opt/homebrew/opt/colima/bin/colima start -f" }, { ps: "902 limactl start --tty=false colima" }]) {
    const m = dung(t, { ...o, tep: BA_TEP_CU });
    const r = chay(m);
    assert.equal(r.ma, 1);
    assert.equal(r.goi.length, 0);
    conDu(m);
  }
});

test("HT73-AC-2 máy ảo sống, DB lên: không dời, không gọi, thoát 0", (t) => {
  const m = dung(t, { ps: MAY_AO, db: true, tep: BA_TEP_CU });
  const r = chay(m);
  assert.equal(r.ma, 0);
  assert.equal(r.goi.length, 0);
  assert.match(r.ra, /DB đang chạy, không làm gì/);
  conDu(m);
});

test("HT73-AC-2 máy ảo sống, DB chưa lên: không dời, không gọi, thoát 1", (t) => {
  const m = dung(t, { ps: MAY_AO, tep: BA_TEP_CU });
  const r = chay(m);
  assert.equal(r.ma, 1);
  assert.equal(r.goi.length, 0);
  conDu(m);
});

test("HT73-AC-2 ranh giới giờ khởi động: cũ hơn 1 giây thì dời, mới hơn 1 giây hay đúng giờ thì không", (t) => {
  const m = dung(t, { tep: { vz: { gio: CU }, ha: { gio: MOI }, net: { gio: KHOI_DONG } } });
  const r = chay(m);
  assert.deepEqual([existsSync(m.duong.vz), existsSync(m.duong.ha), existsSync(m.duong.net)], [false, true, true]);
  assert.equal(r.luu.length, 1);
  assert.match(r.luu[0], /^vz\.pid\.\d+$/);
});

test("HT73-AC-2 tệp cũ mà số thuộc limactl thì không dời; tệp vừa được ghi lại thì trả về", (t) => {
  const m = dung(t, { ps: `${LA} /opt/homebrew/bin/limactl usernet -p x`, tep: BA_TEP_CU });
  chay(m);
  conDu(m);
  // colima ghi lại vz.pid đúng lúc tệp cũ sắp bị dời.
  const m2 = dung(t, { tep: { vz: { gio: CU } } });
  writeFileSync(path.join(m2.bin, "mv"), `#!/bin/bash\n[ -f "$GIA/mot-lan" ] || { touch "$GIA/mot-lan"; echo 77 > "$1"; }\nexec /bin/mv "$@"\n`);
  chmodSync(path.join(m2.bin, "mv"), 0o755);
  const r2 = chay(m2);
  assert.equal(readFileSync(m2.duong.vz, "utf8"), "77\n");
  assert.match(r2.ra, /vừa được ghi lại, trả về chỗ cũ/);
});

test("HT73-AC-2 dời theo thứ tự vz, usernet, ha; mã nguồn không có lệnh dừng hay giết", (t) => {
  const m = dung(t, { tep: BA_TEP_CU });
  const r = chay(m);
  assert.deepEqual([...r.ra.matchAll(/đã dời (\S+)/g)].map((x) => x[1]), ["vz.pid", "usernet_user-v2.pid", "ha.pid"]);
  assert.equal(r.luu.length, 3);
  const nguon = readFileSync(CHAY, "utf8");
  // Lệnh giết duy nhất được phép: co_han giết tiến trình con chính nó vừa tạo khi lệnh quá hạn (docker, colima bỏ qua SIGALRM).
  const han = nguon.match(/^co_han\(\) \{\n[\s\S]*?\n\}\n/m)?.[0] ?? "";
  assert.deepEqual([...han.matchAll(/\bkill\s+"(TERM|KILL)",\s*(\$\w+)/g)].map((x) => x[2]), ["$con", "$con"], "co_han chỉ giết tiến trình con của nó");
  assert.match(han, /my \$con = fork/);
  const ma = nguon.replace(han, "").split("\n").filter((d) => !/^\s*#/.test(d)).join("\n");
  assert.doesNotMatch(ma, /\bkill\b|\bpkill\b|colima (stop|delete)|limactl (stop|delete)|bootout|kickstart -k/);
});

test("HT73-AC-2 chiều đỏ: bỏ quy tắc máy ảo sống thì bản hỏng dời tệp và gọi colima", (t) => {
  const m = dung(t, { ps: MAY_AO, tep: BA_TEP_CU });
  const hong = path.join(m.gia, "hong.sh");
  const goc = readFileSync(CHAY, "utf8");
  const sua = goc.replace("if may_ao_song; then", "if false; then");
  assert.notEqual(sua, goc);
  writeFileSync(hong, sua);
  const r = chay(m, { tepLenh: hong });
  assert.ok(r.goi.length > 0);
  assert.ok(!existsSync(m.duong.ha));
});
