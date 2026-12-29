// HT93 bo-lich-s16-khoi-canh-bao: lịch thu S16 đã gỡ khỏi máy thu nên ra khỏi bảng job; chạy lại mà chưa có dòng thì nhật ký nhắc.
// Thuần: launchctl giả trong bộ nhớ, không gh, không DB. Bật lại lịch thì làm theo «Bật lại một lịch đã bỏ» ở docs/ops/canh-bao-day.md.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { BANG_JOB, CHUA_BAT, TIEN_TO, bamNhan } from "./lib/canh-bao/job.mjs";
import { xetJob } from "./lib/canh-bao/xet-job.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const S16 = "s16-thuoc-tinh";

/** Bảng job ngay trước HT93, gõ tay theo đúng thứ tự: [tên, ngưỡng, mã không tính, băm nhãn (null = tính từ tên)]. */
const TRUOC = [
  ["cloud-sync", 2, [], null],
  ["s03-nap-15phut", 3, [], null],
  ["thu-duoi-s06", 6, [], null],
  ["ops-apply", 6, [], null],
  ["s03-nap-dem", 1, [], "835624ebfae1c278846ec8df8433539db9e93bbe6bc942bc4b4a460575fd57d1"],
  ["s06-ngay", 1, [], "168bce1742a4adb5b5f6fcbb043de02bee85be8c77d94145b41cc25a6d1e27a6"],
  ["s02-ngay", 1, [], "fd666e773997209b2b3558cc92df0c424d975dd43bafcf7dd6c6550e290cda19"],
  ["smoke", 1, [], null],
  ["collector", 1, [], null],
  ["s08-danh-muc", 1, [], null],
  ["s09-danh-ba", 1, [], null],
  ["s10-bang-hang", 1, [], null],
  [S16, 1, [40], null],
  ["thu-so-s06", 1, [2], null],
  ["do-chi-tieu-thu", 1, [], null],
  ["sao-luu-ssd", 1, [], null],
  ["sao-luu-ssd-kiem", 1, [], null],
  ["sao-luu-ssd-kiem-db", 1, [], null],
  ["colima-tu-len", 1, [], null],
  ["so-luot-chay", 2, [], null],
];

/** Tên các job lệch so với bảng trước HT93 đã bỏ S16 (thêm, thiếu, khác số); đúng tập mà sai thứ tự thì trả «thứ tự». */
function lech(bang) {
  const dong = ([ten, nguong, boQua, bam]) => [ten, JSON.stringify([nguong, boQua, bam ?? bamNhan(TIEN_TO + ten)])];
  const mong = TRUOC.filter(([ten]) => ten !== S16).map(dong);
  const that = bang.map((j) => dong([j.ten, j.nguong, [...j.boQua], j.bamNhan]));
  const [m, t] = [new Map(mong), new Map(that)];
  const khac = [...new Set([...m.keys(), ...t.keys()])].filter((ten) => m.get(ten) !== t.get(ten));
  if (khac.length || that.length !== mong.length) return khac.length ? khac : ["dòng lặp"];
  return that.every(([ten], i) => ten === mong[i][0]) ? [] : ["thứ tự"];
}

test("HT93-AC-1 bảng job còn 19 dòng, không S16, 19 dòng kia giữ nguyên; chiều đỏ gọi tên job", () => {
  assert.equal(TRUOC.length, 20);
  assert.deepEqual(lech(BANG_JOB), []);
  assert.equal(BANG_JOB.length, 19);
  assert.ok(![...BANG_JOB, ...CHUA_BAT].some((j) => j.ten === S16 || j.bamNhan === bamNhan(TIEN_TO + S16)), "S16 không ở bảng nào");
  // Chiều đỏ của phép so.
  const s16 = { ten: S16, nguong: 1, boQua: [40], bamNhan: bamNhan(TIEN_TO + S16) };
  assert.deepEqual(lech([...BANG_JOB, s16]), [S16]);
  assert.deepEqual(lech(BANG_JOB.map((j) => (j.ten === "ops-apply" ? { ...j, nguong: 7 } : j))), ["ops-apply"]);
  assert.deepEqual(lech(BANG_JOB.map((j) => (j.ten === "thu-so-s06" ? { ...j, boQua: [] } : j))), ["thu-so-s06"]);
  assert.deepEqual(lech([BANG_JOB[1], BANG_JOB[0], ...BANG_JOB.slice(2)]), ["thứ tự"]);
});

// ---------------------------------------------------------------- launchctl giả
/** Nhãn mang tên nguồn chỉ có băm trong mã: thử bằng nhãn giả. Không đọc nhật ký tệp nào. */
const coNhan = (j) => ({ ...j, nhan: j.nhan ?? `ht93-gia-${j.ten}`, bamNhan: bamNhan(TIEN_TO + (j.nhan ?? `ht93-gia-${j.ten}`)), nhatKy: undefined });
const CHUA = CHUA_BAT.map(coNhan);
const BO_DAY = `${TIEN_TO}canh-bao-day`;

/**
 * Chạy một dãy lượt 5 phút; 19 job kia luôn xanh. `maS16`: S16 ở từng lượt — mã thoát của lượt vừa xong, null = máy không có lịch S16,
 * "cho" = đã nạp mà chưa chạy lượt nào. `trangThai`: tệp trạng thái có sẵn trước dãy lượt.
 */
function chay(bang, maS16, trangThai = null) {
  let luotS16 = 0;
  const ra = { nhac: [], doS16: 0, doKhac: [], biet: 0 };
  maS16.forEach((ma, i) => {
    const print = (runs, m) => `\tstate = not running\n\truns = ${runs}\n\tlast exit code = ${m}`;
    const may = new Map([...bang, ...CHUA].filter((j) => j.ten !== S16).map((j) => [TIEN_TO + j.nhan, print(i + 1, 0)]));
    may.set(BO_DAY, `\tstate = running\n\truns = ${i + 1}\n\tlast exit code = 0`);
    if (typeof ma === "number") luotS16++;
    if (ma !== null) may.set(TIEN_TO + S16, print(luotS16, ma === "cho" ? "(never exited)" : ma));
    const goiLenh = { lietKe: () => [...may.keys()], inJob: (n) => may.get(n) ?? null, thuoc: () => ({ ma: 0, ra: "Đồng bộ cloud: ổn — giả\n", loi: "" }) };
    const k = xetJob({ goiLenh, trangThai, bayGio: new Date(Date.UTC(2026, 11, 27, 1, 5 * i)), bang, chuaBat: CHUA });
    trangThai = k.trangThaiMoi;
    ra.nhac.push(...k.warn.filter((w) => w.includes("không ở bảng")));
    ra.biet += k.warn.filter((w) => w.startsWith(`canh-bao: ${S16} mã 40 — trạng thái đã biết`)).length;
    if (k.do.has(`job-fail:${S16}`)) ra.doS16++;
    ra.doKhac.push(...[...k.do.keys()].filter((x) => x !== `job-fail:${S16}`));
  });
  return ra;
}

test("HT93-AC-3 lịch chạy lại mà bảng chưa có dòng: mỗi lượt một dòng «chưa theo dõi» gọi tên lịch, không job nào đỏ", () => {
  const bang = BANG_JOB.map(coNhan);
  const co = chay(bang, [1, 1, 1]);
  const dong = `WARN canh-bao: nhãn launchd «${TIEN_TO}${S16}» không ở bảng bật hay chưa bật — chưa theo dõi`;
  assert.deepEqual(co.nhac, [dong, dong, dong]);
  assert.deepEqual([co.doS16, co.doKhac], [0, []]);
  assert.deepEqual(chay(bang, [null, null, null]).nhac, [], "đối chứng: máy không có lịch thì không dòng nào");
});

/** Dòng bảng lấy từ mục «Bật lại một lịch đã bỏ» của sổ tay — đúng dòng người vận hành sẽ chép. */
function dongSoTay(chu) {
  const muc = chu.split(/^## /m).find((m) => m.startsWith("Bật lại một lịch đã bỏ\n"));
  assert.ok(muc, "sổ tay thiếu mục «Bật lại một lịch đã bỏ»");
  const dong = muc.split("\n").find((l) => l.trim().startsWith(`{ nhan: "${S16}"`));
  assert.ok(dong, "mục «Bật lại một lịch đã bỏ» thiếu dòng của S16");
  return JSON.parse(dong.trim().replace(/,$/, "").replace(/(\w+): /g, '"$1": '));
}

test("HT93-AC-3 thêm dòng theo sổ tay: mã 1 báo đỏ, năm lượt mã 40 không báo; sổ tay thiếu mục hay thiếu dòng thì đỏ", () => {
  const chu = readFileSync(path.join(ROOT, "docs/ops/canh-bao-day.md"), "utf8");
  const dong = dongSoTay(chu);
  assert.deepEqual(dong, { nhan: S16, ten: S16, nguong: 1, boQua: [40] });
  const bang = [...BANG_JOB, dong].map(coNhan);
  const do1 = chay(bang, [1]);
  assert.deepEqual([do1.doS16, do1.doKhac, do1.nhac], [1, [], []]);
  const bo = chay(bang, [40, 40, 40, 40, 40]);
  assert.deepEqual([bo.doS16, bo.biet, bo.nhac], [0, 5, []]);
  assert.equal(chay([...BANG_JOB, { ...dong, boQua: [] }].map(coNhan), [40]).doS16, 1, "chiều đỏ: quên boQua thì mã 40 báo đỏ");
  assert.throws(() => dongSoTay(chu.replace("## Bật lại một lịch đã bỏ", "## Khác")), /thiếu mục/);
  assert.throws(() => dongSoTay(chu.replace(`{ nhan: "${S16}"`, "{ nhan: \"khac\"")), /thiếu dòng/);
});

/** Vị trí các bước của mục bật lại: nạp lịch đứng sau bước gộp dòng vào bảng, và mang lệnh kiểm số lượt đã về 0. */
function buocSoTay(chu) {
  const muc = chu.split(/^## /m).find((m) => m.startsWith("Bật lại một lịch đã bỏ\n")) ?? "";
  const buoc = muc.split(/^(?=\d+\. )/m).filter((b) => /^\d+\. /.test(b));
  const tim = (mau) => buoc.findIndex((b) => mau.test(b));
  return { gop: tim(/^\d+\. Gộp vào `main`/), nap: tim(/nạp lịch/), kiem: tim(/state\/canh-bao-day\.json.*"s16-thuoc-tinh"\]\.xong/) };
}

test("HT93-AC-3 tệp trạng thái còn số lượt cũ của lịch: nạp lịch sau khi có dòng thì lượt hỏng đầu tiên báo đỏ; sổ tay dặn đúng thứ tự ấy", () => {
  // Trạng thái trên máy thu ngày 27/12: lịch đã gỡ mà mục cũ còn nguyên, đã đếm một lượt xong.
  const cu = () => ({ job: { [S16]: { lien: 0, tu: null, ma: 0, biDung: false, tinHieu: null, deadlock: false, xong: 1 } }, luotDay: 0 });
  const chu = readFileSync(path.join(ROOT, "docs/ops/canh-bao-day.md"), "utf8");
  const bang = [...BANG_JOB, dongSoTay(chu)].map(coNhan);
  assert.equal(chay(bang, ["cho", 1], cu()).doS16, 1, "bộ đẩy thấy lịch «chưa chạy» trước thì lượt hỏng đầu báo đỏ");
  assert.equal(chay(bang, [1], cu()).doS16, 0, "chiều đỏ: lịch chạy xong trước khi bộ đẩy thấy thì lượt hỏng ấy lọt");
  const b = buocSoTay(chu);
  assert.ok(b.gop >= 0 && b.nap > b.gop && b.kiem === b.nap, `sổ tay sai thứ tự hay thiếu bước: ${JSON.stringify(b)}`);
  assert.equal(buocSoTay(chu.replaceAll("nạp lịch", "x")).nap, -1);
});
