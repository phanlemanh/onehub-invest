// zalo-import-con-tro.test.mjs — ZC25 (nap-lai-raw-s03-chiu-ngat AC-11): con trỏ nạp hỏng thì DỪNG, không lặng lẽ nạp lại từ đầu;
// ghi con trỏ bằng tệp tạm rồi đổi tên. Ba con trỏ: tin ở zalo-import-daily.sh, tin ở apify-facebook-daily.sh, hồ sơ người bán.
// Chạy CHÍNH hai tệp bọc trong ROOT và HOME tạm; `node` là tệp giả nên không DB, không mạng, không bộ nạp thật.
// CON_TRO_GOC trỏ gốc cây lấy hai tệp bọc (mặc định kho này) — probes/con-tro.sh dùng nó để chạy bản cũ và bản phá.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const KHO = join(dirname(fileURLToPath(import.meta.url)), "..");
const GOC = process.env.CON_TRO_GOC || KHO;
const MOC_0 = "00000000T000000";
const TIN = ["hanoi__zalo-agent__2026-11-01T010000", "hcmc__zalo-agent__2026-11-02T010000000", "hanoi__zalo-agent__2026-11-03T010000000-2"];
const HO_SO = ["hanoi__s03-ho-so__2026-11-01T020000000", "hanoi__s03-ho-so__2026-11-02T020000000"];
const moc = (t) => t.split("__").pop();

const CON_TRO = [
  { ten: "con trỏ tin, zalo-import-daily", tepBoc: "zalo-import-daily.sh", tep: "apify-daily.state", ban: TIN, kia: HO_SO, tin: true },
  { ten: "con trỏ tin, apify-facebook-daily", tepBoc: "apify-facebook-daily.sh", tep: "apify-daily.state", ban: TIN, kia: [], tin: true },
  { ten: "con trỏ hồ sơ, zalo-import-daily", tepBoc: "zalo-import-daily.sh", tep: "s03-ho-so.state", ban: HO_SO, kia: TIN, tin: false },
];

function dung() {
  const nha = mkdtempSync(join(tmpdir(), "con-tro-"));
  const root = join(nha, "repo");
  const logs = join(root, "pipeline", "logs");
  const bin = join(nha, ".local", "node-v24.21.0", "bin"); // thư mục hai tệp bọc đặt đầu PATH
  for (const d of [logs, bin, join(root, "scripts")]) mkdirSync(d, { recursive: true });
  cpSync(join(KHO, "scripts", "lib"), join(root, "scripts", "lib"), { recursive: true });
  for (const f of ["zalo-import-daily.sh", "apify-facebook-daily.sh"]) cpSync(join(GOC, "scripts", f), join(root, "scripts", f));
  mkdirSync(join(root, "agent"), { recursive: true });
  writeFileSync(join(root, "pipeline", "doc-gop-hang-ngay.sh"), "exit 0\n");
  for (const t of [...TIN, ...HO_SO]) {
    const d = join(root, "collector", "snapshots", t.split("__")[0], t);
    mkdirSync(d, { recursive: true });
    writeFileSync(join(d, "manifest.json"), "{}\n");
  }
  // bộ nạp giả: ghi tên bản thu kèm inode hai con trỏ lúc được gọi (con trỏ vắng thì «-»)
  writeFileSync(join(bin, "node"), `#!/bin/bash
case "$1" in */pipeline/import-airbnb.mjs)
  i() { [ -e "$1" ] && ls -i "$1" | awk '{print $1}' || echo -; }
  echo "$(basename "$2") $(i "${logs}/apify-daily.state") $(i "${logs}/s03-ho-so.state")" >> "${nha}/nap.txt"; exit "\${NAP_MA:-0}" ;;
*) basename "$1" >> "${nha}/buoc.txt" ;;
esac
exit 0
`, { mode: 0o755 });
  const chay = (tepBoc, doi = [], env = {}) => new Promise((xong) => {
    const con = spawn("/bin/bash", [join(root, "scripts", tepBoc), ...doi], {
      env: { PATH: "/usr/bin:/bin", HOME: nha, DATABASE_URL: "postgres://127.0.0.1:9/khong-co", ZALO_IMPORT_NODE_BIN: join(nha, "khong-co-node"), ...env },
      stdio: ["ignore", "pipe", "pipe"], timeout: 60_000,
    });
    let chu = "";
    con.stdout.on("data", (d) => { chu += d; });
    con.stderr.on("data", (d) => { chu += d; });
    con.on("close", (ma, tinHieu) => xong({ ma, tinHieu, chu }));
  });
  const goi = () => (existsSync(join(nha, "nap.txt")) ? readFileSync(join(nha, "nap.txt"), "utf8").trim().split("\n").filter(Boolean).map((l) => l.split(" ")) : []);
  const buoc = () => (existsSync(join(nha, "buoc.txt")) ? readFileSync(join(nha, "buoc.txt"), "utf8").trim().split("\n") : []);
  return { nha, bin, logs, chay, goi, buoc, nap: () => goi().map((g) => g[0]), don: () => rmSync(nha, { recursive: true, force: true }) };
}

const HONG = [
  ["rỗng", (t) => writeFileSync(t, "")],
  ["chỉ xuống dòng", (t) => writeFileSync(t, "\n\n")],
  ["sai khuôn", (t) => writeFileSync(t, "2026-11-0\n")],
  ["hai mốc", (t) => writeFileSync(t, "2026-11-01T010000\n2026-11-02T010000\n")],
  ["toàn byte 0", (t) => writeFileSync(t, Buffer.alloc(18))],
  ["không đọc được", (t) => { writeFileSync(t, "2026-11-01T010000\n"); chmodSync(t, 0o000); }],
];

describe("con trỏ nạp", { concurrency: 6 }, () => {
for (const c of CON_TRO) {
  for (const [tenHong, pha] of HONG) {
    test(`${c.ten}, ${tenHong}: thoát 3, không nạp theo nó, không ghi đè`, async () => {
      const m = dung();
      const tep = join(m.logs, c.tep);
      try {
        pha(tep);
        const truoc = statSync(tep);
        const r = await m.chay(c.tepBoc);
        assert.equal(r.ma, 3, `mã thoát phải là 3, được ${r.ma} ${r.tinHieu ?? ""}\n${r.chu}`);
        const dongLoi = r.chu.split("\n").filter((l) => l.includes(tep));
        assert.ok(dongLoi.length >= 1, `không dòng nào gọi tên tệp\n${r.chu}`);
        const nap = m.nap();
        assert.deepEqual(nap.filter((t) => c.ban.includes(t)), [], "không được nạp bản nào theo con trỏ hỏng");
        // câu tìm mốc chỉ nhận mốc mà chính tệp bọc nhận: dòng thử đuôi TEST xếp sau mọi mốc thật
        const sql = r.chu.match(/SELECT max\(.* FROM airbnb_snapshots WHERE source = '([^']+)' AND .* ~ '([^']+)'/);
        assert.ok(sql, `thiếu cách tìm mốc đúng trong DB\n${r.chu}`);
        assert.equal(sql[1], c.ban[0].split("__")[1]);
        assert.equal(sql[2], readFileSync(join(GOC, "scripts", c.tepBoc), "utf8").match(/^TS_RE='(.+)'$/m)[1]);
        assert.match(r.chu, /KHÔNG xoá tệp/, "thiếu câu cấm xoá tệp");
        if (c.tin) {
          assert.match(r.chu, /KHÔNG đặt về 00000000T000000/, "thiếu câu cấm đặt về mốc 0");
          assert.deepEqual(nap, [], "con trỏ tin hỏng thì dừng cả lượt");
        } else {
          assert.deepEqual(nap, c.kia, "con trỏ hồ sơ hỏng không được chặn chuỗi tin");
        }
        const sau = statSync(tep);
        assert.equal(sau.ino, truoc.ino, "tệp con trỏ bị thay");
        assert.equal(sau.mtimeMs, truoc.mtimeMs, "tệp con trỏ bị ghi");
        assert.ok(!existsSync(join(m.logs, "apify-daily.state.lock")), "khoá phải được gỡ");
      } finally {
        m.don();
      }
    });
  }

  for (const [tenMoc, giaTri, tu] of [
    ["tệp vắng", null, 0],
    ["mốc 0", `${MOC_0}\n`, 0],
    ["mốc giây", "2026-11-01T030000\n", 1],
    ["mốc mili-giây, không xuống dòng", "2026-11-01T030000123", 1],
    ["mốc có hậu tố trùng giờ", "2026-11-03T010000000-2\n", 9],
  ]) {
    test(`${c.ten}, ${tenMoc}: nạp như thường`, async () => {
      const m = dung();
      const tep = join(m.logs, c.tep);
      try {
        if (giaTri !== null) writeFileSync(tep, giaTri);
        const r = await m.chay(c.tepBoc);
        assert.equal(r.ma, 0, r.chu);
        assert.deepEqual(m.nap().filter((t) => c.ban.includes(t)), c.ban.slice(tu));
        const cuoi = tu >= c.ban.length ? giaTri.trim() : moc(c.ban.at(-1));
        assert.equal(readFileSync(tep, "utf8"), `${cuoi}\n`);
        assert.deepEqual(readdirSync(m.logs).filter((f) => f.startsWith(c.tep)), [c.tep], "sót tệp tạm hay khoá");
      } finally {
        m.don();
      }
    });
  }

  test(`${c.ten}: mỗi lần ghi là một tệp mới rồi đổi tên`, async () => {
    const m = dung();
    const tep = join(m.logs, c.tep);
    try {
      writeFileSync(tep, `${MOC_0}\n`);
      const r = await m.chay(c.tepBoc);
      assert.equal(r.ma, 0, r.chu);
      const cot = c.tin ? 1 : 2;
      const ino = [...m.goi().filter((g) => c.ban.includes(g[0])).map((g) => g[cot]), String(statSync(tep).ino)];
      // apify-facebook-daily ghi một lần ở cuối; zalo-import-daily ghi sau mỗi bản nạp được
      if (c.tepBoc.startsWith("apify")) assert.notEqual(ino.at(-1), ino[0], `inode không đổi: ${ino}`);
      else for (let i = 1; i < ino.length; i += 1) assert.notEqual(ino[i], ino[i - 1], `inode không đổi giữa hai lần ghi: ${ino}`);
    } finally {
      m.don();
    }
  });

  // bản thu đã vào DB đủ, chỉ mốc không tiến: tin vẫn phải được dựng, mã cuối mới đỏ. Lượt 15 phút có lối thoát riêng nên thử riêng.
  const dungTin = c.tepBoc.startsWith("apify") ? "transform-fb.mjs" : "transform-zalo.mjs";
  for (const [tenLuot, doi] of [["", []], ...(c.tin && c.tepBoc.startsWith("zalo") ? [[" ở lượt 15 phút", ["--luot-nhanh"]]] : [])])
  test(`${c.ten}: ghi con trỏ hỏng${tenLuot} thì vẫn dựng tin, mã cuối đỏ, tệp còn mốc cũ`, async () => {
    const m = dung();
    const tep = join(m.logs, c.tep);
    try {
      writeFileSync(tep, `${MOC_0}\n`);
      writeFileSync(join(m.bin, "mv"), `#!/bin/bash\nfor d in "$@"; do :; done\n[ "$d" = "${tep}" ] && exit 1\nexec /bin/mv "$@"\n`, { mode: 0o755 });
      const r = await m.chay(c.tepBoc, doi);
      assert.ok(m.buoc().includes(dungTin), `bước dựng tin không được gọi\n${r.chu}`);
      assert.equal(r.ma, 1, r.chu);
      assert.match(r.chu, c.tin ? /^JOB FAIL \[[a-z-]+\] bước ghi-con-tro mã 1$/m : /^JOB FAIL \[zalo-import-daily\] bước nap-ho-so mã 1$/m);
      assert.ok(r.chu.includes(`không ghi được con trỏ ${tep}`), r.chu);
      assert.equal(readFileSync(tep, "utf8"), `${MOC_0}\n`);
      assert.deepEqual(m.nap().filter((t) => c.ban.includes(t)), c.ban, "bản thu vẫn được nạp hết");
      if (!c.tin) assert.deepEqual(m.nap().filter((t) => c.kia.includes(t)), c.kia, "con trỏ hồ sơ không được chặn chuỗi tin");
    } finally {
      m.don();
    }
  });

  if (c.tin) test(`${c.ten}: nạp hỏng thì dừng trước bước dựng tin, dù con trỏ có ghi được hay không`, async () => {
    for (const mvHong of [false, true]) {
      const m = dung();
      const tep = join(m.logs, c.tep);
      try {
        writeFileSync(tep, `${MOC_0}\n`);
        if (mvHong) writeFileSync(join(m.bin, "mv"), "#!/bin/bash\nexit 1\n", { mode: 0o755 });
        const r = await m.chay(c.tepBoc, [], { NAP_MA: "7" });
        assert.equal(r.ma, 1, r.chu);
        assert.ok(!m.buoc().includes(dungTin), "không dựng tin trên dữ liệu thiếu");
        assert.equal(readFileSync(tep, "utf8"), `${MOC_0}\n`);
      } finally {
        m.don();
      }
    }
  });

  test(`${c.ten}: bị giết ngay trước khi đổi tên thì còn trọn mốc cũ, lượt sau chạy tiếp`, async () => {
    const m = dung();
    const tep = join(m.logs, c.tep);
    const cu = "2026-11-01T005959\n";
    try {
      writeFileSync(tep, cu);
      // chỉ giết ở đúng con trỏ đang thử; con trỏ kia đổi tên bình thường
      writeFileSync(join(m.bin, "mv"), `#!/bin/bash\nfor d in "$@"; do :; done\nif [ "$d" = "${tep}" ]; then kill -9 $PPID; exit 1; fi\nexec /bin/mv "$@"\n`, { mode: 0o755 });
      const r = await m.chay(c.tepBoc);
      assert.equal(r.tinHieu, "SIGKILL", `tệp bọc phải bị giết lúc đổi tên, được mã ${r.ma}\n${r.chu}`);
      assert.equal(readFileSync(tep, "utf8"), cu);
      rmSync(join(m.bin, "mv"));
      const r2 = await m.chay(c.tepBoc);
      assert.equal(r2.ma, 0, r2.chu);
      assert.equal(readFileSync(tep, "utf8"), `${moc(c.ban.at(-1))}\n`);
      assert.deepEqual(readdirSync(m.logs).filter((f) => f.startsWith(c.tep)), [c.tep], "sót tệp tạm");
    } finally {
      m.don();
    }
  });
}

});

test("hàm đọc và hàm ghi con trỏ giống hệt ở hai tệp bọc, khuôn mốc bằng TS_RE", () => {
  const cat = (f) => {
    const s = readFileSync(join(GOC, "scripts", f), "utf8");
    const a = s.indexOf("# <<<CON-TRO-NAP");
    const b = s.indexOf("# CON-TRO-NAP>>>");
    assert.ok(a >= 0 && b > a, `${f}: thiếu khối CON-TRO-NAP`);
    return { khoi: s.slice(a, b), tsRe: s.match(/^TS_RE='(.+)'$/m)?.[1] };
  };
  const z = cat("zalo-import-daily.sh");
  const a = cat("apify-facebook-daily.sh");
  assert.equal(z.khoi, a.khoi);
  for (const k of [z, a]) assert.equal(k.khoi.match(/khuon='(.+)'/)?.[1], k.tsRe);
});
