// pipeline-that-chia.test.mjs — hồ sơ pipeline-that-chia-phan (HT72) E1–E5: bộ chạy pipeline_that chia ca cho nhiều thợ, mỗi thợ
// một DB lượt. Không cần Postgres: docker giả trong PATH ghi mọi lệnh; db/db-thu.sh thật dựng «DB» bằng docker giả; ca là tệp test giả.
// Mỗi ca mang mã eval ở đầu tên (E1 …) để cửa vào rang/chay.sh chạy đúng nhóm. Chiều đỏ chạy trên bản sao hỏng của chay-that.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { caDo } from "./pipeline-that-hang-ngay.mjs";

const ROOT = path.join(import.meta.dirname, "..");
const THAT = path.join(ROOT, "pipeline/chay-that.mjs");
const MOC = JSON.parse(readFileSync(path.join(ROOT, "_acceptance/pipeline-that-chia-phan/rang/moc.json"), "utf8"));
const DS_THAT = JSON.parse(readFileSync(path.join(ROOT, "scripts/ci-bo-qua.json"), "utf8")).pipeline;
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));

/** Bản sao cây tối thiểu để chay-that chạy được; `doi(src)` sửa `tep` (mặc định chay-that.mjs). Trả gốc bản sao. */
function banSao(doi = (s) => s, tep = "pipeline/chay-that.mjs") {
  const g = mkdtempSync(path.join(tmpdir(), "ptc-ban-"));
  for (const f of ["pipeline/chay-that.mjs", "scripts/lib/ci-can-du-lieu.mjs", "scripts/lib/vai-may.mjs", "scripts/ci-bo-qua.json", "db/db-thu.sh", "db/dau-luoc-do.sql"]) {
    mkdirSync(path.dirname(path.join(g, f)), { recursive: true });
    copyFileSync(path.join(ROOT, f), path.join(g, f));
  }
  const p = path.join(g, tep);
  const goc = readFileSync(p, "utf8");
  const moi = doi(goc);
  if (moi === goc && doi.length) throw new Error("đột biến không đổi mã — chiều đỏ rỗng");
  writeFileSync(p, moi);
  return g;
}

/**
 * Kho giả: `ca` là mảng { tep, ten, ms, kieu } (kieu: "dat" | "do" | "doDai" (đỏ, in hơn 500 KB) | "bo" | "chet" | "chetCon" (runner bị giết, tệp test con chạy tiếp 40 giây) | "khong" — «khong» chỉ có tên trong chú thích).
 * Mỗi ca in URL của DB nó thấy vào tệp `url.log` (một dòng `<tên>\t<url>`) và pid tổ tiên vào `pid.log`.
 */
function khoGia(ca) {
  const g = mkdtempSync(path.join(tmpdir(), "ptc-kho-"));
  mkdirSync(path.join(g, "pipeline"));
  const theoTep = new Map();
  for (const c of ca) theoTep.set(c.tep, [...(theoTep.get(c.tep) ?? []), c]);
  const urlLog = path.join(g, "url.log");
  writeFileSync(urlLog, "");
  for (const [tep, ds] of theoTep) {
    const than = ds.map((c) => {
      if (c.kieu === "khong") return `// ${c.ten}`;
      const hanh = c.kieu === "do" ? `throw new Error("đỏ cố ý");`
        : c.kieu === "doDai" ? `console.log(("đầu ra dài ".repeat(8) + "\\n").repeat(5000)); throw new Error("đỏ cố ý");`
        : c.kieu === "bo" ? `t.skip("bỏ qua cố ý");`
        : c.kieu === "chet" ? `process.kill(process.ppid, "SIGKILL");`
        : c.kieu === "chetCon" ? `process.kill(process.ppid, "SIGKILL"); await new Promise((r) => setTimeout(r, 40000));`
        : "";
      return `test(${JSON.stringify(c.ten)}, async (t) => {
  appendFileSync(${JSON.stringify(urlLog)}, ${JSON.stringify(c.ten)} + "\\t" + process.env.DATABASE_URL + "\\t" + process.pid + "\\n");
  await new Promise((r) => setTimeout(r, ${c.ms ?? 300}));
  ${hanh}
});`;
    }).join("\n");
    writeFileSync(path.join(g, tep), `import { test } from "node:test";\nimport { appendFileSync } from "node:fs";\n${than}\n`);
  }
  const ds = path.join(g, "ds.json");
  writeFileSync(ds, JSON.stringify({ pipeline: ca.map((c) => ({ tep: c.tep, ca: c.ten, ly_do: "thử" })) }));
  return { g, ds, urlLog };
}

/**
 * Docker giả cho db-thu.sh và bộ đếm của chay-that: `song` DB pipeline_that đang sống, `co` GB một bản, `dia` GB trống.
 * `cham` { mau, giay }: chép DB có tên khớp glob `mau` lâu chừng ấy và như máy chủ thật — phiên chép (tệp trong `dang/`) chạy tiếp tới
 * xong dù client bị giết (nằm ngoài cây tiến trình của lượt, như máy chủ trong container), DB chỉ có mặt (tệp trong `co/`) khi chép xong, lệnh xoá trước lúc đó không thấy gì; lệnh cắt phiên bỏ bản dở.
 * `demGiay`, `xoaGiay`: phép đếm DB của chay-that và lệnh dropdb mất chừng ấy giây.
 */
function dockerGia({ song = 1, co = 8, dia = 100, createdbHong = "", cham = null, demGiay = 0, xoaGiay = 0 } = {}) {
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
  *chay-that-dem*) sleep ${demGiay}; echo "${song}|${co}" ;;
  *"datname ~"*) : ;;
  *" df "*) printf 'Avail\\n%sG\\n' ${dia} ;;
  *createdb*) ${createdbHong ? `case "$*" in *${createdbHong}*) echo "createdb hỏng cố ý" >&2; exit 1 ;; esac` : ":"}
    ${cham ? `case "$CUOI" in ${cham.mau}) touch "$D/dang/$CUOI"
      ( ( trap '' TERM INT; for _ in $(seq 1 ${cham.giay * 10}); do [ -e "$D/dang/$CUOI" ] || exit 1; sleep 0.1; done; touch "$D/co/$CUOI"; rm -f "$D/dang/$CUOI" ) >/dev/null 2>&1 & )
      while [ -e "$D/dang/$CUOI" ]; do sleep 0.1; done; [ -e "$D/co/$CUOI" ]; exit $? ;; esac` : ":"}
    touch "$D/co/$CUOI" ;;
  *dropdb*) sleep ${xoaGiay}; rm -f "$D/co/$CUOI" ;;
esac
exit 0
`);
  chmodSync(path.join(d, "docker"), 0o755);
  writeFileSync(path.join(d, "hai-may.env"), "VAI=may-phat-trien\n");
  return { d, log };
}

const dongLog = (log) => readFileSync(log, "utf8").split("\n").filter(Boolean);

function moiTruong(dk, them = {}) {
  const env = {
    ...process.env, PATH: `${dk.d}:${process.env.PATH}`, ONEHUB_HAI_MAY_TEP: path.join(dk.d, "hai-may.env"),
    HAI_MAY_ENV: path.join(dk.d, "hai-may-khong.env"), DB_THU_KHOA: path.join(dk.d, "khoa-mau"), CHAY_THAT_KHOA: path.join(dk.d, "khoa-tho"),
    ...them,
  };
  for (const k of ["NODE_TEST_CONTEXT", "DATABASE_URL", "TEST_DATABASE_URL_ADMIN", "DB_THU_DB", "DB_THU_NGUON", "CI"]) if (!(k in them)) delete env[k];
  return env;
}

/** Chạy cả lượt như lệnh thật: db-thu.sh --chay dựng DB lượt rồi gọi chay-that (của `goc`, mặc định cây này). */
function lenhLuot(kho, { goc = ROOT } = {}) {
  return ["bash", [path.join(goc, "db/db-thu.sh"), "oneinvest_suite_pipeline_that", "--chay", process.execPath, path.join(goc, "pipeline/chay-that.mjs"),
    "--danh-sach", kho.ds, "--goc", kho.g]];
}
function chayLuot(kho, dk, them = {}, opt = {}) {
  const [c, a] = lenhLuot(kho, opt);
  const r = spawnSync(c, a, { env: moiTruong(dk, them), encoding: "utf8", timeout: 120_000 });
  return { ma: r.status, out: r.stdout ?? "", err: r.stderr ?? "", tat: (r.stdout ?? "") + (r.stderr ?? "") };
}
const nang = (ca) => ({ CHAY_THAT_CA_NANG: JSON.stringify(ca) });

/** Tên ca có dòng kết quả trong đầu ra, kể cả lặp. */
const caCoKetQua = (out) => [...out.matchAll(/^\s*[✔✖﹣] (.+?) \(\d[\d.]*m?s\)/gm)].map((m) => m[1]);

// Sáu ca, ba tệp; hai ca nặng.
const SAU = [
  { tep: "pipeline/a.test.mjs", ten: "CA-A1 nặng", ms: 1500 }, { tep: "pipeline/a.test.mjs", ten: "CA-A2 nhẹ", ms: 200 },
  { tep: "pipeline/b.test.mjs", ten: "CA-B1 nặng", ms: 1200 }, { tep: "pipeline/b.test.mjs", ten: "CA-B2 nhẹ", ms: 200 },
  { tep: "pipeline/c.test.mjs", ten: "CA-C1 nhẹ", ms: 600 }, { tep: "pipeline/c.test.mjs", ten: "CA-C2 nhẹ", ms: 600 },
];
const NANG_SAU = nang(["CA-A1 nặng", "CA-B1 nặng"]);

/** Lỗi đủ ca: mỗi ca của danh sách có đúng một dòng kết quả ở phần đơn vị (khối tổng liệt lại ca đỏ, không tính). */
function loiDuCa(out, ten) {
  const than = out.split(/^── tổng /m)[0];
  const co = caCoKetQua(than);
  const loi = [];
  for (const t of ten) { const n = co.filter((x) => x === t).length; if (n !== 1) loi.push(`ca «${t}» có ${n} dòng kết quả`); }
  return loi;
}

// ── E1 · AC-1 đủ ca ──────────────────────────────────────────────────────────────────────────────────────────────────────────
for (const n of [1, 2, 3, 4]) {
  test(`E1 ${n} thợ: mỗi ca của danh sách đúng một dòng kết quả, mã 0`, () => {
    const kho = khoGia(SAU);
    const dk = dockerGia();
    const r = chayLuot(kho, dk, { ...NANG_SAU, CHAY_THAT_SO_THO: String(n) });
    assert.equal(r.ma, 0, r.tat);
    assert.deepEqual(loiDuCa(r.out, SAU.map((c) => c.ten)), []);
    assert.match(r.err, new RegExp(`tối đa ${n} thợ`));
    if (n > 1) assert.match(r.err, new RegExp(`thợ ${n} sẵn sàng`), r.err);
    assert.match(r.out, /^ℹ tests 6$/m);
    assert.match(r.out, /^ℹ pass 6$/m);
  });
}

test("E1 danh sách thật, hai vai: hợp các đơn vị bằng tập chạy, mỗi ca đúng một đơn vị", () => {
  const dk = dockerGia();
  for (const vai of ["may-phat-trien", "may-thu"]) {
    writeFileSync(path.join(dk.d, "hai-may.env"), `VAI=${vai}\n`);
    const env = moiTruong(dk, { DB_THU_DB: "oneinvest_suite_pipeline_that_7", DATABASE_URL: "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_pipeline_that_7" });
    const r = spawnSync(process.execPath, [THAT, "--liet-don-vi"], { env, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    const ca = JSON.parse(r.stdout).flatMap((u) => u.ca);
    const tap = DS_THAT.filter((m) => !(vai === "may-phat-trien" && m.may_thu)).map((m) => m.ca);
    assert.deepEqual([...ca].sort(), [...tap].sort(), vai);
    assert.equal(new Set(ca).size, ca.length, `${vai}: ca nằm ở hai đơn vị`);
  }
});

test("E1 vai máy thu, ca của danh sách không có trong tệp test → đỏ, gọi tên; đủ ca thì 0", () => {
  const dk = dockerGia();
  writeFileSync(path.join(dk.d, "hai-may.env"), "VAI=may-thu\n");
  const ca = [{ tep: "pipeline/a.test.mjs", ten: "CA-1 có", ms: 50 }, { tep: "pipeline/a.test.mjs", ten: "CA-2 chỉ trong chú thích", kieu: "khong" }];
  const kho = khoGia(ca);
  const r = chayLuot(kho, dk, nang([]));
  assert.notEqual(r.ma, 0, r.tat);
  assert.match(r.out, /ca không có kết quả: CA-2 chỉ trong chú thích/);
  const kho2 = khoGia([ca[0]]);
  assert.equal(chayLuot(kho2, dk, nang([])).ma, 0);
});

test("E1 một ca tự bỏ qua ở thợ 2 → đỏ, gọi tên", () => {
  const ca = [{ tep: "pipeline/a.test.mjs", ten: "CA-1 dài", ms: 3000 }, { tep: "pipeline/b.test.mjs", ten: "CA-2 bỏ", ms: 100, kieu: "bo" }];
  const r = chayLuot(khoGia(ca), dockerGia(), { ...nang(["CA-1 dài", "CA-2 bỏ"]), CHAY_THAT_SO_THO: "2" });
  assert.notEqual(r.ma, 0, r.tat);
  assert.match(r.out, /── thợ 2 · đơn vị 2\/2/);
  assert.match(r.out, /ca bị bỏ qua: CA-2 bỏ/);
});

test("E1 chiều đỏ: bản sao bỏ một đơn vị khỏi hàng đợi → «ca không có kết quả»", () => {
  const g = banSao((s) => s.replace("const hang = [...donVi];", "const hang = donVi.slice(1);"));
  const r = chayLuot(khoGia(SAU), dockerGia(), { ...NANG_SAU, CHAY_THAT_SO_THO: "2" }, { goc: g });
  assert.notEqual(r.ma, 0);
  assert.match(r.out, /ca không có kết quả: CA-A1 nặng/);
});

test("E1 chiều đỏ: bản sao coi dòng bỏ qua là đạt → lượt xanh dù có ca bỏ qua", () => {
  const g = banSao((s) => s.replace("else if (dong.some((m) => m[1] === '﹣' || /# SKIP/.test(m[3]))) boQua.push(t);", ""));
  const ca = [{ tep: "pipeline/a.test.mjs", ten: "CA-1", ms: 50 }, { tep: "pipeline/b.test.mjs", ten: "CA-2 bỏ", ms: 50, kieu: "bo" }];
  const r = chayLuot(khoGia(ca), dockerGia(), { ...nang(["CA-1", "CA-2 bỏ"]), CHAY_THAT_SO_THO: "2" }, { goc: g });
  assert.throws(() => assert.notEqual(r.ma, 0, "ca bị bỏ qua mà lượt xanh"), /ca bị bỏ qua mà lượt xanh/);
});

test("E1 tên ca nặng không còn trong danh sách → thoát 2, gọi tên", () => {
  const r = chayLuot(khoGia(SAU), dockerGia(), nang(["CA-A1 nặng", "CA-Z đã đổi tên"]));
  assert.equal(r.ma, 2, r.tat);
  assert.match(r.err, /ca nặng «CA-Z đã đổi tên» không còn trong danh sách/);
});

// ── E2 · AC-2 DB riêng, dọn sạch ─────────────────────────────────────────────────────────────────────────────────────────────
const DB_LUOT = /oneinvest_suite_pipeline_that_(?:p\d+_)?\d+/g;
const dbTaoRa = (log) => [...new Set(dongLog(log).filter((l) => l.includes("createdb")).flatMap((l) => l.match(DB_LUOT) ?? []))];
const dbDaXoa = (log) => new Set(dongLog(log).filter((l) => l.includes("dropdb")).flatMap((l) => l.match(DB_LUOT) ?? []));

test("E2 ba thợ thấy ba DATABASE_URL khác nhau, không URL nào là DB chung hay bản máy thu; xanh và đỏ đều xoá mọi DB", () => {
  for (const kieu of ["dat", "do"]) {
    const ca = SAU.map((c, i) => ({ ...c, ms: 900, kieu: i === 5 ? kieu : "dat" }));
    const kho = khoGia(ca);
    const dk = dockerGia();
    const r = chayLuot(kho, dk, { ...NANG_SAU, CHAY_THAT_SO_THO: "3" });
    assert.equal(r.ma === 0, kieu === "dat", r.tat);
    const url = [...new Set(readFileSync(kho.urlLog, "utf8").split("\n").filter(Boolean).map((l) => l.split("\t")[1]))];
    assert.equal(url.length, 3, url.join("\n"));
    for (const u of url) {
      assert.match(u, /^postgres:\/\/oneinvest:oneinvest@localhost:5433\/oneinvest_suite_pipeline_that_(p\d+_)?\d+$/);
      assert.doesNotMatch(u, /\/oneinvest$|oneinvest_may_thu/);
    }
    const tao = dbTaoRa(dk.log);
    assert.equal(tao.length, 3, tao.join(" "));
    const xoa = dbDaXoa(dk.log);
    for (const db of tao) assert.ok(xoa.has(db), `${kieu}: DB ${db} không được xoá`);
  }
});

/** Pid tiến trình chay-that mẹ: tổ tiên của ca đang chạy có dòng lệnh chứa chay-that.mjs mà không có --canh. */
function pidMe(pidCa) {
  let p = pidCa;
  for (let i = 0; i < 8 && p > 1; i++) {
    const [ppid, ...cmd] = execFileSync("ps", ["-o", "ppid=,command=", "-p", String(p)], { encoding: "utf8" }).trim().split(/\s+/);
    const c = cmd.join(" ");
    if (c.includes("chay-that.mjs") && !c.includes("--canh") && !c.includes("--giu-db") && !c.startsWith("bash")) return p;
    p = Number(ppid);
  }
  return null;
}
/** Pid các tiến trình `node --test` của kho giả. Mẫu mở bằng `[-]`: bắt đầu bằng `--` thì pgrep đọc là cờ, thoát 2 và im lặng. */
const mauTest = (g) => `[-]-test.*${g}`;
function tienTrinhCua(g) {
  const r = spawnSync("pgrep", ["-f", mauTest(g)], { encoding: "utf8" });
  if (r.status !== 0 && r.status !== 1) throw new Error(`pgrep hỏng (mã ${r.status}): ${r.stderr}`);
  return r.stdout.trim();
}

/** Chạy lượt nền, chờ cả `soDb` DB được dựng và có ca đang chạy ở thợ phụ, rồi gửi tín hiệu tới mẹ; trả DB còn chưa xoá sau `hanMs`. */
async function gietGiua({ tin, goc = ROOT, hanMs = 15_000 }) {
  const ca = SAU.map((c) => ({ ...c, ms: 20_000 }));
  const kho = khoGia(ca);
  const dk = dockerGia();
  const [c, a] = lenhLuot(kho, { goc });
  const p = spawn(c, a, { env: moiTruong(dk, { ...NANG_SAU, CHAY_THAT_SO_THO: "3" }), stdio: "ignore" });
  const xong = new Promise((r) => p.on("exit", r));
  let me = null;
  for (let i = 0; i < 200; i++) {
    await ngu(100);
    const dong = readFileSync(kho.urlLog, "utf8").split("\n").filter(Boolean);
    if (new Set(dong.map((l) => l.split("\t")[1])).size >= 3) { me = pidMe(Number(dong[0].split("\t")[2])); break; }
  }
  assert.ok(me, "không thấy ba thợ chạy ca");
  const tao = dbTaoRa(dk.log);
  assert.ok(tao.length >= 2, `đối chứng: trước khi giết phải có ít nhất hai DB của lượt (${tao.join(" ")})`);
  assert.ok(tienTrinhCua(kho.g), "đối chứng: trước khi giết phải thấy tiến trình test của lượt");
  process.kill(me, tin);
  const t0 = Date.now();
  let con = tao;
  while (Date.now() - t0 < hanMs) {
    await ngu(250);
    const xoa = dbDaXoa(dk.log);
    con = dbTaoRa(dk.log).filter((db) => !xoa.has(db));
    if (!con.length && !tienTrinhCua(kho.g)) break;
  }
  const sot = tienTrinhCua(kho.g);
  if (sot) spawnSync("pkill", ["-KILL", "-f", mauTest(kho.g)]);
  try { p.kill("SIGKILL"); } catch { /* đã hết */ }
  await Promise.race([xong, ngu(2000)]);
  return { con, sot };
}

for (const tin of ["SIGTERM", "SIGKILL"]) {
  test(`E2 ${tin} mẹ khi thợ phụ đang chạy ca → mọi DB của lượt có lệnh xoá trong 15 giây, không còn tiến trình test`, async () => {
    const { con, sot } = await gietGiua({ tin });
    assert.deepEqual(con, [], `DB thợ phụ còn sau ${tin}`);
    assert.equal(sot, "", `còn tiến trình test sau ${tin}`);
  });
}

test("E2 chiều đỏ: bản sao bỏ phần theo dõi tiến trình mẹ → DB thợ phụ còn sau SIGKILL", async () => {
  // Giữ tiến trình sống mà không xét mẹ: bỏ hẳn bộ hẹn giờ thì tiến trình giữ DB tự thoát ngay, không đo được gì.
  const g = banSao((s) => s.replace("setInterval(() => { if (!conSong(me)) process.exit(0); }, 500);", "setInterval(() => {}, 500);"));
  const { con } = await gietGiua({ tin: "SIGKILL", goc: g, hanMs: 6000 });
  assert.throws(() => assert.deepEqual(con, [], "DB thợ phụ còn sau SIGKILL"), /DB thợ phụ còn sau SIGKILL/);
  // Tự dọn: tiến trình giữ DB của bản sao còn sống — giết theo đường bản sao.
  spawnSync("pkill", ["-TERM", "-f", `${g}/pipeline/chay-that.mjs --giu-db`]);
});

test("E2 chiều đỏ: bản sao bỏ lệnh giết nhóm khi mẹ mất → còn tiến trình test sau SIGKILL", async () => {
  const g = banSao((s) => s.replace("{ nhom('SIGKILL'); process.exit(137); }", "{ process.exit(137); }"));
  const { sot } = await gietGiua({ tin: "SIGKILL", goc: g, hanMs: 6000 });
  assert.throws(() => assert.equal(sot, "", "còn tiến trình test sau SIGKILL"), /còn tiến trình test sau SIGKILL/);
});

/** Con cháu của `pid`, kể cả chính nó. */
function caCay(pid) {
  const con = spawnSync("pgrep", ["-P", String(pid)], { encoding: "utf8" }).stdout.split("\n").filter(Boolean).map(Number);
  return [pid, ...con.flatMap(caCay)];
}

/**
 * Dừng lượt đúng lúc một DB đang chép (chép mất 8 giây); trả DB ấy nếu còn trên cụm giả sau khi đủ giờ chép xong.
 * `cach`: "me" gửi `tin` tới mẹ; "cay" như bộ chấm dừng một lệnh — SIGTERM cả cây, 4 giây sau SIGKILL thứ còn sống.
 * `ai`: "tho" là DB thợ 2 (mẹ là chay-that), "chinh" là DB của chính lượt (mẹ là db-thu.sh ngoài cùng, chưa có ca nào chạy).
 */
async function gietLucChep({ tin = "SIGTERM", cach = "me", ai = "tho", goc = ROOT, hai = false }) {
  const kho = khoGia(SAU.map((c) => ({ ...c, ms: 30_000 })));
  const dk = dockerGia({ cham: { mau: ai === "tho" ? "*_p2_*" : "*_that_[0-9]*", giay: 8 } });
  const [c, a] = lenhLuot(kho, { goc });
  const p = spawn(c, a, { env: moiTruong(dk, { ...NANG_SAU, CHAY_THAT_SO_THO: "2" }), stdio: "ignore" });
  const dang = () => readdirSync(path.join(dk.d, "dang"));
  let me = null;
  for (let i = 0; i < 200 && !me; i++) {
    await ngu(50);
    if (!dang().length) continue;
    if (ai === "chinh") { me = p.pid; break; }
    const dong = readFileSync(kho.urlLog, "utf8").split("\n").filter(Boolean);
    if (dong.length) me = pidMe(Number(dong[0].split("\t")[2]));
  }
  const ten = dang()[0];
  assert.ok(me && ten, "đối chứng: phải bắt được lúc DB đang chép");
  const gui = (ds, s) => { for (const x of ds) { try { process.kill(x, s); } catch { /* đã hết */ } } };
  const t0 = Date.now();
  if (cach === "me") gui([me], tin);
  else {
    const cay = caCay(me);
    gui(cay, "SIGTERM");
    if (hai) { await ngu(300); gui(cay, "SIGTERM"); }
    await ngu(4000);
    gui(new Set([...cay, ...cay.flatMap(caCay)]), "SIGKILL");
  }
  for (let i = 0; i < 250 && (dang().length || Date.now() - t0 < 6000); i++) await ngu(100);
  assert.deepEqual(dang(), [], "phiên chép phải đã hết, nếu không thì chưa kết luận được");
  // SIGKILL mẹ: db-thu.sh của thợ 2 chờ chép xong, thấy mẹ mất rồi mới xoá — cho 8 giây để dọn.
  const con = () => readdirSync(path.join(dk.d, "co")).filter((f) => f === ten);
  for (let i = 0; i < 80 && (con().length || tienTrinhCua(kho.g)); i++) await ngu(100);
  try { p.kill("SIGKILL"); } catch { /* đã hết */ }
  return { con: con(), sot: tienTrinhCua(kho.g) };
}

for (const [ten, tuy] of [
  ["SIGTERM mẹ khi DB thợ 2 đang chép", {}],
  ["SIGKILL mẹ khi DB thợ 2 đang chép", { tin: "SIGKILL" }],
  ["dừng cả cây (SIGTERM, 4 giây sau SIGKILL) khi DB thợ 2 đang chép", { cach: "cay" }],
  ["dừng cả cây khi DB của chính lượt đang chép", { cach: "cay", ai: "chinh" }],
]) {
  test(`E2 ${ten} → DB ấy không còn trên cụm, không còn tiến trình test`, async () => {
    const { con, sot } = await gietLucChep(tuy);
    assert.deepEqual(con, [], "DB còn sau khi dừng lúc đang chép");
    assert.equal(sot, "", "còn tiến trình test sau khi dừng lúc đang chép");
  });
}

test("E2 chiều đỏ: bản sao db-thu.sh không cắt phiên đang chép → DB thợ 2 còn khi dừng cả cây", async () => {
  const g = banSao((s) => s.replace('case "$(cat_phien_chep)" in', 'case 0 in'), "db/db-thu.sh");
  const { con } = await gietLucChep({ cach: "cay", goc: g });
  assert.throws(() => assert.deepEqual(con, [], "DB còn sau khi dừng lúc đang chép"), /DB còn sau khi dừng lúc đang chép/);
});

// Bước dọn mở bằng 1 giây chờ và tín hiệu thứ hai gửi sau 300 ms, nên nó chắc chắn rơi vào khe trước `trap '' TERM INT`.
const CHAM_DON = (s) => s.replace("    trap '' TERM INT  # bên gọi", "    sleep 1\n    trap '' TERM INT  # bên gọi");
test("E2 hai tín hiệu dừng sát nhau, tín hiệu sau rơi vào đầu bước dọn → DB thợ 2 vẫn được dọn", async () => {
  const { con } = await gietLucChep({ cach: "cay", hai: true, goc: banSao(CHAM_DON, "db/db-thu.sh") });
  assert.deepEqual(con, [], "DB còn sau hai tín hiệu dừng");
});
test("E2 chiều đỏ: bản sao để bẫy tín hiệu tự exit → DB còn sau hai tín hiệu dừng", async () => {
  const g = banSao((s) => CHAM_DON(s).replace("trap 'nhan_dung 143' TERM", "trap 'exit 143' TERM"), "db/db-thu.sh");
  const { con } = await gietLucChep({ cach: "cay", hai: true, goc: g });
  assert.throws(() => assert.deepEqual(con, [], "DB còn sau hai tín hiệu dừng"), /DB còn sau hai tín hiệu dừng/);
});

/** SIGTERM mẹ đúng lúc nó đang đếm DB để mở thợ 3; trả các DB được dựng SAU tín hiệu. Xoá DB thợ 2 mất 2 giây nên mẹ còn sống khi đếm xong. */
async function dungLucXetTho3(goc) {
  const kho = khoGia(SAU.map((c) => ({ ...c, ms: 30_000 })));
  const dk = dockerGia({ demGiay: 1, xoaGiay: 2 });
  const [c, a] = lenhLuot(kho, { goc });
  const p = spawn(c, a, { env: moiTruong(dk, { ...NANG_SAU, CHAY_THAT_SO_THO: "3" }), stdio: "ignore" });
  const xong = new Promise((r) => p.on("exit", r));
  const dem = () => dongLog(dk.log).filter((l) => l.includes("chay-that-dem")).length;
  for (let i = 0; i < 400 && dem() < 2; i++) await ngu(25);
  const dong = readFileSync(kho.urlLog, "utf8").split("\n").filter(Boolean);
  assert.ok(dem() === 2 && dong.length, "đối chứng: phải bắt được lúc đang đếm cho thợ 3");
  const truoc = dbTaoRa(dk.log);
  process.kill(pidMe(Number(dong[0].split("\t")[2])), "SIGTERM");
  await xong;
  await ngu(1500);
  return dbTaoRa(dk.log).filter((d) => !truoc.includes(d));
}
test("E2 SIGTERM mẹ lúc đang xét mở thợ 3 → không dựng thêm DB nào sau lệnh dừng", async () => {
  assert.deepEqual(await dungLucXetTho3(ROOT), [], "dựng thêm DB sau lệnh dừng");
});
test("E2 chiều đỏ: bản sao không xét lại lệnh dừng trước khi mở thợ → dựng thêm DB sau lệnh dừng", async () => {
  const moi = await dungLucXetTho3(banSao((s) => s.replace("        if (dung) return; // lệnh dừng", "        // lệnh dừng")));
  assert.throws(() => assert.deepEqual(moi, [], "dựng thêm DB sau lệnh dừng"), /dựng thêm DB sau lệnh dừng/);
});

/** Lượt có một đơn vị mà runner bị SIGKILL còn tệp test con chạy tiếp; trả tiến trình con ấy còn sống không khi lượt đã thoát. */
function runnerChet(goc) {
  const ca = [{ tep: "pipeline/a.test.mjs", ten: "CA-1", ms: 1500 }, { tep: "pipeline/b.test.mjs", ten: "CA-2 runner chết", ms: 100, kieu: "chetCon" }];
  const kho = khoGia(ca);
  const r = chayLuot(kho, dockerGia(), { ...nang(ca.map((c) => c.ten)), CHAY_THAT_SO_THO: "2" }, { goc });
  const pid = Number(readFileSync(kho.urlLog, "utf8").split("\n").find((l) => l.startsWith("CA-2")).split("\t")[2]);
  let song = true;
  try { process.kill(pid, 0); process.kill(pid, "SIGKILL"); } catch { song = false; }
  return { r, song };
}
test("E2 runner của một đơn vị bị giết → lượt đỏ, tiến trình test con không còn khi lượt thoát", () => {
  const { r, song } = runnerChet(ROOT);
  assert.notEqual(r.ma, 0, r.tat);
  assert.match(r.out, /ca không có kết quả: CA-2 runner chết/);
  assert.equal(song, false, "tiến trình test con còn sau khi lượt thoát");
});
test("E2 chiều đỏ: bản sao không dọn nhóm khi runner chết → tiến trình test con còn sau khi lượt thoát", () => {
  const { song } = runnerChet(banSao((s) => s.replace("{ nhom('SIGKILL'); process.exit(code ?? maTin(sig)); }", "{ process.exit(code ?? maTin(sig)); }")));
  assert.throws(() => assert.equal(song, false, "tiến trình test con còn sau khi lượt thoát"), /tiến trình test con còn sau khi lượt thoát/);
});

/** Lần chép đầu hỏng, SIGTERM tới db-thu.sh lúc nó chờ thử lại; trả số lần chép. */
async function dungGiuaHaiLanChep(goc) {
  const dk = dockerGia({ createdbHong: "_thu_" });
  const p = spawn("bash", [path.join(goc, "db/db-thu.sh"), "oneinvest_suite_thu", "--chay", "true"], { env: moiTruong(dk), stdio: "ignore" });
  const xong = new Promise((r) => p.on("exit", r));
  const chep = () => dongLog(dk.log).filter((l) => l.includes("createdb")).length;
  for (let i = 0; i < 200 && !chep(); i++) await ngu(25);
  await ngu(500);
  process.kill(p.pid, "SIGTERM");
  assert.equal(await xong, 143);
  return chep();
}
test("E2 SIGTERM giữa hai lần chép → không mở lần chép mới", async () => {
  assert.equal(await dungGiuaHaiLanChep(ROOT), 1, "mở lần chép mới sau lệnh dừng");
});
test("E2 chiều đỏ: bản sao không xét lệnh dừng ở đầu mỗi lần chép → mở lần chép mới", async () => {
  const g = banSao((s) => s.replace('for lan in 1 2 3; do\n    [ -z "$DUNG" ] || exit "$DUNG"\n', "for lan in 1 2 3; do\n"), "db/db-thu.sh");
  const n = await dungGiuaHaiLanChep(g);
  assert.throws(() => assert.equal(n, 1, "mở lần chép mới sau lệnh dừng"), /mở lần chép mới sau lệnh dừng/);
});

// ── E3 · AC-3 đỏ không bị che ────────────────────────────────────────────────────────────────────────────────────────────────
const demDong = (out, k) => [...out.matchAll(new RegExp(`^ℹ ${k} (\\d+)$`, "gm"))].map((m) => Number(m[1]));

test("E3 lượt lành: không dòng ca đỏ nào, mã 0", () => {
  const r = chayLuot(khoGia(SAU), dockerGia(), { ...NANG_SAU, CHAY_THAT_SO_THO: "3" });
  assert.equal(r.ma, 0, r.tat);
  assert.deepEqual(caDo(r.out), []);
  assert.deepEqual(demDong(r.out, "fail"), [0]);
});

/** Lỗi khuôn đầu ra một lượt có đúng một ca đỏ `ten`. */
function loiMotCaDo(r, ten, tong) {
  const loi = [];
  if (r.ma === 0) loi.push("ca đỏ bị che (mã 0)");
  const f = demDong(r.out, "fail");
  if (f.length !== 1) loi.push(`nhiều hơn một dòng ℹ fail (${f.length})`);
  else if (f[0] !== 1) loi.push(`ℹ fail ${f[0]}, phải 1`);
  const t = demDong(r.out, "tests");
  if (t.length !== 1 || t[0] !== tong) loi.push(`ℹ tests ${t.join(",")}, phải một dòng ${tong}`);
  const cuoi = r.out.split("\n").slice(-40).join("\n");
  if (!caDo(cuoi).includes(ten)) loi.push(`lượt soát hằng ngày không bóc được ca đỏ «${ten}» từ 40 dòng cuối`);
  return loi;
}

test("E3 một ca đỏ ở thợ 2: mã khác 0, một dòng ℹ fail = 1, ℹ tests bằng tổng, bộ soát hằng ngày bóc đúng tên", () => {
  const ca = [{ tep: "pipeline/a.test.mjs", ten: "CA-1 dài", ms: 3000 }, { tep: "pipeline/b.test.mjs", ten: "CA-2 đỏ", ms: 100, kieu: "do" },
    { tep: "pipeline/c.test.mjs", ten: "CA-3", ms: 100 }];
  const r = chayLuot(khoGia(ca), dockerGia(), { ...nang(["CA-1 dài", "CA-2 đỏ"]), CHAY_THAT_SO_THO: "2" });
  assert.match(r.out, /── thợ 2 · đơn vị 2\/3/, r.tat);
  assert.deepEqual(loiMotCaDo(r, "CA-2 đỏ", 3), []);
});

// Cụm đã đủ DB nên không mở thợ phụ: không có bước chờ dọn DB nào vô tình cho ống kịp xả.
const caDoDai = (goc) => chayLuot(khoGia([{ tep: "pipeline/a.test.mjs", ten: "CA-1 đỏ dài", ms: 100, kieu: "doDai" }]), dockerGia({ song: 4 }),
  { ...nang(["CA-1 đỏ dài"]), CHAY_THAT_SO_THO: "2" }, { goc });
test("E3 ca đỏ in hơn 500 KB: tên ca đỏ và dòng tổng vẫn tới bên đọc", () => {
  const r = caDoDai(ROOT);
  assert.ok(r.out.length > 400_000, `đối chứng: đầu ra phải dài (${r.out.length})`);
  assert.deepEqual(loiMotCaDo(r, "CA-1 đỏ dài", 1), []);
});
test("E3 chiều đỏ: bản sao thoát ngay không chờ xả → mất dòng ℹ fail", () => {
  const r = caDoDai(banSao((s) => s.replace("  await xaRa();\n  process.exit(do_ ? 1 : 0);", "  process.exit(do_ ? 1 : 0);")));
  assert.ok(loiMotCaDo(r, "CA-1 đỏ dài", 1).includes("nhiều hơn một dòng ℹ fail (0)"), "đầu ra không bị cắt — chiều đỏ rỗng");
});

test("E3 đơn vị bị giết bằng SIGKILL → mã khác 0, gọi tên ca", () => {
  const ca = [{ tep: "pipeline/a.test.mjs", ten: "CA-1", ms: 1500 }, { tep: "pipeline/b.test.mjs", ten: "CA-2 chết", ms: 100, kieu: "chet" }];
  const r = chayLuot(khoGia(ca), dockerGia(), { ...nang(["CA-1", "CA-2 chết"]), CHAY_THAT_SO_THO: "2" });
  assert.notEqual(r.ma, 0, r.tat);
  assert.match(r.out, /bị giết|ca không có kết quả: CA-2 chết/);
  assert.ok(caDo(r.out.split("\n").slice(-40).join("\n")).includes("CA-2 chết"), r.out);
});

test("E3 chiều đỏ: bản sao để nguyên dòng tổng của đơn vị → «nhiều hơn một dòng ℹ fail»", () => {
  const g = banSao((s) => s.replace("const than = kq.out.replace(/^ℹ (\\w+) /gm, '  [đơn vị] $1 ');", "const than = kq.out;"));
  const ca = [{ tep: "pipeline/a.test.mjs", ten: "CA-1", ms: 800 }, { tep: "pipeline/b.test.mjs", ten: "CA-2 đỏ", ms: 100, kieu: "do" }];
  const r = chayLuot(khoGia(ca), dockerGia(), { ...nang(["CA-1", "CA-2 đỏ"]), CHAY_THAT_SO_THO: "2" }, { goc: g });
  assert.ok(loiMotCaDo(r, "CA-2 đỏ", 2).some((l) => l.startsWith("nhiều hơn một dòng ℹ fail")), r.out);
});

test("E3 chiều đỏ: bản sao chỉ lấy mã của thợ 1 → «ca đỏ bị che»", () => {
  const g = banSao((s) => s.replace("const do_ = doTen.length > 0 || loi.length > 0 || ketQua.some((k) => k.ma !== 0);",
    "const do_ = ketQua.some((k) => k.tho === 1 && k.ma !== 0);"));
  const ca = [{ tep: "pipeline/a.test.mjs", ten: "CA-1 dài", ms: 2500 }, { tep: "pipeline/b.test.mjs", ten: "CA-2 đỏ", ms: 100, kieu: "do" }];
  const r = chayLuot(khoGia(ca), dockerGia(), { ...nang(["CA-1 dài", "CA-2 đỏ"]), CHAY_THAT_SO_THO: "2" }, { goc: g });
  assert.ok(loiMotCaDo(r, "CA-2 đỏ", 2).includes("ca đỏ bị che (mã 0)"), r.out);
});

// ── E4 · AC-4 số thợ theo máy ────────────────────────────────────────────────────────────────────────────────────────────────
const LUOT = "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_pipeline_that_4242";
const MA_TRAN = [
  ["may-thu, DB lượt", "may-thu", { DATABASE_URL: LUOT, DB_THU_DB: "oneinvest_suite_pipeline_that_4242" }, 1],
  ["vắng tệp vai, DB lượt", null, { DATABASE_URL: LUOT, DB_THU_DB: "oneinvest_suite_pipeline_that_4242" }, 1],
  ["may-phat-trien, DB lượt", "may-phat-trien", { DATABASE_URL: LUOT, DB_THU_DB: "oneinvest_suite_pipeline_that_4242" }, 3],
  ["may-phat-trien, DB của CI", "may-phat-trien", { DATABASE_URL: "postgres://postgres:postgres@localhost:5432/oneinvest_ci" }, 1],
  ["may-phat-trien, DB hồ sơ khác", "may-phat-trien", { DATABASE_URL: "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_suite_khac_4242", DB_THU_DB: "oneinvest_suite_khac_4242" }, 1],
  ["may-phat-trien, URL lượt mà không có DB_THU_DB", "may-phat-trien", { DATABASE_URL: LUOT }, 1],
  ["may-phat-trien, không đặt DATABASE_URL", "may-phat-trien", {}, 1],
];

/** Số thợ mỗi ô của ma trận theo `that` (đường tới chay-that.mjs); lỗi là chuỗi. */
function loiMaTran(that) {
  const dk = dockerGia();
  const loi = [];
  for (const [ten, vai, them, mong] of MA_TRAN) {
    const tepVai = path.join(dk.d, `vai-${loi.length}-${ten.length}.env`);
    if (vai) writeFileSync(tepVai, `VAI=${vai}\n`);
    const env = moiTruong(dk, { ...them, ONEHUB_HAI_MAY_TEP: vai ? tepVai : path.join(dk.d, "khong-co.env") });
    const r = spawnSync(process.execPath, [that, "--so-tho"], { env, encoding: "utf8" });
    const n = Number(r.stdout.trim());
    if (n !== mong) loi.push(mong === 1 ? `dựng thêm DB trên cụm lạ: ô «${ten}» ra ${r.stdout.trim() || r.stderr}` : `ô «${ten}» ra ${n}, phải ${mong}`);
  }
  return loi;
}

test("E4 ma trận vai × DATABASE_URL ra đúng số thợ", () => {
  assert.deepEqual(loiMaTran(THAT), []);
});

/** Đối số node --test của lời gọi một thợ ở commit gốc: rút từ --liet của bản gốc và khuôn lời gọi trong mã gốc. */
function doiSoGoc() {
  const g = mkdtempSync(path.join(tmpdir(), "ptc-goc-"));
  for (const f of ["pipeline/chay-that.mjs", "scripts/lib/ci-can-du-lieu.mjs", "scripts/lib/vai-may.mjs"]) {
    mkdirSync(path.dirname(path.join(g, f)), { recursive: true });
    writeFileSync(path.join(g, f), execFileSync("git", ["-C", ROOT, "show", `${MOC.goc}:${f}`]));
  }
  const src = readFileSync(path.join(g, "pipeline/chay-that.mjs"), "utf8");
  assert.match(src, /\['--test', '--test-concurrency=1', \.\.\.mau, \.\.\.tep\]/, "khuôn lời gọi ở commit gốc đã khác");
  const env = { ...process.env, ONEHUB_HAI_MAY_TEP: "/khong-co/hai-may.env" };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, [path.join(g, "pipeline/chay-that.mjs"), "--liet", "--danh-sach", path.join(ROOT, "scripts/ci-bo-qua.json"), "--goc", ROOT], { env, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const dong = r.stdout.split("\n").filter(Boolean);
  const tep = dong.filter((l) => l.startsWith("pipeline/")).map((l) => path.join(ROOT, l));
  const ten = dong.filter((l) => !l.startsWith("pipeline/"));
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return ["--test", "--test-concurrency=1", ...ten.map((t) => `--test-name-pattern=^${esc(t)}$`), ...tep];
}

/** Lời gọi một thợ của `that`: không gọi docker, đối số bằng bản gốc. Lỗi là chuỗi. */
function loiMotTho(that) {
  const dk = dockerGia();
  const nodeGia = path.join(dk.d, "node-gia");
  const ghi = path.join(dk.d, "doi-so.json");
  writeFileSync(nodeGia, `#!/usr/bin/env node\nrequire("node:fs").writeFileSync(${JSON.stringify(ghi)}, JSON.stringify(process.argv.slice(2)));\n`);
  chmodSync(nodeGia, 0o755);
  writeFileSync(path.join(dk.d, "hai-may.env"), "VAI=may-thu\n");
  spawnSync(process.execPath, [that, "--goc", ROOT], { env: moiTruong(dk, { CHAY_THAT_NODE: nodeGia, DATABASE_URL: LUOT, DB_THU_DB: "oneinvest_suite_pipeline_that_4242" }), encoding: "utf8" });
  const loi = [];
  if (dongLog(dk.log).length) loi.push(`ô một thợ gọi docker: ${dongLog(dk.log)[0]}`);
  if (!existsSync(ghi)) return [...loi, "không gọi node --test"];
  const co = JSON.parse(readFileSync(ghi, "utf8"));
  const goc = doiSoGoc();
  for (const x of co) if (!goc.includes(x)) loi.push(`cờ lạ trong lời gọi một thợ: ${x}`);
  if (JSON.stringify(co) !== JSON.stringify(goc)) loi.push("đối số khác commit gốc");
  return loi;
}

test("E4 ô một thợ: không gọi docker, đối số node --test bằng commit gốc", () => {
  assert.deepEqual(loiMotTho(THAT), []);
});

test("E4 chiều đỏ: bản sao coi mọi URL là DB lượt → «dựng thêm DB trên cụm lạ»", () => {
  const g = banSao((s) => s.replace("if (!cum || !db || ten !== db || !/^oneinvest_suite_pipeline_that_[0-9]+$/.test(ten)) {", "if (false) {"));
  assert.ok(loiMaTran(path.join(g, "pipeline/chay-that.mjs")).some((l) => l.startsWith("dựng thêm DB trên cụm lạ")));
});

test("E4 chiều đỏ: bản sao thêm một cờ vào lời gọi một thợ → ghim cờ ấy", () => {
  const g = banSao((s) => s.replace("['--test', '--test-concurrency=1', ...mau, ...tep]", "['--test', '--test-concurrency=1', '--test-timeout=5', ...mau, ...tep]"));
  assert.ok(loiMotTho(path.join(g, "pipeline/chay-that.mjs")).includes("cờ lạ trong lời gọi một thợ: --test-timeout=5"));
});

// ── E5 · AC-5 thiếu chỗ thì bớt thợ ──────────────────────────────────────────────────────────────────────────────────────────
/** Một lượt ba thợ với docker giả `dk`: số thợ đã chạy, số dòng «bớt thợ», mã. */
function luotCho(dkOpt, goc = ROOT) {
  const kho = khoGia(SAU);
  const r = chayLuot(kho, dockerGia(dkOpt), { ...NANG_SAU, CHAY_THAT_SO_THO: "3" }, { goc });
  const tho = new Set([...r.out.matchAll(/^── thợ (\d+) /gm)].map((m) => m[1])).size;
  return { r, tho, bot: r.err.split("\n").filter((l) => l.includes("bớt thợ")), du: loiDuCa(r.out, SAU.map((c) => c.ten)) };
}

for (const [ten, opt, moTho] of [
  ["đĩa còn đúng một bản cộng 25 GB → mở thợ", { co: 8, dia: 33 }, true],
  ["đĩa thiếu 1 GB → bớt thợ", { co: 8, dia: 32 }, false],
  ["3 DB đang sống → mở thợ", { song: 3 }, true],
  ["4 DB đang sống → bớt thợ", { song: 4 }, false],
  ["createdb thợ phụ hỏng → bớt thợ", { createdbHong: "_p2_" }, false],
]) {
  test(`E5 ${ten}; mọi ca vẫn chạy, mã 0`, { timeout: 90_000 }, () => {
    const { r, tho, bot, du } = luotCho(opt);
    assert.equal(r.ma, 0, r.tat);
    assert.deepEqual(du, []);
    if (moTho) { assert.equal(tho, 3, r.tat); assert.deepEqual(bot, []); }
    else { assert.equal(tho, 1, r.tat); assert.equal(bot.length, 1, bot.join("\n")); }
  });
}

test("E5 chiều đỏ: bản sao bỏ phép soát đĩa → «mở thợ khi thiếu đĩa»", () => {
  const g = banSao((s) => s.replace("if (con - co < SAN_GB) return", "if (false) return"));
  const { tho } = luotCho({ co: 8, dia: 32 }, g);
  assert.throws(() => assert.equal(tho, 1, "mở thợ khi thiếu đĩa"), /mở thợ khi thiếu đĩa/);
});

test("E5 chiều đỏ: bản sao đổi sàn 25 thành 10 → ô thiếu 1 GB mở thợ", () => {
  const g = banSao((s) => s.replace("const SAN_GB = 25;", "const SAN_GB = 10;"));
  assert.equal(luotCho({ co: 8, dia: 32 }, g).tho, 3);
});
