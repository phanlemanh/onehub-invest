# AC2 bước che chừa khoá ảnh — thiết kế

Hàng AC2 (`che-nguon-chua-khoa-anh`, T3, đợt ac1-ngoai-0812, đứng trên AC1). Nguồn: Ngoài-1 của AC1 ảnh đầu tin rao (soát vòng 3,
P1), Mạnh chọn «mở hợp đồng mới» ở Cổng Bằng chứng 08/12; GS cấp mã 10/12; Mạnh gõ ở phiên GS «AC2 bước che chừa khoá ảnh: mở vòng
làm ngay» (11/12).

## Vấn đề

Bước che tên nguồn của sync-cloud (HT26, `cheDuLieu` → `cheDong` → `cheO`) che MỌI ô chữ của MỌI bảng FILL, rồi bộ chặn
`assertNoSourceNames` soát lại và dừng cả lượt nếu còn trúng. Bảng `media_public` (AC1) có hai ô là chuỗi ngẫu nhiên do máy sinh:

- `media_key` — `randomBytes(16)` base64url, đúng 22 ký tự; cloud có CHECK `media_public_key_mo` {22}.
- `object_key` — 22 ký tự base64url + `.webp`; là TÊN TỆP trong thùng ảnh; cloud CHECK `{8,128}\.webp`.

Chuỗi ngẫu nhiên có chữ nên có lúc chứa một biến thể tên nguồn (3–6+ ký tự, gập hoa thường). Khi đó `cheO` thay đoạn ấy bằng mã
S0x: khoá đổi độ dài → CHECK cloud đỏ → cả lượt đồng bộ lùi; tên tệp đổi → URL ảnh trỏ tệp không có → ảnh hỏng im lặng.

## §1 Bảng phủ ca (số đếm từ DB, chỉ số và cờ)

Nguồn: bản chép DB máy thu trên M5 (`oneinvest_may_thu`), bộ nạp chung `entriesFromRows` (có cờ `match_whole`), `cheDong` thật của
`pipeline/sync-cloud.mjs` (main 1fa36de2). Probe chỉ in số đếm, không in tên nguồn hay ngữ cảnh.

| Chiều | Giá trị | Số đếm | Ai đọc đầu ra phía sau |
|---|---|---|---|
| Dòng `media_public` hiện có | bản chép M5 | 0 dòng (bảng có, chưa có lượt dựng) | lượt đẩy ảnh lên thùng · cổng Invest · mặt API PB4 |
| Dòng `media_public` hiện có | DB máy thu Mac mini | chưa đo — cần khoá s4; đo ở bước áp (§5) | như trên |
| Từ điển tên nguồn | dòng sổ → mục → biến thể | 17 → 41 → 87 | bước che, bộ chặn, lệnh dựng (mới) |
| Biến thể theo độ dài | 3 · 4 · 5 · ≥6 ký tự | 1 · 1 · 1 · 84 | — |
| Biến thể chỉ gồm ký tự base64url (nằm được trong khoá) | 3 · 4 · 5 · ≥6 ký tự | 1 · 1 · 1 · 61 | — |
| Ô bị `cheDong` sửa trên 200.000 dòng giả sinh như lệnh dựng | `media_key` · `object_key` | 4 · 5 (= 4,5·10⁻⁵ mỗi dòng) | lượt đẩy (tên tệp), cổng Invest (URL), API |
| Xác suất ≥1 ca trong một lượt | S03 ~6 nghìn dòng · S06 ~100 nghìn dòng | ≈24% · ≈99% | lượt đồng bộ |
| Chiều đỏ: tên nguồn cấy vào `resource_record_key` | trường chữ không phải khoá | bị che 1/1 | bộ chặn |

Ô bỏ: `originating_system_name` (đã là mã S0x, CHECK `^S[0-9]{2}$` — không mang chữ tự do), `image_width/height`, `media_order`
(số — `cheDong` bỏ qua số), `created_at` (dấu giờ) — ngoài phạm vi, vì không mang chữ ngẫu nhiên. Các bảng FILL khác: không có ô
khoá ngẫu nhiên do máy sinh — ngoài phạm vi, giữ nguyên hành vi che.

## §2 Phương án

Hai lớp, cùng một luật khuôn:

1. **Lệnh dựng không sinh khoá trúng tên** (`pipeline/lib/anh-cong-khai.mjs`). `khoaCongKhai` và `tenTep` nhận thêm từ điển
   (`entries` của `docSourceNameEntries`) và sinh lại tới khi `findSourceNames(giá trị, entries)` rỗng (lõi khớp chung — cùng lõi
   mà `cheO` và `guardValues` của bộ chặn dùng). Từ điển rỗng → ném (không biết tên thì không bảo đảm được). Quá trần lần sinh
   (64; xác suất trúng một lần ≈ 2·10⁻⁵ nên trần này không bao giờ chạm khi từ điển lành) → ném nêu số lần. Bộ sinh ngẫu nhiên
   tiêm được để test đi qua nhánh sinh lại. `pipeline/anh-cong-khai.mjs` đọc từ điển một lần đầu lượt rồi truyền cho cả hai hàm;
   `soatKhoaCongKhai` (AC-5 của AC1) giữ nguyên.
2. **Bước che và bộ chặn chừa đúng hai ô ấy, chỉ khi đúng khuôn máy sinh** (`pipeline/sync-cloud.mjs`, mục HT26). Một bảng khai
   `CHUA_KHUON` — `media_public.media_key` `^[A-Za-z0-9_-]{22}$`, `media_public.object_key` `^[A-Za-z0-9_-]{22}\.webp$`. Ô khớp
   khai → bước che không sửa (sửa là gãy khoá, gãy tên tệp), không đếm. Bộ chặn soát riêng ô ấy: mọi đoạn trùng (`findSourceNames`,
   có `start`/`end`) dài tối đa `TRAN_DOAN_CHUA` = 5 ký tự thì cho qua; có đoạn từ 6 ký tự (tên nguồn trọn dài, biến thể viết liền
   của tên miền) thì NÉM, thông điệp nêu `media_public.<cột>` và «đoạn trùng dài», không dòng nào rời máy. Trong bản soát cấp dòng,
   giá trị ô khuôn được thay bằng `null` để lọc thô và khớp cụm qua ranh ô không ghép nó với ô kế bên. Ô lệch khuôn (sai độ dài, ký
   tự ngoài base64url, đuôi khác `.webp`), cùng tên cột ở bảng khác, và mọi ô chữ khác của `media_public` → che và soát y như cũ.

   Vì sao ngưỡng 5: từ điển có 61 biến thể ≥6 ký tự nằm được trong khoá, xác suất một khoá ngẫu nhiên chứa một biến thể ấy ≈ 10⁻⁶
   (17 vị trí × (2/64)⁶ × 61), còn 9 ca đo được trên 200.000 dòng (§1) gần như hết là đoạn 3–5 ký tự (AC-8 đếm theo độ dài). Ngưỡng
   5 phủ ca thật hay gặp, và không để tên nguồn trọn dài hay tên miền đi qua dù một bộ ghi khác lỡ ghi chữ vào hai ô. Giá: khoá cũ
   trúng một tên dài mới thêm vào sổ (≈10⁻⁶ mỗi khoá mỗi tên) làm lượt dừng có tên — đổi tay khoá ấy.

Lớp 1 đảm bảo khoá mới không bao giờ trúng với từ điển hôm nay. Lớp 2 cần vì từ điển LỚN DẦN: thêm một tên nguồn vào
`source_registry` sau khi khoá đã công khai thì khoá cũ có thể trúng — đổi khoá lúc ấy là gãy URL ảnh đã ra ngoài. Lớp 2 không làm
lộ gì: chuỗi trong ô là ngẫu nhiên, đoạn trùng tên nguồn không mang thông tin về nguồn.

`leakGate` (soát cloud sau tráo) không đổi và không soát giá trị ô: nó chỉ đếm dòng của bảng tầng A và bảng thô, kiểm khuôn
`sale_offers.seller_ref`, quyền `sync_stage`, quyền đọc của anon và cột ngoài `CLOUD_ALLOW` — nên ô đã chừa không làm nó đỏ; AC-7
giữ nguyên thân hàm. `CLOUD_ALLOW`, `FILL`, `BANG_TUY_CHON`, `selectList` không đổi. Không ghi cloud, không DDL cloud,
không chạy sync-cloud thật.

```mermaid
flowchart LR
  A[ô của dòng đọc từ máy thu] --> B{bảng media_public<br/>và cột media_key / object_key?}
  B -- không --> C[che + soát như cũ]
  B -- có --> D{đúng khuôn máy sinh?}
  D -- không --> C
  D -- có --> F{mọi đoạn trùng tên nguồn<br/>dài ≤ 5 ký tự?}
  F -- có --> E[giữ nguyên byte, không đếm,<br/>gửi lên như ghi ở máy thu]
  F -- không --> G[bước che không sửa ô,<br/>bộ chặn NÉM: dừng lượt, không dòng nào rời máy]
```

### Lối đã loại

- **Chừa mọi đoạn trùng khi đúng khuôn (không ngưỡng độ dài)** — mở đường cho tên nguồn trọn đi qua nếu một bộ ghi khác ghi chữ
  đúng khuôn vào hai ô (phản biện P0). Là lối khác của Hỏi-1.
- **Chỉ sinh lại ở lệnh dựng, bước che giữ nguyên** — không đủ: từ điển lớn dần làm khoá cũ trúng, lượt lùi tới khi tay đổi khoá
  (URL đã công khai gãy). Là Hỏi-1 của Cổng Phạm vi vì đụng bộ chặn tầng A.
- **Che xong rồi sinh lại khoá ngay trong sync** — sync không được đổi dữ liệu máy thu, và tên tệp trong thùng đã đẩy.
- **Bỏ `media_public` khỏi bước che** — rộng hơn cần: `resource_record_key` là chữ, phải che như mọi ô.
- **Bỏ dòng trúng khỏi lượt (ảnh không hiện)** — trái câu giao «giá trị gửi lên cloud không đổi».

## §3 Phép đo hai chiều

- Lớp 1: bộ sinh tiêm cho ra biến thể trước, chuỗi sạch sau → hàm trả chuỗi sạch, số lần sinh = 2; bản sao bỏ vòng sinh lại → ca đỏ
  gọi tên «sinh lại». Từ điển rỗng → ném.
- Lớp 2: dòng `media_public` cấy biến thể ≤5 ký tự vào khoá đúng khuôn → giá trị gửi đi bằng từng byte, bộ chặn không ném; đoạn
  ≥6 ký tự → bộ chặn ném có tên; đi trọn vòng trên DB lượt: lệnh dựng ghi, sổ nguồn thêm tên trùng đoạn của khoá, câu đọc thật của
  sync đọc lại, che và chặn giữ nguyên hai ô; cùng biến thể
  ở ô lệch khuôn, ở `resource_record_key`, ở cột cùng tên của bảng khác → che/chặn như cũ; bản sao bỏ chừa → ca đỏ gọi tên.
- Đo trên từ điển thật (M5, bản chép): 200.000 khoá + 200.000 tên tệp sinh bằng hàm mới → 0 trúng; 200.000 dòng cấy qua bước che
  mới → 0 ô khoá bị sửa; chiều đỏ cấy vào trường chữ → che 1/1.

- Bộ ghi duy nhất: quét toàn kho chỉ `pipeline/anh-cong-khai.mjs` ghi hai cột (AC-9).

## §4 Không chạm

Tệp khác của sync-cloud ngoài mục HT26 (che + bộ chặn) không đổi; một phép kiểm máy so diff với ranh mục. Không đổi bảng tầng A,
`leakGate`, migration, app, data-api.

## §5 Áp

Không có bước áp DB máy thu (không migration, không ghi dữ liệu). Mã có hiệu lực ở lượt sync-cloud kế sau khi gộp. Số dòng
`media_public` trên Mac mini (§1 «chưa đo») được ghi ở lượt chấm nếu có khoá s4, không thì ghi «không đo được ở đây» — không ảnh
hưởng phép đo vì lớp 2 chừa theo khuôn, không theo dữ liệu.

## Đặc tả UX

Bỏ — không chạm giao diện (sổ quyết định «bỏ đặc-tả-UX»).
