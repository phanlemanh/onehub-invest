// khung.ts (VHZ3) — chạy một ca trên gateway THẬT: bước mở kênh, bộ hẹn nối lại, bộ tự kiểm 5 phút, câu hỏi phiên của vòng sức khoẻ mỗi phút.
// Plugin thật: khai báo kênh (shared.ts), hỏi phiên và bộ nghe (zalo-js.ts), thư viện kênh thật. Giả: máy chủ, kho phiên, đồng hồ.
// Không dùng monitor.ts: nó cần cả bộ máy xử lý bài; khung chép đúng phần quyết định kênh sống hay chết (nghe → lỗi → kênh thoát).
import path from "node:path";
import { stripVTControlCharacters } from "node:util";
import { vi } from "vitest";
import { createZalouserPluginBase } from "../../../extensions/zalouser/src/shared.js";
import { setZalouserRuntime } from "../../../extensions/zalouser/src/runtime.js";
import { ZALOUSER_CREDENTIALS_NAMESPACE, zalouserCredentialStoreKey } from "../../../extensions/zalouser/src/session-state.js";
import { getZaloUserInfo, startZaloListener, startZaloQrLogin } from "../../../extensions/zalouser/src/zalo-js.js";
import { buildChannelAccountSnapshotFromAccount } from "../../channels/plugins/status.js";
import { enableConsoleCapture, setConsoleTimestampPrefix } from "../../logging/console.js";
import { loggingState } from "../../logging/state.js";
import { channelReadyPatch } from "../../plugin-sdk/gateway-runtime.js";
import { createRuntimeLogging } from "../../plugins/runtime/runtime-logging.js";
import { setActivePluginRegistry } from "../../plugins/runtime.js";
import { createTestGatewayScheduler } from "../../test-utils/gateway-scheduler-clock.js";
import { startChannelHealthMonitor } from "../channel-health-monitor.js";
import { createTestChannelManager, createTestChannelRegistry } from "../server-channels.test-support.js";
import { HEALTH_REFRESH_INTERVAL_MS } from "../server-constants.js";
import { CAU_LO, GAI, KetNoiGia, MayChuGia, thayQuetQR, thayWs, type Dang } from "./mang-gia.js";

export const GIAY = 1000;
export const PHUT = 60 * GIAY;
/** Hạn giờ một lượt sức khoẻ: HEALTH_COLLECTION_TIMEOUT_MS ở src/gateway/health/collector.ts (hằng không xuất ra ngoài). */
const HAN_SUC_KHOE = 7 * GIAY;

const GOC = process.env.HP_GOC ?? path.resolve(import.meta.dirname, "../../..");
thayWs(GOC);

/** Luồng ra mà launchd ghi thành gateway.log: cùng hai bước gateway thật bật lúc chạy (bắt console, đóng dấu giờ), chỉ thay đích ghi. */
const luongRa: string[] = [];
process.env.OPENCLAW_TEST_CONSOLE = "1";
for (const m of ["log", "info", "warn", "error", "debug", "trace"] as const) {
  console[m] = (...a: unknown[]) => void luongRa.push(a.map(String).join(" "));
}
loggingState.cachedConsoleSettings = null;
enableConsoleCapture();
setConsoleTimestampPrefix(true);

export type KetQuaHoi = "linked" | "not-linked" | "unknown" | "loi";
/** Bản phá: làm hành vi của bản vá hỏng đúng một chỗ, để chứng phép đo bắt được chỗ ấy. Đặt qua HP_PHA. */
export type Pha = "nuot-kho" | "moi-loi-chua-ro" | "khong-dang-nhap-lai" | "luon-mat";
const PHA = (process.env.HP_PHA || null) as Pha | null;

export type TrangThai = { running?: boolean; linked?: boolean; restartPending?: boolean; reconnectAttempts?: number };
/** Một gateway đang chạy với plugin thật và máy chủ giả. */
export type San = {
  may: MayChuGia;
  hoSo: string;
  mo: () => Promise<void>;
  ghi: (s: string) => void;
  nhatKy: string[];
  trangThai: () => TrangThai;
  hoiPhien: () => Promise<KetQuaHoi>;
  /** Mọi lượt hỏi phiên đã xong, theo giờ xong. */
  cacLuotHoi: { luc: number; ketQua: KetQuaHoi }[];
  /** Số lượt hỏi phiên đang chờ kết quả, kể cả lượt gateway hỏi trước khi mở kênh. */
  dangHoi: number;
  soLanDong: number;
  lenLuc: number | null;
  nhipKe: number;
  /** Ghi phiên mới vào kho, như bước quét QR vừa xong; từ đó máy chủ từ chối phiên cũ. */
  ghiPhienMoi: () => void;
  /** Mở mã QR trước (như người vận hành), rồi `quetXong` là lúc điện thoại bấm đồng ý. */
  moQuetQR: () => Promise<void>;
  quetXong: () => void;
  /** Số lần plugin ghi vào kho phiên. */
  soGhiKho: number;
  luongRa: () => string[];
  /** So nhật ký với các lượt hỏi đã xong: mỗi lượt khác «linked» đúng một dòng đúng khuôn, ngoài ra không dòng nào. `null` là khớp. */
  lechDong: () => string | null;
  dong: () => Promise<void>;
};

let soCa = 0;
export async function moSan(tuyChon: { sucKhoeSauMs?: number; chiPlugin?: boolean } = {}): Promise<San> {
  const profile = `${GAI.hoSo}-${++soCa}`; // mỗi ca một tên: plugin giữ phiên theo tên trong bộ nhớ
  const may = new MayChuGia();
  vi.stubGlobal("fetch", may.fetch);
  KetNoiGia.dangMo = [];
  KetNoiGia.tongMo = 0;
  KetNoiGia.mangLanh = () => may.dang === null || /^(kho-loi|hoi-)/.test(may.dang);

  // Kho theo đúng tên ngăn và đúng khoá plugin dùng: đọc sai chỗ thì thấy «không có phiên», như máy thật.
  const O = `${ZALOUSER_CREDENTIALS_NAMESPACE}/${zalouserCredentialStoreKey(profile)}`;
  const kho = new Map<string, unknown>([
    [
      O,
      {
        profile,
        imei: GAI.maMay,
        cookie: [{ key: "vhz3", value: GAI.cookie, domain: "chat.zalo.me", path: "/" }],
        userAgent: "vhz3-trinh-duyet-gia",
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ],
  ]);
  const ghiPhienMoi = () => {
    const cu = kho.get(O) as Record<string, unknown>;
    const cookie = `${GAI.cookie}-moi`;
    kho.set(O, { ...cu, imei: `${GAI.maMay}-moi`, cookie: [{ key: "vhz3", value: cookie, domain: "chat.zalo.me", path: "/" }], createdAt: new Date().toISOString() });
    may.chiNhanCookie = cookie;
  };
  let quetXong = () => {};
  const moQuetQR = async () => {
    const cho = new Promise<void>((r) => (quetXong = r));
    thayQuetQR(GOC, async () => {
      await cho;
      const cookie = `${GAI.cookie}-moi`;
      may.chiNhanCookie = cookie;
      return { imei: `${GAI.maMay}-moi`, cookie: [{ key: "vhz3", value: cookie, domain: "chat.zalo.me", path: "/" }], userAgent: "vhz3-trinh-duyet-gia" };
    });
    may.dang = "tu-choi-khong-data"; // plugin chỉ đưa mã khi phiên cũ đang không dùng được
    const mo = startZaloQrLogin({ profile, timeoutMs: 5 * GIAY });
    await vi.advanceTimersByTimeAsync(5 * GIAY);
    if (!(await mo).qrDataUrl) {
      throw new Error("VHZ3 khung: không mở được mã QR");
    }
    may.dang = null;
  };
  let docTruoc = -1;
  const doc = (o: string) => {
    // Hai lần đọc của một lượt hỏi nằm trong cùng một mili giây của đồng hồ giả.
    const lanHai = docTruoc === Date.now();
    docTruoc = Date.now();
    if (may.dang === "kho-loi" || (may.dang === "kho-loi-lan-hai" && lanHai)) {
      throw new Error(`kho phiên giả: database is locked ${CAU_LO}`);
    }
    return may.dang === "kho-trong" ? undefined : kho.get(o);
  };
  setZalouserRuntime({
    logging: createRuntimeLogging(),
    state: {
      openKeyedStore: ({ namespace }: { namespace: string }) => ({
        lookup: async (k: string) => {
          const v = doc(`${namespace}/${k}`);
          const cham = may.chamKho;
          may.chamKho = 0;
          if (cham) {
            await new Promise((r) => setTimeout(r, cham));
          }
          return v;
        },
        register: async (k: string, v: unknown) => {
          san.soGhiKho += 1;
          kho.set(`${namespace}/${k}`, v);
        },
        update: async (k: string, f: (v: unknown) => unknown) => {
          const v = f(doc(`${namespace}/${k}`));
          if (v !== undefined) {
            san.soGhiKho += 1;
            kho.set(`${namespace}/${k}`, v);
          }
        },
      }),
    },
  } as never);

  const t0 = Date.now();
  const nhatKy: string[] = [];
  const ghi = (s: string) => nhatKy.push(`${((Date.now() - t0) / PHUT).toFixed(2)}' ${s}`);
  luongRa.length = 0;
  const san = { soGhiKho: 0, dangHoi: 0, soLanDong: 0, lenLuc: null, nhipKe: 0, cacLuotHoi: [] } as unknown as San;
  const cfg = { channels: { zalouser: { enabled: true, profile } } };
  const base = createZalouserPluginBase({ setupWizard: {} as never, setupContract: {} as never });
  const hoiGoc = base.config.isLinked as (a: unknown, c: unknown) => Promise<KetQuaHoi>;
  const isLinked = async (account: unknown, cauHinh: unknown): Promise<KetQuaHoi> => {
    const truoc = { tuChoi: may.soTuChoiHoi, dangNhap: may.soDangNhap };
    san.dangHoi += 1;
    let ketQua: KetQuaHoi = await hoiGoc(account, cauHinh).finally(() => void (san.dangHoi -= 1));
    if (PHA === "nuot-kho" && may.dang === "kho-loi") {
      ketQua = "not-linked";
    } else if (PHA === "moi-loi-chua-ro" && ketQua === "not-linked") {
      ketQua = "unknown";
    } else if (PHA === "khong-dang-nhap-lai" && may.soTuChoiHoi > truoc.tuChoi && may.soDangNhap > truoc.dangNhap) {
      ketQua = "not-linked";
    }
    san.cacLuotHoi.push({ luc: Date.now(), ketQua });
    return ketQua;
  };
  const plugin = {
    ...base,
    config: { ...base.config, isLinked },
    gateway: {
      apiVersion: 2,
      // Theo channel.ts startAccount và monitor.ts: hỏi tên (bỏ qua lỗi) → nghe → lỗi thì kênh thoát.
      startAccount: async (ctx: {
        account: { profile: string; accountId: string };
        abortSignal: AbortSignal;
        setStatus: (p: Record<string, unknown>) => void;
      }) => {
        await getZaloUserInfo(ctx.account.profile).catch(() => null);
        await new Promise<void>((xong, hong) => {
          ctx.abortSignal.addEventListener("abort", () => xong(), { once: true });
          startZaloListener({
            accountId: ctx.account.accountId,
            profile: ctx.account.profile,
            abortSignal: ctx.abortSignal,
            onMessage: () => {},
            onError: (e) => {
              san.soLanDong += 1;
              ghi(`kênh thoát: ${e.message}`);
              hong(e);
            },
          }).then(() => {
            san.lenLuc = Date.now();
            ghi("kênh lên");
            ctx.setStatus({ accountId: ctx.account.accountId, ...channelReadyPatch() });
          }, hong);
        });
      },
    },
  };
  setActivePluginRegistry(createTestChannelRegistry(plugin as never));
  const manager = createTestChannelManager({ channelIds: ["zalouser"], getRuntimeConfig: () => cfg as never });
  const scheduler = createTestGatewayScheduler("fake-timers");
  const trangThai = () => {
    const a = manager.getRuntimeSnapshot().channelAccounts.zalouser?.default;
    return { running: a?.running, linked: a?.linked, restartPending: a?.restartPending, reconnectAttempts: a?.reconnectAttempts };
  };

  // Vòng sức khoẻ: hỏi phiên bằng đúng hàm gateway dùng, nhịp thật, hạn 7 giây thật; lượt quá hạn vẫn chạy nốt ở nền như máy thật.
  const lichSucKhoe = {
    id: "maintenance:health",
    atMs: scheduler.now() + (tuyChon.sucKhoeSauMs ?? 0),
    everyMs: HEALTH_REFRESH_INTERVAL_MS,
    run: async () => {
      const account = plugin.config.resolveAccount(cfg as never, "default");
      const hoi = buildChannelAccountSnapshotFromAccount({
        plugin: plugin as never,
        cfg: cfg as never,
        accountId: "default",
        account,
        runtime: manager.getRuntimeSnapshot().channelAccounts.zalouser?.default,
      }).catch(() => null);
      let han: ReturnType<typeof setTimeout> | undefined;
      await Promise.race([hoi, new Promise((r) => (han = setTimeout(r, HAN_SUC_KHOE)))]);
      clearTimeout(han);
      san.nhipKe = Date.now() + HEALTH_REFRESH_INTERVAL_MS;
    },
  };
  // «chiPlugin»: chỉ gọi thẳng hàm của plugin, không để bộ máy gateway hỏi phiên chen vào giữa.
  if (!tuyChon.chiPlugin) {
    scheduler.schedule(lichSucKhoe);
  }
  const monitor = tuyChon.chiPlugin ? null : startChannelHealthMonitor({ scheduler, channelManager: manager });

  return Object.assign(san, {
    may,
    hoSo: profile,
    mo: () => manager.startChannel("zalouser"),
    ghi,
    nhatKy,
    trangThai,
    hoiPhien: async () => {
      const ketQua = await isLinked(plugin.config.resolveAccount(cfg as never, "default"), cfg);
      return PHA === "luon-mat" ? "not-linked" : ketQua; // chỉ lượt hỏi do phép đo gọi, để kênh vẫn mở được mà gây việc xen vào
    },
    ghiPhienMoi,
    moQuetQR,
    quetXong: () => quetXong(),
    luongRa: () => [...luongRa],
    lechDong: () => {
      const dem = (ds: string[]) => ({ unknown: ds.filter((x) => x === "unknown").length, "not-linked": ds.filter((x) => x === "not-linked").length });
      const cua = luongRa.map((d) => stripVTControlCharacters(d)).filter((d) => d.includes("phiên S03"));
      const doc = cua.map((d) => /phiên S03: (mất phiên|chưa hỏi được phiên), loại [a-z-]+$/.exec(d)?.[1]);
      const [dong, hoi] = [
        dem(doc.map((c) => (c === "mất phiên" ? "not-linked" : c ? "unknown" : "sai-khuon"))),
        dem(san.cacLuotHoi.map((l) => l.ketQua)),
      ];
      return doc.every(Boolean) && JSON.stringify(dong) === JSON.stringify(hoi) ? null : `dòng ${JSON.stringify(dong)} trên ${cua.length}, lượt hỏi ${JSON.stringify(hoi)}`;
    },
    dong: async () => {
      monitor?.shutdown();
      const dung = manager.stopChannel("zalouser");
      await vi.advanceTimersByTimeAsync(10 * GIAY);
      await dung;
      scheduler.beginClose();
      vi.unstubAllGlobals();
    },
  });
}

export type Luc = "vua-dong" | "vua-khoi-dong" | "dang-song";
export type Ca = {
  dang: Dang | null;
  luc: Luc;
  /** Lỗi kéo dài bao lâu. */
  loiMs: number;
  /** Mã máy chủ đóng kết nối (lúc «vua-dong»). */
  maDong?: number;
  /** Theo dõi bao lâu sau khi hết lỗi. */
  sauMs: number;
};
export type KetQua = {
  /** Kênh lên lại sau khi hết lỗi bao lâu; `null` là không lên. */
  lenLaiMs: number | null;
  soLanDong: number;
  soDangNhap: number;
  /** Số lần plugin ghi kho phiên từ lúc bắt đầu lỗi. */
  soGhiKho: number;
  /** Kết quả các lượt hỏi xong từ lúc bắt đầu lỗi tới 12 giây sau khi hết. */
  hoiLucLoi: KetQuaHoi[];
  lechDong: string | null;
  goiNgoai: string[];
  cuoi: TrangThai;
  /** Trạng thái đóng băng ngay trước khi hết lỗi. */
  luocLoi: TrangThai;
  nhatKy: string[];
};

export async function chayCa(ca: Ca): Promise<KetQua> {
  const san = await moSan();
  const { may, ghi, nhatKy, trangThai } = san;
  const batLoi = () => {
    may.dang = ca.dang;
    ghi(`BẮT ĐẦU LỖI (${ca.dang ?? "không lỗi"})`);
  };
  if (ca.luc === "vua-khoi-dong") {
    batLoi();
  }
  const mo = san.mo();
  if (ca.luc !== "vua-khoi-dong") {
    await vi.advanceTimersByTimeAsync(12 * PHUT);
    await mo;
    if (!trangThai().running || KetNoiGia.dangMo.length !== 1) {
      throw new Error(`VHZ3 khung hỏng: kênh không sống trước khi gây lỗi\n${nhatKy.join("\n")}`);
    }
    san.soLanDong = 0;
    if (ca.luc === "vua-dong") {
      batLoi();
      KetNoiGia.dangMo[0]!.dong(ca.maDong ?? 1006, "");
    } else {
      // Lỗi bắt đầu 1 giây trước một nhịp hỏi. Đây là ca xấu nhất của lỗi 20 giây: lượt hỏi quá 12 giây, kết nối bị tắt, và lượt hỏi của
      // lần hẹn 5 giây sau vẫn rơi vào lỗi. Bắt đầu sớm 5 giây thì bản trước vòng chỉ tắt kết nối rồi kịp lên lại (đo 29/12, dạng «treo»).
      await vi.advanceTimersByTimeAsync(san.nhipKe - Date.now() - GIAY);
      batLoi();
    }
  }
  const truocLoi = may.soDangNhap;
  const truocGhi = san.soGhiKho;
  const lucLoi = Date.now();
  san.lenLuc = ca.luc === "dang-song" ? san.lenLuc : null;
  await vi.advanceTimersByTimeAsync(ca.loiMs);
  const luocLoi = trangThai();
  may.dang = null;
  const hetLoi = Date.now();
  ghi("HẾT LỖI");
  await vi.advanceTimersByTimeAsync(ca.sauMs);

  const cuoi = trangThai();
  const kq: KetQua = {
    lenLaiMs: cuoi.running && KetNoiGia.dangMo.length === 1 && san.lenLuc !== null ? Math.max(0, san.lenLuc - hetLoi) : null,
    soLanDong: san.soLanDong,
    soDangNhap: may.soDangNhap - truocLoi,
    soGhiKho: san.soGhiKho - truocGhi,
    hoiLucLoi: san.cacLuotHoi.filter((l) => l.luc >= lucLoi && l.luc <= hetLoi + 12 * GIAY).map((l) => l.ketQua),
    lechDong: san.lechDong(),
    goiNgoai: may.goiNgoai,
    cuoi,
    luocLoi,
    nhatKy,
  };
  await san.dong();
  return kq;
}
