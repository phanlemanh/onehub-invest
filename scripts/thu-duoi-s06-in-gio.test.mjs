// thu-duoi-s06-in-gio.test.mjs — ZC36: thu đuôi S06 in giờ từng bước. Tệp riêng, không gộp vào thu-duoi-s06.test.mjs: phép đo đã ký của
// ba hồ sơ S06 và S03 chép tệp ấy sang cây khác, phá tệp bọc rồi đếm đúng số ca đỏ. Cây giả dưới đây chép từ tệp ấy.
import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const REPO = new URL("../", import.meta.url).pathname.replace(/\/$/, "");
const songKhong = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };

function moiTruong() {
  const home = mkdtempSync(join(tmpdir(), "thuduois06-"));
  const bin = join(home, "bin");
  const root = join(home, "repo"); // gốc repo giả — wrapper ROOT là thư mục cha của scripts/
  const goc = join(root, "state", "thu-duoi-s06");
  mkdirSync(bin);
  mkdirSync(join(root, "scripts"), { recursive: true });
  mkdirSync(join(root, "pipeline"), { recursive: true }); // wrapper cd vào đây cho truy vấn vùng
  mkdirSync(goc, { recursive: true });
  writeFileSync(join(root, "scripts", "thu-duoi-s06.sh"), readFileSync(join(REPO, "scripts", "thu-duoi-s06.sh")));
  mkdirSync(join(root, "scripts", "lib"), { recursive: true });
  writeFileSync(join(root, "scripts", "lib", "job-step.sh"), readFileSync(join(REPO, "scripts", "lib", "job-step.sh")));

  // SHIM node: dispatch theo chuỗi đặc trưng trong argv; mọi lời gọi ghi calls.log
  const log = join(home, "calls.log");
  const shim = `#!/bin/bash
log="${log}"
NOD=${JSON.stringify(process.execPath)}
argv="$*"
case "$argv" in
  *source_groups*)                 # truy vấn vùng (đặc trưng riêng — xếp trước, vì nó import vong-doi)
    echo "vung-query" >> "$log"
    echo "\${SHIM_CITIES-hanoi hcmc}"
    exit "\${SHIM_VUNG_RC:-0}" ;;          # ZC36: SHIM_VUNG_RC ≠ 0 → truy vấn vùng hỏng (mặc định 0 như trước)
  *vong-doi.mjs*)
    echo "vong-doi" >> "$log"
    echo "\${SHIM_VD_OUT:-}"
    exit "\${SHIM_VD_RC:-0}" ;;
  *stg_chotot_ads*|*airbnb_snapshots*)   # 2611-21: chọn-nạp — đặt TRƯỚC *"-e"* vì lời tra-stg cũng chứa -e
    city="\${@: -2:1}"; goc="\${@: -1}"   # node -e <nguồn> <city> <goc>
    case ",\${SHIM_STG_LOI_VUNG-}," in *",\${city},"*) echo "S06 tra-stg-loi giả" >&2; exit 1 ;; esac # ZC30
    moi="$(ls -1 "$goc/snapshots/$city" 2>/dev/null | sort | tail -1)"
    [ -z "$moi" ] && exit 0
    case ",\${SHIM_DA_NAP-}," in
      *",$city,"*) exit 0 ;;        # vùng này coi như đã nạp → in rỗng
    esac
    echo "$goc/snapshots/$city/$moi"
    exit 0 ;;
  "-e "*)                          # BT12: khối đổi JSON→khoá — exec node THẬT (LL 2612-15b); neo đầu "-e " tránh khớp đuôi ngẫu nhiên thư mục tạm (LL 2612-15a)
    exec "$NOD" "$@" ;;
  *quyen-thu.mjs*--don-vi-chay*)   # BT12 nấc 1: liệt đơn vị — trả MẢNG JSON đúng khuôn người đọc in
    echo "doc-vung" >> "$log"
    [ -n "\${SHIM_VUNG_OUT-}" ] && { echo "\${SHIM_VUNG_OUT}"; exit "\${SHIM_VUNG_RC:-0}"; }   # LL 2612-15b: ép chuỗi lạ cho ca JSON hỏng
    out='['; dau=1
    for v in \${SHIM_CITIES-hanoi hcmc}; do
      [ "$dau" = "0" ] && out="$out,"
      out="$out{\\"khoa\\":\\"$v\\",\\"tham_so\\":{}}"; dau=0
    done
    echo "$out]"
    exit "\${SHIM_VUNG_RC:-0}" ;;
  *quyen-thu.mjs*)                 # BT12 nấc 1: cổng quyền qua người đọc tệp — cùng hành vi, cùng nhãn
    echo "vong-doi" >> "$log"
    echo "\${SHIM_VD_OUT:-}"
    exit "\${SHIM_VD_RC:-0}" ;;
  *thu-duoi-moc.mjs*)
    echo "moc-tran-$3" >> "$log"
    exit 0 ;;
  *collect-s06-duoi.mjs*)
    city="$3"; goc="$7"          # node <tệp> --vung <city> --muc <m> --goc <goc>
    echo "collect $city" >> "$log"
    echo "$*" >> "$log.collect-argv"   # ZC27: đối số wrapper truyền bộ thu (tệp riêng — không đổi calls.log của ca cũ)
    if [ "\${SHIM_COLLECT_TREO:-0}" = "1" ]; then   # ZC27: bộ thu TREO — không bao giờ tự thoát
      echo "$$" > "$log.collect-pid"; exec sleep 3600 </dev/null >/dev/null 2>&1
    fi
    if [ "\${SHIM_COLLECT_TREO:-0}" = "2" ]; then   # ZC27: bộ thu treo VÀ lờ SIGTERM (chỉ KILL mới dừng được)
      echo "$$" > "$log.collect-pid"; exec </dev/null >/dev/null 2>&1; trap '' TERM; while :; do sleep 1; done
    fi
    [ "\${SHIM_COLLECT_CHET:-0}" = "1" ] && kill -9 $$   # ZC27: bộ thu chết giữa chừng (bị giết bằng tín hiệu)
    rc="\${SHIM_COLLECT_RC:-0}"
    # ZC30: SHIM_COLLECT_LOI_VUNG nêu vùng lỗi — khi CÓ danh sách thì vùng ngoài danh sách thành công
    case ",\${SHIM_COLLECT_LOI_VUNG-}," in
      *",\${city},"*) ;;
      *) [ "\${SHIM_COLLECT_LOI_VUNG-}" != "" ] && rc=0 ;;
    esac
    [ "$rc" -ne 0 ] && exit "$rc"
    mkdir -p "$goc/snapshots/$city/\${city}__chotot-ads__20261125T060000"
    echo x > "$goc/snapshots/$city/\${city}__chotot-ads__20261125T060000/manifest.json"
    exit 0 ;;
  *import-chotot.mjs*)
    echo "import $(basename "$2")" >> "$log"
    exit "\${SHIM_IMPORT_RC:-0}" ;;
  *transform-chotot.mjs*)                 # 0412-5: bước transform --phan-moi cuối lượt
    echo "transform $*" >> "$log"
    exit "\${SHIM_TRANSFORM_RC:-0}" ;;
  *)
    echo "shim: lời gọi lạ — $argv" >&2
    exit 70 ;;
esac
`;
  writeFileSync(join(bin, "node"), shim, { mode: 0o755 });

  // SHIM pgrep (MỞ LẠI 2611-27 lần 3): wrapper dò «lượt quét đủ đang chạy» qua pgrep —
  // nếu để pgrep thật thì kết quả test phụ thuộc tiến trình đang sống trên máy thu
  // (16/26 đỏ lúc 05:46 VN khi lượt 05:30 đang chạy). PATH của test đặt $bin TRƯỚC,
  // nên wrapper luôn gặp pgrep giả này: mặc định «không có gì chạy», chỉ nói «có»
  // khi ca yêu cầu qua PGREP_GIA_QUET_DU=1.
  const shimPgrep = `#!/bin/bash
[ "\${PGREP_GIA_QUET_DU:-0}" = "1" ] && exit 0
exit 1
`;
  writeFileSync(join(bin, "pgrep"), shimPgrep, { mode: 0o755 });

  const env = {
    PATH: `${bin}:/bin:/usr/bin`,
    HOME: home,
    DATABASE_URL: "postgres://127.0.0.1:1/khong-co", // shim không nối DB thật
    SHIM_CITIES: "hanoi hcmc",
    THU_DUOI_S06_GOC: goc,
  };
  return { home, bin, root, goc, log, env };
}

function chay(t, suaEnv = {}) {
  return spawnSync("bash", [join(t.root, "scripts", "thu-duoi-s06.sh")], {
    env: { ...t.env, ...suaEnv },
    encoding: "utf8",
    timeout: 30_000,
  });
}

function docLog(t) {
  return existsSync(t.log) ? readFileSync(t.log, "utf8").trim().split("\n").filter(Boolean) : [];
}

function dung(t) {
  rmSync(t.home, { recursive: true, force: true });
}

// — ZC36 (claudedp-2312-4): in giờ từng bước bằng dòng ghim JOB STEP (scripts/lib/job-step.sh). Bộ thu chạy nền dưới hạn
// chờ nên wrapper tự đo giây rồi gọi job_step_ghi. Dòng ghim ghi vào SỔ ĐỆM rồi in ra stderr (= log launchd) một lần ở
// lối thoát, và CHỈ in khi nhịp CÓ VIỆC: có nạp, có bước hỏng, hoặc thoát ≠ 0. Nhịp không có việc in 0 dòng.
const RE_GHIM = /^JOB STEP \[([^\]]+)\] bước (\S+) mã (\d+) giây (\d+) nhanh ([01]) luc (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z)$/;
const RE_GHIM_LOI = /^JOB FAIL \[([^\]]+)\] bước (\S+) mã (\d+)$/;
const buocGhim = (kq) => kq.stderr.split("\n").map((d) => d.match(RE_GHIM)).filter(Boolean).map((m) => ({ job: m[1], buoc: m[2], ma: Number(m[3]) }));
const dsGhim = (job, ...nhan) => nhan.map((buoc) => ({ job, buoc, ma: 0 }));
const dayBuoc = (kq) => buocGhim(kq).map((b) => `${b.buoc}:${b.ma}`);
const dongFail = (kq) => kq.stderr.split("\n").map((d) => d.match(RE_GHIM_LOI)).filter(Boolean).map((m) => `JOB FAIL [${m[1]}] bước ${m[2]} mã ${m[3]}`);
const dongJob = (kq) => kq.stderr.split("\n").filter((d) => d.startsWith("JOB "));
/** Mọi dòng «JOB » trong stderr phải là dòng ghim đúng khuôn của thư viện (không dòng lệch, không dòng cắt). */
const kiemKhuon = (kq) => {
  const lech = dongJob(kq).filter((d) => !RE_GHIM.test(d) && !RE_GHIM_LOI.test(d));
  assert.deepEqual(lech, [], `dòng JOB lệch khuôn: ${JSON.stringify(lech)}`);
};
const KHONG_CO_VIEC = "không được in dòng JOB nào";

test("ZC36 nhịp lành có nạp → sáu dòng ghim đúng thứ tự (cat-moc, doc-vung, thu, chon-nap, nap, transform) mã 0 ở stderr, thoát 0", () => {
  const t = moiTruong();
  const kq = chay(t);
  assert.equal(kq.status, 0, kq.stderr);
  assert.deepEqual(buocGhim(kq), dsGhim("thu-duoi-s06", "cat-moc", "doc-vung", "thu", "chon-nap", "nap", "transform"));
  assert.deepEqual(dongFail(kq), []);
  kiemKhuon(kq);
  assert.ok(!kq.stdout.includes("JOB "), "dòng ghim đi stderr; launchd ghi cả hai đầu ra vào cùng log");
  assert.match(kq.stdout, /nạp snapshot đuôi .*hcmc__chotot-ads__20261125T060000/, "chữ in ra cũ không đổi");
  assert.equal(existsSync(`${t.goc}.lock`), false, "vẫn dọn khoá");
  dung(t);
});

test("ZC36 bộ thu thoát 3 → dòng thu mã 3 kèm JOB FAIL, in đủ ba bước đã chạy, thoát 3 như trước", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_COLLECT_RC: 3 });
  assert.equal(kq.status, 3, kq.stderr);
  assert.deepEqual(dayBuoc(kq), ["cat-moc:0", "doc-vung:0", "thu:3"]);
  assert.deepEqual(dongFail(kq), ["JOB FAIL [thu-duoi-s06] bước thu mã 3"]);
  kiemKhuon(kq);
  assert.match(kq.stdout, /thu đuôi vùng hcmc thoát 3 — dừng vòng/, "dòng lỗi cũ vẫn in");
  dung(t);
});

test("ZC36 nạp lỗi → dòng nap mã 2 kèm JOB FAIL, transform vẫn chạy và có dòng, thoát 1 như trước", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_IMPORT_RC: 2 });
  assert.equal(kq.status, 1, kq.stderr);
  assert.deepEqual(dayBuoc(kq), ["cat-moc:0", "doc-vung:0", "thu:0", "chon-nap:0", "nap:2", "transform:0"]);
  assert.deepEqual(dongFail(kq), ["JOB FAIL [thu-duoi-s06] bước nap mã 2"]);
  kiemKhuon(kq);
  dung(t);
});

test("ZC36 transform cuối lượt lỗi → dòng transform mã 3 kèm JOB FAIL, thoát 1 như trước", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_TRANSFORM_RC: 3 });
  assert.equal(kq.status, 1, kq.stderr);
  assert.deepEqual(dayBuoc(kq), ["cat-moc:0", "doc-vung:0", "thu:0", "chon-nap:0", "nap:0", "transform:3"]);
  assert.deepEqual(dongFail(kq), ["JOB FAIL [thu-duoi-s06] bước transform mã 3"]);
  kiemKhuon(kq);
  dung(t);
});

test("ZC36 đọc vùng từ tệp quyền lỗi → dòng doc-vung mã 1 kèm JOB FAIL, thoát 1, không tới bước thu", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_VUNG_RC: 1, SHIM_CITIES: "" });
  assert.equal(kq.status, 1, kq.stderr);
  assert.deepEqual(dayBuoc(kq), ["cat-moc:0", "doc-vung:1"]);
  assert.deepEqual(dongFail(kq), ["JOB FAIL [thu-duoi-s06] bước doc-vung mã 1"]);
  assert.deepEqual(docLog(t), ["vong-doi", "moc-tran-200000", "doc-vung"], "dừng trước bước thu (nhãn bước doc-vung)");
  assert.match(kq.stdout, /đọc vùng S06 từ tệp quyền fail/);
  kiemKhuon(kq);
  dung(t);
});

// BT12 (LL 2612-15b/c): khối đổi JSON của tệp bọc chạy node thật trong ca này —
// chuỗi không phải JSON → thoát 1 fail-closed, doc-vung ghi MÃ CHUNG 1, không lời gọi bộ thu.
test("BT12 JSON vùng hỏng: người đọc in chuỗi không phải JSON → doc-vung mã 1, thoát 1, không tới bước thu", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_VUNG_OUT: "khong-phai-json" });
  assert.equal(kq.status, 1, kq.stderr);
  assert.deepEqual(dayBuoc(kq), ["cat-moc:0", "doc-vung:1"], "doc-vung ghi mã chung của hai việc");
  assert.deepEqual(dongFail(kq), ["JOB FAIL [thu-duoi-s06] bước doc-vung mã 1"]);
  assert.deepEqual(docLog(t), ["vong-doi", "moc-tran-200000", "doc-vung"], "không lời gọi bộ thu nào");
  assert.match(kq.stdout, /JSON vùng S06 từ người đọc hỏng/);
  kiemKhuon(kq);
  dung(t);
});

// BT12 (LL 2612-17, mục 2/4): danh sách hợp lệ JSON nhưng phần tử sai khuôn
// (thiếu khoa chữ) → khối đổi JSON thoát 1, không filter(Boolean) bỏ lặng.
test("BT12 phần tử sai khuôn: danh sách [{\"ma\":\"hcmc\"}] → doc-vung mã 1, thoát 1, không tới bước thu", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_VUNG_OUT: '[{"ma":"hcmc"}]' });
  assert.equal(kq.status, 1, kq.stderr);
  assert.deepEqual(dayBuoc(kq), ["cat-moc:0", "doc-vung:1"]);
  assert.deepEqual(dongFail(kq), ["JOB FAIL [thu-duoi-s06] bước doc-vung mã 1"]);
  assert.deepEqual(docLog(t), ["vong-doi", "moc-tran-200000", "doc-vung"], "bộ thu không được gọi");
  assert.match(kq.stdout, /JSON vùng S06 từ người đọc hỏng/);
  kiemKhuon(kq);
  dung(t);
});

// BT12 (LL 2612-17, mục 3/4): người đọc trả 2 (tệp quyền vắng) → tệp bọc in lý do,
// cả lượt ĐÚNG MỘT dòng chứa mã lý do (gộp stdout + stderr).
test("BT12 tệp quyền vắng: khối QT in lý do quyen-vang, đúng một dòng lý do, thoát 1", () => {
  const t = moiTruong();
  const kq = chay(t, {
    SHIM_VD_RC: 2,
    SHIM_VD_OUT: '{"code":2,"run":false,"ly_do":"quyen-vang","tuoi_giay":-1}',
  });
  assert.equal(kq.status, 1, kq.stderr);
  assert.match(kq.stdout, /vong-doi S06 lỗi — dừng \(fail-closed\): .*quyen-vang/);
  const soDong = (kq.stdout + "\n" + kq.stderr).split("\n").filter((d) => d.includes("quyen-vang")).length;
  assert.equal(soDong, 1, `đúng một dòng chứa mã lý do — có ${soDong}`);
  assert.equal(docLog(t).filter((d) => d.startsWith("collect")).length, 0, "bộ thu không được gọi");
  kiemKhuon(kq);
  dung(t);
});

test("ZC36 chọn-nạp tra stg lỗi → dòng chon-nap mã 1 kèm JOB FAIL, thoát 1, không nạp", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_STG_LOI_VUNG: "hcmc" });
  assert.equal(kq.status, 1, kq.stderr);
  assert.deepEqual(dayBuoc(kq), ["cat-moc:0", "doc-vung:0", "thu:0", "chon-nap:1"]);
  assert.deepEqual(dongFail(kq), ["JOB FAIL [thu-duoi-s06] bước chon-nap mã 1"]);
  assert.ok(!docLog(t).some((d) => d.startsWith("import")));
  kiemKhuon(kq);
  dung(t);
});

test("ZC36 thoát sớm sau khi đã nạp (ZC30) → transform khi thoát sớm cũng có dòng ghim; in đủ các bước theo thứ tự thật, thoát 5", () => {
  const t = moiTruong();
  const kq = chay(t, { THU_DUOI_S06_VUNG: "hanoi hcmc", SHIM_COLLECT_LOI_VUNG: "hcmc", SHIM_COLLECT_RC: 5 });
  assert.equal(kq.status, 5, kq.stderr);
  assert.deepEqual(dayBuoc(kq), ["cat-moc:0", "doc-vung:0", "thu:0", "chon-nap:0", "nap:0", "thu:5", "transform:0"]);
  assert.deepEqual(dongFail(kq), ["JOB FAIL [thu-duoi-s06] bước thu mã 5"]);
  kiemKhuon(kq);
  dung(t);
});

test("ZC36 quá hạn chờ bộ thu → dòng thu mã 7 kèm JOB FAIL, thoát 7, không tới chọn-nạp", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_COLLECT_TREO: "1", THU_DUOI_S06_HAN_THU_GIAY: "1" });
  assert.equal(kq.status, 7, kq.stderr);
  assert.deepEqual(dayBuoc(kq), ["cat-moc:0", "doc-vung:0", "thu:7"]);
  assert.deepEqual(dongFail(kq), ["JOB FAIL [thu-duoi-s06] bước thu mã 7"]);
  assert.match(kq.stdout, /quá hạn chờ bộ thu vùng hcmc sau 1 giây/);
  assert.ok(!docLog(t).some((d) => d.startsWith("import")), "quá hạn thì không tới chọn-nạp");
  kiemKhuon(kq);
  dung(t);
});

test("ZC36 wrapper nhận SIGTERM giữa bước thu → thoát 1 như trước, in các bước đã chạy (cat-moc, doc-vung); bước thu bị ngắt không ghi dòng", async () => {
  const t = moiTruong();
  let loi = "";
  const w = spawn("bash", [join(t.root, "scripts", "thu-duoi-s06.sh")], {
    env: { ...t.env, SHIM_COLLECT_TREO: "1", THU_DUOI_S06_HAN_THU_GIAY: "60" }, stdio: ["ignore", "ignore", "pipe"],
  });
  w.stderr.on("data", (x) => { loi += x; });
  const tep = `${t.log}.collect-pid`;
  let pidCon = 0;
  try {
    for (let i = 0; i < 100 && !existsSync(tep); i++) await new Promise((r) => setTimeout(r, 100));
    pidCon = Number(readFileSync(tep, "utf8").trim());
    const dong = new Promise((r) => w.on("close", (code, sig) => r({ code, sig }))); // close: đã nhận hết stderr
    w.kill("SIGTERM");
    const kq = await Promise.race([dong, new Promise((r) => setTimeout(() => r(null), 15_000))]);
    assert.ok(kq, "wrapper phải thoát sau TERM trong 15 giây");
    assert.equal(kq.code, 1, `thoát 1 như trước, được ${kq.code}/${kq.signal}`);
    const kem = { stderr: loi };
    assert.deepEqual(dayBuoc(kem), ["cat-moc:0", "doc-vung:0"], "thoát ≠ 0 → in đủ các bước đã chạy");
    assert.deepEqual(dongFail(kem), []);
    kiemKhuon(kem);
  } finally { if (pidCon && songKhong(pidCon)) process.kill(pidCon, "SIGKILL"); if (w.exitCode === null) w.kill("SIGKILL"); dung(t); }
});

test("ZC36 nhịp KHÔNG có việc → thoát 0, không in dòng JOB nào dù các bước trước đó đã chạy", async () => {
  // [tên nhịp, env của ca] — hai nhịp ghi dấu trước khi chạy (xem dưới)
  const nhip = [
    ["cổng vòng đời đóng", { SHIM_VD_RC: 3 }, ["vong-doi"]],
    ["đang nghỉ sau bị chặn", "nghi", []],
    ["dừng hẳn", "dung-han", []],
    ["nhường lượt quét đủ", { PGREP_GIA_QUET_DU: "1" }, []],
    ["không vùng", { SHIM_CITIES: "" }, ["vong-doi", "moc-tran-200000", "doc-vung"]],
    ["thu 0, không có bản để nạp, transform 0", { SHIM_DA_NAP: "hcmc" }, null],
  ];
  for (const [ten, sua, loiGoi] of nhip) {
    const t = moiTruong();
    if (sua === "nghi") writeFileSync(join(t.goc, "bi-chan.json"), JSON.stringify({ hetLuc: new Date(Date.now() + 20 * 60_000).toISOString() }));
    if (sua === "dung-han") writeFileSync(join(t.goc, "dung-han.json"), JSON.stringify({ lanTruoc: "x", lanHai: "y" }));
    const kq = chay(t, typeof sua === "string" ? {} : sua);
    assert.equal(kq.status, 0, `${ten}: thoát 0 — được ${kq.status} (${kq.stderr})`);
    assert.deepEqual(dongJob(kq), [], `${ten}: ${KHONG_CO_VIEC}`);
    const log = docLog(t);
    if (loiGoi) assert.deepEqual(log, loiGoi, `${ten}: dãy lời gọi không đổi`);
    else assert.ok(log.some((d) => d.startsWith("transform")) && log.some((d) => d.startsWith("collect")), `${ten}: các bước thu/chọn-nạp/transform ĐÃ chạy (log ${JSON.stringify(log)})`);
    dung(t);
  }
  // khoá bận: lượt trước còn sống
  const t = moiTruong();
  const con = spawn("bash", ["-c", "sleep 30"]);
  try {
    mkdirSync(`${t.goc}.lock`);
    writeFileSync(join(`${t.goc}.lock`, "pid"), String(con.pid));
    await new Promise((r) => setTimeout(r, 200));
    const kq = chay(t);
    assert.equal(kq.status, 0, kq.stderr);
    assert.deepEqual(dongJob(kq), [], `khoá bận: ${KHONG_CO_VIEC}`);
  } finally { con.kill("SIGTERM"); dung(t); }
});

test("ZC36 lượt cũ còn sống quá ngưỡng → thoát 8, không in dòng JOB nào (chưa bước nào chạy)", async () => {
  const t = moiTruong();
  const con = spawn("bash", ["-c", "sleep 60"]);
  try {
    mkdirSync(`${t.goc}.lock`, { recursive: true });
    writeFileSync(join(`${t.goc}.lock`, "pid"), String(con.pid));
    const cu = new Date(Date.now() - 11 * 60_000);
    utimesSync(join(`${t.goc}.lock`, "pid"), cu, cu);
    await new Promise((r) => setTimeout(r, 200));
    const kq = chay(t);
    assert.equal(kq.status, 8, kq.stderr);
    assert.deepEqual(dongJob(kq), [], KHONG_CO_VIEC);
  } finally { con.kill("SIGKILL"); dung(t); }
});

test("ZC36 cổng vòng đời lỗi (RC 1) → thoát 1, không in dòng JOB nào (cổng vòng đời không ghim, như các tệp bọc khác)", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_VD_RC: 1 });
  assert.equal(kq.status, 1);
  assert.deepEqual(dongJob(kq), []);
  dung(t);
});

test("ZC36 thư viện job-step.sh vắng hoặc hỏng → nhịp có nạp và nhịp có bước hỏng vẫn chạy y như có thư viện, một dòng cảnh báo, không dòng JOB", () => {
  const CANH_BAO = "⚠️ không nạp được scripts/lib/job-step.sh — lượt vẫn chạy, không in giờ từng bước";
  const goi = (t) => docLog(t).map((d) => d.replace(/\S*\/repo\//, "<gốc>/"));
  const tepLib = (t) => join(t.root, "scripts", "lib", "job-step.sh");
  for (const sua of [{}, { SHIM_IMPORT_RC: 2 }, { SHIM_TRANSFORM_RC: 3 }, { SHIM_COLLECT_RC: 3 }]) {
    const du = moiTruong();
    const kqDu = chay(du, sua);
    for (const kieu of ["vắng", "hỏng cú pháp"]) {
      const t = moiTruong();
      rmSync(tepLib(t), { force: true });
      if (kieu !== "vắng") { mkdirSync(join(t.root, "scripts", "lib"), { recursive: true }); writeFileSync(tepLib(t), "job_step_ghi() {\n"); }
      const kq = chay(t, sua);
      const ca = `${JSON.stringify(sua)}, thư viện ${kieu}`;
      assert.equal(kq.status, kqDu.status, `${ca}: mã thoát phải y như có thư viện (${kq.stderr})`);
      assert.deepEqual(goi(t), goi(du), `${ca}: dãy lời gọi phải y như có thư viện`);
      assert.ok(docLog(t).some((d) => d.startsWith("collect")), `${ca}: phải chạy tới bước thu`);
      assert.equal(kq.stderr.split(CANH_BAO).length, 2, `${ca}: đúng một dòng cảnh báo`);
      assert.deepEqual(dongJob(kq), [], ca);
      assert.equal(existsSync(`${t.goc}.lock`), false, `${ca}: vẫn dọn khoá`);
      dung(t);
    }
    dung(du);
  }
});
