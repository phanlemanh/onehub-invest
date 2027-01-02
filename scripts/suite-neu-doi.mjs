#!/usr/bin/env node
// suite-neu-doi.mjs — chạy một suite của lượt chấm S4 / ghim lại CHỈ khi nhánh đổi vùng của suite đó.
//
//   node scripts/suite-neu-doi.mjs <tên-suite> -- <lệnh>
//
// Tệp đổi = merge-base(origin/main, HEAD)..HEAD ∪ cây làm việc (so HEAD) ∪ tệp chưa theo dõi. Có tệp trong vùng → chạy
// `bash -c <lệnh>` từ gốc kho, trả đúng mã thoát. Không có → in «bỏ qua», thoát 0. Không chắc → CHẠY (bảo thủ):
// không giải được gốc, suite lạ, chỉ đổi _acceptance/ (đường nền đầu vòng), diff rỗng, SUITE_NEU_DOI=chay.
// CI (`ci-test.yml`) vẫn chạy đủ agent, app, app_ui, pipeline, ui_lint_rules trên mọi PR (pipeline ở CI vẫn là
// một lệnh; lượt chấm chạy hai nửa pipeline_a, pipeline_b) — đây chỉ cắt lượt chấm trên
// máy. RIÊNG portal_static (check-portal-compliance.mjs, gồm cổng lộ tầng A) KHÔNG có trong CI: nó chỉ chạy ở lượt chấm
// và ghim lại, nên vùng của nó phải phủ đủ mọi tệp nó nạp (S4 r1 t1).
// Hồ sơ: _acceptance/s4-suite-theo-vung. Bảng vùng đo bằng test canh phủ (scripts/suite-neu-doi.test.mjs, S4V-AC-5).
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Tệp test của các module đọc tệp của module khác (import, chép fixture, quét cây) — vùng rộng theo đo 10/11.
const LOI_APP = [
  "app/**", "agent/**", "pipeline/**", "scripts/**", "db/**", "data-api/**", "CONTEXT.md",
  ".claude/skills/onehub-ui/**", "docs/architecture/**", "docs/product/**", "docs/ops/**",
  "_acceptance/tap-nhan-mau-ocp1/**",
  // app/probes/da3-dau-cuoi.test.tsx chạy bộ đo S1 đóng băng và ghi evidence của hồ sơ DA3 — đầu vào, đầu ra của probe.
  "_acceptance/bang-noi-ma-du-an/**",
  // pipeline/lib/tong-hop-nguoi.mjs (NG1) đọc phép đếm độc lập của hồ sơ khi chạy --doi-chieu; app nạp pipeline/lib.
  "_acceptance/tong-hop-theo-nguoi/probes/dem-doc-lap.sql",
  // app/tests/kev2-thu-thap.test.tsx rút khuôn dòng log từ hook Zalo (KEV2): hook đổi chữ log thì suite app phải chạy.
  "collector/openclaw/handler.js",
  // app/tests/thuoc-tinh-nguon-s06.test.tsx (TS1) đọc bảng giá trị viết trước của hồ sơ (năm mã nội thất, chín mã pháp lý).
  "_acceptance/thuoc-tinh-nguon-s06/probes/bang-gia-tri.mjs",
  // app/tests/mot-can-nha-lech.test.tsx (DO4) dựng khối Một Căn Nhà từ dữ liệu viết trước của hồ sơ DO2.
  "_acceptance/do-mot-can-nha/rang/fixture.mjs",
  // app/tests/kiem-sau-dang-nhap.test.tsx (VH6) đọc đoạn nhật ký mẫu, bảng mốc viết trước và bản chạy của hồ sơ.
  "_acceptance/kiem-sau-dang-nhap-s03/rang/**",
];

const LOI_PIPELINE = [
  "pipeline/**", "db/**", "scripts/**", "agent/**", "app/**", "collector/src/**", "collector/docs/**",
  "collector/scripts/**", "data-api/src/**", "tools/**", "CONTEXT.md", "LO-TRINH.html", "docs/ROADMAP.md",
  // pipeline/lib/hop-dong-thu/nap.mjs (BT4) dựng bản thu từ bộ mẫu của khối thu rồi nạp; test bộ ghi S06 kiểm bằng lệnh kiểm và bảng khuôn ấy.
  "collector/contract/**",
  "docs/ops/**",
  "docs/adr/**", "docs/research/pty-project-type-s06.md",
  // pipeline/sync-cloud-che.test.mjs (HT26 SCC-9) chạy mã của data-api bằng tsx của gói data-api — tham chiếu thư mục gốc gói;
  // mã nguồn đã có ở data-api/src/** (đường trần, không «data-api/**», để đổi README… của data-api không kéo suite pipeline).
  "data-api",
  // pipeline/scripts/noi-du-an-s08-that.mjs (DA55 E7) nạp probe bảng phủ của hồ sơ.
  "_acceptance/soat-noi-s08-danh-ba/probes/bang-phu.mjs",
  // pipeline/lib/tong-hop-nguoi.mjs và hai tệp test NG1 đọc phép đếm độc lập của hồ sơ.
  "_acceptance/tong-hop-theo-nguoi/probes/dem-doc-lap.sql",
  "_acceptance/danh-ba-phuong-xa-toan-quoc/**", "_acceptance/du-an-cua-tin-len-dinh-vi/**",
  "_acceptance/gop-tin-chi-anh-o-transform/**",
  "_acceptance/lay-mau-khu-trung-theo-tin/**", "_acceptance/nhom-dang-ky-hai-lan-s03/**",
  "_acceptance/s03-len-cong/**", "_acceptance/tap-nhan-mau-ocp1/**", "_acceptance/truong-nhan-s03-081/**",
  "_acceptance/the-dia-chi-nhom-s03/ap-may-thu/**",
  // pipeline/scripts/kho-thuoc-tinh-du-an.test.mjs (DA15) đọc hồ sơ: trích DD 2.1, tờ áp, lùi.
  "_acceptance/kho-thuoc-tinh-du-an/**",
  // HT69 mang hộ: test của BT5 (sổ lượt chạy S06) và GT6 (đổi giá cùng căn) đọc ba tệp này; hai hàng ấy không được đổi scripts/ hoặc đã chấm xong.
  "_acceptance/so-luot-chay-s06/ap-may-thu.md",
  "_acceptance/so-luot-chay-s06/contract.md",
  "_acceptance/doi-gia-cung-can/discovery/dd-2.1-trich.json",
  // pipeline/tests/dien-tich-suy-ra.itest.mjs (GC2 E5) áp tệp lùi của migration 154.
  "_acceptance/dien-tich-suy-ra-toa-truc/lui/**",
  // pipeline/tests/offer-area-band.itest.mjs (GC3 E1) áp tệp lùi của view 158.
  "_acceptance/dien-tich-suy-ra-len-cong/lui/**",
  // pipeline/sync-cloud-tang-dan-pg.test.mjs (HT10) và pipeline/tests/offer-area-band-sync.itest.mjs (GC3 E2b) dựng DB «cloud» từ
  // catalog cloud ghim băm của HT47.
  "_acceptance/sync-cloud-swap-vuot-tran-cong-mgmt/probes/catalog-cloud.json",
  // pipeline/tests/gan-tin-ddl.itest.mjs (VT1 AC-7) đọc tờ áp của hồ sơ để đối chiếu lệnh áp với tệp DDL.
  "_acceptance/gan-tin-len-cloud/ap.md",
  // pipeline/tests/trang-du-an-ddl.itest.mjs (DA13 E15) đọc tờ áp của hồ sơ: đủ năm mục, lệnh áp khớp tệp DDL.
  "_acceptance/trang-du-an-invest/ap.md",
  // pipeline/sync-cloud-nguyen-van.test.mjs (PL37 E4) đọc tờ áp của hồ sơ: đủ năm mục, chờ lời riêng cho phần cloud.
  "_acceptance/hien-toa-phan-khu-nguyen-van/ap.md",
  "_acceptance/phuong-khong-trai-du-an/ap-may-thu/**", // DV5: test PKT-AC-8 đọc tệp lùi 143-lui.sql, 145-lui.sql
  // pipeline/scripts/mau-bai-lac-du-an.test.mjs đọc hồ sơ mẫu v2 thật (khoá 100 mã, hạt giống, n) — đầu vào của test (TG2).
  "_acceptance/dong-dau-dia-chi-luc-nap/evidence/mau-bai-lac-du-an-v2.md",
  "_acceptance/huong-view-noi-that/ap-may-thu/**", // CG12: pipeline/scripts/huong-view-noi-that.itest.mjs đọc tệp lùi 170-lui.sql
  // PB37: pipeline/scripts/doi-khong-gian-upi-thu.mjs và test của nó đọc tệp lùi, hồ sơ áp và số chạy thử của hồ sơ.
  "_acceptance/data-api-doi-khong-gian-ma-nha/**",
  // PB37: pipeline/tests/khong-gian-upi-rao.test.mjs quét tệp kế hoạch này (vùng lịch sử của rào kho).
  "docs/plan/pham-vi-cong-nha-phat-trien-1212.md",
  // pipeline/scripts/noi-du-an-nguon-that.mjs so với bộ đo S1 đóng băng của hồ sơ DA3 (đếm độc lập với mã của hàng).
  "_acceptance/bang-noi-ma-du-an/probes/s1/do.mjs",
  // pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs (DA75 BDT-8) đọc hồ sơ áp thật: đủ năm mục, lệnh và số chạy thử.
  "_acceptance/bi-danh-toa-con-thieu/ho-so-ap.md",
  // pipeline/tests/bac-b1-khu-cap-phuong.itest.mjs (DA14b DA14B-AC-8) đọc năm tệp hồ sơ áp ap-may-thu/ và chạy kiem-sau.sql.
  "_acceptance/bac-b1-chi-khu-cap-phuong/**",
  // pipeline/scripts/gop-nguoi-s06.test.mjs (NG0 AC-8) đọc câu đếm độc lập của hồ sơ để đối chiếu với bộ dựng.
  "_acceptance/gop-nguoi-dang-va-nguoi-mang-so-s06/probes/dem-doc-lap.sql",
  // pipeline/scripts/thuoc-tinh-s06-luoc-do.test.mjs (TS1 E2) đọc bảng giá trị viết trước của hồ sơ để soát miền hai trường mới.
  "_acceptance/thuoc-tinh-nguon-s06/probes/bang-gia-tri.mjs",
  // pipeline/do-mot-can-nha.test.mjs (DO2) nạp bộ dựng dữ liệu bịa và chạy câu đo đường đo của hồ sơ.
  "_acceptance/do-mot-can-nha/rang/fixture.mjs", "_acceptance/do-mot-can-nha/rang/duong-do.sql",
  // pipeline/scripts/s01-gia.test.mjs, s01-gia.itest.mjs (HT76) đọc mẫu phản hồi thật và câu đặt lại giá đêm của tờ áp.
  "_acceptance/gia-mot-dem-s01/mau/**", "_acceptance/gia-mot-dem-s01/ap-may-thu/dat-lai-gia-dem.sql",
  // pipeline/scripts/quyen-nguon.test.mjs (BT11) tra căn cứ của sổ quyền: luật kho, năm hồ sơ được trỏ làm căn cứ, và bảng ô đo của hồ sơ.
  "AGENTS.md", "_acceptance/data-api-tin-hien-thi/contract.md", "_acceptance/gan-tin-len-cloud/contract.md", "_acceptance/danh-ba-len-cloud/contract.md",
  "_acceptance/trang-du-an-invest/contract.md", "_acceptance/data-api-du-an-cho-inventory/contract.md", "_acceptance/quyen-dung-cua-nguon-mot-cho/rang/o-do.mjs",
];

// Ca cần dữ liệu thật (34 ca pipeline của scripts/ci-bo-qua.json, suite pipeline_that, hồ sơ db-thu-tach-khoi-cum-that):
// chạy trên bản chép ~30′ nên vùng HẸP — tệp test của các ca, tệp chúng nạp (đồ thị import tĩnh), tệp chúng chạy bằng
// tiến trình con hay đọc SQL. Canh phủ hai chiều trong scripts/suite-neu-doi.test.mjs: đồ thị import tĩnh hiện tại, và
// fixture tệp thật sự mở của một lượt chạy thật (scripts/fixtures/pipeline-that-tep-mo.json). Không chứa LO-TRINH.html,
// collector/src/**, docs/**.
const VUNG_THAT = [
  "pipeline/scripts/test-posts.test.mjs", "pipeline/scripts/deals-phi-ly.test.mjs",
  "pipeline/scripts/ops-facts-so-tong-hop.test.mjs", "pipeline/scripts/install-collector-api.test.mjs",
  "pipeline/scripts/reassign-areas.test.mjs", "pipeline/scripts/transform-zalo-loai-tin-doi-chieu.test.mjs",
  "pipeline/scripts/ops-apply-plist.test.mjs", "pipeline/scripts/assert-rut-thay.test.mjs",
  "pipeline/scripts/do-hang-ngay.test.mjs", "agent/config/doc-gop-s03.json", "agent/config/tran-chung.json", "agent/src/enrich/doc-gop-s03/prompt.ts",
  "pipeline/scripts/capture-ops-facts.mjs", "pipeline/scripts/ops-facts-fixture.mjs", "pipeline/scripts/test-data-residue.mjs",
  "pipeline/*.mjs", "pipeline/*.sh", "pipeline/package.json", "pipeline/lib/**", "pipeline/sql/**", "pipeline/data/**",
  "pipeline/cron/com.oneinvest.collector-api.plist",
  "pipeline/cron/com.oneinvest.ops-apply.plist",
  "db/migrations/**", "db/db-thu.sh", "db/dau-luoc-do.sql",
  "scripts/check-freshness.mjs", "scripts/lib/**", "scripts/ci-bo-qua.json", "scripts/install-collector-api.sh",
  "scripts/fixtures/launchctl-list-2026-10-23.txt", "docs/ops/runtime-map.md",
  // pipeline/sync-cloud.mjs (HT26) nạp động phép đếm thô độc lập của bộ soát tên nguồn trên cloud.
  "scripts/do-ten-nguon-cloud.mjs",
  // pipeline/sync-cloud.mjs (GC3) trỏ tệp DDL cloud của offer_area_band trong BANG_TUY_CHON.
  "docs/ops/cloud-schema-catchup-2026-12-02-offer-area-band.sql",
  // pipeline/sync-cloud.mjs (VT1) trỏ tệp DDL cloud của hai bảng gắn tin trong BANG_TUY_CHON (thông điệp «áp … rồi lượt sau chép»).
  "docs/ops/cloud-schema-catchup-2026-12-01-gan-tin.sql",
  // pipeline/sync-cloud.mjs (DA13) trỏ tệp DDL cloud của bảng hồ sơ dự án công khai trong BANG_TUY_CHON.
  "docs/ops/cloud-schema-catchup-2026-12-05-trang-du-an.sql",
  // pipeline/sync-cloud.mjs (DN4) trỏ tệp DDL cloud của bốn bảng chiếu danh bạ trong BANG_TUY_CHON.
  "docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql",
  // pipeline/sync-cloud.mjs (PB41) trỏ tệp DDL cloud của sổ dự án trong BANG_TUY_CHON.
  "docs/ops/cloud-schema-catchup-2026-12-21-so-du-an.sql",
  // pipeline/sync-cloud.mjs (NG5) trỏ tệp DDL cloud của danh bạ Người trong BANG_TUY_CHON.
  "docs/ops/cloud-schema-catchup-2026-12-20-danh-ba-nguoi.sql",
  // pipeline/lib/tong-hop-nguoi.mjs (NG1) đọc phép đếm độc lập của hồ sơ khi chạy --doi-chieu.
  "_acceptance/tong-hop-theo-nguoi/probes/dem-doc-lap.sql",
  // pipeline/label-sample.mjs (GCQ1) nạp bộ đo quy ước nhóm khi chọn mẫu theo nhóm.
  "pipeline/scripts/do-quy-uoc-nhom.mjs",
  "app/package.json", "package.json",
];

export const VUNG = {
  app: LOI_APP,
  app_ui: LOI_APP,
  ui_lint_rules: ["app/**", "db/**", "CONTEXT.md", ".claude/skills/onehub-ui/**"],
  // Hai nửa của `cd pipeline && npm test` (tach-suite-pipeline, 13/11) chạy trên cùng một cây mã, nên cùng vùng:
  // tệp nào kéo nửa A thì cũng kéo nửa B. Chia nửa là chia theo tệp test, không theo vùng mã.
  pipeline_a: LOI_PIPELINE,
  pipeline_b: LOI_PIPELINE,
  pipeline_that: VUNG_THAT,
  agent: [
    "agent/**", "db/**", "pipeline/**", "scripts/**", "docs/ops/**",
    "app/src/lib/ops/review-can-cu.ts", "app/src/lib/vocab.generated.ts",
    "app/tests/the-duyet-du-can-cu.test.tsx", "app/tests/the-duyet-phuong-lech-gia.test.tsx",
    // agent/probes/du-lieu-that.test.ts readdirSync đúng thư mục này để đếm tệp tạm của lượt (l2-bao-thu-doi-probe-that,
    // nhận main 16/11); cả đường thư mục trần lẫn tệp dưới nó đều phải nằm trong vùng.
    "app/probes", "app/probes/**",
    // scripts/do-ten-nguon-cloud.mjs (HT26) mượn pg qua createRequire(app/package.json).
    "app/package.json",
    "_acceptance/config.yaml", "_acceptance/chon-model-theo-o/**", "_acceptance/the-ghep-can-tin-roi-kho/**",
  ],
  // check-portal-compliance.mjs nạp các cổng check-*.mjs cùng thư mục; tier-a-source-names.mjs rút tên nguồn từ
  // db/migrations (seed source_registry) và mask-source-names.mjs của pipeline — đổi migration là đổi cổng tầng A.
  portal_static: [
    "app/**", "db/**", "scripts/check-portal-compliance.mjs", "scripts/check-ops-tier-a.mjs",
    "scripts/check-deals-api.mjs", "scripts/check-api-surface.mjs", "scripts/check-mcp-tools.mjs",
    "scripts/lib/ops-visible-strings.mjs", "scripts/lib/tier-a-source-names.mjs", "pipeline/lib/mask-source-names.mjs",
  ],
};

// Mỗi suite còn chạy khi chính bộ lọc đổi — bộ lọc sai thì mọi quyết định sau nó sai.
const CHUNG = ["scripts/suite-neu-doi.mjs"];

const reGlob = (g) =>
  new RegExp("^" + g.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*/g, "\u0000").replace(/\*/g, "[^/]*").replace(/\u0000/g, ".*") + "$");

// `x/**` = mọi đường dưới x; không có `*` = khớp nguyên đường.
export function khop(duong, glob) {
  if (glob.endsWith("/**")) return duong.startsWith(glob.slice(0, -2));
  if (!glob.includes("*")) return duong === glob;
  return reGlob(glob).test(duong);
}

export const trongVung = (duong, vung) => vung.some((g) => khop(duong, g));

const tomTat = (vung) => (vung.length <= 4 ? vung.join(", ") : `${vung.slice(0, 4).join(", ")} … (+${vung.length - 4})`);

// Quyết định thuần: { chay, ly_do, kich? }. tep = null nghĩa là không đọc được diff.
export function quyetDinh(ten, tep, { ep = false } = {}) {
  if (ep) return { chay: true, ly_do: "ép chạy (SUITE_NEU_DOI=chay)" };
  const vung = VUNG[ten];
  if (!vung) return { chay: true, ly_do: `suite lạ «${ten}» — không có trong bảng vùng` };
  if (tep === null) return { chay: true, ly_do: "không giải được gốc so sánh — chạy đủ" };
  const ma = tep.filter((t) => !t.startsWith("_acceptance/"));
  // «Chưa có mã»: không tệp nào (ngoài _acceptance/) thuộc vùng của BẤT KỲ suite nào — đầu vòng nhánh mới có hồ sơ,
  // tài liệu thiết kế, kế hoạch; đường nền cần đủ sáu suite.
  const vungHop = [...CHUNG, ...Object.values(VUNG).flat()];
  if (!ma.some((t) => trongVung(t, vungHop))) return { chay: true, ly_do: "chưa có thay đổi mã (không tệp nào thuộc vùng suite nào) — chạy đủ làm nền" };
  const kich = ma.filter((t) => trongVung(t, [...CHUNG, ...vung]));
  const kichAcc = tep.filter((t) => t.startsWith("_acceptance/") && trongVung(t, vung));
  const tatCa = [...kich, ...kichAcc];
  if (tatCa.length) return { chay: true, ly_do: `đổi ${tatCa[0]}${tatCa.length > 1 ? ` (+${tatCa.length - 1} tệp trong vùng)` : ""}`, kich: tatCa };
  return { chay: false, ly_do: `không đổi ${tomTat(vung)} (${ma.length} tệp đổi ngoài vùng)` };
}

const git = (cwd, ...a) => execFileSync("git", a, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });

// Tập tệp đổi của nhánh; null khi không đọc được (không phải kho git, ref gốc vắng…).
export function tepDoi(cwd, base = process.env.SUITE_NEU_DOI_BASE) {
  try {
    const goc = base || "origin/main";
    const mb = git(cwd, "merge-base", goc, "HEAD").trim();
    // --no-renames: git bật nhận diện đổi tên mặc định, nên `git mv a b` chỉ in đường ĐÍCH. Tệp chuyển RA KHỎI vùng
    // của một suite sẽ không được tính là «đổi trong vùng» và suite bị bỏ qua tuy module vừa mất một tệp (S4 r3 t6).
    const dong = [
      git(cwd, "diff", "--no-renames", "--name-only", mb, "HEAD"),
      git(cwd, "diff", "--no-renames", "--name-only", "HEAD"),
      git(cwd, "ls-files", "--others", "--exclude-standard"),
    ].join("\n");
    // node_modules nối bằng symlink (dung-worktree-cham.sh) không phải thay đổi của nhánh.
    return [...new Set(dong.split("\n").map((s) => s.trim()).filter((s) => s && !/(^|\/)node_modules(\/|$)/.test(s)))].sort();
  } catch {
    return null;
  }
}

function gocKho(cwd) {
  try { return git(cwd, "rev-parse", "--show-toplevel").trim(); } catch { return cwd; }
}

// ── Lệnh scripts (hồ sơ suite-scripts-vao-luot-cham): chạy TRỌN bộ scripts/*.test.mjs theo đúng các bước `run` của job
// `scripts` trong ci-test.yml (đọc nguyên văn từ tệp workflow của gốc đang chạy), NGOÀI khoá s4 — bước chạy khô trước
// khi xin chấm và sau mỗi lần nhận main chạm scripts/**. Bước checkout, setup-node, «cài phụ thuộc» miễn: worktree đã nối
// node_modules (dung-worktree-cham.sh). DB trống dựng mới trong cùng server :5433 (cùng ảnh kartoza/postgis với services
// của job), xoá khi thoát kể cả khi bị ngắt; GitHub đặt CI=true cho mọi bước. Dòng cuối stdout là JSON `scripts-ci`;
// `--ho-so <slug>` nối dòng ấy vào _acceptance/<slug>/run-log.jsonl. `--tep a,b` chỉ cho phép đo: thay glob bằng tệp ấy.
export const BUOC_CI = ["kiểm cú pháp .mjs", "dựng DB trống từ migration", "test"];
const GLOB_TEST = "scripts/*.test.mjs";
const DB_CONTAINER = "one-invest-db";
const dbUrl = (ten) => `postgres://oneinvest:oneinvest@localhost:5433/${ten}`;

export function buocSuite(root) {
  const yaml = createRequire(path.join(root, "app/package.json"))("js-yaml");
  const job = yaml.load(readFileSync(path.join(root, ".github/workflows/ci-test.yml"), "utf8")).jobs?.scripts;
  if (!job) throw new Error("ci-test.yml không có job scripts");
  return BUOC_CI.map((ten) => {
    const b = (job.steps ?? []).find((s) => s.name === ten);
    if (!b?.run) throw new Error(`job scripts thiếu bước «${ten}»`);
    return { ten, lenh: b.run.trim() };
  });
}

// Đọc số ca từ dòng tổng kết của node --test (reporter spec «ℹ tests N» hay tap «# tests N»); không có thì null.
// Giữ các dòng tổng kết «ℹ|# tests|pass|fail N» khi chúng chảy qua. Reporter spec in chúng TRƯỚC khối «✖ failing tests»
// (in lại mọi ca đỏ kèm stack), nên giữ đuôi đầu ra là mất số ca đúng khi lượt đỏ dài.
const MAU_TONG_KET = /^(?:ℹ|#) (?:tests|pass|fail) \d+/;
export function boTongKet() {
  let du = "";
  const giu = [];
  return {
    nap(b) {
      const dong = (du + b).split("\n");
      du = dong.pop();
      for (const l of dong) if (MAU_TONG_KET.test(l)) giu.push(l);
    },
    text() { return [...giu, ...(MAU_TONG_KET.test(du) ? [du] : [])].join("\n"); },
  };
}

export function tomTatScripts(out, { sha, exit, giay }) {
  const so = (k) => { const m = [...out.matchAll(new RegExp(`^(?:ℹ|#) ${k} (\\d+)`, "gm"))].pop(); return m ? Number(m[1]) : null; };
  return { kind: "scripts-ci", ts: new Date().toISOString(), sha, exit, tests: so("tests"), pass: so("pass"), fail: so("fail"), giay };
}

// Tệp làm cây «bẩn» theo `git status --porcelain -z`: mọi thay đổi ngoài _acceptance/ (hồ sơ được phép đổi trong lượt, cùng
// luật với dòng scripts-ci và làn ghim lại). Đổi tên/chép có thêm một mục đường cũ ngay sau.
export function tepBan(z) {
  const muc = z.split("\0"), ra = [];
  for (let i = 0; i < muc.length; i++) {
    if (muc[i].length < 4) continue;
    const duong = [muc[i].slice(3)];
    if (/[RC]/.test(muc[i].slice(0, 2))) duong.push(muc[++i]);
    for (const d of duong) if (d && !d.startsWith("_acceptance/")) ra.push(d);
  }
  return ra;
}

const dx = (...a) => spawnSync("docker", ["exec", "-i", "-e", "PGPASSWORD=oneinvest", DB_CONTAINER, ...a], { encoding: "utf8" });

// Shell của bước: job không khai `shell:` thì runner Linux chạy `bash -e {0}` — không pipefail. Lệch thì gọi tên trong
// lechMoiTruong để SSL-AC-1 đỏ.
export const SHELL_CI = ["-e", "-c"];
export function lechMoiTruong(job, anhMay) {
  const sai = [];
  for (const [svc, c] of Object.entries(job.services ?? {}))
    if (c.image !== anhMay) sai.push(`services.${svc}.image: job ${c.image} ≠ máy ${anhMay}`);
  if (job.defaults?.run?.shell) sai.push(`defaults.run.shell: ${job.defaults.run.shell}`);
  for (const st of job.steps ?? []) if (st.run && st.shell) sai.push(`shell của bước «${st.name}»: ${st.shell}`);
  return sai;
}

// DB của lượt trước bị giết cứng (SIGKILL, máy tắt) không qua được finally: lượt sau xoá DB nào có pid ở đuôi không còn sống.
const MAU_DB = /^oneinvest_ci_scripts_(\d+)$/;
export function dbMoCoi(ten, song, pidMinh = process.pid) {
  return ten.filter((t) => { const m = MAU_DB.exec(t); return m && Number(m[1]) !== pidMinh && !song(Number(m[1])); });
}
const pidSong = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };

async function mainScripts(argv) {
  for (const k of ["--root", "--ho-so", "--tep"]) {
    const i = argv.indexOf(k);
    if (i >= 0 && (argv[i + 1] === undefined || argv[i + 1].startsWith("--"))) { console.error(`suite-neu-doi: ${k} thiếu giá trị`); return 2; }
  }
  const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
  const root = opt("--root") ? path.resolve(opt("--root")) : gocKho(process.cwd());
  const hoSo = opt("--ho-so");
  if (hoSo !== undefined && !(/^[a-z0-9][a-z0-9-]*$/.test(hoSo) && existsSync(path.join(root, "_acceptance", hoSo))))
    { console.error(`suite-neu-doi: hồ sơ «${hoSo}» không có ở ${root}/_acceptance`); return 2; }
  const tep = opt("--tep") ? opt("--tep").split(",").filter(Boolean) : null;
  const batDau = Date.now();
  const tongKet = boTongKet();
  // sha đọc TRƯỚC khi chạy: luật gộp buộc kết quả vào đỉnh bằng trường này, đọc sau thì commit giữa lượt nhận kết quả của cây cũ.
  let sha = null;
  try { sha = git(root, "rev-parse", "HEAD").trim(); } catch { /* không phải kho git: bị từ chối ở bước kiểm cây */ }
  // Mọi đường ra sau khi hồ sơ hợp lệ đi qua đây: luật gộp đọc dòng MỚI NHẤT, lượt hỏng không để dấu thì dòng xanh cũ vẫn thắng.
  const ket = (ma) => {
    const dong = JSON.stringify(tomTatScripts(tongKet.text(), { sha, exit: ma, giay: Math.round((Date.now() - batDau) / 100) / 10 }));
    if (hoSo) appendFileSync(path.join(root, "_acceptance", hoSo, "run-log.jsonl"), dong + "\n");
    console.log(dong);
    return ma;
  };
  let ban;
  try { ban = tepBan(git(root, "status", "--porcelain", "-z")); } catch (e) { console.error(`suite-neu-doi: không đọc được trạng thái cây ${root}: ${e.message}`); return ket(2); }
  if (ban.length) { console.error(`suite-neu-doi: từ chối chạy trên cây bẩn (${ban.length} tệp ngoài _acceptance/): ${ban.slice(0, 10).join(", ")}`); return ket(2); }
  let buoc;
  try { buoc = buocSuite(root); } catch (e) { console.error(`suite-neu-doi: ${e.message}`); return ket(2); }
  // Bước chạy trong nhóm tiến trình riêng: nhận tín hiệu thì ngắt cả nhóm (bash, node --test và con của nó) rồi đi tiếp đường
  // ra chung để xoá DB và ghi dòng tóm tắt. spawnSync không làm được: trình xử lý tín hiệu chỉ chạy sau khi con xong.
  let con = null, maNgat = 0;
  const ngat = (sig, so) => process.on(sig, () => {
    if (maNgat) return;
    maNgat = 128 + so;
    if (!con?.pid) return;
    const nhom = con.pid;
    try { process.kill(-nhom, "SIGTERM"); } catch { /* nhóm đã thoát */ }
    setTimeout(() => { try { process.kill(-nhom, "SIGKILL"); } catch { /* nhóm đã thoát */ } }, 10000).unref();
  });
  ngat("SIGHUP", 1); ngat("SIGINT", 2); ngat("SIGTERM", 15);
  const ten = `oneinvest_ci_scripts_${process.pid}`;
  const ds = dx("psql", "-U", "oneinvest", "-h", "localhost", "-d", "oneinvest", "-At", "-c", "select datname from pg_database");
  for (const cu of dbMoCoi((ds.stdout || "").split("\n").map((x) => x.trim()), pidSong)) {
    const r = dx("dropdb", "-U", "oneinvest", "-h", "localhost", "--if-exists", "--force", cu);
    console.error(`suite-neu-doi: ${r.status === 0 ? "đã xoá" : "không xoá được"} DB mồ côi ${cu}`);
  }
  const tao = dx("createdb", "-U", "oneinvest", "-h", "localhost", ten);
  if (tao.status !== 0) { console.error(`suite-neu-doi: không dựng được DB trống ${ten}: ${(tao.stderr || tao.error?.message || "").trim()}`); return ket(2); }
  let daXoa = false;
  const xoa = () => {
    if (daXoa) return true;
    daXoa = true;
    const r = dx("dropdb", "-U", "oneinvest", "-h", "localhost", "--if-exists", "--force", ten);
    if (r.status !== 0) console.error(`suite-neu-doi: KHÔNG xoá được DB ${ten}: ${(r.stderr || r.error?.message || "").trim()}`);
    return r.status === 0;
  };
  let ma = 0;
  try {
    // NODE_TEST_CONTEXT: khi lệnh chạy từ trong một lượt `node --test`, biến ấy làm `node --test` lồng bên trong báo về
    // cha thay vì tự chạy tệp. Bước CI thật không có biến này.
    const { NODE_TEST_CONTEXT: _bo, ...goc } = process.env;
    const env = { ...goc, CI: "true", DATABASE_URL: dbUrl(ten) };
    for (const { ten: tb, lenh } of buoc) {
      if (maNgat) break;
      let l = lenh;
      if (tb === "test") {
        if (!l.includes(GLOB_TEST)) { console.error(`suite-neu-doi: bước test không còn glob ${GLOB_TEST} — lệnh CI đã đổi`); ma = 2; break; }
        if (tep) l = l.replace(GLOB_TEST, tep.map((t) => `'${t}'`).join(" "));
      }
      console.log(`suite-neu-doi: bước «${tb}»`);
      const k = await new Promise((xong) => {
        con = spawn("bash", [...SHELL_CI, l], { cwd: root, env, stdio: ["inherit", tb === "test" ? "pipe" : "inherit", "inherit"], detached: true });
        // setEncoding: mẩu đọc từ pipe có thể cắt giữa «ℹ» (3 byte UTF-8); StringDecoder giữ phần byte dở sang mẩu sau.
        if (tb === "test") { con.stdout.setEncoding("utf8"); con.stdout.on("data", (b) => { process.stdout.write(b); tongKet.nap(b); }); }
        con.on("close", (status, signal) => xong({ status, signal }));
        con.on("error", () => xong({ status: 127, signal: null }));
      });
      con = null;
      if (maNgat) break;
      if (k.signal) { ma = 128 + ({ SIGINT: 2, SIGKILL: 9, SIGTERM: 15 }[k.signal] ?? 1); break; }
      if (k.status !== 0) { console.error(`suite-neu-doi: bước «${tb}» thoát ${k.status}`); ma = k.status ?? 1; break; }
    }
  } finally {
    // DB tạm rò lại trên server dùng chung: lượt chạy khô không được báo xanh.
    if (!xoa() && ma === 0) ma = 3;
  }
  return ket(maNgat || ma);
}

// Sổ lần chạy của pipeline-that-hang-ngay.mjs (ở đây, không import tệp đó: bản sao đối chứng của S4V-AC-2 chạy ngoài kho).
export function duongSo(cwd = process.cwd()) {
  if (process.env.PIPELINE_THAT_SO) return process.env.PIPELINE_THAT_SO;
  const r = spawnSync("git", ["-C", cwd, "rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" });
  const common = (r.stdout ?? "").trim();
  // Git lỗi (không phải kho) → null: dòng in nói «không đọc được sổ», không rơi về đường tương đối trông như sổ trống (HT30 AC-4).
  if (r.status !== 0 || !path.isAbsolute(common)) return null;
  return path.join(path.dirname(common), ".acceptance-runs/pipeline-that/lan-chay.jsonl");
}

// Dòng «ca dữ liệu thật» (hồ sơ db-thu-tach-khoi-cum-that AC-11, HT30 dong-du-lieu-that-neu-lan-do-moi-nhat): mỗi lượt chấm
// nói rõ ca cần dữ liệu thật có chạy trong lượt không; không kích thì nêu lần xanh gần nhất trên main từ sổ của
// pipeline-that-hang-ngay.mjs, và lần ĐỎ mới hơn nếu dòng cuối của sổ đỏ. Sổ không đọc được thì nói thẳng.
const KHONG = "ca dữ liệu thật: không kích — ";
const caDoChu = (d) => {
  const ten = Array.isArray(d.ca_do) ? d.ca_do.filter(Boolean) : [];
  if (!ten.length) return "không bóc được tên ca";
  return ten.slice(0, 3).join("; ") + (ten.length > 3 ? ` (+${ten.length - 3})` : "");
};
const moc = (d) => `${d.ngay} (${String(d.sha).slice(0, 9)})`;
export function dongDuLieuThat(chay, so) {
  if (chay) return "ca dữ liệu thật: chạy trong lượt này";
  if (!so) return `${KHONG}không đọc được sổ soát hằng ngày (không giải được thư mục kho)`;
  let text;
  try {
    text = readFileSync(so, "utf8");
  } catch (e) {
    if (e.code === "ENOENT") return `${KHONG}chưa có lần xanh nào trên main`;
    return `${KHONG}không đọc được sổ soát hằng ngày (${e.code ?? e.message})`;
  }
  const dong = text.split("\n").filter((l) => l.trim());
  let xanh = null;
  let cuoi = null;
  dong.forEach((l, i) => {
    let d = null;
    try { d = JSON.parse(l); } catch { /* dòng hỏng */ }
    if (i === dong.length - 1 && !d) cuoi = "hong";
    if (!d) return; // dòng giữa hỏng: bỏ qua
    if (d.ket_qua === "xanh") xanh = d;
    cuoi = d;
  });
  if (cuoi === "hong") return `${KHONG}không đọc được sổ soát hằng ngày (dòng cuối hỏng)`;
  if (!cuoi || cuoi.ket_qua === "xanh") {
    return xanh ? `${KHONG}lần xanh gần nhất trên main: ${moc(xanh)}` : `${KHONG}chưa có lần xanh nào trên main`;
  }
  const do_ = `${moc(cuoi)} — ca đỏ: ${caDoChu(cuoi)}`;
  return xanh
    ? `${KHONG}lần xanh gần nhất trên main: ${moc(xanh)}; ĐỎ mới hơn: ${do_}`
    : `${KHONG}chưa có lần xanh nào trên main; ĐỎ mới nhất: ${do_}`;
}

function main(argv) {
  if (argv[0] === "--chay-scripts") return mainScripts(argv);
  const i = argv.indexOf("--");
  const ten = argv[0];
  if (!ten || ten === "--" || i < 0 || i === argv.length - 1) {
    console.error("dùng: node scripts/suite-neu-doi.mjs <tên-suite> -- <lệnh>");
    return 2;
  }
  const lenh = argv.slice(i + 1).join(" ");
  const goc = gocKho(process.cwd());
  const q = quyetDinh(ten, tepDoi(goc), { ep: process.env.SUITE_NEU_DOI === "chay" });
  if (ten === "pipeline_that") console.log(dongDuLieuThat(q.chay, duongSo(goc)));
  if (!q.chay) {
    console.log(`suite-neu-doi: bỏ qua ${ten}: ${q.ly_do}`);
    return 0;
  }
  console.log(`suite-neu-doi: chạy ${ten} — ${q.ly_do}`);
  const r = spawnSync("bash", ["-c", lenh], { cwd: goc, stdio: "inherit" });
  if (r.error) { console.error(`suite-neu-doi: không chạy được bash: ${r.error.message}`); return 127; }
  if (r.signal) { const so = { SIGINT: 2, SIGKILL: 9, SIGTERM: 15 }[r.signal] ?? 1; return 128 + so; }
  return r.status ?? 1;
}

const laLoiVao = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (laLoiVao) {
  const ma = main(process.argv.slice(2));
  if (ma instanceof Promise) ma.then((c) => { process.exitCode = c; }); else process.exitCode = ma;
}
