// node --test scripts/s03-lan-nhanh-job.test.mjs
// PL22 duong-theo-tung-tin E9 (phần lệnh giả), E10 (phần chuỗi bước): tệp bọc nạp S03 và nhịp 15 phút theo công tắc `s03:lan-nhanh`. Chép NGUYÊN hai
// tệp bọc thật + job-step.sh vào cây tạm; `node` giả đầu PATH ghi nhãn bước kèm đối số, trả công tắc theo CT_GIA, hỏng theo FAIL. Không DB, không cloud.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, afterEach, test } from "node:test";
import { fileURLToPath } from "node:url";

import { docNhanhS03 } from "./lib/canh-bao/nhat-ky-luot.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NAP = "scripts/zalo-import-daily.sh";
const NHIP = "scripts/s03-nhip-15.sh";
const LAN = "pipeline/lan-nhanh-s03.mjs";
const STATE = "pipeline/logs/apify-daily.state";
const SCRATCH = mkdtempSync(path.join(realpathSync(tmpdir()), "s03-lan-nhanh-"));
after(() => rmSync(SCRATCH, { recursive: true, force: true }));

// Bước mang DUNG_O dừng tới khi có tệp DI_TIEP; bước mang GIET_O tự giết cả tệp bọc (kill -9) giữa lúc chạy.
const NODE = `#!/bin/bash
step=node; doi=""
for a in "$@"; do
  if [ "$step" = node ]; then case "$a" in *.mjs|*.js|*.ts) step="$(basename "$a")"; step="\${step%.*}";; esac; else doi="$doi $a"; fi
done
if [ "$step" = lan-nhanh-s03 ] && [ "$doi" = " che-do" ]; then [ "\${CT_GIA:-}" = hong ] && exit 1; [ "\${CT_GIA:-}" = db-chet ] && { echo tat; echo "không đọc được công tắc (ECONNREFUSED)" >&2; exit 0; }; echo "\${CT_GIA:-tat}"; exit 0; fi
[ "$step" = import-airbnb ] && doi=" $(basename "$doi")"
echo "$step$doi|\${PGOPTIONS:-}" >> "$SEEN"
[ "$step$doi" = "\${CHAM_O:-}" ] && /bin/sleep 2
[ "$step" = "\${GIET_O:-}" ] && { kill -9 $PPID; exit 1; }
[ "$step" = "\${DUNG_O:-}" ] && { : > "$ROOT_CAY/.dang-dung"; until [ -f "$ROOT_CAY/.di-tiep" ]; do /bin/sleep 0.05; done; }
IFS=',' read -ra items <<< "\${FAIL:-}"
for it in "\${items[@]}"; do
  IFS=':' read -r ten ma chu <<< "$it"
  if [ "$ten" = "$step" ]; then echo "error: $chu" >&2; exit "$ma"; fi
done
exit 0
`;
const TS = (n) => `2026-10-25T00000${n}Z`;

function cay({ soSnap = 1, lan = true, nap = null } = {}) {
  const root = mkdtempSync(path.join(SCRATCH, "cay-"));
  for (const d of ["scripts/lib", "pipeline/logs", "agent", ".bin", ".home"]) mkdirSync(path.join(root, d), { recursive: true });
  for (const f of [NAP, NHIP, "scripts/lib/job-step.sh"]) copyFileSync(path.join(REPO, f), path.join(root, f));
  if (nap) writeFileSync(path.join(root, NAP), nap);
  if (lan) writeFileSync(path.join(root, LAN), "");
  writeFileSync(path.join(root, "pipeline/doc-gop-hang-ngay.sh"), '#!/bin/bash\nexec node "$(dirname "$0")/doc-gop-hang-ngay.mjs"\n');
  for (let i = 1; i <= soSnap; i++) themSnap(root, i);
  writeFileSync(path.join(root, STATE), "2026-10-24T000000Z");
  for (const [t, c] of [["node", NODE], ["sleep", "#!/bin/bash\nexit 0\n"]]) {
    writeFileSync(path.join(root, ".bin", t), c);
    chmodSync(path.join(root, ".bin", t), 0o755);
  }
  return root;
}
function themSnap(root, i) {
  const d = path.join(root, `collector/snapshots/hanoi/hanoi__zalo-agent__${TS(i)}`);
  mkdirSync(d, { recursive: true });
  writeFileSync(path.join(d, "manifest.json"), "{}\n");
}
const dangChay = new Set();
afterEach(() => { for (const root of dangChay) writeFileSync(path.join(root, ".di-tiep"), ""); dangChay.clear(); }); // ca hỏng giữa chừng: thả tiến trình đang đứng
let soLan = 0;
function moiTruong(root, env) {
  const seen = path.join(root, `.seen-${++soLan}`);
  writeFileSync(seen, "");
  return { seen, env: { PATH: `${path.join(root, ".bin")}:/usr/bin:/bin`, HOME: path.join(root, ".home"), DATABASE_URL: "postgres://127.0.0.1:9/khong-co",
    TMPDIR: path.join(root, ".home"), ROOT_CAY: root, SEEN: seen, ...env } };
}
const docGoi = (seen) => readFileSync(seen, "utf8").split("\n").filter(Boolean).map((l) => l.split("|"));
const ketQua = (code, chu, seen) => ({ code, chu, goi: docGoi(seen).map(([b]) => b), pgo: Object.fromEntries(docGoi(seen)) });
function chay(root, tep, cheDo, { nhanh = false, ...env } = {}) {
  const m = moiTruong(root, { ...(cheDo ? { CT_GIA: cheDo } : {}), ...env });
  const r = spawnSync("/bin/bash", [path.join(root, tep), ...(nhanh ? ["--luot-nhanh"] : [])], { cwd: root, encoding: "utf8", timeout: 60_000, env: m.env });
  return ketQua(r.status, `${r.stdout}${r.stderr}`, m.seen);
}
function khoi(root, tep, cheDo, { nhanh = false, ...env } = {}) {
  const m = moiTruong(root, { CT_GIA: cheDo, ...env });
  const p = spawn("/bin/bash", [path.join(root, tep), ...(nhanh ? ["--luot-nhanh"] : [])], { cwd: root, env: m.env });
  let chu = "";
  for (const o of [p.stdout, p.stderr]) o.on("data", (d) => { chu += d; });
  dangChay.add(root);
  return { xong: new Promise((ok) => p.on("close", (code) => ok(ketQua(code, chu, m.seen)))) };
}
async function choTep(tep) {
  for (let i = 0; i < 600; i++) {
    if (existsSync(tep)) return;
    await new Promise((ok) => setTimeout(ok, 50));
  }
  assert.fail(`không thấy ${path.basename(tep)} sau 30 giây`);
}

const NAP1 = `import-airbnb ${`hanoi__zalo-agent__${TS(1)}`}`;
const BA = ["transform-media S03 S05", "refresh-bait-gap", "xep-hang-gia"];
const PHUONG = "phuong-tu-du-an --ghi --noi-tiep";
const CUOI = ["doc-gop-hang-ngay", "enrich-run"];
const CU = [NAP1, "transform-zalo", PHUONG, ...BA];

test("PL22-AC-8/chuoi-buoc: công tắc tắt, vắng tệp, đọc hỏng hay giá trị lạ thì chuỗi như trước vòng; nap, day đổi đúng bước", () => {
  for (const [ten, cheDo, lan] of [["vắng tệp", "day", false], ["chưa ai đổi", null, true], ["tat", "tat", true], ["đọc hỏng", "hong", true], ["lạ", "bat", true]]) {
    const n = chay(cay({ lan }), NAP, cheDo, { nhanh: true });
    assert.deepEqual([n.code, n.goi, n.pgo["transform-zalo"]], [0, CU, "-c lock_timeout=10s"], `${ten}, lượt nhanh`);
    const d = chay(cay({ lan }), NAP, cheDo);
    assert.deepEqual([d.code, d.goi], [0, [...CU, ...CUOI]], `${ten}, lượt 00:00`);
  }
  // Sổ lượt chạy đóng lượt ở bước đẩy riêng: dòng ấy phải có ở mọi chế độ, cuối lượt nhanh.
  for (const cheDo of ["tat", "nap", "day"]) {
    const buoc = [...chay(cay(), NAP, cheDo, { nhanh: true }).chu.matchAll(/^JOB STEP \[zalo-import-daily\] bước (\S+) mã 0 /gm)].map((m) => m[1]);
    assert.deepEqual(buoc, ["truoc-lan-claude", "transform-zalo", "phuong-tu-du-an", ...(cheDo === "tat" ? BA.map((b) => b.split(" ")[0]) : []), "day-rieng"], cheDo);
  }
  // Dòng giây của cả lượt: chỉ khi công tắc bật và lượt sạch; phủ cả bước đẩy, không phải riêng bước dựng tin.
  const TRON = /^LƯỢT NHANH S03 trọn lượt \d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ: (\d+)s$/m;
  assert.doesNotMatch(chay(cay(), NAP, "tat", { nhanh: true }).chu, TRON);
  assert.doesNotMatch(chay(cay(), NAP, "nap").chu, TRON, "lượt 00:00");
  for (const FAIL of ["lan-nhanh-s03:1:boom", "lan-nhanh-s03:1:lock timeout"]) assert.doesNotMatch(chay(cay(), NAP, "nap", { nhanh: true, FAIL }).chu, TRON, FAIL);
  const lau = chay(cay(), NAP, "day", { nhanh: true, CHAM_O: "lan-nhanh-s03 day" });
  assert.ok(Number(lau.chu.match(TRON)?.[1]) >= 2, `bước đẩy hai giây không vào giây của cả lượt: ${lau.chu.slice(-400)}`);
  // Bộ đọc của cảnh báo «lượt nhanh chậm» đọc đúng dòng tệp bọc thật vừa in.
  const doc = docNhanhS03(lau.chu).nhanh;
  assert.deepEqual([doc.length, doc[0]?.giay], [1, Number(lau.chu.match(TRON)[1])]);
  const luot = [NAP1, "lan-nhanh-s03 luot", PHUONG];
  const dem = [NAP1, "lan-nhanh-s03 doi-soat", PHUONG, ...BA];
  const n = chay(cay(), NAP, "nap", { nhanh: true });
  assert.deepEqual([n.code, n.goi, n.pgo["lan-nhanh-s03 luot"], n.pgo[NAP1]], [0, luot, "-c lock_timeout=45s", ""]);
  assert.deepEqual(chay(cay(), NAP, "nap").goi, [...dem, ...CUOI]);
  assert.deepEqual(chay(cay(), NAP, "day", { nhanh: true }).goi, [...luot, "lan-nhanh-s03 day"]);
  assert.deepEqual(chay(cay(), NAP, "day").goi, [...dem, "lan-nhanh-s03 day", ...CUOI]);
});

test("PL22-AC-7/khoa-cheo: khi bật, khoá chéo ở lượt nhanh là bỏ lượt; khi tắt vẫn là lỗi như trước vòng", () => {
  const bat = chay(cay(), NAP, "nap", { nhanh: true, FAIL: "phuong-tu-du-an:1:deadlock detected" });
  assert.equal(bat.code, 0, bat.chu);
  assert.match(bat.chu, /BỎ LƯỢT \[zalo-import-daily\] bước phuong-tu-du-an/);
  const tat = chay(cay(), NAP, "tat", { nhanh: true, FAIL: "phuong-tu-du-an:1:deadlock detected" });
  assert.equal(tat.code, 1);
  assert.match(tat.chu, /JOB FAIL \[zalo-import-daily\] bước phuong-tu-du-an mã 1/);
});

/** Lượt đêm đang đứng ở bước model đọc; snapshot mới tới, lượt nhanh chạy trọn; rồi lượt đêm đi tiếp. */
async function demDangDoc(nap) {
  const root = cay({ nap });
  const dem = khoi(root, NAP, "nap", { DUNG_O: "doc-gop-hang-ngay" });
  await choTep(path.join(root, ".dang-dung"));
  themSnap(root, 2);
  const nhanh = chay(root, NAP, "nap", { nhanh: true });
  writeFileSync(path.join(root, ".di-tiep"), "");
  return { nhanh, dem: await dem.xong, state: readFileSync(path.join(root, STATE), "utf8").trim() };
}

test("PL22-AC-7/dem-dang-doc: lượt đêm đang ở bước model đọc thì lượt nhanh vẫn lấy được khoá và nạp; bản phá giữ khoá qua bước model thì đỏ", async () => {
  const r = await demDangDoc(null);
  assert.deepEqual(r.nhanh.goi, [`import-airbnb hanoi__zalo-agent__${TS(2)}`, "lan-nhanh-s03 luot", PHUONG], r.nhanh.chu);
  assert.deepEqual([r.dem.code, r.dem.goi.slice(-2), r.state], [0, CUOI, TS(2)]);
  const that = readFileSync(path.join(REPO, NAP), "utf8");
  const nha = 'trap - EXIT; rm -rf "$LOCK_DIR"\n';
  assert.equal(that.split(nha).length, 2, "không thấy dòng nhả khoá nạp để phá");
  const pha = await demDangDoc(that.replace(nha, ""));
  assert.deepEqual([pha.nhanh.code, pha.nhanh.goi], [0, []], "bản phá giữ khoá mà lượt nhanh vẫn nạp: ca không phân biệt");
  assert.match(pha.nhanh.chu, /bỏ lượt/);
});

test("PL22-AC-7/hai-luot-nhanh: cùng lúc thì một chạy, một in dòng bỏ và thoát 0", async () => {
  const root = cay();
  const mot = khoi(root, NAP, "nap", { nhanh: true, DUNG_O: "lan-nhanh-s03" });
  await choTep(path.join(root, ".dang-dung"));
  const hai = chay(root, NAP, "nap", { nhanh: true });
  writeFileSync(path.join(root, ".di-tiep"), "");
  const r1 = await mot.xong;
  assert.deepEqual([hai.code, hai.goi], [0, []]);
  assert.match(hai.chu, /⏭ bỏ lượt \(khoá/);
  assert.deepEqual([r1.code, r1.goi.length], [0, 3], r1.chu);
});

test("PL22-AC-7/chet-giua-nap: bị giết giữa lúc nạp thì con trỏ đứng yên, khoá mồ côi được gỡ, lượt kế nạp lại, không snapshot nào bị bỏ hay nạp thừa", () => {
  const root = cay({ soSnap: 2 });
  const dau = chay(root, NAP, "nap", { nhanh: true, GIET_O: "import-airbnb" });
  assert.notEqual(dau.code, 0);
  assert.equal(readFileSync(path.join(root, STATE), "utf8").trim(), "2026-10-24T000000Z", "con trỏ nhảy qua snapshot chưa nạp");
  const sau = chay(root, NAP, "nap", { nhanh: true });
  assert.deepEqual([sau.code, sau.goi.filter((b) => b.startsWith("import"))], [0, [1, 2].map((i) => `import-airbnb hanoi__zalo-agent__${TS(i)}`)], sau.chu);
  assert.deepEqual(chay(root, NAP, "nap", { nhanh: true }).goi, ["lan-nhanh-s03 luot", PHUONG], "lượt thứ ba nạp lại snapshot đã nạp");
});

test("PL22-AC-7/nhip-15: chỉ chạy khi bật, đủ ba bước, không giữ khoá nạp; hai lượt của nó không chồng nhau", async () => {
  for (const cheDo of [null, "tat", "bat"]) {
    const r = chay(cay(), NHIP, cheDo);
    assert.deepEqual([r.code, r.goi], [0, []], `${cheDo}: ${r.chu}`);
  }
  const root = cay();
  const nhip = khoi(root, NHIP, "day", { DUNG_O: "refresh-bait-gap" });
  await choTep(path.join(root, ".dang-dung"));
  const nap = chay(root, NAP, "nap", { nhanh: true });
  assert.deepEqual([nap.code, nap.goi.length], [0, 3], `ba bước 15 phút đang chạy mà lượt nhanh không nạp: ${nap.chu}`);
  const chong = chay(root, NHIP, "nap");
  assert.deepEqual([chong.code, chong.goi], [0, []]);
  assert.match(chong.chu, /lượt trước còn chạy/);
  writeFileSync(path.join(root, ".di-tiep"), "");
  const r = await nhip.xong;
  assert.deepEqual([r.code, r.goi], [0, BA], r.chu);
  assert.deepEqual(chay(root, NHIP, "nap").goi, BA, "khoá của lượt đã xong còn chặn lượt sau");
});

test("PL22-AC-7/nhip-15-hong: đụng khoá thì bỏ bước, bốn lượt liền mới báo; lỗi khác báo ngay mà bước sau vẫn chạy", () => {
  const root = cay();
  const ma = [];
  for (let i = 0; i < 4; i++) ma.push(chay(root, NHIP, "nap", { FAIL: "refresh-bait-gap:1:canceling statement due to lock timeout" }).code);
  assert.deepEqual(ma, [0, 0, 0, 75]);
  assert.equal(chay(root, NHIP, "nap").code, 0);
  assert.equal(chay(root, NHIP, "nap", { FAIL: "xep-hang-gia:1:40P01" }).code, 0, "lượt sạch không đặt lại số đếm");
  const hong = chay(root, NHIP, "nap", { FAIL: "transform-media:3:boom" });
  assert.deepEqual([hong.code, hong.goi], [3, BA]);
  assert.match(hong.chu, /JOB FAIL \[s03-nhip-15\] bước transform-media mã 3/);
});

test("PL22-AC-7/nhip-15-luot-dem: lượt 00:00 đang nạp thì nhịp 15 phút bỏ lượt; sang bước model đọc thì chạy", async () => {
  const root = cay();
  const dem = khoi(root, NAP, "nap", { DUNG_O: "lan-nhanh-s03" });
  await choTep(path.join(root, ".dang-dung"));
  const r = chay(root, NHIP, "nap");
  assert.deepEqual([r.code, r.goi], [0, []], r.chu);
  assert.match(r.chu, /⏭ bỏ lượt \(lượt 00:00 đang nạp/);
  writeFileSync(path.join(root, ".di-tiep"), "");
  assert.equal((await dem.xong).code, 0);
  assert.deepEqual(chay(root, NHIP, "nap").goi, BA, "khoá nạp đã nhả mà nhịp 15 phút còn bỏ");
});

test("PL22-AC-7/nhip-15-treo: bước treo quá trần thì bị dừng, bước sau vẫn chạy, lượt báo hỏng", () => {
  const root = cay();
  const r = chay(root, NHIP, "nap", { DUNG_O: "transform-media", S03_NHIP_15_TRAN_BUOC: "1" });
  writeFileSync(path.join(root, ".di-tiep"), "");
  assert.deepEqual([r.code, r.goi], [142, BA], r.chu);
  assert.match(r.chu, /JOB FAIL \[s03-nhip-15\] bước transform-media mã 142/);
});

test("PL22-AC-7/nhip-15-cong-tac-hong: đang tắt thì thoát 0; DB chết hay lệnh đọc công tắc hỏng thì báo hỏng, không chạy bước nào", () => {
  const tat = chay(cay(), NHIP, "tat");
  assert.deepEqual([tat.code, tat.goi], [0, []], tat.chu);
  for (const ct of ["db-chet", "hong"]) {
    const r = chay(cay(), NHIP, ct);
    assert.deepEqual([r.code, r.goi], [1, []], r.chu);
    assert.match(r.chu, /JOB FAIL \[s03-nhip-15\] không đọc được công tắc/);
  }
});
