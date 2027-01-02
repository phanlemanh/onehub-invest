# Runbook — cài hook `oneinvest-zalo-pipe` vào OpenClaw

Chuẩn hoá từ lần triển khai PL4 Kev-nhãn (lời giao `claudedp-2310-10`, 24/10/2026). Đọc
`docs/ops/runtime-map.md` trước. An toàn Zalo (luật 8 của `AGENTS.md`) thắng mọi bước dưới đây.

## Khi nào được cài

- Chỉ khi bản hook đã **merge vào `main`** VÀ có **lời GIAO triển khai riêng** của điều phối liên làn
  (merge ≠ đang chạy). Không tự cài vì «thấy main đã có bản mới».
- **Restart gateway** `ai.openclaw.gateway` chỉ khi lời giao triển khai ghi rõ «được restart» (Mạnh duyệt).
  Gateway KHÔNG tự nạp lại hook khi tệp đổi — không có restart thì bản mới chưa chạy. Lời giao không ghi
  thì làm tới bước chép tệp, rồi `HỎI claudedp --chan`.
- Chỉ đụng `~/.openclaw/hooks/oneinvest-zalo-pipe/`. Không sửa `openclaw.json`, `requireMention`,
  `bindings`, extension `zalouser`; không đụng collector :9210 (có lời giao riêng).

## Trước khi cài (ghi từng số vào XONG)

1. Checkout chính `~/dev/onehub-invest` đứng ở `main` ≥ sha của lời giao.
2. `diff` bản repo `collector/openclaw/handler.js` với bản đang cài: chỉ khác đúng phần của lời giao.
3. Watchdog chạy tay: `ok`.
4. `~/Library/Logs/openclaw/gateway.log` 60 phút gần nhất: 0 dòng `auto-reply/agent-turn-timing`.
5. Không có turn hay phiên agent dở — khi restart, restart-recovery sẽ chạy tiếp turn dở (runtime-map).
   Có thì DỪNG, `KẸT`, không restart.

## Cài

1. Sao lưu: `handler.js` → `handler.js.bak-<YYYYMMDD>` (cùng thư mục; giữ cả `HOOK.md` nếu đổi).
2. Chép `handler.js` (+ `HOOK.md`) từ checkout chính vào thư mục hook; `node --check handler.js`.
3. Nếu lời giao cho restart: `launchctl bootout` + `bootstrap` gateway **đúng một lần**, ghi giờ.

## Kiểm hai phía (ngay sau + ít nhất 2 lượt watchdog 5′)

- Watchdog: `ok … 0 turn mới`, không dòng mới trong alert log; `gateway.log`: 0 agent-turn sau restart.
- Log hook `~/.openclaw/logs/oneinvest-zalo-pipe.log`: dòng gửi đúng khuôn `post 202 {…"accepted":N…}`
  (Ops và `audit-all.sh` đọc đúng chuỗi ` post 202`), không còn dòng lỗi mới.
- 1 giờ sau: số `post 202`/giờ so với trước khi cài (PL4: ~23/giờ → ~150/giờ).

## Sự cố và hoàn tác

- Bất kỳ agent-turn nào sau restart: watchdog tự KILL gateway. `KẸT` ngay trên kênh, KHÔNG bật lại gateway.
- Hoàn tác: chép `handler.js.bak-<YYYYMMDD>` đè lại, restart một lần (nếu lời giao đã cho restart), kiểm
  như trên.
- Ghi chú: watchdog L1 grep bản hook TRONG REPO (`collector/openclaw/handler.js`), không grep bản đã cài —
  bước 2 «trước khi cài» là chỗ đối chiếu hai bản.

## Mã album (`_acceptance/ma-album-s03/`, 06/11)

Lần cài này đổi CẢ extension kênh S03 lẫn handler — ngoại lệ có tên của dòng «không sửa extension» ở trên, chỉ trong
lời giao triển khai của hồ sơ này. Thứ tự đầy đủ, điều kiện lùi và người canh: `docs/ops/runtime-map.md` mục
«Mã album S03». Tin tới theo kết nối dài, không theo nhịp đều, nên bước khởi động lại phải nằm trong khung 2–4 giờ.

Sáu bước, đúng thứ tự này: thử bộ chiếu → build → sao lưu → **tiền kiểm** → **cài** → khởi động lại. Bước 1–4 thêm vào năm bước
«Trước khi cài» ở trên:

1. Đã nâng runtime OpenClaw kể từ lần chạy trước? Chạy lại phép thử bộ chiếu
   `node --test collector/openclaw/tests/ma-album/mapper-runtime.test.mjs`. Đỏ thì DỪNG: mục `media` mang khoá album
   không còn tới handler.
   **Có tệp vá thứ hai từ VHZ3** (`collector/openclaw/hoi-phien-s03-extension.patch`): các bước dưới chỉ dựng tệp mã album. Dist đang
   chạy có chữ `phiên S03: ` thì KHÔNG build theo bước 2 dưới đây, dùng `_acceptance/va-goc-bo-hen-khoi-dong-lai/ap.md`
   (`runtime-map.md` mục «Vết bản vá»). `cai.sh` của hồ sơ ấy chỉ nhận dist đang chạy là bản chỉ có mã album, nên cài lại khi máy đã có VHZ3 thì
   chạy `lui.sh` về `dist.bak-vhz3-…` của lần cài trước rồi mới chạy `cai.sh`; hai lệnh ấy không khởi động lại gateway. Không còn bản sao lưu
   thì dừng, báo LL; KHÔNG quay về bước 2.
2. `bash collector/openclaw/tests/ma-album/kiem-patch.sh` xanh và `bash collector/openclaw/tests/ma-album/chay-extension.sh` xanh
   (dựng từ tệp `.patch` trong thư mục tạm, xoá khi xong — không để lại dist để cài). Rồi build dist để cài ở bản checkout openclaw
   nhánh `feat/s03-ma-album-ext` theo khuôn 22/10 (`runtime-map.md` mục «Fix ĐÃ LÀM» bước 2). **Trước khi build**: mọi gói
   `@openclaw/*` mà mã nguồn import phải có trong `node_modules/@openclaw/` gốc của bản checkout openclaw — thiếu thì bộ
   build để import trần, runtime phát hành không có gói đó, monitor không nạp (S4 vòng 2 đo: `normalization-core` thiếu link,
   monitor mới lỗi «Cannot find package», monitor cũ nạp được). Cách làm: `ls node_modules/@openclaw/`; thiếu
   `normalization-core` thì `(cd packages/normalization-core && npm run build)` rồi
   `ln -s ../../packages/normalization-core node_modules/@openclaw/normalization-core`, xoá `extensions/zalouser/dist` rồi
   build lại. Build xong chạy `E1_CHI_KIEM_DIST=<dist vừa build> bash collector/openclaw/tests/ma-album/chay-extension.sh`: đỏ
   («dist import gói @openclaw ra ngoài», thiếu `albumMeta`) thì KHÔNG cài.
3. Sao lưu `dist/`, `openclaw.plugin.json` của extension và `handler.js` (cùng hậu tố `bak-<YYYYMMDD>`).
4. **Tiền kiểm, TRƯỚC khi cài**, trên máy thật: bản mới lúc này mới ở chỗ thử (dist vừa build ở bước 2), gateway thật còn chạy bản
   cũ. Chạy hai lượt cách nhau ≥ 60′ — lệnh tự kiểm khoảng này qua `MAS3_TR_MOC_LUC`, không cần người tự đếm.
   - Bản build CHƯA vá của `568ed825b` (điều kiện 6 so nó với `~/.openclaw/extensions/zalouser/dist` đang chạy): dựng ở thư mục
     tạm, không dựng trong bản checkout đang đứng nhánh vá — ví dụ `git -C ~/dev/openclaw worktree add <tạm> 568ed825b`, build
     extension zalouser ở đó đúng khuôn bước 2 nhưng KHÔNG áp `.patch`, rồi đặt `MAS3_DIST_GOC=<thư mục dist extension zalouser
     vừa build>` cho cả hai lượt. Không đặt biến thì lệnh đọc `~/dev/openclaw/dist/extensions/zalouser` — chỉ đúng khi bản checkout
     đang ở `568ed825b` chưa vá và đã build. Xong bước 6 thì xoá worktree tạm.
   - Lượt một: `MAS3_CFG_SHA=<băm mốc của lời giao> node collector/openclaw/tests/ma-album/tien-kiem.mjs` — đỏ ở điều kiện 8 vì
     chưa có mốc là đúng; chép hai giá trị `MAS3_TR_MOC` và `MAS3_TR_MOC_LUC` nó in ra.
   - Lượt hai, ít nhất 60′ sau: `MAS3_CFG_SHA=<băm mốc> MAS3_TR_MOC='<giá trị lượt một>' MAS3_TR_MOC_LUC='<giờ lượt một>' node
     collector/openclaw/tests/ma-album/tien-kiem.mjs`. Phải thoát 0. Thoát khác 0 = KHÔNG cài, KHÔNG khởi động lại. Thiếu
     `MAS3_TR_MOC_LUC` hay hai lượt cách dưới 60′ thì điều kiện 8 đỏ.
   - Chạy sau khi cài thì điều kiện 6 luôn đỏ (dist đang cài không còn là bản chưa vá).
   (`tien-kiem.test.mjs` chỉ chứng minh lệnh trên cây fixture, không thay bước này.)
5. **Cài** đúng ba thứ đã sao lưu ở bước 3, không thêm thứ gì: thay cả thư mục `dist/` của extension (giữ `node_modules` ngoài),
   chép đè `openclaw.plugin.json` của extension bằng bản trong bản checkout openclaw vừa build ở bước 2 (bản vá không sửa tệp này;
   thay cùng `dist/` để hai thứ ra từ một lần build — diễn tập E9 cài và khôi phục đúng ba thứ này), chép handler, `node --check handler.js`,
   `openclaw config validate`. Khuôn 22/10 (`runtime-map.md` mục «Fix ĐÃ LÀM» bước 2) vẫn áp: TRƯỚC khi chép, kiểm bản
   `openclaw.plugin.json` của checkout có `pluginHooks` trong `channelConfigs.zalouser.schema.properties` (`node -e 'const j=JSON.parse(require("fs").readFileSync(
   process.argv[1],"utf8"));process.exit(j.channelConfigs?.zalouser?.schema?.properties?.pluginHooks?0:1)' <tệp>`, thoát 0 là có); thiếu
   thì sửa tay thêm khoá đó vào bản sẽ chép như 22/10. Chép xong chạy `openclaw plugins registry --refresh` rồi mới `openclaw config
   validate` (khôi phục sao lưu cũng chạy lại `registry --refresh`). E9 không chứng điều này: cấu hình thử không có kênh S03, nên
   validate đỏ ở máy thật vì `pluginHooks` là dấu bản checkout thiếu khoá. Monitor vừa cài (`dist/.setup/monitor-*.mjs`) phải có
   `albumMeta`, `pluginHooks` và `SuppressMessageReceivedHooks`; thiếu một chữ thì khôi phục ba bản sao lưu, KHÔNG khởi động lại.
6. **Khởi động lại** gateway đúng một lần nếu lời giao cho phép. Ghi giờ ngay trước lệnh bật (`BAT=$(date -Iseconds)`) và PID ngay
   sau khi bật (cột đầu của `launchctl list | grep ai.openclaw.gateway`). Rồi lập tệp mốc cho lệnh phán lùi — lệnh dưới đọc biến
   môi trường, nên đặt lại ba giá trị của lượt hai trong cùng shell trước:

   ```bash
   export MAS3_TR_MOC='<MAS3_TR_MOC lượt hai>' MAS3_CFG_SHA='<MAS3_CFG_SHA lượt hai>' BAT='<giờ bật>'
   node -e 'const [t,s,b,p]=process.argv.slice(1);require("fs").writeFileSync("moc.json",JSON.stringify({transcript:JSON.parse(t),cfgSha:s,batLuc:b,pidSauBat:p}))' "$MAS3_TR_MOC" "$MAS3_CFG_SHA" "$BAT" "<PID>"
   ```

   | Khoá | Lấy từ đâu |
   |---|---|
   | `transcript` | `MAS3_TR_MOC` lượt hai của tiền kiểm in ra, giữ nguyên JSON |
   | `cfgSha` | `MAS3_CFG_SHA` lượt hai in ra |
   | `batLuc` | giờ bật, ISO có múi giờ, ví dụ `2026-12-10T02:30:00+07:00` |
   | `pidSauBat` | PID gateway ngay sau khi bật, dạng chuỗi chỉ gồm chữ số. Cột đầu còn `-` (chưa lên) thì đọc lại sau vài giây; quá 2 phút vẫn `-` thì để `""` và chạy phán lùi (sẽ ra `lui-bat-lai`). KHÔNG ghi `-`: phán lùi sẽ coi PID đổi là thoát lại |

   Ví dụ: `{"transcript":{"main":"754|1793328829957"},"cfgSha":"<64 ký tự>","batLuc":"2026-12-10T02:30:00+07:00","pidSauBat":"4242"}`.
   Thiếu `batLuc` hay mốc sai khuôn thì lệnh phán lùi trả `dung-goi-Manh`. Sau một lần `lui-bat-lai` rồi khởi động lại, lập TỆP MỚI
   với `batLuc` và `pidSauBat` của lần bật mới (`transcript`, `cfgSha` giữ nguyên) rồi canh lại 30 phút với tệp mới.

Sau khi bật: chạy `node collector/openclaw/tests/ma-album/phai-lui.mjs <mốc.json>` mỗi lượt canh trong 30 phút đầu.
`dung-goi-Manh` → không bật lại, `KẸT`, gọi Mạnh. `lui-bat-lai` → khôi phục ba bản sao lưu, khởi động lại một lần, kiểm
lại như mục «Kiểm hai phía». Không lùi 077, snapshot, bộ nạp hay API collector. Kiểm thêm: trong 1 giờ có ít nhất
1 item snapshot mang `meta.albumMeta`. Kiểm thêm vế cuối AC-1 (S4 không đo được vì bản checkout openclaw không chạy được
`monitor.group-gating.test.ts` — E1b khai không chạy): trong nhóm `requireMention=true`, một album không mention phải tới hook
đúng 1 lần (một dòng `post 202` cho mỗi tin của album trong log hook) và agent dispatch 0 lần (`transcript_events` mọi agent
bằng mốc tiền kiểm, 0 dòng `agent-turn` trong `gateway.log`) — ghi số vào XONG; lệch thì xử như `dung-goi-Manh`.

## L4d tắt gateway (lượt agent mới trên kho phiên)

L4d (`scripts/zalo-watchdog.sh`, mô tả đủ ở `runtime-map.md` mục L4d) đếm `transcript_events` của mọi agent; mốc ở
`pipeline/logs/zalo-watchdog-agentdb.d/<agent>` (khuôn `count|max_created_at`), cờ lần đầu `.first-done`. Gộp PR là có hiệu
lực vì launchd chạy script từ checkout chính; lần chạy đầu chỉ ghi mốc. Dòng cảnh báo nêu tên agent và đường mốc cần xử.

**Ai quyết:** Mạnh. Liên làn/giám sát điều tra và trình; không phiên nào tự bật lại gateway sau một lần L4d tắt (luật 8).

1. `KẸT` ngay trên kênh (không nêu tên nhóm, tên tài khoản). KHÔNG bật lại gateway. Mốc giữ nguyên — bật lại lúc này thì lượt
   canh kế tắt tiếp, đó là đúng thiết kế.
2. **Điều tra** (chỉ đếm, không in nội dung phiên): agent nào, mấy dòng mới (`count` mới − `count` mốc), khoảng giờ
   (`MAX(created_at)` mới so mốc); đếm (`grep -c`, không in dòng) `auto-reply/agent-turn-timing` trong
   `~/Library/Logs/openclaw/gateway.log` quanh giờ đó — 0 dòng là đúng ca lượt nhanh L4b không thấy;
   kênh nào kích hoạt (nhóm hay tin riêng) — đối chiếu sự cố 20/10 và 30/10 ở `runtime-map.md`. Có gửi gì ra ngoài không là câu
   hỏi đầu tiên.
3. **Kiểm phiên dở trước khi bật lại:** gateway đang tắt nên không lượt mới; đọc lại số đếm hai lần cách 1′ phải bằng nhau,
   và không còn phiên nào ở trạng thái đang chạy (restart-recovery của OpenClaw sẽ chạy nốt lượt dở khi bật lại — lượt 17:59
   22/10 là ví dụ). Còn lượt dở → xử nguyên nhân (cấu hình kênh, ghép đôi, chính sách tin riêng) TRƯỚC, không bật lại để «xem
   nó có chạy tiếp không».
4. **Xử mốc** (sau khi Mạnh đồng ý bật lại): đọc số hiện tại bằng đúng câu của script (chỉ-đọc) rồi ghi đè mốc nguyên tử:
   ```bash
   DB=~/.openclaw/agents/<agent>/agent/openclaw-agent.sqlite
   M=~/dev/onehub-invest/pipeline/logs/zalo-watchdog-agentdb.d/<agent>
   MODE=immutable=1; { [ -e "$DB-wal" ] || [ -e "$DB-journal" ]; } && MODE=mode=ro
   V=$(sqlite3 "file:$DB?$MODE" "SELECT COUNT(*) || '|' || COALESCE(MAX(created_at), 0) FROM transcript_events;")
   [[ "$V" =~ ^[0-9]+\|[0-9]+$ ]] && printf '%s\n' "$V" > "$M.tmp" && mv -f "$M.tmp" "$M"
   ```
   Mốc gõ sai khuôn thì L4d báo «mốc hỏng» và tắt tiếp — sửa lại cho đúng, đừng xoá tệp mốc của một agent (xoá thì kho đó bị
   coi như mới xuất hiện: có dòng là tắt).
5. Bật lại gateway một lần (`launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/ai.openclaw.gateway.plist`), canh hai
   lượt canh 5′: dòng cuối `zalo-watchdog-run.log` «ok», không dòng `L4d` mới, tin vẫn chảy tới hook (`post 202`).

**Lùi L4d:** PR hoàn tác commit trên `main` (không sửa tay checkout chính), rồi `rm -rf
~/dev/onehub-invest/pipeline/logs/zalo-watchdog-agentdb.d` — để nguyên thư mục mốc thì lần bật L4d sau so với mốc cũ và tắt
nhầm.

**Giới hạn:** L4d tắt SAU khi lượt đã chạy (≤5′ một lượt canh), không chặn trước; không thấy lượt không ghi
`transcript_events` hay kho phiên đặt ngoài `~/.openclaw/agents/*/agent/`. Danh sách đủ và các điều chưa đo: `runtime-map.md`
mục L4d.

## Bộ tra hồ sơ người bán S03 (`link-nguoi-ban-s03`)

Cài cùng lần với `ma-album-s03` — không có lần khởi động lại riêng. Mô tả đầy đủ, trần, tệp chặn: `runtime-map.md` mục «Bộ tra hồ sơ
người bán S03». Bộ tra chỉ dùng bộ nghe tin đang nối; **cấm đăng nhập thứ hai**, kể cả để thử.

**Tiền kiểm thêm** (ngoài tiền kiểm của `ma-album-s03`; hỏng một điều thì không được khởi động lại):
- không có `yeu-cau.json` trong `S03_LOOKUP_DIR`;
- không có `luot-lon.txt`;
- lời gọi API mới trong diff extension chỉ có `getUserInfo`.

**Sau khởi động lại:** 30 phút ổn theo lệnh phán lùi rồi mới lập tệp yêu cầu lượt thử (`node pipeline/lap-yeu-cau-ho-so.mjs --out
"$S03_LOOKUP_DIR/yeu-cau.json"`); canh 30 phút sau lời gọi: dòng đóng bộ nghe tin, PID gateway, số `post 202`. Bộ nghe tin đóng trong 30
phút sau lời gọi → phán lùi trả `dung-goi-Manh` (luật riêng, không xếp vào dạng 26/10): dừng gọi, báo Mạnh.

**Tắt:** xoá `yeu-cau.json` hoặc đặt `chan.txt` — không cần khởi động lại gateway. Lượt lớn chỉ Mạnh bật (`luot-lon.txt`).
