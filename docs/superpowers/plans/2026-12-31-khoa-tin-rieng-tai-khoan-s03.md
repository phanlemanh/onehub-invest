# VHZ6 khoá tin riêng mọi tài khoản S03: kế hoạch thi công

> Mạnh duyệt Cổng Phạm vi 31/12, chọn «đỏ thì tắt gateway và báo». Hạng T3: kế hoạch này chờ duyệt ở Cổng 1.5.
>
> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Không tài khoản thu S03 nào còn tự trả lời người nhắn riêng; thiếu khoá hay vừa trả mã ghép thì bộ canh tắt gateway trong cùng nhịp 5 phút.

**Architecture:** Ops điền khoá ở ba nơi gọi hàm ghi, trước khi ghi. Bộ canh gọi hai phép kiểm nằm ở một tệp mới. Phép đo viết trước, chạy trên cấu hình
chép, kho giả và lệnh giả.

**Tech Stack:** TypeScript, bash 3.2, python3, sqlite3, Node ESM.

**Spec:** `docs/superpowers/specs/2026-12-30-khoa-tin-rieng-tai-khoan-s03-design.md` · `_acceptance/khoa-tin-rieng-tai-khoan-s03/{contract.md,evals.yaml}`

## Global Constraints

- Không gọi gateway thật, không đọc phiên đăng nhập, không sửa `~/.openclaw`, không khởi động lại gì. Không chạy `zalo-watchdog.sh` với `HOME` thật.
- Không sửa một byte ở mười một tệp phép đo đã ký mà E5 kê, thân hàm `writeCfg`, và các khối có sẵn của bộ canh.
- Không in tên, mã tài khoản, mã ghép hay danh tính người nhắn: chỉ «tài khoản thứ n» và số đếm. Kho công khai chỉ có mã `S0x`.
- Mọi dòng bộ canh ghi thêm mở đầu bằng `KILL:` hoặc `WARN:`; `docBoCanh` của thước đo nguồn coi dòng khác là chữ lạ.
- Bộ test app (E6) và mọi việc chạm DB chỉ chạy khi giữ khoá máy.

## Review Focus

1. Bản chép cũ của các phép đo đã ký không có kho của gateway: ba nhịp liền sẽ có thêm một dòng WARN. Không phép đo nào được đỏ vì dòng ấy (Task 4).
2. Gateway đang ghi kho đúng lúc bộ canh đọc: đọc chỉ-đọc, chờ khoá có hạn, không tạo tệp phụ khi kho đã đóng sạch (Task 3).
3. Gỡ tài khoản đang có khoá sai khi một tài khoản khác cũng sai: từ chối trước khi đăng xuất, không gỡ nửa chừng (Task 2).
4. Hai yêu cầu ghép có cùng mili giây với mốc: so giờ lớn hơn thì sót một dòng; mốc phải giữ cả số dòng ở đúng giờ ấy (Task 3).
5. Tài khoản khai `enabled` vắng: gateway coi là đang bật, phép kiểm phải coi như vậy (Task 3).

## Làn

| Phần | Ai làm | Vì sao |
|---|---|---|
| Phép đo, hồ sơ áp, soát | LL | Người đo khác người làm phần bộ canh |
| Phần Ops (`app/src/lib/zalo-admin.ts`) | LL | Làn Claude |
| Phần bộ canh (hai tệp ở `scripts/`) | ZV, theo lời giao kèm phép đo đỏ sẵn | ZV sở hữu `scripts/zalo-*.sh`; bước nối vào bộ canh cần lời duyệt kế hoạch này |

## Task 1: phép đo, đỏ trước (LL)

**Files:** Create `_acceptance/khoa-tin-rieng-tai-khoan-s03/probes/{ops.sh,ops-khoa.test.ts,bo-canh.sh,bo-canh.mjs,san-gia.mjs,ho-so-ap.sh}`

- [ ] `san-gia.mjs`: `dungSan({ cfg, kho, songKhoa })` dựng `HOME`, `ROOT`, `PATH` giả; `openclaw`, `launchctl`, `pkill`, `osascript`, `pgrep` giả ghi sổ lời gọi. Từ chối chạy khi
  `HOME` giả trùng `HOME` thật hay đường nào trỏ ra ngoài thư mục tạm.
- [ ] `dungKho(dong[])` dựng bảng `channel_pairing_requests` đúng tám trường của lược đồ gateway đang dùng (chép câu `CREATE TABLE` từ mã của bản ấy, kèm một ca so khuôn).
- [ ] `ops.sh khoa-san|tu-choi`: 15 và 36 ca như E1, E2, chạy hàm thật với cấu hình chép; mỗi ca so trọn tệp, đếm số lần ghi.
- [ ] `bo-canh.sh thieu-khoa|ma-ghep|nhu-cu`: 14 và 15 ca như E3, E4; `nhu-cu` chạy năm phép đo đã ký, hai bộ thử, ba bên đọc dòng ok, và so mười một tệp với `origin/main`.
- [ ] Mỗi lệnh kèm bản phá của mình; bản phá đỏ vì lý do khác câu ghim thì tính là hỏng.
- [ ] Chạy cả bốn trên mã hiện tại. Expected: đỏ ở mọi ca đòi khoá, đúng câu ghim; các ca «không đỏ» xanh.

## Task 2: Ops điền khoá và từ chối khoá sai (LL)

**Files:** Modify `app/src/lib/zalo-admin.ts`

**Interfaces:** Produces `dienKhoaTinRieng(cfg: Root): Root`, hàm thuần sửa tại chỗ rồi trả chính `cfg`.

- [ ] `dienKhoaTinRieng`: tài khoản nào không có khoá `dmPolicy` thì điền `"disabled"`; bố cục không có `accounts` thì điền ở cấp kênh; không có `channels.zalouser` thì giữ
  nguyên. Khoá có mặt với bất kỳ giá trị nào, kể cả `null`, thì không đụng.
- [ ] Ba lời gọi thành `await writeCfg(dienKhoaTinRieng(cfg))` ở thêm tài khoản, gỡ tài khoản, bật tắt nhóm. Thân `writeCfg` không đổi.
- [ ] `zaloConfigViolations` thêm lớp: `dmPolicy` có mặt mà khác `"disabled"`, ở cấp kênh hay ở tài khoản, là vi phạm `dmPolicy: tài khoản thứ n phải "disabled"`. Vắng khoá không phải vi phạm.
- [ ] Run: `bash …/probes/ops.sh khoa-san && bash …/probes/ops.sh tu-choi`. Expected: «VHZ6-AC-1 đạt: 15 ca», «VHZ6-AC-2 đạt: 36 ca».
- [ ] `npx tsc --noEmit`, lint; bộ test app để dành cho lượt có khoá máy. Commit.

## Task 3: hai phép kiểm của bộ canh (ZV)

**Files:** Create `scripts/lib/khoa-tin-rieng.sh`

**Interfaces:** Produces, cả hai chỉ in một dòng ra stdout và không tự tắt gì:
- `ktr_khoa <openclaw.json>`: thoát 0 in `n/n` hoặc `không xét`; thoát 1 in lý do đỏ; mã khác là phép kiểm hỏng.
- `ktr_ma_ghep <kho sqlite> <thư mục mốc>`: thoát 0 in `ok`; thoát 1 in lý do đỏ; thoát 2 in lý do không đọc được.

- [ ] Khoá hiệu lực xét theo khoá có mặt: tài khoản có `dmPolicy` thì lấy giá trị ấy, không thì lấy cấp kênh, không có cả hai là thiếu. Chỉ `enabled === false` mới là tắt.
- [ ] Mốc `<giờ tạo lớn nhất>|<số dòng ở đúng giờ ấy>`, chỉ đếm `channel_key` của kênh S03; ghi bằng tệp tạm rồi `mv`; cờ `.first-done` riêng, chỉ đặt sau lần đọc được đầu tiên.
- [ ] Giờ lớn hơn mốc, hoặc cùng giờ mà nhiều dòng hơn: đỏ, mốc giữ nguyên. Mốc hỏng hay mất sau lần đầu: đỏ, giữ tệp.
- [ ] Đọc như L4d: `mode=ro` khi có `-wal` hay `-journal`, không thì `immutable=1`; mỗi lần chờ tối đa 5 giây, ba lần.
- [ ] Không đọc được: đếm nhịp liền; nhịp thứ ba ghi đúng một WARN và một thông báo trên máy; đọc được lại thì về 0.

## Task 4: nối vào bộ canh (ZV, sau khi Task 3 xanh)

**Files:** Modify `scripts/zalo-watchdog.sh`, chỉ thêm dòng

- [ ] Một khối «L3c» ngay sau dòng `alert "$MSG (config bị drill)"`: nạp tệp phép kiểm, gọi hai hàm, thoát 1 thì gọi `alert` có sẵn với lý do `L3c: …`.
- [ ] Tệp thiếu, hỏng cú pháp hay hàm vắng: `KTR_NOTE="tin riêng KHÔNG KIỂM"`, một WARN cho cả đợt hỏng, không tắt gì.
- [ ] Dòng ok nối thêm `${KTR_NOTE:+, $KTR_NOTE}` ở cuối, sau phần `db:`; các phần trước giữ nguyên từng chữ.
- [ ] Run ba lệnh `bo-canh.sh`. Expected: «VHZ6-AC-3 đạt: 14 ca», «VHZ6-AC-4 đạt: 15 ca», «VHZ6-AC-5 đạt».
- [ ] `tin XONG` kèm sha; LL đọc trọn diff, chạy lại, tự phá năm điều kiện, rồi ghép vào nhánh hồ sơ.

## Task 5: hồ sơ áp và chấm (LL)

**Files:** Create `_acceptance/khoa-tin-rieng-tai-khoan-s03/ap.md`

- [ ] Năm mục: lệnh áp (kéo `main`, không cài gì, không khởi động lại) · số chạy thử · sao lưu trước (băm hai tệp, bản sao mốc) · cách lùi (một commit hoàn lại rồi kéo) · lệnh kiểm sau.
- [ ] Bắt buộc trước khi gộp và lại ngay trước khi kéo: chạy hai phép kiểm chỉ đọc trên cấu hình thật. Không ra `1/1` hay `ok` thì không kéo, vì nhịp kế sẽ tắt gateway.
- [ ] Mục «khi đỏ»: đọc lý do, xử tài khoản, xử mốc, rồi người mới bật lại gateway.
- [ ] Lấy `main` ngay trước lượt chấm; bảy phép đo và bộ hồi quy chấm trên Mac mini theo khe giám sát xếp.

## Điều người duyệt cần biết

- Gộp và kéo về là có hiệu lực ngay ở nhịp 5 phút kế, vì bộ canh chạy thẳng từ kho chính. Duyệt kế hoạch này chưa phải lời cho gộp hay kéo.
- Tắt gateway thì kênh S03 ngừng, bộ đẩy cảnh báo báo «S03 ngừng thu» theo luật có sẵn. Riêng cảnh báo «ba nhịp không đọc được kho» và «KHÔNG KIỂM» chỉ hiện
  trên Mac mini và nằm trong tệp cảnh báo, không tới điện thoại; muốn đẩy đi phải mở việc khác cho bộ đẩy.
- Tài khoản thêm ngoài Ops có thể trả lời người nhắn trong tối đa 5 phút trước khi bị bắt.
