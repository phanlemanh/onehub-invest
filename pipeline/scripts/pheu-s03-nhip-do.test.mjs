// pheu-s03-nhip-do.test.mjs — hồ sơ pheu-s03-bo-dong-nhip-do (HT102): bản tin gửi cloud (parseLog) không đếm dòng
// `<mốc giờ> beat lan-thu <mã>` thành tin. Thuần: không DB, không mạng. Giờ cố định, số mong đợi viết trước.
// Bên trang Thu thập và phép so hai bộ đọc: app/tests/pheu-s03-nhip-do.test.tsx.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { parseLog } from "../lib/ops-flow.mjs";

const GOC = path.join(import.meta.dirname, "../lib/ops-flow.mjs");
const NOW = Date.parse("2026-12-25T10:00:00.000Z");
const truoc = (phut) => new Date(NOW - phut * 60_000).toISOString();
const DONG_BO = "if (NHIP_DO.test(line)) continue;";

/** Bản sao bộ đọc đã thay `cu` bằng `moi`, nằm cạnh bản thật để import tương đối còn đúng. */
async function banPha(ten, cu, moi) {
  const s = readFileSync(GOC, "utf8");
  assert.ok(s.includes(cu), `mỏ neo «${cu}» không còn trong ops-flow.mjs — thước mất mỏ neo`);
  const tep = path.join(path.dirname(GOC), `.ht102-${ten}-${process.pid}.mjs`);
  writeFileSync(tep, s.replace(cu, () => moi));
  try { return (await import(pathToFileURL(tep).href)).parseLog; } finally { rmSync(tep, { force: true }); }
}

const NEN = [
  `${truoc(300)} post 202 {"accepted":1} group=mau-1 account=mau kev=off by=x`,
  ...[60, 45, 30, 15, 0].map((p) => `${truoc(p)} heartbeat zalouser up accs=2/2`),
];
const NHIP_DO = [["400", 60], ["401", 45], ["500", 30], ["503", 15], ["000", 0]].map(([ma, p]) => `${truoc(p)} beat lan-thu ${ma}`);
const doc = (ham, dong) => ham([...dong].sort().join("\n") + "\n", { now: NOW });

const chot = (r) => {
  assert.equal(r.funnel.last7.messages, 1, "nhịp dò bị đếm thành tin");
  assert.equal(r.funnel.today.messages, 1, "nhịp dò bị đếm thành tin");
  assert.equal(r.funnel.lastEventAt, "2026-12-25T05:00:00.000Z", "nhịp dò bị lấy làm giờ tin cuối");
};

test("HT102-AC-1 bản tin: năm dòng nhịp dò không đổi số nào của phễu, nhóm, tình trạng kết nối", async () => {
  const co = doc(parseLog, [...NEN, ...NHIP_DO]);
  chot(co);
  assert.deepEqual(co, doc(parseLog, NEN));
  assert.equal(co.health.connected, true);
  // Chiều đỏ: bộ đọc không có phép bỏ dòng.
  const pha = doc(await banPha("go", DONG_BO, ""), [...NEN, ...NHIP_DO]);
  assert.equal(pha.funnel.last7.messages, 6);
  assert.equal(pha.funnel.lastEventAt, "2026-12-25T10:00:00.000Z");
  assert.throws(() => chot(pha), /nhịp dò bị đếm thành tin/);
});

test("HT102-AC-4 bản tin: tin thật của nhóm có từ «beat» trong tên vẫn được đếm", async () => {
  const dong = [
    `${truoc(200)} post 202 {"accepted":3} group=Hội beat Hà Nội account=mau kev=off by=x`,
    `${truoc(100)} skip (rỗng) group=Hội beat Hà Nội account=mau`,
    `${truoc(50)} post 202 {"accepted":1} group=beat maker account=mau kev=off by=x`,
    ...NHIP_DO,
  ];
  const ghim = (r) => {
    assert.equal(r.funnel.last7.messages, 3, "bỏ nhầm tin thật");
    const g = r.groups.find((x) => x.name === "Hội beat Hà Nội");
    assert.deepEqual([g?.seen, g?.passed, g?.skipped, g?.accepted], [2, 1, 1, 3], "bỏ nhầm tin thật");
  };
  ghim(doc(parseLog, dong));
  // Chiều đỏ: mẫu khớp ở bất kỳ đâu trong dòng.
  const long = doc(await banPha("long", DONG_BO, "if (/ beat /.test(line)) continue;"), dong);
  assert.equal(long.groups.find((x) => x.name === "Hội beat Hà Nội"), undefined);
  assert.throws(() => ghim(long), /bỏ nhầm tin thật/);
});
