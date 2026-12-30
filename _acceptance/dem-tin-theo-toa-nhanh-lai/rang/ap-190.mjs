#!/usr/bin/env node
// ap-190.mjs — HT108: áp 190 lên DB của riêng lượt trước khi chạy bộ kiểm data-api.
import { createRequire } from "node:module";
import path from "node:path";

import { GOC, dbLuot, sql190 } from "../../../pipeline/tests/dem-tin-theo-toa.than.mjs";

const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const c = new pg.Client({ connectionString: dbLuot() });
await c.connect();
await c.query(sql190());
await c.end();
console.log("ap-190: đã áp");
