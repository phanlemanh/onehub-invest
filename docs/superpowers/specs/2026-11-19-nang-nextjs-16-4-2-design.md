# Nâng Next.js của app lên 16.4.6

Hồ sơ: `_acceptance/nang-nextjs-16-4-2/`. Slug giữ tên cũ theo lời giao của giám sát; đích đã chốt là 16.4.6.

## Vì sao làm

`main` đang ở `next@16.4.2`. `npm audit` báo dải 16.2.0–16.4.4 dính lỗ hổng, bản sửa là 16.4.6. Bản 16.4.2 còn có rào
`experimental.agentUpgrade` mặc định `security`: dưới agent, `next build` lần đầu ném `SecurityFatalError`, ghi biên nhận ở
`.next/cache/next-agentic-upgrade-retries`, lần chạy lại trong 5 phút thì qua và tiêu biên nhận. Kết quả là đỏ xanh xen kẽ.

## Phương án

| Phương án | Kết luận |
|---|---|
| Nâng `next` và `eslint-config-next` lên đúng 16.4.6, ghim chính xác | **Chọn.** Bản vá trong cùng nhánh, không đổi bản chính |
| Dừng ở 16.4.5 | Loại: 16.4.5 đã hết lỗ hổng nhưng 16.4.6 là đích giám sát chốt và là bản `npm audit` nêu |
| Chỉ tắt rào `agentUpgrade`, không nâng | Loại: lỗ hổng còn nguyên |

## Thay đổi hành vi cần đo trên bản dựng thật

Đọc từ ghi chú phát hành 16.4.3–16.4.6, đây là ba chỗ có thể đổi hành vi của app:

1. **16.4.6: route handler tự nén phản hồi.** Đo mã hoá, độ dài và nội dung sau giải nén trên ba API đọc nhiều (AC-3).
2. **16.4.3: `proxy.ts` không còn nạp runtime app-page.** Đo chặn `/ops/**`, API ops và chuyển hướng cũ (AC-4).
3. **Bản đồ MapLibre** phụ thuộc worker tĩnh và Turbopack, là bẫy kỹ thuật số 1 của kho (AC-5).

## Ranh giới

Vùng sửa: `app/package.json`, `app/package-lock.json`, `app/next.config.ts`, `_acceptance/nang-nextjs-16-4-2/**`. Không chạm
`_acceptance/config.yaml`: lệnh đo nằm trong `probes/*.sh`. Nâng mà buộc sửa `app/src/proxy.ts` hay auth thì dừng và báo giám sát.

## Đo dưới biến agent

AC-1 đặt `CLAUDECODE=1`, `AI_AGENT=claude-code`. Trong cùng lượt, một app tối giản dùng `next@16.4.2` phải đỏ ở lần đầu; đối
chứng không đỏ thì lượt đo không có giá trị, vì biến agent có thể đã không được nhận.

Số đo trên 16.4.2 (18/11): E1 đỏ đúng (đối chứng đỏ; bốn lần build ra 1, 0, 1, 0, đều có cảnh báo); E2 đỏ (6 mục hỏng); E3,
E4, E5 xanh. 16.4.2 chưa nén route handler nên E3 chỉ phân biệt được trên 16.4.6.

## Câu cho người

Có tắt rào `agentUpgrade` không: xem `_acceptance/nang-nextjs-16-4-2/cau-cong-pham-vi.md`. Bản nháp theo lối 1, giữ nguyên.
