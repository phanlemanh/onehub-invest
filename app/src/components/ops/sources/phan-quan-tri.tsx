"use client"

import dynamic from "next/dynamic"

// Phần quản trị chỉ máy thu dựng (tài khoản thu, nhóm thu). Mã của nó gọi nguồn bằng tên thật vì gọi route quản trị của nguồn ấy, nên nạp bằng tệp JS riêng:
// trên cloud không dựng phần này thì trình duyệt không tải tệp ấy (TV19, _acceptance/ops-cloud-nhan-nguon-bang-ma). Máy thu vẫn dựng HTML từ máy chủ như trước.
export const CollectorAccounts = dynamic(() => import("./zalo-accounts"))
export const CollectorGroups = dynamic(() => import("./source-groups").then((m) => m.SourceGroups))
