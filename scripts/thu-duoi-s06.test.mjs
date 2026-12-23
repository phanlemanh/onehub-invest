// thu-duoi-s06.test.mjs — test wrapper launchd «thu đuôi» S06 (claudedp-2511-29).
// Không đòi DB thật / mạng thật: `node` là SHIM ghi dãy lời gọi và đáp theo kịch
// bản; môi trường dựng tường minh (KHÔNG kế thừa env nhạy cảm — luật 1511-3).
import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync, readdirSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { findSourceNames, sourceRegistrySeeds } from "./lib/tier-a-source-names.mjs";

const REPO = new URL("../", import.meta.url).pathname.replace(/\/$/, "");
const LA_MAC = process.platform === "darwin";
const NUT = process.execPath;

function moiTruong() {
  const home = mkdtempSync(join(tmpdir(), "thuduois06-"));
  const bin = join(home, "bin");
  const root = join(home, "repo"); // gốc repo giả — wrapper ROOT là thư mục cha của scripts/
  const goc = join(root, "state", "thu-duoi-s06");
  mkdirSync(bin);
  mkdirSync(join(root, "scripts"), { recursive: true });
  mkdirSync(join(root, "pipeline"), { recursive: true }); // wrapper cd vào đây cho truy vấn vùng
  mkdirSync(goc, { recursive: true });
  // ZC27: THU_DUOI_S06_TEST_WRAPPER = bản wrapper khác để chạy thay (probe đột biến của hồ sơ); vắng → bản trong cây
  writeFileSync(join(root, "scripts", "thu-duoi-s06.sh"), readFileSync(process.env.THU_DUOI_S06_TEST_WRAPPER || join(REPO, "scripts", "thu-duoi-s06.sh")));
  // ZC36 (claudedp-2312-4): wrapper nạp scripts/lib/job-step.sh (dòng ghim giờ từng bước) → chép vào cây tạm
  mkdirSync(join(root, "scripts", "lib"), { recursive: true });
  writeFileSync(join(root, "scripts", "lib", "job-step.sh"), readFileSync(join(REPO, "scripts", "lib", "job-step.sh")));

  // SHIM node: dispatch theo chuỗi đặc trưng trong argv; mọi lời gọi ghi calls.log
  const log = join(home, "calls.log");
  const shim = `#!/bin/bash
log="${log}"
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
  *stg_chotot_ads*|*airbnb_snapshots*)   # 2611-21: chọn-nạp soát sổ nạp bền airbnb_snapshots
    city="\${@: -2:1}"; goc="\${@: -1}"   # node -e <nguồn> <city> <goc>
    case ",\${SHIM_STG_LOI_VUNG-}," in *",\${city},"*) echo "S06 tra-stg-loi giả" >&2; exit 1 ;; esac # ZC30
    moi="$(ls -1 "$goc/snapshots/$city" 2>/dev/null | sort | tail -1)"
    [ -z "$moi" ] && exit 0
    case ",\${SHIM_DA_NAP-}," in
      *",$city,"*) exit 0 ;;        # vùng này coi như đã nạp → in rỗng
    esac
    echo "$goc/snapshots/$city/$moi"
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

test("khoá bận (pid lượt trước còn sống) → thoát 0 im lặng, không lời gọi nào", async () => {
  const t = moiTruong();
  const con = spawn("bash", ["-c", "sleep 30"]);
  mkdirSync(`${t.goc}.lock`);
  writeFileSync(join(`${t.goc}.lock`, "pid"), String(con.pid));
  await new Promise((r) => setTimeout(r, 200)); // pid chắc chắn còn sống khi kiểm
  const kq = chay(t);
  assert.equal(kq.status, 0, `thoát 0, được ${kq.status} (${kq.stderr})`);
  assert.deepEqual(docLog(t), [], "khoá bận phải chặn trước mọi lời gọi node");
  con.kill("SIGTERM");
  dung(t);
});

test("khoá sót của tiến trình đã chết → nhận lại khoá, vòng chạy bình thường", () => {
  const t = moiTruong();
  mkdirSync(`${t.goc}.lock`);
  writeFileSync(join(`${t.goc}.lock`, "pid"), "999999999"); // pid không tồn tại
  const kq = chay(t, { SHIM_CITIES: "" });
  assert.equal(kq.status, 0, kq.stderr);
  assert.deepEqual(docLog(t), ["vong-doi", "moc-tran-200000", "vung-query"], "phải đi tiếp sau khi nhận lại khoá");
  assert.equal(existsSync(`${t.goc}.lock`), false, "thoát xong phải dọn khoá");
  dung(t);
});

test("2611-27 «đang có lượt quét đủ» (tiến trình giả qua PGREP_GIA_QUET_DU=1) → thoát 0, nhường lượt, không lời gọi node", async () => {
  const t = moiTruong();
  const kq = chay(t, { PGREP_GIA_QUET_DU: "1" });
  assert.equal(kq.status, 0, kq.stderr);
  assert.match(kq.stdout, /nhường lượt/);
  assert.deepEqual(docLog(t), [], "nhường lượt phải đứng trước mọi lời gọi node");
  dung(t);
});

test("cổng vòng đời từ chối (RC 3) → thoát 0 kèm lý do, không thu không nạp", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_VD_RC: 3, SHIM_VD_OUT: "S06 chua-den-luot: bao-tri" });
  assert.equal(kq.status, 0);
  assert.match(kq.stdout, /chua-den-luot/);
  assert.deepEqual(docLog(t), ["vong-doi"]);
  dung(t);
});

test("cổng vòng đời lỗi (RC 1) → thoát 1 fail-closed", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_VD_RC: 1 });
  assert.equal(kq.status, 1);
  assert.deepEqual(docLog(t), ["vong-doi"]);
  dung(t);
});

test("không vùng chạy được → thoát 0 (đã gọi cắt mốc với trần mặc định)", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_CITIES: "" });
  assert.equal(kq.status, 0);
  assert.deepEqual(docLog(t), ["vong-doi", "moc-tran-200000", "vung-query"]);
  dung(t);
});

test("vui: thu 2 vùng, hanoi đã nạp → import ĐÚNG 1 snapshot mới nhất của hcmc, thoát 0", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_DA_NAP: "hanoi", THU_DUOI_S06_VUNG: "hanoi hcmc" });
  assert.equal(kq.status, 0, kq.stderr);
  const log = docLog(t);
  assert.deepEqual(log.filter((d) => d.startsWith("collect")), ["collect hanoi", "collect hcmc"]);
  const nap = log.filter((d) => d.startsWith("import"));
  assert.equal(nap.length, 1, `tối đa 1 nạp/vòng — log=${JSON.stringify(log)} stdout=${kq.stdout}`);
  assert.match(nap[0], /hcmc__chotot-ads__20261125T060000/);
  assert.match(kq.stdout, /nạp snapshot đuôi .*hcmc__chotot-ads__20261125T060000/);
  dung(t);
});

// — 0412-5 (PL38 ap.md mục 1c): bước transform --phan-moi cuối lượt —
test("0412-5: lượt lành gọi transform --phan-moi ĐÚNG MỘT lần ở CUỐI (sau import cuối), thoát 0", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_DA_NAP: "hanoi", THU_DUOI_S06_VUNG: "hanoi hcmc" });
  assert.equal(kq.status, 0, kq.stderr);
  const log = docLog(t);
  const tr = log.filter((d) => d.startsWith("transform"));
  assert.equal(tr.length, 1, `đúng một lời transform — log=${JSON.stringify(log)}`);
  assert.match(tr[0], /--phan-moi/);
  // (MỞ LẠI 0412-5) «ở cuối»: dòng transform đứng SAU dòng import cuối cùng
  const viTriTr = log.findIndex((d) => d.startsWith("transform"));
  const cuoiImport = Math.max(...log.keys().filter((i) => log[i].startsWith("import")));
  assert.ok(viTriTr > cuoiImport, `transform phải sau import cuối (${viTriTr} ≤ ${cuoiImport})`);
  dung(t);
});

test("0412-5: transform lỗi → thoát 1 (RC 0 nâng thành 1)", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_DA_NAP: "hanoi", THU_DUOI_S06_VUNG: "hanoi hcmc", SHIM_TRANSFORM_RC: 3 });
  assert.equal(kq.status, 1, kq.stderr);
  assert.match(docLog(t).filter((d) => d.startsWith("transform"))[0], /--phan-moi/);
  dung(t);
});

test("0412-5: RC=1 có sẵn (nạp lỗi) + transform lỗi → vẫn thoát 1", () => {
  const t = moiTruong();
  const kq = chay(t, { THU_DUOI_S06_VUNG: "hanoi hcmc", SHIM_IMPORT_RC: 1, SHIM_TRANSFORM_RC: 3 });
  assert.equal(kq.status, 1, kq.stderr);
  const tr = docLog(t).filter((d) => d.startsWith("transform"));
  assert.equal(tr.length, 1, "transform vẫn chạy một lần sau nạp lỗi");
  dung(t);
});

// — ZC30 (claudedp-0512-14, Ngoài-1 hồ sơ s03-liet-ke): thoát sớm GIỮA vòng vùng —
// ĐÃ nạp ít nhất một vùng → transform chạy trước khi thoát, GIỮ mã thoát cũ; chưa
// nạp vùng nào → không gọi transform (hành vi cũ).
const caThoatSom = (suaEnv) => {
  const t = moiTruong();
  const kq = chay(t, { THU_DUOI_S06_VUNG: "hanoi hcmc", ...suaEnv });
  return { t, kq };
};

test("ZC30: vùng đầu nạp xong, vùng sau collect lỗi 5 → transform MỘT lần sau import, thoát 5 giữ mã", () => {
  const { t, kq } = caThoatSom({ SHIM_COLLECT_LOI_VUNG: "hcmc", SHIM_COLLECT_RC: 5 });
  assert.equal(kq.status, 5, `mã thoát cũ phải giữ nguyên — ${kq.status} (stderr ${kq.stderr})`);
  const log = docLog(t);
  const tr = log.filter((d) => d.startsWith("transform"));
  assert.equal(tr.length, 1, `đúng một lời transform — log=${JSON.stringify(log)}`);
  assert.match(tr[0], /--phan-moi/);
  const viTr = log.findIndex((d) => d.startsWith("transform"));
  const cuoiImport = Math.max(...log.keys().filter((i) => log[i].startsWith("import")));
  assert.ok(viTr > cuoiImport, `transform phải sau import (${viTr} ≤ ${cuoiImport})`);
  dung(t);
});

test("ZC30: cả hai vùng collect lỗi, chưa nạp vùng nào → KHÔNG gọi transform, thoát 5", () => {
  const { t, kq } = caThoatSom({ SHIM_COLLECT_RC: 5 });
  assert.equal(kq.status, 5, kq.stderr);
  assert.equal(docLog(t).filter((d) => d.startsWith("transform")).length, 0, "chưa nạp vùng nào thì không transform");
  dung(t);
});

test("ZC30: import lỗi không tính là đã nạp → vùng sau lỗi 5 thoát không transform", () => {
  const { t, kq } = caThoatSom({ SHIM_COLLECT_LOI_VUNG: "hcmc", SHIM_COLLECT_RC: 5, SHIM_IMPORT_RC: 1 });
  assert.equal(kq.status, 5, kq.stderr);
  assert.equal(docLog(t).filter((d) => d.startsWith("transform")).length, 0);
  dung(t);
});

test("ZC30: vùng đầu nạp xong, vùng sau tra-stg lỗi → transform MỘT lần, thoát 1", () => {
  const { t, kq } = caThoatSom({ SHIM_STG_LOI_VUNG: "hcmc" });
  assert.equal(kq.status, 1, `— ${kq.status} (stderr ${kq.stderr})`);
  const tr = docLog(t).filter((d) => d.startsWith("transform"));
  assert.equal(tr.length, 1, `— log=${JSON.stringify(docLog(t))}`);
  assert.match(tr[0], /--phan-moi/);
  dung(t);
});

test("ZC30 ca phá: bỏ transform khỏi thoat_som → ca chính mất điều kiện đỏ (thoát sớm không còn transform)", () => {
  const ban = readFileSync(join(REPO, "scripts", "thu-duoi-s06.sh"), "utf8");
  const khoi = [
    '  if [ "${DA_NAP:-0}" = "1" ]; then',
    '    buoc transform node "$ROOT/pipeline/transform-chotot.mjs" --phan-moi \\',
      '      || echo "$(date -u +%FT%TZ) transform khi thoát sớm lỗi — giữ mã thoát gốc"',
    '  fi',
    '',
  ].join("\n");
  assert.ok(ban.includes(khoi), "đột biến phải khớp mã thật — phép đo mất chiều đỏ");
  const tep = join(mkdtempSync(join(tmpdir(), "zc30-pha-")), "wrapper-pha.sh");
  writeFileSync(tep, ban.replace(khoi, ""));
  process.env.THU_DUOI_S06_TEST_WRAPPER = tep;
  try {
    const { t, kq } = caThoatSom({ SHIM_COLLECT_LOI_VUNG: "hcmc", SHIM_COLLECT_RC: 5 });
    assert.equal(kq.status, 5, kq.stderr);
    assert.equal(
      docLog(t).filter((d) => d.startsWith("transform")).length, 0,
      "bản phá phải KHÔNG gọi transform khi thoát sớm — tức ca chính trên sẽ đỏ ở «tr.length === 1»",
    );
    dung(t);
  } finally {
    delete process.env.THU_DUOI_S06_TEST_WRAPPER;
  }
});

// — claudedp-2611-27 (1): tập vùng cấu hình được, MẶC ĐỊNH bằng đúng phạm vi đã đo (một vùng) —
test("2611-27 MẶC ĐỊNH chỉ vùng đã đo: hanoi bị bỏ (có dòng nhật ký), chỉ hcmc được gọi", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_CITIES: "hanoi hcmc" });
  assert.equal(kq.status, 0, kq.stderr);
  const log = docLog(t);
  assert.deepEqual(log.filter((d) => d.startsWith("collect")), ["collect hcmc"], "mặc định chỉ thu vùng đã đo");
  assert.match(kq.stdout, /bỏ vùng hanoi: ngoài tập đã cấu hình/, "có dòng nhật ký nói rõ bị bỏ");
  const nap = log.filter((d) => d.startsWith("import"));
  assert.equal(nap.length <= 1, true, kq.stdout);
});

test("2611-27 mở thêm vùng bằng THU_DUOI_S06_VUNG → vùng đó được gọi (đối chứng hành vi)", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_CITIES: "hanoi hcmc", THU_DUOI_S06_VUNG: "hanoi hcmc" });
  assert.equal(kq.status, 0, kq.stderr);
  assert.deepEqual(docLog(t).filter((d) => d.startsWith("collect")), ["collect hanoi", "collect hcmc"]);
  dung(t);
});

test("2611-27 vùng ngoài tập: KHÔNG phát lời gọi nào cho vùng đó, vẫn có dòng nhật ký bỏ", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_CITIES: "hcmc da-nang hanoi", THU_DUOI_S06_VUNG: "hcmc da-nang" });
  assert.equal(kq.status, 0, kq.stderr);
  assert.deepEqual(docLog(t).filter((d) => d.startsWith("collect")), ["collect hcmc", "collect da-nang"], "hanoi ngoài tập không được gọi");
  assert.match(kq.stdout, /bỏ vùng hanoi: ngoài tập đã cấu hình/);
  dung(t);
});

// — claudedp-2611-27 (2): nghỉ có hạn sau khi nguồn trả 403/429 —
test("2611-27 vừa bị chặn (collect RC 3) → ghi mốc nghỉ và thoát 3", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_COLLECT_RC: 3, SHIM_CITIES: "hcmc" });
  assert.equal(kq.status, 3);
  const moc = JSON.parse(readFileSync(join(t.goc, "bi-chan.json"), "utf8"));
  assert.ok(Date.parse(moc.hetLuc) > Date.now(), "mốc nghỉ phải ghi giờ hết trong tương lai");
  // ZC18 (Mạnh duyệt Cổng Phạm vi 27/11): mặc định KHÔNG đặt biến nào phải nghỉ đúng 60 PHÚT —
  // đổi mặc định wrapper về 30 (hay giá trị khác) là ca này đỏ.
  const phut = (Date.parse(moc.hetLuc) - Date.now()) / 60_000;
  assert.ok(phut >= 58 && phut <= 62, `nghỉ mặc định phải ~60 phút (ZC18 duyệt), thực tế ${phut.toFixed(1)} phút`);
  dung(t);
});

test("2611-27 ĐANG trong khoảng nghỉ sau bị chặn → thoát 0, KHÔNG lời gọi nào tới nguồn (kể cả thu)", async () => {
  const t = moiTruong();
  const con = spawn("bash", ["-c", "sleep 30"]);
  mkdirSync(`${t.goc}.lock`);
  writeFileSync(join(`${t.goc}.lock`, "pid"), String(con.pid));
  await new Promise((r) => setTimeout(r, 200));
  con.kill("SIGTERM");
  // bash -c "sleep 30" có thể chưa chết ngay sau SIGTERM — chờ chết hẳn, nếu không
  // wrapper thấy khoá bận và thoát 0 im lặng (stdout rỗng, ca đỏ giả)
  for (let i = 0; i < 50 && spawnSync("kill", ["-0", String(con.pid)]).status === 0; i++) {
    await new Promise((r) => setTimeout(r, 20));
  }
  // vòng trước vừa bị chặn: ghi mốc nghỉ còn 20 phút
  writeFileSync(join(t.goc, "bi-chan.json"), JSON.stringify({ hetLuc: new Date(Date.now() + 20 * 60_000).toISOString() })); // ISO JS có mili-giây — ca này bắt lỗi parse mili-giây trước khi sửa mã
  const kq = chay(t);
  assert.equal(kq.status, 0, kq.stderr);
  assert.deepEqual(docLog(t), [], "trong khoảng nghỉ không được gọi node nào — kể cả thu");
  assert.match(kq.stdout, /nghỉ sau bị chặn nguồn/, "phải có dòng nhật ký nghỉ");
  assert.ok(existsSync(join(t.goc, "bi-chan.json")), "mốc nghỉ còn hạn phải giữ nguyên");
  dung(t);
});

// — claudedp-2611-27 (3, ZC18): chặn LẦN HAI trong 24 giờ → DỪNG HẲN cho tới khi NGƯỜI gỡ dấu —
test("2611-27 chặn lần hai trong 24 giờ → ghi dấu dừng hẳn, thoát 3, in dòng nói rõ + cách gỡ", () => {
  const t = moiTruong();
  // lần chặn trước cách đây 1 giờ — lần chặn này là «lần hai trong 24 giờ»
  writeFileSync(join(t.goc, "lan-chan.json"), JSON.stringify({ lanCuoi: new Date(Date.now() - 3600_000).toISOString() }));
  const kq = chay(t, { SHIM_COLLECT_RC: 3, SHIM_CITIES: "hcmc" });
  assert.equal(kq.status, 3, kq.stdout + kq.stderr);
  assert.match(kq.stdout, /DỪNG HẲN.*chặn lần hai trong 24 giờ.*rm /, "lượt bị dừng phải in dòng nói rõ và cách gỡ");
  assert.ok(existsSync(join(t.goc, "dung-han.json")), "phải ghi dấu dừng hẳn (dung-han.json)");
  assert.ok(!existsSync(join(t.goc, "bi-chan.json")), "dừng hẳn thay nghỉ — không ghi mốc nghỉ");
  dung(t);
});

test("2611-27 ĐÃ dừng hẳn: các lượt sau không gọi nguồn DÙ hết hạn nghỉ, chỉ in dòng gỡ dấu, thoát 0", () => {
  const t = moiTruong();
  writeFileSync(join(t.goc, "dung-han.json"), JSON.stringify({ lanTruoc: "2026-11-26T00:00:00Z", lanHai: "2026-11-26T01:00:00Z" }));
  // mốc nghỉ ĐÃ quá hạn — dấu dừng hẳn vẫn phải chặn trước mọi lời gọi node
  writeFileSync(join(t.goc, "bi-chan.json"), JSON.stringify({ hetLuc: new Date(Date.now() - 60_000).toISOString() }));
  const kq = chay(t);
  assert.equal(kq.status, 0, kq.stderr);
  assert.match(kq.stdout, /DỪNG HẲN.*rm /, "phải in dòng nói rõ đang dừng và cách gỡ");
  assert.deepEqual(docLog(t), [], "đang dừng hẳn thì không một lời gọi node nào — kể cả thu");
  assert.ok(existsSync(join(t.goc, "dung-han.json")), "dấu phải còn nguyên — hết hạn nghỉ không tự gỡ");
  dung(t);
});

test("2611-27 chặn lần hai SAU 24 giờ → chỉ nghỉ như lần đầu, không dừng hẳn", () => {
  const t = moiTruong();
  writeFileSync(join(t.goc, "lan-chan.json"), JSON.stringify({ lanCuoi: new Date(Date.now() - 25 * 3600_000).toISOString() }));
  const kq = chay(t, { SHIM_COLLECT_RC: 3, SHIM_CITIES: "hcmc" });
  assert.equal(kq.status, 3, kq.stdout + kq.stderr);
  assert.ok(!existsSync(join(t.goc, "dung-han.json")), "lần chặn cách đây hơn 24 giờ chỉ được nghỉ như lần đầu");
  const moc = JSON.parse(readFileSync(join(t.goc, "bi-chan.json"), "utf8"));
  assert.ok(Date.parse(moc.hetLuc) > Date.now(), "vẫn ghi mốc nghỉ trong tương lai");
  const lc = JSON.parse(readFileSync(join(t.goc, "lan-chan.json"), "utf8"));
  assert.ok(Math.abs(Date.parse(lc.lanCuoi) - Date.now()) < 120_000, "sổ giờ chặn cập nhật giờ chặn mới nhất");
  dung(t);
});

test("2611-27 người gỡ dấu bằng tay (rm dung-han.json) → chạy lại bình thường, gọi nguồn lại", () => {
  const t = moiTruong();
  writeFileSync(join(t.goc, "dung-han.json"), JSON.stringify({ lanTruoc: "x", lanHai: "y" }));
  rmSync(join(t.goc, "dung-han.json")); // đúng hành động gỡ: rm <tệp>
  const kq = chay(t, { SHIM_CITIES: "hcmc", SHIM_DA_NAP: "hcmc" });
  assert.equal(kq.status, 0, kq.stderr);
  assert.deepEqual(docLog(t).filter((d) => d.startsWith("collect")), ["collect hcmc"], "gỡ dấu xong phải gọi nguồn lại");
  assert.doesNotMatch(kq.stdout, /DỪNG HẲN/);
  dung(t);
});

test("2611-27 tắt THU_DUOI_S06_DUNG_LAN_HAI=0 → chặn lần hai chỉ nghỉ, không dấu dừng (như fc3fa4a7a)", () => {
  const t = moiTruong();
  writeFileSync(join(t.goc, "lan-chan.json"), JSON.stringify({ lanCuoi: new Date(Date.now() - 3600_000).toISOString() }));
  const kq = chay(t, { SHIM_COLLECT_RC: 3, SHIM_CITIES: "hcmc", THU_DUOI_S06_DUNG_LAN_HAI: "0" });
  assert.equal(kq.status, 3, kq.stdout + kq.stderr);
  assert.ok(!existsSync(join(t.goc, "dung-han.json")), "tắt biến thì không bao giờ dừng hẳn");
  const moc = JSON.parse(readFileSync(join(t.goc, "bi-chan.json"), "utf8"));
  assert.ok(Date.parse(moc.hetLuc) > Date.now(), "chỉ nghỉ có hạn như hành vi cũ");
  assert.doesNotMatch(kq.stdout, /DỪNG HẲN/);
  dung(t);
});

test("bị chặn nguồn (collect RC 3) → thoát 3, KHÔNG nạp gì", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_COLLECT_RC: 3 });
  assert.equal(kq.status, 3);
  assert.match(kq.stdout, /thoát 3/);
  assert.equal(docLog(t).filter((d) => d.startsWith("import")).length, 0);
  dung(t);
});

test("nạp lỗi → thoát 1 cuối vòng", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_IMPORT_RC: 1, SHIM_CITIES: "hanoi", THU_DUOI_S06_VUNG: "hanoi" });
  assert.equal(kq.status, 1, `log=${JSON.stringify(docLog(t))} stdout=${kq.stdout} stderr=${kq.stderr}`);
  assert.equal(docLog(t).filter((d) => d.startsWith("import")).length, 1);
  assert.match(kq.stdout, /thoát 1 cuối vòng/);
  dung(t);
});

test("GOC trỏ vào collector/ → thoát 1 trước mọi thao tác", () => {
  const t = moiTruong();
  const kq = chay(t, { THU_DUOI_S06_GOC: join(t.root, "collector", "snapshots") });
  assert.equal(kq.status, 1);
  assert.match(kq.stdout, /cấm trỏ vào collector/);
  assert.deepEqual(docLog(t), []);
  dung(t);
});

test("trần mốc theo env THU_DUOI_S06_MOC_TOIDA đi vào lời gọi cắt", () => {
  const t = moiTruong();
  const kq = chay(t, { THU_DUOI_S06_MOC_TOIDA: "123", SHIM_CITIES: "" });
  assert.equal(kq.status, 0, `log=${JSON.stringify(docLog(t))} stdout=${kq.stdout} stderr=${kq.stderr}`);
  assert.deepEqual(docLog(t), ["vong-doi", "moc-tran-123", "vung-query"]);
  dung(t);
});

// ─── catMoc (pipeline/lib/thu-duoi-moc.mjs) ───

const { catMoc } = await import(pathToFileURL(join(REPO, "pipeline", "lib", "thu-duoi-moc.mjs")).href);

async function vietMoc(goc, ids) {
  const { writeFile } = await import("node:fs/promises");
  await writeFile(join(goc, "moc.json"), JSON.stringify({ daCo: ids }));
}

test("catMoc: vượt trần → giữ N id CUỐI, ghi tmp+rename không sót tmp", async () => {
  const home = mkdtempSync(join(tmpdir(), "moc-"));
  const goc = join(home, "goc");
  mkdirSync(goc, { recursive: true });
  await vietMoc(goc, [1, 2, 3, 4, 5]);
  assert.deepEqual(await catMoc(goc, 3), { daCat: true, truoc: 5, sau: 3 });
  assert.deepEqual(JSON.parse(readFileSync(join(goc, "moc.json"), "utf8")).daCo, [3, 4, 5]);
  assert.deepEqual(readdirSync(goc), ["moc.json"], "không được sót tệp tạm");
  rmSync(home, { recursive: true, force: true });
});

test("catMoc: dưới trần → không cắt, KHÔNG ghi lại file", async () => {
  const home = mkdtempSync(join(tmpdir(), "moc-"));
  const goc = join(home, "goc");
  mkdirSync(goc, { recursive: true });
  await vietMoc(goc, [1, 2]);
  assert.deepEqual(await catMoc(goc, 200), { daCat: false, truoc: 2 });
  assert.deepEqual(readdirSync(goc), ["moc.json"]);
  rmSync(home, { recursive: true, force: true });
});

test("catMoc: thiếu file / JSON hỏng / trần vô nghĩa → không nổ, không cắt", async () => {
  const { writeFile } = await import("node:fs/promises");
  const home = mkdtempSync(join(tmpdir(), "moc-"));
  const goc = join(home, "goc");
  mkdirSync(goc, { recursive: true });
  assert.deepEqual(await catMoc(goc, 10), null, "thiếu file → null");
  await writeFile(join(goc, "moc.json"), "{o i");
  assert.deepEqual(await catMoc(goc, 10), null, "JSON hỏng → null");
  await vietMoc(goc, [1]);
  assert.deepEqual(await catMoc(goc, 0), { daCat: false, lyDo: "tran-khong-hop-le" });
  assert.deepEqual(await catMoc(goc, NaN), { daCat: false, lyDo: "tran-khong-hop-le" });
  assert.deepEqual(JSON.parse(readFileSync(join(goc, "moc.json"), "utf8")).daCo, [1], "file phải nguyên");
  rmSync(home, { recursive: true, force: true });
});

test("CLI entry của helper in JSON một dòng (khuôn wrapper gọi)", async () => {
  const home = mkdtempSync(join(tmpdir(), "moc-"));
  const goc = join(home, "goc");
  mkdirSync(goc, { recursive: true });
  await vietMoc(goc, [1, 2, 3, 4]);
  const kq = spawnSync(NUT, [join(REPO, "pipeline", "lib", "thu-duoi-moc.mjs"), goc, "2"], { encoding: "utf8" });
  assert.equal(kq.status, 0);
  assert.deepEqual(JSON.parse(kq.stdout.trim()), { daCat: true, truoc: 4, sau: 2 });
  rmSync(home, { recursive: true, force: true });
});

// ─── plist template ───

test("plist template: Label đúng, StartInterval 300, wrapper qua __ROOT__ (thay lúc cài)", () => {
  const nd = readFileSync(join(REPO, "pipeline", "cron", "com.oneinvest.thu-duoi-s06.plist"), "utf8");
  assert.match(nd, /<string>com\.oneinvest\.thu-duoi-s06<\/string>/);
  assert.match(nd, /<key>StartInterval<\/key><integer>300<\/integer>/);
  assert.match(nd, /__ROOT__\/scripts\/thu-duoi-s06\.sh/);
  if (LA_MAC) {
    const tam = join(mkdtempSync(join(tmpdir(), "plist-")), "p.plist");
    writeFileSync(tam, nd.replace(/__ROOT__/g, "/tmp/gia"));
    const lint = spawnSync("/usr/bin/plutil", ["-lint", tam], { encoding: "utf8" });
    assert.equal(lint.status, 0, lint.stdout + lint.stderr);
  }
});

test("ZC18 khuôn plist KHÔNG đè ba giá trị duyệt (một vùng đã đo, nghỉ 60 phút, luật lần hai bật)", () => {
  const nd = readFileSync(join(REPO, "pipeline", "cron", "com.oneinvest.thu-duoi-s06.plist"), "utf8");
  assert.doesNotMatch(nd, /EnvironmentVariables/, "plist không được cài khối biến môi trường — ba giá trị ZC18 là mặc định wrapper (nguồn duy nhất, test khóa)");
  for (const khoa of ["THU_DUOI_S06_VUNG", "THU_DUOI_S06_NGHI_SAU_CHAN_PHUT", "THU_DUOI_S06_DUNG_LAN_HAI"]) {
    assert.doesNotMatch(nd, new RegExp(khoa), `plist không được đè ${khoa}`);
  }
});

// ---- ZC27 (thu-duoi-s06-wrapper-mot-phien): một vòng = một phiên bộ thu, hạn chờ cứng, wrapper cũ quá hạn báo đỏ ----
const songKhong = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };

test("ZC27 wrapper gọi bộ thu đúng MỘT phiên: --mot-lan và --thoi-gian 5 (không để mặc định 1440 phút)", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_CITIES: "hcmc", THU_DUOI_S06_VUNG: "hcmc" });
  assert.equal(kq.status, 0, kq.stderr);
  const argv = readFileSync(`${t.log}.collect-argv`, "utf8").trim().split("\n");
  assert.equal(argv.length, 1, "một vùng → một lời gọi bộ thu");
  assert.match(argv[0], /(^| )--mot-lan( |$)/, `THIEU --mot-lan: ${argv[0]}`);
  assert.match(argv[0], /(^| )--thoi-gian 5( |$)/, `THIEU --thoi-gian 5: ${argv[0]}`);
  dung(t);
});

test("ZC27 bộ thu TREO → quá hạn chờ: wrapper dừng đúng tiến trình con, ghi dòng log, thoát 7, không tới chọn-nạp", () => {
  const t = moiTruong();
  const bd = Date.now();
  const kq = spawnSync("bash", [join(t.root, "scripts", "thu-duoi-s06.sh")], {
    env: { ...t.env, SHIM_CITIES: "hcmc", THU_DUOI_S06_VUNG: "hcmc", SHIM_COLLECT_TREO: "1", THU_DUOI_S06_HAN_THU_GIAY: "2" },
    encoding: "utf8", timeout: 20_000, killSignal: "SIGKILL", // wrapper bash hoãn TERM khi đang chờ con tiền cảnh
  });
  const giay = (Date.now() - bd) / 1000;
  const pidCon = Number(readFileSync(`${t.log}.collect-pid`, "utf8").trim());
  try {
    assert.equal(kq.signal, null, `WRAPPER TREO: hết 20 giây vẫn chưa thoát (bước 6 chờ bộ thu vô hạn)`);
    assert.equal(kq.status, 7, `thoát 7 (quá hạn chờ bộ thu), được ${kq.status} — ${kq.stdout.slice(-300)}`);
    assert.ok(giay < 15, `phải dừng ngay sau hạn 2 giây, mất ${giay.toFixed(1)} giây`);
    assert.match(kq.stdout, /quá hạn chờ bộ thu vùng hcmc sau 2 giây — đã dừng tiến trình \d+/, "THIEU DONG LOG QUA HAN");
    assert.equal(songKhong(pidCon), false, `BO THU CON SONG: pid ${pidCon} vẫn chạy sau khi wrapper thoát`);
    assert.ok(!docLog(t).some((l) => l.startsWith("stg-query") || l.startsWith("import")), "quá hạn thì không tới chọn-nạp");
  } finally { if (songKhong(pidCon)) process.kill(pidCon, "SIGKILL"); dung(t); }
});

test("ZC27 bộ thu chết giữa chừng (bị giết bằng tín hiệu) → vòng dừng, thoát khác 0, có dòng log, không tới chọn-nạp", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_CITIES: "hcmc", THU_DUOI_S06_VUNG: "hcmc", SHIM_COLLECT_CHET: "1" });
  assert.notEqual(kq.status, 0, "bộ thu chết thì vòng không được thoát 0");
  assert.match(kq.stdout, /thu đuôi vùng hcmc thoát \d+ — dừng vòng/, kq.stdout.slice(-300));
  assert.ok(!docLog(t).some((l) => l.startsWith("import")), "bộ thu chết thì không nạp");
  dung(t);
});

test("ZC27 wrapper cũ còn sống QUÁ 10 phút → dòng log đỏ, thoát 8, không lời gọi node", async () => {
  const t = moiTruong();
  const con = spawn("bash", ["-c", "sleep 60"]);
  try {
    mkdirSync(`${t.goc}.lock`, { recursive: true });
    writeFileSync(join(`${t.goc}.lock`, "pid"), String(con.pid));
    const cu = new Date(Date.now() - 11 * 60_000);
    utimesSync(join(`${t.goc}.lock`, "pid"), cu, cu);
    await new Promise((r) => setTimeout(r, 200));
    const kq = chay(t);
    assert.equal(kq.status, 8, `thoát 8 (lượt cũ treo), được ${kq.status} — ${kq.stdout}`);
    assert.match(kq.stdout, new RegExp(`lượt trước \\(pid ${con.pid}\\) còn sống \\d+ phút — quá 10 phút`), "THIEU DONG LOG LUOT CU TREO");
    assert.deepEqual(docLog(t), [], "lượt cũ treo vẫn phải chặn trước mọi lời gọi node");
  } finally { con.kill("SIGKILL"); dung(t); }
});

test("ZC27 bộ thu treo và LỜ SIGTERM → wrapper vẫn dừng nó bằng KILL sau thời gian ân hạn, thoát 7, con không còn sống", () => {
  const t = moiTruong();
  const bd = Date.now();
  const kq = spawnSync("bash", [join(t.root, "scripts", "thu-duoi-s06.sh")], {
    env: { ...t.env, SHIM_CITIES: "hcmc", THU_DUOI_S06_VUNG: "hcmc", SHIM_COLLECT_TREO: "2", THU_DUOI_S06_HAN_THU_GIAY: "2" },
    encoding: "utf8", timeout: 30_000, killSignal: "SIGKILL",
  });
  const giay = (Date.now() - bd) / 1000;
  const pidCon = Number(readFileSync(`${t.log}.collect-pid`, "utf8").trim());
  try {
    assert.equal(kq.signal, null, "WRAPPER TREO KHI CON LO TERM: hết 30 giây vẫn chưa thoát");
    assert.equal(kq.status, 7, `thoát 7, được ${kq.status} — ${kq.stdout.slice(-300)}`);
    assert.ok(giay < 15, `hạn 2 giây + ân hạn 5 giây, mất ${giay.toFixed(1)} giây`);
    assert.equal(songKhong(pidCon), false, `BO THU CON SONG SAU KILL: pid ${pidCon}`);
  } finally { if (songKhong(pidCon)) process.kill(pidCon, "SIGKILL"); dung(t); }
});

test("ZC27 wrapper nhận SIGTERM giữa bước thu (launchd dừng job) → dừng luôn bộ thu con, không để mồ côi", async () => {
  const t = moiTruong();
  const w = spawn("bash", [join(t.root, "scripts", "thu-duoi-s06.sh")], {
    env: { ...t.env, SHIM_CITIES: "hcmc", THU_DUOI_S06_VUNG: "hcmc", SHIM_COLLECT_TREO: "1", THU_DUOI_S06_HAN_THU_GIAY: "60" }, stdio: "ignore",
  });
  const tep = `${t.log}.collect-pid`;
  let pidCon = 0;
  try {
    for (let i = 0; i < 100 && !existsSync(tep); i++) await new Promise((r) => setTimeout(r, 100));
    pidCon = Number(readFileSync(tep, "utf8").trim());
    const thoat = new Promise((r) => w.on("exit", (code, sig) => r({ code, sig })));
    w.kill("SIGTERM");
    const kq = await Promise.race([thoat, new Promise((r) => setTimeout(() => r(null), 15_000))]);
    assert.ok(kq, "WRAPPER KHONG THOAT SAU TERM trong 15 giây");
    await new Promise((r) => setTimeout(r, 300));
    assert.equal(songKhong(pidCon), false, `BO THU MO COI: pid ${pidCon} còn sống sau khi wrapper nhận TERM`);
  } finally { if (pidCon && songKhong(pidCon)) process.kill(pidCon, "SIGKILL"); if (w.exitCode === null) w.kill("SIGKILL"); dung(t); }
});

// ZC27 (soát M5 29/11): tuổi khoá đọc bằng stat — GNU và BSD khác nhau (`stat -f` của GNU là trạng thái hệ tệp, thoát 0
// với chữ). Shim `stat` giả ép từng kiểu, để ca không phụ thuộc máy đang chạy test.
for (const kieu of ["gnu", "bsd"]) {
  test(`ZC27 lượt cũ quá 10 phút được nhận ra với stat kiểu ${kieu.toUpperCase()} → thoát 8`, async () => {
    const t = moiTruong();
    const that = existsSync("/usr/bin/stat") ? "/usr/bin/stat" : "stat";
    const mtime = `${that} -c %Y "$3" 2>/dev/null || ${that} -f %m "$3"`; // mtime thật của tệp, trên máy nào cũng đọc được
    const shim = kieu === "gnu"
      ? `#!/bin/sh\ncase "$1" in -c) ${mtime} ;; -f) echo "  File: \\"$3\\""; echo "    ID: 0 Namelen: 255 Type: apfs"; exit 0 ;; *) exit 2 ;; esac\n`
      : `#!/bin/sh\ncase "$1" in -c) echo "stat: illegal option -- c" >&2; exit 1 ;; -f) ${mtime} ;; *) exit 2 ;; esac\n`;
    writeFileSync(join(t.bin, "stat"), shim, { mode: 0o755 });
    const con = spawn("bash", ["-c", "sleep 60"]);
    try {
      mkdirSync(`${t.goc}.lock`, { recursive: true });
      writeFileSync(join(`${t.goc}.lock`, "pid"), String(con.pid));
      const cu = new Date(Date.now() - 11 * 60_000);
      utimesSync(join(`${t.goc}.lock`, "pid"), cu, cu);
      await new Promise((r) => setTimeout(r, 200));
      const kq = chay(t);
      assert.equal(kq.status, 8, `stat ${kieu}: thoát 8, được ${kq.status} — ${kq.stdout}`);
      assert.match(kq.stdout, /còn sống 1[01] phút — quá 10 phút/, `TUOI KHOA SAI voi stat ${kieu}`);
    } finally { con.kill("SIGKILL"); dung(t); }
  });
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

test("ZC36 đọc vùng từ DB lỗi → dòng doc-vung mã 1 kèm JOB FAIL, thoát 1, không tới bước thu", () => {
  const t = moiTruong();
  const kq = chay(t, { SHIM_VUNG_RC: 1, SHIM_CITIES: "" });
  assert.equal(kq.status, 1, kq.stderr);
  assert.deepEqual(dayBuoc(kq), ["cat-moc:0", "doc-vung:1"]);
  assert.deepEqual(dongFail(kq), ["JOB FAIL [thu-duoi-s06] bước doc-vung mã 1"]);
  assert.deepEqual(docLog(t), ["vong-doi", "moc-tran-200000", "vung-query"], "dừng trước bước thu");
  assert.match(kq.stdout, /đọc vùng S06 từ DB fail/);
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
    ["không vùng", { SHIM_CITIES: "" }, ["vong-doi", "moc-tran-200000", "vung-query"]],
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

test("ZC36 thiếu thư viện job-step.sh → thoát 1, không lời gọi node, không lấy khoá, không dòng JOB", () => {
  const t = moiTruong();
  rmSync(join(t.root, "scripts", "lib", "job-step.sh"));
  const kq = chay(t);
  assert.equal(kq.status, 1, kq.stderr);
  assert.match(kq.stderr, /thiếu scripts\/lib\/job-step\.sh/);
  assert.deepEqual(docLog(t), []);
  assert.deepEqual(dongJob(kq), []);
  assert.equal(existsSync(`${t.goc}.lock`), false, "dừng trước khi lấy khoá");
  dung(t);
});

test("ZC36 tên tác vụ và nhãn bước không mang tên nguồn thật", () => {
  // nhãn lấy từ chính các lời gọi trong tệp bọc; danh sách tên thật đọc từ db/migrations qua scripts/lib/tier-a-source-names.mjs
  const danhSach = sourceRegistrySeeds();
  assert.ok(findSourceNames(`${danhSach[1].realName}-x`, danhSach).length > 0, "tự kiểm: bộ tìm phải nhận diện được tên thật");
  const ban = readFileSync(join(REPO, "scripts", "thu-duoi-s06.sh"), "utf8");
  const nhan = [...ban.matchAll(/(?:buoc_ghi|buoc) (\S+) /g)].map((m) => m[1]).filter((x) => !x.startsWith('"'));
  assert.ok(nhan.includes("cat-moc") && nhan.includes("thu"), `regex phải bắt được nhãn thật (bắt được ${JSON.stringify(nhan)})`);
  const tacVu = ban.match(/^TAC_VU=(\S+)/m)?.[1];
  assert.ok(tacVu, "tệp bọc phải khai TAC_VU (tên tác vụ trong dòng ghim)");
  for (const x of [...nhan, tacVu]) assert.deepEqual(findSourceNames(x, danhSach), [], `«${x}» phải gọi nguồn bằng mã, không bằng tên thật`);
});
