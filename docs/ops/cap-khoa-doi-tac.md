# Cấp khoá VNRE Data API cho một đối tác

Quy trình cho owner, việc chưa có mã. Viết 14/12/2026 từ mã trên `main` ở `ca870d716` (PB31 đã gộp). Căn cứ:

- ROADMAP §3 mục 65 (khách API) và mục 76 (cổng nhà phát triển `vnre.io`);
- đặc tả PB14 `docs/superpowers/specs/2026-12-02-data-api-kiem-khoa-khach-tu-db-design.md`;
- đặc tả PB16 `docs/superpowers/specs/2026-12-02-ops-khach-api-design.md`;
- kế hoạch PB31 `docs/superpowers/plans/2026-12-13-data-api-khoa-thu-du-lieu-mau.md`.

Mỗi bước ghi thật (cấp khoá, ghi DB cloud, triển khai) do owner tự làm, hoặc có lời riêng của owner cho đúng bước đó (AGENTS.md luật 6, ROADMAP §3 mục 65).
Khoá thô không bao giờ vào kho, sổ, kênh tin hay chat.

---

## 0. Điều kiện trước khoá thật đầu tiên

Soát đủ sáu điều kiện, theo thứ tự. Thiếu một điều kiện thì chưa cấp khoá thật.

| # | Điều kiện | Lệnh hoặc chỗ kiểm |
|---|---|---|
| 1 | **PB36 đổi tên VNRE Data API** đã gộp. Từ PB36, khoá mang họ `vnre_live_…` (thật) hoặc `vnre_test_…` (thử), dài 53 ký tự, DB lưu 16 ký tự đầu. Khoá họ cũ `ohk_` bị 401 trước khi data-api đọc DB. | `gh pr view 768 --json state` trả `MERGED` |
| 2 | App Ops chạy bản có PB36: trang Khách API cấp khoá `vnre_live_…`. | Bản Production của app trên Vercel dựng từ commit gộp PB36 hoặc mới hơn. |
| 3 | data-api bản PB36 đã lên `vnre.io`. Lần đẩy đầu sang kho công khai `vnre-data-api` (`sync-public --lan-dau`, đẩy ép) cần lời riêng. | `curl -s https://vnre.io/openapi.json \| grep -o '"title":"[^"]*"'` in `VNRE Data API` |
| 4 | **PB37 đổi không gian tên mã nhà** đã gộp và áp trên DB máy thu và cloud, để không đối tác nào lưu mã nhà khuôn cũ. | `/v1/properties` chỉ trả mã dạng `urn:vnre:upi:1:VN:…` |
| 5 | **PB38 triển khai bản mẫu** đang chạy. Đối tác mới dùng dữ liệu mẫu trước (mục 76 câu 3). | `curl -s https://sandbox.vnre.io/health` trả `"status":"ok"` |
| 6 | Owner đã cho lời riêng «cấp khoá thật đầu tiên». | — |

Nếu kho khoá trên cloud thiếu, `vnre.io` trả 503 `AUTH_NOT_CONFIGURED` cho mọi khoá, còn trang Ops hiện «Kho khách API chưa dựng ở đây».

**Ảnh chụp 16/12/2026** (đổi sau ngày này thì soát lại). Khoá thật đầu tiên đã cấp ngày này, owner tự bấm trên Ops cloud:

| Việc | Trạng thái |
|---|---|
| 1. PB36 | PR #768 gộp 14/12. |
| 2. App Ops | Bản Production trên Vercel (project `onehub-invest`) dựng từ commit gộp #779, có cả #768 và #772. Trang Khách API cấp khoá `vnre_live_…`. |
| 3. `vnre.io` | `/openapi.json` in `"title":"VNRE Data API"`. |
| 4. PB37 | PR #772 gộp 15/12, áp máy thu và cloud. Trên cloud, `registry_buildings` có 938 mã, cả 938 đúng khuôn `urn:vnre:upi:1:VN:`, 0 mã khuôn `urn:onehub:`. `/v1/properties` trên `vnre.io` trả 503 `DIRECTORY_UNAVAILABLE` (đo bằng khoá thật): cloud chưa có bảng `buildings`, `units`, nên API chưa trả mã nhà nào. |
| 5. PB38 | `sandbox.vnre.io/health` trả `{"status":"ok","version":"0.2.0"}`. |
| 6. Lời owner | Owner gõ ngày 16/12, ở phiên giữ việc. |
| Vai owner trên cloud | Trước 16/12 cloud không có tài khoản `owner` nào, chỉ một `admin`, nên trang Khách API chỉ hiện «Chỉ Chủ sở hữu thêm khách và cấp khoá.» và không có nút «Thêm khách». Ngày 16/12, theo lời riêng của owner, tài khoản ấy được nâng lên `owner` (một câu `UPDATE users` qua Management API). |
| Khách đầu tiên | Một khách loại «Nội bộ»: L0–L3, 50.000 lượt mỗi ngày, 20.000 tin có liên hệ mỗi ngày (mặc định của loại «Nội bộ»; «Đối tác» là 5.000 và 2.000). |
| Đo bằng khoá thật | `/v1/me` 200, `environment: live`. `/v1/listings?limit=200` 200, trả 200 tin, `media` khác null 0 tin (0%), chờ PB40; trang ấy 0 tin mang khối liên hệ. `kind=sale` và `kind=rent_lt` (mỗi loại 200 tin): `media` khác null 0%, cả 200 tin mang khối liên hệ `listAgent`, 17 và 29 tin có tên dự án. `/v1/properties?project=1` trả 503 `DIRECTORY_UNAVAILABLE`, 0 mã nhà. Sau hai lượt đo, `/v1/me` ghi 4 lượt gọi, 400 tin có liên hệ. |
| PB32 (nút cấp khoá thử trên Ops) | Chờ điều kiện. |

---

## 1. Tạo bản ghi khách: dùng màn Ops

Làm ở **trang Khách API trên Ops cloud**: `/ops/api-clients`, nhóm «Quản trị» → «Khách API». Đừng dùng lệnh cho việc này.

- Chỉ **owner** tạo khách, cấp khoá và sửa thoả thuận. Admin chỉ xem, thu hồi khoá và tắt khách.
- Mở bằng trình duyệt có phiên Ops của owner.
- Bấm «Thêm khách» rồi điền:
  - **Tên tổ chức** (1–200 ký tự);
  - **Loại khách**: «Đối tác»;
  - **Người liên hệ** và **Thư điện tử liên hệ**.
- Lưu là tạo luôn ba thứ trong một giao dịch, có ghi `ops_audit`:
  - khách;
  - thoả thuận mặc định: lớp L0–L3, 5.000 lượt mỗi ngày, 2.000 tin có liên hệ mỗi ngày;
  - **khoá đầu tiên**.

  Tức là bấm «Thêm khách» đã là **cấp khoá thật** (xem bước 2a).
- «Thoả thuận» trong hệ thống chỉ là lớp dữ liệu cộng hai hạn mức. Văn bản thoả thuận đã ký với đối tác không lưu ở đây, owner giữ ở chỗ riêng.
- Lệnh `npm run khoa:tao` không ghi người liên hệ. Lệnh này để cho bản tự dựng, cho test và cho bản mẫu (bước 2b), không dùng để ghi khách thật lên Supabase.

Nếu trang hiện «Kho khách API chưa dựng ở đây», dừng lại và báo giám sát.

Nếu trang hiện «Chỉ Chủ sở hữu thêm khách và cấp khoá.» và không có nút «Thêm khách», tài khoản đang đăng nhập chưa ở vai `owner` (góc tài khoản ghi «Quản trị»). Nâng vai là ghi DB cloud, cần lời riêng của owner. App đọc vai từ DB mỗi lượt tải trang, nên tải lại trang là thấy nút.

---

## 2. Cấp khoá

### 2a. Khoá thật (dữ liệu thật) trên Ops

| | |
|---|---|
| Máy | Máy nào cũng được: trình duyệt mở Ops cloud, đăng nhập bằng tài khoản owner. |
| DB | Supabase (cloud). Bấm là ghi DB cloud, nên chỉ làm khi đủ điều kiện ở mục 0. |
| Lối | **Khách mới**: «Thêm khách» (khoá đầu đi kèm). **Khách đã có**: mở hàng khách → «Cấp thêm khoá». |
| Lớp và hạn mức | Mặc định của đối tác: L0–L3, 5.000 lượt mỗi ngày, 2.000 tin có liên hệ mỗi ngày (mục 65 câu 5, 7c, 8). Muốn đổi thì mở hàng khách → «Sửa thoả thuận». Phải chọn ít nhất một lớp. Lượt gọi phải lớn hơn 0. Tin có liên hệ đặt **0** là không trả tên và số người bán. Bỏ L3 là chặn hẳn khối liên hệ. Hạn mức tin có liên hệ tính chung cho mọi khoá của khách. |
| Bằng chứng | Hộp «Khoá mới» hiện khoá đầy đủ **một lần** («Khoá chỉ hiện lần này»), kèm nút chép và nút «Đã chép, đóng». Đóng hộp hoặc tải lại trang thì không xem lại được: DB chỉ giữ băm SHA-256 và 16 ký tự đầu (sau PB36). |

Khoá thật đầu tiên nên cấp cho **một khách nội bộ của chính owner**, rồi kiểm `/v1/me` (bước 4). Kiểm như vậy chứng minh Ops và `vnre.io` đọc cùng một DB. Sau đó mới cấp cho đối tác.

### 2b. Khoá thử (dữ liệu mẫu) bằng lệnh, sau khi PB38 chạy

Ops chưa có nút cấp khoá thử (PB32). Khoá thử nằm trong **DB riêng của bản mẫu**, không nằm trên Supabase thật.

- **Máy:** Mac mini, checkout chính `~/dev/onehub-invest` ở `main` đã có PB36. Có PB36 thì khoá in ra là `vnre_test_…`, chưa có thì ra `ohk_test_…`, họ sắp bị từ chối.
- **DB:** chuỗi kết nối DB bản mẫu của PB38. Gõ vào biến của shell, không dán vào chat hay tệp trong kho. Ghi vào DB bản mẫu cũng là ghi DB cloud, nên owner tự chạy.

```bash
cd ~/dev/onehub-invest/data-api
read -s "?Chuỗi kết nối DB bản mẫu: " DATABASE_URL; export DATABASE_URL; echo
npx tsx scripts/tao-khoa.ts --org "Tên đối tác" --kind partner --by "<email owner>" --thu --het-han 2027-01-31T00:00:00Z | pbcopy
unset DATABASE_URL
```

- Dùng `npx tsx` chứ không dùng `npm run khoa:tao`, vì `npm run` in thêm dòng tiêu đề vào stdout.
- Khoá ra stdout đúng một dòng. `| pbcopy` đưa khoá thẳng vào clipboard, không hiện trên màn, không nằm trong lịch sử cuộn.
- stderr in một dòng gồm mã khách, mã thoả thuận, mã khoá. Dòng này không chứa khoá.
- Nếu không có `--layers`, `--quota-goi`, `--quota-lien-he` thì lệnh lấy mặc định của đối tác như trên. Muốn đổi thì thêm `--layers L0,L1,L2` hoặc `--quota-lien-he 0`.
- `--het-han` không bắt buộc. Nên đặt cho khoá thử.

---

## 3. Đưa khoá cho đối tác: một lần, an toàn

1. Chép khoá ngay khi hộp «Khoá mới» hiện (hoặc khi lệnh in ra clipboard). Dán thẳng vào **một liên kết bí mật dùng một lần** của trình quản lý mật khẩu, loại «Send» hoặc «Share»: xem một lần, hết hạn 24–72 giờ. Gửi liên kết tới đúng **thư điện tử liên hệ** đã ghi cho khách.
2. Gửi riêng qua một kênh khác (điện thoại, Zalo với người liên hệ) **16 ký tự đầu** của khoá, để đối tác đối chiếu khoá nhận đúng. 16 ký tự này không đủ để gọi API.
3. Xoá clipboard: `pbcopy < /dev/null`.
4. Sổ của owner (nếu ghi) chỉ có tiền tố, ngày cấp và người nhận. **Không bao giờ** ghi khoá thô.
5. **Không** qua: GitHub (issue, PR, commit), kênh điều phối `onehub-coord`, chat với Claude hay bất kỳ phiên nào, email thường có khoá trong thân thư, ảnh chụp màn hình.
6. Nghi khoá lộ: «Thu hồi» ngay rồi cấp khoá mới (bước 5). Lỡ đóng hộp trước khi chép thì cũng vậy: thu hồi khoá đó và cấp khoá khác.

---

## 4. Đối tác tự kiểm bằng `/v1/me`

Tài liệu cho đối tác: `https://vnre.io/docs` (đang chạy, trả 200).

```bash
export VNRE_API_KEY='<khoá vừa nhận>'
curl -s https://vnre.io/v1/me -H "Authorization: Bearer $VNRE_API_KEY"
```

Header `X-API-Key: $VNRE_API_KEY` dùng thay được. Khoá thử gọi bản mẫu: `https://sandbox.vnre.io/v1/me`. Địa chỉ này chỉ có sau PB38.

Đúng thì nhận **200** với `data` gồm:

- `environment`: `live` cho khoá thật, `test` cho khoá thử;
- `layers`, ví dụ `["L0","L1","L2","L3"]`;
- `quota`: `dailyCalls`, `dailyContactListings`;
- `usage`: `calls`, `contactListings`, `callsRemaining`, `contactListingsRemaining`, `resetsAt`. Ngày tính theo giờ Việt Nam.
- `key.expiresAt`.

Rồi gọi một đường dữ liệu: `curl -s https://vnre.io/v1/markets -H "Authorization: Bearer $VNRE_API_KEY"`.

| Nhận | Nghĩa |
|---|---|
| 401 `UNAUTHORIZED` | Khoá sai, đã thu hồi, quá hạn, hoặc khách đã tắt. Hệ thống cố ý không nói lý do nào. |
| 401 `KEY_ENVIRONMENT_MISMATCH` | Khoá thử gọi `vnre.io`, hoặc khoá thật gọi bản mẫu. |
| 403 `LAYER_NOT_GRANTED` | Thoả thuận không mở lớp của đường đó. |
| 429 | Hết lượt gọi trong ngày. Header cho biết lúc gọi lại được. |

---

## 5. Thu hồi hoặc tắt

Trên Ops, mở hàng khách → Sheet chi tiết. Mỗi thao tác qua hộp xác nhận và ghi `ops_audit`.

- **Thu hồi** một khoá: chặn ngay ở DB. data-api giữ đệm 30 giây, nên muộn nhất 60 giây khoá trả 401.
- **Xoay** (owner): cấp khoá mới, hiện một lần. Khoá cũ còn dùng được 24 giờ để đối tác kịp đổi. Muốn cắt ngay thì thu hồi khoá cũ.
- **Tắt khách**: chặn mọi khoá của khách một lần. Mở lại bằng «Bật lại khách» (owner).
- **Sửa thoả thuận**: bớt lớp hoặc hạ hạn mức mà không đổi khoá.
- Kiểm sau: gọi `/v1/me` bằng khoá cũ sau 60 giây, phải nhận 401.

Khoá thử (DB bản mẫu, Ops không thấy) thu hồi bằng một câu trên DB bản mẫu. Owner tự chạy, tiền tố lấy ở dòng stderr hoặc ở sổ:

```sql
UPDATE api_keys SET revoked_at = now(), revoked_by = '<email owner>' WHERE key_prefix = '<16 ký tự đầu>' AND revoked_at IS NULL;
```

---

## Việc cần lời riêng của owner (mỗi việc một lời)

- Cấp khoá thật đầu tiên.
- Lần đẩy đầu `sync-public --lan-dau` sang `vnre-data-api`.
- Dựng project Vercel và DB của bản mẫu, gắn `sandbox.vnre.io` (PB38).
- Cấp khoá thử thật đầu tiên trên DB bản mẫu.
- Áp PB37 lên DB máy thu và cloud.
