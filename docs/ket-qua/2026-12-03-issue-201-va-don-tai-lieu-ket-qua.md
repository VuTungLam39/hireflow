# Kết quả phiên 03/12/2026: chốt #201 và dọn tài liệu

## #201: theme v2 cho trang xác thực, gỡ Bricolage
- Phần chính đã vào `main` qua #208 (UI-05). Lần này sửa chú thích Bricolage còn sót ở `fe/src/index.css`.
- Màn chờ khởi động (`PageLoader`) và trang lỗi gốc (`ErrorPage`) chưa đặt theme, còn dùng màu cũ: đã gọi `useDocumentTheme('v2')`.
- `grep -ri bricolage fe/index.html fe/src fe/dist`: không còn kết quả.
- Smoke `/login`, `/forgot-password`, `/reset-password` (không và có token) ở 1440 và 390: `data-theme=v2`, chữ Be Vietnam Pro, không tràn ngang, axe 0 vi phạm, không có request tới Google Fonts. Đăng nhập được. Trang lỗi (giả lập 503) có `data-theme=v2`. Spec tạm, đã xoá sau khi chạy.
- `access.spec` vai khách đạt.
- `visual.spec`: lượt đầu 3/3 đạt (backend do Playwright tự khởi động theo `be/.env`). Lượt hai trên DB `hf_visual` với kho tệp mới, rỗng: nhóm khách và Admin công ty trượt; không nhận ảnh nào, không phân tích từng ảnh.
- FE: typecheck, build, lint, format, `check:design`, `check:terms`, `check:tokens`, `check:bundle` exit 0; vitest 84 file, 388/388.
- Chưa làm: ảnh trước/sau đính kèm PR; màn chờ khởi động chưa chụp riêng.

## Dọn tài liệu và cây làm việc
- Ghi trạng thái mới vào §10 file rà soát UI.
- Commit hai file kết quả 27/11 (tồn đọng, graphify) và 01/12.
- `2026-11-27-danh-gia-ready-to-go-ket-qua.md` **chưa commit**: repo công khai, file liệt kê điểm yếu cấu hình production. Chờ chủ dự án quyết.
- `GLOSSARY.md` (dòng `ccccc`, bảng bị định dạng hỏng) và dòng trống ở hai file BE: cất vào `git stash`, chưa xoá hẳn.
