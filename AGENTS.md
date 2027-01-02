# onehub-invest — hướng dẫn cho mọi AI coding agent

> Nguồn chỉ dẫn DUY NHẤT dùng chung cho Claude Code (qua `@AGENTS.md` trong
> `CLAUDE.md`), Codex, Cursor… Trạng thái + quyết định đã chốt: **`docs/ROADMAP.md`**
> (đọc §1 hiến pháp + §3 quyết định trước khi đề xuất việc mới; KHÔNG hỏi lại
> điều đã chốt). Làm xong việc: cập nhật ROADMAP §2 as-built + §4 trạng thái.
> **Việc phát triển sắp làm + mốc: `docs/plan/lo-trinh.json`** (trang `LO-TRINH.html` vẽ tự động; trạng thái máy suy
> từ `_acceptance/<slug>/`, không ghi tay). Thêm việc bằng `/acceptance-gate:scope-slice`; mở vòng bằng
> `/feature-loop:feature-loop <mã>`. Bảng «mỗi loại thông tin một chỗ»: ROADMAP §0.

Nền tảng insight đầu tư BĐS Việt Nam (cho thuê ngắn hạn + mua bán). North star:
pipeline đầu tư 4 giai đoạn (`docs/research/investment-pipeline-4-stages.md`).
Bối cảnh sản phẩm một trang (người dùng, thị trường, hai cổng, nguồn + SPL):
**`docs/product/CONTEXT-PRODUCT.md`**. Từ vựng chuẩn (nhãn UI, tên code, slug URL):
**`CONTEXT.md`**. Làm việc với user bằng **tiếng Việt**.

## Bản đồ monorepo

```
app/        Next.js 16 — Invest Portal (/vn/**) + Ops Portal (/ops/**); prod Vercel + Supabase
data-api/   API công khai độc lập (Hono) → subtree sang repo public onehub-data-api
collector/  thu thập đa nguồn (Playwright, launchd); hook Zalo ở collector/openclaw
pipeline/   import → transform → canonical → properties → metrics (Node .mjs + SQL)
agent/      onehub-ai-agent: runtime TS (Vercel AI SDK), judge/enrich agents, memory
db/         migrations đánh số + docker-compose (PostGIS :5433)
docs/       ROADMAP, ADR, architecture/, research/, ops/runtime-map.md
scripts/    cron/launchd, setup.sh, audit-all.sh, check-freshness.mjs
tools/      sync-public.sh + public-overlay (sanitise bản public)
```

Mỗi module có `CLAUDE.md`/README riêng — đọc khi làm trong module đó.

## Dòng chảy dữ liệu (một chiều, không đảo)

```
Nguồn S01–S07 → collector/ → raw snapshots (bất biến) → pipeline/ (stg_* → transform)
→ sale_offers / listings (canonical) → properties ("Một Căn Nhà") → metrics precompute
→ app/ + data-api/ (chỉ đọc)
```

app/ không thu dữ liệu; collector/ không phục vụ HTTP cho người dùng; agent/
không sửa dữ liệu trực tiếp.

**Kiến trúc đích và đợt đang làm** (ADR-0020; ROADMAP §3 mục 77–80): ba tầng thu → đường ống → sản phẩm, khối thu sẽ thành kho
riêng sau khi đầu ra chuẩn hoá; việc xếp theo năm vòng tự động hoá, mốc MSD1–MSD6. Mục đích, mục tiêu, sản phẩm giao của đợt:
`docs/plan/BOI-CANH.md` §3, dòng `nen-ba-tang-1512`.

## Phân làn hai agent: ZCode ↔ Claude Code (chốt 2026-10-22)

Hai agent cùng làm trên máy này. Ranh giới là **DATA-CONTRACT + bảng `stg_*`**, không
phải tên thư mục (script thu của S02/S05/S06 nằm trong `pipeline/`).

| Làn | Sở hữu |
|---|---|
| **ZCode — thu thập** (nguồn → raw snapshot → `stg_*`) | `collector/` (kể cả `openclaw/`) · trong `pipeline/`: `collect-*`, `import-*`, `apify-*`, `airdna-rotate.mjs`, `fetch-data.sh`, `import.sh`, `cron/*.plist` · trong `scripts/`: `*-daily.sh` (bước thu/nạp), `install-*`, `zalo-*.sh` · `collector/docs/DATA-CONTRACT.md` |
| **Claude Code — phần còn lại** (`stg_*` → canonical → sản phẩm) | `transform-*` trở đi trong `pipeline/` (`sql/`, `mappings.yaml`, `resolve-properties`, `reassign-areas`, `sync-cloud`, `push-ops-facts`…) · `db/` · `agent/` · `app/` · `data-api/` · `tools/` · `scripts/` còn lại · `docs/` nền · `_acceptance/` |

- **Ba phiên ZCode** (Mạnh chốt 2026-11-24, `docs/research/tach-zcode-nhieu-phien-2411.md`): **ZV** vận hành (tên kênh `zcode`,
  `~/dev/onehub-invest-zcode` — DUY NHẤT chạm gateway, `~/.openclaw`, launchd, collector API, `scripts/zalo-*.sh`) · **ZT** tin
  rao S01/S02/S05/S06 (`zt`, `~/dev/onehub-zt`) · **ZK** nguồn kho S07–S17 (`zk`, `~/dev/onehub-zk`). Một kênh, ba tên nhận;
  nhánh `zcode/zv-…|zt-…|zk-…`; LL vẫn là đầu mối duy nhất với cả ba.
  **Từ 2026-11-29** (Mạnh chốt, ROADMAP §3 mục 68): S01 và S02 tạm tách khỏi ZT sang phiên ZCode thứ tư, tên kênh `s02`,
  `~/dev/onehub-s02`; ZT giữ S05, S06. Phiên `s02` chỉ đọc tới khi Mạnh duyệt từng nấc, không đổi launchd; nhập lại ZT khi thu ổn định.

- **Máy M5** (Mạnh chốt 2026-11-24; sửa 25/11 «M5 hoạt động lâu dài và ở nhà và xem nó như máy bàn» và 26/11; ROADMAP §3
  mục 64): MacBook M5 là máy mở rộng tính toán của Mac mini, máy thực thi của làn Claude cho cổng
  Invest và API — `app/src/app/(app)/**`, `(marketing)/**`, `app/src/components/**` trừ `ops/`, `ui/`, `reui/`, `app/src/app/api/v1/**`
  trừ `ops/`, `data-api/**`; tệp ngoài vùng (kể cả `app/src/lib/**`) chỉ khi lời giao khai. Mac mini giữ kế hoạch, hàng gộp và sổ
  số migration: M5 không gộp vào `main`, báo xong trên kênh `phanlemanh/onehub-coord#4`. M5 không chạy bộ thu,
  gateway, `sync-cloud`; chấm bằng `scripts/ci-test-local.mjs`.
  **M5 giữ nguyên DB máy thu, kể cả tầng A** (Mạnh gõ 2026-11-26 khoảng 05:45Z, nguyên văn «Bỏ luật đó với máy M5 nhé»; sửa đổi
  luật 6 cho riêng đường Mac mini → M5): DB máy thu được chép nguyên sang M5 để chấm suite cần dữ liệu, không qua bộ lọc. Tầng A
  vẫn không lên cloud, GitHub, kênh tin hay chat; M5 không có khoá vào Mac mini.
- **Git**: checkout chính `~/dev/onehub-invest` luôn đứng ở `main` — launchd chạy code
  từ đây (qua symlink `~/dev/one-invest`). Không agent nào checkout nhánh khác trong đó.
  ZCode làm ở worktree của từng phiên (`~/dev/onehub-invest-zcode`, `~/dev/onehub-zt`, `~/dev/onehub-zk`), nhánh `zcode/<việc>`; Claude ở
  `.claude/worktrees/`, nhánh `feat|fix|…/<việc>`. Worktree mới thiếu file gitignored:
  chép `.env` theo `.worktreeinclude`. Hook git (`core.hooksPath` = `.git/hooks-onehub`)
  chặn mọi commit/merge-commit trong checkout chính. Mac mini là máy cá nhân, không còn git-secrets của công ty
  (gỡ 26/11); lớp chặn khoá là GitHub secret scanning + push protection. M5 là máy công ty: hook git-secrets ở đó
  giữ nguyên, không sửa, không `--no-verify`.
- **Ba vai, không chồng nhau** (chốt 2026-10-23):
  - *Mạnh* — quyết định, ký cổng; bảo ZCode «đọc tin» khi có việc.
  - *Điều phối liên làn* (phiên Claude «Phân chia công việc Claude/Zcode») — đầu mối DUY
    NHẤT với ZCode: giao việc, review `zcode/*`, giữ luật làn + hợp đồng dữ liệu + sổ số
    migration, giao bước triển khai sau merge. Không merge vào `main`.
  - *Điều phối làn merge* (phiên Claude «Setup project Invest và Điều phối») — thứ tự PR,
    CI, merge trên GitHub bằng `gh pr merge`, rồi `git -C ~/dev/onehub-invest pull --ff-only origin main`.
    Không merge trên máy rồi `git push` lên main — branch protection của `main` từ chối, kể cả
    token admin (chốt 2026-10-23, hồ sơ `narrow-ask-rules`).
    Không nhắn ZCode, không review `zcode/*`.
- **Giao tiếp Claude ↔ ZCode = luật tin của plugin `dispatch`** (khối LUAT-TIN): khẩu lệnh
  `GIAO · HỎI · BÁO · NHẬN · XONG · KẸT · TRẢ · HUỶ · MỞ LẠI`, mỗi yêu cầu là một vòng mở có
  mã. Kênh: issue trong repo RIÊNG TƯ `phanlemanh/onehub-coord#1` (từ 23/10; kho này đã công khai, #9 đóng), qua lệnh bọc `~/dev/onehub-coord/bin/tin
  <claude|zcode> …` (mỗi bên giữ kênh ở `~/dev/onehub-coord/<bên>` vì trạng thái kênh gắn với
  gốc kho git). Chi tiết cho ZCode: `collector/AGENTS.md` mục «Giao tiếp với Claude».
  KHÔNG đưa PII tầng A lên kênh (kênh nằm trên GitHub).
- **Tích hợp**: ZCode không merge vào `main`. Xong việc → `tin XONG` kèm nhánh, sha, lệnh kiểm;
  điều phối liên làn review, chạy `/verify`, dựng `_acceptance/<slug>/` khi T2/T3, chuyển
  điều phối làn merge mở PR sau khi Mạnh ký. Claude chỉ sửa code làn ZCode khi là lỗi tích
  hợp; lỗi logic thu → `tin MỞ LẠI` trả ZCode.
- **Triển khai sau merge** (merge ≠ đang chạy): việc làn ZCode có runtime (collector API,
  plist launchd, OpenClaw, `dist/`) cần một `tin GIAO` triển khai riêng. Đây là ngoại lệ DUY
  NHẤT cho phép ZCode thao tác trong checkout chính: chỉ build/khởi động lại theo checklist
  trong lời giao, không sửa tệp, rồi `tin XONG` kèm bằng chứng hai phía (watchdog ok, có
  snapshot mới).
- **Chỗ giáp ranh**:
  - Đổi DATA-CONTRACT / thêm cột `stg_*`: ZCode đề xuất và tăng `schemaVersion`; Claude
    viết migration (Claude sở hữu `db/migrations/` — tránh hai bên cùng lấy số NNN) và
    cập nhật transform trước khi merge.
  - `scripts/chotot-daily.sh` chạy cả chuỗi collect → import → transform → resolve:
    ZCode sửa bước thu/nạp, bước transform trở đi để Claude.
  - ROADMAP: ZCode chỉ sửa §2.3 Nguồn, §2.4 Chạy đêm và Track 3; phần còn lại Claude.
  - DB local :5433 dùng chung: ZCode chỉ ghi `stg_*`/`airbnb_snapshots`, không
    TRUNCATE/DROP bảng ngoài làn, không chạy migration.
- **ZCode không có rào của `.claude/`** (hook, deny, luật tự nạp) → trước khi làm phải đọc
  `collector/AGENTS.md` (an toàn Zalo, SPL, snapshot bất biến).

## Luật bất biến

1. **Raw snapshot BẤT BIẾN** — collector chỉ ghi mới, không sửa/xoá. Mọi diễn giải nằm ở pipeline.
   **Ngoại lệ hạn giữ ảnh, video gốc** (Mạnh chốt 2026-11-11, «Cho xoá có hạn», ROADMAP §3 mục 46 QĐ8): tệp ảnh và video GỐC
   có hạn giữ, hết hạn được xoá, mỗi lần xoá ghi sổ (băm, lý do, thời điểm). Giữ mãi: chữ bài, dữ liệu tin, manifest, ảnh thu
   nhỏ, dấu vân tay ảnh, bộ ảnh chọn lọc, tư liệu dự án. Hạn giữ chưa chốt; lượt xoá thật chỉ chạy sau khi có bản sao lưu đã thử
   khôi phục và có lời riêng của Mạnh. Collector vẫn chỉ ghi mới, không sửa.
2. **Schema chỉ đổi qua migration mới** trong `db/migrations/` (số kế tiếp). Không sửa
   migration đã commit, không sửa tay DB production.
3. **RESO-first (ADR-0011)**: field/enum mới phải tra RESO Data Dictionary trước; chỉ tạo
   mới khi là đặc trưng VN và khai đủ 6 điều kiện trong `pipeline/mappings.yaml`.
   **Kiến trúc dữ liệu tin → căn (ADR-0013)**: căn = UPI + `Building`, tin = `Property`, tra **DD 2.1**; việc chạm
   dữ liệu tin/căn kiểm 8 câu «Luật cho mọi việc sau» của ADR-0013; khung mục đích ở `docs/product/FRAMING.md`.
   **Cấu trúc danh bạ** (Mạnh chốt 2026-12-02, «Theo khuyến nghị», ROADMAP §3 mục 71 và mục 81): việc đúc hay nối dự án, phân khu, toà,
   nhà thấp tầng theo bảng luật L1–L12 ở `docs/architecture/mo-hinh-danh-ba-du-an.md` §3.2. Loại hình không là cấp của cây; khu
   thấp tầng là phân khu, mỗi nhà nguyên căn là một toà (UPI không SubId); bộ nạp không đúc toà cho dòng thấp tầng tới khi DA12 áp.
4. **DATA-CONTRACT** (`collector/docs/DATA-CONTRACT.md`) là giao diện collector↔pipeline;
   thêm field phải tăng `schemaVersion`.
5. **AirDNA chỉ để hiệu chuẩn** (ToS) — không đưa số AirDNA lên Invest Portal; chỉ ở `/ops/quality`.
   **Ngoại lệ về ID** (Mạnh chốt 2026-11-03, sửa luật này và ADR-0009): được dùng ID căn S01 có trong danh sách S02 làm
   danh sách thu S01; dữ liệu lên cổng vẫn do S01 tự thu, số S02 vẫn không lên cổng, doanh thu S02 chỉ để xếp thứ tự thu.
   Đo thử 100 căn trước; chạy lớn theo nấc, sau 05/11.
   **S08 (danh mục dự án) cùng chính sách** (Mạnh duyệt 2026-10-24): chỉ đọc, thu tối đa một lần mỗi tuần, chỉ
   dùng nội bộ (dựng danh mục căn, hiệu chuẩn); không tái xuất nguyên văn lên cổng Invest hay API công khai;
   `stg_s08_inventory` chỉ ở local. Tên miền thật của S08 chỉ ở `source_registry` local.
   **Sửa đổi: thông tin dự án là công khai** (Mạnh chốt 2026-11-08, ROADMAP §3 mục 38, sửa ADR-0016 §9): thông tin dự án
   do chủ đầu tư hay nhà nước công bố (tên, địa chỉ, chủ đầu tư, pháp lý, quy mô, phân khu, toà, trục, căn, bàn giao, tiện
   ích, mặt bằng) từ S07, S08, S09 và nguồn nhà nước **không còn chỉ dùng nội bộ**: được lên cloud, cổng Invest và API qua
   danh bạ. Giá chủ đầu tư và trạng thái quỹ căn của S08 cũng công khai (Mạnh «Có, công khai» 2026-11-08). Giữ nguyên: tên
   nguồn thật là tầng A; bảng `stg_*` thô không sync nguyên bảng; S02 không đổi. Code (sync-cloud, bộ soát DN4) chưa đổi — mở theo hàng sau.
   **Chỉ số tổng hợp công khai của S06/S07** (giá trung bình theo khu, thay đổi theo thời gian — khác tin rao từng căn) tạm
   cùng chính sách nội bộ (ROADMAP §3 mục 27): chỉ hiệu chuẩn và kiểm chiều; hiện có nhãn khi có văn bản cho phép của
   nguồn hoặc ý kiến pháp lý.
   **Quyền dùng của từng nguồn khai ở một sổ** (Mạnh chốt 2026-12-25, ROADMAP §3 mục 84): khối `source_rights` trong
   `pipeline/mappings.yaml`, theo từng loại dữ liệu, mỗi quyền công khai kèm căn cứ. Mã đọc quyền từ sổ, không ghi cứng mã
   nguồn. Đổi quyền là sửa sổ và cần lời riêng của Mạnh. Đường lên cloud và view danh bạ chưa đọc sổ, chờ hàng BT11b.
6. **SPL (ADR-0007)**: nguồn gọi bằng mã `S0x`. Tầng A gồm đúng bốn thứ: tên nguồn thật (kể cả tên miền,
   `real_name`, `source_ids`), hồ sơ người dùng app (`user_events/user_profile`), định danh tài khoản thu,
   phiên/khoá/QR/profile. Bốn thứ này KHÔNG rời máy local.
   **Nội dung bài gốc, ảnh tin rao (bản thu nhỏ) và thẻ duyệt `review_queue` lên cloud cho vai `ops` trở lên**
   (Mạnh duyệt 2026-10-26, sửa đổi ADR-0007; ADR-0015 đường lệnh kéo một chiều). Trước khi lên, tên nguồn đổi
   thành mã; chỉ hiện ở `/ops/**`. Leak gate chỉ đổi cùng hàng TV9/TV13, không nới tay.
   **Định danh người bán trên tin rao (tên, SĐT, ID tài khoản) là tầng C — công khai, KHÔNG tính là
   lộ danh tính**: người đăng rao bán đang làm hoạt động bán hàng/môi giới (Mạnh chốt 2026-10-23,
   sửa đổi ADR-0007 mục 9). `sale_offers` được lên cloud; vẫn loại mọi cột lộ tên nguồn thật.
   **Tên, SĐT người bán lên cloud và cổng Invest** (Mạnh chốt 2026-11-02, sửa đổi ADR-0007): giá trị chứa tên nguồn thật
   về `NULL` trước khi rời máy; số chỉ trả khi bấm «Xem số» qua route `public` khai `publicOffers`, không nằm trong HTML
   hay danh sách API. S02, S08 không tính là tin hiển thị được.
   **Tên nhóm cộng đồng mà S03 thu cũng là tầng C** (Mạnh chốt 2026-10-24, sửa đổi ADR-0007): được hiện trên
   `/ops/**` ở cloud và đi qua `ops_heartbeat`; không đánh `data-tier-a`. Tên nguồn thật vẫn tầng A — ngoài
   `/ops/sources` chỉ mã `S0x` kèm vai trò, ở cả cloud lẫn máy thu; dạng `S08-<tên thật>` chỉ ở `/ops/sources`
   của máy thu (Mạnh chốt 26/10).
   **Gửi model đọc tin** (Mạnh chốt 2026-11-06, sửa đổi ADR-0007): chữ bài, ảnh, tên nhóm và tên nguồn in sẵn trong bài
   được gửi nguyên văn, không che, tới đúng ba model Haiku, DeepSeek V4.1 Flash, GLM-5.3 Flash. Không gửi hồ sơ user app,
   định danh tài khoản thu, phiên/khoá/QR, bảng giải mã nguồn. Mọi chỗ khác tầng A giữ nguyên.
   **Bản sao lưu mã hoá** (Mạnh chốt 2026-11-11, sửa đổi ADR-0007; ROADMAP §3 mục 46 QĐ3): tầng A được rời máy CHỈ trong bản
   sao lưu đã mã hoá ngay trên máy thu; khoá chỉ ở máy thu và một bản Mạnh giữ riêng, không lên cloud, kho git hay kênh nào.
   Phạm vi: raw snapshot, kho gốc ảnh và tư liệu, bản dump DB. Mọi chỗ khác tầng A giữ nguyên.
   **Máy M5 là phần mở rộng của máy local** (Mạnh gõ 2026-11-26 khoảng 05:45Z: «Trước đây dữ liệu nó nằm trên M5 bạn đang làm
   quá» · «Đã quyết định M5 là bản mở rộng của Mac mini rồi?» · «Bỏ luật đó với máy M5 nhé»; ROADMAP §3 mục 64, sửa đổi 25–26/11):
   DB máy thu, kể cả tầng A, được chép nguyên sang M5 qua đường nội bộ Mac mini → M5. Mọi chỗ khác tầng A giữ nguyên: không
   cloud, GitHub, kênh tin hay chat.
   **Ngày sinh, giới tính người bán từ tra hồ sơ** (Mạnh chốt 2026-11-18 04:11Z, sửa đổi ADR-0007; ROADMAP §3 mục 55): lưu
   đầy đủ ở máy thu, KHÔNG lên cloud — cùng chế độ đường đi với tầng A; bộ soát đường cloud đỏ khi cấy một dòng.
   **Giấy tờ người mua** (Mạnh chốt 2026-11-18 09:34Z, «Có, thêm vào» 09:53Z; ROADMAP §3 mục 46 QĐ1, hàng ZC12): hợp đồng đã ký và
   giấy tờ người mua chỉ ở kho riêng mã hoá trên máy thu; không cloud, không model, không cổng, không kênh.
   **Tài khoản khách API không thuộc tầng A** (Mạnh chốt 2026-11-28 06:00Z, «Đồng ý», sửa đổi ADR-0007; ROADMAP §3 mục 65): tài
   khoản khách API (tên tổ chức, người liên hệ, thoả thuận, khoá đã băm, lượt dùng) là dữ liệu của mặt điều khiển data-api, sống
   trên cloud. Hồ sơ người dùng app (`user_events/user_profile`) vẫn tầng A. Lời này chưa phủ DDL, quyền role trên cloud, triển
   khai và cấp khoá thật đầu tiên: mỗi việc cần lời riêng.
   **Số người bán trong tin của data-api** (Mạnh chốt 2026-11-28 06:51Z, câu 7 sửa 06:53Z, sửa đổi lời 02/11 và ADR-0007; ROADMAP
   §3 mục 65): khoá API có lớp L3 nhận tên, SĐT người bán và hồ sơ Zalo (có Zalo, tên hiển thị, ảnh đại diện) ngay trong tin. L2
   và L3 mở cho mọi đối tác; owner tắt được từng khách; hạn mức tin có liên hệ mỗi ngày theo khách (tổng mọi khoá của khách; Mạnh duyệt PB18 02/12). Cổng Invest giữ nút «Xem số».
   Không bao giờ ra API: ngày sinh, giới tính, mã tài khoản Zalo, tin S02 và S08. Lời này chưa phủ DDL, quyền role trên cloud,
   triển khai và cấp khoá thật đầu tiên.
   **Ảnh thu nhỏ qua mặt API** (Mạnh chốt 2026-12-02 ở Cổng Phạm vi AC1, nguyên văn «có, sửa luật 6 cho mặt API», sửa đổi lời
   02/11 và ADR-0007; ROADMAP §3 mục 75): mặt API (PB4) được trả URL ảnh thu nhỏ trong thùng, cùng điều kiện qua cổng ảnh như
   cổng Invest.
7. **LLM-off-data-path**: LLM/agent chỉ gate/judge/extract kèm audit + evidence; quyết định
   ghi dữ liệu đi qua người (`/ops/review`) hoặc luật xác định.
   **Thang tự chủ nấc 0–4** (Mạnh chốt 2026-11-21, ROADMAP §3 mục 61): mỗi loại việc gắn hay duyệt một nấc, lên nấc là chữ ký
   của Mạnh cho từng ô; từ nấc 2 máy chỉ bấm Lưu vào lớp chờ và DB ghi ai lưu, model, nấc, giờ người duyệt. Không bao giờ quá
   nấc 1: ký cổng, tiền, cloud, xoá dữ liệu, luật an toàn, gửi tin nhóm xã hội.
   Trợ lý không bấm Lưu, Chấp thuận, Trả hay Rút nhãn trong phiên Ops của người; nhãn do trợ lý lưu chỉ đi qua lớp chờ bằng danh tính
   riêng. (Mạnh duyệt 2026-12-29, hàng NB6)
   <!-- <<<LUAT7-GT9 -->
   **Ngoại lệ bài S03 chỉ có ảnh** (Mạnh chốt 2026-11-18 22:23Z = 05:23 19/11 giờ VN, «Tự vào kho», ADR-0018, hàng GT9): nhãn đọc gộp đã có của bài S03
   chỉ có ảnh được thành tin trong kho máy thu qua bộ luật xác định `pipeline/lib/bai-anh-thanh-tin.mjs`, không qua duyệt tay; có sổ
   dấu vết, công tắc tắt được; tin sai tối đa cận trên Wilson 95% 10% trên mẫu 100 tin, vượt thì tắt. Mọi đường khác của luật 7 giữ nguyên.
   <!-- LUAT7-GT9>>> -->
8. **An toàn Zalo**: agent KHÔNG BAO GIỜ gửi tin vào nhóm xã hội (lockdown 7 lớp + watchdog;
   đã có 2 sự cố). Đừng đụng cấu hình OpenClaw khi chưa đọc `docs/ops/runtime-map.md`.
9. **Cổng (portals.md)**: mọi trang thuộc Invest (`/vn/**`, công khai) hoặc Ops (`/ops/**`,
   bắt buộc đăng nhập). Không route nội bộ nào nằm ngoài `/ops`.
   **Mặt thứ ba: tài liệu nhà phát triển của data-api** (Mạnh chốt 2026-12-12 00:15:58Z, «Theo khuyến nghị», ROADMAP §3 mục 76):
   trang tài liệu TĨNH, công khai, ở `vnre.io/docs`, nằm trong `data-api/` và chung project Vercel của data-api; trang tra cứu
   sinh từ `/openapi.json`. Không đụng `app/`, không đăng nhập, không gọi DB, không trang nội bộ nào. Bảng điều khiển có đăng
   nhập cho khách API chưa thuộc mặt này (giai đoạn 2, cần lời riêng).
10. **Metrics precompute server-side** (pipeline/sql) — React chỉ đọc.
11. **Đo trước khi build**: không thêm graph/vector/infra mới khi chưa có số liệu chứng minh.
12. **TypeScript strict** ở app/collector/data-api/agent.

## Quy ước

- **Đặt tên** (Mạnh chốt 2026-10-23; từ vựng ở `CONTEXT.md`):
  - Code, API, tên bảng/cột, types: tiếng Anh; field/enum dữ liệu theo RESO Data Dictionary khi có
    (ADR-0011). Comment domain logic tiếng Việt.
  - Chữ UI tiếng Việt, nhãn lấy từ `CONTEXT.md`. Khái niệm chưa có trong đó → thêm thuật ngữ
    (nhãn · code · slug · định nghĩa · `_Avoid_`) cùng commit với nhãn mới.
  - **URL tiếng Anh toàn bộ**: ASCII, kebab-case, mỗi đoạn tĩnh có trong `Slug URL` của
    `CONTEXT.md`. Ngoại lệ duy nhất: slug địa lý là tên riêng (`hanoi`, `vn-hanoi-…`, sinh bằng
    `slugifyName()`) và mã quốc gia (`vn`). Test `app/eslint-plugin-onehub-ui/tests/route-slugs.test.mjs`
    đỏ khi thêm route ngoài danh sách.
  - Đổi slug cũ (route tiếng Việt còn sót) phải kèm redirect vĩnh viễn trong `app/next.config.ts`,
    làm trong đợt dọn của nhóm trang đó — không đổi lẻ từng route.
- **Gọi tên việc** (Mạnh chốt 2026-12-06, ROADMAP §3 mục 73): mỗi việc có đúng một tên gọi, viết y nguyên
  ở mọi chỗ người nhìn: tiêu đề PR, tên phiên, sổ, báo cáo, bảng việc chờ.
  - **Tên gọi = `<mã> <tên ngắn>`**: mã hàng trong `docs/plan/lo-trinh.json`, rồi tên ngắn tiếng Việt có dấu
    (tối đa sáu chữ, nói việc làm ra cái gì), vd `GT0 mã album S03`, `PB13 bốn bảng khách API`. Tên ngắn
    chốt một lần ở tiêu đề PR, khuôn `<type>(<scope>): <mã> <tên ngắn> (<slug>)`. Chưa có PR thì rút từ
    `cau_giao` của hàng, và PR sau đó dùng đúng chữ ấy.
  - **Không gọi trơn trước mặt người** bằng mã, slug, số PR, mã tin kênh (`0112-7`), tên dãy hay chữ tắt
    nội bộ (`r3`, `E8`, `s4`, `pin`). Mã luôn đi cùng tên ngắn; trạng thái viết bằng lời thường («chờ khoá
    máy», «đang chấm trên M5», «chờ gộp»).
  - **Tên phiên = `<dãy>.<mã> <tên ngắn> (<trạng thái>)`** cho đúng việc phiên đang làm, vd
    `U2.NG0 gộp người S06 (chờ khoá máy)`. Phiên giữ việc chờ người thì việc chờ đứng đầu:
    `<dãy>.<mã> <tên ngắn> · CHỜ ANH`; nhiều việc chờ thì mọi mã chờ đứng ngay sau dấu chấm, theo sau là tên
    ngắn của việc đầu. Phiên không giữ việc: `<dãy>.rảnh`. Đổi tên trong cùng lượt dãy đổi việc.
  - **Báo người**: mỗi dòng việc mở bằng `<mã> <tên ngắn>`, kèm một câu «việc này là gì», link PR và link
    phiên đang giữ việc. Phiên được link phải mang đúng mã ấy trong tên; dòng gõ của một việc gõ ở phiên giữ
    việc đó (việc chung của điều phối thì gõ ở phiên giám sát). Bảng việc chờ có năm cột: việc (`<mã> <tên
    ngắn>`) · việc này là gì · xem ở đâu (PR, hồ sơ) · gõ ở phiên nào (link) · dòng gõ đánh số.
  - Việc chưa có mã thì cấp mã trước khi báo hay đặt tên phiên; việc ngoài lộ trình (soát, dọn) ghi
    «chưa có mã» cùng tên ngắn.
- SQL đánh số theo thứ tự chạy: `db/migrations/NNN_*.sql`; `pipeline/sql/` 200 transform →
  300 metrics → 400 breakdowns → 410 listing_stats → 450 DQ → 500 asset_stats.
- UI: luật ReUI (khối dưới) + `.claude/skills/onehub-ui/` (route map, danh mục, màu dữ liệu, chữ VN).
- Prefix: `abnb_` listing Airbnb, `vn-hanoi-…` khu vực phường.
- Commit theo Conventional Commits (`feat(scope):`, `fix:`, `docs:`, `ops:`…).
- **Không bao giờ commit**: `.env*` (trừ `.env.example`), `snapshots/`, `state/`,
  `.airdna-profile/`, `*.har`, `research-local/`.

## Cổng nghiệm thu (`_acceptance/`)

Tính năng T2/T3 đi qua Acceptance-Gate Kit: contract → evals → evidence → chữ ký người
(`/feature-loop:feature-loop` hoặc skill `acceptance-gate:acceptance`). CI
(`.github/workflows/acceptance-gate.yml`) chặn PR đổi file ngoài `t1_skip_globs` mà không
kèm `_acceptance/<slug>/`. Tầng rủi ro, lệnh kiểm, `t3_paths`: `_acceptance/config.yaml`.
`scripts/pre-merge-check.sh`, `scripts/product-map.mjs` … và `lib/*.cjs` là bản chép từ kit —
không sửa tay, cập nhật bằng cách chép lại từ plugin. `PRODUCT-MAP.md` máy sinh.

## Ai quyết gì: Mạnh ở cổng, giám sát chịu lộ trình (Mạnh chốt 2026-11-15, ROADMAP §3 mục 50)

- **Mạnh chỉ xuất hiện ở các cổng**: Cổng Phạm vi, Cổng 1.5 (T3), Cổng Bằng chứng, Cổng Đáng và phiên nghiệm thu. Ngoài cổng,
  agent không đem câu hỏi tới Mạnh; câu về cách làm thì gửi phiên giám sát.
- **Phiên giám sát chịu hiệu quả lộ trình**: chọn việc theo đường găng của nhịp đang làm, cắt và gom hàng, thứ tự gộp, số dãy,
  mở và dọn phiên. Báo tiến độ bằng con số trên màn, không bằng số PR đã gộp.
- **Phiên giám sát toàn quyền điều phối và gộp, và phải tham gia quyết định cùng các phiên** (Mạnh chốt 2026-11-24, ROADMAP §3
  mục 62; quyền đi theo vai, không theo phiên hay tài khoản): xếp, cắt, chuyển hàng; mở, thay và dọn phiên; thứ tự gộp và quyết
  định gộp PR đủ điều kiện; áp lên DB máy thu đúng hồ sơ đã ký. Phiên hỏi cách làm, kẹt, lệch số hay tranh tài nguyên thì giám
  sát phán ngay kèm lý do và ghi sổ, không chuyển câu đó lên Mạnh và không để phiên tự chờ. Hiệu quả của mốc và lộ trình là
  trách nhiệm của giám sát. Danh sách «vẫn cần lời riêng của Mạnh» bên dưới không đổi.
- **Giám sát là vai điều phối và chịu tải của cả hai máy** (Mạnh chốt 2026-11-29, ROADMAP §3 mục 67): gỡ vấn đề phát sinh ở mọi
  phiên, mở phiên mới (không hỏi, không để thẻ chờ bấm), sắp lượt gộp và gộp. Không máy nào đứng không khi còn hàng chạy được:
  mỗi lần thức lập bảng tải (khoá `s4` Mac mini, khe soát và phiên chấm M5, phiên đứng chờ cổng). Phiên chờ cổng nhận hàng kế
  của dãy tới sát cổng kế; hàng đã viết mã chưa chấm sang phiên chấm M5 khi M5 rỗi; hàng buộc DB máy thu hay làn `s4` xếp nối
  đuôi trên Mac mini, tránh khung có giờ; hai dãy không cùng sửa một tệp. Cân hạn mức tuần trước khi mở thêm. Báo Mạnh bằng kết
  quả và con số kèm bảng việc ở cổng.
- **Hàng trên đường găng xong khi con số trên màn đổi trên dữ liệu thật**, không xong ở «gộp». Hợp đồng ghi ô nào đổi, từ bao
  nhiêu lên bao nhiêu, kèm lệnh đo. Hàng nền (test, CI, tài liệu) ghi rõ là miễn.
- **Chữ ký Cổng Bằng chứng kèm luôn lời áp lên DB máy thu** đúng những gì hồ sơ đã ghi (migration, lượt ghi dữ liệu, thẻ luật).
  Hồ sơ phải có đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau. Thiếu một thứ thì chữ ký không phủ
  việc áp. Áp sau khi PR gộp, từ `main`; áp xong báo số thật cạnh số chạy thử; lệch thì dừng và báo, không tự sửa cho khớp.
- **Vẫn cần lời riêng của Mạnh**: tiền; DDL hay ghi dữ liệu trên cloud (Supabase); xoá dữ liệu và mọi việc không lùi được; sửa
  luật an toàn (tầng A, Zalo, raw snapshot). Các luật khác đang đòi lời riêng (gateway, plist launchd mới, khởi động lại dịch vụ
  nền của máy, gỡ phanh `ops-apply`, sao lưu ra ngoài máy) giữ nguyên.
- **Trước khi viết mã cho transform, bước khớp, lời gọi ngoài**: ở S1 lập bảng phủ ca (chiều × giá trị, số trong ô đếm từ DB máy
  thu, không fixture viết tay; có cột «ai đọc đầu ra này phía sau»). Ô bỏ thì ghi «ngoài phạm vi, vì». Căn cứ:
  `docs/research/dieu-tra-tien-do-cham-1511.md`.

## Lệnh

```bash
# DB local (PostGIS :5433, user/pass/db = oneinvest)
docker compose -f db/docker-compose.yml up -d
export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest

# app — :3456
cd app && npm run dev -- -p 3456          # dev
cd app && npx tsc --noEmit && npm run build

# collector
cd collector && npm run check && npm run build && npm run collect -- list-sources
cd collector && npm test

# pipeline (Node .mjs)
cd pipeline && npm test                   # npm test của app, pipeline, agent tự chạy trên DB của riêng lượt (db/db-thu.sh --chay); thiếu container thì dừng, không rơi về DB chung
cd pipeline && bash finalize-hanoi.sh     # import → transform → metrics (Hà Nội)

# data-api — :3001
cd data-api && npm install && npm run typecheck && npm run dev

# agent
cd agent && npx tsc --noEmit && npm test && npm run smoke

# vận hành
node scripts/check-freshness.mjs          # SLO độ tươi từng nguồn (exit 1 khi quá hạn)
bash scripts/audit-all.sh                 # kiểm toàn hệ thống PASS/FAIL/LIMITED

# tài khoản ops THỬ cho máy đăng nhập dev (chỉ DB local; mật khẩu ở .claude/ops-test-account.json, gitignored)
node scripts/dev-ops-account.mjs          # tạo/giữ ops-test@local.test (role admin); --rotate để xoay
node --test scripts/*.test.mjs            # test script ở scripts/
bash scripts/dev-ops-login-check.sh       # đăng nhập đầu-cuối bằng tài khoản thử (cần dev :3456 đang chạy)
```

## Bẫy kỹ thuật

1. **MapLibre + Turbopack**: bắt buộc `setWorkerUrl` (`app/src/lib/map-worker.ts`), không thì map trắng.
2. **Airbnb/AirDNA**: chỉ headful Chrome (headless bị anti-bot). Phân trang Airbnb dùng
   link `A[aria-label^='Trang N']`.
3. **OSM boundaries**: `out geom` (không phải `out tags geom`); cần header UA.
4. **Market rollup**: `300_metrics.sql` DELETE dòng cấp market trước INSERT (tránh
   `ON CONFLICT DO NOTHING` giữ số cũ).
5. **Sau mọi transform VN**: `node reassign-areas.mjs` rồi 300 + 400.
6. **Root repo không có node_modules** — script ở `scripts/` mượn `pg` từ `app/`.
7. `~/dev/one-invest` là symlink → repo này (launchd cũ còn trỏ đường đó).

## Tài liệu nền

ROADMAP v4 · ADR 0001–0020 (`docs/adr/`) · `docs/architecture/portals.md` ·
`docs/architecture/invest-portal-ia.md` · `docs/ops/runtime-map.md` ·
`docs/research/reso-standards.md` · `docs/research/property-master-record.md` ·
`docs/product/FRAMING.md` · `docs/architecture/classification-enrich-review.md` (review phân loại + enrich, trạng
thái quyết định §7.0) · `docs/architecture/reso-khung-phan-loai.md` (bảng field RESO của ADR-0013).
Điều tra web: kết quả thô để ở `research-local/` (gitignored), chưng cất vào `docs/research/`.

<!-- BEGIN:reui-agent-rules -->
## ReUI design rules (every UI edit, follow-ups included)

This project uses an existing design system: ReUI on shadcn/ui. Keep its look. Generic frontend advice (vary fonts or themes, gradients, page-load or staggered reveals, "2-3 intentional motions", Framer Motion) does not apply here, and other design skills lose where they disagree.

1. Use installed components first (`components/ui`, `components/reui`): tables `data-grid`, filtering `filters`, boards `kanban`, modals `Dialog` or `AlertDialog`, toasts `sonner`. Never set height, radius, padding, shadow or motion on them; use `size`, `variant`, `spacing`.
2. Color: semantic tokens. State: `<Badge variant="success-light">` from `@/components/reui/badge` at default size, or Alert variants. Raw palette only for categorical identity, with its `dark:` pair.
3. Spacing: `gap-*` on the parent: `gap-1` to `gap-2` in a row, `gap-3` to `gap-4` between groups, `gap-6` to `gap-8` between sections. Type: `text-sm` body, `text-xs` meta, nothing smaller; never resize FrameTitle or CardTitle.
4. Motion: installed parts already animate; never retime them. Yours: hover `transition-colors`; reveal `duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]`; transform and opacity only; never `transition-all`, bounce, or a stagger on table rows or lists of 20+; at most 1 entrance per view; `MotionConfig reducedMotion="user"` plus `motion-reduce:`.
5. Every data region: empty state with an action, `Skeleton` loading, inline error with Retry.
6. Before UI code, write the plan from `.agents/skills/reui/SKILL.md` in your reply. Before you finish, run its self-check on the files you changed and fix every hit (2 rounds at most). Full rules: `.agents/skills/reui/SKILL.md`. If that folder is missing, call the `reui` MCP tool `get_agent_skill`.

Managed by the ReUI installer. Edits between the markers are replaced on the next run.
<!-- END:reui-agent-rules -->
