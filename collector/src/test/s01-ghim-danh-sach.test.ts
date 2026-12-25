import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { chmod, copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { readdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";

import * as boThu from "../collectors/airbnb-listing.js";

/**
 * claudedp-2112-12 — lượt tuần S01 bỏ sót chi tiết. Mỗi lô chi tiết là một tiến trình riêng và lấy hàng đợi từ bản
 * danh sách (snapshot discovery) mới nhất theo tên; bản thử 20:00 hằng ngày (1 trang, 18 căn) xếp sau bản tuần
 * (15 trang, 246 căn), nên từ lô đầu chạy sau 20:00:05 hàng đợi chỉ còn bản thử. Lượt 20/12: còn 7 căn thay vì 110,
 * rồi 19 lô rỗng vì script tuần không dừng. Ở đây: hàm chọn bản (thuần), collect() thật với trình duyệt giả trên
 * hình 20/12 dựng lại, và script tuần thật chạy bằng npm giả, sleep giả, finalize giả. Không mở trình duyệt, không
 * gọi nguồn, không ghi snapshot thật. Tên bản suy từ id của bộ thu nên test không chép tên nguồn.
 */

const { airbnbListing } = boThu;
/** Hàm chọn bản — đọc qua bảng tên để tệp này biên dịch được cả trên mã cũ (lúc đó các ca dưới đỏ). */
const pickDiscoveryDir = (boThu as unknown as { pickDiscoveryDir?: (dirs: readonly string[], pin?: string) => string })
  .pickDiscoveryDir;

const DISCOVERY_ID = airbnbListing.id.replace(/-listing$/u, "-discovery");
const BIEN_GHIM = "S01_DISCOVERY_SNAPSHOT";
/** Tên hai bản của ngày 20/12: bản tuần (sớm hơn) và bản thử 20:00 (xếp sau theo tên). */
const TEN_TUAN = `hanoi__${DISCOVERY_ID}__2026-12-20T125849571`;
const TEN_THU = `hanoi__${DISCOVERY_ID}__2026-12-20T130005660`;

/** Hình 20/12: bản tuần 246 căn, checkpoint đã thu 136 căn của bản tuần; bản thử 18 căn, trong đó 11 căn đã thu,
 *  7 căn chưa. */
const TUAN = Array.from({ length: 246 }, (_, i) => `w${String(i + 1).padStart(3, "0")}`);
const DA_THU = TUAN.slice(0, 136);
const THU = [...TUAN.slice(0, 11), "w200", "w201", "w210", "w211", "w220", "w221", "w230"];

// ---------- hàm chọn bản ----------

test("pickDiscoveryDir: không ghim → bản mới nhất theo tên, như trước", () => {
  assert.equal(typeof pickDiscoveryDir, "function", "bộ thu phải xuất hàm chọn bản");
  assert.equal(pickDiscoveryDir?.([TEN_TUAN, TEN_THU]), TEN_THU);
});

test("pickDiscoveryDir: ghim → đúng bản được ghim dù có bản xếp sau (hình 20/12: bản tuần trước, bản thử sau)", () => {
  assert.equal(pickDiscoveryDir?.([TEN_TUAN, TEN_THU], TEN_TUAN), TEN_TUAN);
});

test("pickDiscoveryDir: ghim tên không có trong thư mục thì ném lỗi — không lặng lẽ rơi về bản mới nhất", () => {
  assert.throws(
    () => pickDiscoveryDir?.([TEN_TUAN, TEN_THU], `hanoi__${DISCOVERY_ID}__2026-12-19T000000000`),
    /bản danh sách được ghim không có/u,
  );
});

// ---------- collect() thật với trình duyệt giả ----------

type CheckpointGia = {
  get: <T>(key: string) => T | undefined;
  set: (key: string, value: unknown) => void;
  save: () => Promise<void>;
};

function memCheckpoint(banDau: Record<string, unknown> = {}): CheckpointGia {
  const kho = new Map<string, unknown>(Object.entries(banDau));
  return {
    get: <T>(key: string): T | undefined => kho.get(key) as T | undefined,
    set: (key, value) => void kho.set(key, value),
    save: async () => {},
  };
}

async function gocSnapshotTam(cacBan: Record<string, string[]>): Promise<{ snapshotRoot: string; don: () => Promise<void> }> {
  const snapshotRoot = await mkdtemp(join(tmpdir(), "s01-ghim-"));
  for (const [ten, ids] of Object.entries(cacBan)) {
    const dir = join(snapshotRoot, "hanoi", ten);
    await mkdir(dir, { recursive: true });
    await writeFile(
      join(dir, "items-0001.json.gz"),
      gzipSync(Buffer.from(JSON.stringify(ids.map((sourceId) => ({ sourceId }))), "utf8")),
    );
  }
  return { snapshotRoot, don: () => rm(snapshotRoot, { recursive: true, force: true }) };
}

/** Chạy collect() thật với trình duyệt giả: thay chromium.launch trên bản thể của playwright-core (không mở Chrome).
 *  Trang giả luôn là một căn còn sống. Gỡ các biến đường chạy khỏi môi trường ngoài trong lúc test. */
async function collectGia(args: { checkpoint: CheckpointGia; snapshotRoot: string; ghim?: string; idFile?: string }) {
  const dongLog: string[] = [];
  const goi: string[] = [];
  const mo = { so: 0 };
  let idHienTai = "";
  const page = {
    waitForResponse: async () => null,
    goto: async (url: string) => {
      idHienTai = String(new URL(url).pathname.split("/").pop() ?? "");
      goi.push(idHienTai);
      return { status: () => 200 };
    },
    evaluate: async () => {},
    $eval: async () => '{"song":1}',
    title: async () => "Trang giả",
  };
  const launchGoc = chromium.launch;
  const launchGia = async () => {
    mo.so++;
    return { newPage: async () => page, close: async () => {} };
  };
  chromium.launch = launchGia as never;
  assert.equal(chromium.launch, launchGia, "phải thay được chromium.launch trước khi gọi collect() — không được mở Chrome thật");
  const cuTep = process.env.S01_LISTING_ID_FILE;
  const cuGhim = process.env[BIEN_GHIM];
  const cuQuyMo = Object.entries(process.env).filter(([k]) => /LISTING_BATCH$/u.test(k));
  for (const [k] of cuQuyMo) delete process.env[k];
  if (args.idFile) process.env.S01_LISTING_ID_FILE = args.idFile;
  else delete process.env.S01_LISTING_ID_FILE;
  if (args.ghim) process.env[BIEN_GHIM] = args.ghim;
  else delete process.env[BIEN_GHIM];
  try {
    const ketQua = await airbnbListing.collect({
      city: { id: "hanoi", name: "Hà Nội", country: "vn", center: [105.8, 21.0] },
      checkpoint: args.checkpoint,
      rateLimit: { take: async () => {} },
      log: (...a: unknown[]) => void dongLog.push(a.join(" ")),
      paths: { snapshotRoot: args.snapshotRoot, stateDir: tmpdir() },
    } as never);
    return { ...ketQua, dongLog, goi, mo: mo.so };
  } finally {
    chromium.launch = launchGoc;
    if (cuTep === undefined) delete process.env.S01_LISTING_ID_FILE;
    else process.env.S01_LISTING_ID_FILE = cuTep;
    if (cuGhim === undefined) delete process.env[BIEN_GHIM];
    else process.env[BIEN_GHIM] = cuGhim;
    for (const [k, v] of cuQuyMo) process.env[k] = v;
  }
}

test("collect (hàng đợi cũ) — dựng lại 20/12: ghim bản tuần thì còn 110 căn, lô đầu 25 căn, còn 85 căn cho lần sau", async () => {
  const goc = await gocSnapshotTam({ [TEN_TUAN]: TUAN, [TEN_THU]: THU });
  try {
    const kq = await collectGia({ checkpoint: memCheckpoint({ doneIds: DA_THU }), snapshotRoot: goc.snapshotRoot, ghim: TEN_TUAN });
    assert.ok(kq.dongLog.includes(`discovery=246 (từ ${TEN_TUAN}), đã fetch=136, còn=110`), kq.dongLog.join("\n"));
    assert.equal(kq.items.length, 25);
    assert.equal(kq.goi.length, 25, "lô đầu gọi đúng 25 trang");
    assert.equal(kq.coverage.discovered, 246);
    assert.match((kq.coverage.notes ?? [])[0] ?? "", /batch 25\/110 còn lại; còn 85 id cho lần chạy sau/u);
    const meta = (kq.items[0]?.meta ?? {}) as { discoverySnapshot?: string };
    assert.equal(meta.discoverySnapshot, TEN_TUAN, "item ghi rõ xuất phát từ bản được ghim");
  } finally {
    await goc.don();
  }
});

test("collect (hàng đợi cũ) — dựng lại 20/12: không ghim thì còn 7 căn (như lượt thật ngày ấy), lô 7/7", async () => {
  const goc = await gocSnapshotTam({ [TEN_TUAN]: TUAN, [TEN_THU]: THU });
  try {
    const kq = await collectGia({ checkpoint: memCheckpoint({ doneIds: DA_THU }), snapshotRoot: goc.snapshotRoot });
    assert.ok(kq.dongLog.includes(`discovery=18 (từ ${TEN_THU}), đã fetch=136, còn=7`), kq.dongLog.join("\n"));
    assert.equal(kq.items.length, 7);
    assert.equal(kq.coverage.discovered, 18);
    assert.match((kq.coverage.notes ?? [])[0] ?? "", /batch 7\/7 còn lại; còn 0 id cho lần chạy sau/u);
  } finally {
    await goc.don();
  }
});

test("collect (hàng đợi cũ): ghim tên không có thì ném lỗi, không mở trình duyệt, không gọi trang nào", async () => {
  const goc = await gocSnapshotTam({ [TEN_TUAN]: TUAN, [TEN_THU]: THU });
  try {
    await assert.rejects(
      collectGia({
        checkpoint: memCheckpoint({ doneIds: DA_THU }),
        snapshotRoot: goc.snapshotRoot,
        ghim: `hanoi__${DISCOVERY_ID}__2026-12-19T000000000`,
      }),
      /bản danh sách được ghim không có/u,
    );
  } finally {
    await goc.don();
  }
});

test("collect (tệp ID): có biến ghim vẫn theo tệp ID — thứ tự ưu tiên như trước", async () => {
  const goc = await gocSnapshotTam({ [TEN_TUAN]: TUAN, [TEN_THU]: THU });
  const dir = await mkdtemp(join(tmpdir(), "s01-ghim-tep-"));
  const idFile = join(dir, "ds.txt");
  await writeFile(idFile, "1001\n", "utf8");
  try {
    const kq = await collectGia({
      checkpoint: memCheckpoint(),
      snapshotRoot: goc.snapshotRoot,
      ghim: TEN_TUAN,
      idFile,
    });
    assert.ok(kq.dongLog[0]?.startsWith("hàng đợi=1 (từ id-file:ds.txt)"), kq.dongLog.join("\n"));
    assert.deepEqual(kq.goi, ["1001"]);
  } finally {
    await rm(dir, { recursive: true, force: true });
    await goc.don();
  }
});

// ---------- script tuần thật: npm giả, sleep giả, finalize giả ----------

const TUAN_SCRIPT = fileURLToPath(new URL("../../../pipeline/scripts/weekly-collect.sh", import.meta.url));

type CayTuan = {
  root: string;
  bin: string;
  logDir: string;
  keHoach: string;
  ghim: string;
  goi: string;
  dem: string;
  don: () => Promise<void>;
};

/** Dựng một cây monorepo giả chỉ có script tuần (bản thật, chép nguyên) và finalize giả; `npm` và `sleep` giả nằm
 *  trước trong PATH. npm giả đọc --city/--source, in đầu ra theo kế hoạch và ghi lại biến ghim mỗi lần gọi lô. */
async function cayTuanTam(): Promise<CayTuan> {
  const root = await mkdtemp(join(tmpdir(), "s01-luat-tuan-"));
  const bin = join(root, "bin");
  const logDir = join(root, "logs");
  const keHoach = join(root, "ke-hoach.txt");
  const ghim = join(root, "ghim.txt");
  const goi = join(root, "goi.txt");
  const dem = join(root, "dem.txt");
  await mkdir(join(root, "pipeline", "scripts"), { recursive: true });
  await mkdir(join(root, "collector"), { recursive: true });
  await mkdir(bin, { recursive: true });
  await mkdir(logDir, { recursive: true });
  await copyFile(TUAN_SCRIPT, join(root, "pipeline", "scripts", "weekly-collect.sh"));
  await writeFile(join(root, "pipeline", "finalize-hanoi.sh"), '#!/usr/bin/env bash\necho "FINALIZE ĐÃ CHẠY"\n', "utf8");
  await writeFile(
    join(bin, "npm"),
    [
      "#!/usr/bin/env bash",
      "city=\"\"; src=\"\"",
      "while [ $# -gt 0 ]; do",
      "  case \"$1\" in",
      "    --city) city=\"$2\"; shift 2 ;;",
      "    --source) src=\"$2\"; shift 2 ;;",
      "    *) shift ;;",
      "  esac",
      "done",
      "echo \"$src\" >> \"$FAKE_GOI\"",
      "case \"$src\" in",
      "  \"$FAKE_DISCOVERY_ID\")",
      "    echo \"[$src/$city] start\"",
      "    [ -n \"${FAKE_DISCOVERY_DONE:-}\" ] && echo \"$FAKE_DISCOVERY_DONE\"",
      "    exit \"${FAKE_DISCOVERY_RC:-0}\" ;;",
      "  \"$FAKE_LISTING_ID\")",
      "    k=$(cat \"$FAKE_DEM\" 2>/dev/null || echo 0); k=$((k + 1)); echo \"$k\" > \"$FAKE_DEM\"",
      "    echo \"${S01_DISCOVERY_SNAPSHOT:-<không>}\" >> \"$FAKE_GHIM\"",
      "    n=$(sed -n \"${k}p\" \"$FAKE_KE_HOACH\"); n=\"${n:-99}\"",
      "    echo \"[$src/$city] start\"",
      "    if [ \"$n\" = \"skip\" ]; then echo \"[$src/$city] skip: vượt cap ngày\"; exit 0; fi",
      "    echo \"[$src/$city] done: $n items, 1 file(s) → gia-$k\" ;;",
      "esac",
      "",
    ].join("\n"),
    "utf8",
  );
  await writeFile(join(bin, "sleep"), "#!/usr/bin/env bash\nexit 0\n", "utf8");
  await chmod(join(bin, "npm"), 0o755);
  await chmod(join(bin, "sleep"), 0o755);
  return { root, bin, logDir, keHoach, ghim, goi, dem, don: () => rm(root, { recursive: true, force: true }) };
}

const dongCua = async (tep: string): Promise<string[]> => {
  const s = await readFile(tep, "utf8").catch(() => "");
  return s === "" ? [] : s.trimEnd().split("\n");
};

/** Dòng tổng kết của một lượt bộ thu — lấy từ chính mã nguồn scheduler.ts rồi thay ô bằng giá trị mẫu. Khoá hình dạng
 *  script tuần đang đọc tên bản: bộ thu đổi dòng này thì ca ghim đỏ ở đây, không chờ tới lượt tuần mới biết. */
async function dongTongKet(items: number, files: number, snapshotId: string): Promise<string> {
  const s = await readFile(fileURLToPath(new URL("../../src/core/scheduler.ts", import.meta.url)), "utf8");
  const m = s.match(/`([^`]*file\(s\)[^`]*)`/u);
  assert.ok(m, "scheduler.ts phải còn dòng tổng kết có «file(s)»");
  const giaTri: Record<string, string> = {
    "manifest.counts.items": String(items),
    "manifest.files.length": String(files),
    "manifest.snapshotId": snapshotId,
  };
  let soO = 0;
  const dong = m[1].replace(/\$\{([^}]+)\}/gu, (_toanBo, bieuThuc: string) => {
    soO++;
    assert.ok(bieuThuc in giaTri, `scheduler.ts đổi hình dạng dòng tổng kết (ô mới «${bieuThuc}») — sửa script tuần kèm`);
    return giaTri[bieuThuc];
  });
  assert.equal(soO, Object.keys(giaTri).length, "scheduler.ts đổi số ô của dòng tổng kết — sửa script tuần kèm");
  return dong;
}

/** Chạy script tuần thật trong cây giả. Trả về mã thoát, nội dung log tuần, số lô chi tiết đã gọi và biến ghim
 *  của từng lô. Discovery giả in dòng tổng kết theo đúng hình dạng bộ thu thật. */
async function chayTuan(cay: CayTuan, moiTruong: Record<string, string> = {}) {
  const dongDiscovery = moiTruong.FAKE_DISCOVERY_DONE ?? `[${DISCOVERY_ID}/hanoi] ${await dongTongKet(246, 1, TEN_TUAN)}`;
  const r = spawnSync("bash", [join(cay.root, "pipeline", "scripts", "weekly-collect.sh"), "hanoi"], {
    env: {
      ...process.env,
      PATH: `${cay.bin}:${process.env.PATH ?? ""}`,
      LOG: cay.logDir,
      FAKE_GOI: cay.goi,
      FAKE_DEM: cay.dem,
      FAKE_GHIM: cay.ghim,
      FAKE_KE_HOACH: cay.keHoach,
      FAKE_DISCOVERY_ID: DISCOVERY_ID,
      FAKE_LISTING_ID: airbnbListing.id,
      FAKE_DISCOVERY_DONE: dongDiscovery,
      ...moiTruong,
    },
    encoding: "utf8",
  });
  const ten = (await readdir(cay.logDir)).find((f) => f.startsWith("weekly-hanoi-"));
  const log = ten ? await readFile(join(cay.logDir, ten), "utf8") : "";
  const ds = await dongCua(cay.goi);
  return { status: r.status, log, soLo: ds.filter((s) => s === airbnbListing.id).length, ghim: await dongCua(cay.ghim) };
}

/** Kế hoạch đầu ra của từng lô chi tiết (một dòng mỗi lô): số item, hoặc «skip» = lô bị bộ thu bỏ qua. */
const keHoach = (cay: CayTuan, cacSo: Array<number | "skip">): Promise<void> =>
  writeFile(cay.keHoach, `${cacSo.join("\n")}\n`, "utf8");

test("script tuần: lô ra 0 item thì dừng ngay, không chạy lô kế, finalize vẫn chạy một lần", async () => {
  const cay = await cayTuanTam();
  try {
    await keHoach(cay, [25, 25, 0, 25]);
    const kq = await chayTuan(cay);
    assert.equal(kq.status, 0, kq.log);
    assert.equal(kq.soLo, 3, `chỉ chạy 3 lô (kế hoạch 25, 25, 0, 25)\n${kq.log}`);
    assert.match(kq.log, /lô 3 ra 0 item .*— dừng vòng lô, không ghi thêm bản rỗng/u);
    assert.equal(kq.log.split("FINALIZE ĐÃ CHẠY").length - 1, 1);
  } finally {
    await cay.don();
  }
});

test("script tuần: lô đầu đã 0 item thì chạy đúng một lô (lượt 20/12 lẽ ra 1 bản rỗng thay vì 19)", async () => {
  const cay = await cayTuanTam();
  try {
    await keHoach(cay, [0]);
    const kq = await chayTuan(cay);
    assert.equal(kq.soLo, 1, kq.log);
  } finally {
    await cay.don();
  }
});

test("script tuần: mọi lô đều có item thì vẫn chạy đủ 20 lô — không đổi số lô", async () => {
  const cay = await cayTuanTam();
  try {
    await keHoach(cay, Array.from({ length: 20 }, () => 25));
    const kq = await chayTuan(cay);
    assert.equal(kq.soLo, 20, kq.log);
    assert.doesNotMatch(kq.log, /ra 0 item/u);
  } finally {
    await cay.don();
  }
});

test("script tuần: lô bị bỏ qua (không có dòng done) thì cũng dừng vòng lô", async () => {
  const cay = await cayTuanTam();
  try {
    await keHoach(cay, [25, "skip", 25]);
    const kq = await chayTuan(cay);
    assert.equal(kq.soLo, 2, kq.log);
  } finally {
    await cay.don();
  }
});

test("script tuần: ghim tên bản discovery vừa ghi cho mọi lô — bản thử 20:00 không đè được", async () => {
  const cay = await cayTuanTam();
  try {
    await keHoach(cay, [25, 25, 0]);
    const kq = await chayTuan(cay);
    assert.match(kq.log, new RegExp(`ghim bản danh sách cho vòng lô: ${TEN_TUAN}`, "u"));
    assert.deepEqual(kq.ghim, [TEN_TUAN, TEN_TUAN, TEN_TUAN], "mỗi lô nhận đúng tên bản tuần");
  } finally {
    await cay.don();
  }
});

test("script tuần: discovery không in tên bản thì bỏ qua vòng lô chi tiết, vẫn chạy finalize", async () => {
  const cay = await cayTuanTam();
  try {
    await keHoach(cay, [25]);
    const kq = await chayTuan(cay, { FAKE_DISCOVERY_DONE: "" });
    assert.equal(kq.status, 0, kq.log);
    assert.equal(kq.soLo, 0, "không lô nào chạy khi không biết ghim bản nào");
    assert.match(kq.log, /không lấy được tên bản danh sách từ đầu ra discovery/u);
    assert.equal(kq.log.split("FINALIZE ĐÃ CHẠY").length - 1, 1);
  } finally {
    await cay.don();
  }
});

test("script tuần: discovery lỗi thì dừng, không chạy lô, không chạy finalize (như trước)", async () => {
  const cay = await cayTuanTam();
  try {
    await keHoach(cay, [25]);
    const kq = await chayTuan(cay, { FAKE_DISCOVERY_RC: "1" });
    assert.equal(kq.status, 1);
    assert.equal(kq.soLo, 0);
    assert.doesNotMatch(kq.log, /FINALIZE ĐÃ CHẠY/u);
  } finally {
    await cay.don();
  }
});
