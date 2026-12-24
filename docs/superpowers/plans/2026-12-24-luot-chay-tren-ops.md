# BT6b xem lượt chạy trên Ops: kế hoạch thi công

**Mục tiêu:** trang Thu thập ở máy thu có vùng «Lượt chạy 7 ngày» đọc từ sổ `job_runs`.
**Thiết kế:** `docs/superpowers/specs/2026-12-24-luot-chay-tren-ops-design.md` · **Hợp đồng:** `_acceptance/luot-chay-tren-ops/contract.md` (duyệt 24/12). Hạng T2, không có Cổng 1.5.
**Cách làm:** viết tuần tự trong phiên này; các việc dùng chung kiểu dữ liệu nên không tách song song.

## Ràng buộc chung

- Không ghi DB, không migration, không sửa đường lên máy chủ, không đổi API Thu thập.
- Không tên thô nào của sổ (lịch, tác vụ, bước) xuống trình duyệt, kể cả làm `id` hay khoá hàng; báo lỗi của test chỉ in số đếm.
- Không chạy ca chạm DB :5433 khi không giữ khoá s4; ca có DB chạy trên cụm dùng một lần (`db/db-thu.sh --chay-trong`).
- Không sửa tệp test sẵn có trong `app/tests`.

## Đo trước khi viết (xong 24/12)

Sổ giả 340.546 dòng, tám tác vụ, 90 ngày, cụm dùng một lần, chưa có chỉ mục nào ngoài khoá:

| Câu | Thời gian |
|---|---|
| Tra số thứ tự bước bằng nối từng lượt (LATERAL) | 37,8 giây, bỏ |
| Gom bước một lần rồi nối | 0,54 giây, dùng |

Dưới hạn 2 giây nên không cần chỉ mục mới.

## Việc 1. Đọc sổ

Tệp mới `app/src/lib/luot-chay-doc.ts`; đưa `luot-chay.ts`, `luot-chay-danh-muc.ts` từ nhánh bản mẫu vào.

- `docSoLuotChay(db: Pool, nowMs: number, danhMuc?: DanhMuc): Promise<SoLuotChay>`: một giao dịch chỉ đọc, hạn chung 5 giây cho hai câu; câu một lấy mốc giờ và lần nạp cuối, câu hai đọc lượt từ 00:00 giờ VN của sáu ngày trước.
- `docSoLuotChayAnToan(...)`: lỗi thì ghi log ở máy chủ, trả `{ ok: false }`.
- `buoc` của một lượt mang `{ so, tong, ten }`; `ten` trống khi chưa có nhãn. Số thứ tự lấy từ sổ, không suy từ danh mục của app.
- Mã hàng và khoá lượt là số thứ tự do app đặt (`tv-1`, `tv-1-1`).

## Việc 2. Nối vào trang

`luot-chay.tsx`, `luot-chay-ngan.tsx` từ nhánh bản mẫu; mới `luot-chay-vung.tsx` (thành phần máy chủ trong `Suspense`); sửa `collections-view.tsx`, `collections-content.tsx`.

- Trạng thái trống chỉ khi sổ chưa có dòng nào. Sổ có dòng mà bảy ngày không có lượt thì vẫn hiện bảng, để cảnh báo sổ cũ không bị che.
- «lượt chạy 7 ngày» đứng trong hộp phần chưa có số trên máy chủ; nhánh máy chủ không gọi bộ đọc.

## Việc 3. Bộ thử và phép đo

- `app/tests/luot-chay-thuan.test.tsx`: LCO-AC-3, AC-4 (phần thuần), AC-6.
- `app/tests/luot-chay.test.tsx`: LCO-AC-1, 2, 3, 4, 5, 7 qua bên ghi thật của pipeline.
- `app/tests/luot-chay-may-chu.test.tsx`: LCO-AC-8.
- `_acceptance/luot-chay-tren-ops/probes/`: `app.sh`, `thuan.sh`, `pham-vi.sh`, `ban-chep.sh`, `man.sh`.
- Mỗi chiều đỏ ghi ở `evals.yaml` chạy ngay trong ca, trên bản phá của đúng hàm ấy.

## Dễ vỡ nhất, mỗi dòng có một ca

1. Lượt vắt nửa đêm và lượt đúng 00:00 giờ VN (AC-1).
2. Tên tác vụ của sổ lọt xuống qua khoá hàng hay thuộc tính HTML (AC-5).
3. Sổ ngừng nạp lâu hơn bảy ngày mà màn báo «chưa có lượt» thay vì «ngừng cập nhật» (AC-7).
4. Câu đọc treo vì bảng bị khoá, làm cả trang chờ (AC-7).
5. Lượt chạy theo chuỗi bước cũ, «bước n/N» phải theo chuỗi của chính lượt ấy (AC-2).

## Việc 4. Chấm

`/verify` cho app, bốn bộ quét của đợt, rồi xin khe s4.
