# DA77 chuẩn hoá thuộc tính căn nguồn kho — kế hoạch thi công

**Mục tiêu:** một quy ước thuộc tính căn cho S16, S10, S08, S17; lệnh đối chiếu đo từng nhóm so; 723 ô S16 trống có số từ S08.

**Kiến trúc:** lõi thuần `pipeline/lib/thuoc-tinh-can-chuan.mjs` (khoá, nghĩa cột, gộp mã trùng, chấm nhóm, chọn giá trị) → lệnh
`pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs` đọc bảng nạp, gọi lõi, so với phát biểu đang sống rồi thêm hay rút → view 113 → màn Danh bạ.

**Thiết kế:** `docs/superpowers/specs/2026-12-22-chuan-hoa-thuoc-tinh-can-design.md`. **Hợp đồng:** `_acceptance/chuan-hoa-thuoc-tinh-can/contract.md`.

## Ràng buộc chung

- (Đổi sau vòng chấm 1: có migration 181, chỉ lọc số bù khỏi hai view của bản chiếu lên cloud, không đổi bảng.) Không migration, không đổi `sync-cloud.mjs`, `push-ops-facts.mjs`. Không ghi hay rút phát biểu nào ngoài `rule_id` `ttc-s10`, `ttc-s08`.
- Đạt: ≥ 30 căn so được với S16, ≥ 90% khớp, diện tích lệch ≤ 0,5 m². S10 trùng S08 chỉ đếm.
- Phát biểu mới: `Unit`, lớp `observed`, phương pháp `e1_rule`. Đầu ra không mã căn, tên nguồn thật, tên snapshot; dự án in bằng tên ngắn.
- Test chạm DB chỉ trên cụm dùng một lần (`db/db-thu.sh … --chay-trong`). Bản chép DB máy thu: M5, hỏi giám sát trước.

## Chỗ dễ sai nhất, và ca giữ

1. Ô hướng đổi từ một mã sang hai mã: rút và ghi lại cả ô, vì view chỉ lấy dòng cùng giờ thu (Việc 2, ca AC-6).
2. Lần thu S10 hay S08 mới thiếu hẳn một dự án: đọc lần thu mới nhất của từng dự án, không phải của cả nguồn (Việc 2, ca AC-4).
3. Hai lệnh `--ghi` chạy chồng: khoá tư vấn trong giao dịch, lệnh sau chờ rồi thêm 0 dòng (Việc 2, ca AC-5).
4. Căn đã có phát biểu của nguồn khác hay người sửa ở ô đó: không bù (Việc 2, ca AC-5).
5. Mã S16 ở hai toà: không bù, không vào nhóm so (Việc 1, ca AC-1).

## Việc 1 — lõi thuần (AC-1, 2, 3)

- Tệp: `pipeline/lib/thuoc-tinh-can-chuan.mjs`, `pipeline/tests/thuoc-tinh-can-chuan.test.mjs`.
- Ra: `khoaMa(ma)`, `NGHIA_COT`, `NGUONG`, `chuanHuongViet(chu)`, `LOAI_S10`, `quyetCaoThap({s16,s08,s10})`, `gopMaTrung(nguon, rows)`,
  `phatBieuNguon(nguon, g, cao)`, `khop(field,a,b,lech)`, `phanNhom({n,k})`, `chonGiaTri(field, ds)`, `doiChieu(vao, opts)`.
- [ ] Ca theo `expected` của E1, E2, E3, giá trị mong đợi viết tay; mỗi AC một chiều đỏ tiêm qua tham số.

## Việc 2 — lệnh (AC-4, 5, 6)

- Tệp: `pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs`, `pipeline/tests/thuoc-tinh-can-nguon-kho.itest.mjs`.
- Ra: `tinh(c, {nguong})` → `{ nhom, o, du_an, bo, lan_thu }`; `keHoach(c, kq)` → `{ them, rut }`; `ghi(c, kh, runId, {lop})` → `{ them, rut }`;
  `rutNguon(c, nguon)`; `inBang(kq, kh)`. Cờ: không cờ (đọc), `--ghi`, `--rut S10|S08`, `--json`, `--db-that`.
- So theo Ô, không theo dòng: tập (nguồn, giá trị) của ô đổi thì rút mọi dòng cũ rồi chèn lại. Lý do rút: `s16-da-co-so`, `nhom-khong-dat`,
  `gia-tri-nguon-doi`, `khong-con-can-cu`, `lui-tay`.
- [ ] Ca theo E4, E5, E6; S16 ghi bằng lệnh DA40 thật.

## Việc 3 — màn (AC-7)

- `app/src/lib/ops/thuoc-tinh-can.ts`: `phu_lan_thu` chỉ lấy căn có `nguon <@ ARRAY['S16']`. Ca mới trong `app/tests/thuoc-tinh-can.test.tsx`.

## Việc 4 — tài liệu, probe, hồ sơ áp (AC-8, 9)

- `docs/architecture/quy-uoc-thuoc-tinh-can.md`, `pipeline/mappings.yaml` (S08 sửa, S10 thêm), `pipeline/CLAUDE.md`, `ap.md`.
- `probes/`: `thuan.sh`, `db.sh`, `app.sh`, `pham-vi.sh`, `tai-lieu.sh`, `may-thu.sh` + `may-thu.mjs` (số đối chiếu lấy từ `dem-doc-lap.sql`).

## Việc 5 — chấm (S4)

`/verify`, rồi chấm trên M5 theo lượt giám sát xếp, rồi thẻ Cổng Bằng chứng.
