# PB44 đất trả nhóm Land — kế hoạch

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** API trả tin đất với `propertyType` = `Land`, `propertySubType` = `null`; sổ từ vựng, bảng tra và tài liệu nói theo.

**Architecture:** Loại con được suy lúc trả ra từ hai bảng hằng ở `data-api/src/contract/`, nên không ghi lại tin nào. Bảng tra `ref_lookup` ở DB
máy thu đổi một dòng qua migration 184. Phép đo so mã của cây với mã ở một commit mốc cố định.

**Tech Stack:** TypeScript (Hono, `node --test` qua tsx), Postgres, YAML.

**Spec:** `docs/superpowers/specs/2026-12-24-dat-tra-nhom-land-design.md`; tiêu chí ở `_acceptance/dat-tra-nhom-land/contract.md` (duyệt 24/12).

## Global Constraints

- Bắt đầu việc 1 khi PB42 gán dự án cho toà treo sâu (PR 857) **và** PB43 số nhà không ra ngoài đã vào `main`. Tới lúc đó lấy `main` một lần bằng merge.
- Chỉ đổi tệp có trong AC-10. Không chạm `collector/`, `sync-cloud`, `app/src/`, `_acceptance/config.yaml`.
- Ca chạm DB chỉ chạy trên M5 qua khe phụ, mỗi ca một DB thử riêng của lượt (`db/db-thu.sh oneinvest_suite_pb44_<ô> --chay`). Không đọc DB Mac mini.
- Không ghi gì lên cloud, không đưa bản API mới lên `vnre.io`: cần lời riêng của Mạnh.
- Gộp bằng merge commit, không squash: nhật ký API trỏ tới SHA của commit đặt phiên bản.
- Nguồn chỉ gọi bằng mã `S0x`.

## Review Focus

- Khách lọc theo chữ `Unimproved Land` sẽ thấy 0 tin mà không có lỗi: nhật ký phải nói rõ cách đọc mới (việc 4).
- Tin có loại hình trống, `unknown` hay loại ngoài sổ: không được thành đất (việc 1).
- Tin cho thuê đất: có nhóm `Land` nhưng giá vẫn ở `leaseAmount`, `kind` vẫn là `rent_lt` (việc 1).
- Áp migration hai lần, hay áp rồi lùi rồi áp lại: vẫn đúng một dòng (việc 3).
- `/openapi.json` sinh từ mã: chữ cũ có thể còn ở mô tả của căn dù README đã sửa (việc 4).

## Thứ tự

Việc 1 → 2 → 3 → 4 → 5 → 6. Việc 1–3 chạm tệp chung (`mappings.yaml`, `dat-nhom-land.test.ts`) nên làm tuần tự trong một phiên. Lượt chạy thì song song:
các ô chạm DB không chung DB nào, xem việc 6.

---

### Việc 1: Hai bảng đổi loại hình của tin rao

**Files:** sửa `data-api/src/contract/listing.ts` (bảng `BANG_LOAI_HINH`), `data-api/test/listing-reso.test.ts` (ma trận 2 dòng `land`); tạo
`data-api/test/dat-nhom-land.test.ts`, `_acceptance/dat-tra-nhom-land/rang/chay.sh`, `rang/moc.txt`, `rang/moc-cu.mjs`.
**Phục vụ:** E1, E2, E3 · `independent: false`

**Interfaces:** `rang/moc-cu.mjs` xuất `napMoc(tep: string): Promise<Module>`: giải nén `data-api/` ở commit của `moc.txt` ra thư mục tạm (`git archive`),
nối `node_modules` của cây, rồi import tệp ấy. Việc 5 dùng lại. `rang/chay.sh <ô>` nhận `api | ma-tran | can | so-tu-vung | chu | nhat-ky | app | pham-vi`.

- [ ] Ghi `rang/moc.txt` = SHA của `origin/main` lúc bắt đầu.
- [ ] Viết ca đỏ `PB44-AC-1 tin bán đất`, `PB44-AC-2 tin cho thuê đất`: cấy mỗi loại một tin có hạng giá trên DB thử, đọc ba đường.

```ts
for (const [duong, d] of baDuong) {
  assert.equal(d.propertyType, "Land", `PB44 tin cho thuê đất thiếu nhóm ở ${duong}`);
  assert.equal(d.propertySubType, null, `PB44 đất còn loại con ở ${duong}: ${d.propertySubType}`);
}
assert.equal(thue.kind, "rent_lt"); assert.equal(typeof thue.leaseAmount, "number"); assert.equal(thue.listPrice, null);
```

- [ ] Viết ca `PB44-AC-3 ma trận`: với 15 ô, `loaiHinh` của cây so với `napMoc("src/contract/listing.ts")`; tập ô đổi bằng đúng
  `["sale × land", "rent_lt × land"]`, thông điệp `PB44 đổi ngoài ô đất: <ô>`. Thêm loại `null`, `unknown`, `kho_xuong` ở cả hai loại tin:
  `propertyType` khác `Land`, thông điệp `PB44 loại lạ bị trả thành đất`.
- [ ] Chạy `chay.sh api`, `chay.sh ma-tran` → đỏ đúng thông điệp.
- [ ] Đổi ô `land` thành `["Land", "Land", null, null]`; sửa hai dòng `land` ở `listing-reso.test.ts` → xanh.
- [ ] Commit `feat(data-api): PB44 tin đất trả nhóm Land, loại con để trống`.

### Việc 2: Loại con của căn trong danh bạ

**Files:** sửa `data-api/src/contract/property.ts` (`PROPERTY_SUB_TYPE.land`), `pipeline/mappings.yaml` mục `property_sub_type`, `dat-nhom-land.test.ts`.
**Phục vụ:** E4 · `independent: false`

- [ ] Ca đỏ `PB44-AC-4 căn loại đất`: cấy một căn mang phát biểu `property_type` = `land` và một căn đối chứng, đọc `/v1/properties/<UPI>/units/<unitKey>` và
  `/v1/properties/lookup` → `propertySubType` = `null`; các khoá khác đúng như dữ liệu cấy.
- [ ] Ca `PB44 hai bản bảng đổi lệch: <mã>`: so `PROPERTY_SUB_TYPE` với `property_sub_type` của `mappings.yaml`, từng mã.
- [ ] Đổi `land` thành `null` ở cả hai chỗ → xanh. Commit.

### Việc 3: Sổ từ vựng và migration 184

**Files:** sửa `pipeline/mappings.yaml` mục `enums.property_type` (`dd_lookup: "Land (PropertyType)"`); tạo `db/migrations/184_loai_hinh_dat_nhom_land.sql`,
`db/migrations/lui/lui-184.sql`, `_acceptance/dat-tra-nhom-land/rang/so-tu-vung.mjs`.
**Phục vụ:** E5 · `independent: false`

- [ ] Viết `so-tu-vung.mjs` trên DB thử: chụp `ref_lookup` → áp 184 → đúng một dòng khác, chỉ khác `standard_lookup_value`; áp lần hai → 0 dòng đổi;
  `checkDb` ra 0 lệch; lùi → bằng bản chụp đầu. Thông điệp `PB44 migration đổi quá một dòng`. Chạy → đỏ vì chưa có tệp.
- [ ] Viết 184, câu ở đầu dòng, ngoài mọi khối `DO`:

```sql
INSERT INTO ref_lookup (lookup_name, lookup_value, standard_lookup_value, label_vi, is_local, sort_order) VALUES
  ('property_type', 'land', 'Land (PropertyType)', 'Đất', false, 3)
ON CONFLICT (lookup_name, lookup_value) DO UPDATE SET standard_lookup_value = EXCLUDED.standard_lookup_value
WHERE ref_lookup.standard_lookup_value IS DISTINCT FROM EXCLUDED.standard_lookup_value;
```

- [ ] Viết `lui-184.sql`: cùng khuôn, trả `UnimprovedLand`.
- [ ] `node pipeline/vocab.mjs --check` xanh, không tệp sinh nào đổi; `vocab-db.itest.mjs` xanh trên DB thử. Commit.

### Việc 4: Tài liệu, phiên bản và nhật ký API

**Files:** sửa mô tả ở `listing.ts`, `property.ts`; `data-api/README.md` (mục Listing, dòng `propertySubType` của căn);
`data-api/src/contract/openapi.ts` (`API_VERSION`); `data-api/src/docs/tham-chieu.ts` (`NHAT_KY`); `data-api/test/docs-tham-chieu.test.ts`.
**Phục vụ:** E7, E8 · `independent: false`

- [ ] Ca đỏ `PB44-AC-7`: `/openapi.json`, mọi trang `/docs` trừ `/docs/changelog`, README không còn `Unimproved Land`; mô tả của Listing và mục Listing ở
  README có câu dẫn. Thông điệp `PB44 tài liệu còn Unimproved Land: <tệp>`, `PB44 thiếu câu dẫn đất: <tệp>`.
- [ ] README, mục Listing: «Land listings carry no `propertySubType`; read `propertyType` = `Land`.» Mô tả trường: «đất: null, đọc `propertyType` = Land».
  Dòng căn: `Condominium`, or null.
- [ ] Phiên bản: `main` đã có mục sau 0.3.1 mà chưa lên `vnre.io` thì thêm dòng vào mục ấy. Chưa có thì commit đổi `API_VERSION` thành `0.3.2`, rồi commit thứ
  hai ghi mục nhật ký mang SHA và ngày của commit trước.
- [ ] Dòng nhật ký về đất: «Tin đất: `propertySubType` đổi từ `Unimproved Land` sang `null`; đọc `propertyType` = `Land`. Tin cho thuê đất nay có `propertyType` =
  `Land`, trước đó `null`.» Thêm dòng `streetName` của PB43 nếu chưa ai ghi.
- [ ] Nới ca `PB42-tai-lieu/nhat-ky`: bỏ dòng ghim `API_VERSION` = `0.3.1`, giữ nguyên phần soát mục 0.3.1. Commit.

### Việc 5: Đối chiếu với màn, đo trên dữ liệu thật, hồ sơ áp

**Files:** sửa `loaiNoiBo` ở `app/tests/{can-gia-cung-loai-db,gia-tot-du-an-doc,hang-gia-doc}.test.tsx`; tạo `_acceptance/dat-tra-nhom-land/probes/so-that.mts`, `ap.md`.
**Phục vụ:** E6, E9 · `independent: false`

- [ ] `loaiNoiBo`: `pt === "Land" ? "land"` thay `pst === "Unimproved Land" ? "land"`. Không sửa fixture; thêm phép kiểm rằng có ít nhất một tin đất đi qua, và
  `LABELS_VI.property_type.land` là «Đất».
- [ ] `so-that.mts`: đọc mọi tin bán và thuê dài hạn mà API trả từ bản chép trên M5 (dòng JSON, cùng tên cột với câu ghép ở `routes/listings.ts`; tên cột lệch
  thì dừng), dựng bằng `phanTu` của cây và của mốc, so từng khoá. In `Unimproved Land: <trước> → 0`, nhóm `Land` trước → sau, số tin có khoá khác đổi. Chiều đỏ:
  dùng mốc thay cây → `PB44 còn tin mang Unimproved Land`, thoát 1.
- [ ] `ap.md` đủ năm thứ: lệnh áp 184, số chạy thử (1 dòng), sao lưu dòng cũ, `lui-184.sql`, lệnh kiểm `node pipeline/vocab.mjs --check-db` ra 0 lệch. Ghi điều kiện:
  chữ ký chỉ phủ DB máy thu, không phủ cloud và `vnre.io`. Commit.

### Việc 6: Lộ trình, chạy trọn, bàn giao

**Files:** `docs/plan/lo-trinh.json` (hàng PB44, sau khi HT79 vào `main`), `docs/ROADMAP.md` §3 mục 81 (15.371 thay 4.378), `PRODUCT-MAP.md`, `LO-TRINH.html`.
**Phục vụ:** E10 · `independent: false`

- [ ] `chay.sh pham-vi`: tệp đổi so với merge-base nằm trong danh sách của AC-10, thông điệp `PB44 tệp ngoài phạm vi: <tệp>`; typecheck và mọi test data-api xanh.
- [ ] Một lượt trên M5: bốn ô chạm DB (`api`, `can`, `so-tu-vung`, `app`) chạy song song, mỗi ô một DB riêng; rồi `ma-tran`, test data-api trọn, `so-that.mts`.
- [ ] Mỗi eval chạy thử cả hai chiều trước khi xin lượt chấm.
- [ ] `status: implemented`, vào lượt chấm; sau đó thẻ Cổng Bằng chứng.
