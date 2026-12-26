# Data contract: one-invest-collector → one-invest

Hai repo không chia sẻ code. Collector cam kết các hình dạng sau; one-invest
pipeline (giai đoạn validate/ingest) chỉ nhận theo hợp đồng này.

## Bản máy kiểm (BT3)

Khuôn manifest, khuôn bản ghi và mọi `schemaVersion` còn hợp lệ của từng nguồn đang thu nằm ở `contract/hop-dong.mjs`. Kiểm một
snapshot, chỉ đọc: `node collector/contract/kiem.mjs <thư mục snapshot>` — thoát 0 khi ĐẠT hoặc BỎ QUA kèm lý do, 1 khi HỎNG kèm tên
trường. Kiểm kho máy thu: `cd collector && npm run kiem-kho`. Kênh số người bán S06 (phiên bản 5) ghi kho riêng, cũng kiểm bằng lệnh này.
Kênh số S06: `meta.region` và `meta.region_v2` KHÔNG bắt buộc trong bảng khuôn — nguồn chỉ mang
17% / 83% bản ghi (đếm 30 ngày, báo LL theo 2112-5); các trường bắt buộc của kênh số vẫn là
`cg`, `city`, `page`, `st` và payload đầy đủ như bảng.

Trường bắt buộc phải có mặt, đúng kiểu, và chỉ được null khi bảng `KIEU_TRUONG` cho phép (bảng đếm từ trọn kho 22/12/2026). Tăng
`schemaVersion`, thêm trường bắt buộc hay cho một trường được null thì sửa `contract/hop-dong.mjs` trong cùng thay đổi. `RawItem.meta`
không bao giờ null; chỉ kênh số S06 được vắng `meta`. Bản tải bù ảnh S03 (`coverage.loai = tai-bu-anh-2511`) có khuôn riêng, bản ghi không
có `kind`. Nguồn đã ngừng thu nằm ở `khongThu` kèm ngày cuối: có bản mới hơn ngày ấy thì lệnh báo HỎNG tới khi khai khuôn.

## Raw snapshot layout (bất biến sau khi ghi)

```
snapshots/
  <city>/                          # hanoi, hcmc, ...
    <city>__<source>__<yyyymmddThhmmssmmm>[-n]/   # id giữ mili-giây; hậu tố -n
                                   # chỉ xuất hiện khi đâm trùng ms (hiếm) —
                                   # snapshot luôn ghi mới, không ghi đè
      items-0001.json.gz           # mảng RawItem, 1000 item/file
      items-0002.json.gz
      media/<hash16>.<ext>         # TÙY CHỌN (v2): ảnh tải từ URL trong
                                   # payload.media (zdn.vn) — tên = sha256(URL)
                                   # 16 ký tự đầu; khai đủ trong manifest.files
      manifest.json
```

## manifest.json — phiên bản hiện hành

> Số cao nhất đã khai: **16** (S09, bộ nạp riêng); `import-airbnb.mjs` nhận `SUPPORTED_SCHEMA_VERSIONS` (1–11 lúc gộp 01/12). Kênh tin
> S03 ghi **6** (`RawItem.meta.albumMeta`, ma-album-s03 — khoá album không đổi số); nguồn hồ sơ S03 `s03-ho-so` ghi **7**
> (link-nguoi-ban-s03); kênh khác giữ số của mình. Chi tiết từng số ở mục «Lịch sử phiên bản» cuối tệp — một nơi duy nhất.
> Bộ nạp phải chịu được DB chưa có cột `album_meta` (077; bỏ trường + cảnh báo một lần) và chưa có bảng hồ sơ (080; không đánh dấu
> snapshot hồ sơ đã nạp).

## manifest.json (schemaVersion 5) — lịch sử

```jsonc
{
  "schemaVersion": 5,               // 1–7 đều hợp lệ (xem «Lịch sử phiên bản»); collector ghi 5 khi kênh đó
                                     // bắt đầu đính RawItem.seller (v5) — mỗi kênh
                                     // bật theo vòng thu số riêng, không bật đồng loạt
  "snapshotId": "hanoi__airbnb-listing__20261017T101500",
  "city": "hanoi",
  "source": "airbnb-listing",
  "startedAt": "…", "finishedAt": "…",
  "counts": { "items": 1234, "failed": 3 },
  "coverage": {                    // chỉ số độ tin cậy cốt lõi (ADR-0003)
    "discovered": 1250, "captured": 1234, "failed": 3,
    "methods": { "mapTiles": 1180, "searchPaging": 1230 },
    "overlap": { "methodA": "mapTiles", "methodB": "searchPaging",
                 "both": 1160, "onlyA": 20, "onlyB": 70 }
  },
  "files": [{ "name": "items-0001.json.gz", "sha256": "…", "bytes": 12345 },
            { "name": "media/1a2b…c9.jpg", "sha256": "…", "bytes": 45678 }]
}
```

## RawItem (trong items-*.json.gz)

```jsonc
{
  "source": "airbnb-listing",
  "sourceId": "12345678",          // id gốc của nguồn (Airbnb listing id)
  "kind": "listing",               // listing | calendar | search-page | …
  "fetchedAt": "2026-10-17T10:15:00Z",
  "payload": { },                  // NGUYÊN VẬN — mọi chuẩn hoá sống bên one-invest
  "seller": {                      // v5, TÙY CHỌN — chỉ kênh tin rao có người bán
    "accountRef": "S06:123456",    // định danh tài khoản/người gửi THEO NGUỒN —
                                   // tầng C (ADR-0007 mục 9); KHÔNG chứa định danh
                                   // tài khoản THU (tầng A)
    "displayName": "Nguyễn Văn A", // tên hiển thị người bán (tầng C)
    "phone": "+84901234567",       // SĐT E.164 +84 + 9 chữ số (di động VN); null = chưa có
    "phoneStatus": "hidden_by_source", // available | hidden_by_source | not_tried | error
    "seenAt": "2026-11-02T08:00:00Z"   // giờ collector thấy người bán gắn tin này
  },                               // (mặc định = fetchedAt khi không có riêng)
  "meta": {                        // tùy chọn: phương pháp discovery
    "method": "mapTiles",
    "mediaFiles": [                // v2, chỉ source zalo-agent: mapping ảnh đã
      { "url": "https://…zdn.vn/….jpg",   // tải vào media/ của snapshot này.
        "file": "media/1a2b…c9.jpg",      // URL gốc CÓ HẠN — dùng file thay thế.
        "sha256": "…", "bytes": 45678,    // Thiếu file/hoặc error: URL lỗi.
        "error": "timeout" }
    ]
  }
}
```

### `seller.phoneStatus` — trạng thái lấy số

| Giá trị | Nghĩa |
|---|---|
| `available` | đã có số — công khai trong payload, hoặc đã lấy qua cơ chế hợp lệ của nguồn (vd nút «hiện số») |
| `hidden_by_source` | nguồn che số, CHƯA lấy được qua cơ chế hợp lệ |
| `not_tried` | chưa thử lấy số cho kênh/loại tin này |
| `error` | đã thử và lỗi (hạn mức, phiên thu hết hạn, nguồn đổi giao diện) — thử lại ở lượt sau |

Luật người bán (v5):

1. `seller` TÙY CHỌN: kênh không có người bán (osm, S02…) hoặc tin chưa đủ
   dữ kiện → bỏ cả key; bên đọc coi là «không biết», không suy gì thêm.
2. `phone` luôn chuẩn hoá E.164 `+84…` trước khi ghi; không đưa số thô các dạng.
3. `seller` là tầng C (công khai, ADR-0007 mục 9) — NGOẠI LỆ S08: vẫn xoá SĐT
   trước khi ghi thô, giữ nguyên chính sách hiệu chuẩn nội bộ.
4. `accountRef` chỉ định danh NGƯỜI BÁN theo nguồn — không lẫn định danh tài
   khoản THU (tầng A, không rời máy local).

### Ánh xạ trường người bán theo kênh (trạng thái 2026-11-02)

Trường nào ĐÃ có sẵn trong payload snapshot hiện tại, trường nào chưa:

| Kênh | accountRef | displayName | phone | phoneStatus hiện tại | Ghi chú |
|---|---|---|---|---|---|
| S01 | `hostId` nằm sâu trong payload (pdpSections/deferredState) — chưa tách | chưa tách | nguồn che (ẩn SĐT chủ nhà) | `not_tried` | người bán = chủ nhà cho thuê ngắn hạn |
| S03 | ✅ `payload.senderId` | ✅ `payload.senderName` | ✅ số trong `payload.text` (parser trích sẵn) | `available` khi text có số, còn lại `not_tried` | stg có senderId 54.237/55.646 — bảng khuôn cho phép `senderId`/`senderName`/`conversationId` là `null` (tin ẩn danh), đúng bảng |
| S05 | ✅ `payload.senderId` (`user.id`) | ✅ `payload.senderName` | hiếm — nguồn hạn chế SĐT trong post | `not_tried` | S05 paused tới 7/11 |
| S06 | ✅ `payload.account_id` | ✅ `payload.account_name` | ❌ 0/51.994 — nguồn che 100% | `hidden_by_source` | `account_id` có 51.994/51.994 dòng (15.199 tài khoản); nút «hiện số» không cần đăng nhập — xem `seller-thu-so-phuong-an.md` |
| S07 (chưa đăng ký) | — | — | — | `not_tried` | chưa thu |

Khi một kênh bắt đầu ghi `seller`, manifest của kênh đó chuyển `schemaVersion: 5`
(theo vòng thu số riêng được cấp); kênh chưa ghi seller giữ version cũ — importer
chấp nhận cả hai.

## Nguồn S10 `s10-bang-hang` — bảng hàng chủ đầu tư (v8)

- Thư mục `vn/vn__s10-bang-hang__<id>/` (`city = "vn"`, nguồn nhiều tỉnh). **Một snapshot = một `project_id`** (1–2 item).
- Thu qua phiên đăng nhập của Mạnh (giá chỉ hiện khi đăng nhập). Phiên là tầng A: không có trong snapshot, không rời máy.
  Tên nguồn thật chỉ ở `source_registry` local; script thu giữ ở `research-local/` vì mang tên miền.
- Nhịp: chạy tay theo luật thu nguồn mới đã duyệt (nghỉ ≥5s, tuần tự, dừng khi 403/429/mất phiên/đòi xác minh); chưa có lịch.

| `kind` | `sourceId` | `payload` (nguyên văn) | `meta` |
|---|---|---|---|
| `stock_table` | `p<project_id>-bt<block_type>` (177 thấp tầng · 178 cao tầng) | `{ html, cond, order_by, total_record, html_options_TCBG }` | `request` (mọi tham số đã gửi: `project_id`, `block_type`, `block_id`, `block_is_project`, và từ lượt 11/11 `price_min`, `price_max`, `area_min`, `area_max`) · `endpoint` · `sessionLoggedIn` · `rows` (số `tr.p_row` lúc thu) · `projectLabel` · **từ lượt 11/11** `duAn` (tên dự án cha; `null` nếu dự án gốc) · `phanKhu` (tên phân khu; `null` nếu không có) |
| `project_tree` | `project-tree` | `{ items }` — mảng `{ project_id, label, du_an, phan_khu }` (lượt 11/11: 119 mục) | `from` (đường dẫn trang lấy cây) |

Luật đọc:
1. **Bộ lọc mặc định của máy chủ:** lời gọi không kèm `price_*`/`area_*` bị lọc (`cond` cho thấy). Snapshot không có
   `meta.request.area_max` (lượt 10/11) là THIẾU — bộ nạp bỏ qua; mỗi `sourceId` chỉ nạp snapshot mới nhất có đủ bộ lọc.
2. Một dòng sản phẩm = `tr.p_row` trong `payload.html`; khoá nguồn `stock_id` nằm trong `data-url` của ô đầu; **giá nằm trong
   chú thích HTML** (`<!-- … -->`) — bộ bóc phải đọc cả phần chú thích. Cột hiện khác nhau giữa 177 và 178 (bảng cột ở
   `research-local/s10-thu-them-20261110.md`).
3. Thông tin dự án, giá chủ đầu tư, trạng thái quỹ căn là công khai (ROADMAP §3 mục 38); tên nguồn thật vẫn tầng A.

## Nguồn S11 `s11-nn1-du-an` — tra cứu công khai dự án của nhà nước (v8, DA24a)

- Thư mục `vn/vn__s11-nn1-du-an__<id>/` (`city = "vn"`). Chỉ phần công khai không đăng nhập; không form, không vượt captcha.
  Phạm vi lượt đầu: dự án có mục tiêu đầu tư «Nhà ở thương mại» và «Thương mại, dịch vụ/văn phòng».
- Nhịp: một lượt/tuần chạy tay (lượt đầu 10/11: 478 dự án, 8.986 BĐS, 0 lỗi); chưa có lịch.

| `kind` | `sourceId` | `payload` (nguyên văn) | `meta` |
|---|---|---|---|
| `project_list_page` | `list-thuong-mai-p<trang>` | `{ json: { rows[{id, code, name, developers, address}], page, pageSize, total, hasNext, partial, areaOptions } }` | `request` (`query`, `investmentObjectives`, `page`, `pageSize` = 10 như trang) · `procedure` |
| `project_detail` | `du-an-<id>` | `{ detail: {found, id, project{…}}, properties: [trang 1…30 của danh sách BĐS], locations: [] }` | `request {id}` · `procedures` · `tongBds` |
| `project_properties` | `du-an-<id>-bds-tu-p31` | `{ properties: [trang 31…N] }` — phần bù cho dự án hơn 300 BĐS | `request {id, pageSize, pages[]}` · `procedure` · `tongBds` · `boSungCho` (= `sourceId` item gốc) |

Luật đọc:
1. Một trang BĐS: `{ rows[{id, projectCode, propertyType, floor, area, updatedAt}], total, … }` — **không có giá, không có
   trạng thái giao dịch**. Đủ danh sách BĐS của một dự án = `project_detail.properties` ∪ mọi `project_properties` có
   `boSungCho` trỏ về nó (cùng lượt, `fetchedAt` gần nhau); đối chiếu số dòng với `meta.tongBds`.
2. `detail.project` mang tên, mã, chủ đầu tư (+ mã định danh), địa chỉ, loại/nhóm dự án, ngày và cơ quan phê duyệt, quy mô,
   tổng vốn, diện tích, pháp lý — thông tin dự án công khai (mục 38). Không có PII cá nhân.
3. Mảng `properties` rỗng hoặc `tongBds = 0` là bình thường (đa số dự án chưa công bố BĐS).

## Nguồn S07 `s07-danh-muc` — danh mục và thông tin dự án (v9, DAZ3)

- Thư mục `vn/vn__s07-danh-muc__<id>/` (`city = "vn"`, nguồn toàn quốc); danh sách của nguồn có 608 trang × 10 thẻ, tức khoảng 6.080 dự án
  (đo 11/11). Mỗi snapshot là một lô nhỏ (5–10 item) ghi ngay
  khi lấy được, để gãy giữa lượt không mất phần đã lấy — một lượt thu cho ra nhiều snapshot.
- **Không đăng nhập.** Thu bằng trình duyệt thật ở phiên khách; `meta.sessionLoggedIn = false` là bắt buộc với
  `project_list_page` và `project_catalog`; item có `true` hoặc thiếu cờ thì bộ nạp bỏ có đếm (Mạnh duyệt 11/11, Hỏi-1 của hàng
  `thu-danh-muc-s07`). Riêng `project_sitemap` của
  lượt 10/11 không ghi cờ (tệp công khai) — vẫn nhận.
- Nhịp và trần do làn thu chọn (ROADMAP §3 mục 39): tuần tự, một lời mỗi lần; gặp 403, 429 hoặc trang thử thách thì dừng
  cả lượt, nghỉ lùi dần 1 → 3 → 12 → 24 giờ; không vượt lớp chặn bot. Script thu ở `research-local/` (mang tên miền),
  không nằm trong kho. Tên nguồn thật và tên miền chỉ ở `source_registry` local.
- Phạm vi: **có** trang danh sách dự án, trang một dự án, sitemap dự án; **không** tin rao, SĐT, API có xác thực, API tiện
  ích quanh dự án.

| `kind` | `sourceId` | `payload` (nguyên văn) | `meta` |
|---|---|---|---|
| `project_sitemap` | `sitemap-chi-muc` · `sitemap-<loại hình>` | `{ xml }` | `request {path}` · `loaiHinh` · `soUrl` (đếm mọi `<loc>`, gồm cả trang lọc) · từ 11/11: `sessionLoggedIn`, `httpStatus` |
| `project_list_page` | `list-p<trang>` | `{ listHtml }` — khối bao mọi link dự án của trang, đã bỏ `form`, `script`, `style`, `svg`, hộp liên hệ | `request {path, page}` · `sessionLoggedIn` · `httpStatus` · `soThe` · từ 11/11: `soTheChinh`, `trangCuoi` |
| `project_catalog` | `pj<pjId>` | `{ canonical, title, description, ogImage, ldJson[], paramsScript, mainHtml }` | `pjId` · `path` (không host) · `finalPath` · `loaiHinh` · `sessionLoggedIn` · `httpStatus` · `bytesFull` · `mainBytes` · `children[]` · từ 11/11: `descLinks[]`, `relatedLinks[]` |

Payload:
- `listHtml`: mỗi trang có **10 thẻ chính** (`.js__project-card`: tên, nhãn trạng thái, diện tích, số căn, số toà, địa chỉ,
  tóm tắt, chủ đầu tư nếu có, ảnh) và **một khối «nổi bật» lặp ở mọi trang** (khoảng 6 thẻ). `meta.soThe` đếm cả hai
  (thường 16); `meta.soTheChinh` chỉ đếm thẻ chính. Danh sách sắp theo «mới nhất» nên một dự án có thể lùi trang giữa
  hai lượt — cùng `pjId` xuất hiện ở hai trang là bình thường.
- `mainHtml`: `outerHTML` của khối nội dung chính đã bỏ thẻ tin rao, form và hộp liên hệ, `script`, `style`, `svg`. Giữ
  nguyên, không bóc ở collector: tiêu đề, địa chỉ, nhãn trạng thái kèm mốc, thông số, bảng tổng quan, hộp thuộc tính (chủ
  đầu tư kèm mã `ep<id>`, pháp lý, quy mô, giá), mô tả, tiện ích, mặt bằng, câu hỏi thường gặp, dự án liên quan, album.
- `ldJson`: chữ của mọi khối JSON-LD (thường `BreadcrumbList` và `FAQPage`). `paramsScript`: chữ của script mang
  `latitude`, `longitude`, `legacyId` — toạ độ do nguồn công bố.

Luật đọc (bên nạp):
1. **Tên miền thật có trong payload** (link ảnh, `canonical`, `paramsScript`, link trong mô tả). Raw ở local nên được phép;
   `stg_s07_*` thì không: link trang thành đường dẫn tương đối, link ảnh thành `s07://<máy con>/<đường dẫn>`, tên miền đứng
   trần trong chữ thành «S07». Bộ nạp suy tên miền từ chính snapshot (hoặc đọc `S07_HOST` ở cấu hình local) và dừng,
   không ghi, nếu còn sót tên miền trong bất kỳ dòng nào.
2. **Loại hình và khu vực đọc từ `meta.path`** (`/du-an-<loại hình>-<khu vực>/<slug>-pj<id>`, 12 loại hình), không đọc
   `meta.loaiHinh`: 7 item `project_catalog` ghi trước 01:00Z ngày 11/11 mang giá trị cắt sai (bất biến, giữ nguyên).
3. **Địa chỉ có hai lớp**: dòng địa chỉ thường là hai cấp mới; `BreadcrumbList` và đường dẫn dùng quận cũ. Giữ cả hai
   nguyên văn; khớp xã/phường là việc transform.
4. **Dự án con**: trang cha không có khối riêng — `meta.children` rỗng ở mọi item đã thu. Link tới dự án khác nằm trong
   phần mô tả (`meta.descLinks`, bộ nạp tự bóc lại từ `mainHtml` nên item cũ cũng có) là ứng viên cha–con; quyết định
   cha–con là việc của làn Claude. `relatedLinks` là khối «dự án liên quan», không phải cha–con.
5. **Giá và lịch sử giá** trên trang dự án chỉ dùng nội bộ (ROADMAP §3 mục 27), không lên cổng.
6. Khoá ba bảng stg là `(snapshot_id, pj_id)`: nạp lại cùng snapshot không nhân dòng; một dự án thu lại ở snapshot sau là
   dòng mới. Chọn bản mới nhất theo `captured_at` (= `fetchedAt` của item) là việc của bước đọc stg.
   Cột `attributes` của `stg_s07_project` là mảng cặp `{label, value}` theo thứ tự nguồn (đối tượng jsonb không giữ thứ tự).
7. Sitemap lẫn trang lọc (theo giá, theo tỉnh) với trang dự án: chỉ `<loc>` kết thúc bằng `-pj<id>` là dự án.

## Nguồn con S03 `s03-tu-lieu-drive` — tư liệu sau link Drive/Docs trong bài S03 (v10)

Mạnh chốt 11/11: «Thu link Drive trước», lượt tải đầu «Bỏ PSD». Chưa có bộ nạp stg (hàng thuộc cụm «Kho tư liệu dự án»,
làn Claude); `import-airbnb.mjs` không có nguồn này trong ALLOWLIST.

- **Thu gì**: tệp sau các link Google Drive/Docs mà bài S03 dẫn tới — chỉ link «ai có link cũng xem được»; không đăng
  nhập, không cookie, không xin quyền. Bỏ tệp PSD và biểu mẫu Forms. Trần mỗi lượt 5 GB; video > 300 MB chỉ ghi item bỏ.
  Tệp Google gốc (Sheets/Docs/Slides) xuất sang xlsx/docx/pptx. Gặp 403/429, «vượt hạn mức xem» hay trang xác minh → dừng
  cả lượt, phần còn lại ghi `run-stopped-blocked`; không thử lại liên tục, không đổi cách để né.
- **Hợp đồng và giấy tờ người mua KHÔNG vào snapshot** (QĐ1; raw bất biến nên tệp đã vào `media/` không gỡ được): tệp có
  tên tệp HOẶC tên thư mục khớp HĐMB, hợp đồng, đặt cọc, thoả thuận, CCCD/CMND/căn cước, giấy tờ khách, xác nhận chuyển
  tiền, uỷ nhiệm chi — mọi loại tệp — chỉ ghi item `drive-file-skipped` `contract-review-needed`. Item này KHÔNG mang
  `name`, `folderPath`, `rootLinks` (tên tệp hợp đồng hay có tên người mua): chỉ `driveId`, `posts`, `skipReason`,
  `matchedRule` (`contract|id-card|payment-proof`, mã luật, không chép chữ khớp) và `bytesAnnounced`. Bản tải cho người soát
  để ngoài `snapshots/` (thư mục xoá được của máy thu); soát xong là «bản mẫu» thì lượt sau ghi vào một snapshot mới.
- **Layout**: snapshot thường `vn/vn__s03-tu-lieu-drive__<ts>/` gồm `items-0001.json.gz`, `media/<sha256[:16]>.<ext>` —
  tên theo băm NỘI DUNG (khác `media/` v2 của zalo-agent, băm URL) — và `manifest.json` khai đủ mọi tệp trong `files`.
  Hai tệp cùng nội dung chỉ lưu một bản. `manifest.schemaVersion = 10`; `coverage.methods = {"public-link-no-login": n}`.
- **RawItem**: một item mỗi mã tệp Drive (một tệp được nhiều bài dẫn tới vẫn một item; `posts[]` là hợp các bài);
  `sourceId` = mã tệp Drive; `meta.method = "public-link-no-login"`. `payload` chung: `driveId`, `name`, `folderPath`
  (mảng tên thư mục tính từ gốc link), `googleNative` (`spreadsheets|document|presentation|null`), `typeGuess`
  (`image|pdf|spreadsheet|document|presentation|video|archive|psd|other` — ĐOÁN theo đuôi tên tệp; bộ nạp suy lại từ
  `contentType` và magic bytes), `rootLinks` (link gốc trong bài), `posts` (`[{post_id, group, posted_at}]`). `kind`:
  - `drive-file` — đã tải: thêm `file` (đường `media/…`), `sha256`, `bytes`, `contentType`.
  - `drive-file-skipped` — không tải: `skipReason` một trong `psd-excluded`, `video-over-300mb`, `run-cap-5gb`,
    `contract-review-needed`, `large-file-pending` (Drive trả trang cảnh báo «không quét được virus» cho tệp trên khoảng
    100 MB — collector KHÔNG bấm xác nhận; cỡ trang ghi ở `sizeShown`, chờ người quyết), `run-stopped-blocked`;
    `bytesAnnounced` khi biết.
  - `drive-file-error` — tải lỗi: `error` (`http <mã>`, `trang HTML lạ thay vì tệp`).

Luật đọc:

1. Tệp chỉ ở máy thu: không sync cloud, không lên Invest hay API; soát từng tệp làm sau ở Ops.
2. `posts[].group` là tên nhóm S03 (tầng C, ADR-0007 sửa 24/10). Item không có tên hay SĐT người gửi, không có định danh
   tài khoản thu (tầng A).
3. Tên tệp và nội dung có thể chứa SĐT người bán (tầng C) — giữ nguyên, collector không chuẩn hoá.
4. Cùng `driveId` ở hai snapshot: lấy bản mới nhất theo `fetchedAt`; cùng `sha256` là cùng nội dung.

## Nguồn S09 `s09-danh-ba` — danh bạ căn: bản đồ (v15) + quỹ căn và căn cao tầng (v16)

> Số 15 ĐÃ GHIM (gói 1 bản đồ, trên main): v13 = S09 danh mục, v14 = S16 thuộc tính căn — cả hai đã ghim
> trên main. v16 khai tại mục con «Mở rộng v16» phía dưới (quỹ căn + căn cao tầng theo tầng). S17 lấy số
> kế tiếp sau 16, LL cấp khi dự án S17 được duyệt — KHÔNG tái dùng 15.

- Thư mục `vn/vn__s09-danh-ba__<id>/`; **không đăng nhập**, API danh bạ công khai (client `publicRequester`);
  `manifest.coverage.methods = {"danh-ba-cong-khai-http": n}`. Script thu ở `research-local/` (mang tên miền), không
  nằm trong kho; tên nguồn thật và tên miền chỉ ở `source_registry` local.
- Nhịp do làn thu chọn (đo 18/11: 3s trên ~1.600 lời 0 chặn); 403/429 → **dừng cả lượt**, chốt snapshot phần đã có
  kèm `manifest.error`, thoát khác 0; lỗi mạng/5xx thử lại 3 lần (5s/15s/30s) rồi ghi `meta.loi` và đi tiếp.
- **Payload nguyên văn** phản hồi `{code, data}` — collector không bóc, không chuẩn hoá. **Item rỗng vẫn ghi**
  (dự án 0 toà, toà 0 tầng, khu không kích hoạt) — `meta.so*` ghi số phần tử nhận được để đối soát «có trong
  danh mục ≠ có dữ liệu».
- **BT4 lần 1 (E9): ba loại khuôn của nguồn này trong bảng máy kiểm** — (1) loại bài/cây `code+data`
  (danh-mục, toa, tang, khu-thap-tang, can-thap-tang, can-cao-tang); (2) loại quỹ căn `data+meta`
  (quy-can, v16); (3) loại tải-bù-ảnh đã ghi ở mục S03. Riêng `quy-can`: `meta.duong` và `meta.status`
  là TUỲ CHỌN (bản quỹ căn 23/12 không luôn mang); `payload` được phép là `null` KHI `meta.loi` là
  chữ khác rỗng (lượt không có căn trong trang) — khai `payloadNullQuaLoi` ở bảng khuôn; kind khác
  không khai → payload null vẫn HỎNG.
- Một lượt thu gói 1 (bản đồ): 1 lời danh mục + 1 lời `toa` mỗi dự án + 1 lời `tang` mỗi toà + 1 lời
  `khu-thap-tang` mỗi dự án + 1 lời `can-thap-tang` mỗi khu. Gói 2 (căn cao tầng theo tầng) là lượt riêng —
  **không lẫn vào nguồn này ở lượt bản đồ**.

| `kind` | `sourceId` | `payload` (nguyên văn) | `meta` |
|---|---|---|---|
| `danh-muc` | `danh-muc` | `{code, data[du_an]}` — toàn quốc, 1 item/lượt | `duong` · `status` · `soDuAn` · `loi?` |
| `toa` | `<du_an_id>` | `{code, data[toa]}` — `data` rỗng khi dự án không kích hoạt toà | `duAnId` · `duAnTen` · `duong` · `status` · `soToa` · `loi?` |
| `tang` | `<toa_id>` | `{code, data[tang]}` — tên tầng nguyên văn («02», «12B») | `duAnId` · `toaId` · `toaTen` · `duong` · `status` · `soTang` · `loi?` |
| `khu-thap-tang` | `<du_an_id>` | `{code, data[khu]}` — phân khu thấp tầng | `duAnId` · `duAnTen` · `duong` · `status` · `soKhu` · `loi?` |
| `can-thap-tang` | `<khu_id>` | `{code, data[can], meta}` | bản 19/11: `duAnId` · `khuId` · `khuTen` · `size` · `soCanNhan` · `canDuTrang` — các lượt bù 20/11: `duAnId` · `khuId` · `tienTo` · `tongNguon` · `soCanNhan` · `loi?` |
| `quy-can` | `<du_an_id>·<trang>` | `{data[can], meta}` | `duAnId` · `trang` · `size` · `soCanNhan` · `tongNguon` · `loi` · `duong`? · `status`? |
| `can-cao-tang` | `<tang_id>` | `{code, data[can]}` | `duAnId` · `toaId` · `toaTen` · `tangId` · `tangTen` · `duong` · `status` · `loi` · `soCan` |

`canDuTrang` (lượt bản đồ 19/11) ĐẶT THEO MỐC size=2000 nhưng nguồn cắt cứng **500/lời** nên cờ
không bao giờ bật — bỏ từ lượt thu bù 20/11; đối soát đủ/thiếu bằng `meta.total` của phản hồi
(**tổng căn THẬT theo tiền tố** — vd khu 11.098 căn) so Σ mã gom. Đặc tả nguồn đã đo 20/11:
cắt cứng 500/lời; `page/offset/from/skip/sort/order/house_type/size>500` BỊ PHỚT lờ;
`property_number` là BỘ LỌC TIỀN TỐ mã căn (không phân biệt hoa/thường); phân trang thực tế =
duyệt tiền tố (prefix-DFS) từ quan sát + quét lỗ giữa dải số; phần không truy được qua tiền tố
khai trong bảng đối soát (đừng suy ra phần thiếu là gì).

**Luật hợp căn (các lượt bù 20/11)**: cùng khu có NHIỀU item `can-thap-tang` (mỗi tiền tố duyệt
một item, cùng `sourceId` = khu_id) và căn TRÙNG xuất hiện giữa các lá/lượt (tiền tố đè nhau do
cấu trúc mã đan xen `NHÀ.LÔ-CĂN`/`NHÀ.LÔ-CĂN TRỰC TIẾP`/`LÔ SỐ 3 CHỮ SỐ` cùng không gian) —
**bên đọc PHẢI hợp theo `data[].id`** (khử trùng id toàn khu), không cộng số `soCanNhan` giữa
các item; đối soát đủ/thiếu bằng Σ id hợp so `tongNguon` (lượt 48 khu 20/11: khu lớn nhất gom
hợp theo id 10.910 — số 10.974 trong tin XONG là đếm trùng tiền tố). `payload.meta` mang
`{page, size, total}` của nguồn — `total` là tổng căn THẬT theo tiền tố, dùng để đối soát.
Giữ nguyên khuôn `canDuTrang/size` chỉ để đọc bản 19/11 (bất biến).

Khuôn MỘT item mỗi kind (tên dự án/toà/khu ĐÃ THAY bằng giả; uuid rút gọn; `{code,data}` giữ khuôn thật):

```json
{"source":"s09-danh-ba","kind":"danh-muc","sourceId":"danh-muc","fetchedAt":"2026-11-19T00:49:00.000Z",
 "meta":{"duong":"<đường API · danh mục dự án>","status":200,"soDuAn":221,"loi":null},
 "payload":{"code":200,"data":[{"id":"00000000-0000-4000-8000-000000000001","name":"<du-an-gia-1>","project_locations":[{"district":{"code":"001","name":"<quan-gia>"},"province":{"code":"01","name":"<tinh-gia>"}}],"channel_code":["AVM"],"demand_code":["SECONDARY_BUYING","SECONDARY_SELLING"]}]}}
{"source":"s09-danh-ba","kind":"toa","sourceId":"00000000-0000-4000-8000-000000000001","fetchedAt":"2026-11-19T00:49:03.000Z",
 "meta":{"duAnId":"00000000-0000-4000-8000-000000000001","duAnTen":"<du-an-gia-1>","duong":"<đường API · toà theo dự án>","status":200,"soToa":4,"loi":null},
 "payload":{"code":200,"data":[{"id":"00000000-0000-4000-8000-0000000000a1","name":"TA1"},{"id":"00000000-0000-4000-8000-0000000000a2","name":"TB2"}]}}
{"source":"s09-danh-ba","kind":"tang","sourceId":"00000000-0000-4000-8000-0000000000a1","fetchedAt":"2026-11-19T00:49:06.000Z",
 "meta":{"duAnId":"00000000-0000-4000-8000-000000000001","toaId":"00000000-0000-4000-8000-0000000000a1","toaTen":"TA1","duong":"<đường API · tầng theo toà>","status":200,"soTang":29,"loi":null},
 "payload":{"code":200,"data":[{"id":"00000000-0000-4000-8000-0000000000b1","name":"02"},{"id":"00000000-0000-4000-8000-0000000000b2","name":"12B"}]}}
{"source":"s09-danh-ba","kind":"khu-thap-tang","sourceId":"00000000-0000-4000-8000-000000000002","fetchedAt":"2026-11-19T00:49:09.000Z",
 "meta":{"duAnId":"00000000-0000-4000-8000-000000000002","duAnTen":"<du-an-gia-2>","duong":"<đường API · khu thấp tầng theo dự án>","status":200,"soKhu":1,"loi":null},
 "payload":{"code":200,"data":[{"id":"00000000-0000-4000-8000-0000000000c1","name":"<khu-gia>"}]}}
{"source":"s09-danh-ba","kind":"can-thap-tang","sourceId":"00000000-0000-4000-8000-0000000000c1","fetchedAt":"2026-11-19T00:49:12.000Z",
 "meta":{"duAnId":"00000000-0000-4000-8000-000000000002","khuId":"00000000-0000-4000-8000-0000000000c1","khuTen":"<khu-gia>","size":2000,"soCanNhan":387,"canDuTrang":false,"duong":"<đường API · căn thấp tầng theo khu>","status":200,"loi":null},
 "payload":{"code":200,"data":[{"id":"00000000-0000-4000-8000-0000000000d1","name":"NT1-01","code":"NT1-01","increment_number":1005259}]}}
```

Khuôn lượt bù 20/11 (cùng kind, MỘT item mỗi tiền tố duyệt; hợp căn theo `data[].id`):

```json
{"source":"s09-danh-ba","kind":"can-thap-tang","sourceId":"00000000-0000-4000-8000-0000000000c1","fetchedAt":"2026-11-20T00:52:30.000Z",
 "meta":{"duAnId":"00000000-0000-4000-8000-000000000001","khuId":"00000000-0000-4000-8000-0000000000c1","tienTo":"NT1","tongNguon":740,"soCanNhan":220,"loi":null},
 "payload":{"code":200,"data":[{"id":"00000000-0000-4000-8000-0000000000d1","name":"NT1-01","code":"NT1-01","increment_number":1005259}],
            "meta":{"page":0,"size":500,"total":220}}}
```

Khoá nối với S16/S08 (chi tiết số đo ở tệp kê local của lượt, không commit):
- Căn cao tầng: `data[].name == data[].code`, khuôn `TÒA.TẦNG.CĂN` (ví dụ giả `TA1.12B.03`) — tách được 3 phần,
  so trực tiếp với cặp (`toa`, `ma_can`) của S16 và `property_code` của S08; tầng so được qua tên tầng nguyên văn.
- Căn thấp tầng: khuôn `NHÀ.CĂN` (ví dụ `NT1-01`) — tiền tố nhà theo khu, không tách được tầng (không có tầng);
  so qua bảng tên nhà ↔ tên khu của dự án.
- UUID dự án/toà/tầng/căn của nguồn này là quan hệ bền (khoá nối cấp cao nhất); **khác** namespace với
  `insight_by_block[].id` của nguồn `s09-du-an` — ánh xạ qua (`du_an_id`, tên toà), không so uuid chéo.

### Mở rộng v16 — quỹ căn (`quy-can`) và căn cao tầng theo tầng (`can-cao-tang`) (claudedp-2411-3, claudedp-2411-5)

Cùng nguồn `s09-danh-ba`, cùng thư mục `vn/vn__s09-danh-ba__<id>/`, cùng `coverage.methods =
{"danh-ba-cong-khai-http": n}`; chỉ đường công khai không đăng nhập; nhịp 3s; 403/429 → dừng cả lượt;
không gọi API đếm gộp (đang trả 400). `manifest.schemaVersion = 16` từ lượt 24/11. Các snapshot v16
(quỹ căn, gói 2, B3) nằm ở thư mục chờ ngoài `collector/snapshots` (chỉ-đọc, có tệp băm sha256) và
chuyển vào kho NGUYÊN TỆP sau khi hàng DA56 (bộ nạp S09, mang cả mục này) gộp — mục 16 KHÔNG gộp riêng.

| `kind` | `sourceId` | `payload` (nguyên văn) | `meta` |
|---|---|---|---|
| `quy-can` | `<du_an_id>` | `{data[căn], meta{code, page, size, total}}` — phản hồi đầy đủ kể cả `meta` của nguồn (khoá gốc chỉ có `data` và `meta`; `meta.code` là chuỗi «200»); một item mỗi TRANG | `duAnId` · `trang` (**đánh từ 0**) · `size` · `soCanNhan` (số căn nhận được của trang) · `tongNguon` (= `meta.total` của nguồn) · `duong`? · `status`? · `loi` |
| `can-cao-tang` | `<tang_id>` | `{code, data[căn]}` — MỘT item mỗi TẦNG, kể cả tầng trả rỗng | `duAnId` · `toaId` · `toaTen` · `tangId` · `tangTen` (nguyên văn «02», «12B») · `duong` · `status` · `loi` · `soCan` |

Luật đọc (bên nạp):

1. **Trang quỹ căn đánh từ 0**: lượt đầu 24/11 gọi trang từ 1 nên dự án ≤ 200 căn trả rỗng (bản
   `…T024022939` — bất biến, giữ nguyên để đối soát); bản đủ là lượt bù cùng ngày (trang từ 0,
   40 dự án nhận đủ 1.294/1.294). Bên đọc lấy bản đủ theo `captured_at` muộn hơn; chênh lượt là việc
   của bước đọc stg.
2. **Hợp căn quỹ căn theo `data[].id`** giữa các trang của cùng dự án (khử trùng); đối soát đủ/thiếu
   bằng Σ id hợp so `tongNguon` của trang đầu. `data[]` mang mã căn (`property_code`, khuôn
   `TÒA.TẦNG.CĂN`), giá (`min/max_selling_price`, `min/max_unit_price`), trạng thái, phân khu/toà
   (`sector_id`/`block_id`) — giá và trạng thái quỹ căn là dữ liệu công khai của nguồn (ROADMAP §3
   mục 38), đi qua stg bình thường. **Tầng A trong raw**: `galleries[].urls` mang tên miền CDN của nguồn
   và `geolocation` là toạ độ từng căn — raw ở lại máy thu; stg phải bỏ URL ảnh (hoặc đổi sang đường dẫn
   tương tự quy tắc S07) trước khi đi bất kỳ đâu.
3. `can-cao-tang` là gói 2 (DA43) và phần B3 ngoài Hà Nội (claudedp-2411-3): khoá bền từng cấp là
   uuid dự án; uuid + tên toà; uuid + tên tầng (`tangId` = `sourceId`). Căn khuôn `data[].name ==
   data[].code` dạng `TÒA.TẦNG.CĂN` — nối trực tiếp với (`toa`, `ma_can`) của S16 và `property_code`
   của S08; tầng so qua tên tầng nguyên văn.
4. Thu nhiều đêm thì mỗi đêm một snapshot mới (một dự án thu lại ở snapshot sau là dòng mới);
   chọn bản mới nhất theo `captured_at` là việc của bước đọc stg.

## Tín hiệu vận hành `lan-thu-gan-nhat` (schemaVersion 2) — ZC7

Máy thu ghi mốc **lần thu gần nhất của từng nguồn** (ZC7, claudedp-1712-6; mở lại cùng vòng) —
kể cả lần kiểm không có bài mới (lô POST toàn tin trùng / beat từ nhịp tim). Mục đích: chỉ tiêu
«lần thu gần nhất» đọc được từ đĩa máy thu, không hỏi DB, không hỏi log.

- **Tệp**: `stateDir/lan-thu-gan-nhat__<MÃ nguồn>.json` (vd `lan-thu-gan-nhat__S03.json`) —
  nằm trong stateDir của collector API (cùng chỗ `agent-seen.json`), **không** thuộc raw
  snapshot, **không** sync cloud, **không** đụng `stg_*`.
- **Khuôn** (schemaVersion 2 — phân biệt HAI thứ: lần kiểm gần nhất và lần cuối CÓ tin mới):
  ```jsonc
  {
    "schemaVersion": 2,
    "nguon": "S03",                    // CHỈ MÃ nguồn (S03/S05…) — không tên thật (tầng A)
    "moc": "2026-12-21T01:00:00.000Z", // mốc ISO của lần KIỂM gần nhất (mọi POST hợp lệ, kể cả beat 0 tin)
    "tinMoi": 12,                      // tin mới của lần CÓ TIN gần nhất (giữ nguyên khi lần kiểm không có tin mới)
    "tinTrung": 3,                     // tin trùng của lần CÓ TIN gần nhất
    "mocCoTin": "…|null"               // giờ ISO của lần CÓ TIN gần nhất (null khi chưa từng có);
                                       // beat/lô toàn trùng chỉ nhích `moc`, KHÔNG đụng ba trường còn lại
  }
  ```
  (v1 có `snapshotId` — bỏ ở v2: snapshot zalo-agent gộp tin nhiều nguồn, không gán nguồn
  riêng được; bản v1 đọc về là null — chưa có dữ liệu thật trên máy.)
- **Điểm ghi**: collector API ghi ngay khi nhận một POST `/agent-report` hợp lệ của nguồn
  theo dõi (agent_id `openclaw-hook` → S03, `apify-facebook` → S05) — qua module
  `collector/src/core/lan-thu.ts` (`ghiLanThu`/`docLanThu`, hằng `NGUON_THEO_AGENT`);
  fire-and-forget, hàng đợi tuần tự per nguồn (mốc cùng nguồn không đảo thứ tự), lỗi ghi
  chỉ ra log — tín hiệu hỏng không che mất tin. Ghi atom (tệp tạm + rename).
- **Beat lượt-rỗng**: nguồn kiểm mà không có bài mới phải vẫn gọi để mốc nhích. Khuôn beat:
  POST `/agent-report` với `messages: []` (mảng rỗng — server nhận, không buffer gì, chỉ ghi
  mốc). Người gửi beat S03 là **script nhịp tim** `collector/scripts/zalo-heartbeat.sh`
  (lịch 15 phút, plist có sẵn): chỉ gửi khi MỌI tài khoản đang nối — mất nối hay không đọc
  được trạng thái thì không gửi; POST hỏng hay mã khác 202 thì log nhịp thêm một dòng
  `beat lan-thu <mã>` (000 khi collector không lên), không làm hỏng
  nhịp tim; chỉ POST tới collector API tại máy. Nguồn S05: bộ thu Apify khi 0 bài vẫn POST
  beat (BT13 làm khi nhận tệp — ZC7 không chạm tệp đó). Hook Zalo KHÔNG gửi beat (mở lại
  1712-6: beat trong hook chỉ chạy khi có tin mới — mất đúng lúc cần tín hiệu, và mỗi tin
  kéo thêm một POST rỗng).
- **SchemaVersion của manifest snapshot KHÔNG đổi** — tín hiệu là tệp vận hành riêng, snapshot
  bất biến giữ nguyên khuôn. Bản ghi này là schemaVersion 2 của tệp tín hiệu.

## Nguồn S01 — bộ thu chi tiết: bản ghi căn (v17, claudedp-2112-28)

Bộ thu chi tiết của S01 (cùng mã nguồn với bộ thu danh sách) ghi `kind = "listing"`, một item mỗi căn,
`manifest.schemaVersion = 17` từ lượt kế sau khi gộp. **Chỉ bộ thu chi tiết ghi 17**: số khai ở
`Collector.schemaVersion` của bộ thu; hằng mặc định của lõi không đổi nên bộ thu danh sách của S01 và mọi nguồn
khác vẫn ghi số cũ. `coverage.notes` của manifest ghi ba số đo: «nguồn giá: khối đặt phòng x · phản hồi trang y ·
không có giá: z».

| Khoá `payload` | Nội dung | Khi nào có |
|---|---|---|
| `url` | URL trang căn đã nạp (kèm cửa sổ ngày hỏi giá) | luôn |
| `deferredState` | JSON nhúng `#data-deferred-state-0` nguyên vẹn | luôn (null nếu không đọc được) |
| `pdpSections` | thân phản hồi các phần của trang, nguyên vẹn | luôn (null nếu không tới) |
| `calendar` | thân phản hồi lịch 12 tháng, nguyên vẹn | luôn (null nếu không tới) |
| `pdpBookIt` | **v17**: thân phản hồi khối đặt phòng, nguyên vẹn — nơi duy nhất trên trang còn mang giá từ 13/12/2026 | **luôn có khoá**; `null` khi phản hồi không tới |
| `httpStatus`, `pageTitle`, `pageOutcome` | mã trạng thái, tiêu đề tài liệu chính, cờ phân loại (`live` · `gone` · `empty`) | chỉ lượt theo tệp ID |

Luật bất biến: `pdpBookIt` thuộc **cùng một lần nạp** với `url`, `deferredState` và `pdpSections` được ghi. Bộ thu nạp
lại một trang theo hai lối (trang trống nạp lại một lần; không có giá ở cửa sổ mặc định thì nạp lại theo cửa sổ có
chỗ trống): khi lần hai được chọn để ghi thì các khoá ấy của lần hai, khi vẫn không có giá thì của lần một.
**Ngoại lệ là `calendar`**: ở lối nạp lại theo cửa sổ, lịch của lần hai không tới thì item giữ lịch của lần một; item
không có dấu nào cho biết đã giữ. Căn đã rời, căn trống vẫn thành item và vẫn có khoá `pdpBookIt` (thân nếu bắt được,
nếu không `null`).

Luật đọc giá (bên nạp và bên transform):

1. `pdpBookIt.data.node.pdpPresentation.bookIt.structuredDisplayPrice.primaryLine` mang giá **TỔNG cho số đêm của
   cửa sổ đã hỏi**, không phải giá một đêm (`displayPriceStyle = TOTAL_ONLY`). Số đêm nằm ở `primaryLine.qualifier`
   («cho 1 đêm», «cho 2 đêm»). Giá một đêm = tổng sau giảm chia cho số đêm ở `qualifier`, làm tròn tới đồng; tổng sau
   giảm là `discountedPrice`, không có thì `price`, không có nữa thì `priceString`. **Không dùng đơn giá in sẵn**
   «N đêm x P» ở `explanationData`: P có lúc là giá trước giảm. Bộ đọc đang chạy: `pipeline/lib/s01-gia.mjs` (HT76).
   Ví dụ: tổng «3.030.982 ₫» với nhãn «cho 2 đêm» → 1515491 đồng một đêm. Bản thu 08/12/2026 có sẵn cả hai hình
   «cho 1 đêm» và «cho 2 đêm».
2. Chuỗi giá ghi nguyên văn của nguồn — số, khoảng trắng không ngắt (U+00A0), dấu ₫.
3. Trước 13/12/2026 (các bản `schemaVersion` 4): giá nằm ở
   `pdpSections.data.presentation.stayProductDetailPage.sections.sections[].section.structuredDisplayPrice` của
   các khối `BookItSection`; từ 13/12 các khối này chỉ còn `__typename`. Bản thu từ 13/12 tới khi v17 chạy không
   lưu phản hồi khối đặt phòng nên không lấy lại được giá — phải thu lại.
4. Danh sách gợi ý của nguồn (các căn khác) là một phản hồi riêng; bộ thu không bắt, không ghi.
5. `meta.hasPrice` chỉ là cờ «bộ thu đọc được một giá hợp lệ»; không ghi chuỗi giá vào `meta`.

**Bên nạp phải chấp nhận `schemaVersion` 17** cho bộ thu chi tiết S01: chưa nhận thì mọi bản thu v17 bị từ chối nạp.
Bên nạp trên `main` nhận `{1..11, 17}` từ 22/12/2026 (HT76).

Bản máy kiểm (`contract/hop-dong.mjs`) đòi `pdpBookIt` có mặt ở phiên bản 17 và cho `deferredState`, `pdpSections`,
`calendar`, `pdpBookIt` được null: căn đã rời và trang trống không có phản hồi nào mà vẫn thành bản ghi.

## Lịch sử phiên bản

- **schemaVersion 17 (2026-12-22, claudedp-2112-28 — S01 bộ thu chi tiết: thêm khoá `payload.pdpBookIt`)**: bản
  ghi căn của bộ thu chi tiết S01 thêm `payload.pdpBookIt` = thân phản hồi khối đặt phòng nguyên vẹn (nơi duy nhất
  trên trang còn mang giá từ 13/12/2026), `null` khi phản hồi không tới, cùng lần nạp với `pdpSections` — khuôn ở
  mục «Nguồn S01 — bộ thu chi tiết». Chỉ bộ thu chi tiết S01 ghi `manifest.schemaVersion = 17` (khai ở
  `Collector.schemaVersion`); bộ thu danh sách S01 và nguồn khác không đổi. `meta` không thêm trường. **Bên nạp
  phải chấp nhận 17** (nhận từ 22/12/2026, HT76). Bản máy kiểm cho `deferredState` của S01 được null.
- **schemaVersion 16 (2026-11-24, claudedp-2411-3 và claudedp-2411-5 — S09 quỹ căn + căn cao tầng theo tầng)**: nguồn
  `s09-danh-ba` thêm hai kind `quy-can` (B4, 394 dự án) và `can-cao-tang` (gói 2 Hà Nội + B3 ngoài
  Hà Nội) — khuôn ở mục «Mở rộng v16». RawItem không thêm trường chung; payload nguyên văn;
  `manifest.schemaVersion = 16` từ lượt 24/11. Các snapshot v16 (quỹ căn, gói 2, B3) ghi ở thư mục chờ
  ngoài `collector/snapshots` (chỉ-đọc, có tệp băm sha256), chuyển vào kho nguyên tệp sau khi hàng DA56
  (bộ nạp S09, mang cả mục này) gộp — mục 16 KHÔNG gộp riêng.
- **schemaVersion 15 (2026-11-19, claudedp-1811-12 — S09 danh bạ căn, gói 1 bản đồ; ĐÃ GHIM, trên
  main)**: thêm nguồn
  `s09-danh-ba` (mục ở trên) với năm kind `danh-muc/toa/tang/khu-thap-tang/can-thap-tang`, payload nguyên văn
  `{code,data}`. Chưa có bộ nạp/migration (làn Claude giữ 115); gói 2 căn cao tầng theo tầng là
  lượt riêng của nguồn này (DA43 đã ký Cổng Phạm vi, chờ Cổng Bằng chứng).
- **schemaVersion 13 (2026-11-14, claudedp-1411-8 — S09 danh mục dự án khuôn API, bộ nạp `stg_s09_item`)**: nguồn
  `s09-du-an` (khuôn API, một lượt thu toàn danh mục `vn/vn__s09-du-an__<ISO>/`, `manifest.coverage.methods =
  {"api-cong-khai-http": n}`; snapshot 13/11 mang `schemaVersion 1` trong manifest — bất biến giữ nguyên, bộ nạp nhận
  diện theo `source`; số 13 bỏ qua 12 vì **v12 = S16 (nháp chờ duyệt)** — snapshot S16 13-14/11 đã
  ghi 12). Hình dạng item: `danh-muc` (`{ url, soTrang, soDuAn }`, một item mỗi lượt) và `du-an` (`du-an-<id>`,
  `{ url, danhMuc, chiTiet: { data, meta: { code } } }` — `data.id` uuid là khoá dự án; `insight_by_block[]` là toà
  (`id` uuid khoá toà, `block_code`/`block_name`, `sector_uuid` và `handover_date_from` có thể vắng, một tên có thể
  hai `id`); `insight_by_sector[]` phân khu; `blocks` KHÔNG phải số toà; `chiTiet.meta.code` khác `"200"` → item
  không dùng. **Bên đọc không dùng `manifest.coverage.notes` và `item.meta` làm dữ liệu** — lời Mạnh kèm bản 13/11:
  «meta.layTu và notes của manifest bị sửa 12:16Z 13/11; payload không kiểm được vì mất sha256 gốc». Nạp bằng
  `pipeline/import-s09.mjs` (dùng lại `dongItemS09` + `CAU_CHEN_S09_ITEM` của DA31) vào `stg_s09_item`
  (migration 097): tự chèn dòng `airbnb_snapshots` (city `vn`, source `s09-du-an`, ON CONFLICT DO NOTHING), in số
  bỏ theo ba lý do (thiếu sourceId / kind lạ / chi tiết lỗi); bản 13/11 kỳ vọng 345 dòng bỏ 0/0/0, nạp lại 0.
  Toà/phân khu/cụm dựng ở lệnh dựng danh bạ (view `v_s09_toa`, `v_s09_phan_khu`) — không phải việc bộ nạp. Bản ghi
  đầy đủ: `_acceptance/toa-s09-hai-khu-vao-danh-ba/s09-data-contract-api-nhap.md` (soạn DA31, đã soát 14/11).

- **schemaVersion 11 (2026-11-11, DA29 s10-bang-hang-vao-danh-ba — meta dự án cho danh bạ)**: nguồn `s10-bang-hang`
  thêm `meta.duAn` (tên dự án cha), `meta.phanKhu` (tên phân khu) trên item `stock_table` (lượt thu 11/11 đã phát;
  `projectLabel` có từ v8), và item `kind project_tree` theo hình dạng thực tế lượt 11/11 (sourceId `project-tree`,
  payload `{ items }`, meta `{ from }`). Bên import ghi mỗi item stock_table một dòng `stg_s10_project`
  (migration 089 của làn Claude). THỨ TỰ SỐ PHIÊN BẢN: v9 = S07 `s07-danh-muc` và v10 = `s03-tu-lieu-drive` đã dùng trên
  nhánh DAZ3 của phiên thu thay (chưa gộp khi viết dòng này) — nhánh v11 lấy số 11 để không trùng khi gộp;
  bên import nhận `{1..11}`. Snapshot S10 ngày 11/11 mang `schemaVersion 4` (cùng hình dạng, bất biến, giữ nguyên).

- **schemaVersion 10 (2026-11-11, phiên thu thay làn thu — S03 tư liệu Drive, lượt tải đầu)**: thêm nguồn con
  `s03-tu-lieu-drive` (kind `drive-file`, `drive-file-skipped`, `drive-file-error`) — hình dạng ở mục nguồn phía trên.
  `media/` của nguồn này đặt tên theo băm nội dung. Manifest ghi `schemaVersion 10`. Chưa có bộ nạp; bên import chưa nhận
  nguồn này (bỏ qua có dòng báo).
- **schemaVersion 9 (2026-11-11, phiên thu thay làn thu — DAZ3 S07 danh mục dự án)**: thêm nguồn `s07-danh-muc` (kind
  `project_sitemap`, `project_list_page`, `project_catalog`) — hình dạng ở mục nguồn phía trên. RawItem không thêm trường
  chung. Mọi snapshot S07 tới nay mang `schemaVersion 4` trong manifest (`SnapshotWriter` chưa nhận số phiên bản; cùng
  hình dạng, bất biến, giữ nguyên) — bộ nạp nhận diện theo `source`, chấp nhận `{1..9}`. Nạp bằng
  `pipeline/import-s07-danh-muc.mjs` (bộ nạp riêng; `import-airbnb.mjs` không có nguồn này trong ALLOWLIST nên bỏ qua có
  dòng báo) vào `stg_s07_project_card`, `stg_s07_project`, `stg_s07_sitemap_url` của migration 093 (làn Claude); DB chưa
  áp 093 thì in `CHUA-AP-093`, thoát 0, không đánh dấu snapshot đã nạp.
- **schemaVersion 8 (2026-11-10, liên làn thay làn thu — DA24a S11, bảng hàng S10)**: thêm hai nguồn `s10-bang-hang`
  (kind `stock_table`, `project_tree`) và `s11-nn1-du-an` (kind `project_list_page`, `project_detail`, `project_properties`)
  — hình dạng ở hai mục nguồn phía trên. RawItem không thêm trường chung. Snapshot hai nguồn này ghi ngày 10/11 mang
  `schemaVersion 4` (ghi trước khi khai, cùng hình dạng — bất biến, giữ nguyên); từ lượt kế ghi 8 (`SnapshotWriter` nhận
  `{ schemaVersion: 8 }`). **Bên import phải chấp nhận `{1..8}`** và thêm hai nguồn vào ALLOWLIST cùng migration bảng
  `stg_s10_*` / `stg_s11_*` (làn Claude, sổ số migration giữ số); trước đó snapshot hai nguồn bị bỏ qua có dòng báo, không lỗi.

- **schemaVersion 6 (2026-11-05, ma-album-s03 — gộp cùng v7 để hai nhánh không xung đột)**:
  thêm `RawItem.meta.albumMeta` cho kênh tin S03 (khoá album từ
  `content.params`: `group_layout_id` + `id_in_group` bắt buộc,
  `total_item_in_group`/`is_group_layout`/`child_number`/`msg_type` tuỳ chọn);
  item đi trong `media[]` mục chỉ chứa `albumMeta`. Kênh khác không đụng.
  (0711-37(e): v6 từng chỉ khai trên nhánh album chưa gộp — khai đây để
  v7 (kế tiếp) không tạo lỗ hổng «nhánh nào cũng đúng, gộp thì thiếu».)
- **schemaVersion 7 (2026-11-06, link-nguoi-ban-s03/claudedp-0611-6)**: thêm
  nguồn `s03-ho-so` + kind `ho-so` (hồ sơ người bán S03 tra theo mã tài khoản
  qua phiên kênh đang nối — chỉ đọc, có trần, tự dừng). Mỗi lô kết quả thành
  MỘT snapshot riêng: `RawItem` = `sourceId = "<ma_tai_khoan>__<lay_luc ISO>"`,
  `payload = {ma_tai_khoan (số), username (chuỗi ≤120, rỗng khi không có),
  loai (co-username|khong-username|khong-ro|khong-tim-thay)}`, `meta =
  {city, loai_ket_qua, ts}` — KHÔNG PII nào khác (không SĐT/tên/ảnh/ngày sinh
  lên snapshot). Chỉ nguồn `s03-ho-so` ghi kind này; các nguồn khác giữ
  version cũ. **7 là số kế tiếp sau 6 (`album_meta`, nhánh ma-album-s03 chưa
  gộp) — bên import phải chấp nhận `{1..7}`, với {6,7} phía S03 bất kể thứ tự
  gộp hai nhánh.** Bảng stg hồ sơ + ghi liên lạc theo migration 080 (làn
  Claude); bộ nạp gặp DB chưa có 080 in `CHUA-AP-080`, thoát 0, KHÔNG đánh
  dấu snapshot hồ sơ đã nạp, loại khác nạp như cũ.
- **schemaVersion 5 (2026-11-02, claudedp-0211-1 hợp đồng người bán)**: thêm
  `RawItem.seller` (người bán: `accountRef` · `displayName` · `phone` E.164 ·
  `phoneStatus` · `seenAt`) — tầng C theo ADR-0007 mục 9; S08 vẫn xoá SĐT khi
  ghi thô. Tương thích cũ (seller tùy chọn — kênh không người bán bỏ key);
  **bên import phải chấp nhận `{1..5}`** (`import-airbnb.mjs`,
  `import-chotot.mjs` nới cùng vòng). Collector TS chưa đổi mặc định (vẫn ghi
  4) — từng kênh chuyển lên 5 khi được cấp vòng thu số riêng.
- **schemaVersion 4 (2026-10-24, PL10/claudedp-2310-12; sửa chữ 2610-22)**:
  thêm kind `inventory_unit` + nguồn `s08-danh-muc` (S08 — quỹ căn chủ đầu tư,
  sourceId = sha256(S08|project|product_code), meta {projectId, projectType,
  state notSold|sold|detail, productCode}; payload bản ghi API nguyên vẹn,
  KHÔNG contact_data). Từ 24/10 (mở rộng all) kind `project_catalog` — mỗi dự
  án 1 item danh mục, state=catalog, productCode=project-<id>, sourceId =
  sha256(S08|catalog|project_id) TÁCH khỏi item detail cùng dự án (2610-22(2)
  sửa trùng sha256(S08|project|id) cũ — snapshot cũ giữ nguyên, bất biến).
  Tương thích cũ; bên import chấp nhận `{1,2,3,4}`.
- **schemaVersion 3 (2026-10-23, claudedp-2310-11 Kev-nhãn)**: thêm
  `RawItem.meta.kev = {p, model, threshold, at}` cho nguồn `zalo-agent`/`openclaw-hook` —
  điểm gate Kev-4B đi CÙNG tin như dữ liệu (p=null khi gate down); KHÔNG còn lọc p<0.9 ở
  hook. Bên tiêu thụ v2 bỏ qua key lạ vẫn đọc được; **bên import phải chấp nhận `{1,2,3}`**.
- **schemaVersion 2 (2026-10-22)**: thêm file `media/*` trong snapshot +
  `RawItem.meta.mediaFiles` (ảnh zdn.vn tải lúc flush vì URL có hạn). Mọi hình
  dạng v1 giữ nguyên — bên tiêu thụ v1 bỏ qua key lạ vẫn đọc được items; chỉ
  khác số `schemaVersion`. **Bên import phải chấp nhận `{1,2}`** (hiện
  `pipeline/import-airbnb.mjs` đang chốt `!== 1` — cần nới trước khi merge).
- schemaVersion 1: bản gốc.

## Quy tắc tiêu thụ (bên one-invest)

1. Đọc `manifest.json`; từ chối snapshot nếu `schemaVersion` chưa hỗ trợ.
2. Verify `sha256` từng file trong `files` trước khi gunzip + parse (gồm cả
   `media/*`).
3. Không bao giờ ghi lại vào raw zone; transform luôn tạo tầng mới (staging DB).
4. `coverage` ghi kèm kết quả transform để hiển thị độ tin cậy trong sản phẩm.
5. Snapshot có `error` (run failed) vẫn hợp lệ về hình dạng — dùng cho chẩn đoán,
   không dùng làm nguồn metrics.
6. Ảnh `media/*` là PII tầng A (ADR-0007): chỉ máy local, không sync cloud.
7. **Nạp lại stg từ raw (replay): snapshot tải-bù ảnh S03 phải nạp SAU CHÓT.**
   Snapshot bù mang `manifest.coverage.loai = "tai-bu-anh-2511"` và tên theo
   **giờ chạy** (từ 25/11; 5 snapshot 21–25/11 ghi trước đó mang tên NGÀY ĐĂNG —
   `…2026-11-21T143738670 · …22T140520119 · …23T134413716 · …24T131547604 ·
   …25T125516859`). Bộ nạp ghi `media_files` thay trọn khi giá trị khác null,
   nên replay theo thuần thứ tự tên sẽ để bản gốc (entry lỗi) nạp sau đè ảnh đã
   bù của 695 bài: 21/11 177 · 22/11 318 · 23/11 35 · 24/11 165 · 25/11 0.
   Quy tắc: nạp snapshot thường theo tên trước, mọi snapshot
   `coverage.loai = "tai-bu-anh-2511"` phase CUỐI — hàm sẵn
   `sapXepReplay()` trong `pipeline/backfill-s03-media-2511.mjs`. Hai chỗ nạp
   lại raw hiện biết: `scripts/zalo-import-daily.sh` khi state đặt lại về
   `00000000T000000`, và `pipeline/finalize-hanoi.sh` trên DB mới.
