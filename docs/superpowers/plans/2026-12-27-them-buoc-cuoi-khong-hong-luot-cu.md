# BT35 thêm bước cuối, giữ lượt cũ: kế hoạch thi công

> **Cho tác tử thi công:** dùng superpowers:executing-plans, làm tuần tự trong phiên P4B.

**Goal:** thêm bước ở cuối chuỗi của một tác vụ thì lượt đã chạy trọn chuỗi cũ vẫn là `ok`.

**Architecture:** `gom.mjs` nhận ra lượt «chờ bước mới» (đúng bằng một dạng cũ, chưa thấy bước mới) và cho nó kết khi lượt sau mở, hoặc khi quá 100 phút. Lượt ấy nằm trong lần nạp
thì `ganLuot` bật ô `endsRun`; đã nằm trong sổ thì `nap.mjs` cập nhật ô `ends_run` của dòng cuối. View, màn và tệp bọc không đổi.

**Tech Stack:** Node `.mjs` + `pg`, `node:test`, Python 3 cho bộ đếm riêng.

**Spec:** `docs/superpowers/specs/2026-12-27-them-buoc-cuoi-khong-hong-luot-cu-design.md` · hợp đồng và phép đo ở `_acceptance/them-buoc-cuoi-khong-hong-luot-cu/`.

## Global Constraints

- Chỉ đổi tệp ở §5 của thiết kế. Không migration, không `app/`, không `scripts/`, không `_acceptance/config.yaml`.
- Chuỗi mã mà ca phá của BT5, BT6, BT33 đi tìm phải còn đúng một chỗ, nguyên văn: `(conChuoiCu && trung(luot.day, oldSteps))`, `return !conDai || coDau;`,
  `d.startsWith(dauKet)`, `return luot.ket || sauQuayDau;` (cả dòng `if (nghi > NGHI_CUNG_LUOT_MS) …`), `if (so[i] !== null) luot.day.push(r.step);`,
  `return so[i] === null ? buocLaMoLuot(luot, i, nghi) : so[i] <= luot.stepNo;` trong `gom.mjs`; dòng nhập `gom.mjs` và `docLog(readFileSync(log), job)` trong `nap.mjs`.
  Chuỗi nào buộc phải đổi thì ca phá đổi theo, và dòng ấy vào danh sách của E5.
- Ca chạm DB chỉ chạy trên M5, dưới `db/db-thu.sh … --chay-trong`. Không chạm DB máy thu.
- Hằng số `CHO_BUOC_MOI_MS` = 100 phút. Nhịp nạp 15 phút, view đổi ở hai giờ.

## Review Focus

1. Nhật ký bị xoay hết mà tác vụ khai bằng băm: nhật ký không còn cho biết tên thật, phải lấy tên từ sổ (Việc 2).
2. Bước mới chạy lâu hơn 100 phút: lượt đã cho kết không được tách làm hai (Việc 1).
3. Bước chưa khai đứng sau một lượt đang chờ: nạp gộp và nạp từng nhịp phải gán như nhau (Việc 1).
4. `--thu` không được để lại ô nào bị đổi (Việc 2).
5. Dạng bốn bước của Đồng bộ máy chủ không có dấu, khi tác vụ ấy khai thêm bước cuối (Việc 1).

---

### Việc 1: luật trong `gom.mjs`

**Files:** sửa `pipeline/so-luot-chay/gom.mjs`; tạo `pipeline/scripts/so-luot-chay-them-buoc-thuan.test.mjs`; `pipeline/test-nua.json` thêm hai dòng. **Phục vụ:** E1, E2, E3, E5

**Produces:**
- `CHO_BUOC_MOI_MS`, `quaCho(endedAt, luc) → boolean` (giờ trống thì `false`).
- `choBuocMoi(luot, { steps, oldSteps, shortForms, conChuoiCu }) → boolean`: lượt đúng bằng một dạng cũ, dạng ấy là đoạn đầu của một dạng mới, và không là đoạn đầu của dạng cũ khác.
- `hetDay` nhận thêm các dạng ngắn đã bỏ bước mới khi `conChuoiCu`.
- `ganLuot(moi, { …, luc = null })`: dòng cuối của lượt đang chờ có `endsRun: true` khi lượt sau mở trong cùng lần nạp, hoặc khi nó là lượt cuối của lần nạp và `quaCho(endedAt, luc)`.

- [ ] Ca đỏ ở mức hàm cho sáu ý của Review Focus 2, 3, 5 và AC-1, AC-3; chạy, thấy đỏ; viết luật; chạy lại, xanh. Bộ thử thuần cũ xanh.

### Việc 2: `nap.mjs` ghi ô `ends_run` của lượt đã nằm trong sổ

**Files:** sửa `pipeline/so-luot-chay/nap.mjs`; tạo `pipeline/scripts/so-luot-chay-them-buoc.test.mjs`. **Phục vụ:** E1, E2, E3, E5

**Produces:** `napJob(client, khai, { …, luc = Date.now() })`; `ketCuoi` không tắt ô đã bật của lượt đang chờ; tên thật của tác vụ khai bằng băm lấy từ nhật ký, không có thì từ sổ.

- [ ] Ca có DB theo đúng các ma trận trong `evals.yaml` (30 ô, 8 ô, 8 ô, 15 pha nạp), kèm chiều đỏ.

### Việc 3: câu nhắc và chú thích

**Files:** `so-luot-chay-thuan.test.mjs`, `so-luot-chay-moi-job-thuan.test.mjs`, `job.mjs`, `job-theo-lich.mjs`, `pipeline/CLAUDE.md`. **Phục vụ:** E7

- [ ] Câu báo lệch gọi tên lịch và nhắc `oldSteps`; chiều đỏ có sẵn ghim luôn câu nhắc.

### Việc 4: bộ đo của hồ sơ

**Files:** `_acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/{chay.sh,chay-thu.sh,log-that.mjs,dem-rieng.py,bo-thu-cu.mjs,pham-vi.mjs,cau-nhac.mjs}`. **Phục vụ:** E1–E7

- [ ] Bảy ô chạy được; ô không cần DB chạy thử ở đây, ô có DB chạy thử trên M5.
