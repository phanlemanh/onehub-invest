# VHZ4 — dòng chuẩn AUTH FAIL cho bộ thu có đăng nhập (dong-chuan-auth-fail)

Hàng VHZ4, mốc MSV1-sau. Ô cơ hội: `_acceptance/dong-chuan-auth-fail/opportunity.md` (Cổng Đáng 05/12 11:13Z, Mạnh chọn
build, lối A). Mã bộ thu là làn ZCode (ZK giữ nguồn kho S08, S10, S16), giao qua LL sau Cổng Phạm vi. P3 giữ hợp đồng,
phép đo và probe xuyên lớp.

## Vấn đề

S02 trả 401 từ 13/11 12:05Z, nhưng SLO độ tươi của S02 là 35 ngày nên máy im tới tháng 12. S02 nay đã in
`AUTH FAIL [S02] <ISO>`, và bộ đẩy VH1 mở issue `auth-fail-S02` từ dòng ấy. Ba nguồn khác cũng cần đăng nhập (S08, S10, S16)
nhưng khi hỏng xác thực vẫn không in dòng chuẩn nào. Hỏng ở đó sẽ im tới khi SLO tuần hay tháng báo cũ.

## Số đo trước khi chọn (05/12, chỉ đọc tệp trên máy thu)

| Nguồn | Xác thực | Khi hỏng, bộ thu nay làm gì | Job lịch, log job |
|---|---|---|---|
| S08 | token tệp `~/.oneinvest/s08-token.json`, đăng nhập tay | ném «S08 API <status>» hay «code=<n> — token hết hạn?» | `com.oneinvest.s08-danh-muc` (tuần), out = err = `pipeline/logs/s08-weekly.log` |
| S10 | phiên trình duyệt ego | bộ thu trong thoát 4 → ném `MAT-PHIEN`, CLI thoát 40 | `com.oneinvest.s10-bang-hang` (thứ Hai 09:10, cài ở `~/Library/LaunchAgents`), out = err = `pipeline/logs/s10-bang-hang.log`, chưa chạy lần nào |
| S16 | cookie phiên trình duyệt | bộ thu trong thoát 4 (status ≠ 200 hay mã phiên mới) → `MAT-PHIEN`, CLI thoát 40 | chưa có job lịch (ZV cài sau, hồ sơ `lich-nguon-kho`) |

- Token S08 không phải JWT: chuỗi 2 phần, không có `exp`. Máy không biết trước khi nào token hết hạn, chỉ biết khi nguồn từ chối.
- Chưa có lần S08 hỏng token nào trong log (2042 dòng tới 29/11), nên chưa biết nguồn trả HTTP 401 hay bọc lỗi trong envelope
  `code ≠ 1`. Không gọi thử nguồn để đo: S08 chỉ được thu tối đa một lần mỗi tuần.
- Bộ đọc VH1 (`scripts/lib/canh-bao/doc-nguon.mjs`) đọc `StandardErrorPath` của mọi plist `com.oneinvest.*`, khớp
  `KHUON_AUTH_FAIL = /AUTH FAIL \[(S\d{2})\] (<ISO có Z>)/` (`dieu-kien.mjs:24`), không neo đầu dòng, và mở một khoá
  `auth-fail-<mã>` cho mỗi mã có dòng trong 26 giờ gần nhất. Bộ đọc không cần đổi.
- `ctx.log` của collector in ra stdout kèm tiền tố `[<collector>/<city>]` (`collector/src/core/scheduler.ts:38`).

## Phương án

1. **Một hàm chung** `collector/src/core/auth-fail.ts`:
   - `dongAuthFail(ma: string, now?: number): string` trả đúng `AUTH FAIL [<ma>] <ISO UTC có Z>`; `ma` phải khớp `^S\d{2}$`,
     sai thì ném (không in dòng hỏng).
   - `ghiAuthFail(ma: string, now?: number, ghi?: (s: string) => void): void` ghi dòng ấy ra **stderr** (mặc định
     `process.stderr.write(dong + "\n")`). Chọn stderr vì VH1 đọc `StandardErrorPath`; dòng tới được bộ đọc kể cả khi một plist
     tách stdout khỏi stderr.
   - Dòng chỉ mang mã nguồn và giờ. Không tên tài khoản, không token, không cookie, không đường dẫn hay tên miền nguồn.
2. **Gọi ở ba chỗ**, mỗi lượt hỏng xác thực đúng một lần, ngay trước khi ném lỗi đang có (mã thoát CLI giữ nguyên):
   - S08: tệp token vắng hay không có `access_token`; HTTP 401 ở bất kỳ endpoint nào; envelope `code ≠ 1` (mọi giá trị khác 1) ở
     bất kỳ lời gọi nào của lượt — theo khuyến nghị của Hỏi-1, bản nháp đi theo lối này. Lối kia (Hỏi-1 B): chỉ envelope lỗi ở lời
     gọi ĐẦU của lượt mới in dòng. HTTP 403, 429, lỗi mạng: không in dòng. S08 in tối đa MỘT dòng mỗi lượt (cờ trong lượt): lỗi
     chi tiết dự án hôm nay bị nuốt để lượt thu tiếp quỹ căn (`detail lỗi … — vẫn thu search`), nên nhiều dự án cùng 401 ở chi tiết
     vẫn chỉ ra một dòng; hành vi ném hay nuốt của từng nhánh giữ nguyên.
   - S10, S16: bộ thu trong thoát 4 (mất phiên). Thoát 5 (chặn 403/429), 6 (CAPTCHA), 1, 0: không in dòng.
3. **S02 giữ nguyên.** `nemAuthFail` của S02 đã đạt ở mức mã (ô cơ hội) và hồ sơ S02 đã ký; không đổi sang hàm chung ở vòng này.
4. **Đường cắm thử phải giữ** (đã có trong mã, ZK không được bỏ): `S08_TOKEN_FILE`, `S08_API_BASE`, `S08_EP_UNITS`,
   `S08_EP_CATALOG`, `S08_EP_DETAIL`, `S08_PROJECTS` (gốc và endpoint S08 đều đọc từ env, trỏ được sang máy chủ HTTP giả
   `http://127.0.0.1:<cổng>`); `S10_EGO_CMD`, `S10_BANG_HANG_BASE`; `S16_EGO_CMD`, `S16_BASE`, `S16_COOKIE_NAME`, `S16_THU_MUC`.
   Đầu ra của bộ chạy trình duyệt trong S10, S16 KHÔNG được chuyển tiếp ra stdout, stderr của CLI (hôm nay `spawnSync` bắt đầu ra
   và collector không in) — giữ nguyên.
5. **Probe xuyên lớp (P3)** `_acceptance/dong-chuan-auth-fail/probes/vh1-doc.mjs`: chạy CLI thật (`collector/dist/cli.js collect`)
   cho S08, S10, S16 với nguồn giả hỏng xác thực, ghi stderr và stdout của từng lượt vào một tệp log job giả, rồi gọi bộ đọc thật
   của VH1 (`docTinHieu` của `doc-nguon.mjs`, `xet` của `dieu-kien.mjs`) trên đúng các tệp ấy. Đầu ra CLI thật là fixture, không
   viết tay.

## Bảng phủ ca (chiều × giá trị)

| Nguồn | Ca | Dòng AUTH FAIL | Mã thoát CLI | Ai đọc phía sau |
|---|---|---|---|---|
| S08 | tệp token vắng / `access_token` rỗng | 1 | 1 | VH1 → issue `auth-fail-S08` |
| S08 | HTTP 401 ở danh mục, quỹ căn, chi tiết | 1 | 1 | VH1 |
| S08 | envelope `code ≠ 1` ở lời gọi đầu (401, 0, -1) | 1 | 1 | VH1 |
| S08 | envelope `code ≠ 1` giữa lượt | 1 (Hỏi-1 A) · 0 (Hỏi-1 B) | 1 | VH1 / log job |
| S08 | HTTP 403, 429, lỗi mạng, lượt thành công | 0 | 1 / 1 / 1 / 0 | log job |
| S10 | bộ thu trong thoát 4 | 1 | 40 | VH1 → `auth-fail-S10` |
| S10 | thoát 5 / 6 / 1 / 0 | 0 | 45 / 46 / 1 / 0 | log job (dòng `CHAN-…`, `CAPTCHA`) |
| S16 | bộ thu trong thoát 4 | 1 | 40 | VH1 → `auth-fail-S16` (khi có job lịch) |
| S16 | thoát 5 / khác / 0 | 0 | 45 / 1 / 0 | log job |

Ô bỏ: S07, S01, S06, S09 (không đăng nhập) · S03 (gateway, VHZ2/VHZ3) · S05 (bộ thu chưa lên main) · token quản trị cloud
(không phải bộ thu). Mã thoát S08 hiện là 1 cho mọi lỗi; vòng này không đổi.

## Chuẩn ngành

Dòng lỗi chuẩn một dòng, có khoá máy đọc được, là cách các bộ thu thập log làm để bộ cảnh báo khớp mẫu mà không hiểu nội dung:
Prometheus Alertmanager với cảnh báo dựa trên log (Loki ruler khớp mẫu dòng), Datadog log monitor khớp chuỗi. Các bộ này đều
khuyên không đưa bí mật vào dòng cảnh báo.

## Ai làm gì sau gộp

Không có bước vận hành mới. S08, S10 có job lịch sẵn; VH1 đọc log job sẵn. S16 báo được khi ZV cài plist của nó (hồ sơ
`lich-nguon-kho`). Dòng S02 không đổi.

## Đặc tả UX

Bỏ — hàng không chạm giao diện (dòng sổ `descope`).

## Rủi ro

- **Chữ ký lỗi S08 chưa đo (Hỏi-1).** Nếu nguồn trả 403 cho token hết hạn, máy coi là chặn và im. Envelope lỗi vì lý do khác
  token thì máy báo nhầm tối đa một issue mỗi tuần (lối A); lối B bớt báo nhầm nhưng im khi token hết hạn giữa lượt. Lần hết hạn
  thật đầu tiên cho số đo; khi ấy sửa bảng ca.
- **VH1 đóng issue sau 26 giờ.** S08, S10 chạy mỗi tuần, nên issue mở khi lượt hỏng rồi tự đóng sau 26 giờ dù chưa đăng nhập lại;
  tuần sau mở lại. Người vẫn được báo ngay ở lượt hỏng. Giữ issue mở tới lượt lành kế là việc của VH1, ngoài hàng.
- **S16 chưa có job.** Dòng in ra nhưng VH1 chưa đọc tới khi plist được cài.
