// so-luot-chay-moi-job-thuan.test.mjs — BT6 so-luot-chay-moi-job: ca KHÔNG DB (khai báo theo lịch, tìm log, gom lượt, lệnh --phu).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";

import { docLog } from "../so-luot-chay/doc.mjs";
import { ganLuot } from "../so-luot-chay/gom.mjs";
import { CHUA_IN, MUC } from "../so-luot-chay/job-theo-lich.mjs";
import { docLich, giaiTen, khopTen, logCua, tenCuoi, tenThat, tenTrongLog } from "../so-luot-chay/lich.mjs";
import { doPhu, dongPhu } from "../so-luot-chay/phu.mjs";
import { JOB_STEP_SH } from "./so-luot-chay-log-that.mjs";
import { GOC, MUC_THAT, bocBuoc, chuPlist, phanLenhSaoLuu, phanLuotNhanh, tepBocCua } from "./so-luot-chay-tep-boc.mjs";

const TMP = mkdtempSync(path.join(os.tmpdir(), "slm-thuan-"));
after(() => rmSync(TMP, { recursive: true, force: true }));
const bam = (chu) => createHash("sha256").update(chu).digest("hex");
let stt = 0;
const thuMuc = () => {
  const d = path.join(TMP, String(++stt));
  mkdirSync(d);
  return d;
};

// ---- Khai báo ----

test("danh sách thật: 24 lịch, không trùng nhãn, 18 có sổ, 6 chưa in chia 3, 3 theo làn; một lịch chạy liên tục", () => {
  const coSo = [...new Set(MUC.map((m) => m.label))];
  const nhan = [...coSo, ...CHUA_IN.map((m) => m.label)];
  assert.equal(nhan.length, 24);
  assert.equal(new Set(nhan).size, 24);
  assert.deepEqual([MUC.length, coSo.length, CHUA_IN.length], [19, 18, 6]);
  const lan = Object.groupBy(CHUA_IN, (m) => m.lane);
  assert.deepEqual(Object.fromEntries(Object.entries(lan).map(([k, v]) => [k, v.length])), { ZCode: 3, Claude: 3 });
  assert.deepEqual(CHUA_IN.filter((m) => m.running).map((m) => m.schedule), ["collector-api"]);
  for (const m of [...MUC, ...CHUA_IN]) assert.match(m.label, /^(?:com\.oneinvest\.[\w-]+|sha256:[0-9a-f]{64})$/);
  for (const m of CHUA_IN) assert.ok(m.reason.length > 0, m.schedule);
});

test("tên khớp đúng chữ hoặc đúng băm; tên gần giống không khớp; bước ghi băm chỉ đổi khi đã thấy tên thật", () => {
  const khai = `sha256:${bam("tac-vu-x")}`;
  assert.deepEqual(["tac-vu-x", "tac-vu-x-2", "tac-vu", khai].map((t) => khopTen(t, khai)), [true, false, false, false]);
  assert.deepEqual(["cloud-sync", "cloud-sync-do"].map((t) => khopTen(t, "cloud-sync")), [true, false]);
  assert.deepEqual(giaiTen(["b1", khai], ["b1", "tac-vu-x"]), ["b1", "tac-vu-x"]);
  assert.deepEqual(giaiTen(["b1", khai], ["b1"]), ["b1", khai]);
});

test("mọi mục khớp đúng log do job_step thật in; tên gần giống bị bỏ qua", () => {
  const lenh = MUC_THAT.flatMap((m) => [...m.steps.map((b) => `job_step ${m.job} ${b} true`), `job_step ${m.job}-2 ${m.steps[0]} true`]).join("\n");
  const kq = spawnSync("bash", ["-c", `. "$1"\n${lenh}`, "sinh", JOB_STEP_SH], { env: { PATH: process.env.PATH } });
  assert.equal(kq.status, 0);
  for (const m of MUC_THAT) {
    const ten = tenThat(kq.stderr, m.khai.job);
    assert.equal(ten, m.job, m.ten);
    const { rows, rejects } = docLog(kq.stderr, ten);
    assert.deepEqual(rejects, []);
    const soMucCungTen = MUC_THAT.filter((x) => x.job === m.job).flatMap((x) => x.steps).length;
    assert.equal(rows.length, soMucCungTen, m.ten);
  }
  assert.equal(tenThat(Buffer.from("JOB STEP [khac] bước a mã 0 giây 1 nhanh 0\n"), MUC_THAT[1].khai.job), null);
  assert.deepEqual(["JOB STEP [a] x\nkhác\nJOB STEP [b] y\nJOB STEP [cụt\n", "không có gì\n", "JOB STEP [a"].map((c) => tenCuoi(Buffer.from(c))), ["b", null, null]);
  assert.deepEqual(tenTrongLog(Buffer.from("x JOB STEP [a\nJOB STEP [b] c\nJOB STEP [b] d\n")), ["b"]);
});

test("đọc lịch đang cài: lấy nhãn và log; tệp nhị phân mang lỗi bằng băm, không làm hỏng tệp khác; thư mục vắng thì rỗng", () => {
  const d = thuMuc();
  writeFileSync(path.join(d, "com.oneinvest.a.plist"), chuPlist("com.oneinvest.a", "/x/a &amp; b.log"));
  writeFileSync(path.join(d, "com.oneinvest.ten-kin.plist"), Buffer.from("bplist00\u0001\u0002"));
  writeFileSync(path.join(d, "com.khac.b.plist"), chuPlist("com.khac.b", "/x/b.log"));
  writeFileSync(path.join(d, "com.oneinvest.c.plist.bak"), chuPlist("com.oneinvest.c", "/x/c.log"));
  assert.deepEqual(docLich(d), [
    { label: "com.oneinvest.a", log: "/x/a & b.log" },
    { label: null, log: null, loi: `lịch không đọc được: ${bam("com.oneinvest.ten-kin.plist").slice(0, 8)}` },
  ]);
  assert.deepEqual(docLich(path.join(d, "khong-co")), []);
});

test("log của mục: theo lịch đang cài, rồi mới tới đường khai; hai đường symlink ra cùng một tệp", () => {
  const d = thuMuc();
  mkdirSync(path.join(d, "kho"));
  writeFileSync(path.join(d, "kho/x.log"), "");
  symlinkSync(path.join(d, "kho"), path.join(d, "loi-tat"));
  const muc = { label: `sha256:${bam("com.oneinvest.x")}`, log: "logs/x.log" };
  const lich = [{ label: "com.oneinvest.x", log: path.join(d, "loi-tat/x.log") }];
  assert.equal(logCua(muc, lich, d), path.join(d, "loi-tat/x.log"));
  assert.equal(realpathSync(logCua(muc, lich, d)), realpathSync(path.join(d, "kho/x.log")));
  assert.equal(path.basename(logCua(muc, lich, d)), "x.log");
  assert.equal(logCua(muc, [], d), path.join(d, "logs/x.log"));
  assert.equal(logCua({ label: "com.oneinvest.y" }, lich, d), null);
});

// ---- Chuỗi bước khai báo so với tệp bọc ----

/** `chu`: chữ tệp bọc, đã cắt theo phần mà lịch ấy chạy. Tác vụ khác trong cùng tệp cũng là lệch. */
const NHAC = ". Thêm bước thì ghi chuỗi trước đó vào oldSteps, cùng PR";
function kiemChuoi(chu, m) {
  const goi = bocBuoc(chu);
  const lech = goi.length !== m.steps.length || goi.some(([job, buoc], i) => !khopTen(job, m.job) || !khopTen(buoc, m.steps[i]));
  if (lech) throw new Error(`SLM-AC-7 chuỗi bước lệch tệp bọc: ${m.ten ?? m.schedule}${NHAC}`);
}
const LENH_SAO_LUU = { "sao-luu-ssd": "chay", "sao-luu-ssd-kiem": "kiem", "sao-luu-ssd-kiem-db": "kiem-db" };
const phanCua = (m, chu) => {
  if (m.schedule === "s03-nap-15phut") return phanLuotNhanh(chu);
  return LENH_SAO_LUU[m.schedule] ? phanLenhSaoLuu(chu, LENH_SAO_LUU[m.schedule]) : chu;
};

test("SLM-AC-7 chuỗi bước khai của mọi mục bằng dãy bước của tệp bọc, không mục nào bị bỏ sót", () => {
  let so = 0;
  for (const m of MUC) {
    kiemChuoi(phanCua(m, tepBocCua(m).chu), m);
    so += 1;
  }
  assert.equal(so, 19);
  // Ba lịch sao lưu mỗi lịch một nhánh: mọi lời gọi của tệp phải nằm trong đúng ba nhánh ấy.
  const saoLuu = tepBocCua(MUC.find((m) => m.schedule === "sao-luu-ssd")).chu;
  assert.equal(bocBuoc(saoLuu).length, Object.values(LENH_SAO_LUU).flatMap((l) => bocBuoc(phanLenhSaoLuu(saoLuu, l))).length);
});

test("SLM-AC-7 chiều đỏ: bản sao tệp bọc thêm, bớt hay đổi chỗ một bước thì đỏ, gọi tên lịch", () => {
  for (const m of MUC) {
    const chu = phanCua(m, tepBocCua(m).chu);
    const doi = new RegExp(`SLM-AC-7 chuỗi bước lệch tệp bọc: ${m.ten ?? m.schedule}${NHAC}$`);
    const ten = MUC_THAT[MUC.indexOf(m)].job;
    for (const them of [`job_run ${ten} buoc-moi node x.mjs`, `if true; then\n  job_step ${ten} buoc-moi true\nfi`, 'job_run "$TEN" buoc-moi true', "job_run tac-vu-khac b true"]) {
      assert.throws(() => kiemChuoi(`${chu}\n${them}\n`, m), doi);
    }
    const goi = bocBuoc(chu);
    assert.throws(() => kiemChuoi(goi.slice(1).map(([j, b]) => `job_run ${j} ${b} x`).join("\n"), m), doi);
    if (goi.length > 1) assert.throws(() => kiemChuoi(goi.toReversed().map(([j, b]) => `job_run ${j} ${b} x`).join("\n"), m), doi);
    kiemChuoi(`${chu}\n# job_run ${ten} buoc-cu x\n`, m);
  }
});

// ---- Gom lượt ----

const gio = (phut) => new Date(Date.UTC(2026, 11, 23, 0, phut));
const dong = (step, bd, kt, offset = 0) => ({ step, startedAt: bd === null ? null : gio(bd), endedAt: kt === null ? null : gio(kt), offset });
const chuoi = (ds, tu = 0) => ds.map((b, i) => dong(b, tu + i, tu + i + 1, tu * 100 + i));
const gom = (moi, them) => ganLuot(moi, { cuoi: null, daCo: new Set(), ...them });
const ket = (ds) => ds.map((r) => r.endsRun);

test("SLM-AC-4 dấu kết lượt: đủ chuỗi, dạng ngắn, chuỗi cũ; các chỗ khác đều sai", () => {
  const cs = MUC_THAT.find((m) => m.schedule === "cloud-sync");
  assert.deepEqual(ket(gom(chuoi(cs.steps), cs)), cs.steps.map((_, i) => i === 10));
  assert.deepEqual(ket(gom(chuoi(["sync-cloud"]), cs)), [true]);
  assert.deepEqual(ket(gom(chuoi(["ha-bung-het-han"]), cs)), [false]);
  const s3 = MUC_THAT.find((m) => m.schedule === "s03-nap-dem");
  assert.deepEqual(ket(gom(chuoi(s3.oldSteps), s3)).at(-1), true);
});

/** Chuỗi S03 chạy trước khi có bước đẩy riêng (PL22), viết tay: lấy từ khai báo ra thì khai sai cũng khớp. */
const S03_TRUOC_DAY_RIENG = ["truoc-lan-claude", "transform-zalo", "phuong-tu-du-an", "transform-media", "refresh-bait-gap", "xep-hang-gia"];
const TRUOC_DAY_RIENG = { "s03-nap-15phut": S03_TRUOC_DAY_RIENG, "s03-nap-dem": [...S03_TRUOC_DAY_RIENG, "doc-gop-hang-ngay", "enrich-run"] };
function kiemMotDoi(lich, m) {
  if (JSON.stringify(m.oldSteps) !== JSON.stringify(TRUOC_DAY_RIENG[lich])) throw new Error(`PL22 chuỗi cũ không phải chuỗi ngay trước bước đẩy riêng: ${lich}`);
}

test("PL22 chuỗi cũ của hai lịch S03 là chuỗi chạy ngay trước bước đẩy riêng; chiều đỏ: lùi hai đời", () => {
  for (const lich of Object.keys(TRUOC_DAY_RIENG)) {
    const m = MUC_THAT.find((x) => x.schedule === lich);
    kiemMotDoi(lich, m);
    const haiDoi = { ...m, oldSteps: m.oldSteps.filter((b) => b !== "phuong-tu-du-an") };
    assert.throws(() => kiemMotDoi(lich, haiDoi), new RegExp(`PL22 chuỗi cũ không phải .*: ${lich}$`));
    // Khai lùi hai đời thì lượt đang chạy hằng ngày không khớp dạng nào: hiện «dở».
    assert.equal(ket(gom(chuoi(TRUOC_DAY_RIENG[lich]), haiDoi)).at(-1), false);
  }
  const dem = MUC_THAT.find((m) => m.schedule === "s03-nap-dem");
  assert.equal(ket(gom(chuoi(TRUOC_DAY_RIENG["s03-nap-dem"]), dem)).at(-1), true);
});

test("PL22 dấu kết lượt S03: công tắc tắt hay bật đều xong ở bước đẩy riêng; đứt trước bước ấy thì không", () => {
  const cuoi = (lich, ds) => ket(gom(chuoi(ds), { ...MUC_THAT.find((m) => m.schedule === lich), daCoBuocMoi: true })).at(-1);
  const tat = MUC_THAT.find((m) => m.schedule === "s03-nap-15phut").steps;
  const bat = [...tat.slice(0, 3), "day-rieng"];
  assert.deepEqual([tat, bat, tat.slice(0, -1), tat.slice(0, 3), tat.slice(0, 2)].map((ds) => cuoi("s03-nap-15phut", ds)), [true, true, false, false, false]);
  const model = ["doc-gop-hang-ngay", "enrich-run"];
  assert.deepEqual([[...tat, ...model], tat, [...tat, model[0]]].map((ds) => cuoi("s03-nap-dem", ds)), [true, false, false]);
});

test("ZC36 dấu kết lượt của năm lịch thu: đủ chuỗi và dạng ngắn thì xong; lượt đứt giữa chừng thì không", () => {
  const cuoi = (ten, ds) => ket(gom(chuoi(ds), MUC_THAT.find((m) => m.schedule === ten))).at(-1);
  // S02 hằng ngày: bản dựng thường đã có nên bước dựng không chạy. Chỉ có bước chọn vùng là lượt dở: bị giết lúc thu cũng để lại đúng dãy ấy.
  assert.deepEqual([["dung", "chon-vung", "thu", "transform", "do-phu"], ["chon-vung", "thu", "transform", "do-phu"], ["chon-vung"], ["dung", "chon-vung"],
    ["chon-vung", "thu"], ["dung"]].map((ds) => cuoi("s02-ngay", ds)), [true, true, false, false, false, false]);
  assert.deepEqual([cuoi("collector", ["thu-tuan"]), cuoi("smoke", ["thu-br"])], [true, true]);
  assert.deepEqual([["thu", "nap"], ["thu"]].map((ds) => cuoi("s08-danh-muc", ds)), [true, false]);
  // Nhịp S06 thu đuôi có nạp luôn đủ sáu bước; nhịp lành không nạp không in dòng nào nên không cần dạng ngắn.
  assert.deepEqual([["cat-moc", "doc-vung", "thu", "chon-nap", "nap", "transform"], ["cat-moc", "doc-vung", "thu"], ["cat-moc", "doc-vung"]]
    .map((ds) => cuoi("thu-duoi-s06", ds)), [true, false, false]);
});

test("ZC36 sổ đệm của tệp thu đuôi: đọc ra đúng sáu bước; thêm, bỏ hay đổi tên một bước trong bản sao thì dãy đọc ra đổi theo", () => {
  const { chu } = tepBocCua(MUC.find((m) => m.schedule === "thu-duoi-s06"));
  const buoc = (c) => bocBuoc(c).map(([, b]) => b);
  const dung = ["cat-moc", "doc-vung", "thu", "chon-nap", "nap", "transform"];
  assert.deepEqual(buoc(chu), dung);
  assert.deepEqual([...new Set(bocBuoc(chu).map(([j]) => j))], ["thu-duoi-s06"]);
  const doi = (tu, thanh) => {
    assert.ok(chu.includes(tu), tu);
    return buoc(chu.replaceAll(tu, thanh));
  };
  assert.deepEqual(doi("buoc cat-moc node", "node"), dung.slice(1));
  assert.deepEqual(doi("buoc_ghi chon-nap", "buoc_ghi chon-khac"), dung.with(3, "chon-khac"));
  assert.deepEqual(doi("for CITY in $CITIES; do\n", "for CITY in $CITIES; do\n  buoc moi-them true\n"), dung.toSpliced(2, 0, "moi-them"));
});

test("SLM-AC-4 chuỗi cũ chỉ tính trước lần đầu bước mới xuất hiện, trong log hay trong sổ", () => {
  const s3 = MUC_THAT.find((m) => m.schedule === "s03-nap-dem");
  const moi = [...chuoi(s3.oldSteps, 0), ...chuoi(s3.steps, 20), ...chuoi(s3.oldSteps, 40)];
  const kq = gom(moi, s3);
  const cuoiLuot = [...new Set(kq.map((r) => r.runKey))].map((k) => kq.findLast((r) => r.runKey === k).endsRun);
  assert.deepEqual(cuoiLuot, [true, true, false]);
  assert.equal(gom(chuoi(s3.oldSteps), { ...s3, daCoBuocMoi: true }).at(-1).endsRun, false);
});

test("SLM-AC-4 lượt dở trong sổ nối tiếp bằng dãy bước đọc từ sổ; lượt chết ở bước đầu rồi lượt một bước tới sau thì không được coi là xong", () => {
  const cs = MUC_THAT.find((m) => m.schedule === "cloud-sync");
  const cuoi = { runKey: "cu", stepNo: 3, endedAt: gio(3), steps: cs.steps.slice(0, 3) };
  const buocBon = { ...dong("push-ops-facts", 3, 4), boQua: [`${cs.dauKet}lượt đo khác đang chạy, bỏ trong lượt này`] };
  assert.deepEqual(gom([buocBon], { ...cs, cuoi }).map((r) => [r.runKey, r.endsRun]), [["cu", true]]);
  assert.deepEqual(gom([dong("push-ops-facts", 3, 4)], { ...cs, cuoi }).map((r) => [r.runKey, r.endsRun]), [["cu", false]]);
  assert.deepEqual(gom([buocBon], { ...cs, cuoi: { ...cuoi, steps: undefined } }).map((r) => r.endsRun), [false]);
  const gop = gom([dong("ha-bung-het-han", 0, 1), dong("sync-cloud", 15, 16)], cs);
  assert.deepEqual([new Set(gop.map((r) => r.runKey)).size, ...ket(gop)], [1, false, false]);
});

// ---- Lệnh --phu ----

/** 25 lịch giả lập: 6 có sổ (một lịch mang hai mục), 18 chưa đo, 1 chạy liên tục. Một nửa khai bằng băm như thật. */
const nhanGia = (n) => `com.oneinvest.gia-${n}`;
const khaiGia = (n) => (n % 2 ? `sha256:${bam(nhanGia(n))}` : nhanGia(n));
const MUC_GIA = [0, 1, 2, 3, 3, 4, 5].map((n) => ({ schedule: `lich-${n}`, label: khaiGia(n) }));
const CHUA_IN_GIA = Array.from({ length: 19 }, (_, i) => ({ schedule: `lich-${i + 6}`, label: khaiGia(i + 6), reason: `lý do ${i + 6}`, lane: "ZCode", ...(i === 18 && { running: true }) }));
function caiGia(d, so = 25) {
  for (let n = 0; n < so; n += 1) writeFileSync(path.join(d, `${nhanGia(n)}.plist`), chuPlist(nhanGia(n), `/x/${n}.log`));
  return d;
}

/** Bản sao bộ nạp mang danh sách khai báo giả, chạy như tiến trình thật; không đặt DATABASE_URL. */
function phuThat(lich) {
  const d = thuMuc();
  cpSync(path.join(GOC, "pipeline/so-luot-chay"), path.join(d, "so-luot-chay"), { recursive: true });
  symlinkSync(path.join(GOC, "pipeline/node_modules"), path.join(d, "node_modules"));
  writeFileSync(path.join(d, "so-luot-chay/job-theo-lich.mjs"), `export const MUC = ${JSON.stringify(MUC_GIA)};\nexport const CHUA_IN = ${JSON.stringify(CHUA_IN_GIA)};\n`);
  const kq = spawnSync(process.execPath, [path.join(d, "so-luot-chay/nap.mjs"), "--phu", "--lich", lich], { encoding: "utf8", env: { PATH: process.env.PATH, HOME: d } });
  return { ma: kq.status, ra: kq.stdout + kq.stderr };
}

test("SLM-AC-5 đủ 25 lịch: ba con số, mỗi lịch chưa đo một dòng có lý do và làn, không có 100%, thoát 0", () => {
  const { ma, ra } = phuThat(caiGia(thuMuc()));
  assert.equal(ma, 0, ra);
  const dongRa = ra.trimEnd().split("\n");
  assert.equal(dongRa[0], "sổ phủ 6 trên 25 lịch · chưa đo 18 · chạy liên tục 1");
  assert.deepEqual(dongRa.slice(1), CHUA_IN_GIA.map((m) => `${m.schedule}: ${m.reason} — ZCode`));
  assert.doesNotMatch(ra, /100\s?%/);
});

test("SLM-AC-5 chiều đỏ: lịch lạ, lịch khai mà không cài, tệp không đọc được đều thoát 1 và gọi tên; tên nguồn cấy vào nhãn lạ không lọt ra", () => {
  const KIN = "tennguongialap";
  const la = caiGia(thuMuc());
  writeFileSync(path.join(la, `com.oneinvest.${KIN}.plist`), chuPlist(`com.oneinvest.${KIN}`, `/x/${KIN}.log`));
  const a = phuThat(la);
  assert.equal(a.ma, 1);
  assert.match(a.ra, new RegExp(`^lịch lạ: ${bam(`com.oneinvest.${KIN}`).slice(0, 8)}$`, "m"));
  assert.ok(!a.ra.includes(KIN), "tên nguồn lọt ra đầu ra");
  assert.match(a.ra, /^sổ phủ 6 trên 26 lịch · /);

  const vang = caiGia(thuMuc());
  for (const n of [3, 9]) rmSync(path.join(vang, `${nhanGia(n)}.plist`));
  const b = phuThat(vang);
  assert.equal(b.ma, 1);
  assert.deepEqual(b.ra.match(/^lịch vắng: .*$/gm), ["lịch vắng: lich-3", "lịch vắng: lich-9"]);
  assert.match(b.ra, /^sổ phủ 5 trên 23 lịch · chưa đo 17 · /);

  const trung = caiGia(thuMuc());
  writeFileSync(path.join(trung, "com.oneinvest.ban-sao.plist"), chuPlist(nhanGia(3), "/x/khac.log"));
  const t = phuThat(trung);
  assert.equal(t.ma, 1);
  assert.deepEqual(t.ra.match(/^lịch trùng nhãn: .*$/gm), ["lịch trùng nhãn: lich-3"]);

  const hong = caiGia(thuMuc());
  writeFileSync(path.join(hong, `com.oneinvest.${KIN}.plist`), "bplist00");
  const c = phuThat(hong);
  assert.equal(c.ma, 1);
  assert.match(c.ra, /^lịch không đọc được: [0-9a-f]{8}$/m);
  assert.ok(!c.ra.includes(KIN));
});

test("SLM-AC-5 danh sách thật: cài đủ 24 lịch thì 18 trên 24, thoát 0", () => {
  // Nhãn băm không dựng ngược được, nên thế mỗi nhãn băm bằng một chữ và băm lại chữ ấy.
  const thay = new Map([...MUC, ...CHUA_IN].map((m, i) => [m.label, `com.oneinvest.the-${i}`]));
  const doi = (ds) => ds.map((m) => ({ ...m, label: `sha256:${bam(thay.get(m.label))}` }));
  const kq = doPhu([...thay.values()].map((label) => ({ label, log: null })), { MUC: doi(MUC), CHUA_IN: doi(CHUA_IN) });
  assert.equal(kq.ma, 0);
  const { ra, loi } = dongPhu(kq);
  assert.deepEqual([ra[0], ra.length, loi], ["sổ phủ 18 trên 24 lịch · chưa đo 5 · chạy liên tục 1", 7, []]);
  assert.ok(readFileSync(path.join(GOC, "pipeline/so-luot-chay/nap.mjs"), "utf8").includes("{ MUC, CHUA_IN }"));
});
