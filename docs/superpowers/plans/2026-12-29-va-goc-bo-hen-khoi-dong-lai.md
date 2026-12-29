# VHZ3 vá gốc bộ hẹn khởi động lại — kế hoạch thi công

> Hạng T3: Mạnh duyệt ở Cổng 1.5 tối 29/12/2026, nguyên văn «Kế hoạch VHZ3: duyệt». Làm theo từng việc, ca đỏ trước, mã sau (superpowers:test-driven-development).

**Goal:** mạng hay máy chủ lỗi thì kênh S03 tự nối lại; chỉ báo «mất phiên» khi máy chủ từ chối thật; lần bỏ qua nào cũng có dòng nhật ký.

**Architecture:** thêm một hàm hỏi phiên ba kết quả trong plugin và chỉ nối nó vào câu hỏi của gateway; hàm đúng/sai cũ giữ nguyên. Giao dạng tệp
`.patch` thứ hai chồng lên bản vá mã album. Phép đo chạy mã gateway thật, plugin dựng từ tệp vá, thư viện kênh thật, mạng giả, đồng hồ giả.

**Spec:** `docs/superpowers/specs/2026-12-29-va-goc-bo-hen-khoi-dong-lai-design.md` · **Hợp đồng:** `_acceptance/va-goc-bo-hen-khoi-dong-lai/`

## Ràng buộc chung

- Gốc mã gateway: `568ed825b` + `collector/openclaw/ma-album-s03-extension.patch`. Không sửa `~/dev/openclaw`: mọi bản dựng nằm trong thư mục tạm.
- Không gọi máy chủ kênh, không đọc `~/.openclaw/credentials`, không gọi lệnh ghi nào của gateway thật, không cài, không khởi động lại gateway.
- Không chạy `scripts/zalo-watchdog.sh` ngoài rào: nó tắt gateway thật.
- Bản vá chỉ chạm `zalo-js.ts`, `accounts.ts`, `shared.ts` và tệp test mới. Thân mọi hàm có sẵn giống từng byte. Không chạm mã gửi, mã cổng nhóm,
  `monitor.ts`, `openclaw.plugin.json`.
- Dòng nhật ký, câu lỗi của phép đo: không cookie, khoá, mã máy, tên tài khoản, tên nguồn thật.
- Mỗi chế độ đo nhắm khoảng một phút: chia ca thành các phần chạy song song, không bỏ ca nào. Phép đo không chạm DB.

## Ai làm

| Người | Việc | Vì |
|---|---|---|
| LL | phép đo (Việc 1, 3, 4, 5), chỉ thêm tệp trong `collector/openclaw/tests/hoi-phien/` | khung giả sáng 29/12 đã có sẵn; người viết thước khác người viết mã |
| ZV | bản vá (Việc 2) và `ap.md` (Việc 6); không sửa phép đo, thấy sai thì báo LL | làn collector, gateway thuộc ZV |
| LL | soát bản vá, chấm (Việc 7) | |
| Tác tử khác | đọc phép đo trước vòng chấm (Việc 7) | LL vừa viết thước vừa soát bản vá |

Hợp đồng và lộ trình ghi «ZV viết mã, LL soát». Giám sát thuận cách chia này tối 29/12, là ngoại lệ phân làn cho riêng VHZ3 (ghi ở sổ quyết định).
Hai nhánh riêng, LL ghép một lần. Việc 1 và Việc 2 chạy song song; các việc còn lại đi sau cả hai.

## Phần nào chạm gateway thật

| Phần | Chạm gateway thật | Cần gì |
|---|---|---|
| Việc 1 tới Việc 7: viết, đo, diễn tập, chấm | không; bản chép, mạng giả, kho phiên giả. Chỉ đọc PID và băm cấu hình để chứng minh không đổi | Mạnh duyệt kế hoạch này |
| Cài bản vá | có | lời riêng của Mạnh, sau khi ký Cổng Bằng chứng |
| Khởi động lại gateway | có, kênh đứt trong lúc bật lại | lời riêng của Mạnh, ngay lúc làm |

Trước khi Mạnh duyệt: LL được viết phép đo nháp; chưa ai viết bản vá. Bảy lớp khoá gửi tin giữ nguyên.

## Đường nền 29/12, trên `main` 31eda2287

Tệp máy viết: `_acceptance/va-goc-bo-hen-khoi-dong-lai/duong-nen.md`, M5, 28 phút.

- Bộ kiểm xanh: `pipeline_a` 1.363 ca, `pipeline_b` 1.362 ca, `dc1_thoi_gian_that` 1 ca, 0 đỏ. Sáu bộ còn lại tự bỏ qua vì VHZ3 không đổi vùng của chúng.
- Đỏ «engine»: kho chép kit 3.11.0, đợt này chạy kit 3.10.0. Ba tệp bị nêu trùng từng byte với kit 3.11.0. Không phải việc của VHZ3.
- Đỏ «lưới»: trên M5 lưới trước-gộp thoát mã 1 mà không in vi phạm nào, chưa rõ vì sao. Cùng commit ở Mac mini lưới chạy đủ và nêu đúng một vi phạm, của chính
  VHZ3: nhánh đã có phép đo nháp mà hồ sơ chưa tới bước chấm. VHZ3 chấm ở Mac mini.

## Việc 1. Khung đo và chiều đỏ của bản đang chạy (LL) — phục vụ E1; `independent: true`

**Tệp:** tạo `collector/openclaw/tests/hoi-phien/chay.sh`, `dung.sh`, `khung.ts`, `mang-gia.ts`, `tu-noi-lai.test.ts`.

**Giao ra cho việc sau:**
- `chay.sh <tu-noi-lai|mat-phien|nhat-ky|cho-khac|khoa-gui|dien-tap>`; biến `HP_BAN_VA=<tệp>` thay tệp vá thứ hai, `HP_BAN_VA=khong` là bản trước vòng.
- `dung.sh`: dùng lại `dung_tu_patch` rồi áp thêm tệp vá thứ hai; chép test vào `src/gateway/` của bản dựng.
- `khung.ts`: `chayCa({ dang, luc, daiPhut, theoDoiPhut }) → { dongKenh, lenLai, dangNhap, trangThai, nhatKy }`. Dùng bước mở kênh, bộ tự kiểm 5 phút, vòng
  sức khoẻ mỗi phút THẬT; plugin thật qua `shared.ts`; kho phiên giả trong bộ nhớ.
- `mang-gia.ts`: `Dang` = `mang | treo | 503 | 429 | html | buoc-hai | kho-loi | tu-choi-khong-data | tu-choi-data-rong | kho-trong`, thay hàm gọi mạng của
  thư viện; lời gọi ra ngoài làm ca đỏ.

- [ ] Viết 33 ca của E1. Đối chứng dương trước: phiên còn, kết nối đóng → lên lại trong 10 giây.
- [ ] Chạy với `HP_BAN_VA=khong`: 33 ca đều đỏ, câu «VHZ3-AC-1 kênh nằm chết sau khi hết lỗi». Ca nào không đỏ thì khung sai, sửa khung.
- [ ] Thêm hai ca chép lại hai lần đứt ngày 29/12, ngoài con số 33, in thành dòng riêng. 07:03: mã 1006, mạng hỏng 266 phút. 18:13: mã 1000, chỉ lượt hỏi
      lúc hẹn tới hạn bị hỏng. Bản trước vòng phải chết với đúng dấu trên máy thật: `restartPending=false`, `reconnectAttempts=1`, `linked=false`. Vì
      sao lượt hỏi 18:13 hỏng thì chưa biết, nên ca ấy chạy với cả năm dạng lỗi mạng và lỗi máy chủ.
- [ ] Đo thời gian, chia phần tới khi một lượt khoảng một phút. Commit.

Bản nháp 29/12 tối, trước Cổng 1.5: `HP_BAN_VA=khong bash collector/openclaw/tests/hoi-phien/chay.sh tu-noi-lai` cho 33/33 ca và 7/7 dạng của hai ca thật đều
đỏ đúng câu, đối chứng dương xanh, 22 giây một lượt. Chiều xanh chưa đo được vì chưa có bản vá.

## Việc 2. Bản vá (ZV) — phục vụ E1–E6; `independent: true`

**Tệp:** tạo `collector/openclaw/hoi-phien-s03-extension.patch`. Trong bản dựng tạm, bản vá sửa:

- `extensions/zalouser/src/zalo-js.ts`, thêm:
  `export async function queryZaloSession(profileInput?: string | null): Promise<"linked" | "not-linked" | "unknown">`
- `accounts.ts`, thêm: `export async function queryZcaLinkState(profile: string): Promise<"linked" | "not-linked" | "unknown">`
- `shared.ts`: `isLinked` gọi `queryZcaLinkState`; không chỗ nào khác đổi.
- `zalo-js.session-query.test.ts`: test đơn vị của hàm mới.

**Bảng quyết định của `queryZaloSession`:**

| Bước | Kết quả | Trả về | Làm thêm |
|---|---|---|---|
| Đọc kho phiên, không nuốt lỗi | ném lỗi | `unknown` · `kho-loi` | |
| | không có phiên | `not-linked` · `kho-trong` | |
| Chưa có phiên trong bộ nhớ: đăng nhập, trần 12 giây | lỗi lớp `ZcaApiError`, câu «Đăng nhập thất bại» | `not-linked` · `tu-choi` | |
| | mọi lỗi khác | `unknown` · `mang`, `qua-gio` hoặc `may-chu` | không bỏ phiên |
| Hỏi tài khoản, trần 12 giây | được | `linked` | lưu phiên như bản cũ: chỉ ghi khi phiên đổi, ghi hỏng thì bỏ qua (sửa 29/12 tối, xem dưới) |
| | lỗi lớp `ZcaApiError` có mã số, đang có kết nối sống | `not-linked` · `tu-choi` | bỏ phiên trong bộ nhớ như bản cũ |
| | như trên, không có kết nối sống, phiên có từ trước lượt hỏi | theo kết quả đăng nhập lại | bỏ phiên, đăng nhập đúng một lần bằng phiên lưu rồi hỏi lại một lần |
| | như trên, phiên vừa đăng nhập trong lượt này | `not-linked` · `tu-choi` | không đăng nhập thêm |
| | mọi lỗi khác | `unknown` | không bỏ phiên, không tắt kết nối |

**Sửa 29/12 tối.** Bảng đầu viết «lưu hỏng → `unknown`» ngay cạnh «như bản cũ», hai vế trái nhau. ZV theo vế sau nên bản vá ghi kho phiên mỗi phút, 61 lần
một giờ khi kênh khoẻ; bản trước vòng ghi 0 lần. Hỏi được tài khoản là phiên còn dùng được, nên giữ đúng cách lưu cũ.

Kết quả khác `linked` thì ghi đúng một dòng, mức cảnh báo, qua bộ ghi nhật ký của gateway: «phiên S03: mất phiên, loại tu-choi» hoặc «phiên S03: chưa hỏi được
phiên, loại qua-gio». Chỉ in mã loại; không in câu lỗi gốc.

- [ ] Test đơn vị cho từng hàng của bảng: viết, thấy đỏ, viết mã, thấy xanh.
- [ ] Hàm cũ `checkZaloAuthenticated` không đổi và không gọi hàm mới.
- [ ] Xuất tệp vá từ bản dựng tạm; `git apply --check` trên bản dựng sạch có mã album; bộ test có sẵn của plugin không ít ca đạt hơn trước.
- [ ] Đẩy nhánh `zcode/zv-hoi-phien`, báo XONG kèm số ca và kết quả `chay.sh tu-noi-lai` nếu Việc 1 đã lên nhánh.

## Việc 3. Mất phiên và nhật ký (LL) — phục vụ E2, E3; `independent: false`

**Tệp:** tạo `mat-phien.test.ts`, `nhat-ky.test.ts`, `chu-bo-canh-do.sh` trong thư mục đo.

- [ ] Bảy ca của E2; đếm số lần đăng nhập, so với bản trước vòng.
- [ ] Mười dạng của E3: số dòng bằng số lượt hỏi hỏng; dữ liệu phiên gài sẵn xuất hiện 0 lần; danh sách chữ rút từ chính script bộ canh.
- [ ] Bốn bản phá ghim trong E2, E3 đều đỏ đúng câu. Commit.

## Việc 4. Năm chỗ hỏi khác và khoá gửi tin (LL) — phục vụ E4, E5; `independent: false`

**Tệp:** tạo `cho-khac.test.ts`, `khoa-gui.sh`, `rao.sh`, `lenh-gia/` trong thư mục đo.

- [ ] 20 ca của E4, so giá trị trả về giữa hai bản; bộ test có sẵn của plugin so số ca đạt với nền.
- [ ] `rao.sh` trước hết tự chứng: lệnh giả đứng trước lệnh thật, rào chặn mạng và ghi. Chưa chứng thì không chạy bộ canh.
- [ ] Bảy lớp, mỗi lớp một bản phá, đỏ đúng câu. So băm cấu hình thật và PID gateway thật trước, sau. Commit.

## Việc 5. Diễn tập cài và lùi (LL) — phục vụ E6; `independent: false`

**Tệp:** tạo `dien-tap.sh`, mượn cách làm của `tests/ma-album/dien-tap-lui.sh` mà không sửa tệp ấy.

- [ ] Bản «đang cài» trong diễn tập là bản dựng chỉ có mã album. Cài: chỉ thay `dist`. Lùi: `diff -r` rỗng.
- [ ] Hai chiều đỏ: tệp vá hỏng một dòng; bỏ mã album. Commit.

**Bản soát độc lập, tối 29/12.** Một tác tử chưa thấy bản vá đọc phép đo, tìm ra ba lỗ chặn chấm và bảy chỗ nên sửa. Đã vá: thêm 12 ca hỏng giữa chừng
(đăng nhập được mà hỏi tài khoản hỏng; bước hai trả 503 hay rỗng; kho lỗi ở lần đọc sau); so số dòng nhật ký với số lượt hỏi ở mọi ca; lỗi không ai bắt làm đỏ;
kho giả theo đúng ngăn và khoá; phiên cũ bị máy chủ từ chối sau khi quét QR; bộ soát bản vá chặn dòng nhập lạ, câu lệnh lúc nạp tệp, đường ghi khác. Chiều đỏ
thử bằng năm bản vá sai và bốn bản dựng sai, đều bị bắt. Còn lại, khai rõ: lịch và hạn 7 giây của vòng sức khoẻ, cùng `startAccount`, là bản chép trong khung;
lệnh trạng thái chỉ đo lúc gateway tắt.

**Phép đo đã đủ sáu chế độ, tối 29/12, trước khi có bản vá của ZV.** Mỗi chế độ dưới 65 giây. LL thử chiều xanh bằng một bản mẫu viết theo bảng quyết định,
để ở thư mục nháp, không nộp và không gửi ZV. Ba điều khác lúc viết kế hoạch:

- Bộ test có sẵn của plugin chạy bằng đúng cấu hình của kho gateway thì nạp đủ 24 tệp, 216 ca xanh; nền 153 ca là do chạy sai cấu hình.
- Khi gateway tắt, chỉ lệnh «channels status» dạng chữ hỏi phiên trong tiến trình lệnh; các lệnh dạng JSON không hỏi. Phép đo dùng lệnh chữ làm đối chứng
  dương: dòng mới ra luồng lỗi, 0 dòng ở luồng ra.
- `rao.sh` tự chứng ở mỗi lượt; lượt thử đầu nó bắt được một luật rào viết sai trước khi bộ canh chạy lần nào.

## Việc 6. Hồ sơ áp (ZV viết, LL soát) — phục vụ E7; `independent: false`

**Tệp:** tạo `_acceptance/va-goc-bo-hen-khoi-dong-lai/ap.md`.

- [ ] Đủ năm thứ: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau. Hai câu bắt buộc: khởi động lại gateway cần lời riêng của Mạnh ngay lúc
      làm; bản vá không cứu ca phiên bị đẩy ra.
- [ ] Lệnh kiểm sau gồm năm điều đã dùng hai lần ngày 29/12, và phép đếm 14 ngày của hợp đồng.
- [ ] Ghi rõ: cài xong thì lời thường trực «mở riêng kênh» của Mạnh hết hiệu lực.

## Việc 7. Gom, soát, chấm (LL)

- [ ] Gom nhánh của ZV vào nhánh vòng; soát từng hàng của bảng quyết định với mã; gửi trả nếu thiếu.
- [ ] Một tác tử chưa thấy bản vá đọc phép đo: ca nào xanh mà không chứng gì, chiều đỏ nào đỏ vì lý do khác. Sửa xong mới chấm.
- [ ] Chạy sáu chế độ, `/verify`, bốn lượt quét rào, rồi xin khoá `s4` với số phút đo được và chấm; tránh 22:00–02:55. Trình Cổng Bằng chứng.

## Review Focus

- Kết nối đóng đúng lúc lượt hỏi mỗi phút đang chạy: hai lượt hỏi chồng nhau → không đăng nhập hai lần, không tắt kết nối vừa lên. Ca ở Việc 1.
- Máy chủ trả lỗi có mã số nhưng là lỗi tạm khi hỏi tài khoản → rơi vào hàng «từ chối», đăng nhập lại đúng một lần; đăng nhập được thì kênh không đứng.
  Ca ở Việc 3.
- Kho phiên đọc được ở lần đầu, lỗi ở lần đọc trong bước đăng nhập → `unknown`, không phải `not-linked`. Ca ở Việc 2.
- Lệnh trạng thái chạy ngoài gateway → dòng nhật ký không lẫn vào JSON. Ca ở Việc 3.
- Quét QR trong lúc «chưa hỏi được» → phiên mới thắng, kênh lên. Ca ở Việc 3.
