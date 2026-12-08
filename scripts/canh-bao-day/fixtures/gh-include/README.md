# Khuôn đầu ra `gh api --include` cho ca VH17-AC-3, AC-4

- `401.txt`, `ket-noi.txt`: ghi một lần từ `gh` 2.97.0 thật với `GH_TOKEN` giả (06/12), bỏ dòng `X-Github-Request-Id`. `401.txt` là stdout
  (dòng trạng thái đầu, header, thân); `ket-noi.txt` là stderr của lỗi kết nối (stdout rỗng).
- `200.txt`, `201.txt`, `204.txt`, `403.txt`, `404.txt`: dựng cùng khuôn (dòng trạng thái `HTTP/2.0 <mã> <chữ>`, header, dòng trống, thân).
- `gh` giả của test: 2xx → stdout là tệp, stderr rỗng, thoát 0; mã khác → stdout là tệp, stderr `gh: <message> (HTTP <mã>)`, thoát 1;
  `ket-noi` → stdout rỗng, stderr là tệp, thoát 1 — đúng như `gh` thật.
