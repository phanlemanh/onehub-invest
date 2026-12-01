# Thiết kế: canh-bao-day-khong-cam (VH1c)

Hàng VH1c, sau VH1 (`canh-bao-day-toi-nguoi`, PR #636). Gốc: hai mục ngoài hợp đồng mà Mạnh chọn «mở hợp đồng mới» ở Cổng
Bằng chứng VH1 ngày 01/12 — Ngoài-8 và Ngoài-13 trong `_acceptance/canh-bao-day-toi-nguoi/review-findings.md`. Hai mục cùng
gốc «bộ báo động tự câm khi hạ tầng của chính nó hỏng» và cùng một đoạn mã: khoá lượt trong `chayLuot` của
`scripts/canh-bao-day.mjs`.

## Lỗi hôm nay (đọc từ mã ở dc52fed40)

```js
if (existsSync(tepKhoa) && Date.now() - statSync(tepKhoa).mtimeMs < 15′) return «lượt trước còn chạy», 0
try { rmSync(tepKhoa); fd = openSync(tepKhoa, "wx") } catch { return «lượt trước còn chạy», 0 }
… finally { closeSync(fd); rmSync(tepKhoa) }
```

1. **Thiếu thư mục `state/`** (máy mới, worktree mới — `state/` gitignored): `openSync` ném ENOENT → catch nuốt → «lượt
   trước còn chạy», thoát 0. Mọi lượt đều thế; không cảnh báo nào được gửi, không ai biết (Ngoài-8). `ghiTrangThai` có tạo
   thư mục, nhưng lượt không bao giờ tới được đó.
2. **Catch nuốt mọi lỗi** (EACCES, ENOTDIR, EROFS…) thành «lượt trước còn chạy», thoát 0 (Ngoài-13, vế một).
3. **`rmSync` vô điều kiện trước `openSync("wx")`** (Ngoài-13 vế hai; cũng là Ngoài-2, Ngoài-6 đã ghi Known limits): lượt A
   thấy không có khoá, lượt B tạo khoá, lượt A xoá khoá của B rồi tạo khoá mình → hai lượt cùng chạy, cùng gửi.
4. **`finally` xoá khoá vô điều kiện**: lượt bị coi là chết (khoá ≥ 15′) mà còn sống thì khi xong xoá khoá của lượt đã
   chiếm lại.

## Cách sửa

Tách khoá lượt ra `scripts/lib/canh-bao/khoa-luot.mjs` — một hàm `layKhoa(tep, o)` (móc thử `o.sauXetCu`, `o.trongChiem`
chỉ test truyền, để xen kẽ tất định) trả
`{ giu: true, fd, ino } | { giu: false, ly_do: "dang-chay" } | { giu: false, ly_do: "loi", ma: <code>, loi: <message> }`
và `traKhoa(k)`. `chayLuot` gọi nó; test gọi thẳng nó để xen kẽ tất định.

- **Thư mục**: `mkdirSync(path.dirname(tep), { recursive: true })` trước khi mở khoá; lỗi của bước này không báo riêng —
  `openSync` ngay sau đó trả đúng mã lỗi gốc (ENOTDIR khi một đoạn của đường là tệp; mkdir khi chính thư mục là tệp lại trả
  EEXIST, dễ đọc nhầm thành «có lượt khác», nên không dùng mã của mkdir).
- **Mở khoá**: `openSync(tep, "wx")`. Thành công → giữ (ghi `pid` + giờ vào tệp, nhớ `ino`). EEXIST → xét tuổi khoá.
  Lỗi khác → `{ ly_do: "loi" }`.
- **Khoá có sẵn**: tuổi tính bằng `o.bayMs` (mặc định `Date.now()`; test tiêm số đúng để đo ô biên). Tuổi < 15′ → nhường
  (`dang-chay`, thoát 0 như hôm nay). Tuổi ≥ 15′ → chiếm lại qua một khoá chiếm riêng, không dời hay xoá mù khoá đang có:
  1. `openSync(tep + ".chiem", "wx")` — chỉ một lượt chiếm cùng lúc; EEXIST → nhường (`.chiem` cũ hơn 15′ là của lượt chiếm đã
     chết: xoá rồi nhường lượt này, lượt kế chiếm). Lỗi khác → nhánh «loi».
  2. Trong khoá chiếm, `stat` lại tệp khoá: vắng → sang bước 3; ino khác ino lúc xét hoặc tuổi < 15′ → có lượt khác đã lấy khoá
     mới — trả khoá chiếm, nhường. Vẫn đúng khoá cũ → `unlinkSync(tep)`.
  3. `openSync(tep, "wx")`: thành công → giữ; EEXIST (một lượt khác vừa mở «wx» trên chỗ trống) → nhường. Trả khoá chiếm.
  Vì không lượt nào dời khoá của lượt khác, không có tên dời mồ côi và không có khoảnh khắc khoá mới bị lấy khỏi chỗ; khe duy
  nhất là xoá `.chiem` cũ của lượt chiếm chết (không dùng tới trừ khi một lượt chết đúng trong vài mili giây chiếm).
- **Trả khoá**: chỉ xoá khi `ino` của tệp khoá hiện tại bằng `ino` mình giữ; khác → để nguyên (khoá của lượt khác).
- **Lỗi khoá không phải EEXIST** (quyết định thiết kế, GS phán 01/12, yêu cầu P3-238): lượt VẪN chạy, không khoá; dòng đầu
  `canh-bao: LỖI KHOÁ <code> — chạy không khoá`; mã thoát 5 khi lượt không có mã nặng hơn (3, 4). Lỗi khoá thành một điều kiện
  có tên `khoa-luot-hong` trong bảng điều kiện (`dieu-kien.mjs` nhận tín hiệu `khoaLuot: { loi: <code> | null }`), đi qua sổ
  việc, khuôn soạn đóng (thêm một dòng khuôn cho mã lỗi, chỉ chữ in hoa và số — không đường dẫn) và soát tầng A như mọi điều
  kiện VH1: mở đúng một issue, khử trùng theo khoá, đóng sau hai lượt liền lấy được khoá. Lý do: dừng lượt là câm đúng lúc máy
  đang hỏng; chạy trùng đã có khử trùng theo tên điều kiện. «Đã có lượt khác» (EEXIST còn mới) vẫn nhường, không đỏ.
- **Ghi trạng thái hỏng** (ca thư mục cha là tệp): `ghiTrangThai` bỏ qua lỗi của `mkdirSync` (mkdir trên đường là tệp trả
  EEXIST, dễ đọc nhầm) để `writeFileSync` trả mã gốc ENOTDIR; `luot` bắt lỗi của `ghiTrangThai`, thêm dòng
  `canh-bao: LỖI GHI TRẠNG THÁI <code>`, mã 5 — không để lượt chết vì ngoại lệ sau khi đã gửi.
- Mã thoát mới khai trong chú thích đầu tệp: `5 khoá lượt hỏng (vẫn chạy không khoá)`.

## Không đổi

Bảng điều kiện, sổ việc, khuôn soạn, soát tầng A, kênh gửi, `JOB_BAT`, `KHOA_CU_PHUT = 15`. Không cài lịch (VH1b).
