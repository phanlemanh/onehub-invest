// E1/AC-1 (ma-album-s03): chạy monitor.group-gating.test.ts của plugin zalouser NGAY trong thư mục extension.
// Môi trường dev thiếu exports «openclaw/plugin-sdk/channel-test-helpers» (mục này bị loại khỏi bản xuất bản) và bộ chạy gốc
// test-projects gãy ở bước build (tsgo panic) — nên trỏ mục đó về mã nguồn src/plugin-sdk, và các gói trong kho (packages/<tên>,
// chưa build dist trong dev) về src của chúng. Gói ngoài kho (vd @openclaw/fs-safe) giữ đường thường. Không đổi mã test hay plugin.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
const OC = process.env.OPENCLAW_SRC ?? join(process.env.HOME, "dev/openclaw");
const GOI = readdirSync(join(OC, "packages")).filter((g) => existsSync(join(OC, "packages", g, "src")));
const nhom = GOI.map((g) => g.replace(/[-]/g, "\\-")).join("|");
export default {
  root: join(OC, "extensions/zalouser"),
  resolve: {
    alias: [
      { find: /^openclaw\/plugin-sdk\/channel-test-helpers$/, replacement: join(OC, "src/plugin-sdk/channel-test-helpers.ts") },
      { find: new RegExp(`^@openclaw\\/(${nhom})\\/(.+)$`), replacement: join(OC, "packages/$1/src/$2.ts") },
      { find: new RegExp(`^@openclaw\\/(${nhom})$`), replacement: join(OC, "packages/$1/src/index.ts") },
    ],
  },
  test: { include: ["src/monitor.group-gating.test.ts"], environment: "node", server: { deps: { inline: [/openclaw\/dist\//, /node_modules\/openclaw\//] } } },
};
