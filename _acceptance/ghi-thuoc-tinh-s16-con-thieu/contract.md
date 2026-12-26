---
schema_version: 1
feature: 3.046 căn S16 có số trong danh bạ, không căn nào rời danh bạ trên cloud, ô loại nhà chưa xếp được thì để trống có nhãn
slug: ghi-thuoc-tinh-s16-con-thieu
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli, ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-24
design_doc: docs/superpowers/specs/2026-12-23-ghi-thuoc-tinh-s16-con-thieu-design.md
---

# Acceptance Contract: ghi-thuoc-tinh-s16-con-thieu

## Context

Lần thu S16 ngày 27/11 có diện tích, phòng ngủ, hướng, loại nhà của 3.046 căn mà danh bạ chưa có gì. Chạy thẳng lệnh ghi hôm nay thì bốn khu thấp tầng, 3.573 căn, tự rời
danh bạ trên cloud, và 519 căn shophouse bị xếp mặt bằng trái ROADMAP §3 mục 81. Hàng này sửa lệnh để ghi mọi ô, trừ các ô loại nhà đó, rồi ghi lên máy thu.

**Ô nào đổi trên màn:** trang dự án của Danh bạ (`/ops/registry/[nodeId]`, máy thu), số căn có số của S16: Ocean Park 3 2.797 → 4.599, Ocean Park 2 9.791 → 10.530, Grand Park
37.591 → 37.990, Ocean Park 1 32.097 → 32.203. Ô «Căn có thuộc tính» trên trang còn cộng căn chỉ có số bù của DA77, nên có thể cao hơn. Trên cloud: 2.766 căn có thêm số, 0 căn rời. Lệnh đo: `probes/dem-doc-lap.sql` và lệnh kiểm sau của `ap.md`.

Việc ghi làm đổi số trên cloud ở lượt đồng bộ kế, nên cần lời riêng của Mạnh (Hỏi-1, Hỏi-2).

## Criteria

- AC-1: Given bản chép DB máy thu đã áp migration 181 và lượt ghi của DA77, When chạy lệnh với `--ghi`, Then số dòng ghi theo từng trường và số ô giữ theo từng lý do, từng dự án bằng câu đếm SQL độc lập chạy trước đó
  trên cùng bản chép (mốc 20–21/12: 3.046 căn, 12.482 dòng, giữ 1.739 và 519); chạy lần hai thêm 0 dòng, rút 0 dòng; chạy lại lệnh đối chiếu của DA77 thì thêm 0,
  rút 0; giá chủ đầu tư không đổi; thẻ soát diện tích danh mục tăng không quá 30.
- AC-2: Given cùng lượt đó, When dựng lại bản chiếu lên cloud, Then tập toà, tập tên toà, tập mã và tập khoá căn trùng như trước khi ghi, `v_toa_l4` giữ nguyên số; số căn đổi
  giá trị bằng câu đếm độc lập (mốc: 2.766); không ô nào đang có số bị đổi hay mất.
- AC-3: Given DB cấy đủ các ca ở bảng phủ ca §1, When ghi, Then ô loại nhà bị giữ đúng ở hai trường hợp: nhà thấp tầng mà ghi vào thì toà rời bản chiếu, và shophouse thấp tầng (cả
  năm mã, gồm `SHOP_VILLA`) ở mọi toà, kể cả trong toà sẽ rời, mỗi ô đúng một lý do; shophouse cao tầng, `COMMERCIAL_SERVICE` thấp tầng, căn hộ và nhà thấp tầng ở toà đã ngoài bản chiếu vẫn được ghi loại nhà; các ô khác của căn bị giữ ghi đủ.
- AC-4: Given căn đã có loại nhà ghi từ lần thu trước, When lần thu sau có lại căn đó với ô loại nhà thuộc diện giữ, Then giá trị cũ còn nguyên và còn sống, các ô khác theo lần thu sau;
  căn không thuộc diện giữ vẫn đổi theo lần thu sau như DA40.
- AC-5: Given có ô bị giữ, When chạy lệnh (cả chạy thử lẫn `--ghi`), Then in mỗi khu và mỗi dự án một dòng gồm số ô, lý do và cách ghi nốt; tổng ô ghi cộng ô giữ bằng tổng ô nguồn
  có số; `--json` có khoá căn của mọi ô giữ; chạy thử và `--ghi` in cùng bộ số; chạy thử không để lại dòng nào; đầu ra không có mã căn, tên nguồn thật hay tên lần thu.
- AC-6: Given DB cấy ở trạng thái sau DA12 (mỗi nhà một toà một căn, luật L4 đã soát lại để nhận chúng), When chạy lại đúng lệnh ấy, Then loại nhà của mọi căn khu thấp tầng được
  ghi nốt; shophouse thấp tầng vẫn giữ.
- AC-7: Given sau khi giữ ô mà vẫn có toà rời bản chiếu (ca cấy), When `--ghi`, Then lệnh huỷ trọn giao dịch, thoát khác 0, nêu số toà, và không dòng nào được thêm hay rút.
- AC-8: Given trang dự án của Danh bạ, When căn có S16 khai loại nhà mà danh bạ chưa ghi, Then cột «Loại hình» hiện «Chưa chốt loại hình»; căn S16 không khai hiện «—»; căn đã có loại nhà hiện như
  cũ; căn chưa có thuộc tính nào vẫn hiện «Chưa có thuộc tính»; nhãn có trong `CONTEXT.md`.
- AC-9: Given vòng xong, When đọc `ap.md`, Then có lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau; câu lùi theo `run_id` của lượt chạy, thử trên bản chép, đưa
  bản chiếu và `v_unit_thuoc_tinh` về đúng như trước khi ghi; ghi lại sau khi lùi thì ra đúng bộ số của lượt đầu.

## Coverage

- Trục loại nhà nguồn khai: căn hộ | nhà thấp tầng | shophouse cao tầng | shophouse thấp tầng | dịch vụ thương mại | không khai [thước CE: 11 mã của `LOAI_HINH_S16` và UNDEF, bảng phủ ca §1]
- Trục chỗ đứng của toà: ở bản chiếu, ghi vào thì rời | ở bản chiếu, ghi vào không rời | đã ngoài bản chiếu [thước CE: `registry_buildings`]
- Trục ô trước khi ghi: chưa có | đã có từ lần thu trước [thước CE: bảng phủ ca §4]
- Trục chế độ chạy: chạy thử | ghi lần đầu | ghi lần hai | sau DA12 | bị huỷ | lùi [thước CE: vòng đời lệnh]
- Trục bên đọc: trang Danh bạ | bản chiếu và API | soát diện tích danh mục | lệnh DA77 | giá chủ đầu tư [thước CE: tìm mọi chỗ đọc `v_unit_thuoc_tinh` và bản chiếu, bảng phủ ca §5]

## Out of scope

- Tách bốn khu thành từng nhà và soát lại `v_toa_l4`: hàng DA12.
- Đổi bảng quy đổi loại nhà theo mục 81, và 3.845 căn shophouse đã ghi mặt bằng: sau DA12.
- Đọc lần thu mới nhất của từng mã căn, và ô «Chưa vào danh bạ»: hàng DA80.
- 2.323 mã của lần thu chưa có căn trong danh bạ: lệnh chỉ đếm.
- Ghi nốt 2.258 ô loại nhà: chạy lại lệnh sau DA12 và DA80, là một lượt áp riêng.
- Sửa `sync-cloud.mjs`, thêm migration, đổi đầu ra API.

## Notes

- Áp lên DB máy thu sau khi gộp, từ `main`, theo `ap.md`; sau khi DA77 đã áp.
- Ca của DA40 đang chờ shophouse thấp tầng ra mặt bằng đổi theo mục 81; hồ sơ DA40 không mở lại, ca mới thay trong cùng tệp test.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-25:
  - Ngoài-2: Sổ mô tả cách quy đổi loại nhà chưa nói shophouse thấp tầng được để trống, nên người làm việc sau đọc sổ có thể hiểu sai. (`pipeline/mappings.yaml`)
  - Ngoài-4: Phép kiểm tự động không phát hiện được nếu tờ hướng dẫn áp, vốn nằm ở kho công khai, lỡ nêu tên nguồn dữ liệu thật. (`_acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/tai-lieu.mjs`)
  - Ngoài-5: Nếu số căn theo từng dự án trong tờ hướng dẫn áp bị sai hay bị mất, phép kiểm tự động vẫn báo đạt, trong khi người áp dùng chính các số đó để quyết định dừng hay lùi. (`_acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/tai-lieu.mjs`)
- Mở việc mới — chọn ở Cổng Bằng chứng 2026-12-25: Ngoài-1 và Ngoài-3 là cùng một lỗi (lệnh bù của DA77 có thể điền «Mặt bằng» cho shophouse thấp tầng). Ca này nằm trong DA80 thuộc tính theo từng mã; lệnh DA77 không chạy với --ghi trước khi DA80 xong.
