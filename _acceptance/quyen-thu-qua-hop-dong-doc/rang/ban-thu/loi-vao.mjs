// loi-vao.mjs — mười lối vào của bộ thu (bảng «Hiện trạng» của design doc) và cách gọi từng lối trong hộp thử.
// Tệp bọc tìm theo mẫu tên và dòng hỏi quyền, không ghi tên nguồn thật vào kho.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

/** Tệp `scripts/*-daily.sh` có dòng khớp `mau`; không đúng một tệp thì thước hỏng. */
function tepNgay(hop, mau) {
  const co = readdirSync(path.join(hop, "scripts")).filter((t) => t.endsWith("-daily.sh") && mau.test(readFileSync(path.join(hop, "scripts", t), "utf8")));
  if (co.length !== 1) throw new Error(`thước hỏng: ${co.length} tệp scripts/*-daily.sh khớp ${mau}`);
  return `scripts/${co[0]}`;
}
const hoi = (ma) => new RegExp(`(vong-doi|quyen-thu)\\.mjs"? +${ma}\\b`);

const ghi = (tep, chu) => { mkdirSync(path.dirname(tep), { recursive: true }); writeFileSync(tep, chu, { mode: 0o600 }); return tep; };

/** `viec` = lối còn cần danh sách việc trong DB, nên khi DB chết chỉ kiểm tới cổng quyền. */
export const LOI_VAO = [
  { ten: "S01 lượt tuần", nguon: "S01", tep: () => "pipeline/scripts/weekly-with-jitter.sh" },
  { ten: "S01 lượt thử", nguon: "S01", tep: (h) => tepNgay(h, hoi("S01")) },
  { ten: "S02", nguon: "S02", viec: true, tep: (h) => tepNgay(h, hoi("S02")) },
  { ten: "S05", nguon: "S05", donVi: true, tep: (h) => tepNgay(h, /S05_DAILY_ROOT/) },
  { ten: "S06 quét đủ", nguon: "S06", donVi: true, tep: (h) => tepNgay(h, hoi("S06")) },
  { ten: "S06 thu đuôi", nguon: "S06", donVi: true, viec: true, tep: () => "scripts/thu-duoi-s06.sh" },
  { ten: "S06 thu số", nguon: "S06", viec: true, tep: () => "scripts/thu-so-s06-run.sh" },
  { ten: "S08", nguon: "S08", tep: () => "scripts/s08-danh-muc/s08-weekly.sh" },
  { ten: "S09", nguon: "S09", tep: () => "scripts/s09-danh-ba-run.sh" },
  { ten: "S10", nguon: "S10", tep: () => "scripts/s10-bang-hang-run.sh" },
];

/** Biến môi trường và tệp cấu hình giả mà các tệp bọc đòi. `cong` = cổng của nhà cung cấp giả, `cdp` = cổng trình duyệt giả. */
export function moiTruong({ hop, nha, cong, cdp }) {
  const goc = `http://127.0.0.1:${cong}`;
  const kho = path.join(hop, "collector/snapshots/vn");
  ghi(path.join(nha, ".openclaw/credentials/oneinvest-agent.key"), "khoa-gia\n");
  ghi(path.join(nha, ".oneinvest/cloud.env"), "APIFY_TOKEN=gia\nAPIFY_ACTOR_ID=gia\n");
  ghi(path.join(nha, ".oneinvest/s08.env"), "S08_API_BASE=https://nguon-gia.invalid\nS08_EP_UNITS=/a\nS08_EP_CATALOG=/b\nS08_EP_DETAIL=/c\n");
  ghi(path.join(nha, ".config/onehub/s06-thu-so.env"), "S06_WEB_BASE=https://nguon-gia.invalid\n");
  const duAn = ghi(path.join(nha, "du-an.json"), "[]\n");
  ghi(path.join(nha, ".config/onehub/s09.env"), `S09_CHANNEL_BASE=https://nguon-gia.invalid\nS09_EP_INVENTORIES=/a\nS09_EP_BODY_MAU=x\nS09_QUY_CAN_DU_AN=${duAn}\n`);
  const s10 = ghi(path.join(nha, ".config/onehub/s10.env"), "S10_BASE=https://nguon-gia.invalid\n");
  const cli = path.join(hop, "collector/dist/cli.js");
  return {
    CONDUCT_WINDOW: "off", CONDUCT_JITTER: "0",
    APIFY_API: `${goc}/s05`, COLLECTOR_URL: `${goc}/kho-tin`,
    CHOTOT_API: `${goc}/s06`, CHOTOT_JITTER: "0", CHOTOT_MAX_PAGES: "1",
    S06_DUOI_API: `${goc}/s06`, S06_DUOI_KHONG_NGHI: "1", THU_DUOI_S06_VUNG: "hanoi hcmc",
    ONEHUB_TRINH_DUYET: "cft", ONEHUB_BROWSER_CFT: path.join(hop, "bin-gia/trinh-duyet"), S06_TIN_TRONG_NGAY: "4", S06_CDP_PORT: String(cdp),
    S09_NODE: process.execPath, S09_CLI: cli, S09_KHO_SNAP: kho,
    S10_NODE: process.execPath, S10_CLI: cli, S10_KHO_SNAP: kho,
    S10_HASH_DB: createHash("sha256").update(readFileSync(s10)).digest("hex").slice(0, 16),
  };
}

export const coTep = (hop, loi) => { try { return existsSync(path.join(hop, loi.tep(hop))); } catch { return false; } };
