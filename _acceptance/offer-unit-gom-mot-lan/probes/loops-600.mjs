// loops-600.mjs — đọc kết quả EXPLAIN (ANALYZE, FORMAT JSON) của câu chính 600 từ stdin, in số lần chạy bước gom trong hai CTE
// gan_can_link, truc_link. Dùng ở ap-may-thu.md bước 1 và 4a. Cùng hàm với phép đo E4 (toc-do.mjs).
import { readFileSync } from "node:fs";

import { CTE_600, loopsGomTrongCte, msCte } from "./toc-do.mjs";

const vao = readFileSync(0, "utf8");
const plan = JSON.parse(vao.slice(vao.indexOf("["), vao.lastIndexOf("]") + 1));
for (const ten of CTE_600) console.log(`${ten}: gom loops = ${loopsGomTrongCte(plan, ten)} · CTE chạy ${Math.round(msCte(plan, ten))} ms`);
