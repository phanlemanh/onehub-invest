// Gieo DB của lượt cho E11 (chạy bởi probes/ui.sh): áp mọi migration vào DB trắng, rồi năm lô 100, một lô 8 và một lô 1 (không nguồn thẻ cài) phòng ngủ tách nhau bằng phiên bản đọc. Chữ bịa.
import { createRequire } from "node:module"
import path from "node:path"
import { pathToFileURL } from "node:url"

import { CAT_CHUYEN_SQL, gieo, SNAP_SQL } from "./lo-gieo"

if (!process.env.DBV_PG_SERVER) throw new Error("lo-ui-gieo: thiếu DBV_PG_SERVER, không gieo vào DB chung")
const GOC = path.resolve(import.meta.dirname, "../../..")
const pg = createRequire(path.join(GOC, "app/package.json"))("pg") as typeof import("pg")
const { taoDbThu } = (await import(pathToFileURL(path.join(GOC, "pipeline/scripts/db-thu-dbv.mjs")).href)) as { taoDbThu: (ten: string) => Promise<string> }
const url = await taoDbThu("oneinvest_dbv_nb5_ui")
const c = new pg.Client({ connectionString: url })
await c.connect()
await c.query(CAT_CHUYEN_SQL); await c.query(SNAP_SQL)
for (const ban of ["u1", "u2", "u3", "u4", "u5"]) await gieo(c, ban, 100, { ngoai: 20 })
await gieo(c, "u6", 8, { ngoai: 4 })
await gieo(c, "u7", 1)
await c.end()
console.log(`DATABASE_URL=${url}`)
