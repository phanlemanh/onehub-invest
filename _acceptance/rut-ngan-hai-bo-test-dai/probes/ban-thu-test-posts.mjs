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
        OR (t.post_id, t.snapshot_id) IN (SELECT post_id, snapshot_id FROM public.stg_zalo_posts WHERE agent_id = 'apify-facebook' ORDER BY md5(post_id) LIMIT ${n})
        OR (t.post_id, t.snapshot_id) IN (SELECT post_id, snapshot_id FROM public.stg_zalo_posts WHERE agent_id IS DISTINCT FROM 'apify-facebook' ORDER BY md5(post_id) LIMIT ${n})\`);
      await c.query(\`ANALYZE \${sc}.stg_zalo_posts\`);
      const t1 = performance.now();
      const nghi = await c.query(\`UPDATE sale_offer_records o SET retired_at = now(), retired_reason = 'het_trong_luot'
        WHERE o.source IN ('S03', 'S05') AND o.retired_at IS NULL
          AND NOT EXISTS (SELECT 1 FROM unnest(o.post_ids) u JOIN \${sc}.stg_zalo_posts t ON t.post_id = u)\`);
      console.log(\`cho nghỉ ngoài tập: \${nghi.rowCount} tin, \${Math.round(performance.now() - t1)} ms\`);
      console.log(\`tap bai: \${r.rowCount} bài, \${Math.round(performance.now() - t0)} ms\`);
    }
    // stg_zalo_posts.snapshot_id có khoá ngoại`);
process.stdout.write(s);
