// HT111 canh-bao-toi-dien-thoai — S03 mất phiên thì gọi người nhận qua GitHub, và thước «tới lúc người biết».
// Bộ đẩy THẬT chạy trong tiến trình trên gốc tạm, `gh` giả ghi gói ra tệp; giàn test đưa gói vào bộ xử lý THẬT nối với kho giả
// trong bộ nhớ. Không gọi GitHub thật, không launchctl, không DB, không token. Tên ca «HT111-AC-<n> …» khớp rang/ca.sh.
// Mẫu viết tay (theo tài liệu GitHub, chưa có trả lời thật): lời hỏi tên gán được, lời gọi gán, danh sách 👍.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import { TIEN_TO, bamNhan } from "./lib/canh-bao/job.mjs";
import { KHUON_DONG, TEN_DIEU_KIEN } from "./lib/canh-bao/soan.mjs";
import { docEntries } from "./lib/canh-bao/soat.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/** Đời cảnh báo đang chạy trước hàng này: gói không có can_nguoi, bộ xử lý không gọi ai. */
const DOI_CU = "da9a72909";
const PHAN_BO_DAY = ["scripts/canh-bao-day.mjs", "scripts/lib/canh-bao", "scripts/lib/tier-a-source-names.mjs", "scripts/canh-bao-day",
  "pipeline/lib/tier-a-guard.mjs", "pipeline/lib/mask-source-names.mjs", "pipeline/lib/ai-calls.mjs", "db/migrations"];
const XU_LY = "scripts/canh-bao-day/cai-xu-ly.mjs";
const SO_VIEC = "scripts/lib/canh-bao/so-viec.mjs";
const CAN_NGUOI = "scripts/lib/canh-bao/can-nguoi.mjs";
const DAY = "scripts/canh-bao-day.mjs";
const KHO = "to-chuc/kho-nhan";
const PHUT = 60_000;
const T0 = new Date("2026-11-13T03:00:00.000Z"); // 10:00 giờ VN
const sau = (phut) => new Date(T0.getTime() + phut * PHUT);
const tam = (ten) => mkdtempSync(path.join(realpathSync(os.tmpdir()), `ht111-${ten}-`));
const bam = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");
const ENTRIES = docEntries(ROOT);

// ---------------------------------------------------------------- gốc mã
/** Gốc tạm chép bộ cảnh báo của cây này; `sua` = {đường: [[cũ, mới], …]} cho chiều đỏ — chuỗi không có thì ném. */
function gocChep(sua = {}) {
  const goc = tam("goc");
  for (const p of PHAN_BO_DAY) cpSync(path.join(ROOT, p), path.join(goc, p), { recursive: true });
  for (const [p, cap] of Object.entries(sua)) {
    let s = readFileSync(path.join(goc, p), "utf8");
    for (const [a, b] of cap) {
      assert.ok(s.includes(a), `bản chép đỏ: không thấy «${a}» trong ${p}`);
      s = s.replaceAll(a, b);
    }
    writeFileSync(path.join(goc, p), s);
  }
  return goc;
}
function gocDoiCu() {
  const goc = tam("goc-cu");
  const r = spawnSync("sh", ["-c", `git -C "$1" archive ${DOI_CU} ${PHAN_BO_DAY.join(" ")} | tar -x -C "$2"`, "sh", ROOT, goc], { encoding: "utf8" });
  assert.equal(r.status, 0, `git archive ${DOI_CU}: ${r.stderr}`);
  return goc;
}
const nap = async (goc) => {
  const m = (p) => import(pathToFileURL(path.join(goc, p)).href);
  const [day, xl, soan, gui, soViec] = await Promise.all([m(DAY), m(XU_LY), m("scripts/lib/canh-bao/soan.mjs"), m("scripts/lib/canh-bao/gui.mjs"), m(SO_VIEC)]);
  return { goc, day, xl, soan, gui, soViec, canNguoi: existsSync(path.join(goc, CAN_NGUOI)) ? await m(CAN_NGUOI) : null };
};
const MOI = await nap(ROOT);
const CU = await nap(gocDoiCu());

// ---------------------------------------------------------------- kho cảnh báo giả (trong bộ nhớ)
/** `gh` của workflow: giữ issue, ghi sổ mọi lời gọi kèm giờ giả. `ganDuoc`: các tên gán được. */
function khoGia({ ganDuoc = ["a-b", "c-d"] } = {}) {
  const k = { issues: [], so: [], luc: null };
  k.gh = (args) => {
    k.so.push({ luc: k.luc?.toISOString() ?? null, args });
    const co = (x) => args[args.indexOf(x) + 1];
    const [a, b] = args;
    if (a === "label") return "";
    if (a === "issue" && b === "list") return JSON.stringify(k.issues.filter((i) => i.state === "open").map(({ number, body }) => ({ number, body })));
    if (a === "issue" && b === "create") {
      const it = { number: k.issues.length + 1, title: co("--title"), body: co("--body"), state: "open", binhLuan: [], gan: [] };
      k.issues.push(it);
      return `https://github.com/${KHO}/issues/${it.number}\n`;
    }
    if (a === "issue") {
      const it = k.issues.find((i) => String(i.number) === args[2]);
      if (b === "comment") return it.binhLuan.push(co("--body")), "";
      if (b === "close") return (it.state = "closed"), "";
    }
    if (a === "api") {
      const hoi = b.match(new RegExp(`^repos/${KHO}/assignees/(.+)$`));
      if (hoi) {
        if (!ganDuoc.includes(hoi[1])) throw new Error("gh api: thoát 1 — gh: Not Found (HTTP 404)");
        return "";
      }
      const gan = b.match(new RegExp(`^repos/${KHO}/issues/(\\d+)/assignees$`));
      if (gan) {
        const it = k.issues.find((i) => String(i.number) === gan[1]);
        it.gan.push(args.find((x) => x.startsWith("assignees[]=")).slice("assignees[]=".length));
        return JSON.stringify({ number: it.number, assignees: it.gan.map((login) => ({ login })) });
      }
    }
    throw new Error(`gh giả: lệnh lạ ${args.join(" ")}`);
  };
  /** Đếm trên sổ lời gọi. */
  k.tao = () => k.so.filter((s) => s.args[0] === "issue" && s.args[1] === "create");
  k.ganNguoi = () => k.so.filter((s) => s.args[0] === "api" && /\/issues\/\d+\/assignees$/.test(s.args[1]));
  k.nhac = () => k.so.filter((s) => s.args[1] === "comment" && /^Việc: nhắc/m.test(s.args[4]));
  k.goiTen = (ten = "a-b") => k.so.filter((s) => s.args[1] === "comment" && s.args[4].includes(`@${ten}`));
  return k;
}

const GH_SH = `#!/bin/sh
D=$(dirname "$0")
echo "$1 $2" >> "$D/goi.log"
case "$1 $2" in
  "repo view") echo true ;;
  "issue list") cat "$D/issues.json" ;;
  *) if [ -f "$D/hong" ]; then echo "gh: Bad Gateway (HTTP 502)" >&2; exit 1; fi
     cat >> "$D/goi.jsonl"; echo >> "$D/goi.jsonl" ;;
esac
`;
/** Máy thu giả nối thẳng vào kho giả: mỗi `luot` là một lượt bộ đẩy thật rồi các lượt workflow của gói vừa gửi. */
function mayThu(kho = khoGia(), { nguoiNhan = "a-b", them = () => ({}) } = {}) {
  const d = tam("may");
  writeFileSync(path.join(d, "gh"), GH_SH);
  chmodSync(path.join(d, "gh"), 0o755);
  const home = path.join(d, "home");
  mkdirSync(home);
  const tep = (t) => path.join(d, t);
  const nguon = { heartbeat: tep("hb.log"), alerts: tep("alerts.log"), songState: tep("song"), watchdog: tep("wd.log"), cloudSync: tep("cs.log"), jobLogs: [tep("job.log")] };
  const m = { d, kho, nguon, trangThai: tep("trang-thai.json"), hb: [], ma: [], loi: [], goi: [] };
  m.ghiHb = (luc, chu) => {
    m.hb.push(`${luc.toISOString()} heartbeat zalouser ${chu === "up" ? "up accs=1/1" : `DOWN accs=0/1${chu ? ` reason=${chu}` : ""}`}`);
    writeFileSync(nguon.heartbeat, `${m.hb.join("\n")}\n`);
  };
  m.luot = async (doi, luc, o = {}) => {
    kho.luc = luc;
    writeFileSync(tep("issues.json"), JSON.stringify(kho.issues.filter((i) => i.state === "open").map(({ body }) => ({ body }))));
    rmSync(tep("goi.jsonl"), { force: true });
    const r = await doi.day.chayLuot({ goc: d, home, nguon, ghBin: tep("gh"), trangThai: m.trangThai, docAiCalls: null, entries: ENTRIES, bayGio: luc, kho: KHO, ...them(luc), ...o });
    m.ma.push(r.ma);
    const goi = existsSync(tep("goi.jsonl")) ? readFileSync(tep("goi.jsonl"), "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
    m.goi.push(...goi);
    for (const g of goi) {
      try {
        doi.xl.xuLy(doi.xl.docGoiTinWf(g), { gh: kho.gh, kho: KHO, nguoiNhan });
      } catch (e) {
        m.loi.push(e.message);
      }
    }
    return r;
  };
  /** Chạy nhịp 5 phút từ phút `tu` tới hết phút `den`; `lyDo(phut)` → chữ heartbeat của lượt ấy ("up" hay lý do). */
  m.chay = async (doi, tu, den, lyDo) => {
    for (let p = tu; p <= den; p += 5) {
      const chu = lyDo(p);
      if (chu !== undefined) m.ghiHb(new Date(sau(p).getTime() - 1000), chu);
      await m.luot(doi, sau(p));
    }
  };
  return m;
}
const phutCua = (s) => (new Date(s.luc) - T0) / PHUT;

// ================================================================= AC-1
/** S03 mất phiên từ phút 0, chưa có issue nào; chạy tới phút `den`. */
async function kbMo(doi, nguoiNhan = "a-b") {
  const m = mayThu(khoGia(), { nguoiNhan });
  await m.chay(doi, 0, 45, () => "session");
  const { kho } = m;
  assert.equal(kho.tao().length, 1, "đúng một lệnh tạo issue");
  assert.equal(kho.ganNguoi().length, 1, "chưa gán: phải có đúng một lời gọi gán");
  assert.ok(kho.so.indexOf(kho.ganNguoi()[0]) > kho.so.indexOf(kho.tao()[0]), "gán sau khi tạo");
  assert.deepEqual(kho.issues[0].gan, [nguoiNhan], "ghi cứng: tên gán phải là người nhận từ cấu hình");
  assert.equal(kho.goiTen(nguoiNhan).length, 0, "lúc mở chỉ gán, không nhắc tên");
  assert.deepEqual(m.loi, []);
  return m;
}

test("HT111-AC-1 mất phiên: một issue, gán người nhận đúng một lần, tên theo cấu hình", async () => {
  const m = await kbMo(MOI, "a-b");
  await kbMo(MOI, "c-d");
  assert.ok(m.goi.every((g) => g.client_payload.v === 1), "phiên bản gói giữ 1");
  assert.deepEqual(m.goi.map((g) => g.client_payload.can_nguoi), [true]);
  // giờ hỏng = dòng DOWN đầu của chuỗi (phút 0 trừ 1 giây), không phải giờ mở issue
  assert.match(m.kho.issues[0].body, /^Đỏ từ: 09:59 13\/11\/2026 giờ VN \(2026-11-13T02:59:59\.000Z\)$/m);
  for (const l of m.kho.issues[0].body.split("\n")) assert.ok(KHUON_DONG.some((re) => re.test(l)), `dòng không khớp khuôn: «${l}»`);
});

test("HT111-AC-1 workflow lấy người nhận từ biến của kho, trống thì chủ kho; không tên nào ghi cứng", async () => {
  const YAML = (await import(pathToFileURL(path.join(ROOT, "pipeline/node_modules/yaml/dist/index.js")).href)).default;
  const wf = YAML.parse(readFileSync(path.join(ROOT, "scripts/canh-bao-day/cai-workflow.yml"), "utf8"));
  const buoc = Object.values(wf.jobs).flatMap((j) => j.steps).find((b) => /xu-ly\.mjs/.test(b.run ?? ""));
  assert.equal(buoc.env.NGUOI_NHAN, "${{ vars.NGUOI_NHAN || github.repository_owner }}");
  const { KHO_MAC_DINH } = MOI.gui;
  const [chu] = KHO_MAC_DINH.split("/");
  const co = (s) => s.toLowerCase().includes(chu.toLowerCase());
  assert.ok(co(readFileSync(path.join(ROOT, "scripts/lib/canh-bao/gui.mjs"), "utf8")), "đối chứng dương: phép quét thấy được tên");
  for (const f of [XU_LY, "scripts/canh-bao-day/cai-workflow.yml", CAN_NGUOI]) assert.ok(!co(readFileSync(path.join(ROOT, f), "utf8")), `ghi cứng tên tài khoản ở ${f}`);
});

test("HT111-AC-1 issue mở không có dòng DOWN nào thì không có dòng «Đỏ từ»", async () => {
  const m = mayThu();
  writeFileSync(m.nguon.alerts, "2026-11-13T09:59:00+07:00 WARN S03-SỐNG [b]: x\n");
  await m.luot(MOI, T0);
  assert.equal(m.kho.issues.length, 1);
  assert.doesNotMatch(m.kho.issues[0].body, /Đỏ từ/);
});

test("chiều đỏ HT111-AC-1: bỏ lời gọi gán → «chưa gán»; ghi cứng tên → «ghi cứng»", async () => {
  const khongGan = await nap(gocChep({ [XU_LY]: [["ganNguoi(gh, kho, soMoi, ten);", ""]] }));
  await assert.rejects(() => kbMo(khongGan), /chưa gán/);
  const cung = await nap(gocChep({ [XU_LY]: [["const ten = tenNguoiNhan(nguoiNhan);", 'const ten = "c-d";']] }));
  await assert.rejects(() => kbMo(cung, "a-b"), /ghi cứng/);
});

// ================================================================= AC-2
/** (1) mất phiên 13 giờ. */
async function kbNhac13(doi) {
  const m = mayThu();
  await m.chay(doi, 0, 30 + 13 * 60, () => "session");
  assert.equal(m.kho.ganNguoi().length, 1, "một lần gán");
  assert.equal(m.kho.nhac().length, 2, "hai bình luận nhắc");
  for (const n of m.kho.nhac()) assert.match(n.args[4], /@a-b\b/, "nhắc không có tên");
  assert.equal(m.kho.issues.length, 1);
}
/** (2) unknown từ đầu, thành session ở phút 60. */
async function kbDoiLyDo(doi) {
  const m = mayThu();
  await m.chay(doi, 0, 55, () => "unknown");
  assert.equal(m.kho.issues.length, 1);
  assert.equal(m.kho.goiTen().length, 0, "trước phút 60 không gọi");
  await m.chay(doi, 60, 60, () => "session");
  assert.equal(m.kho.goiTen().length, 1, "phút 60 phải gọi ngay");
  await m.chay(doi, 65, 60 + 6 * 60 - 5, () => "session");
  assert.equal(m.kho.goiTen().length, 1, "gọi ngay chỉ một lần");
  await m.chay(doi, 60 + 6 * 60, 60 + 6 * 60, () => "session");
  assert.equal(m.kho.goiTen().length, 2, "lượt nhắc 6 giờ sau có tên");
  assert.equal(m.kho.ganNguoi().length, 0, "issue mở sẵn thì không gán thêm");
}

test("HT111-AC-2 mất phiên 13 giờ: gán một lần, hai lượt nhắc đều có tên", () => kbNhac13(MOI));
test("HT111-AC-2 unknown rồi thành session ở phút 60: gọi ngay đúng một lần, từ đó mọi lượt nhắc có tên", () => kbDoiLyDo(MOI));

test("HT111-AC-2 đã cần người thì giữ tới khi đóng dù lý do đổi về unknown", async () => {
  const m = mayThu();
  await m.chay(MOI, 0, 40, () => "session");
  await m.chay(MOI, 45, 30 + 6 * 60 - 5, () => "unknown");
  assert.equal(m.kho.goiTen().length, 0, "đổi lý do không sinh lượt gọi");
  await m.chay(MOI, 30 + 6 * 60, 30 + 6 * 60, () => "unknown");
  assert.equal(m.kho.nhac().length, 1);
  assert.equal(m.kho.goiTen().length, 1, "lượt nhắc vẫn có tên");
});

test("HT111-AC-2 hồi hai lượt: đóng, lúc đóng không gọi", async () => {
  const m = mayThu();
  await m.chay(MOI, 0, 40, () => "session");
  await m.chay(MOI, 45, 50, () => "up");
  assert.equal(m.kho.issues[0].state, "closed");
  assert.equal(m.kho.issues[0].binhLuan.length, 1);
  assert.doesNotMatch(m.kho.issues[0].binhLuan[0], /@/);
  assert.equal(m.goi.at(-1).client_payload.can_nguoi, undefined, "gói đóng không mang can_nguoi");
});

test("HT111-AC-2 issue bị đóng tay ở giờ 3: lượt nhắc giờ 6 mở issue mới có gán", async () => {
  const m = mayThu();
  await m.chay(MOI, 0, 180, () => "session");
  m.kho.issues[0].state = "closed";
  await m.chay(MOI, 185, 30 + 6 * 60, () => "session");
  assert.equal(m.kho.issues.length, 2, "đúng một issue mới");
  assert.deepEqual(m.kho.issues[1].gan, ["a-b"]);
  assert.equal(m.kho.goiTen().length, 0);
});

test("HT111-AC-2 tệp trạng thái của bản cũ đang giữ S03 mất phiên: lượt đầu của bản mới gọi đúng một lần bằng nhắc tên", async () => {
  const m = mayThu();
  await m.chay(CU, 0, 60, () => "session");
  assert.equal(m.kho.issues.length, 1);
  assert.equal(m.kho.ganNguoi().length, 0);
  await m.chay(MOI, 65, 65, () => "session");
  assert.equal(m.kho.goiTen().length, 1, "lượt đầu của bản mới gọi");
  await m.chay(MOI, 70, 120, () => "session");
  assert.equal(m.kho.goiTen().length, 1);
  assert.equal(m.kho.ganNguoi().length, 0);
});

test("HT111-AC-2 gửi hỏng ở lượt gọi ngay: lượt sau gọi lại, kể cả khi tệp trạng thái đã mất", async () => {
  for (const mat of [false, true]) {
    const m = mayThu();
    await m.chay(MOI, 0, 55, () => "unknown");
    if (mat) writeFileSync(m.trangThai, "{}");
    writeFileSync(path.join(m.d, "hong"), "");
    await m.chay(MOI, 60, 60, () => "session");
    assert.equal(m.ma.at(-1), 4);
    assert.equal(m.kho.goiTen().length, 0);
    rmSync(path.join(m.d, "hong"));
    await m.chay(MOI, 65, 90, () => "session");
    assert.equal(m.kho.goiTen().length, 1, `gọi lại đúng một lần (mất tệp: ${mat})`);
  }
});

test("HT111-AC-2 không ghi được trạng thái: đã gán lúc mở thì không rung lại mỗi 5 phút", async () => {
  const m = mayThu();
  writeFileSync(path.join(m.d, "la-tep"), "");
  m.trangThai = path.join(m.d, "la-tep/trang-thai.json"); // thư mục cha là một tệp: đọc như vắng, ghi luôn hỏng
  await m.chay(MOI, 0, 90, () => "session");
  assert.equal(m.kho.ganNguoi().length, 1);
  assert.equal(m.kho.goiTen().length, 0, "rung lại mỗi 5 phút");
  assert.equal(m.ma.at(-1), 5);
});

test("HT111-AC-2 trạng thái đọc được mà ghi hỏng giữa chừng: không rung mỗi 5 phút, cảnh báo vẫn vào", async () => {
  // [ca, lý do trước phút 60, đời mã trước phút 60, phút cuối]
  for (const [ca, truoc, doi, cuoi] of [["unknown thành session", "unknown", MOI, 90], ["tệp của bản cũ", "session", CU, 90], ["tới hạn nhắc 6 giờ", "session", MOI, 420]]) {
    const m = mayThu();
    mkdirSync(path.join(m.d, "tt"));
    m.trangThai = path.join(m.d, "tt/trang-thai.json");
    await m.chay(doi, 0, 55, () => truoc);
    chmodSync(path.join(m.d, "tt"), 0o555);
    await m.chay(MOI, 60, cuoi, () => "session");
    assert.equal(m.kho.goiTen().length, 0, `${ca}: rung lại mỗi 5 phút`);
    assert.equal(m.ma.at(-1), 5, ca);
    assert.equal(m.kho.nhac().length > 0, cuoi === 420, `${ca}: lượt nhắc 6 giờ vẫn vào, chỉ không gọi tên`);
    chmodSync(path.join(m.d, "tt"), 0o755);
    await m.chay(MOI, cuoi + 5, cuoi + 15, () => "session");
    assert.equal(m.kho.goiTen().length, 1, `${ca}: ghi lại được thì gọi đúng một lần`);
  }
});

test("HT111-AC-2 gửi hỏng đúng lượt mất phiên rồi lý do đổi về unknown: vẫn là việc cần người, lượt sau gọi", async () => {
  const m = mayThu();
  await m.chay(MOI, 0, 55, () => "unknown");
  writeFileSync(path.join(m.d, "hong"), "");
  await m.chay(MOI, 60, 60, () => "session");
  rmSync(path.join(m.d, "hong"));
  await m.chay(MOI, 65, 90, () => "unknown");
  assert.equal(m.kho.goiTen().length, 1);
});

test("chiều đỏ HT111-AC-2: bỏ phần nhắc tên → «nhắc không có tên»; bỏ phần nhắc ngay → «phút 60»", async () => {
  const khongTen = await nap(gocChep({ [XU_LY]: [["`${goi.than}\\n\\nGọi @${ten}: ", "`${goi.than}\\n\\nGọi: "]] }));
  await assert.rejects(() => kbNhac13(khongTen), /nhắc không có tên/);
  const khongNgay = await nap(gocChep({ [SO_VIEC]: [["mucMoi || vuaCanNguoi ||", "mucMoi ||"]] }));
  await assert.rejects(() => kbDoiLyDo(khongNgay), /phút 60/);
});

// ================================================================= AC-3
const JOB = { ma: 1, biDung: false, tinHieu: null, lien: 1, tu: "2026-11-13T01:00:00.000Z" };
const TIEN = { chi: 16.5, tran: 20, dung: ["doc_lan_hai"] };
/** Mười loại khác S03, viết tay. */
const MUOI_LOAI = [
  ["l5b-db", { nguon: null, tinHieu: ["L5b"] }],
  ["facts-cu", { nguon: null, tinHieu: ["facts"] }],
  ["model-hong", { nguon: null, tinHieu: ["ai_calls"] }],
  ["auth-fail-S02", { nguon: "S02", tinHieu: ["AUTH-FAIL"] }],
  ["job-fail:smoke", { nguon: null, tinHieu: ["LAUNCHD"], job: JOB }],
  ["khoa-luot-hong", { nguon: null, tinHieu: ["KHOA-LUOT"], ma: "EACCES" }],
  ["tran-tien-80-ngay", { nguon: null, tinHieu: ["ai_spend"], tien: TIEN }],
  ["tran-tien-80-thang", { nguon: null, tinHieu: ["ai_spend"], tien: TIEN }],
  ["tran-tien-dung-ngay", { nguon: null, tinHieu: ["ai_spend"], tien: TIEN }],
  ["tran-tien-dung-thang", { nguon: null, tinHieu: ["ai_spend"], tien: TIEN }],
];
const S03_KHAC = ["stopped", "unknown", undefined].map((reason) => ["s03", { nguon: "S03", tinHieu: ["heartbeat-DOWN"], ...(reason ? { reason } : {}) }]);
const boDoTu = (args) => args.map((a) => a.split("\n").filter((l) => !l.startsWith("Đỏ từ: ")).join("\n"));

/** Một ô: lập việc → soạn → đóng gói → bộ xử lý của đúng đời mã ấy. Trả sổ lời gọi và gói. */
function chayO(doi, khoa, v, viec) {
  const kho = khoGia();
  if (viec !== "mo") kho.issues.push({ number: 1, body: `canh-bao-khoa: ${khoa}\ncũ`, state: "open", binhLuan: [], gan: [] });
  const cu = { mo: true, moLuc: sau(-400).toISOString(), baoCuoi: sau(-400).toISOString(), hoiLien: viec === "dong" ? 1 : 0, nguon: v.nguon };
  const doMap = new Map(viec === "dong" ? [] : [[khoa, structuredClone(v)]]);
  doi.canNguoi?.ganCanNguoi(doMap, { chuoiDownTu: sau(-45) });
  const { viec: ds } = doi.soViec.lapViec({ do: doMap, trangThaiCu: viec === "mo" ? {} : { [khoa]: cu }, bayGio: T0 });
  assert.deepEqual(ds.map((x) => x.viec), [viec], `${khoa} ${viec}: một việc`);
  const goi = doi.gui.dongGoi(ds[0], doi.soan.soan(ds[0]));
  doi.xl.xuLy(doi.xl.docGoiTinWf(goi), { gh: kho.gh, kho: KHO, nguoiNhan: "a-b" });
  return { so: kho.so.map((s) => s.args), goi, kho };
}

function kbMaTran(doi) {
  let o = 0;
  for (const [khoa, v] of [...MUOI_LOAI, ...S03_KHAC]) {
    const ten = `${khoa} ${v.reason ?? ""}`.trim();
    for (const viec of ["mo", "nhac", "dong"]) {
      o++;
      const moi = chayO(doi, khoa, v, viec);
      const cu = chayO(CU, khoa, v, viec);
      assert.equal(moi.kho.ganNguoi().length, 0, `«${ten}» ${viec}: có lời gọi gán`);
      assert.ok(!moi.so.flat().some((a) => a.includes("@")), `«${ten}» ${viec}: có chữ @`);
      assert.ok(!("can_nguoi" in moi.goi.client_payload), `«${ten}» ${viec}: gói có can_nguoi`);
      if (khoa === "s03") {
        assert.equal(moi.so.flat().some((a) => /^Đỏ từ: /m.test(a)), viec !== "dong", `«${ten}» ${viec}: dòng Đỏ từ`);
        assert.deepEqual(moi.so.map(boDoTu), cu.so, `«${ten}» ${viec}`);
      } else assert.deepEqual(moi.so, cu.so, `«${ten}» ${viec}`);
    }
  }
  return o;
}

test("HT111-AC-3 ma trận 39 ô: loại khác không gọi ai, lời gọi y như đời da9a72909", () => {
  const goc = (k) => (k.startsWith("auth-fail-") ? "auth-fail" : k.startsWith("job-fail:") ? "job-fail" : k);
  assert.deepEqual(MUOI_LOAI.map(([k]) => goc(k)).sort(), Object.keys(TEN_DIEU_KIEN).filter((k) => k !== "s03").sort(), "bảng viết tay lệch bảng tên của soan.mjs");
  assert.equal(kbMaTran(MOI), 39);
  // đối chứng cùng khuôn: S03 session có gọi
  const v = { nguon: "S03", tinHieu: ["heartbeat-DOWN"], reason: "session" };
  assert.equal(chayO(MOI, "s03", v, "mo").kho.ganNguoi().length, 1);
  assert.equal(chayO(MOI, "s03", v, "nhac").kho.goiTen().length, 1);
  assert.equal(chayO(MOI, "s03", v, "dong").kho.goiTen().length, 0);
});

/** Launchd giả: `smoke` hỏng một lượt từ phút 60, hồi ở phút 600. */
function launchdGia() {
  let n = 0;
  const bang = [{ nhan: "ht111-gia-smoke", ten: "smoke", nguong: 1, bamNhan: bamNhan(`${TIEN_TO}ht111-gia-smoke`) }];
  const chuaBat = [{ nhan: "canh-bao-day", ten: "canh-bao-day", bamNhan: bamNhan(`${TIEN_TO}canh-bao-day`) }];
  return (luc) => {
    n++;
    const p = (luc - T0) / PHUT;
    const [runs, ma] = p < 60 ? [1, 0] : p < 600 ? [2, 1] : [3, 0];
    const dong = (st, r, m) => `\tstate = ${st}\n\truns = ${r}\n\tlast exit code = ${m}`;
    return {
      bangJob: bang,
      chuaBat,
      goiLenh: {
        lietKe: () => [`${TIEN_TO}canh-bao-day`, `${TIEN_TO}ht111-gia-smoke`],
        inJob: (nhan) => (nhan.endsWith("canh-bao-day") ? dong("running", n, 0) : dong("not running", runs, ma)),
        thuoc: () => ({ ma: 0, ra: "Đồng bộ cloud: ổn — giả\n", loi: "" }),
      },
    };
  };
}
async function lichSu13Gio(doi) {
  const m = mayThu(khoGia(), { them: launchdGia() });
  writeFileSync(m.nguon.jobLogs[0], `[bo-thu/vn] AUTH FAIL [S02] ${sau(10).toISOString()}\n`);
  await m.chay(doi, 0, 13 * 60, (p) => (p < 120 ? "stopped" : p < 660 ? "unknown" : "up"));
  assert.ok(m.ma.every((x) => x === 0), `mã lượt: ${[...new Set(m.ma)]}`);
  return m.kho;
}
async function kbLichSu(doi) {
  const [moi, cu] = [await lichSu13Gio(doi), await lichSu13Gio(CU)];
  const khoa = new Set(cu.issues.map((i) => i.body.split("\n")[0]));
  assert.deepEqual(khoa, new Set(["canh-bao-khoa: s03", "canh-bao-khoa: auth-fail-S02", "canh-bao-khoa: job-fail:smoke"]), "chuỗi tín hiệu phải mở đủ ba loại");
  assert.ok(cu.nhac().length >= 3 && cu.issues.some((i) => i.state === "closed"), "chuỗi tín hiệu phải có nhắc và đóng");
  assert.equal(moi.nhac().length, cu.nhac().length, "thừa lượt nhắc");
  const cua = (k, bo) => k.so.map((s) => ({ luc: s.luc, args: bo && s.args.some((a) => a.startsWith("canh-bao-khoa: s03\n")) ? boDoTu(s.args) : s.args }));
  assert.deepEqual(cua(moi, true), cua(cu, false), "lời gọi lệch đời cũ");
}
test("HT111-AC-3 cùng chuỗi tín hiệu 13 giờ: cùng số lời gọi, cùng thứ tự, cùng giờ với đời cũ", () => kbLichSu(MOI));

test("chiều đỏ HT111-AC-3: mọi S03 là cần người → «s03 unknown»; nhắc ngay ở mọi lần đổi lý do → «thừa lượt nhắc»", async () => {
  const moiS03 = await nap(gocChep({ [CAN_NGUOI]: [['Object.freeze(["session"])', 'Object.freeze(["session", "unknown"])']] }));
  assert.throws(() => kbMaTran(moiS03), /s03 unknown/);
  const doiLaNhac = await nap(gocChep({ [SO_VIEC]: [
    ["mucMoi || vuaCanNguoi ||", "mucMoi || vuaCanNguoi || (v.reason && st.lyDo && st.lyDo !== v.reason) ||"],
    ["hoiLien: 0,", "hoiLien: 0, ...(v.reason ? { lyDo: v.reason } : {}),"],
    ["{ ...st, hoiLien: 0 }", "{ ...st, hoiLien: 0, ...(v.reason ? { lyDo: v.reason } : {}) }"],
  ] }));
  await assert.rejects(() => kbLichSu(doiLaNhac), /thừa lượt nhắc/);
});

// ================================================================= AC-4
// gh giả cho đường vào thật của workflow (tiến trình con): sổ lời gọi + issue trên đĩa, hỏng theo E2E_HONG.
const GH_NODE = `#!/usr/bin/env node
const fs = require("fs"), path = require("path");
const D = process.env.E2E_DIR, hong = process.env.E2E_HONG || "";
let a = process.argv.slice(2);
fs.appendFileSync(path.join(D, "so.jsonl"), JSON.stringify(a) + "\\n");
const ra = (s) => { process.stdout.write(s); process.exit(0); };
const loi = (s) => { process.stderr.write(s + "\\n"); process.exit(1); };
if (a[0] === "api" && a.includes("-R")) loi("unknown shorthand flag: 'R' in -R");
if (a[0] !== "api" && a[a.indexOf("-R") + 1] !== process.env.GITHUB_REPOSITORY) loi("gh giả: thiếu -R");
const T = path.join(D, "issues.json");
const issues = fs.existsSync(T) ? JSON.parse(fs.readFileSync(T, "utf8")) : [];
const ghi = () => fs.writeFileSync(T, JSON.stringify(issues));
const co = (k) => a[a.indexOf(k) + 1];
if (a[0] === "label") ra("");
if (a[1] === "list") ra(JSON.stringify(issues.filter((i) => i.state === "open").map(({ number, body }) => ({ number, body }))));
if (a[1] === "create") {
  if (a.includes("--assignee") && hong) loi("could not assign user: not found");
  issues.push({ number: issues.length + 7, body: co("--body"), state: "open", binhLuan: [], gan: [] }); ghi(); ra("https://github.com/x/y/issues/" + (issues.length + 6) + "\\n");
}
if (a[1] === "comment" || a[1] === "close") {
  const it = issues.find((i) => String(i.number) === a[2]);
  if (a[1] === "comment") it.binhLuan.push(co("--body")); else it.state = "closed";
  ghi(); ra("");
}
if (hong === "mot-lan" && a[0] === "api") { const t = path.join(D, "da-loi"); if (!fs.existsSync(t)) { fs.writeFileSync(t, ""); loi("gh: Bad Gateway (HTTP 502)"); } }
if (/\\/assignees\\/[^/]+$/.test(a[1])) { if (hong === "404") loi("gh: Not Found (HTTP 404)"); if (hong === "hoi-loi") loi("gh: Bad Gateway (HTTP 502)"); ra(""); }
if (/\\/issues\\/\\d+\\/assignees$/.test(a[1])) {
  if (hong === "gan-loi") loi("gh: Bad Gateway (HTTP 502)");
  const it = issues.find((i) => String(i.number) === a[1].split("/").at(-2));
  if (hong !== "gan-rong") it.gan.push(a.find((x) => x.startsWith("assignees[]=")).slice(12)); ghi();
  // GitHub trả tên theo cách viết của tài khoản, không theo cách mình gửi
  ra(JSON.stringify({ number: it.number, assignees: it.gan.map((login) => ({ login: login.toUpperCase() })) }));
}
loi("gh giả: lệnh lạ " + a.join(" "));
`;
function workflow({ goc = ROOT, goi, nguoi = "a-b", hong = "", issues = [] }) {
  const d = tam("wf");
  writeFileSync(path.join(d, "gh"), GH_NODE);
  chmodSync(path.join(d, "gh"), 0o755);
  writeFileSync(path.join(d, "issues.json"), JSON.stringify(issues));
  writeFileSync(path.join(d, "event.json"), JSON.stringify({ action: "canh-bao", client_payload: goi }));
  const r = spawnSync(process.execPath, [path.join(goc, XU_LY)], {
    encoding: "utf8",
    env: { PATH: `${d}:${path.dirname(process.execPath)}:/usr/bin:/bin`, GITHUB_EVENT_PATH: path.join(d, "event.json"), GITHUB_REPOSITORY: "x/y", E2E_DIR: d, E2E_HONG: hong, ...(nguoi === null ? {} : { NGUOI_NHAN: nguoi }) },
  });
  const so = existsSync(path.join(d, "so.jsonl")) ? readFileSync(path.join(d, "so.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
  return { ma: r.status, loi: r.stderr, so, issues: JSON.parse(readFileSync(path.join(d, "issues.json"), "utf8")) };
}
const THAN = "canh-bao-khoa: s03\nViệc: mở\nLý do heartbeat: session";
const goiS03 = (viec, them = {}) => ({ v: 1, khoa: "s03", trang_thai: viec === "dong" ? "hoi" : "do", nguon: "S03", viec, tieu_de: "[canh-bao] Kênh S03 đứt", than: THAN, can_nguoi: true, ...them });
const dangMo = () => [{ number: 7, body: "canh-bao-khoa: s03\ncũ", state: "open", binhLuan: [], gan: [] }];
/** [ô, việc, người nhận, kiểu hỏng của gh, chữ phải có trong stderr] */
const HONG = [
  ["mở, tên trống", "mo", "", "", /tên trống/],
  ["mở, tên sai khuôn", "mo", ["a b", "-x", "x;y"], "", /sai khuôn/],
  ["mở, tên không gán được", "mo", "a-b", "404", /không gán được/],
  ["mở, gán xong mà danh sách rỗng", "mo", "a-b", "gan-rong", /danh sách/],
  ["mở, lời gọi gán lỗi", "mo", "a-b", "gan-loi", /lời gọi gh lỗi/],
  ["nhắc, tên trống", "nhac", "", "", /tên trống/],
  ["nhắc, tên sai khuôn", "nhac", ["a b", "-x", "x;y"], "", /sai khuôn/],
  ["nhắc, tên không gán được", "nhac", "a-b", "404", /không gán được/],
  ["nhắc, lời hỏi tên lỗi", "nhac", "a-b", "hoi-loi", /lời gọi gh lỗi/],
];
function kbHong(goc, o = HONG) {
  for (const [ten, viec, nguoi, hong, chu] of o) {
    for (const n of [nguoi].flat()) {
      const r = workflow({ goc, goi: goiS03(viec), nguoi: n, hong, issues: viec === "nhac" ? dangMo() : [] });
      assert.equal(r.issues.length, 1, `mất issue: ${ten}`);
      assert.equal(viec === "mo" ? r.issues[0].body : r.issues[0].binhLuan.join("|"), THAN, `${ten}: chữ nguyên vẹn, không có @`);
      assert.equal(r.ma, 2, `${ten}: thoát 2 — ${r.loi}`);
      assert.equal(r.loi.trim().split("\n").length, 1, `${ten}: một dòng lỗi`);
      assert.match(r.loi, /không gọi được người nhận/, ten);
      assert.match(r.loi, chu, ten);
      if (/sai khuôn/.test(ten)) assert.ok(!r.so.flat().some((a) => a.includes(n)), `${ten}: tên lọt vào lời gọi gh`);
    }
  }
}
test("HT111-AC-4 gọi hỏng chín ô: cảnh báo vẫn vào đủ, lượt workflow thoát 2 kèm kiểu hỏng", () => {
  assert.equal(HONG.length, 9);
  kbHong(ROOT);
  assert.equal(workflow({ goi: goiS03("mo"), nguoi: null }).ma, 2, "thiếu hẳn biến NGUOI_NHAN cũng là tên trống");
});
test("HT111-AC-4 đối chứng: tên gán được thì gọi được ở cả hai lúc, thoát 0, kể cả khi GitHub trả tên khác hoa thường", () => {
  const mo = workflow({ goi: goiS03("mo") });
  assert.deepEqual([mo.ma, mo.issues[0].gan, mo.issues[0].body], [0, ["a-b"], THAN], mo.loi);
  const nhac = workflow({ goi: goiS03("nhac"), issues: dangMo() });
  assert.equal(nhac.ma, 0, nhac.loi);
  assert.ok(nhac.issues[0].binhLuan[0].startsWith(`${THAN}\n`), "nội dung nhắc đứng trước dòng gọi");
  assert.match(nhac.issues[0].binhLuan[0], /@a-b\b/);
  assert.equal(nhac.issues[0].gan.length, 0);
});
test("HT111-AC-4 GitHub lỗi tạm một lần: thử lại rồi gọi được; tên không gán được (404) thì không thử lại", () => {
  const mo = workflow({ goi: goiS03("mo"), hong: "mot-lan" });
  assert.deepEqual([mo.ma, mo.issues.length, mo.issues[0].gan], [0, 1, ["a-b"]], mo.loi);
  const nhac = workflow({ goi: goiS03("nhac"), hong: "mot-lan", issues: dangMo() });
  assert.deepEqual([nhac.ma, nhac.issues[0].binhLuan.length], [0, 1], nhac.loi);
  assert.match(nhac.issues[0].binhLuan[0], /@a-b\b/);
  assert.equal(workflow({ goi: goiS03("mo"), hong: "404" }).so.filter((a) => a[0] === "api").length, 1);
});
test("HT111-AC-4 hai đầu lệch đời mã: mở, nhắc, đóng vẫn đủ", () => {
  const { can_nguoi, ...khongCo } = goiS03("mo");
  assert.equal(can_nguoi, true);
  for (const [ten, goc, sua] of [["gửi cũ, nhận mới", ROOT, () => khongCo], ["gửi mới, nhận cũ", CU.goc, () => goiS03("mo")]]) {
    const g = sua();
    const mo = workflow({ goc, goi: g });
    const nhac = workflow({ goc, goi: { ...g, viec: "nhac" }, issues: dangMo() });
    const dong = workflow({ goc, goi: { ...khongCo, viec: "dong", trang_thai: "hoi" }, issues: dangMo() });
    assert.deepEqual([mo.ma, nhac.ma, dong.ma], [0, 0, 0], `${ten}: ${mo.loi}${nhac.loi}${dong.loi}`);
    assert.deepEqual([mo.issues.length, nhac.issues[0].binhLuan.length, dong.issues[0].state], [1, 1, "closed"], ten);
    assert.ok(![mo, nhac, dong].some((r) => r.so.some((a) => a[0] === "api")), `${ten}: không gọi ai`);
  }
});
test("HT111-AC-4 can_nguoi không phải true hay false: hai bộ đọc cùng từ chối cùng câu, 0 lời gọi gh", () => {
  const loiCua = (f, g) => {
    try {
      f(g);
      return null;
    } catch (e) {
      return e.message;
    }
  };
  for (const x of ["true", 1, 0, null, {}, ""]) {
    const p = goiS03("mo", { can_nguoi: x });
    const g = { event_type: "canh-bao", client_payload: p };
    assert.equal(loiCua(MOI.gui.docGoiTin, g), "goi-tin: can_nguoi lệch khuôn", JSON.stringify(x));
    assert.equal(loiCua(MOI.xl.docGoiTinWf, g), "goi-tin: can_nguoi lệch khuôn", JSON.stringify(x));
    const r = workflow({ goi: p });
    assert.deepEqual([r.ma, r.so], [1, []]);
  }
  for (const x of [true, false]) {
    const g = { event_type: "canh-bao", client_payload: goiS03("mo", { can_nguoi: x }) };
    assert.deepEqual(MOI.gui.docGoiTin(g), MOI.xl.docGoiTinWf(g));
  }
  assert.ok(!workflow({ goi: goiS03("mo", { can_nguoi: false }) }).so.some((a) => a[0] === "api"), "false là không gọi");
});
test("chiều đỏ HT111-AC-4: gộp người gán vào lệnh tạo issue → «mất issue»", () => {
  const goc = gocChep({ [XU_LY]: [['"--label", NHAN]);\n  const soMoi = ', '"--label", NHAN, "--assignee", String(nguoiNhan)]);\n  const soMoi = ']] });
  assert.throws(() => kbHong(goc, HONG.slice(2, 3)), /mất issue/);
});

// ================================================================= AC-5 (phần máy của phép thử)
async function kbThu(doi) {
  const m = mayThu();
  await m.chay(doi, 0, 40, () => "session");
  const s03 = m.kho.issues[0];
  const truoc = JSON.stringify(s03);
  const bamTT = bam(m.trangThai);
  const thu = async (viec, phut) => {
    m.goi.length = 0;
    const r = await m.luot(doi, sau(phut), { thuDienThoai: viec });
    assert.equal(r.ma, 0, r.dong.join(" | "));
    assert.equal(JSON.stringify(s03), truoc, "issue s03 bị đụng");
    assert.deepEqual(m.goi.map((g) => [g.client_payload.khoa, g.client_payload.viec]), [["thu-dien-thoai", viec]], `${viec}: đúng một gói`);
    assert.equal(bam(m.trangThai), bamTT, "tệp trạng thái đổi");
  };
  await thu("mo", 41);
  const it = m.kho.issues[1];
  assert.match(it.title, /Thử điện thoại, không có sự cố/);
  assert.match(it.body, /Thử điện thoại, không có sự cố/);
  assert.deepEqual(it.gan, ["a-b"]);
  await thu("nhac", 52);
  assert.equal(it.binhLuan.length, 1);
  assert.match(it.binhLuan[0], /@a-b\b/);
  // issue thử đang mở: ba lượt của mỗi đời bộ đẩy không gửi gì về khoá thử
  for (const [i, d] of [CU, CU, CU, doi, doi, doi].entries()) {
    const n = mayThu(m.kho);
    n.ghiHb(sau(54 + i), "up");
    const r = await n.luot(d, sau(55 + i));
    assert.equal(r.ma, 0);
    assert.ok(!n.goi.some((g) => g.client_payload.khoa === "thu-dien-thoai"));
  }
  await thu("dong", 65);
  assert.equal(it.state, "closed");
  assert.equal(it.binhLuan.length, 2);
  assert.doesNotMatch(it.binhLuan[1], /@/);
  for (const l of [it.title, ...it.body.split("\n"), ...it.binhLuan[1].split("\n")]) assert.ok(KHUON_DONG.some((re) => re.test(l)), `dòng không khớp khuôn: «${l}»`);
}
test("HT111-AC-5 lượt thử: mở có gán, nhắc có tên, đóng im; không đụng issue s03 hay tệp trạng thái", () => kbThu(MOI));
test("HT111-AC-5 đối số khác mo, nhac, dong: thoát 4, 0 lời gọi gh", () => {
  for (const doi of [["xoa"], [], ["--thu"], ["MO"]]) {
    const d = tam("cli");
    writeFileSync(path.join(d, "gh"), `#!/bin/sh\necho x >> "${d}/goi.log"\n`);
    chmodSync(path.join(d, "gh"), 0o755);
    const r = spawnSync(process.execPath, [path.join(ROOT, DAY), "--thu-dien-thoai", ...doi], { encoding: "utf8", cwd: d, env: { PATH: `${d}:/usr/bin:/bin`, HOME: d } });
    assert.equal(r.status, 4, `${doi}: ${r.stdout}${r.stderr}`);
    assert.match(r.stderr, /--thu-dien-thoai/);
    assert.equal(existsSync(path.join(d, "goi.log")), false);
  }
});
test("HT111-AC-5 lượt thử vẫn từ chối kho không riêng tư và kho điều phối", async () => {
  const m = mayThu();
  writeFileSync(path.join(m.d, "gh"), GH_SH.replace("echo true", "echo false"));
  assert.equal((await m.luot(MOI, T0, { thuDienThoai: "mo" })).ma, 4);
  assert.equal((await m.luot(MOI, T0, { thuDienThoai: "mo", kho: MOI.gui.KHO_CAM })).ma, 4);
  assert.deepEqual(m.goi, []);
});
test("HT111-AC-5 kèm --thu thì chỉ in, không gửi", async () => {
  const m = mayThu();
  const r = await m.luot(MOI, T0, { thuDienThoai: "mo", thu: true });
  assert.deepEqual([r.ma, r.dong, m.goi], [0, ["thu: mo thu-dien-thoai"], []]);
});
test("chiều đỏ HT111-AC-5: lượt thử dùng khoá s03 → «issue s03 bị đụng»", async () => {
  const d = await nap(gocChep({ "scripts/lib/canh-bao/soan.mjs": [['KHOA_THU = "thu-dien-thoai"', 'KHOA_THU = "s03"']] }));
  await assert.rejects(() => kbThu(d), /issue s03 bị đụng/);
});

// ================================================================= AC-6 thước «tới lúc người biết»
const THUOC = "scripts/canh-bao-day/do-nguoi-biet.mjs";
const FX = path.join(ROOT, "scripts/canh-bao-day/fixtures/kho-nhan");
const docFx = (f) => JSON.parse(readFileSync(path.join(FX, f), "utf8"));
const BAY_GIO = new Date("2026-12-28T13:00:00Z");
const like = (login, gio) => ({ content: "+1", user: { login }, created_at: gio });
/**
 * Dữ liệu thật của issue 7 (S03 mất phiên, 27/12) và 4 (S03 lý do khác), rồi đổi từng dấu. `sua(x)` sửa tại chỗ:
 * x.i7 issue 7 · x.nhac hai bình luận nhắc đầu · x.hoi bình luận hồi · x.dau 👍.
 */
function duLieu(sua = () => {}) {
  const issues = docFx("issues.json");
  const binhLuan = { 4: docFx("binh-luan-4.json"), 7: docFx("binh-luan-7.json") };
  const x = { issues, binhLuan, dau: { issue: {}, binhLuan: {} }, i7: issues.find((i) => i.number === 7), nguoiCauHinh: "c-d", bayGio: BAY_GIO };
  x.nhac = binhLuan[7].filter((b) => /^Việc: nhắc/m.test(b.body));
  x.hoi = binhLuan[7].find((b) => /^Việc: đã hồi/m.test(b.body));
  x.doTu = (iso) => (x.i7.body += `\nĐỏ từ: 22:02 27/12/2026 giờ VN (${iso})`);
  x.goi = (b, ten) => (b.body += `\n\nGọi @${ten}: việc này cần người xử.`);
  x.chuaHoi = () => {
    binhLuan[7] = binhLuan[7].filter((b) => b !== x.hoi);
    Object.assign(x.i7, { state: "open", closed_at: null });
  };
  sua(x);
  return x;
}
const HONG_LUC = "2026-12-27T15:02:00.000Z"; // 22:02; issue mở 15:10:54, nhắc 21:13:20, 03:15:42, 09:18:00, hồi 12:54:38
/** [ô, sửa, kiểu mong, số phút mong, chữ phải có ở dòng in] */
const O_THUOC = [
  ["👍 của người nhận ở issue", (x) => { x.doTu(HONG_LUC); x.i7.assignees = [{ login: "a-b" }]; x.dau.issue[7] = [like("a-b", "2026-12-27T15:32:00Z")]; }, "biet", 30, /30 phút/],
  ["👍 ở bình luận nhắc, lấy dấu sớm nhất", (x) => { x.doTu(HONG_LUC); x.goi(x.nhac[0], "a-b"); x.dau.binhLuan[x.nhac[0].id] = [like("a-b", "2026-12-28T00:02:00Z")]; x.dau.issue[7] = [like("a-b", "2026-12-28T01:02:00Z")]; }, "biet", 540, /540 phút/],
  ["chỉ có bình luận của người nhận", (x) => { x.doTu(HONG_LUC); x.i7.assignees = [{ login: "a-b" }]; x.binhLuan[7].splice(1, 0, { id: 1, created_at: "2026-12-28T00:16:00Z", user: { login: "a-b", type: "User" }, body: "đã thấy", reactions: { "+1": 0 } }); }, "cham-nhat", 1313, /chậm nhất/],
  ["👍 của tài khoản khác", (x) => { x.doTu(HONG_LUC); x.i7.assignees = [{ login: "a-b" }]; x.dau.issue[7] = [like("nguoi-la", "2026-12-27T15:32:00Z")]; }, "cham-nhat", 1313, /chậm nhất/],
  ["không dấu, đã hồi", (x) => x.doTu(HONG_LUC), "cham-nhat", 1313, /chậm nhất 19:54 28\/12.*1313 phút/],
  ["không dấu, chưa hồi", (x) => { x.doTu(HONG_LUC); x.chuaHoi(); }, "chua", 1318, /chưa ai biết, đã 1318 phút/],
  ["issue cũ không có «Đỏ từ»", () => {}, "cham-nhat", 1304, /tính từ lúc máy báo/],
  ["lý do đổi sang session ở một lượt nhắc", (x) => { x.doTu(HONG_LUC); x.i7.body = x.i7.body.replace("Lý do heartbeat: session", "Lý do heartbeat: unknown"); }, "cham-nhat", 1313, /chậm nhất/],
  ["đóng tay khi chưa có bình luận hồi", (x) => { x.doTu(HONG_LUC); x.binhLuan[7] = x.binhLuan[7].filter((b) => b !== x.hoi); }, "dong-tay", null, /đóng tay, không rõ lúc hồi/],
  ["issue gán a-b, đang cấu hình c-d", (x) => { x.doTu(HONG_LUC); x.i7.assignees = [{ login: "a-b" }]; x.dau.issue[7] = [like("c-d", "2026-12-27T15:12:00Z"), like("a-b", "2026-12-27T15:32:00Z")]; }, "biet", 30, /30 phút/],
];
function kbThuoc(t) {
  for (const [ten, sua, kieu, phut, chu] of O_THUOC) {
    const x = duLieu(sua);
    const kq = t.doNguoiBiet(x);
    assert.equal(kq.dong.length, 1, `${ten}: một dòng`);
    const [d] = kq.dong;
    assert.equal(d.kieu, kieu, ten);
    assert.notEqual(d.biet?.getTime(), new Date(x.i7.created_at).getTime(), `${ten}: lấy giờ mở làm giờ người biết`);
    assert.equal(d.phut, phut, ten);
    const in_ = t.inBang(kq);
    assert.match(in_.find((l) => l.startsWith("#7")), chu, ten);
    assert.equal(kq.trungVi, kieu === "biet" ? phut : null, `${ten}: trung vị chỉ tính số đo được`);
    assert.match(in_.at(-1), /không cần người: 1 issue/, ten);
  }
}
const thuoc = existsSync(path.join(ROOT, THUOC)) ? await import(pathToFileURL(path.join(ROOT, THUOC)).href) : null;

test("HT111-AC-6 mười ô của thước trên trả lời thật của kho cảnh báo", () => {
  assert.equal(O_THUOC.length, 10);
  kbThuoc(thuoc);
});
test("HT111-AC-6 người nhận không ghi trên issue thì lấy người đang cấu hình; tên khác hoa thường vẫn tính", () => {
  const kq = thuoc.doNguoiBiet(duLieu((x) => { x.doTu(HONG_LUC); x.dau.issue[7] = [like("C-D", "2026-12-27T15:32:00Z")]; }));
  assert.deepEqual([kq.dong[0].kieu, kq.dong[0].phut], ["biet", 30]);
});
test("HT111-AC-6 đóng tay rồi máy mở issue mới cho cùng một lần đứt: vẫn một dòng, 👍 ở issue nào cũng tính", () => {
  const x = duLieu((y) => {
    y.doTu(HONG_LUC);
    const moi = { ...structuredClone(y.i7), number: 8, created_at: "2026-12-28T03:15:42Z", assignees: [{ login: "a-b" }] };
    y.issues.push(moi);
    y.binhLuan[8] = [y.hoi];
    y.binhLuan[7] = [y.nhac[0]];
    y.i7.closed_at = "2026-12-28T01:00:00Z";
    y.dau.issue[8] = [like("a-b", "2026-12-28T03:20:00Z")];
  });
  const kq = thuoc.doNguoiBiet(x);
  assert.deepEqual(kq.dong.map((d) => [d.so, d.kieu, d.phut]), [[[7, 8], "biet", 738]]);
});

/** Một issue S03 dựng từ issue 7 thật: đổi số, giờ, lý do. */
const issueNhu7 = (x, so, mo, { doTu, dong = null, lyDo = "session", gan = [] }) => {
  const than = docFx("issues.json").find((i) => i.number === 7).body.replace("heartbeat: session", `heartbeat: ${lyDo}`);
  const it = { ...structuredClone(x.i7), number: so, created_at: mo, closed_at: dong, state: dong ? "closed" : "open", body: `${than}\nĐỏ từ: 00:00 01/01/2026 giờ VN (${doTu})`, assignees: gan.map((login) => ({ login })) };
  x.issues.push(it);
  x.binhLuan[so] = [];
  return it;
};
const dongIn = (kq) => kq.dong.map((d) => [d.so, d.kieu, d.phut]);
test("HT111-AC-6 đóng tay lúc lý do đã đổi về unknown: issue mới không có chữ session vẫn thuộc lần ấy", () => {
  const x = duLieu((y) => {
    y.issues.splice(0);
    issueNhu7(y, 8, "2026-12-27T15:10:00Z", { doTu: HONG_LUC, dong: "2026-12-27T18:00:00Z", gan: ["a-b"] });
    issueNhu7(y, 9, "2026-12-27T21:10:00Z", { doTu: HONG_LUC, lyDo: "unknown", gan: ["a-b"] });
    y.dau.issue[9] = [like("a-b", "2026-12-27T21:42:00Z")];
  });
  const kq = thuoc.doNguoiBiet(x);
  assert.deepEqual([dongIn(kq), kq.khongCanNguoi], [[[[8, 9], "biet", 400]], 0]);
  // --tu rơi vào giữa hai issue: lần đứt tính theo issue đầu, không cắt đôi
  assert.deepEqual(thuoc.doNguoiBiet({ ...x, tu: new Date("2026-12-27T20:00:00Z") }).dong, []);
  assert.equal(thuoc.doNguoiBiet({ ...x, den: new Date("2026-12-27T20:00:00Z") }).dong[0].kieu, "biet");
});
test("HT111-AC-6 đóng tay rồi đứt lần khác sau đó: hai dòng", () => {
  const x = duLieu((y) => {
    y.issues.splice(0);
    issueNhu7(y, 8, "2026-12-27T15:10:00Z", { doTu: HONG_LUC, dong: "2026-12-27T18:00:00Z" });
    issueNhu7(y, 9, "2026-12-28T10:10:00Z", { doTu: "2026-12-28T09:40:00.000Z" });
  });
  assert.deepEqual(dongIn(thuoc.doNguoiBiet(x)), [[[8], "dong-tay", null], [[9], "chua", 200]]);
});
test("HT111-AC-6 👍 sau lúc hồi, hay ở bình luận hồi, không thành số đo: vẫn là «chậm nhất»", () => {
  for (const dat of [(x, d) => (x.dau.issue[7] = d), (x, d) => (x.dau.binhLuan[x.hoi.id] = d)]) {
    const kq = thuoc.doNguoiBiet(duLieu((x) => { x.doTu(HONG_LUC); x.i7.assignees = [{ login: "a-b" }]; dat(x, [like("a-b", "2026-12-28T12:59:00Z")]); }));
    assert.deepEqual([dongIn(kq), kq.trungVi], [[[[7], "cham-nhat", 1313]], null]);
  }
});
test("HT111-AC-6 chỉ 👍, chỉ bình luận của máy, và «Đỏ từ» muộn hơn giờ báo thì tính từ giờ báo", () => {
  const khac = thuoc.doNguoiBiet(duLieu((x) => { x.doTu(HONG_LUC); x.dau.issue[7] = [{ ...like("c-d", "2026-12-27T15:32:00Z"), content: "eyes" }]; }));
  assert.equal(khac.dong[0].kieu, "cham-nhat", "cảm xúc khác 👍");
  const tay = thuoc.doNguoiBiet(duLieu((x) => {
    x.doTu(HONG_LUC);
    x.chuaHoi();
    x.binhLuan[7].push({ ...structuredClone(x.hoi), id: 2, user: { login: "c-d", type: "User" } });
  }));
  assert.equal(tay.dong[0].kieu, "chua", "người chép lại chữ của máy không phải là hồi");
  const muon = thuoc.doNguoiBiet(duLieu((x) => { x.doTu("2026-12-27T16:00:00.000Z"); }));
  assert.deepEqual([muon.dong[0].tuLucBao, muon.dong[0].phut], [true, 1304]);
});

/** `gh` giả chỉ đọc: trả mẫu theo đường API, ghi sổ; E2E_LOI là mẫu đường thì lỗi. */
const GH_DOC = `#!/usr/bin/env node
const fs = require("fs"), path = require("path");
const a = process.argv.slice(2), D = process.env.E2E_DIR;
fs.appendFileSync(path.join(D, "so.jsonl"), JSON.stringify(a) + "\\n");
const u = a.find((x) => x.startsWith("repos/")) || "";
const loi = (s) => { process.stderr.write(s + "\\n"); process.exit(1); };
if (process.env.E2E_LOI && u.includes(process.env.E2E_LOI)) loi("gh: Bad Gateway (HTTP 502)");
const x = JSON.parse(fs.readFileSync(path.join(D, "x.json"), "utf8"));
const ra = (v) => { process.stdout.write(JSON.stringify(a.includes("--slurp") ? [v] : v)); process.exit(0); };
let m;
if (u.includes("/actions/variables/NGUOI_NHAN")) { if (x.bien) ra({ name: "NGUOI_NHAN", value: x.bien }); loi("gh: Not Found (HTTP 404)"); }
if ((m = u.match(/issues\\/comments\\/(\\d+)\\/reactions/))) ra(x.dau.binhLuan[m[1]] || []);
if ((m = u.match(/issues\\/(\\d+)\\/reactions/))) ra(x.dau.issue[m[1]] || []);
if ((m = u.match(/issues\\/(\\d+)\\/comments/))) ra(x.binhLuan[m[1]] || []);
if (/\\/issues\\?/.test(u)) ra(x.issues);
loi("gh giả: lệnh lạ " + a.join(" "));
`;
function chayThuoc(doi, { x = duLieu(), loi = "", bien = null } = {}) {
  const d = tam("thuoc");
  writeFileSync(path.join(d, "gh"), GH_DOC);
  chmodSync(path.join(d, "gh"), 0o755);
  writeFileSync(path.join(d, "x.json"), JSON.stringify({ ...x, bien }));
  const r = spawnSync(process.execPath, [path.join(ROOT, THUOC), ...doi], { encoding: "utf8", env: { PATH: `${d}:${path.dirname(process.execPath)}:/usr/bin:/bin`, HOME: d, E2E_DIR: d, E2E_LOI: loi } });
  const so = existsSync(path.join(d, "so.jsonl")) ? readFileSync(path.join(d, "so.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
  return { ma: r.status, ra: r.stdout, loi: r.stderr, so };
}
test("HT111-AC-6 lệnh đo đọc qua gh: đúng số, chỉ đọc, người nhận từ biến của kho hoặc chủ kho", () => {
  const x = duLieu((y) => { y.doTu(HONG_LUC); y.i7.reactions["+1"] = 1; y.dau.issue[7] = [like("nguoi-moi", "2026-12-27T15:32:00Z")]; });
  const r = chayThuoc(["--tu", "2026-12-20", "--den", "2026-12-28"], { x, bien: "nguoi-moi" });
  assert.equal(r.ma, 0, r.loi);
  assert.match(r.ra, /^#7 .*30 phút/m);
  assert.match(chayThuoc(["--tu", "2026-12-20", "--den", "2026-12-28"], { x }).ra, /^#7 .*chậm nhất/m, "không có biến: chủ kho, không phải người vừa thả");
  for (const a of r.so) {
    assert.equal(a[0], "api");
    if (!a[1].includes("/variables/")) assert.ok(a.includes("--paginate") && a.includes("--slurp"), `không đọc hết các trang: ${a.join(" ")}`);
    assert.ok(!a.some((t) => ["--method", "-X", "-f", "-F", "--field", "--raw-field", "--input"].includes(t)), `lời gọi ghi: ${a.join(" ")}`);
  }
  // khoảng ngày theo giờ VN: issue 7 mở 22:10 ngày 27/12
  assert.match(chayThuoc(["--tu", "2026-12-27", "--den", "2026-12-27"], { x }).ra, /^#7 /m);
  assert.match(chayThuoc(["--tu", "2026-12-28", "--den", "2026-12-28"], { x }).ra, /không có lần nào/);
});
test("HT111-AC-6 gh lỗi ở bất kỳ lời gọi nào: thoát 2, không in bảng; tham số sai cũng thoát 2, 0 lời gọi", () => {
  const x = duLieu((y) => { y.i7.reactions["+1"] = 1; });
  for (const loi of ["/issues?", "/issues/7/comments", "/issues/7/reactions", "/actions/variables"]) {
    const r = chayThuoc(["--tu", "2026-12-20"], { x, loi });
    assert.deepEqual([r.ma, r.ra], [2, ""], loi);
    assert.match(r.loi, /không đo được/, loi);
  }
  for (const doi of [[], ["--tu"], ["--tu", "hom-qua"], ["--tu", "2026-13-40"], ["--tu", "2026-12-20", "--la"]]) {
    const r = chayThuoc(doi);
    assert.deepEqual([r.ma, r.ra, r.so.length], [2, "", 0], doi.join(" "));
  }
});
test("HT111-AC-6 --thu-dien-thoai đo issue thử, không lẫn vào số của S03", async () => {
  const m = mayThu();
  await m.luot(MOI, sau(0), { thuDienThoai: "mo" });
  await m.luot(MOI, sau(11), { thuDienThoai: "nhac" });
  const bot = { login: "github-actions[bot]", type: "Bot" };
  const it = m.kho.issues[0];
  const x = {
    issues: [{ number: 9, body: it.body, state: "open", created_at: sau(0).toISOString(), closed_at: null, user: bot, assignees: [{ login: "a-b" }], reactions: { "+1": 1 } }],
    binhLuan: { 9: [{ id: 90, created_at: sau(11).toISOString(), user: bot, body: it.binhLuan[0], reactions: { "+1": 0 } }] },
    dau: { issue: { 9: [like("a-b", sau(3).toISOString())] }, binhLuan: {} },
  };
  assert.match(chayThuoc(["--tu", "2026-11-13", "--den", "2026-11-13", "--thu-dien-thoai"], { x }).ra, /^#9 .*3 phút/m);
  assert.match(chayThuoc(["--tu", "2026-11-13", "--den", "2026-11-13"], { x }).ra, /không cần người: 0 issue/);
});
test("chiều đỏ HT111-AC-6: lấy giờ mở issue làm giờ người biết → «giờ mở»", async () => {
  const goc = gocChep({ [THUOC]: [["const dauSom = ", "const dauSom = dau0.mo ?? "]] });
  const t = await import(pathToFileURL(path.join(goc, THUOC)).href);
  assert.throws(() => kbThuoc(t), /giờ mở/);
});
