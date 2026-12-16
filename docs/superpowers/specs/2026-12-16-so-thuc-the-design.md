# BT2 sổ thực thể — thiết kế (16/12/2026)

Hàng BT2 của đợt `nen-ba-tang-1512` (bản phạm vi `docs/plan/pham-vi-nen-ba-tang-1512.md` §5; ROADMAP §3 mục 77 điều 6, mục 78).
Hàng nền, miễn số trên màn. Hồ sơ: `_acceptance/so-thuc-the/`.

## Vấn đề

Kho có sổ từ vựng một nguồn (`CONTEXT.md`, khối máy sinh từ `pipeline/mappings.yaml`) và ánh xạ trường sang RESO. Thực thể và
quan hệ giữa chúng chỉ nằm trong văn xuôi: ADR-0013 (tin → căn), ADR-0016 (bốn họ danh bạ), `docs/architecture/mo-hinh-danh-ba-du-an.md`
(luật L1–L12). Agent phải đọc văn xuôi, và khi một migration đổi tên cột hay dời khoá ngoại thì không gì báo rằng mô hình trên giấy
đã lệch khỏi DB.

## Kết quả

Một tệp máy đọc `pipeline/so-thuc-the/so-thuc-the.yaml` khai 12 thực thể lõi, cùng một lệnh kiểm `pipeline/so-thuc-the/kiem.mjs`
đối chiếu sổ với ba thứ đang có thật: DB dựng từ migration, `CONTEXT.md`, `docs/adr/`. Số thực thể có định nghĩa máy đọc: 0 → 12.

Sổ chỉ được **kiểm**. Không sinh kiểu, không sinh migration, không sinh tài liệu (luật 11; bản phạm vi §5, §7). Sổ không chép
từ vựng: mỗi thực thể trỏ đúng một nhãn in đậm của `CONTEXT.md`; nghĩa đầy đủ vẫn ở đó.

## Khuôn một mục

```yaml
- id: toa                       # mã máy, ASCII, duy nhất
  thuat_ngu: Tòa nhà            # đúng một nhãn **…**: trong CONTEXT.md
  dinh_nghia: Một công trình có địa chỉ — toà chung cư, nhà phố, hay một nhà nguyên căn trong dự án thấp tầng.
  giu:
    kieu: bang                  # bang | tep | phat_bieu
    bang: buildings
    khoa: building_key          # cột là PRIMARY KEY hoặc UNIQUE của bảng
    loc: null                   # { cot, gia_tri } khi một bảng giữ nhiều thực thể (asset_nodes.node_type)
  quan_he:
    - ten: thuoc_vung
      den: phan_khu             # id thực thể khác trong sổ
      kieu: khoa_ngoai          # khoa_ngoai | ma_nguon | khoa_van_ban | mang_khoa | phat_bieu | tep
      qua: buildings.region_node_id
  reso: Building                # chuỗi phải có trong dòng RESO của khối thuật ngữ ở CONTEXT.md
  adr: [ADR-0013, ADR-0016]     # mỗi mã trỏ một tệp docs/adr/<số>-*.md
```

- `giu.kieu = tep` (snapshot): không bảng; mục mang `tai_lieu` (đường tệp có thật, vd `collector/docs/DATA-CONTRACT.md`) và
  `khoa` là tên trường trong tài liệu ấy (`snapshotId`, chuỗi phải có trong tệp).
- `giu.kieu = phat_bieu` (tổ chức): chưa có khoá riêng; mục mang `truong` = một giá trị của trục `assertion_field` trong
  `pipeline/mappings.yaml` (hôm nay `builder_name`) và `ly_do` một câu. Không có khoá thì phải nói vì sao — trường rỗng là đỏ.
- Quan hệ khai một lần, ở phía «nhiều» (căn → toà, không khai toà → căn).

## Mười hai thực thể và nơi giữ (đọc từ migration tới 172)

| id | Thuật ngữ CONTEXT.md | Giữ | Khoá | RESO | ADR |
|---|---|---|---|---|---|
| nguon | Nguồn | `source_registry` | `code` | OriginatingSystemName | 0005, 0007 |
| snapshot | Snapshot | tệp `snapshots/` theo DATA-CONTRACT | `snapshotId` | — (không có) | 0003, 0007 |
| tin | Tin rao | `sale_offer_records` (view `sale_offers`) | `offer_id` | Property | 0013 |
| can | Căn | `units` | `unit_key` | UniversalPropertySubId | 0016 |
| toa | Tòa nhà | `buildings` | `building_key` | Building | 0013, 0016 |
| phan_khu | Phân khu | `asset_nodes` lọc `node_type = subzone` | `id` | ComplexName | 0011, 0016 |
| du_an | Dự án | `asset_nodes` lọc `node_type = project` | `id` | SubdivisionName | 0011, 0016 |
| khu_vuc | Khu vực | `areas` | `id` | City (tuỳ cấp) | 0011 |
| nguoi | Danh bạ người | `parties` | `party_key` | Member | 0016 |
| to_chuc | Tổ chức (thuật ngữ mới) | phát biểu `builder_name` | — (chưa có) | BuilderName | 0016 |
| anh | Ảnh tin | `media` | `media_key` | Media | 0007, 0015 |
| phat_bieu | Phát biểu | `field_assertions` | `id` | FieldAssertion | 0013 |

Quan hệ dự kiến (S3 chốt cột thật; lệnh kiểm là trọng tài):

| Từ | Tên | Đến | Kiểu | Qua |
|---|---|---|---|---|
| tin | thuoc_khu_vuc | khu_vuc | khoa_ngoai | `sale_offer_records.area_id` |
| tin | tu_nguon | nguon | ma_nguon | `sale_offer_records.source` |
| tin | gan_vat_the | toa | phat_bieu | `universal_property_id` |
| can | thuoc_toa | toa | khoa_ngoai | `units.building_key` |
| toa | thuoc_vung | phan_khu | khoa_ngoai | `buildings.region_node_id` |
| phan_khu | thuoc_du_an | du_an | khoa_ngoai | `asset_nodes.parent_id` |
| du_an | phu_khu_vuc | khu_vuc | mang_khoa | `asset_nodes.area_ids` |
| khu_vuc | thuoc_khu_vuc_cha | khu_vuc | khoa_ngoai | `areas.parent_id` |
| nguoi | tu_nguon | nguon | ma_nguon | `parties.source` |
| nguoi | dang_tin | tin | khoa_van_ban | `party_roles.subject_key` |
| anh | cua_tin | tin | khoa_ngoai | `media.resource_record_key` |
| phat_bieu | noi_ve_tin | tin | khoa_van_ban | `field_assertions.subject_key` |
| snapshot | tu_nguon | nguon | tep | thư mục nguồn của snapshot |
| to_chuc | phat_trien | toa | phat_bieu | `builder_name` |

## Lệnh kiểm

`node pipeline/so-thuc-the/kiem.mjs [--so <tệp>] [--chi-tinh]`

- **Phần tĩnh** (không cần DB, cũng chạy với `--chi-tinh`): khuôn mục đủ trường; `id` duy nhất; `thuat_ngu` là nhãn in đậm có
  trong `CONTEXT.md`; `reso` có trong dòng RESO của khối thuật ngữ ấy (trừ khi `reso: null` kèm `ly_do_reso`); mỗi `adr` trỏ
  tệp có thật; `den` của quan hệ là `id` có trong sổ; `kieu = phat_bieu` thì giá trị nằm trong trục `assertion_field` của
  `pipeline/mappings.yaml`; `giu.kieu = tep` thì tài liệu có và chứa tên khoá.
- **Phần DB** (đọc `information_schema` và `pg_constraint`, chỉ đọc): bảng hay view có; cột khoá có và là PRIMARY KEY hay UNIQUE
  của bảng; `loc.cot` có và `loc.gia_tri` nằm trong CHECK của cột ấy; mọi cột `qua` có; `kieu = khoa_ngoai` thì có ràng buộc
  khoá ngoại từ đúng cột ấy tới đúng bảng giữ của thực thể đích, trên cột khoá của nó; `kieu = mang_khoa` thì cột là mảng.
- **Thực thể lõi**: hằng `LOI` trong `kiem.mjs` giữ 12 `id` của câu giao; thiếu một cái là đỏ «thiếu thực thể lõi». Thêm thực
  thể ngoài 12 không cần sửa lệnh kiểm.
- **RESO so nguyên từ**: `reso` khớp khi đứng thành một từ trong dòng RESO của khối thuật ngữ (`Property` không khớp
  `UniversalPropertySubId`).
- **Đích có lọc**: quan hệ khoá ngoại tới thực thể giữ chung bảng có `loc` (dự án, phân khu trong `asset_nodes`) chỉ kiểm được tới
  bảng; dòng tổng kết đếm riêng các quan hệ ấy («chỉ kiểm tới bảng») và hợp đồng ghi ở Known limits.
- **Rào DB**: `DATABASE_URL` vắng → mã 2, không rơi về biến PG* hay `localhost`. Nối xong, lệnh đọc `current_database()`: chỉ nhận
  `oneinvest_suite_*` (DB thử của lượt, cụm dùng một lần) hoặc bất kỳ tên nào khi `CI=true` (CI dựng DB từ migration). DB chung
  `oneinvest`, bản chép máy thu `oneinvest_may_thu*` và mọi tên khác → mã 2 nêu tên bị từ chối.
- Mỗi lệch in một dòng `so-thuc-the: <id thực thể>[.<tên quan hệ>]: <điều sai>` — tên thực thể và quan hệ luôn có mặt.
- Mã thoát: 0 sạch, in `so-thuc-the: 12 thực thể có định nghĩa máy đọc · <n> quan hệ · 0 lệch`; 1 có lệch; 2 không đọc được
  sổ hay không nối được DB (không bao giờ xanh khi DB vắng — trừ `--chi-tinh`, in rõ «chưa kiểm DB»).
- DB: lệnh đọc `DATABASE_URL`. Đường chạy chuẩn là cụm PostGIS dùng một lần dựng từ migration như CI:
  `bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node pipeline/so-thuc-the/kiem.mjs` (khoá
  `executors.script.so_thuc_the` của `_acceptance/config.yaml`). Không bao giờ nhắm DB chung `oneinvest` hay DB máy thu.

## Lệnh kiểm phạm vi và khối «Tổ chức»

`pipeline/so-thuc-the/kiem-khoi-to-chuc.mjs` (hàm thuần + vỏ gọi git, chỉ đọc):

- `--context`: diff `CONTEXT.md` từ merge-base của `origin/main` — mọi dòng đổi là dòng thêm, liền một khúc bắt đầu `**Tổ chức**:`,
  khúc có dòng Code, dòng RESO chứa `BuilderName`, dòng `_Avoid_` và chuỗi `builder_name`.
- `--pham-vi`: danh sách tệp đổi từ merge-base ⊆ danh sách cho phép của AC-10; không tệp dưới `db/migrations/`; không tệp
  `*.generated.*` hay `*.d.ts` mới.

## Test và CI

`pipeline/so-thuc-the/kiem.test.mjs` xếp vào `pipeline/test-nua.json` (nửa nhẹ) và danh sách `npm test` của `pipeline/package.json`
(hai chỗ phải khớp — `scripts/chia-nua.test.mjs` canh). Như mọi test pipeline, CI chạy nó trên PostGIS dựng từ migration. Ca:

- đối chứng dương: sổ thật trên DB lượt → mã 0, đúng 12 thực thể;
- ma trận cấy sai trên bản sao sổ (một lỗi mỗi ca, cùng fixture với ca dương), thông điệp ghim tên thực thể và tên quan hệ:
  bảng không có · cột không có · khoá không phải khoá · giá trị lọc ngoài CHECK · quan hệ khoá ngoại trỏ sai đích · cột `qua`
  không có · đích không có trong sổ · thuật ngữ không có · RESO lệch khối thuật ngữ · ADR không có · trường phát biểu ngoài trục ·
  thiếu trường bắt buộc · `id` trùng · giữ bằng phát biểu mà thiếu `ly_do`;
- DB không nối được, `DATABASE_URL` vắng, hay tên DB bị rào → mã 2, không phải 0;
- `kiem-khoi-to-chuc.mjs`: ca đỏ cho từng vế của `--context` và `--pham-vi` trên chuỗi diff, danh sách tệp mẫu rút từ git thật rồi sửa một vế.

## Thuật ngữ mới «Tổ chức»

`CONTEXT.md` chưa có khối cho tổ chức (chủ đầu tư, sàn). ADR-0016 §8 gộp «người/tổ chức» vào `parties` nhưng ghi «chủ đầu tư trước
mắt là `Building.BuilderName`; thành `parties` khi cần thực thể tổ chức». AGENTS.md › Quy ước: «Khái niệm chưa có trong đó → thêm
thuật ngữ (nhãn · code · slug · định nghĩa · _Avoid_)». Hàng này thêm đúng một khối «Tổ chức» vào mục «Tài sản & tin», nói thật hiện
trạng (chưa có khoá riêng, chủ đầu tư là phát biểu `builder_name`). Không đổi khối nào khác.

## Không làm

- Trục, thửa, cụm chưa vào sổ (vòng sau; sổ khuôn sẵn để thêm).
- Không đếm dòng mồ côi trên dữ liệu (quan hệ khoá văn bản) — cần DB máy thu, ngoài phạm vi lệnh kiểm lược đồ.
- Không sinh trang đọc cho người, không nạp sổ vào ngữ cảnh agent.
- Không kiểm tầng A trong định nghĩa (kho không giữ danh sách tên nguồn thật; bộ soát tên nguồn hiện có lo việc đó).

## Luồng lệnh kiểm

```mermaid
flowchart TD
  A[Đọc sổ YAML] -->|khuôn sai| E1[mã 2]
  A --> B[Kiểm tĩnh: khuôn mục, id, thuật ngữ CONTEXT.md, RESO, ADR, đích quan hệ, trường phát biểu, tài liệu tệp]
  B --> C{--chi-tinh?}
  C -->|có| R1[mã 0/1, in «chưa kiểm DB»]
  C -->|không| D{Nối DATABASE_URL}
  D -->|không nối được| E2[mã 2 «không kiểm được DB»]
  D --> F[Bảng, cột, khoá PK/UNIQUE, giá trị lọc trong CHECK]
  F --> G{Kiểu quan hệ}
  G -->|khoa_ngoai| H[pg_constraint: FK từ đúng cột tới bảng + khoá của đích]
  G -->|mang_khoa| I[cột là mảng]
  G -->|khoa_van_ban, ma_nguon| J[cột có]
  G -->|phat_bieu, tep| K[đã kiểm ở phần tĩnh]
  H & I & J & K --> Z[mã 0 khi 0 lệch, mã 1 khi có lệch — mỗi lệch một dòng nêu thực thể và quan hệ]
```
