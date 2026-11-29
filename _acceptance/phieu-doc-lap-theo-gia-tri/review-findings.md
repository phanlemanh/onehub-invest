## Trong hợp đồng

- **Shape 4 (negative assertion without a matched positive control): the AC-2 control does not drop the value from the same line**
  AC: AC-2
  file: `agent/tests/phieu-doc-lap.test.ts:557`
  severity: low
  source: measurement
  detail: AC-2 in the contract and E2 in evals.yaml promise «the same prompt with that value removed is independent». The loop over LOAI_CAY puts each value-carrying line in the negative case, xet(loiNhac(dong), loai(ds)). The positive control, though, is always the fixed line xet(loiNhac("- Ghi chú: giá tốt"), loai(ds)). It is not derived from `dong`, so it is the same control repeated 4 times. The bare labels "- Loại: " and "- Hình thức: " and the line "- house" with its value removed are never checked for independence. AC-1 does this correctly with dong.replace("S10", "") on line 541. AC-2 therefore lacks a paired control per row, and the claim «cùng lời nhắc bỏ giá trị» has no measurement behind it.
  rationale: AC-2 hứa «cùng lời nhắc bỏ giá trị đó thì độc lập» nhưng đối chứng của test không lấy từ cùng dòng, nên vế này của AC-2 chưa có phép đo.

- **Shape 5 (claims to sweep a class but has only point cases): the Unicode axis in AC-4 only varies the prompt side**
  AC: AC-4
  file: `agent/tests/phieu-doc-lap.test.ts:582`
  severity: low
  source: measurement
  detail: AC-4 and the «Dạng so {… Unicode}» coverage axis claim that NFC/NFD differences still count. The test has a single Unicode case: an NFD line in the context, "- Chung Cư".normalize("NFD"), with an NFC literal value. doc-lap.ts normalizes in three places: prompt.normalize("NFC"), (dapAn.tin).normalize("NFC") and v.normalize("NFC") inside coGiaTri. Only the first has a mutation ("bỏ NFC lời nhắc") and a case. All values and TIN in the test are NFC literals. Removing v.normalize("NFC") leaves every NB13-AC-4 case green, since the value is already NFC. Removing the normalization of `tin` also leaves the unit suite green, while an NFD chữ tin in real use would then fall to khong-tach-duoc. The matrix is missing the NFD value and NFD chữ tin cells, so 2 of the 3 normalization points have no measurement.
  rationale: AC-4 nêu rõ khác dạng Unicode (NFC/NFD) vẫn tính, mà test chỉ có một ca phía lời nhắc, thiếu ca giá trị và chữ tin dạng NFD.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Phép đối chứng cấy giá trị của E8 đỏ giả khi chữ tin mang sẵn một nhãn cũ**
  Người dùng thấy gì: Lệnh đo nghiệm thu có thể báo đỏ nhầm khi một tin có sẵn chữ giống nhãn cũ. Phiếu độc lập vẫn chấm đúng, chỉ là người vận hành có thể phải xem lại một lần báo đỏ không có thật.
  Căn cứ: Hậu quả nhẹ: chỉ làm báo động giả ở bước đo, không làm lọt hay ghi sai dữ liệu, và người vận hành chạy lại hay xem tay là rõ; hiện chưa có tin nào gặp.
  file: `_acceptance/phieu-doc-lap-theo-gia-tri/probes/phu-ca.mts`
  severity: low
  Đề xuất: known-limits

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
