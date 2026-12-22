# Cỡ chữ các bảng và chỗ băm

Đo 22/12/2026 20:39 giờ VN trên DB máy thu, chỉ đọc, dưới khoá `s4`. «Cỡ chữ» là số byte khi ghép mọi dòng `t::text` thành một chuỗi; trần
của một chuỗi Postgres là 1 GiB.

## Bảng lớn nhất

| Bảng | Số dòng | Cỡ chữ | So với trần |
|---|---:|---:|---:|
| `stg_chotot_ads` | 234.586 | 2,018 GiB | 201,8% |
| `field_assertions` | 4.454.537 | 1,027 GiB | 102,7% |
| `stg_s10_stock` | 599.667 | 0,872 GiB | 87,2% |
| `stg_abnb_listings` | 1.668 | 0,793 GiB | 79,3% |
| `sale_offer_records` | 242.635 | 0,464 GiB | 46,4% |
| `sale_offers` | 240.891 | 0,462 GiB | 46,2% |
| `stg_calendar` | 11.286.530 | 0,410 GiB | 41,0% |
| `silver_labels` | 150.002 | 0,394 GiB | 39,4% |
| `stg_zalo_posts` | 531.608 | 0,343 GiB | 34,3% |
| `media` | 1.432.813 | 0,333 GiB | 33,3% |

Mọi bảng còn lại dưới 31%.

## Chỗ băm phải sửa: băm trọn `field_assertions` trên bản chép dữ liệu

| Tệp | Bảng băm | Nơi chạy |
|---|---|---|
| `agent/tests/cham-bong-bo-sung-tin.test.ts:349` | `field_assertions` và ba bảng khác | bộ test agent, bản chép dữ liệu |
| `agent/tests/nhan-bac-s03-db.itest.ts:129` | `field_assertions` và năm bảng khác | lệnh chấm của hồ sơ `nhan-bac-model-lon-s03`, chạy thẳng trên DB máy thu rồi ROLLBACK |
| `pipeline/tests/the-dia-chi-nhom.itest.mjs:113` | `field_assertions` và bốn bảng khác | lệnh chấm của hồ sơ `the-dia-chi-nhom-s03`, bản chép dữ liệu |

Không test nào băm trọn ba bảng `stg_*` lớn ở đầu bảng trên.

Kết quả chạy thật ngày 22/12, mỗi bộ trên một bản chép riêng, dưới khoá `s4`:

| Bộ | Bản mới | Bản ở `main` |
|---|---|---|
| `nhan-bac-s03-db.itest.ts` | 6 ca đạt, 0 đỏ | ca NB-AC-3 và ca đối chứng của nó đỏ, 54000 |
| `the-dia-chi-nhom.itest.mjs` | 4 ca đạt, 0 đỏ | ca TG1-AC-3 đỏ, 54000 |
| `cham-bong-bo-sung-tin.test.ts`, ca AC-5 | đạt | đỏ ở lượt chấm HT79, 54000 |

## Chỗ để nguyên

E4 giữ danh sách này trong mã và quét lại kho mỗi lần chấm.

| Nhóm | Tệp | Cỡ lớn nhất |
|---|---|---:|
| Băm bảng có dữ liệu máy thu | `enrich-revert` · `vlm-anh-s03-db` · `do-mot-can-nha` · `phat-bieu-chung-bai` · `s03-len-cong` · `don-nhom-hai-lan` · `ghep-tin-truc-can-131` · `tong-hop-nguoi` · `the-dia-chi-nhom-app` | 46,5% |
| Như trên, dạng `to_jsonb` | `dien-tich-suy-ra-db.sh` | 60,8% |
| DB trống, lược đồ riêng hay DB thử tự tạo | `gom-mu-s03-db` · `kho-thuoc-tinh-du-an` · `gom-mu-s03-the` · `the-duyet-du-can-cu` · `the-duyet-hien-nguoi-dang` · `gan-sdt-s06` · `so-ghep-s06` · `judge-run` | không đo |
| Chỉ băm nút, luật, bảng nối dự án, sổ nguồn, hay vài bài đã lọc | bảy tệp nối dự án · `toa-quy-uoc-nhom` · `do-nhom-hai-lan` · `check-freshness` · `so-nguon-kho` | không đo |

## Hai thước chạy thật, chỉ báo cỡ

| Tệp | Bảng lớn nhất nó băm | So với trần |
|---|---|---:|
| `pipeline/scripts/check-cloud-sync.mjs` | `sale_offers`, dạng `row_to_json` | khoảng 61% |
| `scripts/kiem-tin-rao-gan-khu-vuc.mjs` | `sale_offer_records` | 46,1% |

Không đổi hai thước này. `check-cloud-sync` tới trần khi số tin rao tăng thêm khoảng 60%.

## Ngoài phạm vi: bốn script dấu vân tay của đường lùi

`dau-van-tay.sh` của `danh-ba-s16-thang-cau-truc/lui`, `nap-s16-vao-danh-ba/lui`, `nap-s09-toa-tang-vao-danh-ba/ap-may-thu` và
`nap-s09-can-cao-tang-vao-danh-ba/ap-may-thu` băm trọn `field_assertions`; bản dùng `to_jsonb` ghép tới 2,237 GiB. Câu băm nằm trong
`echo "… $(…)"` nên lỗi 54000 không làm script dừng: trước và sau cùng ra dòng trống, và phép so báo «trùng». Lệnh `s37_that` trong
`_acceptance/config.yaml` còn gọi bản đầu tiên. Chưa chạy lại để tái hiện; suy từ mã và cỡ bảng.
