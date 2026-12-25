#!/usr/bin/env node
// bo-thu-cu.mjs — BT33 E5 (AC-4), phần đọc chữ: bảy tệp thử của BT5, BT6, BT6b ở commit gốc so với cây. Gọi từ chay.sh bo-thu-cu.
// Số ca, số khẳng định không giảm; không skip, todo, only mới; dòng bị bớt phải nằm trong danh sách dưới. Chiều đỏ chạy trên bản sao trong bộ nhớ.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const KHO = path.resolve(import.meta.dirname, "../../..");
const { goc } = JSON.parse(readFileSync(path.join(import.meta.dirname, "goc.json"), "utf8"));
const P = "pipeline/scripts/so-luot-chay";
const A = "app/tests/luot-chay";
/** Dòng của commit gốc được phép mất, theo tệp. Mỗi dòng đã có dòng thay cho câu mới. */
const CHO_PHEP = {
  [`${P}.test.mjs`]: [],
  [`${P}-thuan.test.mjs`]: [],
  [`${P}-moi-job.test.mjs`]: [
    // khung dựng DB nhận thêm 186
    "async function schemaRieng(ten, sql = [sql178(), sql182()]) {",
    // dấu kết ở bước bốn
    '          i === m.steps.length - 1 || (m.schedule === "cloud-sync" && i === 3)], `${m.ten} dòng ${i}`);',
    '    .map((buoc, i) => luot(cs, { buoc, xong: nay - (60 - i * 12) * PHUT })).join(""));',
    'test("SLM-AC-4 lượt có lượt mới hơn thì hết open ngay: dạng ngắn thành ok, lượt cụt thành incomplete", async () => {',
    // ô dạng ngắn và chuỗi cũ của ma trận
    '  "đủ chuỗi cũ": (m) => m.oldSteps && { buoc: m.oldSteps, doi: ["open", "ok"] },',
    '  "dạng ngắn một": (m) => m.shortForms && { buoc: m.shortForms[0], doi: ["open", "ok"] },',
    '  "dạng ngắn hai": (m) => m.shortForms?.[1] && { buoc: m.shortForms[1], doi: ["open", "ok"] },',
  ],
  [`${P}-moi-job-thuan.test.mjs`]: [
    // dấu kết ở bước bốn
    "  assert.deepEqual(ket(gom(chuoi(cs.steps), cs)), cs.steps.map((_, i) => i === 3 || i === 10));",
    '  assert.deepEqual(gom([dong("push-ops-facts", 3, 4)], { ...cs, cuoi }).map((r) => [r.runKey, r.endsRun]), [["cu", true]]);',
    '  assert.deepEqual(gom([dong("push-ops-facts", 3, 4)], { ...cs, cuoi: { ...cuoi, steps: undefined } }).map((r) => r.endsRun), [false]);',
  ],
  [`${A}.test.tsx`]: [
    // khung dựng DB nhận thêm 186
    'const VIEW = SQL_182.slice(SQL_182.indexOf("CREATE OR REPLACE VIEW job_runs"), SQL_182.lastIndexOf("COMMIT;"))',
    // dấu kết ở bước bốn
    '  await nap(m, [{ batDau: nowMs - 7 * GIO }, { batDau: nowMs - 6 * GIO, buoc: m.steps.slice(0, 4) }, { batDau: nowMs - 5 * GIO, buoc: ["sync-cloud"] }])',
    // câu «có thể đã xong»
    "  // Lượt mới nhất vừa kết ở dạng ngắn: sổ để «đang chạy» tới hai giờ, màn phải nói có thể đã xong. Lượt dở thật thì không nói vậy.",
    "  const go2 = await dung({ ok: true, data: await docSo(nowMs) })",
    '  assert.ok(chu(hangCua("Đồng bộ máy chủ")).includes("đã chạy 1/11 bước, có thể đã xong"), `bảng nêu lượt ngắn có thể đã xong, có: ${chu(hangCua("Đồng bộ máy chủ"))}`)',
    '  assert.ok(chu(hangCua("Nạp đêm")).includes("đã chạy 2/8 bước") && !chu(hangCua("Nạp đêm")).includes("có thể đã xong"))',
    '  assert.match((await moNgan("Đồng bộ máy chủ"))[0], /Đang chạyĐã chạy 1\\/11 bước, có thể đã xong/)',
    "  await go2()",
  ],
  [`${A}-thuan.test.tsx`]: [
    '  for (const c of ["có thể đã xong", "chưa có nhãn", "không rõ bước"]) assert.ok(lib2.includes(c), `phải đọc thấy «${c}»`)',
  ],
  [`${A}-may-chu.test.tsx`]: [],
};

const dem = (chu, rx) => (chu.match(rx) ?? []).length;
const demDong = (ds) => ds.reduce((m, d) => m.set(d, (m.get(d) ?? 0) + 1), new Map());

function so(tep, truoc, sau) {
  const [ca, caSau] = [truoc, sau].map((c) => dem(c, /^\s*test\(/gm));
  if (caSau < ca) throw new Error(`BT33 mất ca thử ở ${tep}: ${ca} → ${caSau}`);
  const RX = /\b(?:skip|todo|only)\b/g;
  if (dem(sau, RX) > dem(truoc, RX)) throw new Error(`BT33 có skip, todo hay only mới ở ${tep}`);
  const con = demDong(sau.split("\n"));
  const phep = demDong(CHO_PHEP[tep]);
  const mat = [...demDong(truoc.split("\n"))].filter(([d, n]) => n - (con.get(d) ?? 0) > (phep.get(d) ?? 0)).map(([d]) => d.trim());
  if (mat.length) throw new Error(`BT33 dòng ngoài danh sách bị bớt ở ${tep}: ${mat.join(" ⏎ ")}`);
  const [kd, kdSau] = [truoc, sau].map((c) => dem(c, /\bassert\b[.(]/g));
  if (kdSau < kd) throw new Error(`BT33 mất khẳng định ở ${tep}: ${kd} → ${kdSau}`);
  return `${path.basename(tep)}: ca ${ca} → ${caSau}, khẳng định ${kd} → ${kdSau}`;
}

try {
  for (const tep of Object.keys(CHO_PHEP)) {
    const truoc = execFileSync("git", ["-C", KHO, "show", `${goc}:${tep}`], { encoding: "utf8", maxBuffer: 1 << 28 });
    const sau = readFileSync(path.join(KHO, tep), "utf8");
    console.log(so(tep, truoc, sau));
    // Bỏ một khẳng định ngoài danh sách: phải đỏ và gọi đúng dòng ấy.
    const cacDong = sau.split("\n");
    const goc1 = new Set(truoc.split("\n"));
    const d = cacDong.find((x) => /^\s+assert\..*;?$/.test(x) && goc1.has(x) && cacDong.indexOf(x) === cacDong.lastIndexOf(x));
    if (!d) throw new Error(`bản phá: ${tep} không có khẳng định nào để bỏ`);
    let cau = "";
    try {
      so(tep, truoc, cacDong.filter((x) => x !== d).join("\n"));
    } catch (e) {
      cau = e.message;
    }
    if (!cau.startsWith("BT33 dòng ngoài danh sách bị bớt") || !cau.includes(d.trim())) throw new Error(`chiều đỏ lọt ở ${tep}: bỏ một khẳng định mà ra «${cau}»`);
  }
  console.log("BT33-AC-4 phần chữ đạt: bảy tệp thử cũ không mất ca, không mất khẳng định; dòng bớt đều trong danh sách; bỏ một khẳng định ở từng tệp thì bị gọi tên");
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
