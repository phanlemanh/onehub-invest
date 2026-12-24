// HT85-AC-5, phần tệp cấu hình (thuần, không DB): bật, tắt, xem trên thư mục nhà giả với khoá giả. Phần sổ chạy ở
// pipeline/sync-cloud-bat-lai-pg.test.mjs.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { doiTep, HAI_DONG } from "./cloud-sync-kieu.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const LENH = path.join(DIR, "cloud-sync-kieu.mjs");
const KHOA = Array.from({ length: 8 }, (_, i) => [`KHOA_GIA_${i + 1}`, `gia-tri-gia-${i + 1}-${"x".repeat(12)}`]);
const GOC = `# cấu hình thử\n${KHOA.map(([k, v]) => `${k}=${v}`).join("\n")}\n`;
const nha = [];
after(() => nha.forEach((n) => rmSync(n, { recursive: true, force: true })));

function dungNha(chu = GOC, quyen = 0o600) {
  const n = mkdtempSync(path.join(tmpdir(), "ht85-nha-"));
  nha.push(n);
  mkdirSync(path.join(n, ".oneinvest"));
  const tep = path.join(n, ".oneinvest/cloud.env");
  if (chu !== null) {
    writeFileSync(tep, chu);
    chmodSync(tep, quyen);
  }
  return { n, tep, doc: () => readFileSync(tep, "utf8"), quyen: () => (statSync(tep).mode & 0o777).toString(8), saoLuu: () => readdirSync(path.dirname(tep)).filter((f) => f.includes(".truoc-")), la: () => readdirSync(path.dirname(tep)).filter((f) => f.includes(".tam-")) };
}
const goi = (h, args, lenh = LENH) => {
  const r = spawnSync(process.execPath, [lenh, ...args], { encoding: "utf8", env: { PATH: process.env.PATH, HOME: h.n, DATABASE_URL: "postgres://x:x@127.0.0.1:1/khong_co" } });
  for (const [, v] of KHOA) assert.ok(!`${r.stdout}${r.stderr}`.includes(v), `lệnh ${args[0]} in giá trị khoá`);
  return r;
};

function kiemBatTat(lenh, chu = GOC) {
  const h = dungNha(chu);
  const a = goi(h, ["bat"], lenh);
  assert.equal(a.status, 0, a.stderr);
  assert.equal(h.quyen(), "600", "HT85-AC-5 bat đổi quyền tệp cấu hình");
  const dong = h.doc().split("\n");
  for (const [k, v] of HAI_DONG) assert.deepEqual(dong.filter((d) => d.startsWith(`${k}=`)), [`${k}=${v}`]);
  assert.equal(h.doc().split("\n").filter((d) => !HAI_DONG.some(([k]) => d.startsWith(`${k}=`))).join("\n"), chu, "HT85-AC-5 bat đổi dòng khác");
  assert.equal(h.saoLuu().length, 1);
  assert.equal((statSync(path.join(h.n, ".oneinvest", h.saoLuu()[0])).mode & 0o777).toString(8), "600");
  assert.equal(readFileSync(path.join(h.n, ".oneinvest", h.saoLuu()[0]), "utf8"), chu);
  const sau = h.doc();
  assert.equal(goi(h, ["bat"], lenh).status, 0);
  assert.equal(h.doc(), sau, "HT85-AC-5 bat lần hai đổi tệp");
  assert.equal(h.saoLuu().length, 1, "không đổi gì thì không sao lưu thêm");
  assert.equal(goi(h, ["tat"], lenh).status, 0);
  assert.equal(h.doc(), chu, "HT85-AC-5 tat không trả đúng tệp gốc");
  assert.equal(h.quyen(), "600");
  assert.deepEqual(h.la(), []);
}

test("HT85-AC-5/bat-tat: bật rồi bật lại, tắt: đúng hai dòng, mọi dòng khác trùng từng byte, quyền 600, có bản sao lưu", () => {
  kiemBatTat(LENH);
  kiemBatTat(LENH, GOC.trimEnd()); // không có xuống dòng cuối
  kiemBatTat(LENH, GOC.replaceAll("\n", "\r\n"));
});

test("HT85-AC-5/dong-cu: tệp đã có dòng kiểu tron, hay hai dòng kiểu: bật để lại đúng một dòng mỗi biến; tắt gỡ hết, không dính dòng", () => {
  for (const chu of [`${GOC}CLOUD_SYNC_KIEU=tron\n`, `CLOUD_SYNC_KIEU=tron\n${GOC}CLOUD_SYNC_KIEU=tang-dan\nCLOUD_SYNC_TRAN_GIAY=9`, `${GOC}CLOUD_SYNC_DOI_TOI_DA=5\nCLOUD_SYNC_KIEU=tron\nCUOI=1`]) {
    const h = dungNha(chu);
    assert.equal(goi(h, ["bat"]).status, 0);
    for (const [k, v] of HAI_DONG) assert.deepEqual(h.doc().split("\n").filter((d) => d.startsWith(`${k}=`)), [`${k}=${v}`]);
    assert.equal(goi(h, ["tat"]).status, 0);
    assert.equal(h.doc(), chu.split("\n").filter((d) => !/^CLOUD_SYNC_(KIEU|TRAN_GIAY)=/.test(d)).join("\n") + (/\nCLOUD_SYNC_TRAN_GIAY=9$/.test(chu) ? "\n" : ""));
  }
  // Tên biến giống đầu không bị đụng.
  assert.equal(doiTep("CLOUD_SYNC_KIEU_KHAC=1\n#CLOUD_SYNC_KIEU=tron\n", false), "CLOUD_SYNC_KIEU_KHAC=1\n#CLOUD_SYNC_KIEU=tron\n");
});

test("HT85-AC-5/tu-choi: tệp vắng, quyền khác 600, lệnh sai, thiếu cờ, không nối được DB: thoát 2, không ghi", () => {
  const vang = dungNha(null);
  for (const l of ["bat", "tat", "xem"]) assert.equal(goi(vang, [l]).status, 2);
  assert.deepEqual(readdirSync(path.join(vang.n, ".oneinvest")), []);
  const h = dungNha(GOC, 0o644);
  for (const l of ["bat", "tat", "xem"]) {
    const r = goi(h, [l]);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /phải là 600/);
  }
  const ok = dungNha();
  for (const a of [[], ["batt"], ["bat", "x"], ["mo-chan"], ["mo-chan", "--bang", "sale_offers", "--xoa", "4"], ["mo-chan", "--bang", "sale_offers", "--xoa", "4", "--ly-do", "  "],
    ["mo-chan", "--bang", "sale offers", "--xoa", "4", "--ly-do", "a"], ["mo-chan", "--bang", "a", "--xoa", "-4", "--ly-do", "a"], ["mo-chan", "--bang", "a", "--xoa", "4", "--ly-do", "a"], ["ep-tron"], ["xem"]]) {
    assert.equal(goi(ok, a).status, 2, a.join(" "));
  }
  for (const x of [h, ok]) {
    assert.equal(x.doc(), GOC);
    assert.deepEqual([x.saoLuu(), x.la()], [[], []]);
  }
});

test("HT85-AC-5 chiều đỏ: bản ghi lại cả tệp bằng quyền mặc định thì ca quyền đỏ", () => {
  let chu = readFileSync(LENH, "utf8");
  const cu = "  chmodSync(tam, 0o600);\n  renameSync(tam, tep);";
  assert.equal(chu.split(cu).length, 2);
  chu = chu.replace(cu, "  rmSync(tam);\n  rmSync(tep);\n  closeSync(openSync(tep, \"wx\", 0o644));\n  chmodSync(tep, 0o644);\n  writeSync2(tep, chu);")
    .replace('import path from "node:path";', 'import path from "node:path";\nimport { writeFileSync as writeSync2 } from "node:fs";')
    .replace(/from "(\.\.?\/[^"]+)"/g, (_, p) => `from "${pathToFileURL(path.resolve(DIR, p)).href}"`)
    .replace('new URL("../app/package.json", import.meta.url)', JSON.stringify(path.resolve(DIR, "../app/package.json")));
  const thu = mkdtempSync(path.join(tmpdir(), "ht85-dotbien-"));
  nha.push(thu);
  const ban = path.join(thu, "cloud-sync-kieu.mjs");
  writeFileSync(ban, chu);
  assert.throws(() => kiemBatTat(ban), /bat đổi quyền tệp cấu hình/);
});
