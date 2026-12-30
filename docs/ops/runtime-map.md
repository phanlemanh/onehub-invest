# Runtime Map — môi trường vận hành một-hub (chốt 2026-10-22)

> Truy nguyên sự cố: file này là bản đồ THẬT của mọi tiến trình/binary/log
> liên quan thu thập. Sửa khi đổi môi trường.

## Bảng chân lý 5 thành phần

| Thành phần | Vai trò CHỐT | Vẫn cần? | Ghi chú vận hành |
|---|---|---|---|
| **OpenClaw headless gateway** (launchd `ai.openclaw.gateway`, runtime `~/.openclaw/runtime/2026.10.5…`) | **CANONICAL** — chạy zalouser provider (giữ kết nối dài tới server Zalo, tin tới ngay — đo 05/11, xem mục «Mã album S03»), hooks | ✅ DUY NHẤT | KeepAlive; log ×2: `/tmp/openclaw/openclaw-YYYY-MM-DD.log` (console) + `~/Library/Logs/openclaw/gateway.log` (đầy đủ — **grep cái này!**) |
| OpenClaw Desktop (/Applications) | Không cần cho vận hành — headless làm được tất | ❌ (user được phép remove) | Không cài thêm Login Items |
| ~/dev/openclaw (source 4.4G) | **Tham chiếu source để vá plugin** (nhánh vá mã album `feat/s03-ma-album-ext` = `568ed825b` + `collector/openclaw/ma-album-s03-extension.patch`; nhánh cũ `fix/zalouser-plugin-hooks` = v2026.10.5 + port pluginHooks; tài liệu không ghi nhánh đang đứng — xem bằng `git -C ~/dev/openclaw branch --show-current` khi được giao) | ✅ GIỮ (dev) | KHÔNG chạy production từ đây |
| Zalo PC app / Zalo Web (Chrome) | **KHÔNG liên quan thu thập** — provider zca-js giữ kết nối dài tới server Zalo bằng session QR-link | ❌ | Tiện cá nhân của user, muốn dùng thì dùng |
| collector :9210 | Hạ tầng phụ thuộc hook | ✅ | launchd KeepAlive đã có (K1: cổng chấm nhãn đã bỏ — mục 52) |

## Chuỗi tin Zalo (đúng như đã verify)

```
zca-js listener (kết nối dài, session QR-link; tin tới ngay, không theo nhịp — đo 05/11)
→ zalouser monitor (core gateway bundle)
→ [MENTION GATE]  ← ĐIỂM CHẾT: requireMention=true drop tin THƯỜNG
   │                  TRƯỚC khi hook thấy (log "drop no mention")
→ processMessage → internal hook "oneinvest-zalo-pipe" (K1: không cổng chấm nhãn) → :9210
→ (song song) agent auto-reply turn —-layer nguy hiểm
```

## Bài học 2 sự cố + 1 mù (2026-10-20→22)

1. Sự cố 1: bindings kích agent reply → xoá bindings.
2. Sự cố 2: bindings=[] chưa đủ — auto-reply channel vẫn turn → requireMention=true.
3. MÙ hôm nay: requireMention=true **đồng thời giết thu thập** (drop trước
   hook) — watchdog báo "an toàn" vì 0 turn, nhưng thực chất 0 TIN. Watchdog
   phải cảnh báo "collection starved": linked + groups bật mà 0 tin/24h.

## Fix ĐÃ LÀM (2026-10-22 tối): port pluginHooks từ WhatsApp sang zalouser

Port chuẩn thay hot-patch `__pregate` (bản vá tay dist 22/10 trưa đã gỡ bỏ):
commit `568ed825b` nhánh `fix/zalouser-plugin-hooks` ở `~/dev/openclaw`
(đứng trên v2026.10.5, chưa push — chờ PR upstream tuỳ chọn).

1. Source: `extensions/zalouser/src/monitor.ts` phát plugin hook + internal
   hook "message:received" SAU admission (nhóm allowlist + sender được phép)
   TRƯỚC mention gate + control-command drop; tin rỗng (media-only) không
   return sớm; `SuppressMessageReceivedHooks` chặn phát đôi đường sau gate.
   `config-schema.ts` khai `pluginHooks.messageReceived` (zod strip key lạ —
   khác WhatsApp đọc root config lỏng, zalouser đọc `account.config` nên
   PHẢI khai báo schema).
2. Build + cài (bẫy đã trả giá): `node --import ./scripts/tsx.mjs
   scripts/build-all.mts` fail sớm ở canvas UI (không liên quan) → build riêng
   zalouser qua driver gọi `buildPluginNpmRuntime` → thay cả dir
   `~/.openclaw/extensions/zalouser/dist/` (giữ node_modules/plugin.json ở
   ngoài) → **PHẢI sửa tay `openclaw.plugin.json`**: thêm `pluginHooks` vào
   `channelConfigs.zalouser.schema.properties` (schema JSON nhúng, root có
   `additionalProperties:false`) → `openclaw plugins registry --refresh` →
   `openclaw config validate`. Không sửa thì gateway crash-loop
   "config validity changed" (exit 1) vì schema cũ từ chối key mới.
3. Config: `channels.zalouser.pluginHooks.messageReceived=true`; 3 nhóm mới
   (4268…, 9016…, 2802…) `requireMention=false→true` (nguồn gốc chuỗi KILL
   L3b 20:44–20:59 và sự cố agent turn 17:59).
4. Watchdog `scripts/zalo-watchdog.sh` cập nhật theo: L1b checks marker mới
   (`pluginHooks` + `SuppressMessageReceivedHooks` trong `.setup/monitor-*.mjs`)
   thay marker hot-patch cũ; L3b đóng lỗ `enabled` (bắt mọi
   `requireMention=false` tường minh).
5. Verify 22/10 ~21:30: tin thường chảy tới hook (Yeshomes `post 202
   accepted=1 media=1`; Grand Park N1 tới hook, Kev skip p=0.48); agent 0 turn
   mới; turn bị gián đoạn 17:59 được restart-recovery chạy xong (stopReason=stop)
   và KHÔNG gửi tin nào; watchdog 21:29/21:34 "ok".

## Mã album S03 (`_acceptance/ma-album-s03/`, chốt 06/11)

Bài ảnh S03 giữ khoá album (`group_layout_id`, `id_in_group`, tổng ảnh) từ extension tới cột stg, để biết ảnh nào
cùng một bài và đo ảnh rơi. Hồ sơ T3: hợp đồng và Notes là nguồn gốc của mọi điều kiện dưới đây.

**Số đo 05/11 (thay ghi chép nhịp 10 phút cũ).** Tin tới theo kết nối dài, không theo nhịp: 3 ngày qua 99% bài có
`captured_at - posted_at` dưới 60 giây, 0 bài từ 11 phút trở lên; 8.000 dòng `post 202` gần nhất cách nhau tối đa
451 giây. Khung 2–4 giờ có 0,007 bài/giây nhưng bài tới theo cụm: 90 giây tính từ một bài có trung bình 3,42 bài,
tối đa 13. Nên đứt 30–90 giây có thể mất trọn một album. Log có 2 lần listener đóng mã 3003 (26/10, 27/10), cả hai
tự khởi động lại sau khoảng 6 giây.

**Chuỗi tin sau bản vá.**

```
listener kênh S03 (content.params có khoá album)
→ monitor của extension: thêm MỘT mục canonical.media chỉ chứa albumMeta
→ admission → plugin hook + internal hook (toInternalMessageReceivedContext chép nguyên mục media)
→ handler.js: tách albumMeta, mục đó không tính thành ảnh
→ API collector :9210 → RawItem.meta.albumMeta, manifest kênh S03 schemaVersion 6
→ bộ nạp → stg (cột album_meta, migration 077) → pipeline/do-anh-roi-s03.mjs
```

Mục `media` là mượn trường có nghĩa khác. **Mỗi lần nâng runtime OpenClaw phải chạy lại phép thử bộ chiếu**
`node --test collector/openclaw/tests/ma-album/mapper-runtime.test.mjs` (AC-2) trước khi khởi động lại gateway.

**Vết bản vá.** `collector/openclaw/ma-album-s03-extension.patch` áp lên `568ed825b` ra đúng mã đã build; kiểm bằng
`bash collector/openclaw/tests/ma-album/kiem-patch.sh`. Script `collector/openclaw/tests/ma-album/chay-extension.sh` dựng từ
tệp `.patch` trong thư mục tạm, chạy test album, build thử và soát dist có `albumMeta`. Build để cài: runbook mục «Mã album» bước 2.

**Thứ tự triển khai** — chỉ sau khi Mạnh ký hai cổng, PR đã gộp, bộ canh đã vá (đếm `transcript_events`) đang chạy. Kiểm bộ
canh ở checkout chính `~/dev/onehub-invest`: `grep -c l4d_read_db scripts/zalo-watchdog.sh` lớn hơn 0, và
`tail -1 pipeline/logs/zalo-watchdog.log` có `ok —` trong 10 phút gần nhất (tiền kiểm cũng kiểm hai điều này ở điều kiện 3).

1. Sao lưu DB: `bash scripts/db-sao-luu.sh` (ghi ra `~/onehub-backups/db/<giờ UTC>/`, thoát 0 mới đi tiếp). Rồi áp 077 theo lời
   duyệt riêng của Mạnh. Bộ nạp mới chịu được DB chưa có 077 (in `WARN … album_meta`),
   nên gộp mã không phải chờ bước này.
2. Build và khởi động lại API collector (:9210).
3. Làm bước 1–3 của `docs/ops/runbook-openclaw-hook.md` mục «Mã album»: thử bộ chiếu, build, sao lưu.
4. Tiền kiểm TRƯỚC khi cài: `node collector/openclaw/tests/ma-album/tien-kiem.mjs` (runbook bước 4: hai lượt cách nhau ≥ 60′, hai
   biến `MAS3_CFG_SHA`, `MAS3_TR_MOC`, cộng `MAS3_TR_MOC_LUC` để lệnh tự kiểm khoảng 60′; bản build chưa vá đưa qua `MAS3_DIST_GOC`).
   Thoát khác 0 thì không cài, không khởi động lại. Ghi `MAS3_TR_MOC`, `MAS3_CFG_SHA` lượt
   cuối in ra làm mốc cho lệnh phán lùi. Phải chạy trước vì lệnh so dist gốc chưa vá với dist đang cài; cài rồi thì luôn đỏ.
5. Cài handler, extension (runbook bước 5).
6. Khởi động lại gateway trong khung 2–4 giờ của đêm đã sẵn sàng, bằng lời giao triển khai riêng (merge ≠ đang chạy).

**Kiểm hai phía sau khởi động lại** (ghi vào XONG của lời giao triển khai): `transcript_events` mọi agent không tăng
so với mốc tiền kiểm (dòng timing chỉ in với lượt chậm nên không đủ); có `starting … provider` rồi tin chảy tới hook
(`post 202`) sau mốc khởi động; trong 1 giờ có ít nhất 1 item snapshot mang `meta.albumMeta`; bộ canh `ok`. Bộ nạp
chạy lúc 00:00 nên chưa kiểm được ở stg trong khung đó.

**Phán lùi.** `node collector/openclaw/tests/ma-album/phai-lui.mjs <mốc.json>` (khuôn tệp mốc: runbook
mục «Mã album» bước 6). Kết quả:

- `dung-goi-Manh` (thoát 3, ưu tiên cao nhất): `transcript_events` tăng, kể cả lượt nhanh không có dòng timing;
  hoặc bộ canh báo bất cứ gì ngoài mất marker. Dừng, **không bật lại**, gọi Mạnh.
- `lui-bat-lai` (thoát 2): tiến trình không lên hoặc thoát lại trong 2 phút; bộ canh chỉ báo mất marker; listener
  đóng trong 15 phút đầu; listener đóng mà sau 2 phút chưa có `starting … provider`; hết lượt auto-restart;
  30 phút không có `post 202`.
- KHÔNG lùi với dạng log 26/10, 27/10 (đóng 3003 ngoài 15 phút đầu, tự nối lại sau khoảng 6 giây) và với
  29 phút không có `post 202`.

**Phạm vi lùi.** Chỉ extension và handler: chép bản sao lưu đè lại, khởi động lại một lần. 077, snapshot, `album_meta`
đã ghi, bộ nạp, API collector KHÔNG lùi. **Revert PR** (việc khác với lùi gateway): hai bộ nạp trên `main` trước PR này đã nhận
`schemaVersion` 6 (`SUPPORTED_SCHEMA_VERSIONS` của `pipeline/import-airbnb.mjs`, `pipeline/import-chotot.mjs`), nên snapshot đã ghi
vẫn nạp, chỉ bỏ trường `albumMeta`; không sửa hay xoá snapshot nào (raw snapshot bất biến). Cột `album_meta` để nguyên. Kiểm sau
revert: `grep -n "SUPPORTED_SCHEMA_VERSIONS =" pipeline/import-airbnb.mjs pipeline/import-chotot.mjs` phải còn số 6; mất số 6 thì
KHÔNG revert, vì lượt nạp đêm sẽ dừng ở snapshot đầu tiên. Diễn tập lùi ở chỗ cài thử tách biệt, KHÔNG bật gateway nào (Mạnh «GT0
theo khuyên» 03/12): `bash collector/openclaw/tests/ma-album/dien-tap-lui.sh` cài bản mới, validate cấu hình thử, import monitor
mới, khôi phục sao lưu, `diff -r` rỗng; PID và log gateway thật không đổi; thời gian lùi ghi ở `.acceptance-runs/ma-album-s03-dien-tap/`.

**Ai canh.** Phiên ZCode nhận lời giao triển khai chạy lệnh phán lùi và canh tới hết 30 phút đầu; bộ canh launchd
chạy mỗi 5 phút; điều phối liên làn đọc XONG và kiểm hai phía; `dung-goi-Manh` thì chỉ Mạnh quyết bật lại.

**Đo ảnh rơi.** `node pipeline/do-anh-roi-s03.mjs [--den <ISO>] [--gio 24]` — chỉ đọc. Khoá gom = hội thoại + người gửi
+ `group_layout_id`; tỉ lệ = nhóm thiếu / nhóm có tổng từ 2; thiếu 2,0% không cảnh báo, trên 2% cảnh báo, trên 5%
báo dừng mở rộng (ngưỡng tạm, chốt lại sau 24 giờ đo đầu). Không tính thiếu: nhóm tổng 1, nhóm mới dưới 10 phút,
album vắt qua ranh cửa sổ. In kèm số `post 202` so với số item snapshot. DB chưa có 077 thì in `CHUA-AP-077`.

**Chưa đo.** Không có nguồn đối chứng để đếm tin mất trong lúc đứt (cận từ số đo trên: tối đa 13 bài trong 90 giây).
Phiên thật của tài khoản thu không diễn tập được (hai kết nối có thể đá nhau, mã 3003). Test chặn theo nhóm của
extension không chạy được trong môi trường dev (thiếu exports test của plugin-sdk ở chính `568ed825b`). Chặng
monitor → hook với bản build mới chỉ chứng minh được sau khởi động lại. Thời gian giữ khoá thật lúc khởi động. Gateway chạy bản
mới qua hết startup phases: diễn tập không bật gateway nào (Known limits của hồ sơ), nên chỉ kiểm được ở lần khởi động lại thật,
bằng lệnh phán lùi.

## L4d — bộ canh đếm lượt agent trên kho phiên (`_acceptance/bo-canh-dem-luot-agent/`, T3)

Lỗ được đóng: L4b chỉ dò dòng timing trong log gateway; lượt agent chạy nhanh hơn ngưỡng in timing (lượt tin riêng 30/10)
không để lại dòng nào nên L4b bỏ sót. L4d đếm `transcript_events` trong MỌI `~/.openclaw/agents/*/agent/openclaw-agent.sqlite`
(glob, không liệt kê cứng agent), chỉ `SELECT COUNT(*) | MAX(created_at)` chỉ-đọc (`mode=ro` khi kho đang mở, `immutable=1`
khi kho đóng sạch), không đụng cột nội dung, không in nội dung phiên. L4b vẫn chạy song song — hai nguồn độc lập.

- **Gộp là có hiệu lực.** launchd `com.oneinvest.zalo-watchdog` chạy `scripts/zalo-watchdog.sh` thẳng từ checkout chính
  (qua `~/dev/one-invest`) mỗi 5′: gộp PR + `git pull --ff-only` trong checkout chính là L4d chạy ở lượt canh kế. Không
  build, không khởi động lại gateway, không đổi plist.
- **Lần chạy đầu ghi mốc, không tắt.** Thư mục mốc `pipeline/logs/zalo-watchdog-agentdb.d/` — mỗi agent một tệp
  `<agent>` chứa `count|max_created_at`, cờ `.first-done` đánh dấu đã qua lần đầu. Lần đầu (chưa có `.first-done`) chỉ ghi mốc
  cho kho chưa có mốc; lịch sử (gồm lượt 30/10 đã xử) không tắt. Từ lần hai: số dòng hoặc `MAX(created_at)` tăng → tắt
  gateway; kho phiên mới xuất hiện đã có dòng → tắt; kho mới rỗng `0|0` → ghi mốc; số giảm mà max không tăng → WARN, cập nhật
  mốc (dòng chuyển sang kho lưu trữ). Đọc hỏng sau 3 lần thử, thiếu bảng, đầu ra lệch khuôn, mốc rỗng/sai khuôn → ĐỎ, tắt,
  giữ nguyên tệp mốc (không coi là 0).
- **Kiểm sau khi gộp** (trong 15′): `ls pipeline/logs/zalo-watchdog-agentdb.d/` có `.first-done` và một tệp cho mỗi agent
  đang có kho phiên; mỗi tệp đúng khuôn `số|số`; dòng cuối `pipeline/logs/zalo-watchdog-run.log` là «ok»; tệp cảnh báo
  `pipeline/logs/zalo-watchdog-alerts.log` không có dòng `L4d` mới; gateway vẫn chạy (`launchctl list | grep ai.openclaw.gateway`
  có PID). Có dòng `L4d` ĐỎ ngay lượt đầu → xử như một lần tắt (runbook `runbook-openclaw-hook.md` mục «L4d tắt gateway»).
- **Mốc cố ý không tự tiến sau khi tắt.** Bật lại gateway mà chưa xử mốc thì lượt canh kế tắt tiếp — luật 8: người đọc trước
  khi bật lại. Ai xử và xử thế nào: runbook mục «L4d tắt gateway».
- **Lùi:** hoàn tác commit L4d trên `main` bằng một PR (không sửa tay checkout chính), rồi **xoá thư mục mốc**
  `rm -rf pipeline/logs/zalo-watchdog-agentdb.d` trong checkout chính — để nguyên thì lần bật L4d sau so với mốc cũ và tắt nhầm
  vì mọi dòng tích luỹ giữa hai lần.
- **L4d KHÔNG thấy:** lượt agent không ghi `transcript_events` (ví dụ lời gọi công cụ chạy trước khi ghi phiên rồi gateway
  chết giữa chừng); kho phiên nằm ngoài `~/.openclaw/agents/*/agent/openclaw-agent.sqlite` (OpenClaw đổi đường lưu); lượt
  xảy ra rồi bị chuyển hết sang kho lưu trữ giữa hai lượt canh mà `MAX(created_at)` không tăng; và mọi việc lượt agent đã làm
  trong khoảng ≤5′ trước khi lượt canh kế tắt gateway — L4d tắt SAU, không chặn trước.
- **Chưa đo:** tỉ lệ tắt nhầm trên máy thu qua nhiều ngày; thời gian đọc khi kho phiên lớn; hành vi khi OpenClaw nâng bản đổi
  lược đồ `transcript_events` (thiết kế là ĐỎ fail-closed, chưa gặp thật); tương tác với việc dọn lưu trữ của OpenClaw.

## Vercel — prod của app/ (chốt 2026-10-23)

Không ghi bí mật ở đây. Giá trị gốc nằm ở `~/.oneinvest/cloud.env` (chmod 600).

| Mục | Giá trị |
|---|---|
| Project | `onehub-invest` (`prj_8yL9qkwndG39LNjVTEnXzBAxMjnc`), team `phanlemanh-8330s-projects` |
| Git | `phanlemanh/onehub-invest`, nhánh prod `main` (merge → deploy production tự động) |
| Root / framework | `app` · Next.js · Node 24.x · Fluid compute |
| Domain prod | `onehub-invest.vercel.app` (chưa có domain riêng) |
| Vùng hàm | `hnd1` Tokyo, cùng vùng Supabase `ap-northeast-1`. Nguồn chính: `app/vercel.json` `regions`; mặc định project cũng đặt `hnd1` |
| Env Production | `DATABASE_URL` (= `POOLER_TX`, pooler transaction :6543, sensitive) · `OPS_API_TOKEN` (= `CLOUD_OPS_API_TOKEN`, sensitive) · `RENAME_REFCALIB=1` · `CRON_SECRET`, `DEAD_MAN_DISPATCH_TOKEN` (HT114, sensitive, chỉ Mạnh đặt) |
| Env Preview | Không có — preview không nối DB prod (API ops có ghi). Preview trả 500 là đúng thiết kế |
| `OPS_EMAILS` | Bỏ trống — vào /ops chỉ theo `users.role` admin/ops trên DB cloud |
| Bảo vệ truy cập | Vercel Authentication «Standard» (`all_except_custom_domains`): domain prod công khai; URL từng deployment + preview cần đăng nhập Vercel. /ops còn cổng đăng nhập của app |
| Ignored Build Step | `git diff --quiet "${VERCEL_GIT_PREVIOUS_SHA:-HEAD^}" HEAD -- . 2>/dev/null \|\| exit 1` (chạy trong `app/`): exit 0 = bỏ build khi app/ không đổi so với bản deploy thành công gần nhất; mọi lỗi git (SHA không có trong clone nông) → exit 1 = vẫn build. Thiếu `\|\| exit 1` thì Vercel coi exit 128 là deploy ERROR. Build app không đọc file ngoài app/ |

- Biến sensitive không đọc lại được (`vercel env pull` trả rỗng). Đổi giá trị: pipe từ
  `cloud.env` vào `vercel env add <KEY> production --project onehub-invest --sensitive --force`.
- Triệu chứng thiếu `DATABASE_URL`: runtime error `ECONNREFUSED 127.0.0.1:5433` (app rơi về DB local).
- Redeploy bằng tay (sau khi đổi env): `vercel redeploy <url bản production MỚI NHẤT> --target production`.
  Lấy url từ danh sách deploy production, đừng lấy bản cũ hơn — redeploy bản cũ là rollback code.
- API ops đọc bảng chưa có trên cloud (vd `/api/v1/ops/coverage` → `source_registry`) trả 500 trên
  cloud — lỗi dữ liệu/schema cloud, không phải cấu hình Vercel.
- Project cũ `app` (alias `app-lilac-one-49.vercel.app`, repo cũ `one-invest`) ngừng deploy
  từ 22/10. `pipeline/push-ops-facts.mjs` (`INGEST_URL`) và `scripts/audit-all.sh` (`CLOUD`) phải
  trỏ sang domain mới trước khi tắt project cũ.

## Vận hành lâu dài

- Sau fix: không cần mở app nào; reboot → launchd tự dậy toàn chuỗi.
- Watchdog v3: (a) grep "drop no mention" tăng bất thường = cấu hình lệch
  — CÒN NỢ; (b) collection-starved alert — ĐÃ CÓ (L4c); (c) check patch còn
  nguyên — ĐÃ CÓ (L1b checks marker `pluginHooks` từ 22/10 tối).
- User dọn (tuỳ chọn): remove OpenClaw Desktop app; giữ ~/dev/openclaw
  tới khi PR upstream xong.

## Kênh S03 đứt — runbook một trang (2026-11-14)

Khi nhận cảnh báo «S03 DOWN» hay thấy «Kênh S03 đứt» trên `/ops`: làm theo §6 của
`docs/ops/de-xuat-van-hanh-on-dinh-1411.md` (đăng nhập lại bằng QR trước, chỉ khởi động lại gateway khi vẫn không có bài).
Sự cố gốc và quyết định: ROADMAP §3 mục 49.

## Job dead-man ngoài máy (VH4, `_acceptance/dead-man-ngoai-may/`)

Bộ đẩy cảnh báo VH1 chạy trên máy thu nên chết cùng máy. Job dead-man chạy ở GitHub Actions
(`.github/workflows/dead-man.yml`), gọi `node scripts/dead-man.mjs`. Có hai đường gọi: **bộ hẹn giờ** của Vercel mỗi 15′
(HT114, xem dưới) và lịch `*/30` của GitHub làm dự phòng (thật ra chỉ chạy khoảng 4 lượt mỗi ngày).

- Đọc `GET /api/v1/ops/dead-man` (Vercel) bằng token máy scope `ops:dead-man` — route trả đúng
  `{ pushed_at, s03: { connected, down_since } }` của dòng `ops_heartbeat`; `down_since` là `health.downSince` do
  `pipeline/lib/ops-flow.mjs` đẩy lên (cùng định nghĩa `chuoiDownTu` của VH1).
- Mở issue nhãn `canh-bao` ở kho riêng tư `phanlemanh/onehub-canh-bao`, thân mở đầu `canh-bao-khoa: <khoá>`:
  `dm-facts` khi lần đẩy facts cuối cũ hơn 90′ (hay vắng), `dm-s03` khi facts tươi mà S03 DOWN quá 60′,
  `dm-doc-hong` khi không đọc được route (thân nêu mã: 401, 403, 500, het-gio, sai-khuon). Mỗi khoá một issue; tự đóng ở
  lượt lành đầu tiên. Issue VH1 cùng sự cố (`facts-cu`, `s03`) đang mở thì không mở bản trùng. Ngưỡng ở một chỗ:
  `NGUONG_DM` trong `scripts/lib/dead-man.mjs`.
- Công tắc: biến kho `DEAD_MAN_BAT` (`1` bật, `0` tắt). Secret: `DEAD_MAN_TOKEN` (token đọc), `COORD_ISSUE_TOKEN`
  (fine-grained, chỉ Issues của kho cảnh báo) — chỉ nằm trong `env` của bước chạy script; workflow `permissions: {}`.
- Cấp, bật, kiểm một lượt tay, gỡ và thu hồi: năm việc ở mục «Ai làm gì sau gộp» của
  `docs/superpowers/specs/2026-12-05-dead-man-ngoai-may-design.md`.
- Giới hạn: lịch GitHub có thể trễ hay bỏ lượt khi tải cao; GitHub tắt lịch của kho công khai sau 60 ngày không hoạt động.

**Bộ hẹn giờ (HT114, `_acceptance/bao-may-thu-chet-dung-hen/`).** Vercel cron (`app/vercel.json`, `*/15 * * * *`, chỉ bản
production) gọi `GET /api/v1/ops/dead-man-timer`; route gọi GitHub một lần để chạy workflow, không đọc cơ sở dữ liệu. Máy
thu chết thì issue mở trong 110′ sau lần đẩy facts cuối (trượt một nhịp: 125′), đóng trong 20′ sau lần đẩy đầu tiên khi hồi.

- **Hai khoá, chỉ Mạnh tạo và đặt; agent không tạo, không đọc, không giữ.** Cả hai là biến Production, loại Secret (tên cũ Sensitive), của
  dự án Vercel `onehub-invest`. `CRON_SECRET`: chuỗi ngẫu nhiên, Vercel tự gửi kèm lời gọi. `DEAD_MAN_DISPATCH_TOKEN`:
  fine-grained token của GitHub, chỉ kho `onehub-invest`, chỉ quyền Actions ghi, hạn một năm, nhắc gia hạn 30/11/2027.
- **Canh chính bộ hẹn giờ.** Biến kho `DEAD_MAN_HEN_GIO=1` thì mỗi lượt job đọc giờ các lượt gọi gần nhất: quá 60′ không có
  lượt gọi → issue `dm-hen-gio`; hai lượt liền nhau cách không quá 20′ → đóng; một lượt bấm tay không đóng nó, hai lượt bấm tay sát nhau thì có (60′ sau mở lại). Ngưỡng ở
  `NGUONG_HEN_GIO` trong `scripts/lib/dead-man-hen-gio.mjs` (tách khỏi `NGUONG_DM`). Biến khác 1 là tắt.
- **Đo nhịp thật** (chỉ đọc): `node scripts/do-nhip-dead-man.mjs --tu <ngày> [--den <ngày>]`. Phải thấy: hai giờ đầu sau
  khi gộp ít nhất 7 trong 8 nhịp; ngay sau khi bật canh, lượt kế xanh và nhật ký có `dm-hen-gio · song · giu`, không thì đặt
  biến về 0; sau bảy ngày ít nhất 95% khoảng cách không quá 20′, không khoảng nào quá 60′, và lượt xanh cuối cách
  lúc đo không quá 20′.
- **Thấy issue `dm-hen-gio`:** xem nhật ký route trên Vercel. `dead-man-timer: 401` là khoá gọi sai hay hết hạn, `403` hay
  `404` là thiếu quyền; route trả 503 là thiếu khoá ở lần deploy ấy. Mạnh thay khoá rồi Redeploy, **bỏ chọn
  «Use project's Ignore Build Step»** (không thì bản mới có thể bị huỷ và khoá mới không vào). Route không có dòng nhật ký nào
  là cron bị tắt, hay vừa lùi về bản deploy trước HT114. Trong lúc ấy chỉ lịch cũ của GitHub chạy, nên phát hiện chậm: giữa
  4,5 giờ, dài nhất 19 giờ. Bảng tra đủ mã: `ap.md` mục 3.
- **Lùi, không cần deploy:** đặt `DEAD_MAN_HEN_GIO` về 0; Mạnh bấm Disable Cron Jobs trên Vercel và thu hồi token.
- Thứ tự đặt khoá → gộp → đọc hai giờ → bật canh, cùng từng lệnh: `_acceptance/bao-may-thu-chet-dung-hen/ap.md`.
- Cảnh báo này **chưa làm điện thoại rung**: issue do khoá của chính Mạnh mở nên GitHub không báo cho Mạnh (nối tiếp HT111).

## Leak gate kiểm anon của sync cloud (chốt 2026-10-23, `_acceptance/leak-gate-kiem-anon/`)

- `pipeline/sync-cloud.mjs` dừng lượt (pha `gate`, exit 1) khi role anon/authenticated SELECT được quan hệ nào trong
  `public` của Supabase, chừa ba quan hệ PostGIS. Dòng log và cách gỡ: `docs/ops/supabase-lock-anon-rls.md` mục
  «Leak gate kiểm anon». Soi prod chỉ đọc: `node pipeline/sync-cloud.mjs --kiem-anon`.

## Một bộ soát tầng A cho mọi đường lên cloud (chốt 2026-10-24, `_acceptance/soat-tang-a-moi-duong-len-cloud/`)

Hai đường đưa dữ liệu rời máy — `pipeline/sync-cloud.mjs` (bảng → Supabase) và `pipeline/push-ops-facts.mjs` (bản tin
`ops_heartbeat`) — đi qua MỘT bộ soát tầng A: `pipeline/lib/tier-a-guard.mjs` (`guardValues`, lõi khớp tên dùng chung với
bộ che `mask-source-names` của ON7). Danh sách tên đọc từ `source_registry` local và không rời máy; mọi dòng báo chỉ
nêu đường + mã `S0x`, không bao giờ in tên.

- **`push-ops-facts` chặn bản tin còn tên thật.** Dựng xong bản tin → soát mọi giá trị chuỗi (trừ `zaloGroups[i].name`
  — tên nhóm S03 là tầng C). Trúng thì KHÔNG gửi, thoát 1, stderr mỗi chỗ một dòng
  `FACTS CHẶN [tầng A] <đường JSON> <S0x>` (vd `FACTS CHẶN [tầng A] jobs[0].lastLine S02`); không đọc được danh sách tên thì
  chặn luôn với dòng `FACTS CHẶN [tầng A] không có danh sách tên để soát (source_registry) — không gửi`. Tìm:
  `grep 'FACTS CHẶN' pipeline/logs/cloud-sync.log` (đi kèm `JOB FAIL [cloud-sync] bước push-ops-facts mã 1`).
  Việc phải làm: đường JSON chỉ chỗ đổ tên — sửa bên ghi cho chỗ đó (che bằng `maskSourceNames`, đổi sang mã `S0x`, hay
  bỏ trường); không nới bộ soát. Dòng «không có danh sách tên» → kiểm DB local và bảng `source_registry`. Soi khô (không
  gửi, không cần token): `node pipeline/push-ops-facts.mjs --kho` → `ops-facts khô: sạch, 0 chỗ chặn` hoặc các dòng chặn.
- **Tên tài khoản thu là tầng A (Hỏi-1 = A, Mạnh chốt 24/10).** Bản tin gửi `zaloAccounts[i].name = null`; bộ soát chặn
  bản tin còn tên với dòng `FACTS CHẶN [tầng A] zaloAccounts[<i>].name tên tài khoản thu`. `/ops/sources` trên cloud hiện
  mã tài khoản (`accountId`); tên chỉ thấy ở máy thu.
- **Leak gate của `sync-cloud` thêm hai phép soát** (`piiColumnLeaks`, chạy cả TRƯỚC khi gửi — pha `gate`, trước khi
  đọc local và tráo — lẫn sau tráo): (1) cột của `sale_offers`, `sellers`, `properties` trên cloud phải nằm trong
  `CLOUD_ALLOW` — lệch thì `cột ngoài danh sách cho phép: <bảng>.<cột>`, kể cả cột đang rỗng; (2) `user_events`,
  `user_profile`, `review_queue` có ở cloud thì phải rỗng — có dòng thì `bảng tầng A có dòng: <bảng>=<n>`. Dòng log:
  `SYNC FAIL [gate] … LEAK GATE FAIL (trước khi gửi): …`; lượt dừng, cloud giữ số cũ. Phạm vi cột theo Hỏi-2 = A: chỉ ba
  bảng có `CLOUD_ALLOW` — các bảng sync khác không có danh sách cột (PROXY). Gỡ: cột thừa trên cloud → Mạnh `ALTER TABLE
  … DROP COLUMN` trên Supabase (luật 2: agent không sửa DB prod), hoặc thêm cột vào `CLOUD_ALLOW` nếu đó là cột được
  duyệt lên cloud; bảng tầng A có dòng → điều tra ai ghi, xoá dòng trên cloud. Soi prod chỉ đọc:
  `node pipeline/sync-cloud.mjs --kiem-cot` (mã 1 khi có vi phạm) — **chạy trước khi merge NT2**: schema cloud dựng tay,
  còn cột thừa (vd `properties.photos`, `sale_offers.seller_phone`) thì mọi lượt sync dừng ở pha gate.

## Sổ đơn vị thu (chốt 2026-10-26, `_acceptance/so-nhom-mot-noi/`, PL12)

- Bảng `collection_units` (048) là sổ chung của mọi đơn vị thu; `source_groups` là view gồm mọi dòng với cột cũ — script
  thu S05/S06, `ha-bung-het-han`, `che-do-thu`, `isRunnable` không đổi. Sổ KHÔNG lên cloud (không có trong `sync-cloud`).
- Đưa S03 và S02 vào sổ: `node pipeline/sync-don-vi.mjs [--chi S02|S03]` ở máy thu. S03 đọc `~/.openclaw/openclaw.json`
  CHỈ ĐỌC (biến `ONEHUB_GATEWAY_CONFIG` để trỏ tệp khác), không gọi lệnh gateway; nhóm tắt → tạm dừng «tắt ở gateway»,
  nhóm biến mất → tạm dừng «không còn ở gateway» (giữ mã). Tệp thiếu/hỏng → thoát 1, sổ không đổi. Chạy lại không đổi gì.
- Sau khi gộp: áp 048 lên DB local (`/new-migration` bước 5) rồi chạy `sync-don-vi` một lần.
- Nhóm S03 đăng ký hai lần: `node pipeline/don-nhom-hai-lan.mjs` chỉ in, `--ghi` chuyển dòng phụ sang «Đã gỡ», giữ dòng và mã, ghi `ops_audit`;
  `--hoan-lai --ghi` trả về trạng thái cũ. Chỉ chạy `--ghi` trên DB local máy thu khi Mạnh nói rõ.

## Đường lệnh kéo — bộ áp ops-apply (2026-11-10, `_acceptance/so-lenh-bo-ap/`, TV4, ADR-0015)

- Cloud chỉ ghi Lệnh (`change_requests`); máy thu chạy `node pipeline/ops-apply.mjs` — kéo lệnh đã duyệt bằng token máy
  (`OPS_MACHINE_TOKEN` trong `~/.oneinvest/cloud.env`, scope `ops:pull`), áp vào `source_registry` trong một giao dịch có sổ
  áp `change_request_applies` (một lệnh tối đa một lần), báo kết quả ngay qua `push-ops-facts.mjs --chi-lenh` → `ingest`.
  Cloud không gọi vào máy thu.
- **Phanh**: tạo tệp `~/.oneinvest/ops-apply.dung` → bộ áp thoát 0, không kéo, không áp. Chỉ người ngồi máy thu tạo được.
- Ba bước triển khai, mỗi bước một lời của Mạnh: (1) áp 091 lên DB máy thu (sao lưu trước) rồi lên Supabase; (2) cấp
  token từ máy thu qua Management API, token ghi thẳng vào `cloud.env`, không in ra:
  `node scripts/cap-token-may.mjs --name may-thu-1 --scope ops:pull --qua-mgmt --ghi-cloud-env` (`cloud.env` đã có
  `OPS_MACHINE_TOKEN` thì từ chối; tên đang có token hiệu lực thì từ chối); (3) cài plist, rồi nạp vào launchd.
- Cài plist (nhịp 60″) — chạy ở gốc kho; node neo tuyệt đối vì PATH của launchd chỉ có `/usr/bin:/bin:/usr/sbin:/sbin`.
  Đổi chỗ đặt node (không phải đổi bản qua symlink `~/.local/bin/node`) thì chạy lại dòng này:

  sed -e "s#__NODE__#$(command -v node)#g" -e "s#__ROOT__#$(pwd)#g" pipeline/cron/com.oneinvest.ops-apply.plist > ~/Library/LaunchAgents/com.oneinvest.ops-apply.plist

  Nạp là bước riêng: `launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.oneinvest.ops-apply.plist`.
- Thu hồi một máy: `node scripts/cap-token-may.mjs --thu-hoi <tên> --qua-mgmt` (từ máy thu) hoặc với `DATABASE_URL` trỏ DB.

## Số tổng hợp Ops lên cloud (chốt 2026-10-24, `_acceptance/ops-facts-so-tong-hop/`, ADR-0014)

Mỗi lượt `scripts/cloud-sync.sh` (15′), `pipeline/push-ops-facts.mjs` đẩy thêm khoá `blocks` gồm năm khối số tính ở máy
local; mỗi khối mang `measured_at` (lúc khối đo xong). Khoá cũ của bản tin giữ nguyên.

| Khối | Nội dung | Định nghĩa |
|---|---|---|
| `freshness` | `rows`: mã, thành phố, tuổi, SLO, trạng thái | `scripts/lib/freshness.mjs` — đúng số `check-freshness` in |
| `liveness` (VH2) | `items`: một dòng S03 — `status` (`song`/`dut`), tuổi, ngưỡng, `held`, `frame` (`day`/`night`), giờ bản thu mới nhất; đọc không được thì khối mang `error` | `scripts/lib/nhip-song.mjs` `doNhipS03` — đúng dòng «Nhịp sống S03» `check-freshness` in |
| `jobs` | `items`: mọi job launchd khai trong `pipeline/cron/` có mặt trong `launchctl list` — `id` (nhãn đã che S0x), `pid`, `lastExit`, `running`, `lastLogAt` (mốc ghi tệp log plist khai) | `scripts/lib/ops-local.mjs` `readLaunchdJobs` |
| `lockdown` | `layers` (bảy lớp, `ok` true/false/null), `lastWatchdogAt`, `agentTurnsToday` | `readLockdown` — bản .mjs của `getLockdownStatus` (ON2) |
| `records24h` | `bySource`: số snapshot 24 giờ theo mã | `readRecords24h` — bản .mjs của `items24h` trong `getSourceFeedHealth` |
| `reviewQueue` | `byType` (thẻ `pending` theo `item_type`), `total` — chỉ số đếm | `readReviewQueue` |
| `dataFlow` (DF1) | `windows.{7d,30d,all}`: phần tổng hợp của /ops/data-flow (`sources` · `days` · `groups` · `shortStay` · `mix` · `enrichPending`); `measured_at` = `computed_at` cũ nhất của bảng | `pipeline/sql/600_data_flow.sql` → bảng `data_flow_snapshot` (migration 051, chỉ ở máy thu), `readDataFlow` chở nguyên |

- **Đo không được thì nói ra**: khối hỏng là `{measured_at, error: "không đo được: …"}`, không bao giờ 0, mảng rỗng hay
  «Ổn»; các khối khác vẫn gửi. Lớp lockdown không kiểm được là `null` từng lớp. Soi khô ở máy thu:
  `node pipeline/push-ops-facts.mjs --kho` → dòng `khối: freshness đo được · jobs … · …` + `ops-facts khô: sạch, 0 chỗ chặn`.
- **Hai bản khớp**: `ops-local.mjs` (bên ghi) và hàm app (`app/src/lib/ops-queries.ts`) giữ khớp bằng
  `app/tests/ops-facts-so-tong-hop.test.tsx` — sửa định nghĩa ở một bên thì sửa cả bên kia.
- **Đọc trên cloud**: `readOpsFacts()` (`app/src/lib/ops-facts.ts`) trả `state` `none` (chưa có dòng) · `fresh` (≤ 45′) ·
  `stale` (> 45′, kèm `measuredAt` lần đẩy cuối); từng khối có `state` riêng theo `measured_at` của khối, khối lỗi là
  `error`. Hằng `FACTS_STALE_MS` (45′ = 3 lượt cloud-sync) chỉ ở tệp này — đổi chu kỳ cloud-sync thì đổi hằng.
  Trang hiện số: ON3 (/ops, /ops/collections), ON23 (lockdown), ON5 (luồng 7 ngày), ON4 (nhóm S03), AU12 (độ phủ).
- Bản tin đi qua bộ soát tầng A (mục trên): tên nguồn thật trong khối nào cũng làm lượt đẩy dừng (`FACTS CHẶN … blocks.<khối>…`).
- **DF1 sau khi gộp**: áp `db/migrations/051_data_flow_snapshot.sql` lên DB local. Trước đó bước `refresh-data-flow` báo
  `JOB FAIL [cloud-sync] bước refresh-data-flow mã 1` mỗi lượt và khối `dataFlow` ghi «không đo được» (sync-cloud và
  push-ops-facts vẫn chạy). Lượt cloud-sync kế làm tươi bảng; trang /ops/data-flow trên cloud hiện số từ lượt đẩy kế.
- Bảng snapshot đọc không được thì `sourceRuns` cũ vẫn gửi vai trò từng mã, số lần chạy để `null` (chưa đo).

### Ba trang Ops trên cloud đọc gì (ON3 `o-kpi-chi-do-local`, 24/10)

`getCloudOpsView()` (`app/src/lib/ops-cloud.ts`) gói `readOpsFacts()` thành dữ liệu trang; chỉ chạy khi `isLocalOnlyView()`.

| Trang | Ô / vùng | Nguồn trên cloud | Khi không có số |
|---|---|---|---|
| `/ops` | bốn ô độ phủ + lưới «Độ tươi theo nguồn» | khối `freshness` | ô «—» + «Chưa có số», lưới rỗng |
| `/ops/collections` | Sức khoẻ nguồn, lưới nguồn | `freshness` + `sourceRuns` | «—» |
| `/ops/collections` | Bản ghi 24h | `records24h` | «—» |
| `/ops/collections` | Khoá an toàn (ô + lưới) | `lockdown` (ON23; tươi/cũ theo chính khối) | ô «—» + «Chưa kiểm được trên máy chủ», lưới 8/8 «Chỉ kiểm ở máy thu» (vàng) — khối lỗi cũng vậy |
| `/ops/collections` | Máy móc: collector API | lớp «Cổng nhận tin :9210» của `lockdown` (ON23) — cùng trạng thái với Khoá an toàn (K1: cổng chấm nhãn đã bỏ — mục 52) | «Chưa kiểm được» |
| `/ops/collections` | Bảng nhóm S03: «đang bật N nhóm», «Vào bảng thô» theo nhóm | `s03` (ON4; N = hợp nhóm bật hiệu dụng mọi tài khoản, chỉ tên nhóm — không mã nhóm) | bảng không dựng, «nhóm S03» ở lại Alert gom; nhóm thiếu số tin vào «—», thiếu tên «Nhóm chưa có tên» |
| `/ops/collections` | vùng còn lại (luồng, Cần chú ý, Zalo, xoay vòng…) | — không dựng trên cloud | một Alert «Phần còn lại của trang chưa có số trên máy chủ» |
| `GET /api/v1/ops/coverage` | độ tươi từng nguồn × thành phố (máy đọc: audit-all, smoke) | khối `freshness` (AU12; `state` fresh/stale theo chính khối, `source: "facts"`; máy thu `source: "local"`, `state: "live"`) | `200`, `state: "none"`, `rows: null`, `note: «Chỉ đo ở máy thu»` — không `[]`, không 500 |
| `/ops/review` | số thẻ chờ theo loại | `reviewQueue` (chỉ số đếm) | «—»; thẻ chi tiết vẫn chỉ ở máy local |

- Dòng «Số đo lúc <giờ VN> (GMT+7) từ máy thu» dưới tiêu đề khi có bản tin (`FactsStamp`, `components/ops/facts-status.tsx`).
- Bản tin cũ quá 45′: Alert vàng «Máy thu không đẩy số từ …», ô số mờ, không badge xanh nào (`FactsStaleAlert`).
- Chưa có bản tin (hoặc bảng `ops_heartbeat` chưa có): một Alert «Chỉ đo ở máy thu», mọi ô «—» — không bao giờ 0 hay «Ổn».
- Thử ở máy local như cloud: `node scripts/ops-cloud-proto.mjs --mode none|fresh|stale` in `VERCEL=1 DATABASE_URL=…` (lược đồ
  `ops_cloud_proto`, không có bảng tầng A/thô) để chạy dev server cổng khác; dọn bằng `--drop`.
- Trên cloud `/ops/collections` chỉ dựng vùng đọc bản tin (hàng ô số + lưới sức khoẻ nguồn + lưới khoá an toàn + lưới job khi
  đã có bản tin); luồng 7 ngày, Cần chú ý, ống S03, xoay vòng, nhóm S03 gom về một Alert «Phần còn lại của trang chưa có số trên máy chủ» và trang không
  truy vấn bảng thô (`MACHINE_ONLY_REGIONS` trong `collections-view.tsx`). ON4/ON5 đưa dần các vùng ấy lên bằng khối bản tin.
- «Nhóm bật» một định nghĩa (ON4): `effectiveEnabledGroups` (`app/src/lib/zalo-admin.ts`) ↔ `readS03Allowlist`
  (`scripts/lib/ops-local.mjs`) — kế thừa cấp ngoài khi tài khoản không khai `groups`, bỏ `enabled:false`/`allow:false`, hợp
  mọi tài khoản; dùng cho trang Thu thập máy thu, khối `s03` và `zaloAccounts[].enabledGroups` (badge trang Nguồn).
- Danh sách 8 lớp khoá an toàn một chỗ: `LOCKDOWN_LAYERS` (`app/src/lib/ops-queries.ts`) — bên ghi `readLockdown` (`scripts/lib/ops-local.mjs`)
  phải giữ đúng thứ tự và chữ; `--mode mixed` của `ops-cloud-proto.mjs` dựng khối đủ true / false / null để chụp ảnh.

## DB local tự khởi động (chốt 2026-10-23, `_acceptance/db-tu-khoi-dong/`)

Sự cố gốc (audit L7): tối 22/10 colima khởi động lại, `one-invest-db` không có restart policy nên nằm chết
khoảng 8 giờ; sáng 23/10 policy được đặt tay. Từ vòng này policy nằm trong `db/docker-compose.yml`:
`restart: unless-stopped`.

Chuỗi tự khởi động khi máy khởi động lại:

```
đăng nhập macOS → LaunchAgent sh.brew.colima (RunAtLoad, `colima start -f`)
→ VM colima → dockerd → one-invest-db (restart: unless-stopped khai trong db/docker-compose.yml)
đăng nhập macOS → LaunchAgent com.oneinvest.colima-tu-len (RunAtLoad, chạy một lần) → gỡ tệp số tiến trình cũ khi colima không lên
```

Tác vụ colima có hai nhãn, tuỳ bản Homebrew: `sh.brew.colima` (máy thu Mac mini hôm nay) và `homebrew.mxcl.colima` (máy cũ, còn ghi trong tài liệu và
hồ sơ trước đó). Lệnh kiểm `live` nhận cả hai.

**Sự cố 17/12.** Máy sập, khởi động lại lúc 10:51 rồi chờ người đăng nhập tới 12:34 (FileVault bật). Đăng nhập xong, tác vụ colima thoát 1 ngay, và launchd
không thử lại vì plist của Homebrew chỉ cho chạy lại khi thoát 0. Nguyên nhân: Lima đọc nhầm số tiến trình cũ. Máy ảo được bật tay lúc 12:58, ngoài
launchd, nên từ đó DB chạy mà launchd không giữ colima. Lỗi này sửa ở hàng HT73, bằng tác vụ gỡ dưới đây; đoạn chờ đăng nhập thì vẫn còn.

**Tác vụ gỡ** (HT73, `scripts/colima-tu-len/chay.sh`). Sau lần máy tắt đột ngột, Lima có thể đọc số tiến trình cũ trong `ha.pid`, `vz.pid` thành «máy ảo đang chạy»
khi số ấy nay thuộc chương trình khác, rồi colima lỗi và launchd không thử lại (17/12 DB chết thêm 25 phút, `docs/research/db-khong-tu-len-1712.md`). Tác vụ chuyển các
tệp số cũ hơn giờ khởi động máy sang `~/.oneinvest/colima-tu-len/` rồi gọi lại tác vụ colima. Máy ảo đang sống thì nó chỉ chờ, không dời tệp, không gọi gì. Nó
thôi khi DB chạy liền 60 giây (thoát 0), hoặc sau 10 phút hay 5 lượt colima (thoát 1, cần người xem). Nhật ký: `~/dev/onehub-invest/pipeline/logs/colima-tu-len.log`.
Cài, gỡ (không dừng DB; cần lời của Mạnh): `bash scripts/colima-tu-len/cai.sh cai --that`, `… go --that`; thiếu `--that` thì chỉ in kế hoạch.

**DB không lên sau khi máy khởi động lại** — xem theo thứ tự:

1. Đã có người đăng nhập vào máy chưa. Chưa thì colima và tác vụ gỡ đều chưa chạy.
2. `tail -20 ~/dev/onehub-invest/pipeline/logs/colima-tu-len.log`: tác vụ còn đang thử (tối đa 10 phút) hay đã ghi `THÔI`.
3. Đã thôi mà lỗi colima là «failed to get Info … connection refused»: gỡ tay. Đây là việc khởi động lại colima nên cần lời của Mạnh, agent không tự làm.
   - `ps -axww -o pid,command | grep '[l]imactl'` phải không còn dòng nào. Còn dòng nào thì dừng, không dời tệp: dời lúc máy ảo còn sống sẽ sinh máy ảo thứ hai ghi cùng đĩa DB.
   - Chuyển cả ba tệp sang chỗ khác, không xoá: `~/.colima/_lima/colima/ha.pid`, `~/.colima/_lima/colima/vz.pid`, `~/.colima/_lima/_networks/user-v2/usernet_user-v2.pid`.
   - `launchctl kickstart gui/$(id -u)/sh.brew.colima`.

Không dùng `colima stop --force` khi đang mắc lỗi này: nó gửi lệnh giết tới đúng số ghi trong tệp, tức là giết nhầm chương trình lạ. Trước khi chủ động khởi động lại hay tắt
máy, dừng máy ảo êm bằng `colima stop` (Mạnh gõ, hoặc agent khi có lời của Mạnh) để các tệp số được dọn.

- Kiểm (chỉ đọc, chạy lúc nào cũng được): `bash scripts/check-db-autostart.sh live` — container đang chạy và policy của nó; tệp plist, `RunAtLoad` của
  LaunchAgent colima; LaunchAgent đang nạp; và launchd đang giữ colima, tức tác vụ có PID và tiến trình ấy đã sống từ 60 giây.
  - **Xanh** nghĩa là lúc chạy lệnh, launchd đang giữ colima và cấu hình còn đủ. **Không** bảo đảm lần khởi động sau DB sẽ tự lên: sáng 17/12, trước khi máy
    sập, mọi dấu đều lành. Lệnh cũng không kiểm việc chờ đăng nhập, và không thấy nhãn bị tắt bằng `launchctl disable`.
  - **Đỏ** thì mỗi mắt xích hỏng có một dòng `FAIL`. Dòng «launchd không giữ colima» kèm lần cuối tác vụ thoát ra sao: hoặc lần tự khởi động đã lỗi, hoặc tác vụ
    bị dừng sau đó. Nó không có nghĩa là DB đang chết: DB có thể vẫn chạy nhờ máy ảo bật ngoài launchd, xem dòng `one-invest-db status=`.
  - Dòng «mới chạy N giây»: chờ một phút rồi chạy lại. Lần nào cũng gặp dòng này thì launchd đang chạy lại tác vụ liên tục.
  - Trước HT7 (12/2026) lệnh chỉ tìm nhãn cũ nên luôn đỏ trên Mac mini, vài hồ sơ gọi đó là «đỏ giả đã biết». Nay hết đúng: gặp đỏ thì đọc dòng `FAIL`, đừng bỏ qua.
- **Đưa «launchd không giữ colima» về xanh.** Việc này làm DB gián đoạn, nên cần lời của Mạnh; agent chỉ báo dòng đỏ, không tự làm. Thứ tự bắt buộc:
  1. Dừng máy ảo trước: `colima stop`, chờ xong hẳn (không `--force`).
  2. Rồi cho launchd khởi động tác vụ: `launchctl kickstart gui/$(id -u)/<nhãn mà lệnh kiểm nêu>`.
  3. Hơn một phút sau, chạy lại `live`.

  Làm ngược thứ tự thì hỏng: máy ảo còn chạy, tác vụ thấy «already running» nên thoát 0, launchd chạy lại nó khoảng 10 giây một
  lần, không dứt (đã gặp 23–24/11).
- Thước còn `static`, `diff`, `mutation`, `restart` (khởi động lại dockerd trong một Docker riêng tạm, không đụng DB thật), `cleanup`, `live-selftest`.
- Triển khai sau merge: KHÔNG cần tạo lại container ngay — container đang sống đã mang `unless-stopped`
  (đặt tay 23/10). Lần `docker compose up -d` kế tiếp (`scripts/setup.sh`, `scripts/migrate-export.sh` hay
  chạy tay) thấy cấu hình đổi và tự tạo lại container theo file mới, cùng policy; DB gián đoạn vài giây.
  (Sửa 29/10: câu cũ ghi «dữ liệu nằm trong volume `oneinvest_pgdata` nên không mất» là SAI — volume ấy gắn sai
  chỗ và rỗng, dữ liệu nằm trong lớp ghi container. Xem mục «DB local trong volume» ngay dưới.)
- Giới hạn:
  - Cần đăng nhập macOS: LaunchAgent chỉ chạy trong phiên người dùng, máy khởi động lại mà chưa ai đăng
    nhập thì colima và DB chưa lên.
  - `docker stop one-invest-db` có chủ đích thì container KHÔNG tự bật lại sau lần Docker khởi động kế
    tiếp — đúng nghĩa `unless-stopped`; bật lại bằng `docker start one-invest-db`.
  - Bằng chứng «Docker khởi động lại → DB lên lại» đo trên Docker riêng tạm; chưa diễn tập trên colima của
    máy. Diễn tập bằng `cai.sh dien-tap --that --day <dãy>` (DB ngừng một lần, script tự soát điều kiện), chỉ khi Mạnh đã cho
    khung giờ; agent không tự khởi động lại colima hay Docker của máy. Diễn tập xong chạy lại lệnh `live`.

## DB local trong volume `onehub_pgdata` (2026-10-29, `_acceptance/db-vao-volume/`)

Ảnh kartoza để dữ liệu ở `/var/lib/postgresql/<major>/main`; compose trước 29/10 gắn volume ở
`/var/lib/postgresql/data` nên volume rỗng và ~3,7 GB nằm trong lớp ghi container. Compose mới gắn volume có tên
`onehub_pgdata` ở `/var/lib/postgresql`, project `onehub-db`. Sổ tay đầy đủ (sao lưu, khôi phục, chuyển, lùi, tar
lạnh, hạn giữ bản lùi): `docs/ops/db-volume.md`.

- Kiểm (chỉ đọc): `bash scripts/db-volume-check.sh live` — `data_directory` nằm dưới mount volume `onehub_pgdata`, bản
  lùi `one-invest-db-cu-*` đang dừng.
- Sao lưu: `bash scripts/db-sao-luu.sh` → `$HOME/onehub-backups/db/<UTC>/` (chỉ đĩa máy này — có tầng A).
- Trong 7 ngày giữ bản lùi: không chạy `docker compose` từ checkout/worktree còn compose cũ (project `db`) — nó có thể
  xoá bản lùi.

## Kiểm đường lùi của một lượt áp DB (2026-12-23, `_acceptance/kiem-duong-lui-khong-bao-trung-oan/`, HT81)

Chụp dấu vân tay trước khi áp, chụp lại sau khi lùi, rồi so. Khai đúng các bảng mà lượt áp chạm; script chỉ đọc.

```bash
mkdir -p ~/onehub-backups/db
bash scripts/dau-van-tay-db.sh oneinvest units stacks field_assertions:bo=retracted_at,retract_reason > ~/onehub-backups/db/van-tay-truoc.txt
bash scripts/dau-van-tay-db.sh oneinvest units stacks field_assertions:bo=retracted_at,retract_reason | diff ~/onehub-backups/db/van-tay-truoc.txt -
```

- `diff` không in gì là DB đã về chỗ cũ. In dòng `HONG …` là lượt chụp hỏng, không phải DB lệch: đọc lỗi ở stderr rồi chạy lại.
- `:bo=cột,cột` bỏ các cột mà đường lùi được phép để khác. `--co-the-vang=<bảng>` cho bảng có thể chưa có; bảng khác mà vắng là hỏng.
- Đừng chép hay chạy bốn bản `dau-van-tay.sh` cũ trong `_acceptance/`: khi một bảng dài quá 1 GiB chữ (nay là `field_assertions`), chúng in
  dòng trống mà vẫn thoát 0, nên trước và sau so ra trùng dù DB đã khác. Bản lưu làm bằng script cũ không so được với script này.

## DB chỉ nghe nội bộ + tham số Postgres (2026-11-24, `_acceptance/db-chi-nghe-noi-bo-va-chinh-postgres/`, HT8)

- **Chỉ nghe 127.0.0.1:5433.** `db/docker-compose.yml` khai `"127.0.0.1:5433:5432"`. Trước đó khai trần `"5433:5432"` và bộ
  chuyển cổng ssh của colima nghe `*:5433` — máy khác trong LAN nối được DB bằng mật khẩu mặc định, mà DB có hồ sơ user app
  (tầng A; audit máy thu 24/11 A1). Đo 24/11: colima tôn trọng IP khai trong `ports:` (khai 127.0.0.1 → IP LAN bị từ chối).
  Bên nối trên máy (`localhost:5433`), sao lưu/khôi phục (`--network container:`), `docker exec` không đổi. Cần nối từ máy
  khác thì dùng đường hầm: `ssh -L 5433:127.0.0.1:5433 <máy thu>`.
- **Tham số** (audit A8, VM colima 32 GB): `SHARED_BUFFERS: 8GB`, `WORK_MEM: 64MB`, `MAINTENANCE_WORK_MEM: 1GB`,
  `EXTRA_CONF: "effective_cache_size = 20GB"`, `shm_size: 1gb`. Đi **biến môi trường** của ảnh kartoza — ảnh ghi chúng ra
  `postgis.conf`/`extra.conf` lúc khởi động; ảnh KHÔNG nhận `command: -c …` (entrypoint bọc `gosu` sai). `shm_size` vì truy
  vấn song song cấp vùng nhớ chung ở `/dev/shm` (mặc định Docker 64 MB).
- **Đổi tham số = tạo lại container:** `docker compose -f db/docker-compose.yml up -d --force-recreate --wait --wait-timeout 240 db` (DB dừng ~10 giây; `--wait` chờ healthcheck xanh rồi mới trả về).
  `docker restart` KHÔNG sinh lại cấu hình (tệp khoá cấu hình ở lớp container). Đây là khởi động lại dịch vụ nền: cần lời riêng
  của Mạnh, theo `ap-may-thu.md` của hồ sơ; agent không tự chạy. Lưu ý: `scripts/setup.sh`, `scripts/migrate-export.sh`,
  `pipeline/import.sh` có `docker compose up -d` — chạy tay chúng sau khi compose đổi cũng là tạo lại container.
- **Kiểm (chỉ đọc):** `bash scripts/check-db-noi-bo.sh live` — Mac chỉ nghe `127.0.0.1:5433`, nối IP LAN bị từ chối, client
  `pg` nối `localhost` được, `SHOW` bốn tham số bằng compose, `/dev/shm` 1.0G.

## Transform S03/S05 và migration enrich (chốt 2026-10-23, `_acceptance/enrich-hau-ky/`)

- Từ vòng enrich-hau-ky, `transform-zalo.mjs` / `transform-fb.mjs` KHÔNG còn `DELETE FROM sale_offers`
  toàn nguồn: ghi qua `pipeline/lib/write-offers.mjs` (upsert + hàm SQL `reconcile_stale_offers`).
  Code này dừng có tên («chưa áp migration 039») trên DB chưa có hàm đó, và từ chối lượt nạp rỗng.
- **Thứ tự triển khai sau merge**: áp `036_revert_enrichment.sql` rồi `039_enrichment_proposals_retain.sql`
  lên DB local :5433 TRƯỚC lượt `zalo-import-daily.sh` / `apify-facebook-daily.sh` kế tiếp. Không lên
  cloud (bảng đề xuất, `ops_audit`, `review_queue` không thuộc `FILL`).
- Khoá ngoại `enrichment_proposals.offer_id` là RESTRICT: script nào xoá `sale_offers` còn đề xuất mà
  không qua `reconcile_stale_offers` sẽ lỗi 23503 — đúng thiết kế, đừng đổi lại CASCADE.
- Hoàn tác một giá trị enrich đã áp: `cd agent && npx tsx scripts/enrich-revert.ts --ids <id,…> --actor
  hitl:<tên> --reason "<lý do>" [--dry]` (chỉ người; ghi `ops_audit enrich:revert`).
- Đề xuất của tin biến mất hẳn được chụp ở `ops_audit` action `enrich:retire` (không có đoạn tin, không
  thông tin người bán); khôi phục khi tin quay lại: `INSERT INTO enrichment_proposals SELECT * FROM
  jsonb_populate_recordset(NULL::enrichment_proposals, <detail->'proposals'>)`.

## Phát biểu + phân xử năm cột phân loại (PL15, `_acceptance/phat-bieu-va-phan-xu/`, migration 045)

- Năm cột `property_type`, `bedrooms`, `bathrooms`, `street_raw`, `block_raw` của tin chỉ do hàm SQL `resolve_offer_fields`
  dựng từ bảng phát biểu chỉ-thêm `field_assertions` (kèm `field_provenance`). Transform S03/S05/S06, `apply_enrichment`,
  `revert_enrichment` ghi phát biểu rồi gọi phân xử; không đường nào ghi thẳng năm cột (bộ quét
  `pipeline/lib/scan-canonical-write.mjs`, cả hàm sống trong DB).
- **Cổng «chưa cắt chuyển»**: khi `ops_audit` chưa có dòng `phat-bieu:cat-chuyen`, phân xử — và mọi transform tin rao,
  lệnh enrich, nút duyệt thẻ enrich — dừng với thông điệp «phân xử: chưa cắt chuyển». Job đỏ có tên, không mất ô.
- **Cửa sổ áp** (giám sát 27/10): áp 045 lên :5433 chỉ trong cửa sổ yên — ngoài job đêm và ngoài lượt sync-cloud — và
  báo giám sát trước. Đo trên bản chép (27/10): áp 045 tổng 23 ms (câu lâu nhất 3 ms) giữ AccessExclusive trên bảng tin;
  rủi ro là lệnh DDL phải CHỜ lượt đọc dài (sync-cloud đọc vài phút) và trong lúc chờ chặn mọi lượt đọc mới — áp bằng
  `psql -1 -v ON_ERROR_STOP=1` kèm `SET lock_timeout = '5s'` (hết hạn thì thử lại sau, không chờ). Cắt chuyển thật đo
  4,5 giây trong một giao dịch (50.278 phát biểu legacy), chỉ khoá dòng.
- **Thứ tự triển khai sau merge** (DB local :5433): `git pull` checkout chính → áp `045_phat_bieu_va_phan_xu.sql` (nếu
  chưa áp) → `node pipeline/vocab.mjs --check-db` (khớp sổ) → `node pipeline/phat-bieu-cat-chuyen.mjs --thu` (xem bảng trước/sau, 0 lệch) → `node
  pipeline/phat-bieu-cat-chuyen.mjs` (thật, COMMIT khi 0 lệch) → rồi mới tới lượt nạp đêm kế. Mạnh chọn giữ giá trị cũ
  thành phát biểu `legacy` (PL15 Hỏi-2, 26/10).
- Không lên cloud: `field_assertions` không thuộc `FILL`, `field_provenance` không thuộc `CLOUD_ALLOW` — cloud không đổi lược
  đồ ở vòng này.
- Thước: `node pipeline/scripts/dung-lai-canonical.mjs` (xoá năm cột rồi dựng lại, giao dịch ROLLBACK) và `--nguon-goc`.

## Danh bạ vật thể toà · trục · căn trên máy thu (2026-11-08, `_acceptance/dung-danh-ba-may-thu/`, DB1b)

- **Lệnh:** `node pipeline/danh-ba-vat-the.mjs` (dựng toà · trục · căn từ danh mục S08 đã nối khu). Ghi DB máy thu
  `oneinvest` chỉ khi có `--db-that`; lần dựng đầu (máy thu chưa có toà) còn phải có `--sao-luu <tệp pg_dump không rỗng>`
  làm trước — thiếu thì lệnh thoát 2, không ghi. DB thử `oneinvest_<việc>` ghi không cần cờ.
- **Không có đường ghi ra ngoài máy:** đích là máy chủ khác (đám mây, máy khác, kể cả URL `localhost` mang `?host=` hay
  `PGHOST` trỏ đi chỗ khác) luôn bị từ chối, có cờ hay không. Đây là rào an toàn của lệnh ghi: dữ liệu lên cloud chỉ đi
  qua đường đồng bộ có kiểm (`sync-cloud`).
- **Chạy đêm:** bước `danh-ba-vat-the` nằm trong `pipeline/refresh-bait-gap.mjs` (job `zalo-import` 00:00, `chotot`
  05:30 và 14:00, `apify-facebook`), chạy SAU bait gap + danh bạ Người trong giao dịch riêng. Nó chỉ giữ tươi các khu đã
  có toà (khu, hoặc cha của phân khu), không bao giờ dựng lần đầu hay lan sang khu mới, không ghi chủ đầu tư. Chưa áp 082
  → «danh-ba-vat-the: bỏ qua — DB chưa áp 082»; chưa có toà → «… bỏ qua — chưa dựng lần đầu». Bước hỏng → job đỏ, stderr
  `danh-ba-vat-the: …`, danh bạ Người của lượt đó vẫn đã commit.
- **Cloud:** ở bản này ba bảng `buildings`, `stacks`, `units` chưa đồng bộ lên cloud — đó là phạm vi của vòng DB1b, không
  phải luật (Mạnh 08/11 mở thông tin dự án khỏi luật nội bộ; văn bản sửa ở hàng DA0).
- **Đo sau lần dựng đầu:** `node --test --test-concurrency=1 pipeline/scripts/danh-ba-vat-the-that.itest.mjs` — ca
  `DBM-AC-8` so số toà, trục, căn từng khu giữa máy thu và bản chép chỉ đọc; chạy lại `--db-that` phải ra `khoa_moi` 0.

## Trần chung tiền model (2026-12-24, `_acceptance/tran-chung-tien-model/`, HT87, migration 183)

Mọi lời gọi model trả tiền của kho đi qua một lớp trần: 20 USD mỗi ngày, 500 USD mỗi tháng, giờ Việt Nam (ROADMAP §3 mục 82).

- **Số trần và nhóm việc:** `agent/config/tran-chung.json`. Đọc bài lần một dùng được trọn trần ngày; việc khác chừa cho nó 10 USD; đọc lần hai
  dừng trước tiên.
- **Sổ tiền:** bảng `ai_spend` trên DB máy thu, mỗi lần gửi một dòng: giữ mức cao nhất trước khi gửi, chốt bằng tiền thật sau khi có trả lời. Lời
  hỏng mà không biết tiền thì giữ nguyên mức cao nhất. Chỉ máy thu, không lên cloud.
- **Mã thoát khi dừng vì trần:** 3 ở đọc gộp, gom tin; 4 ở các lệnh khác, gồm chấm bóng. Mã 7 là không xét được trần (mất DB, thiếu migration 183, model
  chưa có giá, hay không phải máy thu): không lời nào được gửi.
- **Xem tiền:** `/ops/ai-calls`, hai số ở đầu trang. Cảnh báo ở 80% và khi có lời bị từ chối: `docs/ops/canh-bao-day.md`, mục «Tiền model».
- **Đổi giá model:** sửa giá ở `agent/config/`, rồi `cd agent && node --import tsx scripts/dong-bo-gia.ts` (xem lệch), thêm `--ghi` để ghi bảng
  `ai_model_prices`. Tới lúc ghi, lớp trần tính theo giá cao hơn và in `JOB WARN [tran-chung] gia-lech`.
- **Chạy ở máy khác máy thu:** không gọi được nhà cung cấp thật. Lượt lấy mẫu ghi sổ vào DB riêng thì trỏ `AI_SPEND_DATABASE_URL` về DB máy thu.

## Job đêm báo lỗi thật (chốt 2026-10-23, `_acceptance/job-bao-loi-that/`, hàng AU3)

Đêm 22→23/10 DB local sập ~8 giờ mà `launchctl` ghi mọi job «last exit 0». Từng bước xử lý (`pipeline/*.mjs`)
vốn đã thoát 1 khi không tới DB; lỗ ở tệp chạy job không `set -e`: bước giữa hỏng, bước cuối lành (DB lên lại
giữa chuỗi) thì launchd thấy 0.

| Job launchd | Khi một bước DB hỏng | Ghi chú |
|---|---|---|
| `com.oneinvest.chotot` (`scripts/chotot-daily.sh`) | thoát ≠ 0 (mã của bước hỏng đầu) | đoạn transform chạy đủ các bước như cũ rồi mới thoát |
| `com.oneinvest.apify-facebook` (`scripts/apify-facebook-daily.sh`) | thoát ≠ 0 (mã của bước hỏng đầu) | như trên |
| `com.oneinvest.zalo-import` (`scripts/zalo-import-daily.sh`) | thoát ≠ 0 (mã của bước hỏng đầu) | `transform-zalo` + `refresh-bait-gap` bọc `job_run` (hồ sơ `transform-zalo-boc-job-run`); đoạn nạp làn ZCode giữ nguyên |
| lượt nạp nhanh S03 (`scripts/zalo-import-daily.sh --luot-nhanh`, plist `com.oneinvest.s03-nap-15phut`, 15′ trong 7–22h) | thoát ≠ 0 (mã của bước hỏng đầu); bỏ 8 lượt liền vì khoá → thoát 75 | ba bước transform chờ khoá DB tối đa `S03_NHANH_LOCK_TIMEOUT` (10s) qua `PGOPTIONS`; đụng khoá → dòng `BỎ LƯỢT [zalo-import-daily] bước <bước>: đụng khoá` (giao dịch lùi trọn, lượt sau làm), sổ đếm `pipeline/logs/zalo-import-bo-luot.state`, lượt thứ 8 liền `JOB FAIL [zalo-import-daily] đụng khoá 8 lượt liền` (hồ sơ `s03-len-nhanh-nac-1`). Khi công tắc `s03:lan-nhanh` bật (PL22): nhịp 5′ sau khi đổi lịch nên 8 lượt là khoảng 40 phút, chờ khoá DB 45s, ba bước ảnh, giá mồi, hạng giá sang nhịp 15 phút S03, thêm bước `day-rieng` |
| nhịp 15 phút S03 (`scripts/s03-nhip-15.sh`; PL22, plist chưa cài, chờ lời riêng của Mạnh) | thoát ≠ 0 (mã của bước hỏng đầu); công tắc `s03:lan-nhanh` tắt thì thoát 0 không làm gì | ảnh → giá mồi → hạng giá, ba bước lượt nạp nhanh bỏ ra khi công tắc ở `nap` hay `day`; không giữ khoá của lượt nạp. Xem, bật, tắt: `node pipeline/lan-nhanh-s03.mjs xem\|bat\|tat`; cách lùi ở `_acceptance/duong-theo-tung-tin/ap.md` |
| job đo mỗi giờ (`scripts/cloud-sync-do.sh`; plist chờ ZCode) | thoát ≠ 0 (mã của bước hỏng đầu) | bảy bước đo của cloud-sync (trang-thai-chao → do-lam-giau, cùng thứ tự); khoá `pipeline/logs/cloud-sync-do.lock`; dấu `pipeline/logs/cloud-sync-do.last` chỉ ghi khi chạy trọn. `cloud-sync.sh` thấy dấu dưới 2 giờ thì in `bước đo: job giờ chạy lúc …` và bỏ bảy bước; dấu vắng/cũ thì tự chạy chúng dưới cùng khoá (hồ sơ `s03-len-nhanh-nac-1`) |
| `com.oneinvest.airdna-daily` (`scripts/airdna-daily.sh`) | thoát ≠ 0, dừng tại bước hỏng | `set -euo pipefail` từ trước |
| `com.oneinvest.collector` (→ `pipeline/finalize-hanoi.sh`) | thoát ≠ 0, dừng tại bước hỏng | `set -euo pipefail` từ trước |
| `com.oneinvest.cloud-sync` (`scripts/cloud-sync.sh`) | thoát ≠ 0 (mã của bước hỏng đầu) | bốn bước luôn chạy hết: `ha-bung-het-han` (máy hạ chế độ thu Bùng quá hạn → Duy trì, ghi `ops_audit`, hồ sơ `che-do-thu-tren-ops`) → `sync-cloud` → `refresh-data-flow` (`pipeline/refresh-data-flow.mjs` chạy `pipeline/sql/600_data_flow.sql`, làm tươi `data_flow_snapshot` — DF1; hỏng thì khối `dataFlow` cũ dần) → `push-ops-facts` (nhịp tim `/ops`, vẫn chạy khi bước trước hỏng — AU13) |

- **Tìm nguyên nhân trong log:** chotot/apify/cloud-sync in một dòng `JOB FAIL [<job>] bước <bước> mã <n>` ra stderr
  cho mỗi bước hỏng (`grep 'JOB FAIL' pipeline/logs/chotot.log`; cloud-sync: `JOB FAIL [cloud-sync] bước sync-cloud mã 1`
  hoặc `… bước push-ops-facts …` — `grep 'JOB FAIL' pipeline/logs/cloud-sync.log`; zalo-import: `JOB FAIL [zalo-import-daily]
  bước transform-zalo mã 1` — `grep 'JOB FAIL' pipeline/logs/zalo-import.log`). Bộ chạy bước:
  `scripts/lib/job-step.sh` (`job_run` — chạy tiếp, giữ mã hỏng đầu tiên).
- **Thước «Đồng bộ cloud» (HT27 `cloud-sync-hong-phai-bao`):** `check-freshness` xem các lượt bước `sync-cloud` gần nhất trong
  `pipeline/logs/cloud-sync.log` (dòng `sync bắt đầu` và `JOB STEP [cloud-sync] bước sync-cloud mã <n> giây <s>`; lượt mất dòng kết
  tính là hỏng). 2 lượt gần nhất đều hỏng thì đỏ tới khi có một lượt tốt; một lượt 60′ chưa có dòng kết cũng đỏ. Đỏ thì thoát 1, dòng
  `⚠️ Đồng bộ cloud: hỏng — …` vào stderr và tin WEBHOOK. Đổi số lượt bằng `CLOUD_SYNC_HONG_N`, mức chờ bằng `CLOUD_SYNC_HONG_PHUT`,
  đổi tệp bằng `CLOUD_SYNC_LOG`; `check-freshness --chi-cloud-sync` chỉ chạy thước này, không nối DB (audit-all B2 gọi nó). Chưa có
  job nào chạy lệnh theo lịch: báo đẩy là hàng VH18.
- **Đồng bộ tăng dần (HT85 `bat-lai-dong-bo-tang-dan`):** kiểu lượt do hai dòng trong `~/.oneinvest/cloud.env` quyết (`CLOUD_SYNC_KIEU`,
  `CLOUD_SYNC_TRAN_GIAY`); chỉ đổi bằng `node scripts/cloud-sync-kieu.mjs bat|tat`, bật cần lời riêng của Mạnh (`_acceptance/bat-lai-dong-bo-tang-dan/ap.md`).
  `… xem` in kiểu đặt, trần, sổ, bảng đang bị chặn, lượt gần nhất. Khi bật, lượt vẫn tự chép trọn khi: sau 03:00 mỗi ngày, đổi quá 200.000 dòng,
  số dòng cloud hay mã lượt khác sổ, lượt trước hỏng ngoài pha gửi, ba lượt liền gửi hỏng, `… ep-tron`. Lý do nằm trong ngoặc ở dòng `kiểu lượt: tron (…)`.
- **Khoá chung hai đường lên cloud (PL22):** lượt đồng bộ thường và lượt đẩy riêng tin S03 giữ chung khoá tư vấn `dong-bo-cloud` ở máy thu, từ trước lúc đọc tới sau khi
  ghi sổ. Lượt thường chờ tối đa 180 giây rồi dừng, `SYNC FAIL [khoa]`, chưa gửi gì, tính là một lượt hỏng; lượt đẩy riêng không chờ mà nhường. Một lượt `[khoa]` lẻ
  thì lượt kế tự lo. Hai lượt liền: xem lượt đồng bộ hay lượt `lan-nhanh-s03.mjs day` nào còn chạy (`ps`), tiến trình ấy hết là khoá tự nhả.
- **Chặn xoá quá nửa (HT85), ở MỌI kiểu lượt:** máy thu mất quá nửa số khoá của một bảng so với sổ thì cả lượt dừng trước khi gửi, `SYNC FAIL [shrink]` kèm
  một dòng `CHẶN XOÁ <bảng>` có sẵn lệnh mở; cloud giữ bản trước ở mọi bảng. Mất do lỗi thì sửa máy thu; mất đúng ý thì chạy lệnh `mo-chan` nhật ký in
  (đúng bảng, đủ số khoá, có lý do; một lần, hạn 24 giờ, ghi `ops_audit`).
- **Còn nuốt lỗi, đang chờ:**
  - Đoạn **nạp** của `chotot-daily.sh` (`import-chotot` không kiểm mã) và `apify-facebook-daily.sh`
    (`import-airbnb … || true`, state vẫn nhảy qua snapshot hỏng) — làn ZCode, yêu cầu `P3-1` của đợt
    `dot0-cam-mau`. Bản vá cùng loại cho `zalo-import-daily.sh` (P1.5) nằm trên nhánh `zcode/audit-p1-resilience`.
- **Đã vá (P3-3, AU13 `cloud-sync-bao-loi-that`, 24/10):** `cloud-sync.sh` trước đây thoát 0 khi DB chập chờn
  (`sync-cloud` hỏng, `push-ops-facts` lành). `push-ops-facts.mjs` nay nối DB theo `DATABASE_URL`, vắng biến (như plist
  hiện nay) thì dùng chuỗi kết nối cũ tới `localhost:5433`.
- **Cảnh báo khi DB sập** không đến từ job: đó là lớp L5b của `scripts/zalo-watchdog.sh` (ZC3, làn ZCode, nhánh
  `zcode/audit-p1-resilience`, chờ Mạnh ký). Job chỉ nói thật bằng mã thoát.
- **Kiểm:** `node --test scripts/job-exit.test.mjs` — không tắt DB chung; tệp chạy job chạy trong cây tạm với
  `node`/`docker` giả, bước thật chạy trong hộp cát (`scripts/lib/job-exit-sandbox.mjs`) chặn mọi kết nối trừ một
  cổng canh (11 bước, gồm `push-ops-facts`). Không còn ca `todo` — hai ca `P3-3` đã thành ca thật ở AU13.

## Bộ tra hồ sơ người bán S03 (`_acceptance/link-nguoi-ban-s03/`, migration 080)

Người bán S03 không để lại số vẫn liên hệ được qua username công khai trên kênh chat (CONTEXT «Username người bán»). Bộ tra chạy
**trong gateway đang nối**, chỉ đọc, có trần, tự dừng khi kênh phản ứng. Mạnh chọn 06/11: «Qua gateway, gộp album» — cài cùng lần
khởi động lại của `ma-album-s03`, không có lần khởi động lại riêng.

**Một phiên, cấm đăng nhập thứ hai.** Bộ tra chỉ lấy API của bộ nghe tin đang nối; không có bộ nghe tin thì đặt tệp chặn
`khong-co-phien` và không gọi gì. Không đi qua hàm bọc tự tạo client hay tự đăng nhập lại bằng cookie đã lưu, không `login`,
`loginQR`, không tạo client, không ghi tệp phiên — kể cả để thử. Lời gọi API mới duy nhất là `getUserInfo`; không gửi tin, thả cảm
xúc, gõ phím, đã xem, kết bạn, đọc danh bạ hay `requestOldMessages`; không mở cổng mạng. Mỗi hồ sơ trả về chỉ giữ `userId` và
`username`, mọi trường khác (SĐT, tên, ảnh, ngày sinh) bỏ ngay khi nhận.

**Trần** (hằng `TRAN` của bộ tra, sàn hợp đồng AC-1 — trần bảo thủ tự đặt, chưa có nguồn ngoài):

| Trần | Giá trị |
|---|---|
| Mã mỗi lời gọi | ≤ 20 |
| Cách lời trước | ≥ 60 giây, mốc ghi ra đĩa nên đúng cả qua lần khởi động lại bộ nghe tin |
| Lời mỗi ngày | ≤ 30 |
| Khung giờ | 01:00–05:00 giờ VN |
| Hết giờ một lời | 15 giây — dừng cả lượt, kết quả về muộn bị bỏ |
| Lượt thử | đúng 1 lời: ≤ 20 mã + 2 mã đối chứng, có dấu đã thử |

**Thư mục việc** `S03_LOOKUP_DIR` (env của gateway; bỏ trống = bộ tra tắt). Nằm ngoài `~/.openclaw` và ngoài `snapshots/`:
`yeu-cau.json` (`{mas, doi_chung}`), `yeu-cau.da-xu.json` (tệp đã xử, lượt lớn), `chan.txt` (tệp chặn: một mã lý do, không chép
thông điệp thô), `da-thu.txt` (dấu đã thử), `luot-lon.txt` (điều khiển lượt lớn), `moc-60s.txt`, `dem-<ngày>.txt`,
`spool-ho-so.jsonl` (kết quả chờ khi collector không nhận).

**Đường dữ liệu.** Bộ tra → collector `POST /s03-ho-so` → snapshot S03 riêng nguồn `s03-ho-so`, kind `ho-so` (ghi mới, không sửa;
mỗi dòng: mã tài khoản, username hoặc rỗng, loại, thời điểm lấy — DATA-CONTRACT) → bộ nạp → `stg_s03_ho_so` (080; thiếu 080 thì bộ
nạp in `CHUA-AP-080`, không đánh dấu snapshot hồ sơ đã nạp) → bước đêm `buocDem` của `refresh-bait-gap.mjs` gọi `ghiLienLacHoSo`
(`pipeline/lib/lien-lac-ho-so.mjs`) → liên lạc `chat_profile`, luật `s03_ho_so_theo_tai_khoan`, lớp `fact`, phương pháp
`source_field` trong `party_contacts`. Đọc dòng mới nhất mỗi mã (`stg_s03_ho_so_moi_nhat`); username đổi thì rút liên lạc cũ lý do
`doi-username`, lần tra mới ra `khong-username` hay `khong-tim-thay` thì rút lý do `bo-username`; `khong-ro` không đổi gì. Bước này
không thêm bí danh, không gộp Người, không đụng liên lạc `sdt` hay `sale_offers`. **Không lên cloud**: `stg_s03_ho_so` và
`party_contacts` chỉ ở máy thu; hiện link là hồ sơ sau.

**Bốn loại kết quả mỗi mã:** `co-username` · `khong-username` · `khong-ro` (nhóm hồ sơ không đổi, không có username) ·
`khong-tim-thay`.

**Lượt thử** (sau khởi động lại 30 phút ổn theo lệnh phán lùi, không cùng phút khởi động lại):
1. `node pipeline/lap-yeu-cau-ho-so.mjs` — chỉ đếm, không ghi; đọc số «đủ điều kiện».
2. `node pipeline/lap-yeu-cau-ho-so.mjs --out "$S03_LOOKUP_DIR/yeu-cau.json"` — 20 mã người bán có từ 3 tin, mọi tin không có số,
   Người không có liên lạc hay bí danh SĐT (kể cả Người theo SĐT đã nối), chưa tra trong 30 ngày (tính cả snapshot hồ sơ chưa nạp);
   cộng 2 mã đối chứng là người đã gửi tin trong 24 giờ. Lệnh in số đếm, không in mã.
3. Lời gọi chạy ở nhịp kế trong khung 01:00–05:00. Canh 30 phút: dòng đóng bộ nghe tin, PID gateway, số `post 202`.
4. Đọc kết quả: chỉ số đếm bốn loại + kết quả hai mã đối chứng. Đối chứng phải tìm thấy hồ sơ với đúng `userId` đã gửi; ra
   `khong-tim-thay` hay `userId` khác thì bộ tra đặt `khac-khong-gian-ma` — mã tài khoản trong stg không cùng không gian mã của
   hàm tra, dừng hẳn.
5. Báo số đếm cho Mạnh. **Lượt lớn chỉ Mạnh bật** bằng giá trị người đặt trong `luot-lon.txt` (không có mặc định); lượt lớn vẫn giữ
   mọi trần trên, mỗi tệp yêu cầu xử một lần (đổi tên `yeu-cau.da-xu.json`).

**Tệp chặn** (`chan.txt` còn đó thì 0 lời gọi tới khi người xoá):

| Mã | Nghĩa | Xử |
|---|---|---|
| `khong-co-phien` | không có bộ nghe tin đang nối | kiểm gateway (watchdog), không đăng nhập thêm; xoá tệp khi bộ nghe tin nối lại |
| `http-401`, `http-429`, `rate-limit`, `loi-may-chu`, `loi-la` | kênh từ chối hay lỗi — dừng sau đúng lời gây lỗi, không thử lại | báo Mạnh; không xoá trong ngày |
| `het-15s` | lời không trả trong 15 giây | báo Mạnh; xem log gateway quanh giờ gọi |
| `listener-dong-sau-goi` | bộ nghe tin đóng, lỗi hay bộ canh báo trong 30 phút sau một lời — bộ tra in `dung-goi-Manh` | **dừng gọi, báo Mạnh**; không xếp vào dạng 26/10; chỉ Mạnh quyết gọi lại |
| `khac-khong-gian-ma` | mã đối chứng không tìm thấy hay `userId` lệch | dừng hẳn; cần hồ sơ riêng về không gian mã |
| `sai-khuon-yeu-cau` | tệp yêu cầu rỗng, sai khuôn, mã không toàn chữ số | lập lại tệp bằng `lap-yeu-cau-ho-so.mjs`, rồi xoá tệp chặn |

**Tắt bộ tra không cần khởi động lại:** xoá `yeu-cau.json` hoặc đặt `chan.txt` (bộ tra kiểm hai tệp ngay trước mỗi lời). Lùi mã bộ tra
đi cùng phạm vi lùi extension của mã album. Bộ tra dừng vì lỗi không đóng hay khởi động lại bộ nghe tin; handler vẫn nhận tin.

**Giá nếu kênh khoá phiên:** mất thu S03 tới khi Mạnh quét QR lại; dữ liệu đã thu không mất. Lượt thử một lời ở giờ im giảm xác
suất, không đưa về 0.

**Chưa đo:** tỉ lệ người bán có username; `sender_id` lưu ở stg có cùng không gian mã của hàm tra không (lượt thử đo bằng 2 mã đối
chứng); kênh có coi lời tra hồ sơ người lạ là bất thường không; trần an toàn thật của kênh (60 giây, 30 lời/ngày, khung 01:00–05:00
là trần bảo thủ tự đặt).
