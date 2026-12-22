# Đường lên cloud của phát biểu căn (AC-7)

Dò ngày 22/12 trên cụm dựng từ mọi migration của kho: đọc danh sách `FILL` của `pipeline/sync-cloud.mjs` (37 mục), lần ngược phụ thuộc của view tới bảng
`field_assertions`, rồi đọc từng câu và các hàm dựng bảng chiếu.

| Mục trong danh sách đẩy | Đọc phát biểu qua | Có nhận số bù `ttc-*`? |
|---|---|---|
| `registry_units` | `v_chieu_units`, bốn trường của căn | **Có trước 181**, sau 181 không |
| `registry_buildings`, và `registry_building_names`, `registry_code_hashes`, `registry_building_listing_counts` dựng trên nó | `v_toa_l4`, loại nhà của căn | **Có trước 181** (cả toà rời bản chiếu), sau 181 không |
| `offer_area_band` | phát biểu của tin | Không: chỉ ba luật `dtsr-*` |
| `offer_registry_link`, `project_public_profiles` | `offer_project`, `offer_building`, `offer_unit` | Không: chỉ phát biểu của bài S03, S05, S06 |
| 29 mục còn lại | không đọc phát biểu của căn | Không |

Ngoài danh sách đẩy: `v_node_attributes` chỉ đọc phát biểu của dự án, phân khu; `push-ops-facts.mjs` không đọc phát biểu của căn. `v_unit_thuoc_tinh` có hai bên
đọc, trang Danh bạ ở máy thu và lệnh `dien-tich-suy-ra.mjs --doi-chieu-danh-muc`. Lệnh sau chỉ chạy tay, không nằm trong lịch nào; nó so trung vị diện tích của toà
với dải suy ra và có thể mở một thẻ duyệt ở máy thu, không ghi giá trị của căn.
