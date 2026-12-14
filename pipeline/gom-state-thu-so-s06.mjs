// gom-state-thu-so-s06.mjs — ghép hai tệp state của bộ thu số S06 thành một tệp ở gốc cố định (claudedp-0512-11).
// Chuẩn bị gom theo phán GS cho claudedp-0512-10: trước 03/12 lượt chạy tay từ worktree khác, từ 03/12 lịch chạy
// từ checkout chính → hai state rời nhau (state và kho bản thu trước đây suy theo checkout gọi). Công cụ này CHỈ
// ghép tệp state; hai kho bản thu thô cũ ĐỂ NGUYÊN chỗ, không chép, không dời (runbook của bộ thu số).
//
// Luật:
//   • Nguồn CHỈ ĐỌC: in sha256 hai tệp nguồn TRƯỚC và SAU khi ghép — phải bằng nhau; khác thì dừng, không ghi
//     (có lượt nào đang ghi vào nguồn).
//   • Mặc định là CHẠY THỬ: chỉ in số, không ghi gì — kể cả thư mục đích.
//   • `--ghi` mới ghi: ghi ra tên tạm trong thư mục đích rồi công bố; đích ĐÃ CÓ thì DỪNG, không ghi đè.
//     Công bố bằng link (nguyên tử, đích đã xuất hiện thì EEXIST) — rename thuần sẽ ghi đè im lặng.
//   • Ghép: khoá chỉ ở một bên → lấy bên đó; ở cả hai → lấy mục có giờ (at) mới hơn; hoà → mục có số (phone);
//     vẫn hoà → bên mới (đang dùng). Khoá cấp trên ngoài da_thu gộp thẳng, bên mới thắng khi trùng tên.
// Lượt GHI THẬT chỉ làm khi có GIAO riêng (sau khi PR gốc cố định vào main, sau lượt 08:00 VN, trong cùng quãng
// yên với lượt kéo main) — xem collector/docs/runbook-thu-so-s06.md.
//
// Dùng:
//   node pipeline/gom-state-thu-so-s06.mjs --cu <tệp state cũ> --moi <tệp state mới> [--dich <tệp đích>] [--ghi]
//   Hai nguồn bắt buộc, đường tuyệt đối (hoặc env S06_GOM_CU, S06_GOM_MOI). Đích mặc định:
//   <gốc của bộ thu>/state.json — cùng gốc với thu-so-s06.mjs (S06_STATE_DIR, rồi S06_GOC, rồi HOME).
// Mã thoát: 0 xong (hoặc chạy thử) · 2 nguồn hỏng · 3 đích đã có · 4 nguồn đổi trong lúc chạy · 64 tham số sai.
import { createHash, randomUUID } from "node:crypto";
import {
  closeSync, existsSync, fsyncSync, linkSync, mkdirSync, openSync, readFileSync, realpathSync, renameSync, rmSync,
  unlinkSync, writeSync,
} from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";

export const MA = Object.freeze({ OK: 0, NGUON_HONG: 2, DICH_CO_ROI: 3, NGUON_DOI: 4, THAM_SO: 64 });

/** Đích mặc định: cùng luật gốc với bộ thu số (gocThuSo trong thu-so-s06.mjs) — tệp test ghim hai bên bằng nhau. */
export function dichMacDinh(env = process.env, nha = homedir()) {
  const goc = env.S06_STATE_DIR ?? env.S06_GOC ?? join(nha, ".oneinvest", "thu-so-s06");
  if (!isAbsolute(goc)) throw new Error("S06_GOC, S06_STATE_DIR phải là đường tuyệt đối");
  return join(goc, "state.json");
}

const GIO = (x) => {
  const t = Date.parse(x?.at);
  return Number.isFinite(t) ? t : -Infinity; // thiếu at hay at hỏng: coi là cũ nhất
};
const CO_SO = (x) => Boolean(x?.phone);
const laBanDo = (x) => x !== null && typeof x === "object" && !Array.isArray(x);

function kiemNguon(state, ten) {
  if (!laBanDo(state) || !laBanDo(state.da_thu)) throw new Error(`tệp state ${ten} phải là đối tượng có da_thu là đối tượng`);
  for (const [k, x] of Object.entries(state.da_thu)) {
    if (!laBanDo(x)) throw new Error(`tệp state ${ten}: mục ${k} không phải đối tượng`);
  }
  return state;
}

/** Ghép hai tệp state. Trả `{ state, bang }` — `bang` là các số để in trước khi ghi. */
export function ghepState(cu, moi) {
  const a = kiemNguon(cu, "cũ").da_thu;
  const b = kiemNguon(moi, "mới").da_thu;
  const ds = {};
  const dem = { cu: Object.keys(a).length, moi: Object.keys(b).length, chung: 0, chiCu: 0, chiMoi: 0, chungLayCu: 0, chungLayMoi: 0, hoa: 0 };
  const theoTrangThai = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const ac = a[k];
    const bm = b[k];
    let x;
    let nguon;
    if (ac === undefined) {
      x = bm;
      nguon = "chiMoi";
    } else if (bm === undefined) {
      x = ac;
      nguon = "chiCu";
    } else {
      const gc = GIO(ac);
      const gm = GIO(bm);
      let layMoi;
      let hoa = false;
      if (gc !== gm) layMoi = gm > gc;
      else if (CO_SO(ac) !== CO_SO(bm)) layMoi = CO_SO(bm);
      else {
        layMoi = true;
        hoa = true; // phân không được bằng giờ lẫn số
      }
      x = layMoi ? bm : ac;
      nguon = layMoi ? "chungLayMoi" : "chungLayCu";
      dem.chung++;
      if (hoa) dem.hoa++; // layCu/layMoi đếm một lần ở dưới, theo `nguon`
    }
    ds[k] = x;
    dem[nguon]++;
    const s = String(x?.status ?? "<thiếu trạng thái>");
    theoTrangThai[s] = (theoTrangThai[s] ?? 0) + 1;
  }
  const mucDaGhep = Object.values(ds);
  return {
    state: { ...cu, ...moi, da_thu: ds },
    bang: {
      ...dem,
      sauGhep: mucDaGhep.length,
      coSo: mucDaGhep.filter(CO_SO).length,
      theoTrangThai,
    },
  };
}

const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const dau = (s) => `[gom-state] ${s}`;

/** Chạy ghép. `doc(đường)` trả Buffer của tệp (mặc định đọc từ đĩa; test tiêm bản giả). Mỗi nguồn được đọc đúng
 *  HAI lần: trước (băm + ghép) và sau (băm lại) — hai băm phải bằng nhau. */
export async function chayGom({ cu, moi, dich, ghi = false, ra = console.log, doc = readFileSync }) {
  let state;
  let bang;
  let truoc;
  try {
    const byteCu = doc(cu);
    const byteMoi = doc(moi);
    truoc = { cu: sha(byteCu), moi: sha(byteMoi) };
    ({ state, bang } = ghepState(JSON.parse(byteCu.toString("utf8")), JSON.parse(byteMoi.toString("utf8"))));
  } catch (e) {
    ra(dau(`DỪNG — nguồn hỏng, không ghi gì: ${e.message}`));
    return MA.NGUON_HONG;
  }
  ra(dau(`nguồn cũ: ${cu} · ${bang.cu} mục`));
  ra(dau(`nguồn mới: ${moi} · ${bang.moi} mục`));
  ra(dau(`khoá chung: ${bang.chung} · chỉ ở cũ: ${bang.chiCu} · chỉ ở mới: ${bang.chiMoi}`));
  ra(dau(`chung: lấy cũ ${bang.chungLayCu} · lấy mới ${bang.chungLayMoi} · hoà (phải dùng luật dự phòng) ${bang.hoa}`));
  ra(dau(`sau ghép: ${bang.sauGhep} mục · có số ${bang.coSo}`));
  ra(dau(`theo trạng thái: ${Object.entries(bang.theoTrangThai).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).map(([s, n]) => `${s} ${n}`).join(" · ")}`));
  ra(dau(`khoá cấp trên: ${Object.keys(state).join(", ")}`));

  const sau = { cu: sha(doc(cu)), moi: sha(doc(moi)) };
  ra(dau(`sha256 cũ trước ${truoc.cu} · sau ${sau.cu} · ${truoc.cu === sau.cu ? "KHỚP" : "LỆCH"}`));
  ra(dau(`sha256 mới trước ${truoc.moi} · sau ${sau.moi} · ${truoc.moi === sau.moi ? "KHỚP" : "LỆCH"}`));
  if (truoc.cu !== sau.cu || truoc.moi !== sau.moi) {
    ra(dau("DỪNG — nguồn đổi trong lúc chạy (có lượt nào đang ghi?) — không ghi gì"));
    return MA.NGUON_DOI;
  }
  if (!ghi) {
    ra(dau(`CHẠY THỬ — chưa ghi gì. Đích khi ghi: ${dich}`));
    return MA.OK;
  }
  if (existsSync(dich)) {
    ra(dau(`DỪNG — đích đã có: ${dich} — không ghi đè`));
    return MA.DICH_CO_ROI;
  }

  mkdirSync(dirname(dich), { recursive: true, mode: 0o700 });
  const tam = join(dirname(dich), `.state-${randomUUID()}.tmp`);
  const noiDung = Buffer.from(JSON.stringify(state)); // cùng dạng bộ thu ghi (không thụt lề)
  try {
    const fd = openSync(tam, "wx");
    writeSync(fd, noiDung);
    fsyncSync(fd);
    closeSync(fd);
    try {
      linkSync(tam, dich); // công bố nguyên tử; đích xuất hiện từ lúc kiểm → EEXIST
    } catch (e) {
      if (!["EPERM", "ENOTSUP", "EOPNOTSUPP"].includes(e.code)) throw e;
      // hệ tệp không cho link cứng: kiểm lại rồi đổi tên (cửa sổ race rất hẹp, chỉ giữa kiểm và đổi tên)
      if (existsSync(dich)) {
        const err = new Error("đích đã có");
        err.code = "EEXIST";
        throw err;
      }
      renameSync(tam, dich);
    }
  } catch (e) {
    rmSync(tam, { force: true });
    if (e.code === "EEXIST") {
      ra(dau(`DỪNG — đích đã có: ${dich} — không ghi đè`));
      return MA.DICH_CO_ROI;
    }
    throw e;
  }
  unlinkSync(tam);
  ra(dau(`ĐÃ GHI: ${dich} · ${noiDung.length} byte · ${bang.sauGhep} mục · sha256 ${sha(noiDung)}`));
  return MA.OK;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const lay = (k) => {
    const i = args.indexOf(`--${k}`);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const cu = lay("cu") ?? process.env.S06_GOM_CU;
  const moi = lay("moi") ?? process.env.S06_GOM_MOI;
  if (!cu || !moi || !isAbsolute(cu) || !isAbsolute(moi)) {
    console.error("Dùng: node pipeline/gom-state-thu-so-s06.mjs --cu <tệp state cũ> --moi <tệp state mới> [--dich <tệp đích>] [--ghi]");
    console.error("Mặc định CHẠY THỬ (không ghi). Hai nguồn bắt buộc và phải là đường tuyệt đối (hoặc env S06_GOM_CU, S06_GOM_MOI).");
    process.exit(MA.THAM_SO);
  }
  process.exitCode = await chayGom({ cu, moi, dich: lay("dich") ?? dichMacDinh(), ghi: args.includes("--ghi") });
}
