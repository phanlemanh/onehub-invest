// Test công cụ ghép hai tệp state của bộ thu số (claudedp-0512-11) trên DỮ LIỆU GIẢ trong thư mục tạm.
// KHÔNG đụng DB, KHÔNG đụng hai tệp state thật, KHÔNG ghi vào ~/.oneinvest — đích luôn là thư mục tạm;
// tiến trình con chạy với HOME tạm. Viết TRƯỚC khi có công cụ (đỏ), rồi mới viết công cụ.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const TEP_CONG_CU = fileURLToPath(new URL("../gom-state-thu-so-s06.mjs", import.meta.url));
const TEP_RUNBOOK = fileURLToPath(new URL("../../collector/docs/runbook-thu-so-s06.md", import.meta.url));
const cc = await import("../gom-state-thu-so-s06.mjs"); // namespace import: hết hàm xuất của công cụ
const boThu = await import("../thu-so-s06.mjs"); // để ghim đích mặc định của công cụ bằng gốc của bộ thu

const sha = (b) => createHash("sha256").update(b).digest("hex");
const gocTam = () => mkdtempSync(join(tmpdir(), "gom-state-"));
const muc = (at, phone = null, status = "co-so") => ({ phone, status, at, ms: 1234 });
const viet = (dir, ten, duLieu) => {
  const p = join(dir, ten);
  writeFileSync(p, typeof duLieu === "string" ? duLieu : JSON.stringify(duLieu));
  return p;
};
const demDong = (dong, mau) => dong.filter((d) => mau.test(d)).length;

// ─── ghép thuần ───
test("ghepState: khoá chỉ ở một bên lấy bên đó; ở cả hai lấy mục có at mới hơn; hoà thì lấy mục có số, vẫn hoà thì bên mới; khoá cấp ngoài da_thu giữ cả hai", () => {
  const G = "2026-11-05T01:00:00.000Z";
  const cu = { phien_ban: 1, da_thu: {
    1: muc("2026-11-02T01:00:00.000Z", "+84900000001"), // chỉ ở cũ
    2: muc("2026-11-02T01:00:00.000Z", "+84900000002"), // mới hơn ở bên mới → bên mới thắng
    3: muc(G, "+84900000003", "het-han"),                // at của mới cũ hơn → bên cũ thắng
    4: muc(G),                                           // hoà giờ, không số cả hai → bên mới
    5: muc(G, "+84900000005"),                           // hoà giờ, chỉ cũ có số → bên cũ
    6: muc(G),                                           // hoà giờ, mới có số → bên mới
    7: muc(G, "+84900000007"),                           // hoà giờ, cả hai có số → bên mới
    9: muc(undefined, "+84900000009"),                   // cũ thiếu at → bên mới thắng
    10: muc(G, "+84900000010", "khong-nut"),             // chỉ ở cũ
  } };
  const moi = { cap_nhat: "x", da_thu: {
    2: muc("2026-12-05T01:00:00.000Z", "+84900000012"),
    3: muc("2026-11-03T01:00:00.000Z", "+84900000013"),
    4: muc(G, null, "het-han"),
    5: muc(G, null, "timeout"),
    6: muc(G, "+84900000016", "co-so"),
    7: muc(G, "+84900000017", "co-so"),
    8: muc(G, "+84900000018"),                           // chỉ ở mới
    9: muc(G, "+84900000019"),
  } };
  const { state, bang } = cc.ghepState(cu, moi);
  assert.deepEqual(Object.keys(state.da_thu).sort((a, b) => a - b), ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], "hợp đủ mười khoá");
  const s = state.da_thu;
  assert.equal(s[1].phone, "+84900000001", "chỉ ở cũ → cũ");
  assert.equal(s[10].status, "khong-nut", "chỉ ở cũ → cũ");
  assert.equal(s[8].phone, "+84900000018", "chỉ ở mới → mới");
  assert.equal(s[2].phone, "+84900000012", "cùng khoá, at mới hơn bên mới → mới");
  assert.equal(s[3].phone, "+84900000003", "cùng khoá, at mới hơn bên cũ → cũ");
  assert.equal(s[9].phone, "+84900000019", "cũ thiếu at → coi là cũ nhất → mới");
  assert.equal(s[4].status, "het-han", "hoà giờ, không số cả hai → bên mới");
  assert.equal(s[5].phone, "+84900000005", "hoà giờ, chỉ bên cũ có số → cũ");
  assert.equal(s[6].phone, "+84900000016", "hoà giờ, bên mới có số → mới");
  assert.equal(s[7].phone, "+84900000017", "hoà giờ, cả hai có số → bên mới");
  assert.equal(state.phien_ban, 1, "khoá cấp trên của bên cũ được giữ");
  assert.equal(state.cap_nhat, "x", "khoá cấp trên của bên mới được giữ");
  assert.deepEqual(bang, {
    cu: 9, moi: 8, chung: 7, chiCu: 2, chiMoi: 1, chungLayCu: 2, chungLayMoi: 5, hoa: 2,
    sauGhep: 10, coSo: 9, // có số tính theo phone, không theo trạng thái: mục 3 het-han vẫn có số
    theoTrangThai: { "co-so": 7, "het-han": 2, "khong-nut": 1 },
  });
});

test("ghepState: nguồn không phải đối tượng, thiếu da_thu, hay mục không phải đối tượng → ném lỗi", () => {
  assert.throws(() => cc.ghepState(null, { da_thu: {} }), /cũ/);
  assert.throws(() => cc.ghepState({ da_thu: [] }, { da_thu: {} }), /cũ/);
  assert.throws(() => cc.ghepState({ da_thu: {} }, { da_thu: { 1: "x" } }), /mới/);
  assert.throws(() => cc.ghepState({ da_thu: { 1: null } }, { da_thu: {} }), /cũ/);
});

// ─── chạy thử (mặc định) ───
test("chạy thử: in đủ số, sha256 trước và sau khớp, KHÔNG ghi gì — kể cả thư mục đích; hai nguồn không đổi", async () => {
  const tm = gocTam();
  try {
    const cu = viet(tm, "cu.json", { da_thu: { 1: muc("2026-11-02T01:00:00.000Z", "+84900000001"), 2: muc("2026-11-02T01:00:00.000Z", null, "het-han") } });
    const moi = viet(tm, "moi.json", { da_thu: { 3: muc("2026-12-05T01:00:00.000Z", "+84900000003") } });
    const truoc = { cu: sha(readFileSync(cu)), moi: sha(readFileSync(moi)) };
    const dich = join(tm, "goc-moi", "state.json");
    const dong = [];
    const ma = await cc.chayGom({ cu, moi, dich, ghi: false, ra: (s) => dong.push(s) });
    assert.equal(ma, 0);
    assert.equal(existsSync(dirname(dich)), false, "chạy thử không tạo thư mục đích");
    assert.equal(existsSync(dich), false, "chạy thử không ghi tệp đích");
    assert.match(dong.join("\n"), /nguồn cũ: .*cu\.json · 2 mục/);
    assert.match(dong.join("\n"), /nguồn mới: .*moi\.json · 1 mục/);
    assert.match(dong.join("\n"), /khoá chung: 0 · chỉ ở cũ: 2 · chỉ ở mới: 1/);
    assert.match(dong.join("\n"), /sau ghép: 3 mục · có số 2/);
    assert.match(dong.join("\n"), /theo trạng thái: co-so 2 · het-han 1/);
    assert.ok(dong.some((d) => d.includes(`sha256 cũ trước ${truoc.cu} · sau ${truoc.cu} · KHỚP`)), "in sha256 cũ trước và sau, khớp");
    assert.ok(dong.some((d) => d.includes(`sha256 mới trước ${truoc.moi} · sau ${truoc.moi} · KHỚP`)), "in sha256 mới trước và sau, khớp");
    assert.match(dong.join("\n"), /CHẠY THỬ — chưa ghi gì/);
    assert.equal(readFileSync(cu, "utf8"), JSON.stringify({ da_thu: { 1: muc("2026-11-02T01:00:00.000Z", "+84900000001"), 2: muc("2026-11-02T01:00:00.000Z", null, "het-han") } }), "nguồn cũ nguyên vẹn");
    assert.equal(sha(readFileSync(moi)), truoc.moi, "nguồn mới nguyên vẹn");
  } finally {
    rmSync(tm, { recursive: true, force: true });
  }
});

// ─── ghi thật (chỉ khi --ghi) ───
test("ghi: đích mới có nội dung ghép, không sót tệp tạm, hai nguồn không đổi, in sha256 tệp đích", async () => {
  const tm = gocTam();
  try {
    const cu = viet(tm, "cu.json", { da_thu: { 1: muc("2026-11-02T01:00:00.000Z", "+84900000001") } });
    const moi = viet(tm, "moi.json", { da_thu: { 1: muc("2026-12-05T01:00:00.000Z", "+84900000011"), 2: muc("2026-12-05T01:00:00.000Z") } });
    const truoc = { cu: sha(readFileSync(cu)), moi: sha(readFileSync(moi)) };
    const dich = join(tm, "goc-moi", "state.json");
    const dong = [];
    const ma = await cc.chayGom({ cu, moi, dich, ghi: true, ra: (s) => dong.push(s) });
    assert.equal(ma, 0);
    assert.deepEqual(readdirSync(dirname(dich)), ["state.json"], "trong thư mục đích chỉ có tệp đích — không sót tệp tạm");
    const noiDung = readFileSync(dich);
    assert.deepEqual(JSON.parse(noiDung.toString("utf8")).da_thu, {
      1: muc("2026-12-05T01:00:00.000Z", "+84900000011"), // cùng khoá, bên mới có at mới hơn
      2: muc("2026-12-05T01:00:00.000Z"),
    });
    assert.ok(dong.some((d) => d.includes(`ĐÃ GHI: ${dich}`) && d.includes(`sha256 ${sha(noiDung)}`)), "in đường đích và sha256 nội dung đã ghi");
    assert.equal(sha(readFileSync(cu)), truoc.cu, "nguồn cũ không đổi");
    assert.equal(sha(readFileSync(moi)), truoc.moi, "nguồn mới không đổi");
  } finally {
    rmSync(tm, { recursive: true, force: true });
  }
});

test("ghi: đích ĐÃ CÓ thì dừng (mã 3), không ghi đè, không sót tệp tạm", async () => {
  const tm = gocTam();
  try {
    const cu = viet(tm, "cu.json", { da_thu: { 1: muc("2026-11-02T01:00:00.000Z") } });
    const moi = viet(tm, "moi.json", { da_thu: {} });
    const dich = viet(tm, "state.json", "NỘI DUNG CŨ");
    const dong = [];
    const ma = await cc.chayGom({ cu, moi, dich, ghi: true, ra: (s) => dong.push(s) });
    assert.equal(ma, 3, "đích đã có → mã 3");
    assert.equal(readFileSync(dich, "utf8"), "NỘI DUNG CŨ", "đích nguyên vẹn");
    assert.deepEqual(readdirSync(tm).sort(), ["cu.json", "moi.json", "state.json"], "không sót tệp tạm");
    assert.match(dong.join("\n"), /đích đã có: .* — không ghi đè/);
  } finally {
    rmSync(tm, { recursive: true, force: true });
  }
});

test("nguồn đổi trong lúc chạy (sha256 trước khác sau) → dừng (mã 4), không ghi gì", async () => {
  const tm = gocTam();
  try {
    const cu = viet(tm, "cu.json", { da_thu: { 1: muc("2026-11-02T01:00:00.000Z") } });
    const moi = viet(tm, "moi.json", { da_thu: {} });
    let lan = 0;
    const doc = (p) => {
      // lần đọc thứ hai của nguồn mới (bước sha SAU) — đúng lúc ấy có lượt khác ghi vào tệp
      if (p === moi && ++lan === 2) writeFileSync(moi, JSON.stringify({ da_thu: { 9: muc("2026-12-05T01:00:00.000Z") } }));
      return readFileSync(p);
    };
    const dich = join(tm, "goc-moi", "state.json");
    const dong = [];
    const ma = await cc.chayGom({ cu, moi, dich, ghi: true, ra: (s) => dong.push(s), doc });
    assert.equal(ma, 4);
    assert.equal(existsSync(dirname(dich)), false, "chưa tạo thư mục đích");
    assert.match(dong.join("\n"), /LỆCH/);
    assert.match(dong.join("\n"), /nguồn đổi trong lúc chạy/);
  } finally {
    rmSync(tm, { recursive: true, force: true });
  }
});

test("nguồn hỏng (không phải JSON, thiếu da_thu) → dừng (mã 2), không ghi gì", async () => {
  const tm = gocTam();
  try {
    const moi = viet(tm, "moi.json", { da_thu: { 1: muc("2026-12-05T01:00:00.000Z") } });
    const dich = join(tm, "goc-moi", "state.json");
    const dong = [];
    const a = await cc.chayGom({ cu: viet(tm, "a.json", "{ không phải json"), moi, dich, ghi: true, ra: (s) => dong.push(s) });
    assert.equal(a, 2);
    const b = await cc.chayGom({ cu: viet(tm, "b.json", { khac: 1 }), moi, dich, ghi: true, ra: (s) => dong.push(s) });
    assert.equal(b, 2);
    assert.equal(existsSync(dirname(dich)), false, "không tạo thư mục đích");
    assert.equal(demDong(dong, /DỪNG — nguồn hỏng/), 2);
  } finally {
    rmSync(tm, { recursive: true, force: true });
  }
});

// ─── đích mặc định và dòng lệnh ───
test("đích mặc định của công cụ bằng đường state của bộ thu (cùng luật gốc, kể cả khi có S06_GOC hay S06_STATE_DIR)", () => {
  for (const env of [{}, { S06_GOC: "/kho/rieng" }, { S06_GOC: "/kho/rieng", S06_STATE_DIR: "/kho/khac" }]) {
    assert.equal(cc.dichMacDinh(env, "/nha/thu"), join(boThu.gocThuSo(env, "/nha/thu").STATE_DIR, "state.json"), JSON.stringify(env));
  }
  assert.throws(() => cc.dichMacDinh({ S06_GOC: "tuong-doi" }, "/nha/thu"), /tuyệt đối/);
});

test("dòng lệnh: thiếu nguồn → mã 64; mặc định là chạy thử (mã 0, không ghi gì dưới HOME); --ghi mới ghi", () => {
  const tm = gocTam();
  try {
    const cu = viet(tm, "cu.json", { da_thu: { 1: muc("2026-11-02T01:00:00.000Z") } });
    const moi = viet(tm, "moi.json", { da_thu: { 2: muc("2026-12-05T01:00:00.000Z") } });
    const env = { ...process.env, HOME: join(tm, "nha") };
    for (const k of ["S06_GOC", "S06_STATE_DIR", "S06_SNAP_ROOT", "S06_GOM_CU", "S06_GOM_MOI"]) delete env[k];
    const chay = (thamSo) => spawnSync(process.execPath, [TEP_CONG_CU, ...thamSo], { env, encoding: "utf8", timeout: 20_000 });
    const thieu = chay([]);
    assert.equal(thieu.status, 64, "thiếu hai nguồn → mã 64");
    assert.match(thieu.stderr, /--cu <tệp state cũ> --moi <tệp state mới>/);
    assert.equal(chay(["--cu", cu]).status, 64, "thiếu nguồn mới → mã 64");
    assert.equal(chay(["--cu", "tuong-doi/a.json", "--moi", moi]).status, 64, "nguông tương đối → mã 64");
    const thu = chay(["--cu", cu, "--moi", moi]);
    assert.equal(thu.status, 0);
    assert.match(thu.stdout, /CHẠY THỬ — chưa ghi gì/);
    assert.match(thu.stdout, /sau ghép: 2 mục/);
    assert.equal(existsSync(join(env.HOME, ".oneinvest")), false, "chạy thử không ghi gì dưới HOME — kể cả thư mục");
    const dich = join(tm, "goc-moi", "state.json");
    const ghi = chay(["--cu", cu, "--moi", moi, "--dich", dich, "--ghi"]);
    assert.equal(ghi.status, 0, `--ghi: thoát 0 — chữ ra: ${(ghi.stdout + ghi.stderr).slice(-300)}`);
    assert.match(ghi.stdout, /ĐÃ GHI:/);
    assert.equal(Object.keys(JSON.parse(readFileSync(dich, "utf8")).da_thu).length, 2);
    assert.equal(existsSync(join(env.HOME, ".oneinvest")), false, "có --dich thì không đụng HOME");
    const lanHai = chay(["--cu", cu, "--moi", moi, "--dich", dich, "--ghi"]);
    assert.equal(lanHai.status, 3, "đích đã có → mã 3");
    assert.match(lanHai.stdout, /đích đã có/);
  } finally {
    rmSync(tm, { recursive: true, force: true });
  }
});

test("tĩnh: công cụ không suy đường theo checkout, mặc định là chạy thử; runbook có đủ hai vị trí cũ và không có địa chỉ ngoài máy", () => {
  const ma = readFileSync(TEP_CONG_CU, "utf8");
  assert.doesNotMatch(ma, /join\(ROOT, "state"/, "không ghim đường theo checkout");
  assert.match(ma, /ghi = false/, "mặc định của chayGom là KHÔNG ghi");
  assert.match(ma, /linkSync\(tam, dich\)/, "đích được công bố bằng link (nguyên tử, không ghi đè), không phải rename đè");
  assert.ok(existsSync(TEP_RUNBOOK), "có runbook của bộ thu số");
  const rb = readFileSync(TEP_RUNBOOK, "utf8");
  assert.match(rb, /onehub-invest-zcode\/state\/seller-v5/, "runbook nêu vị trí bản thu thô cũ ở worktree ZV");
  assert.match(rb, /onehub-invest\/state\/seller-v5/, "runbook nêu vị trí bản thu thô cũ ở checkout chính");
  assert.match(rb, /không chép, không dời/);
  assert.match(rb, /gom-state-thu-so-s06\.mjs --cu/, "runbook có lệnh chạy thử của công cụ");
  assert.doesNotMatch(rb, /https?:\/\/(?!localhost|127\.0\.0\.1)/, "runbook không có địa chỉ ngoài máy");
});
