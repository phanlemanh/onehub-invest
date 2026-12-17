# HT50 + HT57 — dọn chuỗi kết nối giả: kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Bước dùng `- [ ]`.

**Goal:** cây nhánh không còn dòng `postgres(ql)://<tài khoản>@<máy khác localhost>` nào; mọi ca dùng chúng giữ sức kiểm; CI đỏ khi dòng loại này quay lại.

**Architecture:** một hàm luật dùng chung (`scripts/lib/chuoi-ket-noi-gia.mjs`), một ca test CI gọi nó trên cây hiện tại, các probe E1–E6 trong
`_acceptance/<slug>/probes/`. Sửa dòng tại chỗ: bỏ phần tài khoản, hoặc ghép lúc chạy khi ca cần đúng giá trị cũ.

**Tech Stack:** Node 24 `.mjs`, `node:test`, `git grep`/`git show`, `db/db-thu.sh --chay-trong` (E3, E4).

**Spec:** `docs/superpowers/specs/2026-12-03-chuoi-ket-noi-gia-design.md` · hợp đồng `_acceptance/chuoi-ket-noi-gia-khong-bi-git-secrets-bat/contract.md`.

## Global Constraints

- Luật nguyên văn (Notes của hợp đồng): `postgres://` hay `postgresql://` + tài khoản viết thẳng + `@` + máy viết thẳng khác `localhost`.
  Bỏ qua khi tài khoản có biến đơn `${TÊN}` (vẫn bắt `${a.b.c}`), hoặc cổng bắt đầu bằng biến. Bắt cả dòng chỉ có tên tài khoản.
- Không danh sách tệp bỏ qua. Không in giá trị chuỗi (chỉ tệp, số dòng).
- Không sửa hook, mẫu quét, danh sách cho phép của M5, mã sản phẩm, migration.
- Probe rào `main()` theo `process.argv[1]`; không import probe để thử.
- E3, E4 chỉ chạy trên cụm dùng một lần, dưới s4 hoặc trên M5. Không chạm :5433.

## Phạm vi đo lại sau khi gộp main (41681ed06)

Luật bắt 18 dòng ở 13 tệp: 13 dòng gốc của 798a7c734 (canh-bao-day lệch một dòng: 353, 406, 409) và 5 dòng mới:
`pipeline/scripts/bi-danh-toa/bi-danh-toa.test.mjs:198`, `pipeline/scripts/bi-danh-toa/sao-luu-lui.test.mjs:102`,
`pipeline/tests/toa-quy-uoc-nhom.test.mjs:149`, `scripts/canh-bao-day.test.mjs:724`, `scripts/ui-capture-rao-db.test.mjs:13`.
AC-1 vẫn đo 13 dòng trên 798a7c734; AC-6, AC-7 đòi cây nhánh 0 dòng, nên năm dòng mới cũng phải sửa (bỏ phần tài khoản).

## Review Focus

1. Chuỗi không tài khoản `postgres://127.0.0.1:1/x` vẫn cho `pg` ra ECONNREFUSED (không lỗi phân tích) → E2 kiểm lỗi nối.
2. `bi-danh-toa` dùng `noi.dbThu` để thay chuỗi trong lệnh: đổi máy giả sang dạng không tài khoản phải sửa cả regex khớp kết quả ở dòng 201.
3. `ui-capture-rao-db` so `DATABASE_URL` nguyên văn: giá trị mới chỉ cần khác rỗng và là DB thử.
4. Luật đọc cả `.md`: hai kế hoạch cũ viết lại chữ, không bỏ ý.
5. Ca CI chạy trên CI không có `.git` đầy đủ? Job `scripts` checkout `fetch-depth: 0` — `git grep` trên cây làm việc chạy được.

---

### Task 1: Hàm luật + ca test CI (AC-7, E7)

**Files:** Create `scripts/lib/chuoi-ket-noi-gia.mjs`, `scripts/chuoi-ket-noi-gia.test.mjs`.

**Interfaces — Produces:**
- `batDong(text: string): boolean` — dòng có chuỗi bị luật bắt.
- `quetCay({ root: string, rev?: string }): { tep: string, dong: number }[]` — `git grep -n -I -E 'postgres(ql)?://'` trên cây làm việc
  (vắng `rev`) hoặc trên `rev`, áp `batDong` từng dòng; sắp theo tệp rồi số dòng.
- `quetThuMuc(dir: string)` — như trên, cho thư mục không phải kho git (đọc tệp đệ quy).

- [ ] Viết test: (a) `quetCay({root})` = `[]`; (b) 13 dòng gốc ghép lúc chạy (`["postgres://", tk, "@", may, ...].join("")`), mỗi dòng ghi một mình vào
  thư mục tạm → `quetThuMuc` ra đúng `{tep, dong}`, lời báo `tep:dong` không chứa phần tài khoản; (c) không đỏ: không tài khoản, `localhost`,
  cổng `${PORT}`, tài khoản `${U}`; đỏ: `${a.b.c}` ở mật khẩu, chỉ tên tài khoản; (d) không có danh sách bỏ qua: tệp trong `docs/`,
  `_acceptance/` cũng bị quét; (e) bỏ luật (`batDong` luôn false) thì ca (b) đỏ.
- [ ] Chạy `node --test scripts/chuoi-ket-noi-gia.test.mjs` → (a) đỏ với 18 dòng trước Task 2.
- [ ] Viết thư viện. Chạy lại → (b)–(e) xanh, (a) còn đỏ tới Task 2.

### Task 2: Sửa 18 dòng (AC-1..AC-5)

**Files:** 13 tệp trong mục «Phạm vi đo lại».

- [ ] Bỏ phần tài khoản: hai probe, `canh-bao-day.test.mjs` (4), `thuoc-dang-den-invest.test.mjs`, `nhan-bai-s03.test.mjs` (2),
  `sao-luu-lui.test.mjs`, `toa-quy-uoc-nhom.test.mjs`, `ui-capture-rao-db.test.mjs`, `bi-danh-toa.test.mjs` (+ regex dòng 201).
- [ ] Ghép lúc chạy, giá trị cuối không đổi: `tin-rao-doi-chieu-mot-anh.test.tsx` (2 ô), `sync-cloud-swap-pg.test.mjs` (lời lỗi ClientNhac).
- [ ] Viết lại chữ hai kế hoạch cũ: «cổng chết 127.0.0.1».
- [ ] `node --test scripts/chuoi-ket-noi-gia.test.mjs` xanh; chạy test thuần các tệp đã sửa không chạm DB (canh-bao-day, thuoc-dang-den-invest,
  nhan-bai-s03 ca AC-4, sao-luu-lui, toa-quy-uoc-nhom ca GCQ2-AC-9, ui-capture-rao-db, bi-danh-toa).
- [ ] Commit.

### Task 3: Probe E1, E2, E5, E6 (thuần) và E3, E4 (cụm dùng một lần)

**Files:** `_acceptance/chuoi-ket-noi-gia-khong-bi-git-secrets-bat/probes/{muoi-ba-dong,dot-bien-thuan,mat-khau-lo,bang-rao,hai-probe,kiem-quet-m5}.mjs`.

- [ ] E1 `muoi-ba-dong.mjs`: danh sách 13 `tệp:dòng` viết sẵn; `quetCay({rev:"798a7c734"})` khớp đúng, thừa/thiếu thoát 1 gọi tên; `quetCay({root})` = 0;
  tự đối chứng: danh sách bớt một dòng → so lệch.
- [ ] E2 `dot-bien-thuan.mjs`: bản chép ba tệp test vào thư mục tạm cùng mã đích; kiểm `pg` nạp được, `docAiCallsPg` ra ECONNREFUSED cổng 1, thước in
  «không nối được DB»; bốn đột biến theo evals.yaml, so tập ca đỏ viết sẵn; chuỗi gốc không khớp → thoát 1.
- [ ] E3 `mat-khau-lo.mjs`: chạy ca ClientNhac của `sync-cloud-swap-pg.test.mjs` trên cụm của lượt; bản chép gỡ bộ ẩn → đỏ ở `***`; bỏ thêm phép kiểm ấy →
  đỏ «mật khẩu lộ ra đầu ra»; địa chỉ ghép bằng địa chỉ cũ (đọc từ `git show 798a7c734:` từng ký tự).
- [ ] E4 `bang-rao.mjs`: so bảng 5 ô lúc chạy với bảng đọc từ `git show 798a7c734:`; rào luôn false → đỏ; sửa một ký tự → đỏ; ca TRMA xanh trên cụm.
- [ ] E5 `hai-probe.mjs`: chạy `bo-nap-nhan.mjs` → «BO NAP NHAN OK»; đọc run-log hai hồ sơ theo evals.yaml.
- [ ] E6 `kiem-quet-m5.mjs`: đọc `evidence/quet-m5.json` theo evals.yaml; vắng → thoát 1.
- [ ] Chạy E1, E2, E5 tại máy; E6 đỏ tới khi M5 trả sổ. Contract `status: implemented`, commit, đẩy, gửi M5 chấm.
