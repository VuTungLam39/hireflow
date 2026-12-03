# Ảnh baseline ổn định và hàng bảng gọn (02/12/2026)

## Ảnh baseline
- CR-03, CR-04 (390 px) trượt trước đó do dữ liệu máy. Dựng DB mới `hf_visual` (migration + seed + seed-tenants), BE dùng kho tệp riêng, chạy lại `visual.spec`: CR-03, CR-04 khớp baseline, không cần cập nhật.
- CR-12-platform-company trượt vì bảng "Lượt mỗi ngày" in ngày do máy chủ tính (đồng hồ trang `setFixedTime` không đổi được). Sửa `fe/e2e/visual.spec.ts`: `capture` nhận mask theo từng route, CR-12-platform-company che `getByRole('table')`. Cập nhật 2 ảnh CR-12-platform-company (1440, 390). Chạy lại 3/3 đạt.

## Hàng bảng gọn
- Đo thật: hàng gọn ở /applications, /candidates cao 41 px (không phải 36 = `h-9`) vì dòng phụ (email) làm tăng chiều cao ô.
- Sửa: `DataTable` gắn `data-density` và `group/dt` lên `<table>`; ẩn dòng phụ ở chế độ gọn (`group-data-[density=compact]/dt:hidden`) trong ApplicationsPage, CandidatesPage, JobsPage; JobsPage xếp huy hiệu trạng thái và hạn nộp trên một hàng ở chế độ gọn.
- Kết quả đo 1440: /applications 36, /candidates 36, /manage/jobs 36 với tin nháp.
- Còn lại: tin đã đăng ở /manage/jobs vẫn 43 px vì ô "Hồ sơ" (PipelineCounts) xuống dòng. Chưa sửa.

## Kiểm
`tsc -b`, lint, prettier, `check:design` đạt (đọc exit code); vitest FE 388/388; visual.spec 3/3.

## Chưa commit của chủ dự án (không đụng)
- `GLOSSARY.md`: dòng thừa `ccccc` ở đầu và định dạng lại bảng bằng prettier.
- `permissions.decorator.ts`, `company.controller.ts`: chỉ thêm dòng trống. Có vẻ là rác, đề nghị bỏ bằng `git checkout`.

## Bổ sung: ô "Hồ sơ" ở /manage/jobs (PR sau #212)
- `PipelineCounts` ở chế độ gọn xếp tổng và các số theo giai đoạn trên một hàng (`group-data-[density=compact]/dt:*`), Dashboard không bị ảnh hưởng vì không có nhóm `dt`.
- Đo 1440: phần lớn hàng 36 px. Còn hàng 40–41 px do nội dung dài: nhãn "Hết hạn nộp · đã ẩn khỏi trang" xuống 2 dòng, hoặc tiêu đề tin dài. Chưa ép một dòng vì sẽ nới cột hoặc cắt chữ.
- Kiểm: tsc, lint, check:design đạt; vitest 388/388; visual.spec 3/3.
