import { execFile, type ChildProcess } from "node:child_process";
import { copyFile, readFile, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";

/**
 * Quản trị tài khoản zalouser cho /ops (multi-account V1).
 *
 * Bất biến hệ thống (user chốt 2026-10-20): **1 nhóm – 1 tài khoản** — không
 * hai tài khoản cùng bật 1 nhóm (tránh trùng dữ liệu + giảm rủi ro platform).
 *
 * Semantics config (đọc từ source OpenClaw account-helpers): merge account ≡
 * shallow spread channel-level → account KHÔNG có `groups` riêng sẽ kế thừa
 * groups của channel. Vì vậy mọi tài khoản mới luôn ghi `groups` tường minh.
 */

const OPENCLAW = path.join(homedir(), ".openclaw/bin/openclaw");

/** Cloud (Vercel): không có ~/.openclaw — mọi hàm zalo-admin trả lỗi thân thiện. */
export function isZaloAdminAvailable(): boolean {
  return process.env.VERCEL !== "1";
}

const CLOUD_ERR = "Quản lý nguồn Zalo chỉ có ở máy thu (cần ~/.openclaw CLI + config)";
const CONFIG = path.join(homedir(), ".openclaw/openclaw.json");
// CLI thật ghi QR ở /tmp/openclaw; biến môi trường chỉ để phép đo trỏ sang thư mục tạm (zalo-safety).
const QR_DIR = process.env.OPENCLAW_QR_DIR || "/tmp/openclaw";
/** Nhật ký của hook `oneinvest-zalo-pipe`: mỗi bài S03 tới máy một dòng. App chỉ đọc. */
const HOOK_LOG = path.join(homedir(), ".openclaw/logs/oneinvest-zalo-pipe.log");

const run = promisify(execFile);
const SLUG = /^[a-z0-9][a-z0-9-]{0,30}$/;

type GroupEntry = { enabled?: boolean; allow?: boolean; requireMention?: boolean };
type AccountCfg = {
  enabled?: boolean;
  profile?: string;
  name?: string;
  groupPolicy?: string;
  groupAllowFrom?: string[];
  requireMention?: boolean;
  groups?: Record<string, GroupEntry>;
};
export type ZalouserCfg = {
  enabled?: boolean;
  defaultAccount?: string;
  groupPolicy?: string;
  groups?: Record<string, GroupEntry>;
  accounts?: Record<string, AccountCfg>;
};

type Root = { channels?: { zalouser?: ZalouserCfg } };

async function readCfg(): Promise<Root> {
  return JSON.parse(await readFile(CONFIG, "utf8")) as Root;
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Bất biến an toàn của openclaw.json — cùng các lớp L2/L3/L3b của bộ canh (`scripts/zalo-watchdog.sh`), thêm
 * `groupPolicy`. Trả danh sách vi phạm, mỗi dòng mở đầu bằng nhãn lớp; rỗng = sạch. Hàm thuần, không bao giờ ném.
 *
 * Gateway nạp nóng cấu hình < 1 giây, bộ canh chỉ bắt sau ≤ 5′ (chuỗi sự cố 22/10: nhóm mới requireMention:false →
 * agent turn) — nên bộ ghi phải kiểm TRƯỚC khi ghi. Được chặt hơn bộ canh, không được lỏng hơn: cấu hình méo dạng
 * (bộ canh sẽ crash = KILL) là vi phạm.
 */
export function zaloConfigViolations(cfg: unknown): string[] {
  if (!isObj(cfg)) return ["hỏng: cấu hình không phải object"];
  const out: string[] = [];
  // L2 — bindings phải rỗng (vắng = rỗng)
  if (Object.hasOwn(cfg, "bindings")) {
    const b = cfg.bindings;
    if (!Array.isArray(b)) out.push("L2: bindings không phải mảng (phải rỗng)");
    else if (b.length > 0) out.push(`L2: bindings có ${b.length} entry (phải rỗng)`);
  }
  if (cfg.channels === undefined) return out;
  if (!isObj(cfg.channels)) return [...out, "hỏng: channels không phải object"];
  // L3 — kênh bot phải vắng
  if (Object.hasOwn(cfg.channels, "zalo")) out.push("L3: channels.zalo (bot) có mặt");
  const z = cfg.channels.zalouser;
  if (z === undefined) return out;
  if (!isObj(z)) return [...out, "hỏng: channels.zalouser không phải object"];

  // groupPolicy vắng = mặc định "allowlist" của OpenClaw (zalouser accounts.ts); khai thì phải đúng allowlist
  const policy = (p: unknown, where: string) => {
    if (p !== undefined && p !== "allowlist") out.push(`groupPolicy: ${where}.groupPolicy = ${JSON.stringify(p)} (phải "allowlist")`);
  };
  // L3b — mọi nhóm chưa tắt phải requireMention=true TƯỜNG MINH (như bộ canh: chỉ enabled === false mới là tắt;
  // không xét `allow`, không tin mặc định runtime)
  const groups = (g: unknown, where: string) => {
    if (g === undefined) return;
    if (!isObj(g)) return void out.push(`hỏng: ${where} không phải object`);
    for (const [id, e] of Object.entries(g)) {
      if (!isObj(e)) out.push(`hỏng: nhóm ${id} (${where}) không phải object`);
      else if (e.enabled !== false && e.requireMention !== true) out.push(`L3b: nhóm ${id} (${where}) requireMention phải true`);
    }
  };
  policy(z.groupPolicy, "channels.zalouser");
  groups(z.groups, "channels.zalouser.groups");
  if (z.accounts !== undefined) {
    if (!isObj(z.accounts)) return [...out, "hỏng: channels.zalouser.accounts không phải object"];
    for (const [id, a] of Object.entries(z.accounts)) {
      if (!isObj(a)) {
        out.push(`hỏng: accounts.${id} không phải object`);
        continue;
      }
      policy(a.groupPolicy, `accounts.${id}`);
      groups(a.groups, `accounts.${id}.groups`);
    }
  }
  return out;
}

/** Ném khi cấu hình phạm bất biến — không ghi gì (route trả 400 với thông điệp này). */
export function assertZaloCfgSafe(cfg: unknown): void {
  const v = zaloConfigViolations(cfg);
  if (v.length > 0) throw new Error(`Cấu hình Zalo không an toàn, không ghi (luật 8): ${v.join("; ")}`);
}

/** Cửa ghi DUY NHẤT của openclaw.json — bước kiểm luôn đứng đầu, không tham số nào bỏ được nó. */
async function writeCfg(cfg: Root): Promise<void> {
  assertZaloCfgSafe(cfg);
  await copyFile(CONFIG, `${CONFIG}.bak-${Date.now()}`);
  await writeFile(CONFIG, JSON.stringify(cfg, null, 2));
}

export type ZaloAccount = {
  accountId: string;
  name: string | null;
  profile: string;
  explicitGroups: boolean; // có groups riêng (không kế thừa channel)
  enabledGroups: string[]; // hiệu dụng sau kế thừa
};

/** Groups hiệu dụng của một account theo đúng semantics merge của OpenClaw. */
function effectiveGroups(z: ZalouserCfg | undefined, accountId: string): {
  explicit: boolean;
  groups: Record<string, GroupEntry>;
} {
  if (!z) return { explicit: false, groups: {} };
  if (accountId === "default") {
    // Layout đa tài khoản: default tường minh trong accounts.default;
    // layout cũ: groups cấp channel
    return { explicit: true, groups: z.accounts?.default?.groups ?? z.groups ?? {} };
  }
  const acc = z.accounts?.[accountId];
  if (acc?.groups) return { explicit: true, groups: acc.groups };
  return { explicit: false, groups: z.groups ?? {} }; // kế thừa!
}

function enabledKeys(groups: Record<string, GroupEntry>): string[] {
  return Object.entries(groups)
    .filter(([, v]) => (v as { allow?: boolean }).allow !== false && v.enabled !== false)
    .map(([k]) => k);
}

/** Mã tài khoản theo thứ tự hiển thị: `default` trước, rồi các tài khoản khai trong `accounts`. */
function accountIds(z: ZalouserCfg | undefined): string[] {
  const ids = new Set<string>(["default"]);
  for (const id of Object.keys(z?.accounts ?? {})) ids.add(id);
  return [...ids];
}

/** «Nhóm bật» (ON4, Hỏi-2 = A): nhóm bật hiệu dụng của từng tài khoản và hợp của chúng, trùng mã đếm một lần — MỘT định
 * nghĩa cho trang Thu thập, khối `s03` và badge «N nhóm bật». Bản .mjs của bên ghi: `scripts/lib/ops-local.mjs`
 * `readS03Allowlist` — sửa một bên thì sửa cả bên kia (phép đo `app/tests/nhom-s03-tren-cloud.test.tsx` AC-2). */
export function effectiveEnabledGroups(z: ZalouserCfg | undefined): { byAccount: Map<string, string[]>; union: string[] } {
  const byAccount = new Map(accountIds(z).map((id) => [id, enabledKeys(effectiveGroups(z, id).groups)]));
  return { byAccount, union: [...new Set([...byAccount.values()].flat())] };
}

export async function listZaloAccounts(): Promise<ZaloAccount[]> {
  if (!isZaloAdminAvailable()) return [];
  const cfg = await readCfg();
  const z = cfg.channels?.zalouser;
  return accountIds(z).map((accountId) => {
    const eff = effectiveGroups(z, accountId);
    const acc = accountId === "default" ? undefined : z?.accounts?.[accountId];
    return {
      accountId,
      name: acc?.name ?? null,
      profile: acc?.profile ?? (accountId === "default" ? "default" : accountId),
      explicitGroups: eff.explicit,
      enabledGroups: enabledKeys(eff.groups),
    };
  });
}

export async function createZaloAccount(accountId: string, name?: string): Promise<ZaloAccount> {
  if (!isZaloAdminAvailable()) throw new Error(CLOUD_ERR);
  if (!SLUG.test(accountId)) throw new Error("id chỉ gồm a-z 0-9 và gạch ngang (≤31 ký tự)");
  const cfg = await readCfg();
  const z = (cfg.channels ??= {}).zalouser ??= {};
  if (z.accounts?.[accountId]) throw new Error(`tài khoản "${accountId}" đã tồn tại`);
  // Có map accounts mà thiếu default tường minh → resolver OpenClaw ngừng tạo
  // implicit default (channel không có key `profile`) → MẤT tài khoản chính!
  // Materialize default với chính groups cấp channel trước khi thêm account.
  if (!z.accounts) z.accounts = {};
  if (!z.accounts.default) {
    z.accounts.default = {
      enabled: true,
      profile: "default",
      ...(z.groupPolicy ? { groupPolicy: z.groupPolicy } : {}),
      groupAllowFrom: ["*"],
      ...(z.groups ? { groups: z.groups } : {}),
    };
  }
  // groups tường minh (rỗng) — chặn kế thừa 4 nhóm của default (bất biến 1-1)
  ((z.accounts ??= {})[accountId] = {
    enabled: true,
    profile: accountId,
    ...(name ? { name } : {}),
    groupPolicy: "allowlist",
    // sender-access: nhóm đã allow thì mọi người gửi trong nhóm đều qua
    // (không có cái này, ingress chặn với "empty allowlist")
    groupAllowFrom: ["*"],
    groups: {},
  });
  await writeCfg(cfg);
  const list = await listZaloAccounts();
  return list.find((a) => a.accountId === accountId)!;
}

/** Đường CLI, config, thư mục QR, nhật ký hook mà module dùng — phép đo kiểm chúng nằm trong thư mục giả trước khi chạy (zalo-safety). */
export function zaloAdminPaths(): { openclaw: string; config: string; qrDir: string; hookLog: string } {
  return { openclaw: OPENCLAW, config: CONFIG, qrDir: QR_DIR, hookLog: HOOK_LOG };
}

/** Lỗi của bước kiểm id — route trả 400 (khác lỗi máy chủ). */
export class AccountIdError extends Error {}

type CfgAccounts = { channels?: { zalouser?: { accounts?: Record<string, unknown> } } };

/**
 * Bước kiểm id trước MỌI lệnh openclaw nhận `--account` (sự cố P1-7 23/10: logout --account "").
 * Không đòi khuôn SLUG — khoá thật sửa tay ngoài khuôn vẫn dùng được; chỉ chặn id không thể là tài khoản
 * hợp lệ và khoá dạng cờ (mở đầu "-") để nó không bao giờ vào argv của openclaw như một cờ.
 * `default` luôn có trong danh sách (listZaloAccounts), kể cả layout cũ không ghi accounts.default.
 */
function requireAccountId(cfg: CfgAccounts, accountId: unknown, opts: { allowDefault: boolean }): string {
  if (typeof accountId !== "string" || accountId === "") throw new Error("id rỗng");
  if (/\s/.test(accountId)) throw new Error("id có khoảng trắng");
  if (accountId.startsWith("-")) throw new Error("id dạng cờ");
  if (accountId === "default") {
    if (opts.allowDefault) return accountId;
    throw new Error("không xoá được tài khoản default");
  }
  const accounts = cfg.channels?.zalouser?.accounts;
  if (!accounts || !Object.hasOwn(accounts, accountId)) throw new Error("không có trong danh sách tài khoản");
  return accountId;
}

const asAccountIdError = (e: unknown) => new AccountIdError(e instanceof Error ? e.message : String(e));

/** Gỡ tài khoản: mọi tài khoản trong danh sách trừ default. */
export function requireDeletableAccount(cfg: CfgAccounts, accountId: unknown): string {
  try {
    return requireAccountId(cfg, accountId, { allowDefault: false });
  } catch (e) {
    throw asAccountIdError(e);
  }
}

/** Đăng nhập QR: mọi tài khoản trong danh sách, kể cả default. */
export function requireLoginAccount(cfg: CfgAccounts, accountId: unknown): string {
  try {
    return requireAccountId(cfg, accountId, { allowDefault: true });
  } catch (e) {
    throw asAccountIdError(e);
  }
}

function withoutAccount(cfg: Root, accountId: string): Root {
  const next = structuredClone(cfg);
  delete next.channels?.zalouser?.accounts?.[accountId];
  return next;
}

export async function deleteZaloAccount(accountId: string): Promise<void> {
  if (!isZaloAdminAvailable()) throw new Error(CLOUD_ERR);
  const cfg = await readCfg();
  requireDeletableAccount(cfg, accountId);
  // Kiểm bản SẼ ghi (đã bỏ tài khoản) TRƯỚC logout: phạm bất biến thì dừng khi chưa đăng xuất phiên nào — không gỡ
  // nửa chừng. Kiểm bản sau khi gỡ (không phải bản hiện tại) để tài khoản đang phạm vẫn gỡ được qua /ops.
  assertZaloCfgSafe(withoutAccount(cfg, accountId));
  quenDangNhap(accountId);
  // logout session zca trước (best-effort) để không sót credential mồ côi
  try {
    await run(OPENCLAW, ["channels", "logout", "--channel", "zalouser", "--account", accountId], {
      timeout: 20000,
    });
  } catch {
    /* chưa login / CLI lỗi — vẫn gỡ config */
  }
  // Đọc lại sau logout: CLI có thể đã ghi config trong lúc chạy.
  const fresh = await readCfg();
  const z = fresh.channels?.zalouser;
  if (!z?.accounts?.[accountId]) return;
  delete z.accounts[accountId];
  await writeCfg(fresh);
}

/**
 * Bật/tắt nhóm cho account với bất biến 1 nhóm – 1 tài khoản.
 * Trả về owner xung đột khi vi phạm (caller trả 409).
 */
export async function setZaloGroupEnabled(
  accountId: string,
  groupId: string,
  enabled: boolean,
): Promise<{ conflictWith: string | null }> {
  if (!isZaloAdminAvailable()) return { conflictWith: null }; // cloud
  const cfg = await readCfg();
  const z = (cfg.channels ??= {}).zalouser ??= {};
  const accounts = await listZaloAccounts();
  const me = accounts.find((a) => a.accountId === accountId);
  if (!me) throw new Error(`tài khoản "${accountId}" chưa tồn tại`);
  if (enabled) {
    const owner = accounts.find(
      (a) => a.accountId !== accountId && a.enabledGroups.includes(groupId),
    );
    if (owner) return { conflictWith: owner.accountId };
  }
  // Nhóm do UI thêm hay bật lại LUÔN requireMention:true (luật 8, sự cố 22/10). Từ bản port pluginHooks 22/10
  // hook nhận tin SAU admission, TRƯỚC mention gate — requireMention:true không làm mất tin thu.
  const upsert = (groups: Record<string, GroupEntry>) => {
    const g = groups[groupId];
    if (!g) groups[groupId] = { enabled, requireMention: true };
    else {
      g.enabled = enabled;
      if (enabled) g.requireMention = true;
    }
  };
  if (accountId === "default") {
    const d = z.accounts?.default;
    if (d) {
      // accounts.default chưa có groups riêng đang kế thừa groups cấp channel: chép (sâu) trước khi thêm,
      // không thì tài khoản thu chính mất mọi nhóm đang thu
      d.groups ??= Object.fromEntries(Object.entries(z.groups ?? {}).map(([k, v]) => [k, { ...v }]));
      upsert(d.groups);
    } else upsert((z.groups ??= {}));
  } else {
    const acc = (z.accounts ??= {})[accountId] ??= {
      enabled: true,
      profile: accountId,
      groupAllowFrom: ["*"],
    };
    upsert((acc.groups ??= {}));
  }
  await writeCfg(cfg);
  return { conflictWith: null };
}

// ---------- Login QR (spawn CLI detached) ----------

/** Một lần bấm «Đăng nhập QR», từ lúc chạy lệnh tới lúc lệnh thoát. */
export type LuotDangNhap = {
  startedAt: number;
  /** Nhật ký hook lúc bấm. null: chưa có tệp; "loi": không xem được. */
  nhatKy: { ino: number; co: number } | null | "loi";
  /** Giờ ghi ảnh QR của đúng lượt này; null: chưa có ảnh. */
  anhLuc: number | null;
  /** Lệnh đã thoát. `ma` null: bị tín hiệu dừng, hoặc không chạy được. */
  ketThuc: { luc: number; ma: number | null } | null;
};
type DauAnh = { mtimeMs: number; size: number } | null;
type LoginHandle = { child: ChildProcess; luot: LuotDangNhap; anhCu: DauAnh; xong: Promise<void>; biDung: boolean; biGo: boolean };
const logins = new Map<string, LoginHandle>();
/** Lượt gần nhất thoát 0 của mỗi tài khoản — lượt hỏng sau nó không xoá được mốc này. */
const thanhCong = new Map<string, LuotDangNhap>();
/** Hàng đợi «dừng lượt cũ, chạy lượt mới» của mỗi tài khoản: hai tab cùng bấm vẫn chỉ một tiến trình sống. */
const hangDoi = new Map<string, Promise<unknown>>();

/** Thư viện của lệnh đăng nhập chỉ giữ một mã trong 100 giây, tệp ảnh thì không đổi theo. */
const QR_SONG_MS = 100_000;
const CHO_QR_MS = 20_000;
const CHO_DUNG_MS = 5_000;

/** Tiền tố tên ảnh QR đăng nhập — NGUỒN DUY NHẤT: qrFile() ghi theo nó, /api/zalo-media chặn theo nó (so-be-mat-api). */
export const LOGIN_QR_PREFIX = "openclaw-zalouser-qr-";

/** Đường ảnh QR đăng nhập của một tài khoản thu. */
export function loginQrPath(accountId: string): string {
  return path.join(QR_DIR, `${LOGIN_QR_PREFIX}${accountId === "default" ? "default" : accountId}.png`);
}

/** Tệp có phải ảnh QR đăng nhập không — so tên (không phân biệt hoa thường), không so thư mục. */
export function isLoginQrFile(p: string): boolean {
  return path.basename(p).toLowerCase().startsWith(LOGIN_QR_PREFIX);
}

function qrFile(accountId: string): string {
  return loginQrPath(accountId);
}

function trongHang<T>(accountId: string, viec: () => Promise<T>): Promise<T> {
  const ra = (hangDoi.get(accountId) ?? Promise.resolve()).then(viec);
  hangDoi.set(accountId, ra.catch(() => {}));
  return ra;
}

/** Dừng lượt đang chạy và chờ nó thoát hẳn, để ảnh QR của nó không ghi đè ảnh của lượt sau. */
async function dungLuot(h: LoginHandle | undefined): Promise<void> {
  if (!h || h.luot.ketThuc || h.child.pid === undefined) return;
  const nhom = -h.child.pid; // detached: lệnh và tiến trình con của nó là một nhóm
  const gui = (tin: NodeJS.Signals) => {
    try {
      process.kill(nhom, tin);
    } catch {
      /* vừa thoát */
    }
  };
  const choThoat = () => {
    let hen: ReturnType<typeof setTimeout>;
    return Promise.race([h.xong, new Promise<void>((r) => (hen = setTimeout(r, CHO_DUNG_MS)))]).finally(() => clearTimeout(hen));
  };
  h.biDung = true;
  gui("SIGTERM");
  await choThoat();
  gui("SIGKILL"); // cả khi lệnh đã thoát: tiến trình con còn sống sẽ ghi ảnh đè lên lượt sau
  if (!h.luot.ketThuc) await choThoat();
}

const xemNhatKy = async (): Promise<LuotDangNhap["nhatKy"]> => {
  try {
    const s = await stat(HOOK_LOG);
    return { ino: s.ino, co: s.size };
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "ENOENT" ? null : "loi";
  }
};

const dauAnh = async (accountId: string): Promise<DauAnh> => {
  try {
    const s = await stat(qrFile(accountId));
    return { mtimeMs: s.mtimeMs, size: s.size };
  } catch {
    return null;
  }
};

/** Ảnh QR do chính lượt này ghi; ảnh có sẵn từ trước khi chạy lệnh thì không tính. Ghi `anhLuc` ở lần thấy đầu. */
async function anhCuaLuot(accountId: string, h: LoginHandle): Promise<string | null> {
  const dau = await dauAnh(accountId);
  if (!dau || dau.size === 0) return null;
  if (h.anhCu && dau.mtimeMs === h.anhCu.mtimeMs && dau.size === h.anhCu.size) return null;
  h.luot.anhLuc ??= dau.mtimeMs;
  return readQr(accountId);
}

/**
 * Xin mã QR: dừng lượt cũ của tài khoản (mã của nó có thể đã chết), chạy lệnh đăng nhập mới, chờ ảnh tối đa 20 giây.
 * Lệnh thật cần tới 35 giây mới có mã — ảnh ra muộn thì `zaloLoginStatus` trả.
 */
export async function startZaloLogin(
  accountId: string,
): Promise<{ qrBase64: string | null; startedAt: string }> {
  if (!isZaloAdminAvailable()) throw new Error(CLOUD_ERR);
  const cfg = await readCfg();
  requireLoginAccount(cfg, accountId);
  const { spawn } = await import("node:child_process");
  const h = await trongHang(accountId, async (): Promise<LoginHandle> => {
    await dungLuot(logins.get(accountId));
    const luot: LuotDangNhap = { startedAt: Date.now(), nhatKy: await xemNhatKy(), anhLuc: null, ketThuc: null };
    const anhCu = await dauAnh(accountId);
    const proc = spawn(OPENCLAW, ["channels", "login", "--channel", "zalouser", "--account", accountId], {
      detached: true,
      stdio: "ignore",
    });
    const xong = new Promise<void>((ra) => {
      const ghi = (ma: number | null) => {
        // Trang vừa dừng lệnh này: thoát 0 là thoát sạch theo lệnh dừng, không phải đã quét.
        luot.ketThuc ??= { luc: Date.now(), ma: ma === 0 && moi.biDung ? null : ma };
        if (moi.biGo) {
          if (logins.get(accountId) === moi) logins.delete(accountId);
        } else if (luot.ketThuc.ma === 0) thanhCong.set(accountId, luot);
        ra();
      };
      proc.once("exit", ghi);
      proc.once("error", () => ghi(null));
    });
    proc.unref();
    const moi: LoginHandle = { child: proc, luot, anhCu, xong, biDung: false, biGo: false };
    logins.set(accountId, moi);
    return moi;
  });
  const startedAt = new Date(h.luot.startedAt).toISOString();
  for (const het = Date.now() + CHO_QR_MS; Date.now() < het; ) {
    if (logins.get(accountId) !== h) break; // đã huỷ, hoặc lượt khác thay
    const daThoat = h.luot.ketThuc !== null; // xem TRƯỚC khi đọc ảnh: lệnh ghi ảnh rồi thoát ngay vẫn trả được ảnh
    const qrBase64 = await anhCuaLuot(accountId, h);
    if (qrBase64) return { qrBase64, startedAt };
    if (daThoat) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  return { qrBase64: null, startedAt };
}

async function readQr(accountId: string): Promise<string | null> {
  try {
    const buf = await readFile(qrFile(accountId));
    return buf.toString("base64");
  } catch {
    return null;
  }
}

/** Lượt đăng nhập của tài khoản: ảnh QR còn quét được (chỉ khi lệnh còn chạy và mã chưa quá 100 giây), lượt này, lượt thành công gần nhất. */
export async function zaloLoginStatus(accountId: string): Promise<{
  qrBase64: string | null;
  processAlive: boolean;
  luot: LuotDangNhap | null;
  thanhCong: LuotDangNhap | null;
}> {
  const h = isZaloAdminAvailable() ? logins.get(accountId) : undefined;
  const xongTruoc = isZaloAdminAvailable() ? (thanhCong.get(accountId) ?? null) : null;
  if (!h) return { qrBase64: null, processAlive: false, luot: null, thanhCong: xongTruoc };
  const anh = await anhCuaLuot(accountId, h);
  const processAlive = h.luot.ketThuc === null;
  const conHan = h.luot.anhLuc !== null && Date.now() - h.luot.anhLuc < QR_SONG_MS;
  return { qrBase64: processAlive && conHan ? anh : null, processAlive, luot: h.luot, thanhCong: thanhCong.get(accountId) ?? null };
}

/** Lệnh xem trạng thái mất khoảng 1,4 giây — nhớ đầu ra 10 giây cho mọi tài khoản, các lời hỏi cùng lúc chung một lệnh. */
const NHO_TRANG_THAI_MS = 10_000;
let statusCache: { at: number; text: Promise<string> } | null = null;

const CHU_KENH = ["running", "stopped", "connected", "disconnected"];

/**
 * Kênh của tài khoản có nối không, đọc từ đầu ra `openclaw channels status`. null: không biết (gateway im nên lệnh chỉ
 * in theo cấu hình, hoặc không có dòng của tài khoản). Tên tài khoản do người đặt nên chỉ đọc phần sau nhãn.
 */
export function trangThaiKenh(stdout: string, accountId: string): boolean | null {
  if (stdout.includes("config-only status")) return null;
  const nhan = `- Zalo Personal ${accountId}`;
  for (const dong of stdout.split("\n")) {
    if (!dong.startsWith(`${nhan}: `) && !dong.startsWith(`${nhan} (`)) continue;
    const sau = /^(?: \(.*\))?: ((?:enabled|disabled|configured|not configured|linked|not linked|running|stopped)\b.*)$/.exec(dong.slice(nhan.length));
    const chu = sau?.[1].split(",").map((c) => c.trim()) ?? [];
    if (!chu.some((c) => CHU_KENH.includes(c))) return null;
    return chu.includes("connected");
  }
  return null;
}

/** Kênh của tài khoản đang nối không; gateway không trả lời thì null. */
export async function kenhNoi(accountId: string): Promise<boolean | null> {
  if (!isZaloAdminAvailable()) return null;
  // Trị tuyệt đối: đồng hồ máy chỉnh lùi thì câu đã nhớ mang giờ tương lai, không được coi là còn mới.
  if (!statusCache || Math.abs(Date.now() - statusCache.at) > NHO_TRANG_THAI_MS) {
    const text = run(OPENCLAW, ["channels", "status"], { timeout: 15000 }).then((r) => r.stdout);
    statusCache = { at: Date.now(), text };
  }
  try {
    return trangThaiKenh(await statusCache.text, accountId);
  } catch {
    return null;
  }
}

/** Có tiến trình đăng nhập QR đang chạy cho tài khoản này không (huỷ khi không có gì thì không ghi audit). */
export function coTienTrinhDangNhap(accountId: string): boolean {
  const h = logins.get(accountId);
  return !!h && h.luot.ketThuc === null;
}

/**
 * Tài khoản sắp bị gỡ: quên lần đăng nhập của phiên cũ, để thêm lại đúng mã này không hiện giờ bài cũ. Lệnh đang chạy thì
 * không dừng — nó tự kết thúc và lúc ấy không dựng lại mốc.
 */
function quenDangNhap(accountId: string): void {
  thanhCong.delete(accountId);
  const h = logins.get(accountId);
  if (!h) return;
  h.biGo = true;
  if (h.luot.ketThuc) logins.delete(accountId);
}

/** Huỷ lượt đang chạy. Mốc của lượt thành công trước đó giữ nguyên. */
export async function cancelZaloLogin(accountId: string): Promise<void> {
  if (!isZaloAdminAvailable()) return;
  await trongHang(accountId, async () => {
    const h = logins.get(accountId);
    logins.delete(accountId);
    await dungLuot(h);
  });
}

// ---------- Directory nhóm (membership thật) ----------

export type ZaloGroupDir = { groupId: string; name: string };

const dirCache = new Map<string, { at: number; rows: ZaloGroupDir[] }>();
const DIR_TTL_MS = 300_000; // membership đổi hiếm — 5 phút

/** Directory nhóm từ Zalo (membership thật). CLI mất ~8s/lượt → cache 5 phút;
 * force=true bỏ cache (nút refresh trên UI). isFresh=false khi cache lạnh —
 * caller có thể kick refresh ngầm thay vì chờ. */
export async function listZaloGroupDirectory(
  accountId: string,
  force = false,
): Promise<ZaloGroupDir[]> {
  if (!isZaloAdminAvailable()) return [];
  const hit = dirCache.get(accountId);
  if (!force && hit && Date.now() - hit.at < DIR_TTL_MS) return hit.rows;
  await refreshZaloGroupDirectory(accountId);
  return dirCache.get(accountId)?.rows ?? [];
}

/** Refresh ngầm: không await — render không bao giờ chờ CLI ~8s. */
export function refreshZaloGroupDirectoryInBackground(accountId: string): void {
  const hit = dirCache.get(accountId);
  if (hit && Date.now() - hit.at < DIR_TTL_MS) return; // còn tươi
  void refreshZaloGroupDirectory(accountId).catch(() => {});
}

/** Đọc snapshot cache (không đợi) — rỗng nếu lạnh. */
export function readCachedDirectory(accountId: string): ZaloGroupDir[] {
  return dirCache.get(accountId)?.rows ?? [];
}

export function directoryCacheIsFresh(accountId: string): boolean {
  const hit = dirCache.get(accountId);
  return !!hit && Date.now() - hit.at < DIR_TTL_MS;
}

async function refreshZaloGroupDirectory(accountId: string): Promise<void> {
  const { stdout } = await run(
    OPENCLAW,
    ["directory", "groups", "list", "--channel", "zalouser", ...(accountId !== "default" ? ["--account", accountId] : [])],
    { timeout: 30000 },
  );
  const rows: ZaloGroupDir[] = [];
  for (const m of stdout.matchAll(/│\s*(group:\S+)\s*│\s*([^│]+?)\s*│/g)) {
    rows.push({ groupId: m[1], name: m[2] });
  }
  dirCache.set(accountId, { at: Date.now(), rows });
}
