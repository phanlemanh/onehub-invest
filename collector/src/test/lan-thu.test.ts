import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ghiLanThu, docLanThu, LAN_THU_SCHEMA_VERSION } from "../core/lan-thu.js";

const tmp = () => mkdtemp(join(tmpdir(), "lan-thu-"));

describe("ZC7 lan-thu — ghi/đọc mốc lần thu gần nhất", () => {
  it("ghi rồi đọc tròn: đủ trường, mã nguồn S0x, moc ISO", async () => {
    const dir = await tmp();
    try {
      const ky = await ghiLanThu(dir, "S03", { tinMoi: 12, tinTrung: 3, snapshotId: "vn__zalo-agent__x" });
      assert.equal(ky.schemaVersion, LAN_THU_SCHEMA_VERSION);
      assert.equal(ky.nguon, "S03");
      assert.ok(!Number.isNaN(Date.parse(ky.moc)), "moc là ISO");
      const doc = await docLanThu(dir, "S03");
      assert.equal(doc?.tinMoi, 12);
      assert.equal(doc?.tinTrung, 3);
      assert.equal(doc?.snapshotId, "vn__zalo-agent__x");
    } finally { await rm(dir, { recursive: true, force: true }); }
  });

  it("lượt không có bài mới (0 mới, 0 trùng) vẫn ghi mốc mới, snapshotId null", async () => {
    const dir = await tmp();
    try {
      await ghiLanThu(dir, "S05", { tinMoi: 5, tinTrung: 0, snapshotId: "a" });
      const ky2 = await ghiLanThu(dir, "S05", { tinMoi: 0, tinTrung: 0, snapshotId: null });
      const doc = await docLanThu(dir, "S05");
      assert.equal(doc?.moc, ky2.moc); // mốc MỚI nhất đè mốc cũ
      assert.equal(doc?.tinMoi, 0);
      assert.equal(doc?.snapshotId, null);
    } finally { await rm(dir, { recursive: true, force: true }); }
  });

  it("chưa từng ghi → đọc trả null; tệp khuôn lạ → null (không nổ)", async () => {
    const dir = await tmp();
    try {
      assert.equal(await docLanThu(dir, "S09"), null);
      await ghiLanThu(dir, "S09", { tinMoi: 1, tinTrung: 0, snapshotId: null });
      // viết tay khuôn lạ — đọc phải null, không nổ
      const tep = join(dir, "lan-thu-gan-nhat__S09.json");
      await readFile(tep, "utf8"); // chắc chắn tệp có
      const { writeFile } = await import("node:fs/promises");
      await writeFile(tep, JSON.stringify({ schemaVersion: 99, nguon: "S09" }));
      assert.equal(await docLanThu(dir, "S09"), null);
    } finally { await rm(dir, { recursive: true, force: true }); }
  });

  it("hai nguồn ghi riêng, không đè nhau", async () => {
    const dir = await tmp();
    try {
      await ghiLanThu(dir, "S03", { tinMoi: 7, tinTrung: 1, snapshotId: null });
      await ghiLanThu(dir, "S05", { tinMoi: 2, tinTrung: 0, snapshotId: "b" });
      assert.equal((await docLanThu(dir, "S03"))?.tinMoi, 7);
      assert.equal((await docLanThu(dir, "S05"))?.tinMoi, 2);
    } finally { await rm(dir, { recursive: true, force: true }); }
  });

  it("ghi atom: tệp tạm không sót sau khi ghi", async () => {
    const dir = await tmp();
    try {
      await ghiLanThu(dir, "S03", { tinMoi: 1, tinTrung: 0, snapshotId: null });
      const cacTep = await (await import("node:fs/promises")).readdir(dir);
      assert.ok(cacTep.every((t) => !t.includes(".tmp-")), "không còn tệp tmp");
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
});
