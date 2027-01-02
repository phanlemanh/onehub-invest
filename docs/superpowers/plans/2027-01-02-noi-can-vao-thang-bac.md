# DO5 nối căn vào thang bậc: kế hoạch thi công

> **Cho agent thi công:** dùng superpowers:executing-plans, làm từng việc theo thứ tự; bước có ô `- [ ]` để đánh dấu.

**Mục tiêu:** báo cáo mỗi sáng đếm đúng số căn S03 đã gắn, và dòng «đạt bậc đích» đếm theo khung 08/11.

**Cách làm:** migration 194 vá hai thân hàm đang chạy để đọc view `offer_unit` một lần cho cả tập; báo cáo tính dòng «đạt bậc đích» thẳng từ hai
nguồn ấy. Không thêm bảng, cột, lịch chạy hay thư viện.

**Nền:** PostgreSQL (hàm SQL, khối DO), Node `.mjs`, `node --test`.

**Căn cứ:** `docs/superpowers/specs/2026-12-30-noi-can-vao-thang-bac-design.md`; hợp đồng `_acceptance/noi-can-vao-thang-bac/contract.md` (Mạnh duyệt phạm vi 02/01/2027).
Hạng T3: kế hoạch này chờ Mạnh duyệt ở Cổng 1.5 rồi mới viết mã.

## Người dùng thấy gì khác

| Người dùng thấy gì khác | Đụng đâu | Phục vụ tiêu chí |
|---|---|---|
| Báo cáo sáng ghi khoảng 38 căn ở bậc 3 trở lên, hôm nay ghi 0 | `194_noi_can_vao_thang_bac.sql` | AC-1 đến AC-4, AC-6, AC-7 (tính bậc đúng, nhanh, lùi được) |
| Báo cáo sáng ghi 78 tin S03 đã gắn căn, và nói tin nào chưa được tính vì thiếu gì | `scripts/bao-cao-ngay.mjs` | AC-5 (câu chữ của báo cáo) |
| Dòng «đạt bậc đích» tách từng loại nhà, chỉ tính S03, chưa có đích | `scripts/lib/bao-cao-ngay.mjs`, `muc-tieu.json` | AC-10 (khung 08/11) |
| Trong bảy ngày đầu, báo cáo nói số nhảy vì đổi cách đếm | `scripts/bao-cao-ngay.mjs` | AC-5, AC-10 |
| Không thấy gì khác: các phép kiểm đã ký vẫn đo đúng thứ chúng hứa | bốn bộ kiểm, một tệp giả dùng chung | AC-8 (16 lệnh kiểm cũ) |

## Ràng buộc chung

- Chỉ DB máy thu. Không cloud, không cổng Invest, không `/ops` ngoài con số của dòng chuyển bậc đã có.
- Không sửa migration đã commit. Không sửa `_acceptance/config.yaml`.
- Hỏi-1 (đã duyệt): bốn bộ kiểm chỉ đổi cách dựng dữ liệu giả, mọi câu `assert` giữ nguyên từng chữ.
- Hỏi-2 (đã duyệt): `scripts/bao-cao-ngay.test.mjs` chỉ đổi số NS1 ở dòng 92, từ 5 thành 2. Dòng 90, 95, 98 và mọi kỳ vọng NS1b, NS3 giữ nguyên.
- Hai đoạn phải còn nguyên chữ trong `unit_data_level()`: đoạn có dấu `129 (NB10 AC-8)`, và đoạn hai mốc giá mà `pipeline/scripts/trang-thai-roundtrip.mjs:91` tìm.
- Trần đọc trọn `data_level_units()`: theo bản nháp AC-6 ở cuối tệp (trung vị không chậm thêm quá 2 giây, chậm nhất không quá 10 giây), khi Mạnh đồng ý.
- Mọi phép đo cần Postgres chạy trên M5, DB của riêng lượt. Mac mini chỉ chạy test thuần.
- Lệch số so với hợp đồng thì dừng và báo giám sát, không đổi điều phải đạt.

## Chỗ dễ sai, mỗi chỗ một ca kiểm

| Tình huống | Điều phải thấy | Ca nằm ở |
|---|---|---|
| DB của bộ kiểm cũ là bản chép máy thu, sau 194 có sẵn 38 căn thật | Bộ thang bậc vẫn bắt đầu từ 0 căn như đã ký, vì tệp giả thay view ngay đầu giao dịch | Việc 3 |
| Migration 129 được nạp lại sau 194 (bộ kiểm của `agent/` làm thế) | Thân hàm không đổi, dấu 194 còn | Việc 2 |
| Áp, lùi rồi áp lại trong cùng ngày | `ops_audit` có hai dòng; báo cáo lấy dòng mới nhất | Việc 4 |
| Mã đã gộp nhưng 194 chưa áp | Báo cáo chạy xong, ghi «chưa nối», không so với hôm trước | Việc 4 |
| Tệp trạng thái hôm trước do bản cũ ghi, không có dấu cách đếm | Coi là cách đếm cũ: không in biến động cho NS1, NS2 | Việc 4 |

## Việc 1: đo thân cũ và bản nháp trên M5

**Tệp:** `_acceptance/noi-can-vao-thang-bac/rang/do-truoc/` (đã viết, ở `93034514a`). **Phục vụ:** E6. **independent:** true.

- [x] Chạy `bash _acceptance/noi-can-vao-thang-bac/rang/do-truoc/chay.sh` ở một khe phụ M5. Đạt khi in đủ ba lần thân cũ, ba lần bản nháp, số căn theo bậc.
- [x] Ghi số vào mục «Số đo trước» ở cuối tệp này.

Kết quả: cả hai thân quá trần 2 giây cũ; xem «Số đo trước» và «Bản nháp AC-6 và E6» ở cuối tệp.

## Việc 2: migration 194, tệp lùi, ca kiểm trên dữ liệu dựng

**Tệp:**
- Tạo `db/migrations/194_noi_can_vao_thang_bac.sql`, `db/migrations/lui/lui-194.sql`, `pipeline/tests/noi-can-thang-bac.itest.mjs`
- Dùng lại `pipeline/tests/offer-unit-gom-fixture.mjs` (`napFixture(c)`, `KY_VONG`), không sửa

**Phục vụ:** E1, E2, E7. **independent:** false.

**Giao cho việc sau:** chuỗi dấu `194 (DO5)` có trong thân cả hai hàm; dòng `ops_audit` với `action = 'thang-bac:noi-can'`, `env = 'local'`.

- [ ] Viết ca kiểm trước, trên cụm trống (`--chay-trong`), mỗi ca một giao dịch rồi huỷ:
  - `AC-1 tám ô`: theo `KY_VONG`, chỉ hai ô `can-*` thành căn; thêm hai tin cùng căn ra một căn có hai tin; tin gắn căn thiếu diện tích vẫn là tin ở B0.
  - `AC-1 rút phát biểu`: rút của căn một tin thì căn rời, tin trở lại; rút một trong hai tin thì căn ở lại.
  - `AC-2 một đơn vị`: tập tin sống bằng đúng tập `offer_ids` trải ra, 0 vắng, 0 lặp, có một tin loại nhà ghi tạm và nó là đơn vị tin.
  - `AC-7 áp lại`: áp 194 lần hai, rồi nạp lại 129: hai định nghĩa không đổi, không thêm dòng `ops_audit`.
  - `AC-7 lùi`: sau `lui-194.sql`, hai định nghĩa bằng từng chữ bản chụp trước khi áp.
  - `AC-7 dừng`: đoạn cần thay vắng, hoặc có hai lần → lỗi bắt đầu bằng `194:`, định nghĩa không đổi, kể cả hàm còn lại.
- [ ] Chạy khi chưa có 194: các ca AC-1 đỏ với «0 căn trong thang».
- [ ] Viết 194 theo bản nháp `194-nhap.sql`, thêm bốn điều: thân đã có dấu thì bỏ qua hàm ấy; kiểm đủ mọi đoạn của cả hai hàm rồi mới đổi hàm nào; chèn một dòng
  `ops_audit` chỉ khi có thân đổi; `COMMENT ON FUNCTION offer_unit_key(text)` ghi «không còn ai dùng, đọc offer_unit».
- [ ] Viết `lui-194.sql` theo khuôn `lui-190.sql` (một giao dịch, `lock_timeout` 5 giây): thay ngược đúng bốn đoạn, trả chú thích cũ của `offer_unit_key`. Chạy khi
  không có dấu 194 thì không đổi gì.
- [ ] Chạy lại trên M5: mọi ca xanh. Commit.

## Việc 3: bốn bộ kiểm cũ giả việc gắn căn bằng view

**Tệp:**
- Tạo `pipeline/tests/gia-gan-can.mjs`
- Sửa `pipeline/scripts/thang-bac.itest.mjs`, `pipeline/scripts/do-hang-ngay.test.mjs`, `agent/tests/ghi-tam.test.ts` (ca E8), `_acceptance/doi-gia-cung-can/probes/gt6-db.mjs` (pha «b5»)
- Sửa `app/scripts/bac-dem-sql.ts`

**Phục vụ:** E8. **independent:** true so với việc 4.

**Giao diện của `gia-gan-can.mjs`:**
- `giaGanCan(c, cap = [])`: thay view `offer_unit` bằng một bảng thường tạo trong giao dịch của bên gọi; `cap` là `[[offer_id, unit_key], …]`; gọi lại thì thêm cặp. Bảng
  tạm không dùng được vì view thường không trỏ vào nó. Cột và kiểu đúng như view thật: `offer_id, status, muc, building_key, stack_key, floor, unit_key`.
- `boGanCan(c, offerIds)`: gỡ cặp.
- `napThang(c)`: nạp 087, 105, 129, 194 theo thứ tự rồi kiểm hai thân có dấu; thiếu thì ném «đang đo thân cũ». Trả chuỗi dấu để bộ kiểm in ra.

- [ ] `thang-bac.itest.mjs`: `trongGiaoDich` gọi `napThang` thay cho chỉ nạp 087, rồi `giaGanCan(c)` rỗng. Nhờ vậy câu «unit_data_level phải rỗng» của TB-AC-3 vẫn đúng trên bản chép có 38 căn.
  Ca «chưa áp 087» (`nap087: false`) giữ nguyên.
- [ ] `do-hang-ngay.test.mjs`: `trongGiaoDich` gọi `napThang`; `can`, `boGan` dùng tệp chung.
- [ ] `ghi-tam.test.ts` ca E8 và `gt6-db.mjs` pha «b5»: thay câu `CREATE OR REPLACE FUNCTION offer_unit_key` bằng `giaGanCan`.
- [ ] `bac-dem-sql.ts`: thêm phần đếm căn viết riêng (đọc `offer_unit`, `units`, năm trường lõi, loại nhà ghi tạm), bớt tin đã vào căn khỏi phần tin. Không gọi `unit_data_level()` hay
  `data_level_units()`. DB chưa có 194 thì phần căn rỗng.
- [ ] So với merge-base: số và chữ của mọi dòng `assert` trong bốn tệp không đổi. `npx tsc --noEmit` ở `agent/` và `app/` không thêm lỗi. Commit.

## Việc 4: báo cáo ngày

**Tệp:** sửa `scripts/lib/bao-cao-ngay.mjs`, `scripts/bao-cao-ngay.mjs`, `scripts/bao-cao-ngay/muc-tieu.json`, `scripts/bao-cao-ngay.test.mjs`.

**Phục vụ:** E5, E10. **independent:** true so với việc 3.

**Giao diện:**
- `loaiBacDich(r)` → `{ loai, dat }` cho một dòng `{unit, source, property_type, data_level, muc, status, co_so_nha}`. Mã loại: `can-ho-dung-can` (đạt từ B5), `can-ho-toi-truc` (từ B2),
  `can-ho-chua-toi-truc` (không đạt), `nha-dat-co-so-nha` (từ B4), `nha-dat-khong-so` (từ B2), `loai-khac` và `s06` (in riêng, không cộng). Tin `muc = 'can'` mà vẫn là tin: đếm
  riêng «gắn căn chưa được tính», không đạt. Căn là nhà, đất: đạt từ B4. `co_so_nha` là `sale_offers.street_number` có chữ; hôm nay không tin S03 nào có.
- `demNs1(rows)` giữ tên và khuôn trả `{NS1, NS1b}`; NS1 đi qua `loaiBacDich`, NS1b như cũ.
- `gom()` trả thêm `ngu.noiCan = { daNoi, ngayNoi, trongBayNgay }`, `ngu.bacDich` (đạt và tổng từng loại), `ngu.canChuaTinh` (số tin, trường thiếu), `ngu.cachDem = { NS1: "khung-0811", NS2: "offer_unit" }`.

- [ ] Viết test thuần trước, chạy được trên Mac mini: bảng loại × bậc × có số nhà của `loaiBacDich`; dòng 92 đổi thành `{ NS1: 2, NS1b: 5 }`; hôm trước không có `cachDem` thì NS1, NS2 không có biến
  động; «chưa nối» thì NS1 là `null` và báo cáo không in số; ngày 0 đến 6 có câu ngày nối, ngày thứ tám không.
- [ ] «Đã nối» xét bằng dấu `194 (DO5)` trong `pg_get_functiondef` của cả hai hàm; `ngayNoi` là ngày giờ Việt Nam của dòng `ops_audit` mới nhất. Một câu đọc `data_level_units()` nối `offer_unit` một
  lần và `sale_offers.street_number`, trong giao dịch chỉ đọc sẵn có.
- [ ] `so.NS2` đếm tin S03 có `muc = 'can'` trong `offer_unit`, không còn đọc `property_offers`.
- [ ] `muc-tieu.json`: NS1 đổi tên thành «Đơn vị S03 đạt bậc đích (khung 08/11)», `dich` và `han` là `null`; nguồn của NS2 là `offer_unit`.
- [ ] `node --test scripts/bao-cao-ngay.test.mjs` xanh ở các ca thuần; ca kiểm «không câu ghi nào» của CLI vẫn xanh. Commit.

## Việc 5: mười phép đo của hợp đồng

**Tệp:** tạo `_acceptance/noi-can-vao-thang-bac/rang/chay.sh` cùng các tệp đo trong `rang/`. Khuôn: `_acceptance/dem-tin-theo-toa-nhanh-lai/rang/`.

**Phục vụ:** E1–E10. **independent:** false (sau việc 2, 3, 4).

- [ ] `chay.sh` nhận đúng mười phần: `ca`, `mot-don-vi`, `khop`, `ngay-ap`, `bao-cao`, `nhanh`, `vong-doi`, `thuoc-cu`, `ho-so-ap`, `bac-dich`. Từ chối chạy ngoài M5. Mỗi phần một DB riêng.
- [ ] Phép đếm riêng của E3 viết bằng JS, đọc thẳng `field_assertions`, `buildings`, `stacks`, `units`, `sale_offer_records`; không đọc `offer_unit` hay hàm bậc nào. E9 dùng lại đúng tệp này.
- [ ] `thuoc-cu` dựng một DB nguồn đã áp 194 rồi chạy 16 lệnh của thiết kế §5.3 trên bản chép từ nó; in tên, số ca đạt, số ca bỏ qua; soát mọi tệp trong kho gọi ba hàm so với danh sách viết trước.
- [ ] Mỗi phép đo có chiều đỏ đã khai trong `evals.yaml`, chạy cùng lượt, khớp đúng thông điệp.
- [ ] Chạy thử từng phần trên M5. Chạy thử không dùng để ký. Commit.

## Việc 6: hồ sơ áp và tài liệu

**Tệp:** tạo `_acceptance/noi-can-vao-thang-bac/ap.md`; sửa `CONTEXT.md` (mục «Phân bố bậc»: dòng Code còn gọi `offer_unit_key` là vị từ chờ bảng nối, đổi sang `offer_unit`), `pipeline/CLAUDE.md` (dòng nói về tập đơn vị), `docs/ROADMAP.md` §4.

**Phục vụ:** E9. **independent:** false (cần số của việc 5).

- [ ] `ap.md` đủ năm mục: sao lưu trước (hai định nghĩa hàm và chú thích), số chạy thử có ngày giờ, lệnh áp, lệnh kiểm sau, cách lùi. Lệnh kiểm sau in số căn của hàm và số của phép đếm riêng cạnh nhau, trong một
  giao dịch chụp cố định; lệch thì thoát 1.
- [ ] Ghi rõ thứ tự: gộp PR, kéo `main`, áp dưới khoá `s4` ngắn. Mã báo cáo mới chạy được cả khi 194 chưa áp.
- [ ] Vẽ lại `PRODUCT-MAP.md`, `LO-TRINH.html`; soát tên nguồn trên phần đổi. Commit.

## Việc 7: chấm, ghim lại GT6, trình Cổng Bằng chứng

**independent:** false.

| Bước | Ở đâu | Dự kiến | Chờ ai |
|---|---|---|---|
| Lượt thử trọn mười phần | M5, khe phụ | 03/01 | Giám sát xếp khe |
| Lượt chấm chính thức | M5 | 04/01 | Giám sát xếp khe |
| Ghim lại hồ sơ đổi giá cùng căn (GT6), khoảng 200 phút | M5, ban đêm | đêm 04/01 hoặc 05/01, trước 07/01 | Giám sát xếp khe |
| Thẻ Cổng Bằng chứng | phiên này | sau khi GT6 ghim xong | Mạnh ký; chữ ký phủ luôn việc áp |
| Gộp, áp, đọc báo cáo sáng hôm sau | Mac mini | trước 09/01 | Giám sát gộp |

Hàng xong khi báo cáo sáng trên máy thu in số căn khớp phép đếm riêng chạy cùng lúc, không phải khi PR gộp.

## Số đo trước

Đo 09:39 đến 09:42 ngày 02/01/2027 trên M5, bản chép DB máy thu có tin S03 mới nhất ngày 30/12, 270.018 tin sống, đã ANALYZE. Ba làn khác chạy cạnh; tải máy 8,0 đến 9,8 trong
năm vòng so. Nhật ký và kế hoạch câu đọc: `_acceptance/noi-can-vao-thang-bac/rang/do-truoc/ket-qua-0201.txt`.

| Đọc trọn `data_level_units()` | Nhanh nhất | Trung vị | Chậm nhất |
|---|---|---|---|
| Thân đang chạy | 4,3 giây | 4,6 giây | 5,5 giây |
| Bản nháp 194 | 5,5 giây | 5,8 giây | 6,2 giây |

- Cả hai thân đều quá trần 2 giây của AC-6, kể cả lần nhanh nhất. Bản nháp chậm thêm 1,2 giây theo trung vị.
- Bản nháp ra đúng số đã khai: 38 căn hộ ở B3, 47 tin nằm trong căn, tổng đơn vị 270.009 (bớt 47 tin, thêm 38 căn).
- Phần nặng: view `offer_project` 1,9 giây, view `offer_unit` 1,9 giây (trong đó `offer_building` 1,2 giây); còn lại là quét và tính bậc cho 270 nghìn tin.
- Trần 2 giây lấy từ hồ sơ dự án của tin (ký 16/11). Hồ sơ ấy đo `SELECT count(*)`, ra 1,2 giây lúc ký. Ngày 01/12 kho có 166.579 đơn vị, hôm nay 270.018.

Đo lại đúng câu đếm dòng ấy, 10:47 đến 10:49 cùng ngày, tải 7,1 đến 8,0, bốn làn kể cả làn này, năm vòng xen kẽ (`rang/do-truoc/ket-qua-dem-dong-0201.txt`):

| `SELECT count(*) FROM data_level_units()` | Nhanh nhất | Trung vị | Chậm nhất |
|---|---|---|---|
| Thân đang chạy | 4,4 giây | 4,4 giây | 5,0 giây |
| Bản nháp 194 | 5,5 giây | 5,5 giây | 6,1 giây |

- Đếm dòng tốn gần bằng đọc trọn. Nên lời giải thích trước đây «trần chép nhầm từ một phép đếm nhanh hơn» là sai: trần vỡ vì hàm chậm đi từ lúc ký.
- Hàm đang chạy hôm nay đã vượt trần đã ký của hồ sơ dự án của tin (AC-7), chưa cần DO5. Ai chạy lại phép đo ấy trên dữ liệu hôm nay sẽ gặp đỏ. DO5 làm nó vượt thêm khoảng 1,1 giây; DO6 là hàng đưa nó về dưới 2 giây, hạn trước 16/01.
- DO5 không làm cũ hồ sơ dự án của tin: thử trên cây tạm đổi mọi tệp DO5 định đổi, lưới trước khi gộp chỉ báo cũ hồ sơ GT6 đổi giá cùng căn. Hồ sơ dự án của tin đã cũ từ trước, do 14 tệp khác
  (giao diện dòng chảy và `600_data_flow.sql`); ghim lại nó trước DO6 sẽ đỏ.

- Hàm này chạy ở đâu: hai bước của lượt đồng bộ trên máy thu (`bac-du-lieu`, `do-hang-ngay`), khoảng 20 phút một lượt, suốt ngày (nhật ký 02/01: 01:36, 01:57, 02:19, 02:41Z; hai bước mất
  khoảng 11 và 97 giây). Mỗi lượt đọc hàm đúng hai lần; 30/12 đến 01/01 có 67 đến 71 lượt mỗi ngày, nên DO5 thêm khoảng 140 × 1,2 giây, gần 3 phút máy mỗi ngày. Sau DO5 thêm một lần đọc trong báo cáo sáng. Không trang web nào gọi trực tiếp.

## Bản nháp AC-6 và E6, chờ Mạnh

Ngưỡng này đặt SAU khi thấy số 4,6 và 5,8 giây. Nó chỉ thay trần ở AC-6 của DO5, không đổi trần của hồ sơ dự án của tin. Hợp đồng đã duyệt chưa sửa; chỉ sửa khi Mạnh đồng ý.

- **AC-6 mới:** Given bản chép DB máy thu đã ANALYZE, When đọc trọn `data_level_units()` ít nhất năm vòng, mỗi vòng đo cả bản đang chạy lẫn bản mới và đổi thứ tự sau mỗi vòng, Then trung vị bản mới chậm hơn
  bản đang chạy không quá 2 giây, và lần chậm nhất của bản mới không quá 10 giây.
- **E6 mới:** in từng vòng, nhanh nhất, trung vị, chậm nhất của hai bản, số đơn vị, tải máy, số làn chạy cạnh. Tải quá 9 thì lượt ấy không kết luận đỏ hay xanh. Chiều đỏ cùng lượt: bản thử hỏi
  `offer_unit` theo từng tin bị cắt ở 10 giây; bản thử ấy xong trong 10 giây → thoát 1 «thước không phân biệt».

Việc 2 dừng ở đây cho tới khi có lời Mạnh. Tối ưu hai view là hàng riêng DO6 đọc thang bậc nhanh lại, ngoài mốc.
