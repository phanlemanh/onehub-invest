#!/usr/bin/env node
// dead-man.mjs — job lịch ngoài máy (VH4, GitHub Actions 30′): đọc route chỉ-đọc `/api/v1/ops/dead-man` bằng token máy
// `ops:dead-man`, mở đúng một issue nhãn `canh-bao` ở kho riêng tư khi máy thu ngừng đẩy facts hay S03 đứt, tự đóng khi
// hồi. Đọc route hỏng → một issue `dm-doc-hong` nêu mã. Chỉ import node:* hay đường tương đối (runner không `npm ci`);
// chỉ spawn `gh`. Token không bao giờ in ra: mọi chuỗi ra ngoài đi qua `che`.
// HT114: job được Vercel gọi mỗi 15′; DEAD_MAN_HEN_GIO=1 thì canh luôn bộ hẹn giờ ấy (issue `dm-hen-gio` khi nhịp ngừng).
//   DEAD_MAN_TOKEN=… GH_TOKEN=… [DEAD_MAN_HEN_GIO=1] node scripts/dead-man.mjs
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { KHO_MAC_DINH, NHAN } from "./lib/canh-bao/gui.mjs";
import { DUONG_LUOT_GOI, KHOA_HEN_GIO, NGUONG_HEN_GIO, docLuotGoi, xetHenGio } from "./lib/dead-man-hen-gio.mjs";
import { KHOA_DM, NGUONG_DM, docThan, xet } from "./lib/dead-man.mjs";

export const URL_MAC_DINH = "https://onehub-invest.vercel.app/api/v1/ops/dead-man";

class LoiGh extends Error {}

/** Thay token bằng *** trong mọi chuỗi đi ra (log, thân issue, argv của gh). */
export const che = (s, token) => (token ? String(s).split(token).join("***") : String(s));

const TIEU_DE = {
  [KHOA_DM.facts]: "dead-man: máy thu ngừng đẩy facts lên cloud",
  [KHOA_DM.s03]: "dead-man: S03 đứt kết nối",
  [KHOA_DM.docHong]: "dead-man: không đọc được route dead-man",
  [KHOA_HEN_GIO]: "dead-man: bộ hẹn giờ ngoài máy đã ngừng",
};

const phut = (x) => (x === null || x === undefined ? "—" : `${Math.round(x)}′`);

function than(khoa, r, maHong) {
  const dau = `canh-bao-khoa: ${khoa}\n`;
  if (khoa === KHOA_DM.docHong) {
    return `${dau}\nJob dead-man (GitHub Actions) không đọc được route dead-man: mã ${maHong}.\nIssue tự đóng ở lượt đọc lành đầu tiên.\n`;
  }
  if (khoa === KHOA_DM.facts) {
    return `${dau}\nMáy thu không đẩy facts lên cloud quá ngưỡng: tuổi lần đẩy cuối ${phut(r.tuoiPhut)} (ngưỡng ${NGUONG_DM.factsPhut}′).\nIssue tự đóng khi facts tươi lại.\n`;
  }
  return `${dau}\nS03 đứt kết nối theo facts trên cloud: chuỗi DOWN ${phut(r.s03Phut)} (ngưỡng ${NGUONG_DM.s03Phut}′).\nIssue tự đóng khi S03 nối lại.\n`;
}

const thanHenGio = () =>
  `canh-bao-khoa: ${KHOA_HEN_GIO}\n\nBộ hẹn giờ (Vercel cron) không gọi job dead-man quá ${NGUONG_HEN_GIO.ngungPhut}′. Job chỉ còn chạy theo lịch của GitHub, nên máy thu chết có thể nhiều giờ mới được báo.\nXem docs/ops/runtime-map.md mục dead-man: khoá gọi hết hạn, hay cron bị tắt trên Vercel.\nIssue tự đóng khi có hai lượt gọi liền nhau cách không quá ${NGUONG_HEN_GIO.lienPhut}′.\n`;

/** Đọc route: trả { than } hay { hong: "<mã>" } (mã HTTP, het-gio, mang, sai-khuon). */
async function docRoute(url, token, tranMs) {
  let res;
  let chu;
  try {
    res = await fetch(url, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(tranMs) });
    chu = await res.text();
  } catch (e) {
    return { hong: e?.name === "TimeoutError" || e?.name === "AbortError" ? "het-gio" : "mang" };
  }
  if (res.status !== 200) return { hong: String(res.status) };
  try {
    return { than: docThan(JSON.parse(chu)) };
  } catch {
    return { hong: "sai-khuon" };
  }
}

/**
 * Một lượt. `ma`: 0 xong (kể cả route hỏng — đã mở dm-doc-hong), 1 gh hỏng, 2 kho không riêng tư (không create).
 * `henGio`: canh cả bộ hẹn giờ, sau khi ba khoá cũ đã xét xong; tắt thì chỉ đóng issue `dm-hen-gio` còn mở.
 * `_boDocMo` chỉ cho ca đối chứng của test: bỏ bước đọc issue đang mở.
 */
export async function chayLuot({
  url = URL_MAC_DINH,
  token,
  kho = KHO_MAC_DINH,
  ghBin = "gh",
  bayGio = new Date(),
  tranMs = 20000,
  ghEnv = process.env,
  ghi = console.log,
  henGio = false,
  _boDocMo = false,
} = {}) {
  const viec = [];
  const log = (s) => ghi(che(s, token));
  const gh = (args, input) => {
    const r = spawnSync(ghBin, args.map((a) => che(a, token)), {
      input: input === undefined ? undefined : che(input, token),
      encoding: "utf8",
      timeout: tranMs,
      killSignal: "SIGKILL",
      env: ghEnv,
    });
    if (r.error) throw new LoiGh(che(`gh ${args[0]} ${args[1] ?? ""}: ${r.error.code ?? r.error.message}`, token));
    if (r.status !== 0) throw new LoiGh(che(`gh ${args[0]} ${args[1] ?? ""}: thoát ${r.status} — ${(r.stderr || "").trim().slice(0, 200)}`, token));
    return r.stdout;
  };
  try {
    const doc = await docRoute(url, token, tranMs);
    if (gh(["repo", "view", kho, "--json", "isPrivate", "--jq", ".isPrivate"]).trim() !== "true") {
      log(`dead-man: kho ${kho} không riêng tư — không mở issue`);
      return { ma: 2, viec };
    }
    const mo = new Map();
    if (!_boDocMo) {
      const ra = gh(["issue", "list", "-R", kho, "--label", NHAN, "--state", "open", "--limit", "200", "--json", "number,body"]);
      for (const it of JSON.parse(ra || "[]")) {
        const m = String(it.body ?? "").match(/^canh-bao-khoa: (\S+)$/m);
        if (m && !mo.has(m[1])) mo.set(m[1], it.number);
      }
    }
    const moIssue = (khoa, noiDung) => {
      gh(["issue", "create", "-R", kho, "--label", NHAN, "--title", TIEU_DE[khoa], "--body-file", "-"], noiDung);
      viec.push({ khoa, viec: "mo" });
    };
    const dongIssue = (khoa, loi) => {
      gh(["issue", "close", String(mo.get(khoa)), "-R", kho, "--comment", loi]);
      viec.push({ khoa, viec: "dong" });
    };
    const giu = (khoa) => viec.push({ khoa, viec: "giu" });

    const xetKhoaCu = () => {
      if (doc.hong) {
        if (mo.has(KHOA_DM.docHong)) giu(KHOA_DM.docHong);
        else moIssue(KHOA_DM.docHong, than(KHOA_DM.docHong, null, doc.hong));
        log(`dead-man: ${KHOA_DM.docHong} · mã ${doc.hong} · ${viec.at(-1).viec}`);
        return;
      }
      if (mo.has(KHOA_DM.docHong)) dongIssue(KHOA_DM.docHong, "Job dead-man đọc được route trở lại.");
      const r = xet({ than: doc.than, bayGio, issueMo: new Set(mo.keys()) });
      for (const khoa of [KHOA_DM.facts, KHOA_DM.s03]) {
        const dangMo = mo.has(khoa);
        if (r.khongXet.has(khoa)) giu(khoa); // facts cũ: trạng thái S03 trên cloud đã cũ — không đóng «đã hồi», không mở
        else if (r.do.has(khoa)) {
          if (dangMo || r.boQua.has(khoa)) giu(khoa);
          else moIssue(khoa, than(khoa, r));
        } else if (dangMo) dongIssue(khoa, "Đã hồi theo lượt dead-man.");
        else giu(khoa);
        log(`dead-man: ${khoa} · tuổi facts ${phut(r.tuoiPhut)} · S03 ${phut(r.s03Phut)} · ${viec.at(-1).viec}${r.boQua.has(khoa) ? " (VH1 đã mở cùng sự cố)" : ""}`);
      }
    };
    const canhHenGio = () => {
      const dangMo = mo.has(KHOA_HEN_GIO);
      if (!henGio) {
        if (!dangMo) return;
        dongIssue(KHOA_HEN_GIO, "Canh bộ hẹn giờ đang tắt (DEAD_MAN_HEN_GIO khác 1).");
        log(`dead-man: ${KHOA_HEN_GIO} · tắt · dong`);
        return;
      }
      const ra = gh(["api", DUONG_LUOT_GOI]);
      let luot;
      try {
        luot = docLuotGoi(JSON.parse(ra));
      } catch (e) {
        throw new LoiGh(`danh sách lượt gọi sai khuôn: ${e.message.slice(0, 200)}`);
      }
      const trangThai = xetHenGio({ luot, bayGio });
      if (trangThai === "ngung" && !dangMo) moIssue(KHOA_HEN_GIO, thanHenGio());
      else if (trangThai === "song" && dangMo) dongIssue(KHOA_HEN_GIO, "Bộ hẹn giờ đã gọi đều trở lại.");
      else giu(KHOA_HEN_GIO);
      log(`dead-man: ${KHOA_HEN_GIO} · ${trangThai} · ${viec.at(-1).viec}`);
    };
    // Khoá cũ trước: phần canh hỏng thì máy thu chết, S03 đứt vẫn đã được báo.
    xetKhoaCu();
    canhHenGio();
    return { ma: 0, viec };
  } catch (e) {
    if (!(e instanceof LoiGh)) throw e;
    log(`dead-man: ${e.message}`);
    return { ma: 1, viec };
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const token = process.env.DEAD_MAN_TOKEN;
  if (!token) {
    console.error("dead-man: thiếu DEAD_MAN_TOKEN");
    process.exit(2);
  }
  const { ma } = await chayLuot({ url: process.env.DEAD_MAN_URL || URL_MAC_DINH, token, henGio: process.env.DEAD_MAN_HEN_GIO === "1" });
  process.exit(ma);
}
