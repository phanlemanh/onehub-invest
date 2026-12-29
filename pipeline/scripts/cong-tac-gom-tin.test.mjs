// GT17 bat-doi-gia-cung-can: lệnh bật, tắt hai công tắc gom tin S03 có kiểm điều kiện (thuần, không DB).
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { HO_SO_CAN_KY, congTacGoTay, thieuDeBat, doiCongTac } from "../lib/gom-tin-cong-tac.mjs";
import { banSaoMoDun } from "../tests/fixtures/ban-sao-mo-dun.mjs";

const DU = Object.freeze({ hoSoThieu: [], co176: true, gom: "bat", doiGia: "tat", dangNap: false, cayChinh: true });
const [GT17, PL20, GT8] = HO_SO_CAN_KY;
const O = [
  ["doi-gia", {}, []],
  ["doi-gia", { gom: "tat" }, ["gt5-chua-bat"]],
  ["doi-gia", { co176: false }, ["chua-ap-176"]],
  ["doi-gia", { hoSoThieu: [GT17] }, ["ho-so-chua-ky"]],
  ["doi-gia", { dangNap: true }, ["dang-nap"]],
  ["doi-gia", { cayChinh: false }, ["cay-khong-chinh"]],
  ["hai-tang", { gom: "tat", cayChinh: false }, ["cay-khong-chinh"]],
  ["doi-gia", { gom: "tat", co176: false, hoSoThieu: [GT17], dangNap: true }, ["ho-so-chua-ky", "gt5-chua-bat", "chua-ap-176", "dang-nap"]],
  ["hai-tang", { gom: "tat" }, []],
  ["hai-tang", { gom: "tat", co176: false }, []],
  ["hai-tang", { gom: "tat", hoSoThieu: [GT17] }, ["ho-so-chua-ky"]],
  ["hai-tang", { gom: "tat", hoSoThieu: [PL20] }, ["ho-so-chua-ky"]],
  ["hai-tang", { gom: "tat", hoSoThieu: [GT8, PL20] }, ["ho-so-chua-ky", "ho-so-chua-ky"]],
  ["hai-tang", { gom: "tat", dangNap: true }, ["dang-nap"]],
  ["hai-tang", { gom: "tat", doiGia: "bat" }, ["doi-gia-dang-bat"]],
];
const tenO = ([ct, lech, mong]) => `${ct}: ${JSON.stringify(lech)} → ${mong.length ? mong.join(", ") : "đủ"}`;
const oDk = (ham, [ct, lech, mong]) => assert.deepEqual(ham(ct, { ...DU, ...lech }).map((x) => x.ma), mong);
for (const o of O) test(`GT17 điều kiện bật ${tenO(o)}`, () => oDk(thieuDeBat, o));

// Ba hồ sơ viết tay ở đây, không lấy từ hằng của mã đang chấm: rút bớt hằng thì đỏ.
const BA_HO_SO = ["bat-doi-gia-cung-can", "ghep-tin-vao-danh-muc", "ro-quang-cao-ngoai-so-tin"];
test("GT17-AC-7 hồ sơ phải ký là đúng ba hồ sơ GT17, PL20, GT8", () => assert.deepEqual([...HO_SO_CAN_KY].sort(), BA_HO_SO));

// Chiều đỏ: bỏ từng điều kiện trong bản sao thì đỏ đúng các ô có điều kiện ấy, không ô nào khác.
const LIB = new URL("../lib/gom-tin-cong-tac.mjs", import.meta.url);
for (const [ma, cu, moi] of [
  ["ho-so-chua-ky", "const ra = tt.hoSoThieu.map(", "const ra = [].map("],
  ["cay-khong-chinh", 'if (!tt.cayChinh) them("cay-khong-chinh");', ""],
  ["gt5-chua-bat", 'if (tt.gom !== "bat") them("gt5-chua-bat");', ""],
  ["chua-ap-176", 'if (!tt.co176) them("chua-ap-176");', ""],
  ["doi-gia-dang-bat", 'else if (tt.doiGia === "bat") them("doi-gia-dang-bat");', ""],
  ["dang-nap", 'if (tt.dangNap) them("dang-nap");', ""],
]) {
  test(`GT17-AC-7 chiều đỏ: bỏ điều kiện ${ma} thì đỏ đúng ca của nó`, async () => {
    const m = await banSaoMoDun(LIB, cu, moi);
    const mong = O.filter(([, , x]) => x.includes(ma)).map(tenO);
    assert.ok(mong.length > 0, `không ô nào đo điều kiện ${ma}`);
    assert.deepEqual(O.filter((o) => { try { oDk(m.thieuDeBat, o); return false; } catch { return true; } }).map(tenO), mong);
  });
}

/** Client giả: ghi mọi câu, trả trạng thái khai. */
const gia = (tt) => {
  const cau = [];
  return { cau, query: async (sql, p) => {
    cau.push([sql, p]);
    if (sql.includes("pg_try_advisory")) return { rows: [{ duoc: !tt.dangNap, db: tt.db ?? "oneinvest" }] };
    if (sql.includes("DISTINCT ON")) return { rows: tt.dong ?? [] };
    if (sql.includes("to_regclass")) return { rows: [{ co: true }] };
    if (sql.includes("information_schema")) return { rows: [{ co: tt.co176 }] };
    if (sql.includes("INSERT INTO ops_audit")) return { rows: [{ id: "9" }] };
    if (sql.includes("gom-tin:hai-tang")) return { rows: tt.gom === "bat" ? [{ id: 1, detail: { bat: true } }] : [] };
    if (sql.includes("gom-tin:doi-gia")) return { rows: tt.doiGia === "bat" ? [{ id: 2, detail: { bat: true } }] : [] };
    return { rows: [] };
  } };
};
const dongGhi = (c) => c.cau.filter(([s]) => s.includes("INSERT INTO ops_audit"));

test("GT17 thiếu điều kiện thì không ghi dòng nào", async () => {
  const c = gia({ ...DU, co176: false });
  const kq = await doiCongTac(c, { congTac: "doi-gia", bat: true, lyDo: "thử", hoSoThieu: [], cayChinh: true });
  assert.deepEqual([kq.id, kq.thieu.map((x) => x.ma), dongGhi(c).length], [null, ["chua-ap-176"], 0]);
});
test("GT17 đủ điều kiện thì ghi đúng một dòng, mang trạng thái lúc bật", async () => {
  const c = gia(DU);
  const kq = await doiCongTac(c, { congTac: "doi-gia", bat: true, lyDo: "thử", hoSoThieu: [], cayChinh: true });
  assert.equal(kq.id, "9");
  assert.equal(dongGhi(c).length, 1);
  const [, [, action, detail]] = dongGhi(c)[0];
  assert.equal(action, "gom-tin:doi-gia");
  assert.deepEqual(JSON.parse(detail), { bat: true, ly_do: "thử", dieu_kien: { gom: "bat", doiGia: "tat", co176: true, hoSoThieu: [], dangNap: false, cayChinh: true } });
});
test("GT17 tắt không cần điều kiện nào", async () => {
  const c = gia({ ...DU, co176: false, gom: "tat", doiGia: "bat", dangNap: true });
  const kq = await doiCongTac(c, { congTac: "doi-gia", bat: false, lyDo: "lùi", hoSoThieu: [GT17], cayChinh: false });
  assert.deepEqual([kq.id, dongGhi(c).length], ["9", 1]);
});

test("GT17 đang có lượt nạp thì không bật, không ghi dòng nào", async () => {
  const c = gia({ ...DU, dangNap: true });
  const kq = await doiCongTac(c, { congTac: "doi-gia", bat: true, lyDo: "thử", hoSoThieu: [], cayChinh: true });
  assert.deepEqual([kq.id, kq.thieu.map((x) => x.ma), dongGhi(c).length], [null, ["dang-nap"], 0]);
});
test("GT17 cảnh báo đúng dòng bật gõ tay; dòng do lệnh ghi và dòng tắt thì không", async () => {
  const dong = (action, id, actor, bat) => ({ action, id, actor, detail: { bat } });
  const c = gia({ ...DU, dong: [dong("gom-tin:hai-tang", "7", "ai-do", true), dong("gom-tin:doi-gia", "8", "cong-tac-gom-tin", true)] });
  assert.deepEqual(await congTacGoTay(c), [{ action: "gom-tin:hai-tang", id: "7" }]);
  assert.deepEqual(await congTacGoTay(gia({ ...DU, dong: [dong("gom-tin:hai-tang", "9", "ai-do", false)] })), []);
});

test("GT17 điều kiện checkout chính chỉ áp ở DB thật oneinvest, không áp ở DB thử", async () => {
  const goi = (db) => doiCongTac(gia({ ...DU, db }), { congTac: "doi-gia", bat: true, lyDo: "thử", hoSoThieu: [], cayChinh: false });
  assert.deepEqual((await goi("oneinvest")).thieu.map((x) => x.ma), ["cay-khong-chinh"]);
  assert.deepEqual((await goi("oneinvest_gt6_x")).thieu, []);
});

const LENH = fileURLToPath(new URL("../cong-tac-gom-tin.mjs", import.meta.url));
for (const [ten, co] of [
  ["công tắc lạ", ["gia-tot", "bat", "--ly-do", "x"]],
  ["trạng thái lạ", ["doi-gia", "on", "--ly-do", "x"]],
  ["thiếu lý do", ["doi-gia", "bat"]],
  ["lý do rỗng", ["doi-gia", "bat", "--ly-do", "--thu"]],
  ["cờ lạ --dry-run", ["hai-tang", "bat", "--ly-do", "x", "--dry-run"]],
  ["--thu gõ sai", ["hai-tang", "bat", "--ly-do", "x", "--thử"]],
  ["tham số thừa", ["hai-tang", "bat", "doi-gia", "--ly-do", "x"]],
  ["lý do không có nháy", ["hai-tang", "bat", "--ly-do", "chặng", "một"]],
  ["lý do khai hai lần", ["hai-tang", "bat", "--ly-do", "x", "--ly-do", "y"]],
]) {
  test(`GT17 cờ sai (${ten}) → thoát 2 trước khi mở DB`, () => {
    const r = spawnSync(process.execPath, [LENH, ...co], { encoding: "utf8", env: { ...process.env, DATABASE_URL: "postgres://x:x@localhost:1/x" } });
    assert.equal(r.status, 2, r.stderr);
  });
}

// ---- Lệnh thật trong kho git dựng riêng: ba vế của «checkout chính» và ba hồ sơ đọc từ đĩa. Chỉ `pg` là giả (tên DB oneinvest, ops_audit rỗng). ----
const PG_GIA = `export default { Client: class {
  async connect() {} async end() {}
  async query(sql) {
    if (sql.includes("pg_try_advisory")) return { rows: [{ duoc: true, db: "oneinvest" }] };
    if (sql.includes("INSERT INTO ops_audit")) { console.log("GHI"); return { rows: [{ id: "9" }] }; }
    if (sql.includes("to_regclass") || sql.includes("information_schema")) return { rows: [{ co: true }] };
    if (sql.includes("gom-tin:hai-tang") && process.argv.includes("doi-gia")) return { rows: [{ id: "1", detail: { bat: true } }] };
    return { rows: [] };
  }
} };`;
/** Biến GIT_* của tiến trình gọi (hook git) sẽ hướng git sang kho khác: bỏ hết. */
const MOI_TRUONG = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
/** Tắt bảo trì nền: từ git 2.54, commit có thể đóng gói lại kho ở tiến trình tách rời, còn ghi vào .git lúc test xoá kho (ENOTEMPTY). */
const TAT_BAO_TRI = ["-c", "maintenance.auto=false", "-c", "gc.auto=0"];
const git = (cay, ...a) => {
  const r = spawnSync("git", ["-C", cay, "-c", "user.name=t", "-c", "user.email=t@t", "-c", "core.hooksPath=/dev/null", "-c", "commit.gpgsign=false", ...TAT_BAO_TRI, ...a], { encoding: "utf8", env: MOI_TRUONG });
  assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
};
/** Kho dựng riêng: mã công tắc của cây đang chấm, ba hồ sơ đã ký, origin/main = HEAD. `dot` = [tệp, cũ, mới] là bản đột biến. */
function khoRieng(t, dot) {
  const goc = realpathSync(mkdtempSync(join(tmpdir(), "gt17-cay-"))), cay = join(goc, "chinh");
  t.after(() => rmSync(goc, { recursive: true, force: true }));
  mkdirSync(join(goc, "node_modules/pg"), { recursive: true });
  writeFileSync(join(goc, "node_modules/pg/package.json"), '{"name":"pg","type":"module","main":"index.js"}');
  writeFileSync(join(goc, "node_modules/pg/index.js"), PG_GIA);
  mkdirSync(join(cay, "pipeline"), { recursive: true });
  cpSync(LENH, join(cay, "pipeline/cong-tac-gom-tin.mjs"));
  cpSync(fileURLToPath(new URL("../lib", import.meta.url)), join(cay, "pipeline/lib"), { recursive: true, filter: (x) => !x.includes(".dotbien-") });
  cpSync(fileURLToPath(new URL("../../db/migrations", import.meta.url)), join(cay, "db/migrations"), { recursive: true }); // lib đọc 079 lúc nạp
  for (const s of BA_HO_SO) ky(cay, s, "signed-off");
  if (dot) {
    const [tep, cu, moi] = dot, d = join(cay, "pipeline", tep), chu = readFileSync(d, "utf8");
    assert.equal(chu.split(cu).length, 2, `đột biến không khớp đúng một chỗ: ${cu}`);
    writeFileSync(d, chu.replace(cu, () => moi));
  }
  git(goc, "init", "-q", "-b", "main", cay);
  git(cay, "add", "-A"); git(cay, "commit", "-qm", "goc"); git(cay, "update-ref", "refs/remotes/origin/main", "HEAD");
  return cay;
}
function ky(cay, slug, status) {
  mkdirSync(join(cay, "_acceptance", slug), { recursive: true });
  writeFileSync(join(cay, "_acceptance", slug, "contract.md"), `---\nstatus: ${status}\n---\nKý xong thì đầu tệp ghi status: signed-off.\n`);
}
/** Gọi lệnh thật: [mã thoát, số dòng ghi, các dòng KHÔNG BẬT]. */
const goi = (cay, congTac) => {
  const r = spawnSync(process.execPath, [join(cay, "pipeline/cong-tac-gom-tin.mjs"), congTac, "bat", "--ly-do", "thử"], { encoding: "utf8", env: MOI_TRUONG });
  assert.notEqual(r.status, 1, `lệnh lỗi: ${r.stderr.slice(0, 600)}`);
  return [r.status, r.stdout.split("GHI").length - 1, r.stderr.split("\n").filter((x) => x.startsWith("KHÔNG BẬT"))];
};
const chan = (cay, congTac, ...mau) => {
  const [ma, ghi, loi] = goi(cay, congTac);
  assert.deepEqual([ma, ghi, loi.length], [3, 0, mau.length], `mong thoát 3, 0 dòng ghi, ${mau.length} điều kiện thiếu; thấy ${JSON.stringify([ma, ghi, loi])}`);
  mau.forEach((m, i) => assert.match(loi[i], m));
};
const BAT_DUOC = /thấy \[0,1,\[\]\]/; // bản đột biến: lệnh lẽ ra bị chặn lại bật được
const CHINH = /cay-khong-chinh/;
const LENH_TEP = "cong-tac-gom-tin.mjs", SACH = 'git("status", "--porcelain", "--", "pipeline").stdout === ""';
const VE = [
  ["worktree của checkout chính", (cay) => { git(cay, "worktree", "add", "-q", "--detach", join(cay, "../wt")); return join(cay, "../wt"); }, "thuMuc.length === 2 && thuMuc[0] === thuMuc[1]"],
  ["HEAD vượt origin/main", (cay) => { git(cay, "commit", "-q", "--allow-empty", "-m", "them"); return cay; }, 'git("merge-base", "--is-ancestor", "HEAD", "origin/main").status === 0'],
  ["pipeline/ có tệp mới chưa theo dõi", (cay) => { writeFileSync(join(cay, "pipeline/lib/dang-sua.mjs"), "\n"); return cay; }, SACH],
  ["pipeline/ có tệp đã theo dõi bị sửa", (cay) => { appendFileSync(join(cay, "pipeline/lib/gom-tin-ma.mjs"), "\n"); return cay; }, SACH],
];
const hoSoCuaO = (slug) => new RegExp(`ho-so-chua-ky: hồ sơ _acceptance/${slug} `);
const chuaKy = (cay, slug) => { ky(cay, slug, "verified"); return cay; };

for (const ct of ["hai-tang", "doi-gia"]) {
  test(`GT17-AC-7 lệnh thật ${ct}: checkout chính, đã ở origin/main, pipeline/ sạch, tệp sửa dở ngoài pipeline/ → bật, ghi một dòng`, (t) => {
    const cay = khoRieng(t); writeFileSync(join(cay, "ghi-chu.md"), "x");
    assert.deepEqual(goi(cay, ct), [0, 1, []]);
  });
  for (const [ten, dung, ve] of VE) {
    test(`GT17-AC-7 lệnh thật ${ct}: ${ten} → thoát 3, chỉ thiếu cay-khong-chinh`, (t) => chan(dung(khoRieng(t)), ct, CHINH));
    test(`GT17-AC-7 chiều đỏ ${ct}: bỏ vế của «${ten}» thì ca ấy đỏ`, (t) =>
      assert.throws(() => chan(dung(khoRieng(t, [LENH_TEP, ve, "true"])), ct, CHINH), BAT_DUOC));
  }
  for (const slug of BA_HO_SO) {
    test(`GT17-AC-7 lệnh thật ${ct}: hồ sơ ${slug} chưa ký → thoát 3, nêu đúng tên`, (t) => chan(chuaKy(khoRieng(t), slug), ct, hoSoCuaO(slug)));
    test(`GT17-AC-7 lệnh thật ${ct}: hồ sơ ${slug} không có → thoát 3, nêu đúng tên`, (t) => {
      const cay = khoRieng(t); rmSync(join(cay, "_acceptance", slug), { recursive: true }); chan(cay, ct, hoSoCuaO(slug));
    });
    test(`GT17-AC-7 chiều đỏ ${ct}: rút ${slug} khỏi danh sách phải ký thì ca ấy đỏ`, (t) =>
      assert.throws(() => chan(chuaKy(khoRieng(t, ["lib/gom-tin-cong-tac.mjs", `"${slug}"`, `"${BA_HO_SO.find((s) => s !== slug)}"`]), slug), ct, hoSoCuaO(slug)), BAT_DUOC));
  }
  test(`GT17-AC-7 lệnh thật ${ct}: thiếu cùng lúc hai hồ sơ và checkout chính → in đủ ba điều kiện`, (t) =>
    chan(VE[1][1](chuaKy(chuaKy(khoRieng(t), HO_SO_CAN_KY[0]), HO_SO_CAN_KY[2])), ct, hoSoCuaO(HO_SO_CAN_KY[0]), hoSoCuaO(HO_SO_CAN_KY[2]), CHINH));
  test(`GT17-AC-7 chiều đỏ ${ct}: lệnh không chuyển trạng thái hồ sơ, checkout chính cho ${ct} thì ca của nó đỏ`, (t) => {
    const noi = "hoSoThieu, cayChinh });";
    assert.throws(() => chan(chuaKy(khoRieng(t, [LENH_TEP, noi, `hoSoThieu: congTac === "${ct}" ? [] : hoSoThieu, cayChinh });`]), GT17), ct, hoSoCuaO(GT17)), BAT_DUOC);
    assert.throws(() => chan(VE[1][1](khoRieng(t, [LENH_TEP, noi, `hoSoThieu, cayChinh: congTac === "${ct}" || cayChinh });`])), ct, CHINH), BAT_DUOC);
  });
}
test("GT17-AC-7 chiều đỏ: nhận chữ signed-off ở thân hồ sơ là đã ký thì ca chưa ký đỏ", (t) =>
  assert.throws(() => chan(chuaKy(khoRieng(t, [LENH_TEP, "/^status:\\s*signed-off\\s*$/m", "/signed-off/"]), GT17), "hai-tang", hoSoCuaO(GT17)), BAT_DUOC));
