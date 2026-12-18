// VH4 E2 (AC-3): health.downSince của parseLog trùng định nghĩa chuoiDownTu của bộ đẩy VH1 trên cùng log.
// Thuần: chỉ ghi log vào thư mục tạm, không DB.
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

import { docTinHieu } from "../../scripts/lib/canh-bao/doc-nguon.mjs";
import { parseLog } from "./ops-flow.mjs";

const up = (ts) => `${ts} heartbeat zalouser up in:1m ago`;
const down = (ts) => `${ts} heartbeat zalouser DOWN accs=a1 reason=session`;
const post = (ts) => `${ts} post 202 group=Nhóm thử account=a1 {"accepted":1}`;

// Mỗi ca: dòng log, `connected` mong đợi viết sẵn.
const CA = [
  {
    ten: "toàn up",
    log: [up("2026-12-04T11:00:00.000Z"), up("2026-12-04T11:15:00.000Z"), up("2026-12-04T11:30:00.000Z")],
    connected: true,
  },
  {
    ten: "up rồi chuỗi DOWN",
    log: [up("2026-12-04T11:30:00.000Z"), down("2026-12-04T11:48:00.000Z"), down("2026-12-04T12:03:00.000Z"), down("2026-12-04T12:18:00.000Z")],
    connected: false,
    downSince: "2026-12-04T11:48:00.000Z",
  },
  {
    ten: "DOWN xen up",
    log: [down("2026-12-04T10:00:00.000Z"), up("2026-12-04T10:15:00.000Z"), down("2026-12-04T10:30:00.000Z"), post("2026-12-04T10:31:00.000Z"), down("2026-12-04T10:45:00.000Z")],
    connected: false,
    downSince: "2026-12-04T10:30:00.000Z",
  },
  { ten: "không heartbeat", log: [post("2026-12-04T10:31:00.000Z")], connected: null },
  {
    ten: "up cuối sau chuỗi DOWN",
    log: [down("2026-12-04T10:00:00.000Z"), down("2026-12-04T10:15:00.000Z"), up("2026-12-04T10:30:00.000Z")],
    connected: true,
  },
];

const dir = mkdtempSync(path.join(tmpdir(), "vh4-down-since-"));

async function chuoiVh1(ca, i) {
  const tep = path.join(dir, `hb-${i}.log`);
  writeFileSync(tep, `${ca.log.join("\n")}\n`);
  const cuoi = new Date(ca.log.at(-1).slice(0, 24));
  const { tinHieu } = await docTinHieu({ heartbeat: tep }, { bayGio: new Date(cuoi.getTime() + 60_000), docAiCalls: null });
  return tinHieu.heartbeat.chuoiDownTu;
}

for (const [i, ca] of CA.entries()) {
  test(`E2 downSince trùng chuoiDownTu của VH1: ${ca.ten}`, async () => {
    const now = new Date(ca.log.at(-1).slice(0, 24)).getTime() + 60_000;
    const { health } = parseLog(`${ca.log.join("\n")}\n`, { now });
    const vh1 = await chuoiVh1(ca, i);
    assert.equal(health.downSince, vh1?.toISOString() ?? null);
    assert.equal(health.connected, ca.connected);
    if (ca.downSince) assert.equal(health.downSince, ca.downSince);
  });
}

// Đối chứng: định nghĩa sai (DOWN cuối thay vì DOWN đầu chuỗi) phải lệch VH1 — phép so trên không mù.
test("E2 đối chứng: lấy DOWN cuối thì lệch", async () => {
  const ca = CA[1];
  const downSinceCuoi = (text) =>
    text.split("\n").filter((l) => l.includes(" heartbeat ")).filter((l) => !l.includes(" up ")).at(-1)?.slice(0, 24) ?? null;
  const vh1 = await chuoiVh1(ca, "doi-chung");
  assert.notEqual(downSinceCuoi(ca.log.join("\n")), vh1.toISOString());
});
