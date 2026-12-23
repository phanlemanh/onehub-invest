// HT73 — lệnh cài, gỡ, diễn tập cai.sh. Mọi lệnh ngoài là bản giả trên PATH; không chạm Docker, launchd hay DB. Chạy được trên Linux.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DAY = path.dirname(fileURLToPath(import.meta.url));
const CAI = path.join(DAY, "cai.sh");
const COLIMA = "sh.brew.colima", GO = "com.oneinvest.colima-tu-len";
const NAY = 1_797_800_000, KHOI_DONG = NAY - 300_000;

// $GIA: dong-ho, gio (HHMM), song (máy ảo còn sống), db (giờ container khởi động; vắng = chưa lên), nap/<nhãn>, pid (colima), runs, so (sổ lời gọi), loi-<bước> (cấy lỗi một lần),
// ket (colima stop không tắt được máy ảo), khong-len (nạp lại mà DB không lên), dung-cham (cài làm DB khởi động lại), song-khong-db (máy ảo lên mà DB không lên), dong (bảng số dòng).
const LENH = {
  len: `perl -MPOSIX -e 'print strftime("%Y-%m-%dT%H:%M:%SZ", gmtime(shift))' "$(cat "$GIA/dong-ho")" > "$GIA/db"`, // DB lên đúng lúc này
  date: `case "$1" in +%s) cat "$GIA/dong-ho";; +%H%M) cat "$GIA/gio";; *) echo "gio-$(cat "$GIA/dong-ho")";; esac`,
  sleep: `echo $(( $(cat "$GIA/dong-ho") + $1 )) > "$GIA/dong-ho"`,
  sysctl: `echo "{ sec = ${KHOI_DONG}, usec = 5 } Thu"`,
  ps: `echo "1 /sbin/launchd"; [ -f "$GIA/song" ] && echo "77 /opt/homebrew/bin/limactl hostagent --pidfile $CTL_LIMA_HOME/colima/ha.pid --socket x colima"; true`,
  limactl: `echo "limactl version $(cat "$GIA/ban-lima")"`,
  colima: `[ "$1" = version ] && { echo "colima version 0.10.3"; exit; }
echo "colima $*" >> "$GIA/so"
[ -f "$GIA/ket" ] && exit 1
rm -f "$GIA/song" "$GIA/db" "$CTL_LIMA_HOME/colima/"ha.*; true`,
  docker: `shift 2
case "$1" in
  inspect) [ -f "$GIA/db" ] || exit 1; case "$3" in *Running*) echo "true $(cat "$GIA/db")";; *) cat "$GIA/db"; echo;; esac;;
  ps) echo one-invest-db; cat "$GIA/container-la" 2>/dev/null; true;;
  exec) [ -f "$GIA/db" ] || exit 1; case "$*" in *"select 1") echo 1;; *) echo dem >> "$GIA/so"; cat "$GIA/dong";; esac;;
  *) echo "docker $*" >> "$GIA/so";;
esac`,
  launchctl: `n="\${2##*/}"
case "$1" in
  print) [ -f "$GIA/nap/$n" ] || exit 113
    printf 'x = {\\n\\truns = %s\\n' "$(cat "$GIA/runs")"; [ "$n" = ${COLIMA} ] && [ -s "$GIA/pid" ] && printf '\\tpid = %s\\n' "$(cat "$GIA/pid")"; echo "}";;
  list) cat "$GIA/list";;
  bootout) echo "bootout $n" >> "$GIA/so"; rm -f "$GIA/nap/$n"; [ "$n" = ${COLIMA} ] && : > "$GIA/pid"; true;;
  bootstrap) n=$(basename "$3" .plist); echo "bootstrap $n" >> "$GIA/so"
    [ -f "$GIA/loi-nap-$n" ] && { rm "$GIA/loi-nap-$n"; exit 5; }
    touch "$GIA/nap/$n"
    [ -f "$GIA/dung-cham" ] && len
    if [ "$n" = ${COLIMA} ]; then echo 900 > "$GIA/pid"
      if [ -f "$GIA/khong-len" ]; then :
      elif [ -f "$GIA/song-khong-db" ]; then rm "$GIA/song-khong-db"; touch "$GIA/song"; echo 77 > "$CTL_LIMA_HOME/colima/ha.pid"
      else touch "$GIA/song"; len; [ -f "$GIA/dong-sau" ] && cp "$GIA/dong-sau" "$GIA/dong"; true; fi
    fi;;
  *) echo "launchctl $*" >> "$GIA/so";;
esac`,
};

function dung(t, { daCai = true } = {}) {
  const goc = mkdtempSync(path.join(os.tmpdir(), "ht73-"));
  t.after(() => rmSync(goc, { recursive: true, force: true }));
  const d = (...x) => path.join(goc, ...x);
  for (const x of ["gia/nap", "bin", "lima/colima", "lima/_networks/user-v2", "kho/scripts/colima-tu-len", "plist"]) mkdirSync(d(x), { recursive: true });
  for (const [ten, than] of Object.entries(LENH)) { writeFileSync(d("bin", ten), `#!/bin/bash\n${than}\n`); chmodSync(d("bin", ten), 0o755); }
  const g = (ten, v = "") => writeFileSync(d("gia", ten), v);
  g("dong-ho", `${NAY}`); g("gio", "2310"); g("song"); g("db", new Date((NAY - 90_000) * 1000).toISOString()); g("so"); g("pid"); g("runs", "1"); g("ban-lima", "2.2.0");
  g(`nap/${COLIMA}`); if (daCai) { g(`nap/${GO}`); writeFileSync(d("plist", `${GO}.plist`), ""); }
  g("list", `PID\tStatus\tLabel\n1343\t0\tcom.oneinvest.collector-api\n-\t0\tcom.oneinvest.ops-apply\n`);
  g("dong", "a 10\nb 20\nsessions 5\n");
  writeFileSync(d("vai.env"), "VAI=may-thu\n"); writeFileSync(d("s4.json"), '{ "phien": "P1" }');
  writeFileSync(d("sao-luu.json"), JSON.stringify({ lan_ok_cuoi: new Date((NAY - 11 * 3600) * 1000).toISOString() }));
  writeFileSync(d("kho/scripts/colima-tu-len/chay.sh"), ""); writeFileSync(d("plist", `${COLIMA}.plist`), "");
  writeFileSync(d("lima/colima/ha.pid"), "77\n"); writeFileSync(d("lima/colima/vz.pid"), "77\n");
  return { goc, d, g };
}

function chay(m, ...doi) {
  const r = spawnSync("bash", [CAI, ...doi], {
    encoding: "utf8", timeout: 60_000,
    env: {
      PATH: `${m.d("bin")}:/usr/bin:/bin:/usr/sbin:/sbin`, HOME: m.goc, GIA: m.d("gia"), CTL_LIMA_HOME: m.d("lima"), CTL_LUU: m.d("luu"), CTL_GOC: m.d("kho"),
      CTL_THU_MUC_PLIST: m.d("plist"), CTL_PLIST_COLIMA: m.d("plist", `${COLIMA}.plist`), CTL_TEP_VAI: m.d("vai.env"), CTL_KHOA_S4: m.d("s4.json"), CTL_SAO_LUU: m.d("sao-luu.json"),
    },
  });
  const so = readFileSync(m.d("gia/so"), "utf8").split("\n").filter(Boolean);
  assert.ok(!so.some((x) => /--force|colima start|docker stop|kickstart/.test(x)), `lời gọi cấm: ${so}`);
  return { ma: r.status, ra: r.stdout + r.stderr, so, luu: existsSync(m.d("luu")) ? readdirSync(m.d("luu")) : [], nap: readdirSync(m.d("gia/nap")).sort() };
}
const dienTap = (m) => chay(m, "dien-tap", "--that", "--day", "P1");

test("HT73-AC-4 không cờ: in kế hoạch, thoát 0, không ghi tệp, không gọi launchctl", (t) => {
  for (const l of ["cai", "go", "dien-tap"]) {
    const m = dung(t, { daCai: false });
    const r = chay(m, l);
    assert.equal(r.ma, 0);
    assert.match(r.ra, /KẾ HOẠCH \(chưa làm gì\)/);
    assert.deepEqual(r.so, []);
    assert.ok(!existsSync(m.d("plist", `${GO}.plist`)));
  }
});

test("HT73-AC-4 sai máy: từ chối, không gọi launchctl", (t) => {
  for (const l of ["cai", "go", "dien-tap"]) {
    const m = dung(t);
    writeFileSync(m.d("vai.env"), "VAI=may-phat-trien\n");
    const r = chay(m, l, "--that", ...(l === "dien-tap" ? ["--day", "P1"] : []));
    assert.equal(r.ma, 2);
    assert.match(r.ra, /không phải máy thu/);
    assert.deepEqual(r.so, []);
  }
});

test("HT73-AC-4 cài: plist chỉ chạy lúc đăng nhập, trỏ checkout chính; chỉ nạp nhãn của mình; cài lại không nhân đôi", (t) => {
  const m = dung(t, { daCai: false });
  const r = chay(m, "cai", "--that");
  assert.equal(r.ma, 0, r.ra);
  assert.deepEqual(r.so, [`bootstrap ${GO}`]);
  const p = readFileSync(m.d("plist", `${GO}.plist`), "utf8");
  assert.match(p, /<key>RunAtLoad<\/key><true\/>/);
  assert.doesNotMatch(p, /KeepAlive|StartInterval|StartCalendarInterval|WatchPaths/);
  assert.match(p, /<key>PATH<\/key><string>\/opt\/homebrew\/bin:/);
  assert.ok(p.includes(`<string>${m.d("kho")}/scripts/colima-tu-len/chay.sh</string>`));
  const r2 = chay(m, "cai", "--that");
  assert.equal(r2.ma, 0);
  assert.deepEqual(r2.so, [`bootstrap ${GO}`, `bootout ${GO}`, `bootstrap ${GO}`]);
  assert.equal(readdirSync(m.d("plist")).filter((x) => x.startsWith(GO)).length, 1);
});

test("HT73-AC-4 mặc định của plist là checkout chính của máy thu, không phải worktree", () => {
  assert.match(readFileSync(CAI, "utf8"), /^GOC="\$\{CTL_GOC:-\$HOME\/dev\/onehub-invest\}"/m);
});

test("HT73-AC-4 cài mà DB bị động tới, hoặc DB chưa chạy: báo và thoát khác 0", (t) => {
  const m = dung(t, { daCai: false });
  m.g("dung-cham");
  const r = chay(m, "cai", "--that");
  assert.equal(r.ma, 1);
  assert.match(r.ra, /LỆCH/);
  const m2 = dung(t, { daCai: false });
  rmSync(m2.d("gia/db"));
  const r2 = chay(m2, "cai", "--that");
  assert.equal(r2.ma, 2);
  assert.deepEqual(r2.so, []);
});

test("HT73-AC-4 gỡ: gỡ nạp đúng nhãn của mình, plist mất, colima còn nạp", (t) => {
  const m = dung(t);
  const r = chay(m, "go", "--that");
  assert.equal(r.ma, 0, r.ra);
  assert.deepEqual(r.so, [`bootout ${GO}`]);
  assert.ok(!existsSync(m.d("plist", `${GO}.plist`)));
  assert.deepEqual(r.nap, [COLIMA]);
});

test("HT73-AC-5 thiếu một rào: thoát 2, không dừng gì", (t) => {
  const RAO = {
    "ngoài khung giờ": (m) => m.g("gio", "2341"),
    "khoá s4": (m) => writeFileSync(m.d("s4.json"), '{ "phien": "P2" }'),
    "container khác": (m) => m.g("container-la", "one-invest-db-thu-1\n"),
    "sao lưu DB tốt gần nhất: 25 giờ": (m) => writeFileSync(m.d("sao-luu.json"), JSON.stringify({ lan_ok_cuoi: new Date((NAY - 25 * 3600) * 1000).toISOString() })),
    "không đọc được giờ": (m) => rmSync(m.d("sao-luu.json")),
    "lượt nạp hay sao lưu đang chạy: com.oneinvest.s03-nap-15phut": (m) => m.g("list", "555\t0\tcom.oneinvest.s03-nap-15phut\n"),
    "chưa cài": (m) => rmSync(m.d("gia/nap", GO)),
    "đã thử với": (m) => m.g("ban-lima", "2.3.1"),
    "DB hoặc máy ảo chưa chạy": (m) => rmSync(m.d("gia/db")),
  };
  for (const [chu, pha] of Object.entries(RAO)) {
    const m = dung(t);
    pha(m);
    const r = dienTap(m);
    assert.equal(r.ma, 2, chu);
    assert.equal(r.ra.split("RÀO: ").length - 1, 1, `đúng một rào: ${r.ra}`);
    assert.ok(r.ra.includes(chu), `${chu} ∉ ${r.ra}`);
    assert.deepEqual(r.so, [], chu);
  }
});

test("HT73-AC-5 lượt nạp khởi động trong lúc đếm dòng: thoát 2, không dừng gì", (t) => {
  const m = dung(t);
  writeFileSync(m.d("bin/docker"), `#!/bin/bash\ncase "$*" in *table_name*) printf '555\\t0\\tcom.oneinvest.s03-nap-15phut\\n' > "$GIA/list";; esac\n${LENH.docker}\n`);
  const r = dienTap(m);
  assert.equal(r.ma, 2, r.ra);
  assert.match(r.ra, /đã đếm 3 bảng[\s\S]*RÀO: lượt nạp hay sao lưu đang chạy: com\.oneinvest\.s03-nap-15phut/);
  assert.deepEqual(r.so, ["dem"]);
  assert.deepEqual(r.nap, [GO, COLIMA]);
});

test("HT73-AC-5 đủ rào: đúng thứ tự bước, dấu vết đủ ba điều, ĐẠT", (t) => {
  const m = dung(t);
  const r = dienTap(m);
  assert.equal(r.ma, 0, r.ra);
  assert.deepEqual(r.so, ["dem", `bootout ${GO}`, `bootout ${COLIMA}`, "colima stop", `bootstrap ${COLIMA}`, `bootstrap ${GO}`, "dem"]);
  assert.match(r.ra, /dấu vết 1: nối ha\.sock → Connection refused/);
  assert.match(r.ra, /dấu vết 2: số \d+/);
  assert.match(r.ra, new RegExp(`dấu vết 3: tệp ghi lúc ${KHOI_DONG - 3600}, máy khởi động lúc ${KHOI_DONG}`));
  assert.match(r.ra, /DB trả lời sau \d+ giây kể từ lúc nạp; ngừng tổng \d+ giây/);
  assert.match(r.ra, /ĐẠT/);
});

test("HT73-AC-5 số dòng: giảm thì hỏng, tăng hoặc bảng tạm giảm thì không", (t) => {
  for (const [dong, ma] of [["a 9\nb 20\nsessions 5\n", 1], ["b 20\nsessions 5\n", 1], ["a 11\nb 20\nsessions 1\nmoi 3\n", 0]]) {
    const m = dung(t);
    m.g("dong-sau", dong);
    const r = dienTap(m);
    assert.equal(r.ma, ma, r.ra);
    if (ma) assert.match(r.ra, /ÍT DÒNG ĐI: a 10 →/);
  }
});

test("HT73-AC-5 lần đếm sau không ra số: HỎNG, thoát 1, không in ĐẠT", (t) => {
  const m = dung(t);
  m.g("dong-sau", "");
  const r = dienTap(m);
  assert.equal(r.ma, 1, r.ra);
  assert.match(r.ra, /HỎNG: không đếm được số dòng sau diễn tập/);
  assert.doesNotMatch(r.ra, /ĐẠT|không bảng nào ít dòng đi/);
});

test("HT73-AC-5 hạn giờ cắt được cả lệnh bỏ qua SIGALRM như docker, colima; giữ mã thoát và đầu ra", () => {
  const CHAY = path.join(DAY, "chay.sh");
  const goi = (lenh) => {
    const bd = Date.now();
    const r = spawnSync("bash", ["-c", `CTL_CHI_NAP=1; . "$1"; ${lenh}`, "_", CHAY], { encoding: "utf8", timeout: 60_000 });
    return { ma: r.status, ra: r.stdout, giay: (Date.now() - bd) / 1000 };
  };
  const bo = goi(`co_han 1 perl -e '$SIG{ALRM} = "IGNORE"; sleep 30'`);
  assert.ok(bo.giay < 15, `lệnh bỏ qua SIGALRM sống ${bo.giay} giây`);
  assert.notEqual(bo.ma, 0);
  assert.equal(goi("co_han 5 sh -c 'echo xin; exit 3'").ma, 3);
  assert.equal(goi("co_han 5 echo xin").ra, "xin\n");
});

test("HT73-AC-5 lỗi ở từng bước sau colima stop: lùi, colima được nạp lại, DB lên", (t) => {
  const CAY = {
    "không đặt được dấu vết": (m) => { rmSync(m.d("lima/_networks"), { recursive: true }); writeFileSync(m.d("lima/_networks"), ""); },
    [`không nạp được ${COLIMA}`]: (m) => m.g(`loi-nap-${COLIMA}`),
    [`không nạp được ${GO}`]: (m) => m.g(`loi-nap-${GO}`),
  };
  for (const [chu, cay] of Object.entries(CAY)) {
    const m = dung(t);
    cay(m);
    const r = dienTap(m);
    assert.equal(r.ma, 1, chu);
    assert.ok(r.ra.includes(`LÙI: ${chu}`), r.ra);
    assert.match(r.ra, /ĐÃ LÙI: DB trả lời lại và chạy ổn định/);
    assert.deepEqual(r.nap, [GO, COLIMA], chu);
    assert.ok(existsSync(m.d("gia/db")));
  }
});

test("HT73-AC-5 quá 180 giây mà máy ảo còn sống: dừng êm trước, chỉ dời tệp sau khi máy ảo tắt", (t) => {
  const m = dung(t);
  m.g("song-khong-db");
  const r = dienTap(m);
  assert.equal(r.ma, 1);
  assert.match(r.ra, /LÙI: quá 180 giây/);
  assert.equal(r.so.filter((x) => x === "colima stop").length, 2);
  assert.match(r.ra, /ĐÃ LÙI/);
  // Bản chỉ khác một điều: lần dừng thứ hai không tắt được máy ảo → không tệp nào bị dời thêm, không nạp gì.
  const m2 = dung(t);
  m2.g("song-khong-db");
  writeFileSync(m2.d("bin/colima"), `#!/bin/bash\n${LENH.colima}\n[ "$1" = stop ] && touch "$GIA/ket"; true\n`);
  const r2 = dienTap(m2);
  assert.equal(r2.ma, 1);
  assert.match(r2.ra, /CẦN NGƯỜI: máy ảo không chịu dừng/);
  assert.deepEqual(r2.luu, []);
  assert.equal(readFileSync(m2.d("lima/colima/ha.pid"), "utf8"), "77\n");
  assert.deepEqual(r2.nap, []);
});

test("HT73-AC-5 colima stop không tắt được ngay từ đầu: không dời, không nạp, báo người", (t) => {
  const m = dung(t);
  m.g("ket");
  const r = dienTap(m);
  assert.equal(r.ma, 1);
  assert.match(r.ra, /CẦN NGƯỜI/);
  assert.deepEqual(r.luu, []);
  assert.deepEqual(r.nap, []);
  assert.ok(!r.so.some((x) => x.startsWith("bootstrap")));
});

test("HT73-AC-5 nạp lại mà DB vẫn không lên: báo người, thoát 1", (t) => {
  const m = dung(t);
  m.g("khong-len");
  const r = dienTap(m);
  assert.equal(r.ma, 1);
  assert.match(r.ra, /CẦN NGƯỜI: đã nạp lại colima mà DB chưa trả lời/);
});
