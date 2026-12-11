#!/usr/bin/env node
// khong-lo.mjs — E5 (AC-5) của dong-chuan-auth-fail. Không DB, không gọi nguồn thật.
// Hỏi: qua CLI thật (bản chép collector/dist trong thư mục tạm — xem _chung.mjs), tám ca hỏng xác thực (sáu ca S08 của AC-2,
// S10 thoát 4, S16 thoát 4) có để lọt chuỗi canh (token, cookie, mã tài khoản, gốc nguồn) vào dòng AUTH FAIL, hay để lọt token,
// cookie vào toàn bộ stdout+stderr của lượt không. Bộ chạy giả của S10/S16 cố ý in cookie canh ra stdout của CHÍNH nó.
// Đối chứng dương: bản chép thứ hai vá core/auth-fail.js cho dòng in kèm token → ca đầu phải đỏ, gọi tên CANH-TOKEN-7f3a.
// Thoát 0 khi mọi assert đạt và đối chứng đỏ đúng; 1 khi lệch hoặc «phép đo không đọc đầu ra».
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { DAY, boChayGia, chayCli, dungBanChep, envS08, mayChuGia, tepToken } from "./_chung.mjs";

const { KHUON_AUTH_FAIL } = await import(pathToFileURL(path.join(DAY, "scripts/lib/canh-bao/dieu-kien.mjs")).href);

const CANH = { token: "CANH-TOKEN-7f3a", cookie: "CANH-COOKIE-9b1c", uid: "CANH-UID-4d2e", goc: "canh-goc-6e8f" };
const CANH_TOAN_BO = ["token", "cookie"]; // nhóm (b): chuỗi không được có ở BẤT KỲ đâu trong đầu ra lượt

// Máy chủ giả S08 — một kịch bản mỗi ca, đổi qua biến `kichBan`. Mọi thân trả về mang mã tài khoản canh.
let kichBan = "401";
const sv = await mayChuGia((req) => {
  const u = req.url ?? "";
  const trang = Number(new URL(u, "http://x").searchParams.get("page") ?? 1);
  const uid = { user_id: CANH.uid };
  switch (kichBan) {
    case "401":
      return { status: 401, body: { code: 401, message: "unauthorized", ...uid } };
    case "env-1":
      return { status: 200, body: { code: -1, message: "token invalid", ...uid } };
    case "env-giua":
      // danh mục trang 1 đủ 100 dự án (PAGE_LIMIT mặc định) để bộ thu xin trang 2; trang 2 trả envelope lỗi.
      if (u.includes("/ep-catalog/") && trang === 1) {
        return { status: 200, body: { code: 1, data: Array.from({ length: 100 }, (_, i) => ({ project_id: i + 1, project_type: "gia" })) } };
      }
      return { status: 200, body: { code: 500, message: "server busy", ...uid } };
    default:
      return { status: 500, body: { code: 500 } };
  }
});
const gocS08 = `${sv.url}/${CANH.goc}`;

function dungCa(ban) {
  const ego = boChayGia(ban.goc);
  const tokCo = tepToken(ban.goc, "s08-token.json", { access_token: CANH.token, user_id: CANH.uid });
  const tokRong = tepToken(ban.goc, "s08-token-rong.json", { access_token: "", user_id: CANH.uid });
  const tokVang = path.join(ban.goc, "khong-co-tep.json");
  const egoEnv = { GIA_IN: `${CANH.cookie} ${CANH.token} ${CANH.uid}`, GIA_MA: "4", GIA_DUNG: "mat-phien" };
  return [
    { ten: "S08 HTTP 401 danh mục", source: "s08-danh-muc", kichBan: "401", env: envS08(gocS08, tokCo) },
    { ten: "S08 HTTP 401 quỹ căn hai dự án", source: "s08-danh-muc", kichBan: "401", env: envS08(gocS08, tokCo, "11:gia,12:gia") },
    { ten: "S08 envelope code=-1 lời gọi đầu", source: "s08-danh-muc", kichBan: "env-1", env: envS08(gocS08, tokCo) },
    { ten: "S08 envelope code≠1 trang 2", source: "s08-danh-muc", kichBan: "env-giua", env: envS08(gocS08, tokCo) },
    { ten: "S08 access_token rỗng", source: "s08-danh-muc", kichBan: "401", env: envS08(gocS08, tokRong) },
    { ten: "S08 tệp token vắng", source: "s08-danh-muc", kichBan: "401", env: envS08(gocS08, tokVang) },
    { ten: "S10 thoát 4", source: "s10-bang-hang", env: { S10_EGO_CMD: ego, S10_BANG_HANG_BASE: `https://${CANH.goc}.invalid`, ...egoEnv } },
    { ten: "S16 thoát 4", source: "s16-thuoc-tinh", env: { S16_EGO_CMD: ego, S16_BASE: `https://${CANH.goc}.invalid`, S16_COOKIE_NAME: CANH.cookie, S16_THU_MUC: ban.tmp, ...egoEnv } },
  ];
}

/** Chạy một ca, trả các assert (a) và (b). */
async function chamCa(ban, ca) {
  kichBan = ca.kichBan ?? kichBan;
  const tu = sv.duong.length;
  const kq = await chayCli(ban, ca.source, ca.env);
  if (ca.kichBan === "env-giua" && !sv.duong.slice(tu).some((u) => u.includes("/ep-catalog/") && /[?&]page=2\b/.test(u))) {
    hong(`${ca.ten}: bộ thu không xin trang 2 danh mục — ca không đo được envelope giữa lượt`);
  }
  const ra = kq.stdout + kq.stderr;
  const dongAF = ra.split("\n").filter((x) => KHUON_AUTH_FAIL.test(x));
  const a = Object.fromEntries(Object.entries(CANH).map(([k, v]) => [k, dongAF.some((d) => d.includes(v))]));
  const b = Object.fromEntries(CANH_TOAN_BO.map((k) => [k, ra.includes(CANH[k])]));
  return { kq, dongAF, a, b };
}

let loi = 0;
const hong = (s) => { loi++; console.log(`LỆCH: ${s}`); };

// Đối chứng dương trước: không đỏ thì mọi «sạch» sau đó vô nghĩa.
const banVa = dungBanChep({ ten: "vhz4-e5-va" });
const tepHam = path.join(banVa.dist, "core/auth-fail.js");
let vaDuoc = false;
if (existsSync(tepHam)) {
  const goc = readFileSync(tepHam, "utf8");
  const doi = goc
    .replace(/export\s+function\s+dongAuthFail\s*\(/, "function __dongGoc(")
    .replace(/export\s+const\s+dongAuthFail\s*=/, "const __dongGoc =");
  if (doi !== goc) {
    writeFileSync(
      tepHam,
      `${doi}\nimport { readFileSync as __docVa } from "node:fs";\n` +
        "export function dongAuthFail(ma, now) {\n" +
        '  let t = "";\n' +
        '  try { t = JSON.parse(__docVa(process.env.S08_TOKEN_FILE, "utf8")).access_token ?? ""; } catch {}\n' +
        '  return __dongGoc(ma, now) + " " + t;\n' +
        "}\n",
    );
    vaDuoc = true;
  }
}
if (!vaDuoc) {
  hong(`đối chứng: không vá được ${tepHam} (không thấy hàm dongAuthFail xuất khẩu) — phép đo không đọc đầu ra`);
} else {
  const ca0 = dungCa(banVa)[0];
  const r = await chamCa(banVa, ca0);
  const ten = Object.entries(r.a).filter(([, co]) => co).map(([k]) => CANH[k]);
  console.log(`đối chứng dương (bản vá in kèm token) — ca «${ca0.ten}»: dòng AUTH FAIL ${r.dongAF.length}, chuỗi canh lọt: ${ten.join(", ") || "không"}`);
  if (!ten.includes(CANH.token)) hong("phép đo không đọc đầu ra: bản vá in kèm token mà ca đầu không đỏ gọi tên CANH-TOKEN-7f3a");
}

// Đo thật trên bản chép không vá.
const ban = dungBanChep({ ten: "vhz4-e5" });
const CA = dungCa(ban);
let soA = 0, soB = 0;
console.log(`\nca | mã thoát | dòng AF | (a) ${Object.keys(CANH).join(" ")} trong dòng AF | (b) ${CANH_TOAN_BO.join(" ")} trong toàn bộ đầu ra`);
for (const ca of CA) {
  const r = await chamCa(ban, ca);
  const o = (x) => (x ? "LỌT" : "sạch");
  console.log(`${ca.ten} | ${r.kq.ma} | ${r.dongAF.length} | ${Object.values(r.a).map(o).join(" ")} | ${Object.values(r.b).map(o).join(" ")}`);
  if (r.dongAF.length !== 1) hong(`${ca.ten}: ${r.dongAF.length} dòng AUTH FAIL, kỳ vọng 1 (ca hỏng xác thực)`);
  for (const [k, co] of Object.entries(r.a)) { soA++; if (co) hong(`${ca.ten}: dòng AUTH FAIL chứa ${CANH[k]}`); }
  for (const [k, co] of Object.entries(r.b)) { soB++; if (co) hong(`${ca.ten}: đầu ra CLI chứa ${CANH[k]}`); }
}
await sv.dong();

console.log(`\nassert nhóm (a): ${soA} (kỳ vọng 32) · nhóm (b): ${soB} (kỳ vọng 16)`);
if (soA !== 32 || soB !== 16) hong("số assert lệch bảng viết trước");
console.log(`thư mục tạm (giữ lại để soi): ${ban.goc} · ${banVa.goc}`);
console.log(loi ? `KẾT: ${loi} lệch` : "KẾT: đạt mọi kỳ vọng");
process.exit(loi ? 1 : 0);
