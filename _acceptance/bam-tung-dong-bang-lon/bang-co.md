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
`_acceptance/config.yaml` còn gọi bản đầu tiên.

Tái hiện 22/12 21:42, đang giữ khoá máy chính, hai nửa:

1. Chạy nguyên bốn script với lệnh `docker` giả luôn trả lỗi ở câu băm `field_assertions` (không chạm DB): cả bốn thoát mã 0, dòng
   `field_assertions` trống, `diff` bản trước và bản sau báo trùng.
2. Lấy đúng câu mà script của `nap-s16-vao-danh-ba` sinh ra, chạy trên DB máy thu trong phiên chỉ đọc: `54000 out of memory`, «Cannot
   enlarge string buffer containing 1073741519 bytes by 419 more bytes», sau 8,2 giây.

Chưa chạy câu thật của ba script còn lại, và chưa kiểm các kết luận «trùng» từng ghi trong bốn hồ sơ có rơi vào lỗi này không: việc của HT81.

## Đo bù sau lượt chấm: mọi bảng thật của DB máy thu

Soát mã ở lượt chấm nêu đúng: danh sách bảng mà E4 đo là gõ tay và còn thiếu. Đo bù 22/12 22:37 trong phiên chỉ đọc, đang giữ khoá, cả 127
bảng thật, dạng chữ thường và dạng `to_jsonb`:

- Vượt 80% của 1 GiB chỉ có bốn bảng: `field_assertions` (1,028 · 2,239 GiB), `stg_chotot_ads` (2,019 · 1,990), `stg_calendar`
  (0,410 · 1,304), `stg_s10_stock` (0,872 · 1,289). `stg_abnb_listings` đứng sát dưới, 0,793 GiB.
- Các bảng thật mà soát mã nêu là E4 bỏ sót (`check-cloud-sync.mjs`, `dien-tich-suy-ra-db.sh`, `noi-du-an-s06-quyet.itest.mjs`): lớn nhất
  là `registry_aliases` 0,111 GiB, tức 11%.
- Chưa đo vì là view: `listings`, `sellers`, `registry_buildings`, `offer_area_band`, `offer_registry_link`, `project_public_profiles`,
  `party_aliases`; `check-cloud-sync.mjs` có băm chúng.

## E3 chạy lại sau lượt chấm thì đỏ

22/12, sau khi ghi bằng chứng: E3 đỏ ở dòng «cả kho đổi đúng 3 tệp» vì `_acceptance/so-gioi-han.tsv`, sổ máy tự thêm hàng sau lượt chấm,
không nằm trong danh sách ngoài phạm vi của phép đo. Hai dòng còn lại vẫn đạt: mỗi tệp test bằng bản nền sau đúng một phép thay câu băm.
Không sửa phép đo sau khi chấm; cùng nhóm với mục Ngoài-1 (E3 neo vào `main` nên không bền sau khi gộp).
