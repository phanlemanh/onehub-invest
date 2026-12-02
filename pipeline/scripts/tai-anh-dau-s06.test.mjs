import test from "node:test"; import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { appendFile, mkdtemp, readFile, readdir, rm, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chay, chonTin, chotManifest, docChiMuc, JITTER, kiemManifest, nhanDangAnh, tenLoiMang, tenTepTuUrl, UAS } from "../tai-anh-dau-s06.mjs";

// claudedp-0212-9: fixture dùng host .invalid — không host nguồn thật trong test.
const URL0 = "https://anh-vi-du.invalid/";
const dong = (n) => Array.from({ length: n }, (_, i) => ({ list_id: 100 + i, snapshot_id: "hcmc__s06__t", url: `${URL0}tok${i}/preset:view/anh-${i}.jpg` }));
const jpeg = (n = 40) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(n, 7)]);
const phanHoi = (buf, status = 200) => ({ ok: status >= 200 && status < 300, status, headers: { get: () => "image/jpeg" }, arrayBuffer: async () => buf });
const khongCho = () => ({ fs: { mkdir, appendFile, readFile, writeFile }, nguFn: async () => {}, random: () => 0.5 }); // không chờ, không gọi mạng

let gocTam = [];
async function gocMoi() { const d = await mkdtemp(join(tmpdir(), "tai-anh-dau-")); gocTam.push(d); return d; }
test.after(async () => { for (const d of gocTam) await rm(d, { recursive: true, force: true }); });

test("tenTepTuUrl: lấy đoạn cuối, chỉ https + đuôi ảnh + ký tự lành", () => {
  assert.equal(tenTepTuUrl("https://anh-vi-du.invalid/tok/preset:view/plain/06a64cf5-2819758570854689485.jpg"), "06a64cf5-2819758570854689485.jpg");
  assert.equal(tenTepTuUrl(`${URL0}a/b.webp?x=1`), "b.webp");
  assert.equal(tenTepTuUrl(`${URL0}a/b.html`), null, "không phải đuôi ảnh");
  assert.equal(tenTepTuUrl("http://anh-vi-du.invalid/a.jpg"), null, "http không nhận");
  assert.equal(tenTepTuUrl(`${URL0}a/..%2Fx.jpg`), null, "ký tự lạ trong tên");
  assert.equal(tenTepTuUrl("không phải url"), null);
  assert.equal(tenTepTuUrl(undefined), null);
  assert.equal(tenTepTuUrl(`${URL0}`), null, "thiếu tên tệp");
});

test("nhanDangAnh: số ma thuật của jpeg/png/webp/gif; thân khác → null", () => {
  assert.equal(nhanDangAnh(jpeg()), "jpeg");
  assert.equal(nhanDangAnh(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(8)])), "png");
  assert.equal(nhanDangAnh(Buffer.from("RIFF\0\0\0\0WEBPVP8 ")), "webp");
  assert.equal(nhanDangAnh(Buffer.from(`GIF89a${"\0".repeat(8)}`)), "gif");
  assert.equal(nhanDangAnh(Buffer.from("<html><body>x</body></html>")), null, "trang lỗi trả 200");
  assert.equal(nhanDangAnh(Buffer.from([0xff, 0xd8])), null, "quá ngắn");
  assert.equal(nhanDangAnh(null), null);
});

test("tenLoiMang: chỉ trả nhãn timeout/mang — không mang thông điệp thô", () => {
  assert.equal(tenLoiMang(Object.assign(new Error("x"), { name: "AbortError" })), "timeout");
  assert.equal(tenLoiMang(Object.assign(new Error("x"), { name: "TimeoutError" })), "timeout");
  assert.equal(tenLoiMang(new TypeError("fetch failed")), "mang");
  assert.equal(tenLoiMang(undefined), "mang");
});

test("chay: tải mới, ghi manifest.jsonl + chi-mục, chốt manifest.json có sha256 đúng tệp", async () => {
  const goc = await gocMoi();
  const goi = [];
  const st = await chay({ dong: dong(5), goc, maLuot: "luot-a", toiDa: 100, ...khongCho(), fetchFn: async (u, o) => { goi.push([u, o.headers["user-agent"]]); return phanHoi(jpeg(30 + goi.length)); } });
  assert.equal(st.daTai, 5);
  assert.equal(st.daCo, 0);
  assert.deepEqual(st.loi, {});
  assert.equal(st.lyDoDung, "het-dau-vao");
  assert.equal(st.biChan, null);
  assert.equal(goi.length, 5);
  assert.ok(goi.every(([, ua]) => UAS.includes(ua)), "xoay User-Agent trong danh sách của bộ thu S06");
  const tep = (await readdir(join(goc, "luot-a", "anh"))).sort();
  assert.deepEqual(tep, ["anh-0.jpg", "anh-1.jpg", "anh-2.jpg", "anh-3.jpg", "anh-4.jpg"]);
  const m = JSON.parse(await readFile(join(goc, "luot-a", "manifest.json"), "utf8"));
  assert.equal(m.source, "S06");
  assert.equal(m.kind, "anh-dau");
  assert.equal(m.snapshotId, "luot-a");
  assert.equal(m.counts.anh_moi, 5);
  assert.equal(m.files.length, 5);
  const buf = await readFile(join(goc, "luot-a", "anh", "anh-2.jpg"));
  assert.equal(m.files.find((f) => f.name === "anh-2.jpg").sha256, createHash("sha256").update(buf).digest("hex"), "manifest băm đúng nội dung tệp");
  assert.equal(m.files.find((f) => f.name === "anh-2.jpg").bytes, buf.length);
  assert.equal(st.bytes, m.files.reduce((a, f) => a + f.bytes, 0));
  const nhatKy = (await readFile(join(goc, "luot-a", "manifest.jsonl"), "utf8")).trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(nhatKy.length, 5);
  assert.equal(nhatKy[2].list_id, 102);
  assert.equal(nhatKy[2].snapshot_id, "hcmc__s06__t");
  assert.equal(nhatKy[2].loai, "jpeg");
  assert.equal(nhatKy[2].trang_thai, "moi");
  const chiMuc = (await readFile(join(goc, "chi-muc.jsonl"), "utf8")).trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(chiMuc.length, 5);
  assert.equal(chiMuc[0].ma_luot, "luot-a");
  assert.deepEqual([...(await docChiMuc(join(goc, "chi-muc.jsonl")))], tep);
});

test("chay: đủ nấc thì DỪNG — không lấy dòng kế, không tự lên nấc", async () => {
  const goc = await gocMoi();
  let goi = 0;
  const st = await chay({ dong: dong(8), goc, maLuot: "nac", toiDa: 3, ...khongCho(), fetchFn: async () => { goi++; return phanHoi(jpeg()); } });
  assert.equal(st.daTai, 3);
  assert.equal(st.lyDoDung, "du-nac");
  assert.equal(goi, 3, "dòng sau nấc không được gọi");
  assert.equal((await readdir(join(goc, "nac", "anh"))).length, 3);
});

test("chay: --toi-da-thu chặn tổng lời gọi kể cả khi lỗi nhiều", async () => {
  const goc = await gocMoi();
  let goi = 0;
  const st = await chay({ dong: dong(20), goc, maLuot: "thu", toiDa: 100, toiDaThu: 4, ...khongCho(), fetchFn: async () => { goi++; return phanHoi(Buffer.from("x"), 404); } });
  assert.equal(st.lyDoDung, "het-so-thu");
  assert.equal(goi, 4);
  assert.equal(st.tongThu, 4);
  assert.deepEqual(st.loi, { 404: 4 });
});

test("chay: chạy lại cùng đầu vào → mọi dòng là «có sẵn», 0 lời gọi, không ghi đè tệp", async () => {
  const goc = await gocMoi();
  await chay({ dong: dong(4), goc, maLuot: "lan-1", toiDa: 100, ...khongCho(), fetchFn: async () => phanHoi(jpeg(33)) });
  const truoc = await readFile(join(goc, "lan-1", "anh", "anh-0.jpg"));
  let goi = 0;
  const st = await chay({ dong: dong(4), goc, maLuot: "lan-2", toiDa: 100, ...khongCho(), fetchFn: async () => { goi++; return phanHoi(jpeg(99)); } });
  assert.equal(st.daTai, 0);
  assert.equal(st.daCo, 4);
  assert.equal(goi, 0);
  assert.equal(st.lyDoDung, "het-dau-vao");
  assert.deepEqual(await readFile(join(goc, "lan-1", "anh", "anh-0.jpg")), truoc, "tệp cũ nguyên vẹn");
  const m = JSON.parse(await readFile(join(goc, "lan-2", "manifest.json"), "utf8"));
  assert.equal(m.counts.da_co, 4);
  assert.equal(m.counts.anh_moi, 0);
  assert.equal(m.files.length, 0);
});

test("chay: 403 → DỪNG CẢ LƯỢT ngay từ lần đầu, không thử lại, dòng sau không gọi, manifest vẫn chốt", async () => {
  const goc = await gocMoi();
  const ds = dong(6);
  let goi = 0;
  const st = await chay({ dong: ds, goc, maLuot: "chan403", toiDa: 100, ...khongCho(), fetchFn: async () => { goi++; return goi <= 2 ? phanHoi(jpeg()) : phanHoi(Buffer.from("x"), 403); } });
  assert.equal(st.biChan, 403);
  assert.equal(st.lyDoDung, "bi-chan");
  assert.equal(st.daTai, 2);
  assert.equal(goi, 3, "403 chỉ gọi đúng một lần");
  assert.deepEqual(st.loi, { "chan-403": 1 });
  assert.equal(st.loiChiTiet[0].list_id, ds[2].list_id);
  const m = JSON.parse(await readFile(join(goc, "chan403", "manifest.json"), "utf8"));
  assert.equal(m.counts.anh_moi, 2);
  assert.deepEqual(m.loi, [{ list_id: ds[2].list_id, file: "anh-2.jpg", loi: "chan-403" }]);
});

test("chay: 429 cũng dừng cả lượt", async () => {
  const goc = await gocMoi();
  let goi = 0;
  const st = await chay({ dong: dong(3), goc, maLuot: "chan429", toiDa: 100, ...khongCho(), fetchFn: async () => { goi++; return phanHoi(Buffer.from("x"), 429); } });
  assert.equal(st.biChan, 429);
  assert.equal(goi, 1);
  assert.equal(st.daTai, 0);
});

test("chay: 404 ghi sổ, KHÔNG thử lại; lỗi mạng thử lại đúng 3 lần rồi ghi «mang»", async () => {
  const goc = await gocMoi();
  const ds = dong(3);
  const dem = {};
  const st = await chay({ dong: ds, goc, maLuot: "loi-le", toiDa: 100, ...khongCho(), fetchFn: async (u) => { dem[u] = (dem[u] ?? 0) + 1; if (u.includes("anh-0")) return phanHoi(Buffer.from("x"), 404); if (u.includes("anh-1")) throw new TypeError("fetch failed"); return phanHoi(jpeg()); } });
  assert.deepEqual(st.loi, { 404: 1, mang: 1 });
  assert.equal(dem[ds[0].url], 1, "404 gọi một lần");
  assert.equal(dem[ds[1].url], 3, "lỗi mạng gọi đúng 3 lần");
  assert.equal(dem[ds[2].url], 1);
  assert.equal(st.daTai, 1);
  assert.equal(st.tongThu, 5);
});

test("chay: 5xx thử lại rồi thành công — tính một ảnh, không vào sổ lỗi", async () => {
  const goc = await gocMoi();
  let goi = 0;
  const st = await chay({ dong: dong(2), goc, maLuot: "5xx", toiDa: 100, ...khongCho(), fetchFn: async () => { goi++; return goi === 1 ? phanHoi(Buffer.from("x"), 503) : phanHoi(jpeg()); } });
  assert.equal(st.daTai, 2);
  assert.deepEqual(st.loi, {});
  assert.equal(goi, 3);
});

test("chay: 200 nhưng thân không phải ảnh → «khong-phai-anh», không ghi tệp", async () => {
  const goc = await gocMoi();
  const st = await chay({ dong: dong(2), goc, maLuot: "khong-anh", toiDa: 100, ...khongCho(), fetchFn: async (u) => (u.includes("anh-0") ? phanHoi(Buffer.from("<html>loi</html>")) : phanHoi(jpeg())) });
  assert.deepEqual(st.loi, { "khong-phai-anh": 1 });
  assert.equal(st.daTai, 1);
  assert.deepEqual(await readdir(join(goc, "khong-anh", "anh")), ["anh-1.jpg"]);
});

test("chay: url hỏng → «url-hong», không gọi nguồn", async () => {
  const goc = await gocMoi();
  let goi = 0;
  const st = await chay({ dong: [{ list_id: 1, snapshot_id: "s", url: "https://anh-vi-du.invalid/a.html" }, { list_id: 2, snapshot_id: "s", url: "khong-phai-url" }], goc, maLuot: "url-hong", toiDa: 100, ...khongCho(), fetchFn: async () => { goi++; return phanHoi(jpeg()); } });
  assert.deepEqual(st.loi, { "url-hong": 2 });
  assert.equal(goi, 0);
  assert.equal(st.tongThu, 0);
});

test("chay: tệp ghi bị trùng (EEXIST) → «tep-trung», không ném, không tính ảnh", async () => {
  const goc = await gocMoi();
  const st = await chay({ dong: dong(2), goc, maLuot: "trung", toiDa: 100, ...khongCho(), fs: { ...khongCho().fs, writeFile: async (f, ...rest) => { if (String(f).includes("/anh/")) throw Object.assign(new Error("file already exists"), { code: "EEXIST" }); return writeFile(f, ...rest); } }, fetchFn: async () => phanHoi(jpeg(77)) });
  assert.ok(!(st instanceof Error), `không được ném: ${st?.message}`);
  assert.deepEqual(st.loi, { "tep-trung": 2 });
  assert.equal(st.daTai, 0);
  assert.deepEqual(await readdir(join(goc, "trung", "anh")), []);
  assert.equal(st.manifest.counts.anh_moi, 0);
});

test("chay: trùng mã lượt → ném EEXIST, không chạy đè lượt cũ", async () => {
  const goc = await gocMoi();
  await chay({ dong: dong(1), goc, maLuot: "mot-lan", toiDa: 100, ...khongCho(), fetchFn: async () => phanHoi(jpeg()) });
  let goi = 0;
  await assert.rejects(
    chay({ dong: dong(1), goc, maLuot: "mot-lan", toiDa: 100, ...khongCho(), fetchFn: async () => { goi++; return phanHoi(jpeg(90)); } }),
    { code: "EEXIST" },
  );
  assert.equal(goi, 0);
  assert.equal((await readFile(join(goc, "mot-lan", "anh", "anh-0.jpg"))).length, 44, "ảnh lượt cũ nguyên vẹn");
});

test("chay: mã lượt có «/» hoặc rỗng → ném trước khi tạo thư mục", async () => {
  const goc = await gocMoi();
  for (const ma of ["../x", "a/b", ""]) {
    await assert.rejects(chay({ dong: [], goc, maLuot: ma, toiDa: 1, ...khongCho(), fetchFn: async () => phanHoi(jpeg()) }), /mã lượt/);
  }
});

test("chay: nghỉ jitter trong khoảng đã khai sau MỖI ảnh mới, kể cả ảnh cuối (hết đầu vào)", async () => {
  const goc = await gocMoi();
  const nghi = [];
  const st = await chay({ dong: dong(3), goc, maLuot: "nghi", toiDa: 100, jitterMin: 3000, jitterMax: 6000, ...khongCho(), nguFn: async (ms) => { nghi.push(ms); }, random: () => 0.25, fetchFn: async () => phanHoi(jpeg()) });
  assert.equal(st.daTai, 3);
  assert.deepEqual(nghi, [3750, 3750, 3750], "random 0,25 → 3000 + 0,25·3000 = 3750 ms sau mỗi ảnh");
});

test("chay: tín hiệu dừng → dừng ở đầu dòng kế, ảnh đã tải vẫn đủ, manifest chốt", async () => {
  const goc = await gocMoi();
  const dung = { yeuCau: false };
  let goi = 0;
  const st = await chay({ dong: dong(6), goc, maLuot: "tin-hieu", toiDa: 100, ...khongCho(), dung, fetchFn: async () => { goi++; if (goi === 2) dung.yeuCau = true; return phanHoi(jpeg()); } });
  assert.equal(st.lyDoDung, "tin-hieu");
  assert.equal(st.daTai, 2);
  assert.equal(goi, 2);
  assert.equal(st.manifest.counts.anh_moi, 2);
});

test("chotManifest: đã có manifest.json thì ném EEXIST — không sửa", async () => {
  const goc = await gocMoi();
  const dir = join(goc, "da-chot");
  await mkdir(dir);
  await writeFile(join(dir, "manifest.jsonl"), `${JSON.stringify({ list_id: 1, file: "a.jpg", sha256: "h", bytes: 3, trang_thai: "moi" })}\n`);
  const m = await chotManifest(dir);
  assert.deepEqual(m.files, [{ name: "a.jpg", sha256: "h", bytes: 3 }]);
  await assert.rejects(chotManifest(dir), { code: "EEXIST" });
  assert.equal(JSON.parse(await readFile(join(dir, "manifest.json"), "utf8")).counts.anh_moi, 1);
});

test("kiemManifest: băm khớp hết; sửa một tệp thì lệch đúng tệp ấy; thiếu tệp cũng tính lệch", async () => {
  const goc = await gocMoi();
  await chay({ dong: dong(4), goc, maLuot: "kiem", toiDa: 100, ...khongCho(), fetchFn: async (u) => phanHoi(jpeg(20 + Number(u.match(/anh-(\d)/)[1]))) });
  assert.deepEqual(await kiemManifest(join(goc, "kiem")), { tong: 4, khop: 4, lech: [] });
  await writeFile(join(goc, "kiem", "anh", "anh-1.jpg"), jpeg(99));
  await rm(join(goc, "kiem", "anh", "anh-3.jpg"));
  assert.deepEqual(await kiemManifest(join(goc, "kiem")), { tong: 4, khop: 2, lech: ["anh-1.jpg", "anh-3.jpg"] });
});

test("docChiMuc: chưa có chi mục → tập rỗng; lỗi đọc khác ENOENT thì ném", async () => {
  assert.equal((await docChiMuc("/tmp/zt-khong-ton-tai-chi-muc.jsonl")).size, 0);
  await assert.rejects(docChiMuc("/tmp", async () => { throw Object.assign(new Error("x"), { code: "EACCES" }); }), { code: "EACCES" });
});

test("chonTin: một ảnh một dòng, bỏ url hỏng và tệp đã có, đủ --so-tin; LIMIT cộng số đã có", async () => {
  const goi = [];
  const db = { query: async (sql, values) => {
    goi.push(values[0]);
    assert.match(sql, /default_transaction_read_only|--read-only|stg_chotot_ads/);
    return { rows: [
      { list_id: 1, snapshot_id: "s", url: `${URL0}a/anh-1.jpg` },
      { list_id: 2, snapshot_id: "s", url: `${URL0}a/anh-1.jpg` },              // trùng url
      { list_id: 3, snapshot_id: "s", url: `${URL0}a/da-co.jpg` },             // đã có trong kho
      { list_id: 4, snapshot_id: "s", url: `${URL0}a/trang.html` },            // không phải ảnh
      { list_id: 5, snapshot_id: "s", url: `${URL0}a/anh-5.jpg` },
      { list_id: 6, snapshot_id: "s", url: `${URL0}a/anh-6.jpg` },
    ] };
  } };
  const kq = await chonTin(db, { soTin: 2, boQua: new Set(["da-co.jpg"]) });
  assert.deepEqual(kq.map((r) => r.list_id), [1, 5]);
  assert.deepEqual(goi, [3], "LIMIT = so-tin + số tệp đã có");
  const db2 = { query: async () => ({ rows: [{ list_id: 9, snapshot_id: "s", url: `${URL0}a/anh-9.jpg` }] }) };
  assert.equal((await chonTin(db2, { soTin: 5 })).length, 1);
});

test("JITTER: một luồng nghỉ 3–6 s — chậm hơn trần 0,6–1,8 s của bộ thu S06", () => {
  assert.ok(JITTER[0] >= 1800 && JITTER[1] > JITTER[0]);
});
