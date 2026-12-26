# PL22 tin P1 đi thẳng tới Invest: kế hoạch thi công

> **Người thi công:** REQUIRED SUB-SKILL: superpowers:executing-plans, một phiên làm lần lượt (nhiều việc cùng sửa một tệp), một phiên mới đọc soát trọn nhánh ở cuối. Bước đánh dấu `- [ ]`.

**Mục tiêu:** tin S03 mới hiện trên cổng Invest và API trong khoảng 10 phút kể từ lúc bài vào máy: p50 từ 48 xuống ≤ 10, p90 từ 92 xuống ≤ 30.

**Cách làm:** vẫn tính trên mọi bài như hôm nay, chỉ bớt ghi phần không đổi (một bộ ghi mới cắm vào chỗ cắm `ghiTin` có sẵn). Sau đó đẩy riêng tin S03 vừa đổi bằng chính `syncOnce` của HT85 với
một cờ thu hẹp phạm vi, nên mọi lớp che, soát, chặn xoá đi cùng một mã. Không migration, không DDL cloud, không khoá cloud mới.

**Công cụ:** Node .mjs, `pg`, `node --test`, cụm PostGIS dùng một lần (`db/db-thu.sh --chay-trong`), bộ thử hai DB `pipeline/tests-lib/cum-cloud.mjs` của HT85.

**Thiết kế:** `docs/superpowers/specs/2026-12-25-duong-theo-tung-tin-design.md` · **Hợp đồng:** `_acceptance/duong-theo-tung-tin/contract.md` (AC-1…AC-10), `evals.yaml` (E1–E12).

## Ràng buộc chung

- Gộp mã **không bật gì**: lịch chạy và mọi thứ gửi cloud như hôm nay. Đổi lịch nạp và bật đẩy cloud là hai lời riêng của Mạnh. Đồng bộ 2 phút một lần chưa được phép, hàng này không xin.
- Không sửa `transform-zalo.mjs`, `transform-fb.mjs`, `transform-chotot.mjs`, `test-posts.test.mjs`, `kiem-tin-rao-gan-khu-vuc*.mjs` trước khi HT83 rút ngắn hai bộ test dài đo xong (dự kiến rạng sáng 27/12).
- Test chạm DB chỉ chạy trên M5 qua khe được cấp. Trên Mac mini chỉ chạy test thuần gọi đích danh.
- Không test hay probe nào gọi cloud thật. Mọi probe mở đầu bằng `unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL SYNC_SWAP_HOST SYNC_SWAP_USER CLOUD_SYNC_KIEU`.
- Trần (nguyên văn hợp đồng): 120 giây tới lúc sẵn sàng, 180 giây cả lượt trên M5, 240 giây trên máy thu; rút quá 100 tin thì không gửi.
- Không in mã tin, SĐT, tên người bán, tên nguồn thật ra màn hay vào hồ sơ; chỉ số đếm. Danh sách mã tin chỉ nằm ở `pipeline/logs/` của máy thu.
- **Bên đối chứng** của E1–E5: cây ở commit main gần nhất mà nhánh đã lấy vào, có HT85 và HT98, chưa có mã PL22. `probes/cay-doi-chung.sh` tính bằng `git merge-base HEAD origin/main`, in sha,
  thoát 2 khi cây thiếu `pipeline/lib/chan-xoa-cloud.mjs` (HT85), thiếu `pipeline/lib/do-xa-cu.test.mjs` (HT98) hay đã có `pipeline/lan-nhanh-s03.mjs`. Cờ `--nhap` bỏ phép kiểm HT85, HT98 cho lượt đo ở phần A và in «đo nháp, không phải bằng chứng».
- PR chỉ mở sau khi HT85 và HT98 đã vào main. Trước đó làm trên nhánh này, lấy đầu nhánh HT85 vào ở Việc 6. Viết mã không chờ HT85 gộp (lời giám sát 26/12).
- BT11 quyền dùng của nguồn một chỗ đang sửa `460_thuoc-do-tre.sql` và `thuoc-dang-den-invest.mjs` trước hàng này (tham số `$11` đổi từ «nguồn bị ẩn» sang «nguồn được phép»). Việc 8 viết trên bản đã có BT11, lấy danh sách nguồn từ tham số, không tự khai.
- Số giây trên thẻ và hồ sơ luôn ghi kèm tải máy lúc đo và số tương ứng trong nhật ký máy thu. Phần giây HT98 rút được không tính vào số của hàng này.

## Điều đọc mã mới thấy, khác thiết kế

1. **Lượt đêm đã nhả khoá trước bước model từ 30/10** (`scripts/zalo-import-daily.sh:585`, commit `fc9483eb3`). Khoảng trống 22–7 giờ chỉ do lịch, không do khoá. AC-7 giữ nguyên; chiều đỏ của E9 «tệp
   bọc trước vòng phải trượt ca lượt đêm» không thể đỏ, nên phải đổi (mục «Sửa phép đo đã duyệt»).
2. **launchd không chạy lượt mới khi lượt cũ của cùng tác vụ còn chạy**, nên ba bước 15 phút (ảnh, giá mồi, hạng giá) phải nằm ở một tác vụ riêng, không chỉ «nhả khoá sớm». Tác vụ mới cài lúc đổi lịch, trong lời riêng ấy.
3. **Phân xử lại tin không chỉ do bài mới.** Bước gắn toà, gắn căn, đọc gộp và người duyệt ghi phát biểu sau lượt trước; hôm nay lượt kế phân xử lại mọi tin nên bắt được. Lượt nhanh giữ điều ấy bằng dấu mốc (Việc 1).
4. **Hai cột của tin bị bước sau sửa lại** (số người bán suy qua người đăng, phường kế thừa từ dự án). So thẳng thì các tin này «đổi» ở mọi lượt; phải so với giá trị gốc trong nhãn xuất xứ.
5. **Máy thu chậm hơn M5.** 60 lượt gần nhất tới sáng 26/12: riêng bước dựng tin trên máy thu mất 326 giây ở giữa, 407 ở mức 90%, lâu nhất 700 (lượt 07:00 sáng 26/12). Số đạt trên M5 không thay được số đo ở lượt bật đầu.

## Sửa phép đo đã duyệt (cần Mạnh nhận ở cổng này)

| Phép đo | Đang ghi | Đổi thành | Vì sao |
|---|---|---|---|
| E9, chiều đỏ | tệp bọc trước vòng phải trượt ca lượt đêm | bản phá dời dòng nhả khoá xuống sau bước model thì ca lượt đêm đỏ | tệp bọc hôm nay đã nhả khoá sớm nên không trượt được |
| E1–E4, bên đối chứng | sha main ngay trước commit mã đầu tiên của hàng, đã có HT85 và HT98 | main gần nhất nhánh đã lấy vào, có HT85 và HT98, chưa có mã PL22 | viết mã trước khi HT85 và HT98 gộp thì sha đang ghi không tồn tại; bên đối chứng vẫn là mã trước hàng này |
| E1–E5, E9, E10, danh sách tệp theo dõi | chưa có tệp mới | thêm `ghi-phan-doi.mjs`, `do-phuong.mjs`, `s03-nhip-15.sh` đúng phép đo của từng tệp | thiếu thì sửa tệp ấy mà kết quả đo cũ vẫn được coi là còn mới |

Không tiêu chí, ngưỡng hay phạm vi nào đổi. Mạnh nhận thì sửa `evals.yaml` ở commit đầu tiên, trước mọi mã, kèm một dòng sổ quyết định; cùng commit thêm hai dòng chú thích đầu tệp: trần `pipeline_that` 180 phút, `app_ui` 60 phút.

## Dễ sai mà ít ai thử

| Tình huống | Phải ra | Việc |
|---|---|---|
| Tin đang mang số suy qua người đăng hay phường kế thừa, không bài mới | không ghi lại dòng nào, `xmin` đứng yên | 1 |
| Người duyệt rút một phát biểu ở `/ops/review` giữa hai lượt, không bài mới | lượt nhanh kế phân xử lại đúng tin ấy | 1 |
| Khôi phục DB, mất dấu mốc | lượt kế phân xử lại mọi tin, không đoán | 1 |
| Tin đang có trên cloud nay đổi sang khu vực cloud chưa có | giữ bản cũ trên cloud và in là hoãn, không rút tin | 7 |
| Gõ lệnh tắt giữa lúc một lượt đang đẩy | lượt ấy đi hết, ghi sổ xong; lượt kế về cách cũ | 3, 7 |

## Tệp

| Tệp | Việc |
|---|---|
| `pipeline/lib/ghi-phan-doi.mjs` (mới) | bộ ghi chỉ-ghi-cái-đổi; dấu mốc phân xử; dấu vân tay để đối soát đêm |
| `pipeline/lib/write-offers.mjs` | tách `upsertTin` để hai bộ ghi dùng chung một câu ghi |
| `pipeline/lib/do-phuong.mjs` (mới) | dò phường trên danh sách chuẩn hoá một lần |
| `pipeline/transform-zalo.mjs` | gọi `do-phuong.mjs` (sau HT83) |
| `pipeline/lan-nhanh-s03.mjs` (mới) | lệnh `luot`, `doi-soat`, `day`, `che-do`, `bat`, `tat`, `xem` |
| `pipeline/sync-cloud.mjs`, `pipeline/lib/so-bam-cloud.mjs` | khoá chung hai đường; cờ `rieng` của `syncOnce`, `ghiSo` |
| `scripts/thuoc-dang-den-invest.mjs`, `pipeline/sql/460_thuoc-do-tre.sql` | giờ hiện theo đường tới trước, thước 10/30, số tin kẹt |
| `scripts/zalo-import-daily.sh` (phần dưới mốc làn), `scripts/s03-nhip-15.sh` (mới) | chuỗi bước theo công tắc; ba bước 15 phút |
| `scripts/lib/canh-bao/*` | ba cảnh báo mới |
| `_acceptance/duong-theo-tung-tin/{probes/*,ap.md}` | thước và hồ sơ áp |

Trạng thái, không bảng mới: công tắc là dòng `ops_audit` action `s03:lan-nhanh` (khuôn `cloud-sync:danh-ba-nguoi`), giá trị `tat` | `nap` | `day`, vắng là `tat`. Dấu mốc phân xử là khoá
`s03_phan_xu` của `cloud_sync_ledger_meta` (bảng có sẵn, chỉ ở máy thu), ghi cùng giao dịch với tin: `{"moc": <giờ mở giao dịch>, "van_tay": <md5>}`.

---

## Phần A. Làm ngay sau khi duyệt: không chạm tệp đang giữ, không cần HT85

### Việc 1. Bộ ghi chỉ-ghi-cái-đổi (AC-1, AC-2)

**Tệp:** tạo `pipeline/lib/ghi-phan-doi.mjs`, `ghi-phan-doi.test.mjs`, `ghi-phan-doi.db.test.mjs`; sửa `write-offers.mjs`.

**Giao diện:**
```js
upsertTin(client, source, offers)                 // write-offers.mjs, thân vòng lặp hiện có, chuyển nguyên văn
tinCanGhi(client, source, offers) → Set<offer_id>
locPhatBieu(dong, song) → { ghi: dòng[] , nhomRut: dòng[] }          // thuần
ghiTinPhanDoi(client, source, offers, { actor, assertions }) → { …như writeOffers, ghi: {tin, phat_bieu, phan_xu} }
dauVanTin(client, source) → Map<offer_id, md5>                       // cho đối soát đêm
```

Luật từng phần, đều phải ra đúng kết quả của `writeOffers`:

- **Tin.** So kiểu dữ liệu ở phía DB (`jsonb_populate_recordset`, `IS DISTINCT FROM`) trên đúng các cột bộ ghi cũ ghi. Tin phải ghi khi vắng, đang nghỉ, hay khác một cột. Hai ngoại lệ: `area_id` so với
  `goc` khi nhãn `area_id` có `nguon` là `du-an` hay `du-an-trai-tinh` và `v` bằng cột; `seller_phone`, `seller_phone_hash` coi là bằng khi hàng mới trống số và nhãn `seller_phone` mang luật suy qua người.
- **Phát biểu.** Đọc một lần các dòng sống của S03 thuộc các trường, phương pháp có trong lượt. Dòng có bản sống trùng cả (chủ thể, trường, phương pháp, luật, chữ giá trị) thì bỏ qua. Phần còn lại, cùng các nhóm (chủ thể,
  trường, phương pháp) có bản sống mang giá trị khác, đi qua nguyên `writeAssertions(…, { replaceOwn: true })`. Lọc dư thì vô hại, vì câu cũ quyết.
- **Tin nghỉ.** Chỉ gọi `reconcile_stale_offers` khi DB có tin sống ngoài danh sách; gọi thì đưa danh sách đủ. Hàm ấy không làm gì khi không có tin nghỉ.
- **Phân xử.** Chạm = tin vừa ghi ∪ tin có bài mang phát biểu được tạo hay rút từ `moc − 2 giờ` (hai giờ để giao dịch mở trước mốc mà đóng sau mốc không lọt). Phân xử **mọi tin** khi thiếu dấu mốc hay
  `van_tay` đổi. `van_tay` = md5 của `areas(id, region_type, parent_id)`, `asset_nodes(id, node_type, parent_id, area_ids)` và chữ của sáu hàm `resolve_offer_fields`, `resolve_offer_area_du_an`,
  `resolve_offer_area_trai_tinh`, `assertion_method_rank`, `offer_subject_keys`, `assertion_value_key`: đó là mọi đầu vào của bước phân xử ngoài tin và phát biểu; không hàm nào đọc giờ hiện tại.

- [ ] Test thuần `locPhatBieu`: trùng hoàn toàn → 0 ghi; đổi giá trị → 1 ghi, 1 nhóm rút; cùng giá trị khác luật → ghi; dòng `ghep-toa-*`, `ghep-can-*` đang sống không kéo nhóm vào diện rút.
- [ ] Test DB, mỗi ca chạy `writeOffers` ở DB thứ nhất, `ghiTinPhanDoi` ở DB thứ hai rồi so trọn tin và phát biểu: `mo-moi`, `nhap-vao`, `noi-hai-tin`, `doi-gia`, `tin-nghi`, `tin-song-lai`, `so-suy-qua-nguoi`, `phuong-ke-thua`,
  `rut-boi-nguoi-duyet`, `mat-dau-moc`, `doi-danh-ba`. Hai ca đứng yên khẳng định `ghi = {tin: 0, phat_bieu: 0, phan_xu: 0}` và `xmin` không đổi.
- [ ] Chạy thấy đỏ, viết mã, chạy trên M5, thấy xanh. Chạy thêm `write-offers` cũ: không đổi kết quả. Commit.

### Việc 2. Dò phường trên danh sách chuẩn hoá một lần (AC-2)

**Tệp:** tạo `pipeline/lib/do-phuong.mjs`, `do-phuong.test.mjs`.

**Giao diện:** `dungDsPhuong(entries) → { id, slug, market, ten: string[] }[]` · `doPhuong(text, ds) → { id, slug, market } | null`, cùng nghĩa với `matchPhuongThiTruong`. Tên và biểu thức hướng nhà dựng một lần cho mỗi danh sách; mỗi bài chỉ
chuẩn hoá chữ một lần.

- [ ] Test so với `matchPhuongThiTruong` nhập từ `transform-zalo.mjs` trên danh bạ thật ở `pipeline/data/dvhc` và các bài cấy: hướng nhà («Tây Nam»), dấu tổ hợp NFD, tên có ngoặc và dấu chấm, hai tên cùng độ dài ở hai thị trường (phải
  `null`), tên chỉ toàn số. Chiều đỏ: bỏ `normalize("NFC")` thì có ca lệch.
- [ ] Đỏ → mã → xanh (test thuần, chạy được trên Mac mini). Commit.

### Việc 3. Lệnh lượt nhanh, đối soát đêm, công tắc (AC-1, AC-8)

**Tệp:** tạo `pipeline/lan-nhanh-s03.mjs`, `lan-nhanh-s03.test.mjs`, `lan-nhanh-s03.db.test.mjs`.

- `luot`: một giao dịch `giuKhoaNap` → `runTransformZalo(client, { ghiTin: ghiTinPhanDoi })`, rồi `buocSauNap`. In một dòng `LƯỢT NHANH S03 xong <ISO>: <giây>s · tin ghi n · phát biểu n · phân xử n`.
- `doi-soat` (thay bước dựng tin của lượt 00:00 khi công tắc bật): cùng một lần tính, bộ ghi là `ghiTinPhanDoi` → `dauVanTin` → `writeOffers` trọn → `dauVanTin`; in `ĐỐI SOÁT ĐÊM S03: n tin khác`. Vì cả hai chạy trên cùng danh sách
  bài nên bài mới không tạo lệch giả. Kết quả cuối luôn là kết quả của lượt trọn.
- `bat --toi nap|day`, `tat`, `xem`, `che-do`. `bat --toi day` đọc `CLOUD_SYNC_KIEU` qua `docCauHinhTep` của HT85; khác `tang-dan` thì thoát 2, không ghi gì. `che-do` lỗi DB thì in `tat`.

- [ ] Test thuần: phân tích lệnh, từ chối `bat --toi day` khi tăng dần tắt hay tệp vắng. Test DB: `luot` hai lần liền thì lần hai ghi 0; `doi-soat` với một tin bị sửa tay in `1 tin khác` và sửa lại; có bài mới mà không lệch in `0`.
- [ ] Đỏ → mã → xanh. Commit.

### Việc 4. Thước hai cây trên DB dựng từ migration (E1, E4)

**Tệp:** tạo `probes/cay-doi-chung.sh`, `probes/db.sh` (khuôn `db.sh` của HT85: liệt kê tên ca, thiếu ca hay có ca bị bỏ qua là đỏ), `pipeline/lan-nhanh-s03-hai-cay.db.test.mjs`.

- [ ] Bên cũ chạy `transform-zalo.mjs` của cây đối chứng bằng tiến trình riêng; bên mới chạy `lan-nhanh-s03.mjs luot`. Sáu ca của E1 ở hai trạng thái công tắc gom; năm lần đổi đầu vào của E4 (thẻ nhóm, tên xã, công tắc gom, bản luật loại hình, nhãn
  đọc gộp). So tin, phát biểu, nơi gắn, dải, lịch sử giá; trừ `field_provenance` và cột giờ.
- [ ] Hai chiều đỏ của E1 và một của E4, mỗi chiều in đúng tên. Commit.

### Việc 5. Đo trên bản chép máy thu (E2, E3, E5): mốc dừng của phần A

**Tệp:** tạo `probes/may-thu.sh`, `probes/may-thu.mjs` (dùng lại cách lùi mốc và thả bài của `discovery/do-transform.mjs`; canh ổ Colima như HT85).

- Đây là đo nháp để quyết sớm: hai bên cùng nằm ở cây tạm có thêm nhánh HT98. Dò phường mới chưa nối (Việc 6), nên giây nó bớt được lấy từ `do-phuong` rồi trừ ra, ghi rõ là số ước. Số thật đo lại ở Việc 6.
- [x] Chạy `bang-nhau`, `do-phuong`, `thoi-gian`. Đỏ ở `bang-nhau` thì sửa Việc 1, không nới danh sách cột trừ.
- «Tới lúc sẵn sàng» tính từ lúc bắt đầu nạp tới khi xong bước phường từ dự án, vì tin cần phường mới hiện được.
- [x] **Quyết theo số «tới lúc sẵn sàng», trung vị ba lượt:** ≤ 110 giây thì đi tiếp. Trên 110 thì tối ưu hai câu đọc dài nhất ở bước gắn căn và dải diện tích (12–14 giây mỗi câu, `pipeline/sql/430_dien_tich_suy_ra.sql` và câu đọc của
  `ghep-tin-truc-can`) với phép so kết quả từng dòng; không thu hẹp phạm vi tin, không nới trần. Vẫn trên 120 thì dừng, báo số cho Mạnh.
- **Kết quả đo nháp 26/12 trưa** (`discovery/do-nhap-2612.txt`): mọi phép so khớp, 0 khoá khác ở năm mốc; trung vị 113,9 giây, mã trước vòng 243,9. Trên mốc 110 nên tối ưu: lượt ghi dải dựng nơi gắn một lần vào bảng tạm thay vì hai
  lần trong hai câu (`pipeline/lib/dien-tich-suy-ra.mjs`; 430 không đổi chữ nào).
- **Kết quả đo nháp 26/12 chiều, sau tối ưu:** ba tệp test của bước dải xanh (2, 7, 13 ca), 0 khoá khác; trung vị **85,1 giây** (83,8 · 85,1 · 86,6), mã trước vòng 212,3 giây. Máy chiều nhẹ tải hơn trưa (6–7 so với 8–10; mã trước vòng cũng nhanh hơn 13%),
  nên ở tải buổi trưa ước khoảng 98 giây. Cả hai dưới mốc 110: **đi tiếp phần B**. Số này còn mang bản dò xã cũ của HT98 ở cây tạm; đo lại ở Việc 6.

## Phần B. Sau khi HT83 đo xong và HT85, HT98 có thể lấy vào

### Việc 6. Nối dò phường vào bước dựng tin; lấy đầu nhánh HT85

- [ ] Nhắn giám sát trước khi mở `transform-zalo.mjs`. `matchPhuongThiTruong` thành lời gọi `doPhuong(text, dungDsPhuong(entries))`, danh sách nhớ theo chính mảng `entries` (`WeakMap`), nên ba nơi gọi hiện có không phải đổi. Chú thích của `ghiTin`
  sửa lại: đường chạy thật có hai bộ ghi.
- [ ] Chạy `va-doc-tin`, `dvhc`, `nap-dvhc`, test của HT98 và E3 trên M5. Lấy main (có HT98); HT85 chưa vào main thì merge `origin/feat/bat-lai-dong-bo-tang-dan`. Chạy lại `thoi-gian`: đây là số thay cho số ước ở Việc 5, cùng mức quyết. Commit.

### Việc 7. Khoá chung và đường đẩy riêng (AC-4, AC-5, AC-6)

**Tệp:** `pipeline/sync-cloud.mjs`, `pipeline/lib/so-bam-cloud.mjs`, `lan-nhanh-s03.mjs`; tạo `pipeline/sync-cloud-rieng-pg.test.mjs`.

**Giao diện:**
```js
export const KHOA_CLOUD_MAY_THU = "hashtext('dong-bo-cloud')";     // khoá theo phiên ở DB máy thu, tự nhả khi tiến trình chết
export const BANG_RIENG = ["sale_offers", "offer_area_band", "offer_registry_link"];
export const TRAN_RUT_RIENG = 100;
syncOnce({ …, rieng: true }) → { …, nhuong?: string, gui: n, rut: n, hoan: { khu_vuc: n, toa: n } }
ghiSo(c, { …, rieng })     // rieng: chỉ ghi dòng gửi, dòng rút và `luot_nhan`; không xoá hong, thu_lai, chan, không ghi từ điển
```

- **Khoá** bọc từ trước lúc đọc máy thu tới sau khi ghi sổ. Lượt thường chờ tối đa 180 giây; đường riêng không chờ: khoá bận thì in một dòng `đẩy riêng nhường: …`, thoát 0. Đường riêng có trần 60 giây nên lượt thường luôn chờ đủ.
- **Trước khi gọi cloud**, đường riêng đọc tin S03 sống và hai bảng con bằng chính `localReadSql`, `selectList`, `locTinAnh`, so với phần S03 của sổ băm. Khoá của sổ thuộc S03 khi `sale_offer_records` ghi nguồn S03. Không khác thì thoát, 0 lời gọi.
  Rút quá 100 tin, hay sổ không ở trạng thái gửi tăng dần được, thì in lý do và không gọi. Lý do «đối soát ngày» không bắt nhường.
- **Hoãn:** tin trỏ khu vực, nơi gắn trỏ toà mà sổ băm của `areas`, `registry_buildings` chưa có thì rời cả danh sách gửi lẫn danh sách rút.
- **Từ đây dùng nguyên thân lượt thường:** đọc danh mục cloud, mã lượt và số dòng (lệch thì nhường), `gateAnon`, `gatePii`, che người bán, che tên nguồn, soát tên nguồn, chặn mất quá nửa (tính riêng trên tin S03), `buildDeltaSwapSql`, `ghiSo`,
  `leakGate`. Không nhánh `rieng` nào được bỏ qua một lớp; test tĩnh đếm từng lời gọi.
- **Hỏng:** chắc đã lùi thì không để lại cờ nào, lượt thường kế vẫn tăng dần. Không biết đã ghi chưa thì so mã lượt như HT85.
- Ba bảng con khác của tin nghỉ (căn, hạng giá, ảnh) để lượt thường dọn; cổng và API đọc chúng qua tin nên không hiện.

- [ ] Ca E6: `moi`, `doi-gia`, `nghi`, `bi-nhap`, `khong-doi` (0 lời gọi), `chi-co-dai`, `khu-vuc-chua-co`, `khu-vuc-chua-co-tin-cu`, `toa-chua-co`; băm từng dòng bằng dòng lượt thường gửi; vị từ hiện nhập từ app, danh sách của data-api trên cùng DB.
- [ ] Ca E7: bốn thứ cấm, mỗi ca chạy cả hai đường và so phán quyết; bốn bản phá; `rut-100`, `rut-101`, `mat-40-phan-tram-ba-luot`.
- [ ] Ca E8: dừng ở từng điểm theo cả hai chiều, tăng dần và chép trọn; đứt trước, sau lúc cloud ghi; giết tiến trình; lượt A nhường, lượt B không bài mới. Cuối mỗi ca `lechHaiPhia` rỗng và lượt thường kế gửi 0 dòng của các tin ấy.
- [ ] Chạy lại trọn `sync-cloud-bat-lai-pg`, `sync-cloud-tang-dan-pg`: không ca nào đổi. Commit.

### Việc 8. Thước lấy đường tới trước (AC-9)

**Tệp:** `lan-nhanh-s03.mjs`, `460_thuoc-do-tre.sql`, `thuoc-dang-den-invest.mjs` và test; `probes/thuoc.sh`.

- Đẩy riêng xong mới ghi một dòng vào `pipeline/logs/day-rieng.jsonl`: `{run, bat_dau, xong, gui: [mã tin], rut: [mã tin]}`. Không in dòng `sync xong`, nên các bộ đọc nhật ký cũ không đếm nhầm.
- Bắt đầu việc này khi BT11 đã vào main; chưa vào thì làm Việc 9 trước. Không chép tay phần của BT11.
- 460 thêm tham số `$12` là các lượt đẩy riêng; giờ hiện của tin S03 = sớm hơn giữa lượt thường đầu tiên và lượt đẩy riêng đầu tiên **có mã tin ấy**, cùng luật `bat_dau ≥ san_sang`. Thêm cột `ket_30`: tin hiện được, quá 30 phút từ lúc vào
  máy mà chưa có giờ hiện. Vắng tệp thì mảng rỗng, số không đổi so với hôm nay.
- `THUOC.S03 = { p50: 10, p90: 30 }`, S06 giữ 30 và 120. Dòng làm giàu lấy từ `thuoc-vong-phut.mjs`, in riêng.
- [ ] Ca E11, nhật ký do bộ đẩy thật ghi ra trên hai DB thử; chạy lại test của BT22 thước vòng phút vì nó vá chữ của 460. Đỏ → mã → xanh. Commit.

### Việc 9. Chuỗi bước và cảnh báo (AC-7, AC-8, AC-10)

**Tệp:** phần dưới mốc làn của `zalo-import-daily.sh`, `scripts/s03-nhip-15.sh` (mới), `scripts/lib/canh-bao/{job,doc-nguon,dieu-kien,soan}.mjs`, `probes/lich.sh`.

| Công tắc | Lượt nhanh | Lượt 00:00 | `s03-nhip-15.sh` |
|---|---|---|---|
| `tat` | y như hôm nay, từng bước, từng cờ | y như hôm nay | thoát 0, không làm gì |
| `nap` | `lan-nhanh luot` → phường từ dự án | `lan-nhanh doi-soat` → phần còn lại như hôm nay | ảnh → giá mồi → hạng giá |
| `day` | như `nap`, rồi `lan-nhanh day` | như `nap`, đẩy riêng sau phường từ dự án | như `nap` |

- Bật thì lượt nhanh chờ khoá DB 45 giây thay cho 10, vì bước giá mồi giữ dòng tin khoảng 25 giây; lỗi khoá chéo (`40P01`) tính là bỏ lượt.
- Cảnh báo: lượt nhanh hỏng ba lần liền (ngưỡng của tác vụ từ 2 lên 3, đổi cùng lúc với lịch 5 phút); mọi lượt trong một giờ dài quá 240 giây; đối soát đêm khác 0.
- Sửa phần dưới mốc làn của `zalo-import-daily.sh`: nhắn đầu mối liên làn trước khi mở tệp, gửi bản sửa cho đầu mối xem trước khi commit.
- **Giao làn ZCode qua đầu mối liên làn** (không tự sửa): plist nạp nhanh 5 phút cả ngày đêm, plist mới cho `s03-nhip-15.sh`, phần tệp bọc phía trên mốc làn nếu cần. Lời giao soạn ở `ap.md`, gửi sau khi Mạnh cho đổi lịch.
- [ ] Ca E9 (lệnh node giả, rồi bộ nạp và bộ dựng tin thật), E10, phần cảnh báo của E12. Các test hiện có của tệp bọc phải xanh nguyên văn ở `tat`. Commit.

### Việc 10. Hồ sơ áp, tài liệu, lấy main, chấm

- [ ] `ap.md` đủ năm mục; hai bước cần lời riêng; số phải đo ở lượt bật đầu và mức dừng của từng số: p50, p90, giây mỗi lượt trên máy thu (dừng khi quá 240), dự trữ đĩa cloud, số tin rút, số tin khác lúc đối soát. `probes/tai-lieu.sh` (E12).
- [ ] Cập nhật `pipeline/CLAUDE.md`, `docs/ops/runtime-map.md`, ROADMAP §2 và §4, thiết kế mục 2, 5, 7 theo năm điều ở trên.
- [ ] HT85, HT98 đã vào main: lấy main, chạy trọn E1–E12 trên M5, đọc soát bằng phiên mới, rồi trình Cổng Bằng chứng.

## Phủ hợp đồng

| Tiêu chí | Việc | Tiêu chí | Việc |
|---|---|---|---|
| AC-1 | 1, 3, 4, 5 | AC-6 | 7 |
| AC-2 | 1, 2, 4, 5, 6 | AC-7 | 9 |
| AC-3 | 5, 10 | AC-8 | 3, 9 |
| AC-4 | 7 | AC-9 | 8 |
| AC-5 | 7 | AC-10 | 9, 10 |
