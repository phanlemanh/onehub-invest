# Bảng phủ ca TS1 (đếm chỉ đọc từ DB máy thu, 05/12 khoảng 11:00–11:12Z)

## Cách đếm

- Mọi câu chạy trên một kết nối, trong `BEGIN READ ONLY`, với `SET LOCAL statement_timeout = '30s'`. Không giữ s4, không dựng DB.
- **Tập đếm:** tin S06 hiện được theo `VISIBLE` (phụ lục P0 của `docs/research/audit-truong-tin-invest-3011.md`), nối với bảng stg S06
  theo mã tin. Bảng stg có một dòng mỗi tin: 179.120 dòng, 179.120 mã. Kết quả là 96.219 tin, nối đủ 96.219.
- **«Nhãn trên tin»:** chữ mà nguồn hiện cho chính tin đó, lấy từ `payload.feature_params.compare.items` hoặc `payload.params`
  (mỗi phần tử có `id`, `label`, `value`). Còn giá trị của khoá trong `payload` chỉ là mã số.
- **Nhóm danh mục của nguồn** (`category`): 1010 căn hộ · 1020 nhà · 1030 văn phòng, mặt bằng · 1040 đất · 1050 phòng trọ.
  Loại tin lấy theo `ad_type`: `s` là bán, `u` là cho thuê.

## Tập hiện được theo nhóm danh mục × loại tin

| Danh mục | Loại tin | property_type | Tin | Pháp lý | Nội thất | Hướng cửa | Tầng |
|---|---|---|---:|---:|---:|---:|---:|
| 1010 | thuê | apartment | 19.240 | 8.004 | 11.073 | 1.407 | 2.011 |
| 1010 | bán | apartment | 5.597 | 3.408 | 3.881 | 985 | 1.068 |
| 1020 | thuê | house | 17.087 | 6.013 | 5.198 | 2.547 | 0 |
| 1020 | bán | house | 20.306 | 13.544 | 9.084 | 4.244 | 0 |
| 1030 | thuê | commercial | 10.281 | 3.338 | 2.521 | 1.306 | 598 |
| 1030 | bán | commercial | 360 | 199 | 134 | 70 | 36 |
| 1040 | thuê | land | 298 | 139 | 0 | 61 | 0 |
| 1040 | bán | land | 5.045 | 3.260 | 0 | 1.557 | 0 |
| 1050 | thuê | room | 17.997 | 0 | 12.617 | 0 | 0 |
| **Cộng** | | | **96.219** | **37.905** | **44.509** | **12.177** | **3.713** |

- Cột «Nội thất» gộp hai khoá: `furnishing_sell` 31.891 tin (kể cả tin thuê của 1010, 1020, 1030) và `furnishing_rent` 12.618 tin (chỉ 1050).
- `floor_raw` của S06 trên tin hiện được hôm nay: 0.
- Số trần mà audit 30/11 đếm theo khoá thô: nội thất 44.586 · pháp lý 39.066 · hướng 12.616 · tầng 3.757. Số hôm nay thấp hơn một chút
  vì tập hiện được đã trôi.

## Bảng phủ ca: trường × giá trị

| Trường (đích) | Ca | Tin hiện được | Việc của hàng | Ai đọc phía sau |
|---|---|---:|---|---|
| Nội thất (`furnished`, DD `Furnished`) | có nhãn trên tin, mọi danh mục | 44.509 | đọc NHÃN trên tin, không đọc mã | Trang tin Invest; CG12 lọc Ops; sync cloud |
| ″ | «Nội thất cao cấp», «Nội thất đầy đủ» | (theo nhãn) | `furnished` | ″ |
| ″ | «Hoàn thiện cơ bản» | (theo nhãn) | `partially` | ″ |
| ″ | «Nhà trống», «Bàn giao thô» | (theo nhãn) | `unfurnished` | ″ |
| ″ | mã 3 đổi nghĩa: tin bán của 1010, 1020 là «Hoàn thiện cơ bản», tin thuê là «Nhà trống» | 1.931 / 1.316 (1010), 3.194 / 2.503 (1020), 30 ngày chụp | đọc nhãn nên không lệch; bảng mã KHÔNG dùng được | ″ |
| Pháp lý (DD `DocumentsAvailable`, giá trị local) | có nhãn trên tin | 37.900 | đọc nhãn, giữ chữ nhãn làm giá trị local | Trang tin Invest; CG12; sync cloud |
| ″ | mã đổi nghĩa theo danh mục: 1010 mã 4/5/6 = «Hợp đồng đặt cọc» / «Hợp đồng mua bán» / «Sổ hồng riêng»; 1020, 1040 mã 4/5/6 = «Không có sổ» / «Sổ chung / công chứng vi bằng» / «Giấy tờ viết tay»; 1030 mã 3 = «Giấy tờ khác» | (đếm 30 ngày chụp, bảng dưới) | đọc nhãn; bảng mã KHÔNG dùng được | ″ |
| ″ | nhãn trùng mã (nguồn trả «1», «3» thay vì chữ) | 5 | bỏ, không phát biểu | — |
| Hướng (`direction_faces`, trục local GN1) | nhà, đất, mặt bằng (1020, 1030, 1040): hướng cửa có nhãn | 9.785 | đọc nhãn «Hướng …» → tám mã | Trang tin Invest; CG12; sync cloud; giá tốt theo vị trí |
| ″ | căn hộ (1010): có mã hướng ban công | 3.012 | luật GN1 (căn hộ ghi hướng ban công), cùng lệ với S16 (`balcony_direction`) → giải mã ban công bằng bảng mã hướng cửa | ″ |
| ″ | căn hộ: chỉ có hướng cửa, không có ban công | 142 | ngoài phạm vi: GN1 không cho dùng hướng cửa làm hướng căn hộ | — |
| ″ | phòng trọ (1050) | 0 | không có khoá | — |
| Tầng (`floor_raw`, DD `UnitFloorLocation`) | số 1–100 | 3.669 | phát biểu tầng (chữ số không đệm) | Trang tin Invest; giá tốt theo vị trí (cột tầng của bộ xếp hạng); sync cloud (đã có trong `CLOUD_ALLOW`) |
| ″ | số 0 | 28 | bỏ (rác) | — |
| ″ | số > 100 (lớn nhất 12.356) | 16 | bỏ (rác), cùng trần 100 của `docDacTrungS06` | — |
| Hướng ban công riêng (không gộp vào hướng) | mọi danh mục | — | ngoài phạm vi: TS1 chỉ có bốn trường | — |

Nhãn của tin chiếm gần trọn mỗi ca: hướng cửa 12.177 / 12.177; nội thất 44.509 / 44.509; pháp lý 37.900 / 37.905. Vì vậy hàng đọc
nhãn của chính tin, không dựng bảng mã. Riêng mã ban công không có nhãn ở bất kỳ tin nào: 0 tin trên mọi danh mục.

## Bằng chứng bảng mã ban công trùng bảng mã hướng cửa

- Đếm trên 4.367 tin có cả hai khoá, trong 30 ngày chụp.
- 2.576 tin (59%) có hai mã thuộc một cặp đối hướng: 1↔2 Đông–Tây, 3↔4 Nam–Bắc, 5↔8 Đông Bắc–Tây Nam, 6↔7 Đông Nam–Tây Bắc.
- Nếu hai mã độc lập thì cặp đối hướng chỉ chiếm khoảng 12,5% (1/8).
- 653 tin (15%) có hai mã trùng nhau.
- Đọc: căn hộ thường có ban công ngược hướng cửa, nên số này khớp với giả định ban công dùng cùng bảng mã 1–8 với hướng cửa
  (1 Đông · 2 Tây · 3 Nam · 4 Bắc · 5 Đông Bắc · 6 Đông Nam · 7 Tây Bắc · 8 Tây Nam).

## Bảng mã → nhãn (30 ngày chụp, mọi tin của bảng stg S06)

| Khoá | Danh mục | Mã → nhãn (số tin) |
|---|---|---|
| direction | 1010–1040 | 1 Đông · 2 Tây · 3 Nam · 4 Bắc · 5 Đông Bắc · 6 Đông Nam · 7 Tây Bắc · 8 Tây Nam (giống nhau ở mọi danh mục) |
| furnishing_sell | 1010, 1020 | 1 Nội thất cao cấp · 2 Nội thất đầy đủ · 3 Hoàn thiện cơ bản (bán) / Nhà trống (thuê) · 4 Bàn giao thô |
| furnishing_sell | 1030 | 1 cao cấp · 2 đầy đủ · 3 Hoàn thiện cơ bản (cả bán lẫn thuê) · 4 Bàn giao thô |
| furnishing_rent | 1050 | 1 Nội thất cao cấp · 2 Nội thất đầy đủ · 3 Nhà trống |
| property_legal_document | 1010 | 2 Đang chờ sổ (523) · 4 Hợp đồng đặt cọc (6.820) · 5 Hợp đồng mua bán (2.555) · 6 Sổ hồng riêng (9.769) · 1 «1» (14), 1 Đã có sổ (1), 3 «3» (1) |
| property_legal_document | 1020 | 1 Đã có sổ (28.014) · 2 Đang chờ sổ (269) · 4 Không có sổ (44) · 5 Sổ chung / công chứng vi bằng (1.157) · 6 Giấy tờ viết tay (163) |
| property_legal_document | 1030 | 1 Đã có sổ (4.426) · 2 Đang chờ sổ (79) · 3 Giấy tờ khác (125) |
| property_legal_document | 1040 | 1 Đã có sổ (6.923) · 2 Đang chờ sổ (58) · 4 Không có sổ (7) · 5 Sổ chung / công chứng vi bằng (83) · 6 Giấy tờ viết tay (18) |

## Phía máy thu hôm nay

- `sale_offers` và `sale_offer_records` chỉ có cột `floor_raw`. Không có cột nào cho nội thất, pháp lý hay hướng.
- `field_assertions` chưa có phát biểu nào của S06 cho bốn trường này. Phát biểu hiện có:
  - `floor_raw`, `floor_band` của S03 (`transform-zalo@dv4`);
  - `direction_faces` của căn S16 (`thuoc-tinh-can-s16@1`, resource `Unit`).
- `docDacTrungS06` (`pipeline/lib/dac-trung-s06.mjs`) chưa đọc `floornumber`, `direction`, `balconydirection`, `furnishing_*`,
  `property_legal_document`.
