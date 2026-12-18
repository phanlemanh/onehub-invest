# Soát tay chiều đỏ E2 (cây nháp, chạy đúng lệnh executor cg16loc_loc)

1. Đặt lại dòng lọc của ca CG16-AC-1 thành /121/ → `node _acceptance/sua-loc-ca-cg16-chua-ap-121/probes/loc.mjs` thoát 1:
   «KHÔNG ĐẠT: lọc lọt dòng tổng kết với runId xhg-9f12177d-…» và «… xhg-12100000-…»; mỗi runId «lọc ra 2 dòng».
   Trả cây về như cũ → thoát 0 «ĐẠT lọc chưa áp 121». Chiều đỏ này có thật.
2. Chiều đỏ «bỏ dòng chưa áp 121»: phép kiểm trong probe là `giong(ket([tongKet]), KY_VONG)`. Mảng chỉ chứa dòng tổng kết nên lọc
   ra [] hoặc [tongKet], không bao giờ bằng ["xep-hang-gia: chưa áp 121 — bỏ khoảng giá suy ra"] với bất kỳ biểu thức nào.
   Vế này của probe không thể đỏ. Chiều «mã quên in dòng chưa áp 121 thì ca đỏ» chỉ được giữ bởi deepEqual của chính ca
   CG16-AC-1 (E1), không bởi E2.

# Lưới trước-merge cho hồ sơ đã ký khoang-gia-m2-suy-ra (chạy riêng, đọc mã thoát)

Lệnh: `bash scripts/pre-merge-check.sh . --slug khoang-gia-m2-suy-ra --base origin/main` tại 81d129c6.
rc 0 · 0 dòng VIOLATION · «OK [khoang-gia-m2-suy-ra]: PASS, signed off by Mạnh 2026-11-30» · «pre-merge-check: clean».
Hồ sơ đã ký không bị báo cũ sau thay đổi này. Phép đo này đọc cả mã thoát (lỗ của pham-vi.sh dòng 30 mà hội đồng nêu không ảnh hưởng kết luận ở đây).
