// db-mau.mjs — DB khuôn cho các lượt đo ZC40, nằm trong cụm dùng một lần. Không chép thẳng DB chính của cụm được: ảnh PostGIS có tiến trình nền
// luôn giữ một phiên trên DB ấy, mà CREATE DATABASE … TEMPLATE đòi không còn phiên nào.
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

import { chotDbThu } from "../../../pipeline/lib/db-thu-chot.mjs";

const GOC = path.resolve(import.meta.dirname, "../../..");
const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const URL_GOC = chotDbThu({ ten: "zc40 db-mau.mjs" });
const TIEN_TO = new URL(URL_GOC).pathname.slice(1);
export const urlCua = (ten) => { const u = new URL(URL_GOC); u.pathname = `/${ten}`; return u.href; };
export const noi = async (url) => { const c = new pg.Client({ connectionString: url }); await c.connect(); return c; };
const quanTri = async (cau) => { const c = await noi(urlCua("postgres")); try { await c.query(cau); } finally { await c.end(); } };

const MAU = `${TIEN_TO}_mau`;
/** Dựng khuôn từ migration rồi cho `gieo(client)` đặt dữ liệu chung. */
export async function dungMau(gieo = async () => {}) {
  await quanTri(`CREATE DATABASE ${MAU}`);
  execFileSync(process.execPath, [path.join(GOC, "scripts/ci-db-init.mjs")], { env: { ...process.env, DATABASE_URL: urlCua(MAU) }, stdio: ["ignore", "ignore", "inherit"] });
  const c = await noi(urlCua(MAU));
  try { await gieo(c); } finally { await c.end(); }
}
let hang = Promise.resolve();
/** Chép khuôn thành một DB riêng (xếp hàng: hai lệnh chép cùng lúc thì Postgres từ chối một). Trả URL. */
export const taoDb = (ten) => (hang = hang.then(async () => { await quanTri(`CREATE DATABASE ${TIEN_TO}_${ten} TEMPLATE ${MAU}`); return urlCua(`${TIEN_TO}_${ten}`); }));
