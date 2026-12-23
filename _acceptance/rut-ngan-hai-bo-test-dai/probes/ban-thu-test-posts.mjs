// HT83 — sinh bản thử của test-posts.test.mjs: thân ca giữ nguyên, withTx chỉ thêm bước dựng tập bài nhỏ trong lược đồ riêng.
// node ban-thu-test-posts.mjs <số bài mẫu> > pipeline/scripts/_ht83-thu.test.mjs (tệp tạm, chạy xong xoá)
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const n = Number(process.argv[2] ?? 2000);
let s = readFileSync(path.join(ROOT, "pipeline/scripts/test-posts.test.mjs"), "utf8");
const thay = (a, b) => { if (s.split(a).length !== 2) throw new Error(`bản thử: «${a.slice(0, 50)}» phải có đúng một chỗ`); s = s.replace(a, () => b); };
thay('import { exitCodeFor, measureResidue } from "./test-data-residue.mjs";',
  'import { TEST_POST_SQL_T, exitCodeFor, measureResidue } from "./test-data-residue.mjs";\nimport { luocDoRieng } from "../lib/luoc-do-rieng.mjs";');
thay("    // stg_zalo_posts.snapshot_id có khoá ngoại", `    {
      const sc = await luocDoRieng(c, ["stg_zalo_posts"], { tienTo: "tp" });
      const t0 = performance.now();
      const r = await c.query(\`INSERT INTO \${sc}.stg_zalo_posts SELECT t.* FROM public.stg_zalo_posts t WHERE \${TEST_POST_SQL_T}
        OR (t.post_id, t.snapshot_id) IN (SELECT post_id, snapshot_id FROM public.stg_zalo_posts ORDER BY md5(post_id) LIMIT ${n})\`);
      await c.query(\`ANALYZE \${sc}.stg_zalo_posts\`);
      console.log(\`tap bai: \${r.rowCount} bài, \${Math.round(performance.now() - t0)} ms\`);
    }
    // stg_zalo_posts.snapshot_id có khoá ngoại`);
process.stdout.write(s);
