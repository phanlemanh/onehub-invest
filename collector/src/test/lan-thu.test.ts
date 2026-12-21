import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ghiLanThu, docLanThu, LAN_THU_SCHEMA_VERSION } from "../core/lan-thu.js";

const tmp = () => mkdtemp(join(tmpdir(), "lan-thu-"));

describe("ZC7 lan-thu — ghi/đọc mốc lần thu gần nhất", () => {
  it("ghi rồi đọc tròn: đủ trường khuôn v2, mocCoTin đi cùng lô có tin", async () => {
    const dir = await tmp();
    try {
      const ky = await ghiLanThu(dir, "S03", { tinMoi: 12, tinTrung: 3 });
      assert.equal(ky.schemaVersion, LAN_THU_SCHEMA_VERSION);
      assert.equal(ky.nguon, "S03");
      assert.ok(!Number.isNaN(Date.parse(ky.moc)), "moc là ISO");
      assert.equal(ky.mocCoTin, ky.moc, "lô có tin mới — mocCoTin = mốc lượt này");
      const doc = await docLanThu(dir, "S03");
      assert.equal(doc?.tinMoi, 12);
      assert.equal(doc?.tinTrung, 3);
      assert.equal(doc?.mocCoTin, ky.moc);
    } finally { await rm(dir, { recursive: true, force: true }); }
  });

  it("mở lại 1712-6: lô 0 tin (beat/lô trùng) chỉ nhích moc — GIỮ tinMoi/tinTrung/mocCoTin của lần có tin gần nhất", async () => {
    const dir = await tmp();
    try {
      const coTin = await ghiLanThu(dir, "S05", { tinMoi: 5, tinTrung: 2 });
      const beat = await ghiLanThu(dir, "S05", { tinMoi: 0, tinTrung: 0 });
      const doc = await docLanThu(dir, "S05");
      assert.equal(doc?.moc, beat.moc, "mốc lần KIỂM gần nhất được đè mới");
      assert.equal(doc?.mocCoTin, coTin.moc, "giờ của lần có tin gần nhất KHÔNG bị xoá");
      assert.equal(doc?.tinMoi, 5, "tinMoi của lần có tin gần nhất KHÔNG bị đè 0");
      assert.equal(doc?.tinTrung, 2, "tinTrung của lần có tin gần nhất giữ nguyên");
    } finally { await rm(dir, { recursive: true, force: true }); }
  });

  it("mocCoTin null khi chưa từng có tin mới; lô tin sau đó đặt lại mocCoTin", async () => {
    const dir = await tmp();
    try {
      const beat1 = await ghiLanThu(dir, "S09", { tinMoi: 0, tinTrung: 0 });
      const doc1 = await docLanThu(dir, "S09");
      assert.equal(doc1?.mocCoTin, null, "chưa từng có tin mới → null");
      // Mở lại 1712-6: so mocCoTin BẰNG đúng mốc mà lần ghi thứ hai trả về —
      // hai lần ghi rơi cùng một mili giây thì mốc trùng chuỗi, so «khác giờ»
      // trước đó đỏ chập chờn.
      const coTin = await ghiLanThu(dir, "S09", { tinMoi: 1, tinTrung: 0 });
      const doc2 = await docLanThu(dir, "S09");
      assert.equal(doc2?.mocCoTin, coTin.moc, "lô tin mới đặt mocCoTin = mốc lần ghi đó");
    } finally { await rm(dir, { recursive: true, force: true }); }
  });

  it("chưa từng ghi → đọc trả null; tệp khuôn lạ → null (không nổ)", async () => {
    const dir = await tmp();
    try {
      assert.equal(await docLanThu(dir, "S09"), null);
      await ghiLanThu(dir, "S09", { tinMoi: 1, tinTrung: 0 });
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
      await ghiLanThu(dir, "S03", { tinMoi: 7, tinTrung: 1 });
      await ghiLanThu(dir, "S05", { tinMoi: 2, tinTrung: 0 });
      assert.equal((await docLanThu(dir, "S03"))?.tinMoi, 7);
      assert.equal((await docLanThu(dir, "S05"))?.tinMoi, 2);
    } finally { await rm(dir, { recursive: true, force: true }); }
  });

  it("ghi atom: tệp tạm không sót sau khi ghi", async () => {
    const dir = await tmp();
    try {
      await ghiLanThu(dir, "S03", { tinMoi: 1, tinTrung: 0 });
      const cacTep = await (await import("node:fs/promises")).readdir(dir);
      assert.ok(cacTep.every((t) => !t.includes(".tmp-")), "không còn tệp tmp");
    } finally { await rm(dir, { recursive: true, force: true }); }
  });

  it("mở lại 1712-6: tệp hỏng/khuôn lạ → null và GIỮ dấu vết .hong (lượt ghi kế không xoá im lặng)", async () => {
    const dir = await tmp();
    try {
      const tep = join(dir, "lan-thu-gan-nhat__S09.json");
      await (await import("node:fs/promises")).writeFile(tep, "{ json hỏng nửa chừng");
      assert.equal(await docLanThu(dir, "S09"), null, "đọc trả null như cũ");
      const cacTep = await (await import("node:fs/promises")).readdir(dir);
      assert.ok(cacTep.some((t) => t.endsWith(".hong")), "bản hỏng phải được GIỮ sang .hong, không im lặng");
      assert.ok(!cacTep.includes("lan-thu-gan-nhat__S09.json"), "tệp gốc rời chỗ — lượt ghi kế không đọc nhầm bản hỏng");
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
});
