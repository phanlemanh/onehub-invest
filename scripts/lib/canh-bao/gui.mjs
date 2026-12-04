// gui.mjs — bộ gửi DUY NHẤT của VH1 (AC-9): `gh` tới kho riêng tư đã khai. Đường gửi (GS phán 30/11): repository_dispatch;
// workflow ở kho riêng tư (hàng triển khai VH1b) mở/nhắc/đóng issue nhãn canh-bao bằng github-actions[bot] — dùng đúng
// `docGoiTin` dưới đây làm bộ đọc. Không Zalo, không OpenClaw, không kênh chat nào (luật 8).
import { spawnSync } from "node:child_process";

export const KHO_MAC_DINH = "phanlemanh/onehub-coord";
export const NHAN = "canh-bao";
export const GOI_TIN_PHIEN_BAN = 1;
const VIEC = new Set(["mo", "nhac", "dong"]);
const RE_KHOA = /^(?:s03|l5b-db|facts-cu|model-hong|auth-fail-S\d{2}|job-fail:[a-z0-9-]+|khoa-luot-hong)$/;

export class LoiGui extends Error {}

/** Một việc → gói tin repository_dispatch. Khoá idempotent (khoá + trạng thái + nguồn) đi trong gói tin. */
export function dongGoi(viec, noiDung) {
  return {
    event_type: NHAN,
    client_payload: {
      v: GOI_TIN_PHIEN_BAN,
      khoa: viec.khoa,
      trang_thai: viec.trang_thai,
      nguon: viec.nguon ?? null,
      viec: viec.viec,
      tieu_de: noiDung.tieu_de,
      than: noiDung.than,
    },
  };
}

/** Bộ đọc mẫu của gói tin (workflow VH1b dùng đúng khuôn này). Lệch khuôn → ném. */
export function docGoiTin(json) {
  const g = typeof json === "string" ? JSON.parse(json) : json;
  const p = g?.client_payload;
  if (g?.event_type !== NHAN || !p || p.v !== GOI_TIN_PHIEN_BAN) throw new Error("goi-tin: sai event_type hay phiên bản");
  if (!RE_KHOA.test(p.khoa ?? "")) throw new Error("goi-tin: khoá lệch khuôn");
  if (!VIEC.has(p.viec)) throw new Error("goi-tin: việc lệch khuôn");
  if (!["do", "hoi"].includes(p.trang_thai)) throw new Error("goi-tin: trạng thái lệch khuôn");
  if (p.nguon !== null && !/^S\d{2}$/.test(p.nguon)) throw new Error("goi-tin: nguồn lệch khuôn");
  if (typeof p.tieu_de !== "string" || typeof p.than !== "string" || !p.than.startsWith(`canh-bao-khoa: ${p.khoa}\n`)) {
    throw new Error("goi-tin: nội dung lệch khuôn");
  }
  return { khoa: p.khoa, trang_thai: p.trang_thai, nguon: p.nguon, viec: p.viec, tieu_de: p.tieu_de, than: p.than };
}

export function taoBoGui({ kho = KHO_MAC_DINH, ghBin = "gh", tranGiay = 20, env = process.env } = {}) {
  const goi = (args, input) => {
    const r = spawnSync(ghBin, args, { input, encoding: "utf8", timeout: tranGiay * 1000, killSignal: "SIGKILL", env });
    if (r.error) throw new LoiGui(`gh ${args[0]} ${args[1] ?? ""}: ${r.error.code ?? r.error.message}`);
    if (r.status !== 0) throw new LoiGui(`gh ${args[0]} ${args[1] ?? ""}: thoát ${r.status} — ${(r.stderr || "").trim().slice(0, 200)}`);
    return r.stdout;
  };
  return {
    kho,
    kiemRiengTu() {
      return goi(["repo", "view", kho, "--json", "isPrivate", "--jq", ".isPrivate"]).trim() === "true";
    },
    issueMo() {
      const ra = goi(["issue", "list", "-R", kho, "--label", NHAN, "--state", "open", "--limit", "200", "--json", "body"]);
      const khoa = new Set();
      for (const it of JSON.parse(ra || "[]")) {
        const m = String(it.body ?? "").match(/^canh-bao-khoa: (\S+)$/m);
        if (m) khoa.add(m[1]);
      }
      return khoa;
    },
    gui(goiTin) {
      goi(["api", `repos/${kho}/dispatches`, "--method", "POST", "--input", "-"], JSON.stringify(goiTin));
    },
  };
}
