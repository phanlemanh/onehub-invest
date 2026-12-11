# ADR-0007: Nền tảng vận hành collector — SPL · CCP · DCA · DQO · DR

Ngày: 2026-10-18 · Trạng thái: accepted · Kèm theo: ROADMAP v3 (C1–C4),
portals.md (clearance law), ADR-0006 (sửa đổi agent-report qua raw zone)

## Bối cảnh

Ba định hướng từ user (2026-10-18), sau khi rà tầm nhìn Collector (ADR-0003/4/5/6,
DATA-CONTRACT, ROADMAP v2):

1. **Mã hoá danh tính nguồn** — tên nguồn thật không ra ngoài hệ; mã quy ước
   được bảo vệ như lớp chắn bí mật.
2. **Collector hành vi gần người nhất** — giả thuyết nền: platform (website,
   group, Zalo) không thích trợ lý AI; mục tiêu là vận hành ít thay đổi, bền.
3. **Mỗi giai đoạn phục vụ 2 lớp người dùng** — người (GUI) và máy (API/MCP)
   — để vận hành ra quyết định liên tục.

Review theo best practices ngành (data engineering, SRE, privacy, API design)
→ chuẩn hoá tên gọi + bổ sung 2 lớp ngành bắt buộc mà tầm nhìn còn thiếu:
Data Quality/Observability và Backup/Recovery.

## Quyết định — 5 workstream xuyên suốt C1–C4

### 1. SPL — Source Pseudonymization Layer

Pseudonymization (GDPR Art. 4(5); ngành alternative-data: "Vendor A/B").
Ba tầng danh tính, mỗi tầng cho một đối tượng:

| Tầng | Giá trị | Ai thấy | Nơi sống |
|---|---|---|---|
| **A — Sự thật** | `airbnb-self`, `airdna`, `zalo`… | không ai ngoài máy local + role admin ở `/ops/sources` | raw zone, Postgres local, bảng `source_registry` |
| **B — Mã ổn định** | `S01`, `S02`… | máy (API/MCP), nội bộ serving | cột `source` mọi bảng serving, API response |
| **C — Nhãn ngữ nghĩa** | "Tự thu" / "Hiệu chuẩn" / "Cộng đồng" / "Địa giới mở" | người dùng GUI | i18n dict (vi/en), UI — không thấy tên thương hiệu |

Quy ước:
- **Mã gắn nguồn thực, ổn định vĩnh viễn** (lineage máy đọc được khi đổi vendor).
  **Nhãn gắn vai trò** — đổi vendor cùng vai trò → người dùng không thấy gì đổi
  (khớp "vai trò trôi" ADR-0005). Đổi nhãn công khai phải qua mini-ADR.
- `source_registry` (mapping A↔B + metadata vòng đời) **không commit, không
  sync cloud, không rời máy local**. Nguồn chết → mã `retired` vĩnh viễn,
  không tái sử dụng (trường `status`, `since`, `retired_at`).
- **Leak Gate trong CI**: job grep tên-thật trên mọi artifact rời máy (bundle
  Vercel, schema Supabase, API response snapshot, log) — fail CI nếu thấy.
- Tầng cloud-sync đổi tên bảng vendor sang trung tính (`airdna_*` →
  `ref_calib_*`…); cột `source` ở đó chỉ chứa mã B.
- `/ops/sources` là bảng giải mã duy nhất, gated `role=admin` (portals.md).
- Bảo mật qua che giấu ≠ access control: SPL chống lộ *tình cờ* (log, dump,
  screenshot, bundle), không chống kẻ đã có quyền admin.

### 2. CCP — Collection Conduct Policy

Politeness policy + low-signature OPSEC. Nguyên tắc nền: platform phát hiện
**chữ ký hành vi** (nhịp metronome, volume vượt người, identity rotation),
không phát hiện "AI". Mục tiêu: hành vi quan sát được không khác một người
dùng chấp nhận được.

1. **Cadence người**: jitter 2–15s giữa thao tác; trần volume/ngày; cửa sổ giờ
   hoạt động 19–23h; cron có randomized delay trong cửa sổ (systemd
   `RandomizedDelaySec` tương đương).
2. **Incremental trước tiên**: lịch 60 đêm gần fetch 2×/tuần, toàn bộ 1×/tháng
   — giảm khối lượng gốc thay vì che khối lượng.
3. **Một identity một nguồn**: persistent profile (đã có), không xoay, không
   đa tab song song.
4. **Chỉ đọc là mặc định**: agent Zalo event-driven đọc tin mới; tính năng
   "agent hỏi lại môi giới" để mức TẮT mặc định.
5. **Fail = lùi + báo**: exponential backoff with full jitter (AWS) — base
   30s × 2^n, trần 24h, reset khi thành công. Circuit breaker 3 trạng thái
   (Nygard): ≥3 block/24h → open; 1 probe sau 24h → half-open. Cảnh báo qua
   webhook (DCA), không tự xoay identity.
6. **Cấm mặc định**: anti-detect browser, fingerprint spoofing, xoay đa
   account — **loại khỏi hướng research** (đã sửa agent-swarm-vision.md).
   Một account thật, đọc chậm, không bao giờ đăng.
7. **Smoke test hằng ngày**: discovery 1 trang verify selector + số link —
   phát hiện markup đổi trong 24h.
8. **Credential registry**: chủ sở hữu, đường khởi phục, hạn subscription,
   lịch người-login-thật định kỳ. **Source risk register**: mỗi nguồn 1 dòng
   (điều khoản ToS đã biết, giới hạn tự đặt, tín hiệu cảnh báo, tần suất duyệt).
9. **PII**: số ĐT môi giới là personal data — tầng serving chỉ lưu **hash**
   cho dedup, không plaintext; raw giữ 24 tháng (data minimization ADR-0003).
10. **SLO vận hành**: collector chạy 4 tuần không đụng tay; đếm block/tháng
    làm chỉ số sức khoẻ (`/ops`).

### 3. DCA — Dual-Consumer Architecture

API-first + MCP. Quy tắc: **tính năng nào ra đời phải có cả GUI lẫn API/MCP
trong cùng phase** — không "API để sau".

- **OpenAPI 3 spec contract-first** ngày đầu; versioning `/api/v1/…`; MCP tool
  namespaced `oneinvest_*`; breaking change qua ADR.
- **RBAC role × scope**: `read:public` / `read:ops` / `ops:write` / `admin`;
  machine token tách riêng người dùng; bảng phân quyền ghi trong spec.
- **Audit log bắt buộc** mọi `ops:write`: token nào, lệnh gì, khi nào, kết quả
  (xem `/ops/audit`).
- **Idempotency-Key** (Stripe/IETF) cho mọi trigger collect/transform.
- **Health chuẩn SRE**: `/api/health` (liveness) + `/api/ops/metrics`;
  webhook payload versioned + retry + dead-letter.
- **Phạm vi: internal-first** (user + agent + teammate). Public read API =
  quyết định ADR riêng, không mặc định.

### 4. DQO — Data Quality & Observability

4 trụ (dbt tests / Great Expectations / Monte Carlo): **freshness, volume,
schema, distribution**.

- Test sau mỗi transform (`pipeline/sql/450_dq_checks.sql`): miền giá trị
  (occupancy 0–100%), volume bất thường (listings giảm >20% so snapshot
  trước), phân phối lệch (median ADR đổi >30%), khóa not-null.
- **Freshness SLO per nguồn**: discovery ≤8 ngày · listings ≤7 · offers ≤3 ·
  tham chiếu ≤35. Hiển thị cả GUI (footer trang Insight) lẫn API; vi phạm →
  webhook.
- Gốc: incident "ADR pha loãng bởi đêm thiếu giá" (4f3a65e) lẽ ra bị test
  phân phối bắt ngay — quy tắc: mỗi incident dữ liệu sinh ra đúng 1 test.

### 5. DR — Backup & Recovery

- `pg_dump` hằng tuần + rsync mã hoá raw zone sang đĩa ngoài.
- `source_registry` mapping + credentials vào macOS Keychain.
- **RPO 7 ngày / RTO 1 ngày** (quy mô cá nhân, chấp nhận bởi user).
- Drill khôi phục 1 lần ở C4 (kiểm chứng, không giấy tờ).
- `migrate-export.sh` là đóng gói chuyển máy, KHÔNG phải lịch backup.

## Threat model SPL (tóm tắt 1 trang)

- **Tài sản**: `source_registry` mapping, raw zone, credentials, audit log.
- **Đường lộ**: cloud DB sync (Supabase), bundle Vercel, API response, log,
  screenshot do người chia sẻ.
- **Actor**: người dùng công khai (chỉ thấy tầng C), teammate read-only
  (tầng C + mã B), bên thứ ba nếu cloud bị lộ (chỉ mã B + bảng trung tính).
- **Không bảo vệ**: thứ actor không với tới (raw local, mapping local) —
  ngoài backup và phân quyền file hệ thông thường.

## Lệch chuẩn có chủ đích

Chuẩn crawler truyền thống yêu cầu tự xưng danh (User-Agent, robots.txt).
CCP chủ động không theo. Lý do: bối trang cá nhân phi thương mại, platform
chặn bot "lịch sự" nhanh hơn chặn người dùng nặng; ranh giới tự đặt là
volume + chỉ-đọc thay vì tự xưng danh. Ghi nhận như lệch chuẩn được chấp
nhận — không khuyến khích nhân bản sang bối cảnh khác.

## Sửa đổi ADR-0006 (agent-report qua raw zone)

Diagram cũ của ADR-0006 vẽ `POST /agent-report → stg_zalo_posts` trực tiếp.
Sửa theo bất biến ADR-0003: agent-report **ghi raw snapshot theo
DATA-CONTRACT** (`source='zalo-agent'`, manifest + sha256) rồi mới transform
vào staging. Mất thêm 1 tầng ghi file; đổi lại re-parse được khi logic
extract đổi + audit được nguồn. ADR-0006 → accepted kèm sửa đổi này.

## Các quyết định chốt kèm (user, 2026-10-18)

1. Nhãn tầng C: "Tự thu / Hiệu chuẩn / Cộng đồng / Địa giới mở";
   `/phuong-phap` không nêu tên thương hiệu.
2. Anti-detect (Dolphin/Multilogin/fingerprint): LOẠI khỏi research.
3. API/MCP C4: internal-first; public read = ADR riêng.
4. PII số ĐT: hash cho dedup, không plaintext ở serving.
5. RPO 7 ngày / RTO 1 ngày.

## Hệ quả

- Mọi phase C1–C4 trong ROADMAP v3 có 5 cột workstream.
- `users` thêm cột `role` (`user`|`admin`) ở C1 — clearance law portals.md.
- Bảng `airdna_*` giữ nguyên ở local; đổi tên trung tính bắt đầu từ tầng
  cloud-sync (C4) kèm Leak Gate.

## Sửa đổi 2026-10-23 — định danh người bán là công khai

Mạnh chốt: người đăng tin rao bán đang làm hoạt động bán hàng/môi giới, nên **tên, SĐT, ID tài
khoản của người bán trên tin rao không tính là lộ danh tính** — chuyển từ tầng A sang **tầng C
(công khai)**. Thay mục 9 ở trên và câu «PII số ĐT: hash cho dedup, không plaintext ở serving».
Hash SĐT vẫn dùng làm khoá dedup xuyên nguồn.

Không đổi: tên nguồn thật (kể cả khi nằm trong giá trị như `seller_ref`, `listing_url`), hồ sơ
người dùng app, `user_events/user_profile`, `review_queue` vẫn là tầng A.

Hệ quả cần làm (việc riêng, không nằm trong sửa đổi này): nới `PII_EXCLUDE` của
`pipeline/sync-cloud.mjs` cho cột người bán, loại giá trị lộ tên nguồn thật khỏi `seller_ref`, và
quyết định có đưa liên hệ người bán trở lại cổng Invest công khai hay không (PR #3 vừa gỡ ngày 23/10).
Rủi ro đã nêu khi chốt: trong người bán có cả chủ nhà cá nhân; Nghị định 13/2023 coi SĐT cá nhân là
dữ liệu cá nhân.


## Sửa đổi 2026-10-24 — tên nhóm thu là công khai

Mạnh chốt (24/10, khi duyệt audit cổng Ops trên prod, mục OPS-6): **tên nhóm cộng đồng mà nguồn S03 thu (tên nhóm
như người dùng nền tảng thấy) là tầng C**, không phải tầng A. Tên nhóm được hiện trên `/ops/**` ở cloud, được đi qua
`ops_heartbeat` (payload của `pipeline/push-ops-facts.mjs`), và được làm ngữ cảnh cho agent. Dấu `data-tier-a` (che
khi chụp màn hình) bỏ khỏi cột tên nhóm.

Không đổi:
- **Tên nguồn thật vẫn là tầng A** (Mạnh giữ luật, cùng ngày): mọi bề mặt ngoài `/ops/sources` gọi nguồn bằng mã
  `S0x` kèm vai trò; nhãn job, nhãn ô KPI, tiêu đề bảng không mang tên thật. Giá trị nào trong tên hay khoá nhóm
  lộ tên nguồn thật (vd khoá nhóm là URL có tên miền nguồn) vẫn là tầng A.
- **Tên tài khoản thu** (tài khoản dùng để thu ở máy local) chưa chốt — vẫn xử như tầng A cho tới khi Mạnh quyết.
- Hồ sơ người dùng app, `user_events/user_profile`, `review_queue` vẫn là tầng A.

Hệ quả cần làm (việc riêng, ở lộ trình đợt `ops-noi-that-2410`): đặt/sửa tiêu đề chuẩn hoá và mô tả đặc trưng cho
từng nhóm trên `/ops`, agent đọc làm ngữ cảnh bậc H5 (ON19–ON21); bộ soát tầng A của NT2 cho phép tên nhóm.

## Sửa đổi 2026-10-26 — nội dung tin, ảnh và thẻ duyệt lên cloud cho vai ops

Mạnh chốt (25/10, `docs/research/ops-tu-van-hanh-nguon-saas.md` §3.7, PR #79) khi chọn để đội vận hành làm từ xa
trên cổng Ops ở cloud (ADR-0015). **Nội dung bài gốc, ảnh tin rao và thẻ duyệt `review_queue` lên cloud, không che,
cho vai `ops` trở lên.** **Tên nguồn thật vẫn chỉ ở máy thu.** Cloud hiện mã nguồn (vd `S08`, hoặc nhãn nguồn
«S08 · Danh mục dự án»). Ở máy thu, dạng mã kèm tên thật (`S08-<tên thật>`) **chỉ hiện ở `/ops/sources`**; mọi trang
Ops khác, ở máy thu cũng như trên cloud, gọi nguồn bằng mã kèm vai trò (Mạnh chốt 26/10, giữ luật 24/10: ảnh chụp
màn hình local hay bị chia sẻ).

**Tầng A, sau sửa đổi này, chỉ còn bốn thứ** (đây là danh sách đầy đủ):
1. tên nguồn thật, gồm `real_name`, `source_ids`, tên miền nguồn, và mọi giá trị mang chúng (khoá nhóm là URL có tên
   miền nguồn, `seller_ref`, `listing_url` chưa che…);
2. hồ sơ người dùng app: `users`/`sessions`, `user_events`, `user_profile`;
3. định danh tài khoản thu (trước đây «chưa chốt, xử như tầng A»; nay chốt là tầng A);
4. phiên đăng nhập, khoá API, ảnh QR, profile trình duyệt.

`review_queue` ra khỏi tầng A. Câu «`review_queue` vẫn là tầng A» trong hai sửa đổi 23/10 và 24/10 ở trên hết hiệu lực.

Ràng buộc đi kèm:
- **Chỉ vai `ops` trở lên đọc.** Anon và người dùng thường đọc 0 dòng (RLS cùng cổng route). Điều kiện trước: migration
  037 đã áp trên Supabase, xác nhận bằng `sync-cloud --kiem-anon` sạch. Thiếu điều kiện này thì không bảng nào của
  sửa đổi này lên cloud.
- **Che tên nguồn trước khi lên.** Nội dung bài đi qua bộ che `maskSourceNames` và bộ soát `pipeline/lib/tier-a-guard.mjs`
  (tên và tên miền nguồn đổi thành mã). Dòng nào soát đỏ thì không gửi.
- **Ảnh**: chỉ ảnh thu nhỏ (cạnh dài khoảng 800px, webp) vào bucket riêng tư, đọc bằng URL ký ngắn hạn. Ảnh gốc ở máy
  thu. Giữ ảnh của tin còn sống cộng 90 ngày. Trần khởi điểm 5 GB, cảnh báo ở 80% (§4.8 #3).
- **Chỉ ở `/ops/**`.** Nội dung bài, ảnh tin và thẻ duyệt không lên cổng Invest hay API công khai. Luật 5 giữ nguyên.
- **Leak gate không nới tay.** Cột hay bảng mới vào `CLOUD_ALLOW` đổi cùng hàng mang nó: TV9 cho bài và ảnh, TV13 cho
  thẻ duyệt. Mỗi lần đổi kèm soát tên nguồn. Tới lúc đó, luật gate hôm nay giữ nguyên: `review_queue` trên cloud phải
  rỗng; loại `listing_url`, `seller_*`, `properties.photos`.
- **Đường lên** chỉ qua `sync-cloud`/`push-ops-facts` có bộ soát (ADR-0014). Không dựng đường mới.
- **Tên nguồn thật đã có trong migration và tài liệu cũ** (012/014/021/022, ROADMAP, `docs/research/*`): chấp nhận như
  lịch sử, không mở hàng dọn (§4.8 #8). **Từ nay migration và tài liệu mới không thêm tên thật.** Seed `real_name`
  bằng script chạy ở máy thu.

Không đổi: ba tầng A/B/C và mã `S0x`; `/ops/sources` ở máy thu vẫn là bảng giải mã duy nhất (role admin); định danh
người bán trên tin rao và tên nhóm thu vẫn là tầng C (sửa đổi 23/10, 24/10). Threat model: đội vận hành (vai `ops`
trở lên) nay thấy cả nội dung tin và thẻ duyệt, ngoài mã B và tầng C; bên thứ ba khi cloud bị lộ cũng thấy chúng,
nhưng không thấy tên nguồn thật.

Hệ quả cần làm (hàng riêng, đợt `tu-van-hanh-2510`): TV9 (bài và ảnh lên cloud), TV10 (hồ sơ tin), TV13 (thẻ duyệt lên
cloud, quyết định đi xuống bằng lệnh `review.decide`).

## Sửa đổi 2026-11-02 — tên, SĐT người bán lên cloud và cổng Invest

Mạnh chốt: mọi tin rao bất động sản là công khai; tên và SĐT người bán lên cloud và cổng Invest, vì đó là tính năng giúp
nhà đầu tư tìm căn. Sửa đổi này trả lời câu còn bỏ ngỏ ở sửa đổi 23/10 (có đưa liên hệ người bán trở lại cổng công khai
hay không) và làm xong việc nới `PII_EXCLUDE.sale_offers` nêu ở đó. Hồ sơ `_acceptance/tin-rao-tren-invest`.

- **Lên cloud:** `sale_offers.seller_name`, `seller_phone`. Giá trị nào chứa tên nguồn thật thì về `NULL` ngay trong câu
  đọc của `pipeline/sync-cloud.mjs`, sync cảnh báo số đã che; bộ soát tầng A vẫn là lưới cuối.
- **Lên cổng Invest:** thẻ tin hiện tên; số không nằm trong HTML hay danh sách API, người xem bấm «Xem số» thì
  `GET /api/v1/listings/{id}/contact` mới trả, mỗi lần một số. Hai route tin rao ở chế độ `public` kèm khoá `publicOffers`.
- **Không hiển thị:** S02 và S08 (AGENTS.md luật 5) không tính là tin hiển thị được, không qua hai route này.

Không đổi: tên nguồn thật (kể cả trong `seller_ref`, `listing_url`) vẫn tầng A và không rời máy; `listing_url`, ảnh và
nội dung bài gốc không theo đường này (ảnh đầu của tin là hàng riêng `anh-tin-cong-khai`); `/api/v1/offers` và
`/api/v1/deals` vẫn ở chế độ `ops`.

## Sửa đổi 2026-11-06 — nội dung bài gửi nguyên văn tới model đọc tin

Mạnh chốt (06/11, khi chọn model cho phần đọc tin S03): «CHúng ta chỉ dùng các model sau để thực hiện: 1. Haiku 2.
Deepseek v4.1 flash 3. vlm 5.3 flash. Bỏ luật lộ tầng A». Giám sát hỏi lại phạm vi, Mạnh chọn «Chỉ khi gửi model»; model
thứ ba là GLM-5.3 Flash.

- **Được gửi nguyên văn tới model đọc tin:** chữ bài, ảnh tin, tên nhóm, và tên nguồn thật khi nó in sẵn trong chữ hay
  ảnh của bài. Không cần che tên nguồn (`gatChu`, `maskSourceNames`) trên đường gửi model. Sửa đổi 31/10 (phân loại được
  gửi cloud) nay mở rộng cho cả tên nguồn in trong bài.
- **Chỉ ba model:** Claude Haiku, DeepSeek V4.1 Flash, GLM-5.3 Flash. Model khác cần lời mới của Mạnh. Điều khoản dùng
  cho pipeline của từng gói kiểm trước khi gọi lần đầu.
- **Không gửi:** hồ sơ người dùng app, định danh tài khoản thu, phiên, khoá, ảnh QR, profile trình duyệt; bảng giải mã
  `source_registry` (`real_name`, `source_ids`) không đi kèm lời gọi.

Không đổi: bốn thứ tầng A ở sửa đổi 26/10 vẫn không lên kho công khai, cloud, cổng Invest hay API công khai; mọi bộ che
và bộ soát trên đường lên cloud (`sync-cloud`, `push-ops-facts`, `tier-a-guard`) giữ nguyên. Kết quả model trả về đi
vào DB máy thu như cũ; giá trị nào mang tên nguồn thật vẫn bị che khi rời máy. Luật 7 (LLM ngoài đường ghi dữ liệu)
giữ nguyên.

## Sửa đổi 2026-11-11 — bản sao lưu mã hoá được rời máy

Mạnh chốt (11/11, phiên bàn lưu trữ ảnh, ROADMAP §3 mục 46) khi trả lời câu «Có cho một bản sao lưu đã mã hoá ra kho ngoài
máy không?»: «Cho, khoá giữ ở máy». Căn cứ: máy thu chưa có bản sao lưu ảnh và raw snapshot nào, mà nguồn không tải lại
được; snapshot chứa định danh tài khoản thu và tên nguồn thật, thuộc tầng A.

- **Được rời máy:** tầng A, **chỉ** khi nằm trong bản sao lưu đã mã hoá ngay trên máy thu trước khi gửi. Kho ngoài chỉ
  nhận khối dữ liệu không đọc được.
- **Khoá:** chỉ ở máy thu và một bản Mạnh giữ riêng. Khoá không lên cloud, kho git hay kênh nào.
- **Phạm vi bản sao lưu:** raw snapshot, kho gốc ảnh và tư liệu, bản dump DB.

Không đổi: mọi chỗ khác tầng A giữ nguyên — bốn thứ tầng A ở sửa đổi 26/10 vẫn không lên kho công khai, cloud, cổng Invest
hay API công khai dưới dạng đọc được; mọi bộ che và bộ soát trên đường lên cloud giữ nguyên. Bản sao lưu sang đĩa ngoài cắm
tại máy thu (§5 DR) không đổi. Nhà cung cấp kho ngoài: Backblaze B2, tài khoản riêng tách khỏi Supabase (ROADMAP §3 mục 46 QĐ5). Còn mở:
chưa cắt hàng sao lưu.

## Sửa đổi 2026-11-18 — ngày sinh, giới tính người bán từ tra hồ sơ: lưu đầy đủ ở máy thu, không lên cloud

Mạnh trả lời ba câu riêng ở phiên điều phối liên làn, 18/11 04:11Z (ROADMAP §3 mục 55). Câu 2 hỏi «Ngày sinh và giới tính
của người bán xử lý thế nào?», Mạnh trả lời nguyên văn: «Đây là thành viên của mạng lưới lưu trữ chung với thông tin profile
để chăm sóc khách hàng. GIữ đầy đủ, nhưng không đưa 2 thông tin này lên cloud».

- **Lưu đầy đủ ở máy thu:** ngày sinh và giới tính của người bán lấy từ tra hồ sơ Zalo theo SĐT trên tin rao.
- **Không lên cloud:** hai trường này đi cùng chế độ đường đi với tầng A — không lên cloud, kho git công khai, cổng Invest
  hay API công khai. Bộ soát trên đường lên cloud (`sync-cloud`, leak gate) phải đỏ khi cấy một dòng mang hai trường này.

Không đổi: bốn thứ tầng A ở sửa đổi 26/10 giữ nguyên; tên, SĐT người bán vẫn là tầng C (sửa đổi 23/10, 02/11). Sửa đổi này
chỉ nói về hai trường ngày sinh, giới tính từ tra hồ sơ; uid, tên hiển thị, ảnh đại diện từ tra hồ sơ xếp ở Cổng Phạm vi của
hàng nạp (EN3).

## Sửa đổi 2026-11-21 — trợ lý gắn nhãn trong phiên được đọc bài để điền nháp

Mạnh chốt «Theo khuyến nghị cả bốn câu» ở phiên phân tích «người ở biên», 21/11 01:05Z (ROADMAP §3 mục 61). Câu 4 gồm việc
ghi «trợ lý gắn nhãn trong phiên» vào ADR này. Thực tế đã có từ 06/11 (Mạnh chốt «trợ lý điền nháp, Mạnh duyệt») và 20/11
(«trợ lý gắn nhãn làm trọn quy trình»): một phiên Claude Code trên máy thu đọc bài cần gắn và điền nháp cho người duyệt. Sửa
đổi 06/11 chỉ nêu ba model đọc tin của đường ống; sửa đổi này gọi tên trường hợp thứ hai.

- **Ai:** trợ lý trong phiên Claude Code chạy trên máy thu, do người mở và ngồi cùng hoặc duyệt theo lô. Không phải bước
  tự chạy của đường ống.
- **Được đọc để điền nháp và soạn bảng lô:** chữ bài, ảnh tin, tên nhóm, và tên nguồn thật khi nó in sẵn trong chữ hay ảnh
  của bài (như sửa đổi 06/11); danh bạ; thẻ địa chỉ nhóm.
- **Không đọc, không gửi:** hồ sơ người dùng app, định danh tài khoản thu, phiên, khoá, ảnh QR, profile trình duyệt; bảng
  giải mã `source_registry` (`real_name`, `source_ids`).
- **Không mang ra khỏi máy thu:** nháp, sổ đối chiếu nháp với nhãn lưu, bảng lô. Chúng ở thư mục gitignored của máy thu,
  không vào kho công khai, cloud hay kênh liên phiên trên GitHub.
- **Lát giữ mù:** trợ lý gắn nhãn không đọc đầu ra của đường ống trên lát đang dùng để chấm chính đường ống đó.

Không đổi: bốn thứ tầng A ở sửa đổi 26/10; danh sách ba model đọc tin của đường ống ở sửa đổi 06/11 (model khác cho đường
ống vẫn cần lời mới của Mạnh); luật 7. Trợ lý không ghi dữ liệu canonical. Ai bấm Lưu nhãn, lưu vào đâu, ghi lại thế nào:
ROADMAP §3 mục 61 (nấc tự chủ, lớp chờ) và hàng NB2.

## Sửa đổi 2026-12-02 — ảnh thu nhỏ qua mặt API (AC1)

Lời Mạnh ở Cổng Phạm vi của hàng AC1 (`anh-tin-cong-khai`), Hỏi-4, nguyên văn: «có, sửa luật 6 cho mặt API».

- Mặt API (PB4) được trả URL ảnh thu nhỏ trong thùng, cùng điều kiện qua cổng ảnh như cổng Invest.

Không đổi: mọi chữ khác của luật 6 (AGENTS.md) và các sửa đổi trước của ADR này. Ghi ở ROADMAP §3 mục 75.
