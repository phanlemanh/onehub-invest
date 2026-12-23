// HT82 theo-doi-job-db-tu-len — bảng job theo dõi: hai job mới, nhận phiên launchd mới, và nhãn trong kho phải có ở bảng.
// launchctl GIẢ trong bộ nhớ, `gh` GIẢ ghi sổ, đồng hồ giả, tệp trạng thái thật trên đĩa tạm đọc lại giữa các lượt.
// Không gọi GitHub thật, không đọc launchd của máy, không chạm DB. Tên test mang tiền tố «HT82-AC-<n> » cho lệnh của evals.yaml.
// Phép so với mã trước hàng này nằm ở _acceptance/theo-doi-job-db-tu-len/rang/bang-va-ca-vh5.mjs, không ở đây (tệp này chạy ở CI mãi mãi).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import { chayLuot } from "./canh-bao-day.mjs";
import { BANG_JOB, CHUA_BAT, TIEN_TO, bamNhan } from "./lib/canh-bao/job.mjs";
import { docEntries } from "./lib/canh-bao/soat.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENTRIES = docEntries(ROOT);
const T0 = new Date("2026-12-23T00:00:00Z").getTime();
const tam = (tien) => mkdtempSync(path.join(os.tmpdir(), `ht82-${tien}-`));

// ---------------------------------------------------------------- máy launchd giả có phiên
/** Dòng cấp một như `launchctl print` của máy thu (cùng khuôn với test VH5, đã so từng chữ với 23 mục chụp). */
const lc = ({ state = "not running", runs = 0, ma = null }) =>
  [`\tstate = ${state}`, `\truns = ${runs}`, `\tlast exit code = ${ma === null ? "(never exited)" : ma}`].join("\n");

const thayNhan = (j) => (j.nhan ? { ...j, nhatKy: undefined } : { ...j, nhan: `ht82-gia-${j.ten}`, bamNhan: bamNhan(`${TIEN_TO}ht82-gia-${j.ten}`), nhatKy: undefined });
const BO_DAY = `${TIEN_TO}canh-bao-day`;

function mayPhien({ bo = [] } = {}) {
  const bang = BANG_JOB.filter((j) => !bo.includes(j.ten)).map(thayNhan);
  const chuaBat = CHUA_BAT.map(thayNhan);
  const nhan = [...BANG_JOB, ...CHUA_BAT].map(thayNhan).map((j) => TIEN_TO + j.nhan);
  const may = new Map(nhan.map((n) => [n, { runs: 0 }]));
  const o = { loiBoDay: false };
  const goiLenh = {
    lietKe: () => [...may.keys()],
    inJob: (n) => (n === BO_DAY && o.loiBoDay) || !may.has(n) ? null : lc(may.get(n)),
    thuoc: () => ({ ma: 0, ra: "Đồng bộ cloud: ổn — giả\n", loi: "" }),
  };
  return {
    bang, chuaBat, may, o, goiLenh,
    xong: (ten, ma) => may.set(TIEN_TO + ten, { runs: (may.get(TIEN_TO + ten)?.runs ?? 0) + 1, ma }),
    dangChay: (ten) => may.set(TIEN_TO + ten, { ...may.get(TIEN_TO + ten), runs: may.get(TIEN_TO + ten).runs + 1, state: "running" }),
    thoat: (ten, ma) => may.set(TIEN_TO + ten, { runs: may.get(TIEN_TO + ten).runs, ma }),
    vang: (ten) => may.delete(TIEN_TO + ten),
    nap: (ten) => may.set(TIEN_TO + ten, { runs: 0 }),
    /** Máy khởi động lại, hay đăng xuất rồi đăng nhập: launchd đếm lại từ 0 cho mọi nhãn, kể cả bộ đẩy. */
    phienMoi: () => nhan.forEach((n) => may.set(n, { runs: 0 })),
  };
}

// ---------------------------------------------------------------- hộp đầu-cuối
const GH_SH = `#!/bin/sh
D="$FAKE_GH_DIR"
case "$1 $2" in
  "repo view") echo true; exit 0 ;;
  "issue list")
    printf '['; s=''
    [ -f "$D/mo.txt" ] && while IFS= read -r k; do printf '%s{"body":"canh-bao-khoa: %s\\\\n"}' "$s" "$k"; s=','; done < "$D/mo.txt"
    printf ']'; exit 0 ;;
  api\\ repos/*/dispatches)
    p=$(cat)
    v=$(printf '%s' "$p" | sed -n 's/.*"viec":"\\([a-z]*\\)".*/\\1/p')
    k=$(printf '%s' "$p" | sed -n 's/.*"khoa":"\\([^"]*\\)".*/\\1/p')
    printf '%s %s\\n' "$v" "$k" >> "$D/gui.log"
    if [ "$v" = mo ]; then echo "$k" >> "$D/mo.txt"; fi
    if [ "$v" = dong ] && [ -f "$D/mo.txt" ]; then grep -vxF "$k" "$D/mo.txt" > "$D/mo.tam"; mv "$D/mo.tam" "$D/mo.txt"; fi
    exit 0 ;;
esac
echo "gh gia: lenh la $*" >&2; exit 9
`;

/** Bộ đẩy chạy trọn qua chayLuot; mỗi `luot()` là một lượt launchd khởi (số lượt của bộ đẩy tăng 1, đang chạy). */
function hop({ chay = chayLuot, bo } = {}) {
  const d = tam("hop");
  const gh = path.join(d, "gh");
  writeFileSync(gh, GH_SH);
  chmodSync(gh, 0o755);
  const nk = path.join(d, "goc/pipeline/logs");
  mkdirSync(nk, { recursive: true });
  const nguon = Object.fromEntries(["heartbeat", "alerts", "songState", "watchdog", "cloudSync"].map((k) => [k, path.join(nk, k)]));
  const m = mayPhien({ bo });
  const tep = path.join(d, "trang-thai.json");
  let n = 0;
  const h = { m, tep, dong: [], chay };
  h.goiTay = async () => {
    process.env.FAKE_GH_DIR = d;
    const r = await h.chay({
      goc: path.join(d, "goc"), home: path.join(d, "home"), nguon: { ...nguon, jobLogs: [] }, ghBin: gh, trangThai: tep, docAiCalls: null, entries: ENTRIES,
      bangJob: m.bang, chuaBat: m.chuaBat, thuMucLog: nk, bayGio: new Date(T0 + n++ * 5 * 60e3), goiLenh: m.goiLenh,
    });
    h.dong.push(...r.dong);
    return r;
  };
  h.luot = async (lan = 1) => {
    for (let i = 0; i < lan; i++) {
      m.dangChay("canh-bao-day");
      await h.goiTay();
      m.thoat("canh-bao-day", 0);
    }
  };
  h.dem = (viec, ten) =>
    (existsSync(path.join(d, "gui.log")) ? readFileSync(path.join(d, "gui.log"), "utf8").split("\n") : []).filter((l) => l === `${viec} job-fail:${ten}`).length;
  h.job = () => JSON.parse(readFileSync(tep, "utf8")).job;
  h.lien = (ten) => h.job().job[ten]?.lien ?? null;
  h.suaTrangThai = (f) => {
    const t = JSON.parse(readFileSync(tep, "utf8"));
    f(t.job);
    writeFileSync(tep, JSON.stringify(t));
  };
  return h;
}

/** Chép mã bộ đẩy ra thư mục tạm, thay đúng một chỗ trong xet-job.mjs hay job.mjs; trả chayLuot của bản ấy. */
async function chayDotBien(tep, cu, moi) {
  const d = tam("dot-bien");
  cpSync(path.join(ROOT, "scripts/lib"), path.join(d, "scripts/lib"), { recursive: true });
  cpSync(path.join(ROOT, "scripts/canh-bao-day"), path.join(d, "scripts/canh-bao-day"), { recursive: true });
  cpSync(path.join(ROOT, "scripts/canh-bao-day.mjs"), path.join(d, "scripts/canh-bao-day.mjs"));
  cpSync(path.join(ROOT, "pipeline/lib"), path.join(d, "pipeline/lib"), { recursive: true }); // soat.mjs đọc tier-a-guard ở đây
  const f = path.join(d, "scripts/lib/canh-bao", tep);
  const s = readFileSync(f, "utf8");
  assert.equal(s.split(cu).length, 2, `đột biến: chuỗi cần thay phải có đúng một lần trong ${tep}: ${cu}`);
  writeFileSync(f, s.replace(cu, moi));
  return (await import(pathToFileURL(path.join(d, "scripts/canh-bao-day.mjs")).href)).chayLuot;
}
const VE_PHIEN = "tt.luotDay !== null && (d.dangChay ? soLuot <= tt.luotDay : soLuot < tt.luotDay)";

// ================================================================= AC-1 hai job mới
test("HT82-AC-1 colima-tu-len: hỏng → đúng một issue, nhắc theo nhịp trong một ngày, xanh lại thì đóng; không còn dòng nhãn lạ", async () => {
  const h = hop();
  await h.luot();
  h.m.xong("colima-tu-len", 1);
  await h.luot();
  assert.deepEqual([h.dem("mo", "colima-tu-len"), h.dem("nhac", "colima-tu-len"), h.dem("dong", "colima-tu-len")], [1, 0, 0]);
  await h.luot(287);
  assert.deepEqual([h.dem("mo", "colima-tu-len"), h.dem("nhac", "colima-tu-len"), h.dem("dong", "colima-tu-len")], [1, 3, 0], "287 lượt tiếp, mỗi 6 giờ một nhắc");
  h.m.xong("colima-tu-len", 0);
  await h.luot(3);
  assert.deepEqual([h.dem("mo", "colima-tu-len"), h.dem("dong", "colima-tu-len")], [1, 1]);
  assert.equal(h.dong.filter((l) => l.includes("không ở bảng")).length, 0);
});

test("HT82-AC-1 so-luot-chay ngưỡng 2: đỏ rồi xanh → 0 issue; đỏ hai lượt → đúng 1; xanh → đóng", async () => {
  const chuoi = async (chay) => {
    const h = hop({ chay });
    await h.luot();
    h.m.xong("so-luot-chay", 1);
    await h.luot();
    h.m.xong("so-luot-chay", 0);
    await h.luot(3);
    const motDo = h.dem("mo", "so-luot-chay");
    const lienDo = []; // số issue mở thêm ngay sau lượt đỏ thứ nhất, thứ hai, thứ ba
    for (let i = 0; i < 3; i++) {
      h.m.xong("so-luot-chay", 3);
      await h.luot(3);
      lienDo.push(h.dem("mo", "so-luot-chay") - motDo);
    }
    h.m.xong("so-luot-chay", 0);
    await h.luot(3);
    return [motDo, lienDo, h.dem("dong", "so-luot-chay") - motDo];
  };
  assert.deepEqual(await chuoi(), [0, [0, 1, 1], 1]);
  const nguong3 = await chayDotBien("xet-job.mjs", "st.lien >= j.nguong ||", 'st.lien >= (j.ten === "so-luot-chay" ? 3 : j.nguong) ||');
  assert.deepEqual((await chuoi(nguong3))[1], [0, 0, 1], "chiều đỏ: ngưỡng 3 thì lượt đỏ thứ hai còn im");
  const nguong1 = await chayDotBien("xet-job.mjs", "st.lien >= j.nguong ||", 'st.lien >= (j.ten === "so-luot-chay" ? 1 : j.nguong) ||');
  assert.equal((await chuoi(nguong1))[0], 1, "chiều đỏ: ngưỡng 1 thì một lượt đỏ đã mở");
});

test("HT82-AC-1 chiều đỏ: bảng thiếu colima-tu-len → 0 issue, mỗi lượt một WARN nhãn lạ", async () => {
  const h = hop({ bo: ["colima-tu-len"] });
  await h.luot();
  h.m.xong("colima-tu-len", 1);
  await h.luot(4);
  assert.equal(h.dem("mo", "colima-tu-len"), 0);
  assert.equal(h.dong.filter((l) => l.startsWith("WARN") && l.includes("«com.oneinvest.colima-tu-len» không ở bảng")).length, 5);
});

// ================================================================= AC-2 phiên launchd mới, số lượt trùng số cũ
const TINH_HUONG = {
  "không thấy lúc đang chạy": async (h, ten, ma) => {
    h.m.xong(ten, ma);
    await h.luot();
  },
  "thấy lúc đang chạy": async (h, ten, ma) => {
    h.m.dangChay(ten);
    await h.luot();
    h.m.thoat(ten, ma);
    await h.luot();
  },
  "lượt đầu chưa thấy nhãn": async (h, ten, ma) => {
    h.m.vang(ten);
    await h.luot();
    h.m.nap(ten);
    h.m.xong(ten, ma);
    await h.luot();
  },
};
/** Phiên trước: job chạy một lượt mã `ma1`, bộ đẩy `lanTruoc` lượt. Phiên mới: một lượt mã `ma2` theo tình huống. */
async function haiPhien({ chay, ten, ma1, ma2, th = "không thấy lúc đang chạy", lanTruoc = 3 }) {
  const h = hop({ chay });
  h.m.xong(ten, ma1);
  await h.luot(lanTruoc);
  const truoc = { mo: h.dem("mo", ten) };
  h.m.phienMoi();
  await TINH_HUONG[th](h, ten, ma2);
  return { h, truoc };
}
const O_HONG = Object.keys(TINH_HUONG).flatMap((th) => ["colima-tu-len", "smoke"].map((ten) => ({ th, ten })));
/** Bốn nhóm ô của AC-2; mỗi ô trả [tên ô, số đo]. */
async function doAC2(chay) {
  const ra = {};
  for (const { th, ten } of O_HONG) {
    const { h } = await haiPhien({ chay, ten, ma1: 0, ma2: 1, th });
    await h.luot(12);
    ra[`${ten} · ${th}`] = [h.dem("mo", ten), h.lien(ten)];
  }
  const dong = await haiPhien({ chay, ten: "colima-tu-len", ma1: 1, ma2: 0 });
  await dong.h.luot(2);
  ra["đang mở, lượt mới tốt"] = [dong.truoc.mo, dong.h.dem("mo", "colima-tu-len"), dong.h.dem("dong", "colima-tu-len")];
  const giu = await haiPhien({ chay, ten: "colima-tu-len", ma1: 1, ma2: 1 });
  await giu.h.luot(2);
  ra["đang mở, lượt mới hỏng"] = [giu.h.dem("mo", "colima-tu-len"), giu.h.dem("dong", "colima-tu-len"), giu.h.lien("colima-tu-len")];
  const cs = await haiPhien({ chay, ten: "cloud-sync", ma1: 1, ma2: 1 });
  ra["ngưỡng 2, đỏ một trước một sau"] = [cs.truoc.mo, cs.h.dem("mo", "cloud-sync"), cs.h.lien("cloud-sync")];
  const bien = await haiPhien({ chay, ten: "colima-tu-len", ma1: 0, ma2: 1, lanTruoc: 1 });
  ra["biên: phiên trước bộ đẩy chạy đúng một lượt"] = [bien.h.dem("mo", "colima-tu-len")];
  return ra;
}
const MONG_AC2 = {
  "colima-tu-len · không thấy lúc đang chạy": [1, 1],
  "smoke · không thấy lúc đang chạy": [1, 1],
  "colima-tu-len · thấy lúc đang chạy": [1, 1],
  "smoke · thấy lúc đang chạy": [1, 1],
  "colima-tu-len · lượt đầu chưa thấy nhãn": [1, 1],
  "smoke · lượt đầu chưa thấy nhãn": [1, 1],
  "đang mở, lượt mới tốt": [1, 1, 1],
  "đang mở, lượt mới hỏng": [1, 0, 2],
  "ngưỡng 2, đỏ một trước một sau": [0, 1, 2],
  "biên: phiên trước bộ đẩy chạy đúng một lượt": [1],
};
const oLech = (do_, mong) => Object.keys(mong).filter((o) => JSON.stringify(do_[o]) !== JSON.stringify(mong[o]));

test("HT82-AC-2 phiên mới, số lượt trùng số cũ: 6 ô hỏng, 2 ô issue đang mở, ngưỡng 2, ô biên", async () => {
  assert.deepEqual(await doAC2(), MONG_AC2);
});

test("HT82-AC-2 chiều đỏ: bỏ phần nhận phiên mới → các ô số lượt trùng im lặng, hai ô thấy đang chạy vẫn mở", async () => {
  const do_ = await doAC2(await chayDotBien("xet-job.mjs", VE_PHIEN, "false"));
  assert.deepEqual(oLech(do_, MONG_AC2), Object.keys(MONG_AC2).filter((o) => !o.includes("· thấy lúc")));
  for (const o of O_HONG.filter((x) => x.th !== "thấy lúc đang chạy")) assert.equal(do_[`${o.ten} · ${o.th}`][0], 0, `${o.ten} · ${o.th}: im lặng`);
  assert.equal(do_["đang mở, lượt mới tốt"][2], 0, "issue treo, không đóng");
});

test("HT82-AC-2 chiều đỏ: <= thành < → chỉ ô biên đỏ", async () => {
  const do_ = await doAC2(await chayDotBien("xet-job.mjs", VE_PHIEN, VE_PHIEN.replace("soLuot <= ", "soLuot < ")));
  assert.deepEqual(oLech(do_, MONG_AC2), ["biên: phiên trước bộ đẩy chạy đúng một lượt"]);
});

// ================================================================= AC-3 không báo nhầm
/** Job ngưỡng 2 đang đỏ một lượt — đếm lại nhầm một lần là mở issue ngay. */
async function dangDo(chay) {
  const h = hop({ chay });
  await h.luot();
  h.m.xong("cloud-sync", 1);
  await h.luot();
  return h;
}
const CA_GIU = {
  "cùng phiên, không lượt mới": async (h) => h.luot(12),
  "trạng thái chưa có mốc": async (h) => {
    h.suaTrangThai((j) => delete j.luotDay);
    await h.luot(3);
  },
  "không đọc được số lượt của bộ đẩy": async (h) => {
    h.m.o.loiBoDay = true;
    await h.luot(3);
  },
  "gõ tay bộ đẩy": async (h) => {
    for (let i = 0; i < 3; i++) await h.goiTay();
    await h.luot(2);
  },
};
async function doGiu(chay) {
  const ra = {};
  for (const [ten, ca] of Object.entries(CA_GIU)) {
    const h = await dangDo(chay);
    await ca(h);
    ra[ten] = [h.dem("mo", "cloud-sync"), h.lien("cloud-sync")];
  }
  return ra;
}
const MONG_GIU = Object.fromEntries(Object.keys(CA_GIU).map((k) => [k, [0, 1]]));

// Ca này chạy cả trên mã trước hàng (rang/bang-va-ca-vh5.mjs): chỉ nhìn số việc và chuỗi đỏ, không nhìn mốc.
test("HT82-AC-3 bốn ca không phải phiên mới: 0 issue, chuỗi đỏ giữ đúng 1", async () => {
  assert.deepEqual(await doGiu(), MONG_GIU);
});

test("HT82-AC-3 phiên mới: job chạy tốt → 0 issue; đang đỏ mà chưa có lượt mới → giữ 1; thêm đúng một lượt đỏ → mở", async () => {
  const tot = await haiPhien({ ten: "smoke", ma1: 0, ma2: 0 });
  await tot.h.luot(3);
  assert.deepEqual([tot.h.dem("mo", "smoke"), tot.h.lien("smoke")], [0, 0]);
  const h = await dangDo();
  h.m.phienMoi();
  await h.luot(4);
  assert.deepEqual([h.dem("mo", "cloud-sync"), h.lien("cloud-sync")], [0, 1]);
  h.m.xong("cloud-sync", 1);
  await h.luot(2);
  assert.deepEqual([h.dem("mo", "cloud-sync"), h.lien("cloud-sync")], [1, 2], "đối chứng dương");
});

// Lượt đầu của phiên mới không so được mốc thì không được đếm job rồi để lượt sau đếm lại (S4 vòng 1).
const LUOT_DAU = {
  "không đọc được số lượt của bộ đẩy": async (h) => {
    h.m.o.loiBoDay = true;
    await h.luot(2);
    h.m.o.loiBoDay = false;
  },
  "nhãn bộ đẩy chưa nạp": async (h) => {
    h.m.vang("canh-bao-day");
    await h.goiTay();
    h.m.nap("canh-bao-day");
  },
  "người gõ tay trước lượt launchd": async (h) => h.goiTay(),
};
/** Phiên trước `truoc` lượt tốt; phiên mới `sau` lượt, lượt cuối hỏng; lượt đầu của bộ đẩy theo LUOT_DAU, rồi sáu lượt launchd thường. */
async function doLuotDau(chay) {
  const ra = {};
  for (const [dau, ca] of Object.entries(LUOT_DAU)) {
    for (const [ten, mong] of [["cloud-sync", [0, 1]], ["colima-tu-len", [1, 1]]]) {
      for (const [truoc, sau] of [[3, 1], [1, 1], [1, 2]]) {
        const h = hop({ chay });
        for (let i = 0; i < truoc; i++) h.m.xong(ten, 0);
        await h.luot(4);
        h.m.phienMoi();
        for (let i = 0; i < sau; i++) h.m.xong(ten, 1);
        await ca(h);
        await h.luot(6);
        ra[`${dau} · ${ten} · ${truoc} → ${sau}`] = [[h.dem("mo", ten), h.lien(ten)], mong];
      }
    }
  }
  return ra;
}
const lechLuotDau = (r) => Object.keys(r).filter((o) => JSON.stringify(r[o][0]) !== JSON.stringify(r[o][1]));

test("HT82-AC-3 lượt đầu của phiên mới không so được mốc: 18 ô, một lượt hỏng đếm đúng một lần; chiều đỏ từng lối", async () => {
  const r = await doLuotDau();
  assert.equal(Object.keys(r).length, 18);
  assert.deepEqual(lechLuotDau(r), []);
  const mu = lechLuotDau(await doLuotDau(await chayDotBien("xet-job.mjs", "if (ds === null || moPhien) {", "if (ds === null) {")));
  assert.ok(mu.length > 0 && mu.every((o) => !o.startsWith("người gõ tay")), `vẫn đếm job khi mù thì phải bắt: ${mu}`);
  assert.ok(mu.includes("không đọc được số lượt của bộ đẩy · cloud-sync · 3 → 1"), "đúng ca S4 vòng 1 nêu");
  const tay = lechLuotDau(await doLuotDau(await chayDotBien("xet-job.mjs", VE_PHIEN, "tt.luotDay !== null && d.dangChay && soLuot <= tt.luotDay")));
  assert.ok(tay.includes("người gõ tay trước lượt launchd · cloud-sync · 3 → 1") && tay.every((o) => o.startsWith("người gõ tay")), `gõ tay không nhận phiên mới thì phải bắt: ${tay}`);
});

// HT82_MA_CU: đường tới canh-bao-day.mjs của mã trước hàng này (rang/bang-va-ca-vh5.mjs đặt) — khi ấy chính mã cũ ghi tệp trạng thái.
test("HT82-AC-3 trạng thái của mã cũ: ngay lượt sau có mốc; đọc lỗi thì một WARN mỗi lượt, mốc cũ giữ nguyên", async () => {
  const maCu = process.env.HT82_MA_CU;
  const h = await dangDo(maCu ? (await import(pathToFileURL(maCu).href)).chayLuot : undefined);
  if (maCu) {
    assert.equal("luotDay" in h.job(), false, "mã cũ không ghi mốc");
    h.chay = chayLuot;
  } else {
    assert.equal(h.job().luotDay, 2, "hai lượt launchd");
    h.suaTrangThai((j) => delete j.luotDay);
  }
  await h.luot();
  assert.deepEqual([h.dem("mo", "cloud-sync"), h.lien("cloud-sync")], [0, 1], "lượt đầu sau khi nâng không đếm lại");
  assert.equal(h.job().luotDay, 3);
  await h.goiTay();
  assert.equal(h.job().luotDay, 3, "gõ tay không ghi mốc");
  h.m.o.loiBoDay = true;
  await h.luot(2);
  assert.equal(h.job().luotDay, 3);
  assert.equal(h.dong.filter((l) => l === "WARN canh-bao: không đọc được số lượt của bộ đẩy — bỏ qua mọi job lượt này, lượt sau xét lại").length, 2);
});

test("HT82-AC-3 chiều đỏ: gõ tay mà so như lượt launchd → ca gõ tay đếm lại; thiếu mốc mà coi như phiên mới → ca chưa có mốc đếm lại", async () => {
  const boDangChay = await doGiu(await chayDotBien("xet-job.mjs", "d.dangChay ? soLuot <= tt.luotDay : soLuot < tt.luotDay", "soLuot <= tt.luotDay"));
  assert.deepEqual(oLech(boDangChay, MONG_GIU), ["gõ tay bộ đẩy"]);
  assert.equal(boDangChay["gõ tay bộ đẩy"][0], 1, "mở nhầm một issue");
  const thieuMoc = await doGiu(await chayDotBien("xet-job.mjs", VE_PHIEN, "tt.luotDay === null || soLuot < tt.luotDay"));
  assert.ok(oLech(thieuMoc, MONG_GIU).includes("trạng thái chưa có mốc"));
});

// ================================================================= AC-4 nhãn trong kho phải có ở bảng
/** Nhãn có trong kho mà cố ý không theo dõi. Mỗi dòng phải còn được kho nêu và không nằm ở bảng nào. */
const MIEN = [{ nhan: "backup", lyDo: "bản sao lưu tuần từ 19/10, chỉ có mẫu và bộ cài, chưa cài trên máy thu; ba job sao-luu-ssd* đang làm việc ấy" }];
const RE_NHAN = /com\.oneinvest\.([a-z0-9-]*[a-z0-9])/g;
const LA_MA = /\.(?:sh|mjs|cjs|js|ts|py)$/;
const LA_NGOAI = /(?:^|\/)(?:_acceptance|docs|tests?|node_modules)\/|\.(?:i?test)\.[a-z]+$/;

/** Nhãn → tệp nêu nó: khoá Label của mọi plist, và mọi chuỗi com.oneinvest.* trong mã có dựng LaunchAgent. */
function quetNhan(goc, ds) {
  const ra = { plist: new Map(), boCai: new Map(), soPlist: 0, soBoCai: 0 };
  const them = (m, n, f) => m.set(n, [...new Set([...(m.get(n) ?? []), f])]);
  for (const f of ds) {
    if (LA_NGOAI.test(f)) continue;
    if (f.endsWith(".plist")) {
      ra.soPlist++;
      const m = readFileSync(path.join(goc, f), "utf8").match(/<key>Label<\/key>\s*<string>com\.oneinvest\.([^<]+)<\/string>/);
      if (m) them(ra.plist, m[1], f);
    } else if (LA_MA.test(f)) {
      const s = readFileSync(path.join(goc, f), "utf8");
      if (!/LaunchAgents|<key>Label/.test(s)) continue;
      ra.soBoCai++;
      for (const m of s.matchAll(RE_NHAN)) them(ra.boCai, m[1], f);
    }
  }
  return ra;
}

/** Câu lỗi của bảng so với kho; rỗng là đạt. Chỉ in đường tệp, không in nhãn: nhãn có thể mang tên nguồn. */
function xetBang(q, { bang = BANG_JOB, chuaBat = CHUA_BAT, mien = MIEN } = {}) {
  const biet = new Set([...bang, ...chuaBat].map((j) => j.bamNhan));
  const coBang = (n) => biet.has(bamNhan(TIEN_TO + n));
  const neu = new Map([...q.plist, ...q.boCai].map(([n]) => [n, [...new Set([...(q.plist.get(n) ?? []), ...(q.boCai.get(n) ?? [])])]]));
  const loi = [];
  for (const [n, tep] of neu) if (!coBang(n) && !mien.some((x) => x.nhan === n)) loi.push(`nhãn chưa xếp bảng ở ${tep.sort().join(", ")}`);
  for (const x of mien) {
    if (!x.lyDo?.trim()) loi.push(`miễn «${x.nhan}» thiếu lý do`);
    if (coBang(x.nhan)) loi.push(`miễn «${x.nhan}» thừa: đã có ở bảng`);
    if (!neu.has(x.nhan)) loi.push(`miễn «${x.nhan}» thừa: kho không còn nêu`);
  }
  return loi;
}
const tepKho = () => execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 }).split("\0").filter((f) => f && existsSync(path.join(ROOT, f)));

test("HT82-AC-4 mọi nhãn launchd mà kho nêu đều đã xếp bảng hoặc được miễn có lý do; thiếu dòng nào thì đỏ ở đúng tệp ấy", () => {
  const q = quetNhan(ROOT, tepKho());
  console.log(`plist: ${q.soPlist} tệp, ${q.plist.size} nhãn · bộ cài: ${q.soBoCai} tệp, ${q.boCai.size} nhãn`);
  assert.ok(q.plist.size >= 16 && q.boCai.size >= 8, "sàn chống quét rỗng");
  assert.deepEqual(xetBang(q), [], "thêm job vào scripts/lib/canh-bao/job.mjs, bảng viết tay ở canh-bao-job.test.mjs và docs/ops/canh-bao-day.md");
  const bo = (ten) => xetBang(q, { bang: BANG_JOB.filter((j) => j.ten !== ten) });
  assert.deepEqual(bo("colima-tu-len"), ["nhãn chưa xếp bảng ở scripts/colima-tu-len/cai.sh"]);
  assert.deepEqual(bo("so-luot-chay"), ["nhãn chưa xếp bảng ở pipeline/so-luot-chay/com.oneinvest.so-luot-chay.plist"]);
  assert.deepEqual(xetBang(q, { mien: [...MIEN, { nhan: "khong-co-that", lyDo: "x" }] }), ["miễn «khong-co-that» thừa: kho không còn nêu"]);
  assert.deepEqual(xetBang(q, { mien: [...MIEN, { nhan: "cloud-sync", lyDo: "x" }] }), ["miễn «cloud-sync» thừa: đã có ở bảng"]);
  assert.deepEqual(xetBang(q, { mien: [{ ...MIEN[0], lyDo: " " }] }), ["miễn «backup» thiếu lý do"]);
});

test("HT82-AC-4 cây tạm: plist mới, bộ cài mới có nhãn lạ thì đỏ; nhãn lạ trong test, docs, hay mã không dựng LaunchAgent thì không", () => {
  const d = tam("quet");
  const ghi = (f, s) => {
    mkdirSync(path.dirname(path.join(d, f)), { recursive: true });
    writeFileSync(path.join(d, f), s);
    return f;
  };
  const xetTep = (...ds) => xetBang(quetNhan(d, ds), { mien: [] });
  const plist = "<dict>\n  <key>Label</key>\n  <string>com.oneinvest.job-la</string>\n</dict>";
  const sh = 'NHAN="com.oneinvest.job-la"\ncp x ~/Library/LaunchAgents/\n';
  assert.deepEqual(xetTep(ghi("a/job-la.plist", plist)), ["nhãn chưa xếp bảng ở a/job-la.plist"]);
  assert.deepEqual(xetTep(ghi("a/cai.sh", sh)), ["nhãn chưa xếp bảng ở a/cai.sh"]);
  assert.deepEqual(xetTep(ghi("scripts/x.test.mjs", sh), ghi("docs/x.sh", sh), ghi("_acceptance/a/x.plist", plist), ghi("a/doc.mjs", 'const n = "com.oneinvest.job-la";')), []);
});
