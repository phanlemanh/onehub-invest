// ho-so.mjs — HT106: bốn hồ sơ data-api, danh sách phép đọc từ chính evals.yaml bằng bộ đọc của kit; không chép tay danh sách 35 phép.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const TOI = "phep-do-nguon-an-chay-lai-duoc";
export const HO_SO = ["data-api-tin-hien-thi", "data-api-nguon-an-dong-khi-so-rong", "data-api-lien-he-nguoi-ban-trong-tin", "data-api-schema-mau-du-bang-property"];
const can = createRequire(import.meta.url);
export const kit = can(path.join(GOC, "lib/evidence-core.cjs"));
const { parseEvals, stripComment } = can(path.join(GOC, "lib/eval-yaml.cjs"));
const bocNhay = (s) => kit.unquoteScalar(s.trim());
export const doc = (goc, p) => readFileSync(path.join(goc, p), "utf8");

/** Mọi phép của bốn hồ sơ ở một gốc cây: { slug, id, ten, criterion, cmd, status, superseded_by, expected }. */
export function docPhep(goc = GOC) {
  return HO_SO.flatMap((slug) => parseEvals(doc(goc, `_acceptance/${slug}/evals.yaml`), ["criterion", "cmd", "status", "superseded_by", "expected"], bocNhay)
    .map((e) => ({ ...e, slug, ten: `${slug}/${e.id}`, status: stripComment(e.status), superseded_by: stripComment(e.superseded_by) })));
}
export const nghi = (e) => e.status !== "";
/** Lệnh thật của một phép: giải `config:` bằng bộ giải của kit. */
export function lenhThat(cmd, goc = GOC) {
  if (!cmd.startsWith("config:")) return cmd;
  const l = kit.resolveConfigKey(doc(goc, "_acceptance/config.yaml"), cmd.slice(7));
  if (!l) throw new Error(`không giải được ${cmd}`);
  return l;
}
