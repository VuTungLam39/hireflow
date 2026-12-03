# Kết quả phiên 27/11/2026 — rà tồn đọng, cập nhật graph, K-09

- Cập nhật graphify (code và tài liệu; 210 ảnh bỏ qua), xoá 54 cạnh nối nhầm `@Column`/`@Patch` giữa `be/` và `fe/`, đặt lại tên nhóm. Bản trước khi sửa: `graphify-out/backup-truoc-xoa-canh/`.
- Đóng #130, #135, #162. PR #197 (`6dd5abe`): K-03 đã kiểm production vai HR; điều kiện #191 xong.
- Phase 07: No-Go (DD-13). #189: quyết vô hiệu tài khoản demo + dọn dữ liệu khi onboard công ty thật, thực thi lúc kích hoạt.
- K-09: PR #200 (`1708410`, DD-14). Smoke production công khai đạt: 7 route × 390/768/1024/1440, h1=1, không tràn ngang, axe 0 (390/1440), cỡ chữ đúng; 401 `POST /auth/refresh` của khách ở `/privacy`, `/applications/track`. **Đính chính:** `/privacy` không phải route (trang 404); trang chính sách là `/chinh-sach-du-lieu`, chưa smoke. **Chưa smoke trang nội bộ** (Chrome chưa kết nối): `type-figure` 28 và logo `wordmark-sm` chưa kiểm trên production. File 07 còn ghi K-09 "chờ merge", sửa ở PR docs kế tiếp.
- Mở #198 (CV kẹt `PROCESSING`, nợ kỹ thuật số 1), #199 (mất cú bấm trước hydrate), #201 (theme v2 cho trang xác thực, gỡ Bricolage; không phải cách sửa K-07).
- #187: chưa setup. Phương án B (ping `/api/health` 60 phút) trừ khi Neon Usage và job cron-job.org cho thấy Neon đã thức liên tục; chờ chủ dự án cung cấp.
- Local: `dllhost` giữ cổng 5433 trên `::1`; chạy backend với `DB_HOST=127.0.0.1`.
- Smoke nội bộ vai HR (`/`, `/applications`) đạt: `type-title`/`type-figure` 28, `type-heading` 20, header bảng không đè dòng đầu. Logo 17px mobile chưa kiểm.
- Neon chạm 95,7% hạn mức (reset 1/12). Nguyên nhân: ping 10 phút, tab đăng nhập để mở, và health check Render chạm DB mỗi 5 giây. Đã tắt job cron-job.org và **Suspend** `hireflow-api`; Neon đã `Idle`. **Phải Resume trước demo 30/11.**
- Local: DB chỉ nối được qua `127.0.0.1`; `be/.env` đang để `localhost` (lỗi `ECONNRESET`).

## Diễn tập demo ở local (27/11, chiều)

Demo thứ Hai chạy trên **production**. Đã sửa `be/.env` (`DB_HOST`, `REDIS_HOST` = `127.0.0.1`, `EMAIL_PROVIDER=mailpit`); chạy trên database riêng `hireflow_demo`, không đụng `ncc_intern`.

**Lỗi app**
- Hộp xác nhận và hộp thoại mở từ trong popup chi tiết không thấy, không bấm được (`AlertDialog`/`Dialog` của Radix portal ra ngoài `<dialog>` mở bằng `showModal()`): đăng tin, đóng tin, đặt lịch, phiếu đánh giá, nhập nội dung CV, ẩn danh. Đường vòng: menu `⋯` của dòng (đăng tin), nút **Mở bàn duyệt CV** / **Mở chi tiết** (còn lại).
- `Ctrl K`: kết quả không được chọn sẵn, phải bấm ↓ rồi Enter.
- Hỏi kho CV đôi lúc hiện dấu `**` thô.

**Kịch bản lệch giao diện:** không còn "Về công ty"; cờ "Có căn cứ bị loại"; trọng số là ô chọn; hàng loạt "Chuyển sang Sàng lọc"; dòng hồ sơ mở panel có "Mở chi tiết"; "Tạo Offer nháp", Hạn trả lời trước Ngày bắt đầu; "Duyệt Offer"; "Trả lại để sửa"; phiếu có "Đề xuất tuyển"; đặt lịch ngày mai 10:00 trùng seed (dùng 14:00); CV Trương Minh Hiếu 86 điểm (kịch bản ghi 100). Model AI chính trả `UNAVAILABLE` khi stream, chuyển sang dự phòng sau ~15 s.

## Sửa lỗi hộp thoại (nhánh `fix/overlay-trong-detail-dialog`, chưa commit)

- DD-15: lớp nổi trong `DetailDialog` portal vào chính `<dialog>`. Test `fe/e2e/overlays.spec.ts` trượt 4/4 trước, đạt 4/4 sau; format, lint, typecheck, test 373/373, check:design/terms/tokens, build, check:bundle đạt. Sửa thêm `Ctrl K`: Enter mở ngay kết quả đầu, mở được trên popup. Chưa merge, chưa lên production.

## Diễn tập MVP 3 và cập nhật kịch bản (local, DB `hireflow_demo` seed lại)

- PR #202 đã merge (`418e2c5`) khi Render còn tạm dừng: Vercel deploy xong nhưng `/jobs` không có HTML dựng sẵn. Cần Resume Render rồi Redeploy Vercel và smoke.
- MVP 3 đạt: tìm kiếm `/jobs`, trang công ty, đăng ký → email → xác minh, tạo và đăng tin, duyệt công ty + email, cách ly dữ liệu, hết hạn mức. Bước 5.13–5.16 đạt (HTML dựng sẵn kiểm bằng build local).
- Chưa kiểm: tin có ẩn trước khi công ty được duyệt không; dữ liệu và email trên production.
- Quan sát: email xác minh đầu tiên tới sau khoảng 3 phút (4 lần hết giờ khi gọi Mailpit), không tái hiện lại.
- Kịch bản demo đã sửa theo giao diện, thêm mục 3A cho production; bản cũ: `docs/HireFlow — Kịch bản demo hệ thống (bản trước 27-11).md`.
