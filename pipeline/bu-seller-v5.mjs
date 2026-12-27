// bu-seller-v5.mjs — bù snapshot v5 cho tin CÓ SỐ trong state nhưng stg chưa
// có (0211-15: 71 số lượt 08:xx/09:xx UTC bị flush thiếu vì chạy code cũ).
// KHÔNG gọi nguồn: chỉ đọc state.json + stg, ghi một bản v5 (đường hienSo —
// importer seller-only) rồi nạp. Tái dùng: chạy lại chỉ bù phần còn thiếu.
// Kèm đối chiếu state↔stg cuối lượt: in lệch để không mất số âm thầm nữa.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import { gzipSync } from "node:zlib";
import { join, dirname } from "node:path";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { importDir } from "./import-chotot.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const STATE_F = join(ROOT, "state", "thu-so-s06", "state.json");
const SNAP_ROOT = join(ROOT, "state", "seller-v5");
const DB_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";

// BT4 lần 2 (claudedp-2512-9): phần đọc state + nối DB chỉ chạy khi CHẠY TRỰC TIẾP tệp này
// (test bên thu import hàm dựng/ghi — không được đụng state thật hay DB).
// BT4 lần 2 (MỞ LẠI 2512-9): so ĐƯỜNG THẬT (realpathSync) — gọi qua đường nối tắt
// (thư mục cũ nhiều lịch còn dùng) thì pathToFileURL so bằng chuỗi là SAI vế, lệnh
// thoát 0 mà không thu gì.
const laChayTiep = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);

/** state đọc lúc chạy trực tiếp; test import chỉ dùng hằng đường. */
const state = laChayTiep ? JSON.parse(await readFile(STATE_F, "utf8")) : { da_thu: {} };
const client = laChayTiep ? new pg.Client({ connectionString: DB_URL }) : null;
if (client) await client.connect();

// BT4 lần 2 (claudedp-2512-9): hàm dựng bản ghi + hàm ghi — tách nguyên khối item
// và khối ghi manifest, main và test bên thu dùng chung (mỗi neo đúng một chỗ).
export function dungItemsBu(thieu, accCua) {
  return thieu.map(([list_id, x]) => ({
    source: "chotot-ads",
    sourceId: `ct-${String(list_id)}`,
    kind: "ad",
    fetchedAt: x.at,
    // BT4 lần 2 (claudedp-2512-9): mã tin viết DẠNG CHỮ — hợp đồng v5 khai list_id
    // chuỗi (đếm 4.855 bản ghi kho riêng); trước đây ghi số nên lệch kiểu khi nạp.
    payload: { list_id: String(list_id) },
    seller: {
      accountRef: accCua.get(String(list_id)) ? `S06:${accCua.get(String(list_id))}` : null,
      displayName: null, // importer tự điền từ payload.account_name của chính dòng
      phone: x.phone,
      phoneStatus: "available",
      seenAt: x.at,
    },
  }));
}

/** Ghi một bản v5 (đường hienSo → nạp seller-only). Trả { dir, snapshotId }; không nạp DB. */
export async function ghiSnapshotBu(items, { snapRoot = SNAP_ROOT, bayGio = () => new Date() } = {}) {
  const ts = bayGio().toISOString().replace(/[:.]/g, "").slice(0, 17);
  const snapshotId = `vn__chotot-ads__${ts}bu`;
  const dir = join(snapRoot, "vn", snapshotId);
  await mkdir(dir, { recursive: true });
  const gz = gzipSync(Buffer.from(JSON.stringify(items)));
  await writeFile(join(dir, "items-0001.json.gz"), gz);
  await writeFile(
    join(dir, "manifest.json"),
    JSON.stringify(
      {
        schemaVersion: 5, snapshotId, city: "vn", source: "chotot-ads",
        startedAt: bayGio().toISOString(), finishedAt: bayGio().toISOString(),
        counts: { items: items.length, failed: 0 },
        coverage: { discovered: items.length, captured: items.length, failed: 0, methods: { hienSo: items.length }, notes: ["bù từ state — không gọi nguồn (0211-15)"] },
        files: [{ name: "items-0001.json.gz", sha256: createHash("sha256").update(gz).digest("hex"), bytes: gz.length }],
      },
      null,
      2,
    ),
  );
  return { dir, snapshotId };
}

async function chayBu() {
  // 1. Đối chiếu: state có số ↔ stg có số
  const stgCoSo = new Set(
    (await client.query("SELECT list_id FROM stg_chotot_ads WHERE seller->>'phone' LIKE '+84%'")).rows.map((r) => String(r.list_id)),
  );
  const stateCoSo = Object.entries(state.da_thu).filter(([, x]) => x.phone);
  const thieu = stateCoSo.filter(([id]) => !stgCoSo.has(String(id)));
  console.log(`đối chiếu: state ${stateCoSo.length} số · stg ${stgCoSo.size} số · thiếu ở stg: ${thieu.length}`);
  if (thieu.length === 0) {
    await client.end();
    console.log("không thiếu — không cần bù");
    return;
  }

  // 2. Ghép accountRef từ chính stg (không gọi nguồn)
  const ids = thieu.map(([id]) => Number(id));
  const rows = (
    await client.query("SELECT list_id, payload->>'account_id' AS account_id FROM stg_chotot_ads WHERE list_id = ANY($1::bigint[])", [ids])
  ).rows;
  const accCua = new Map(rows.map((r) => [String(r.list_id), r.account_id]));

  // 3. Ghi một bản v5 (đường hienSo → nạp seller-only) rồi nạp ngay
  const items = dungItemsBu(thieu, accCua);
  const { dir: dirGhi, snapshotId } = await ghiSnapshotBu(items, { snapRoot: SNAP_ROOT });
  console.log(`bản bù ${snapshotId}: ${items.length} items (state→stg, 0 lời gọi nguồn)`);
  await importDir(client, dirGhi);
  await client.end();
}

if (laChayTiep) await chayBu();
