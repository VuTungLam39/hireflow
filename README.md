# HireFlow

**Hệ thống quản lý tuyển dụng (ATS) với AI sàng lọc CV có bằng chứng.**

HR đăng tin tuyển dụng, ứng viên nộp CV, hệ thống tự đọc CV và xếp hạng ứng viên theo mô tả công việc (JD). Mỗi điểm số đi kèm **trích dẫn nguyên văn từ CV** làm bằng chứng, và code kiểm tra trích dẫn đó có thật trong CV. HR chỉnh trọng số tiêu chí thì bảng xếp hạng đổi ngay, không tốn thêm lần gọi LLM nào.

> Dự án thực tập tại NCC (10–11/2026). **MVP 1** (53/53 feature, 26/10) và **MVP 2** (demo 01/11) đã xong, kèm hai đợt mở rộng E1–E7 (04–05/11) và F1–F4 (11/11). **MVP 3 – sàn tuyển dụng nhiều công ty** (17–18/11) đã xong code, chờ phát hành lên production. **Đang chạy production (bản v2-demo, một công ty):** https://hireflow-gray-zeta.vercel.app. Xem [Trạng thái](#trạng-thái) và [Kịch bản demo](#kịch-bản-demo-15-phút).

---

## Mục lục

- [Vì sao có HireFlow](#vì-sao-có-hireflow)
- [Tính năng](#tính-năng)
- [Trạng thái](#trạng-thái)
- [Kiến trúc](#kiến-trúc)
- [Công nghệ](#công-nghệ)
- [Cấu trúc repo](#cấu-trúc-repo)
- [Chạy trên máy](#chạy-trên-máy)
- [Kịch bản demo (15 phút)](#kịch-bản-demo-15-phút)
- [Deploy](#deploy)
- [Kiểm thử và chất lượng code](#kiểm-thử-và-chất-lượng-code)
- [Xác thực và bảo mật](#xác-thực-và-bảo-mật)
- [API](#api)
- [Quy trình phát triển](#quy-trình-phát-triển)
- [Lộ trình](#lộ-trình)
- [Lỗi thường gặp](#lỗi-thường-gặp)

---

## Vì sao có HireFlow

HR thường nhận hàng trăm CV cho mỗi vị trí qua email, Zalo hay file rời rạc. Theo dõi trạng thái ứng viên khó, tìm lại hồ sơ cũ khó, sàng lọc thủ công tốn thời gian và thiếu nhất quán. Các công cụ "AI chấm CV" hiện có thường chỉ trả về một con số không giải thích được, nên HR không tin dùng.

HireFlow xử lý ba vấn đề của cách "gửi CV cho LLM rồi nhận điểm 0–100":

| Vấn đề của LLM chấm thẳng | Cách HireFlow giải quyết |
| --- | --- |
| **Hộp đen:** không giải thích được vì sao điểm là 78 | Điểm là tổng các tiêu chí khớp. Mỗi tiêu chí có đoạn trích nguyên văn từ CV |
| **AI bịa:** có thể nói ứng viên "có 3 năm React" dù CV không ghi | Code kiểm tra đoạn trích có tồn tại thật trong text CV. Không tìm thấy thì loại bằng chứng đó và gắn cờ |
| **Không ổn định, tốn tiền:** chấm lại ra điểm khác, đổi tiêu chí lại phải gọi LLM | LLM chỉ trích xuất dữ liệu một lần cho mỗi CV (cache theo hash file). Điểm tính bằng công thức, nên đổi trọng số thì xếp hạng lại ngay mà không tốn token |

**Nguyên tắc:** AI chỉ gợi ý, người quyết định. Hệ thống không tự loại ứng viên; ứng viên thiếu tiêu chí bắt buộc chỉ bị gắn cờ để HR lọc.

### Luồng sàng lọc

1. HR dán JD → LLM tách thành các tiêu chí (bắt buộc / cộng điểm, trọng số, số năm tối thiểu).
2. HR sửa danh sách tiêu chí rồi publish job.
3. Ứng viên nộp CV ở trang công khai.
4. Mỗi CV được LLM trích xuất **một lần** thành hồ sơ có cấu trúc (kỹ năng, kinh nghiệm, dự án, học vấn), mỗi mục kèm trích dẫn.
5. Code đối chiếu tiêu chí với hồ sơ, kiểm tra trích dẫn, rồi tính điểm:

   ```
   Điểm = 100 × Σ(trọng số × mức khớp) / Σ trọng số
   mức khớp = 1 (khớp, đủ số năm) | 0,5 (có kỹ năng, thiếu số năm) | 0 (không có)
   ```

---

## Tính năng

### MVP 1 (xong 26/10/2026)

- **Tuyển dụng:** CRUD phòng ban, job (DRAFT / OPEN / CLOSED), ứng viên, hồ sơ ứng tuyển (application).
- **Pipeline trạng thái:** `NEW → SCREENING → INTERVIEW → OFFER → HIRED`, có thể `REJECTED` (bắt buộc lý do) hoặc `WITHDRAWN`. Lịch sử ghi trong cùng transaction.
- **Nộp CV công khai:** PDF/DOCX tối đa 5MB, kiểm cả mime và magic bytes, chống nộp trùng, có ô đồng ý xử lý dữ liệu, giới hạn tần suất.
- **AI Screening có bằng chứng:** tách JD thành tiêu chí, trích xuất CV thành JSON có validate schema, điểm kèm trích dẫn, kiểm tra trích dẫn bằng code.
- **Xếp hạng lại tức thì:** kéo thanh trọng số, bảng xếp hạng cập nhật dưới 100ms trên trình duyệt.
- **Chat AI tìm ứng viên (RAG):** câu trả lời stream, mỗi ý có trích dẫn tới đoạn CV, lọc theo quyền người hỏi.
- **Phân quyền:** RBAC + phạm vi theo phòng ban (Hiring Manager chỉ thấy phòng mình), áp dụng cả cho RAG và link tải CV.
- **Tối ưu truy vấn:** danh sách 200.000 application, p95 dưới 300ms; báo cáo N+1 và index có số liệu trước/sau.
- **Giao diện responsive** từ 360px, kiểm cho 3 role ở 360/768/1280px.
- **Kho ứng viên, HR tải CV hộ, ẩn danh ứng viên** theo yêu cầu (Nghị định 13/2023).
- **Hàng đợi AI cho Admin:** xem hồ sơ chấm lỗi hoặc kẹt, chạy lại.

### MVP 2 (xong 01/11/2026)

Đã làm: **gợi ý ứng viên cũ khi đăng tin** (tối đa 10 người từ 50 điểm, mỗi tiêu chí kèm đoạn trích đã kiểm; mời vào tin bằng một thao tác, không gọi LLM) · mở lại hồ sơ đã kết thúc (về Sàng lọc CV, bắt buộc lý do) · nhập text CV thủ công cho CV ảnh scan · job định kỳ tự ẩn danh ứng viên hết hạn lưu CV và dọn refresh token hết hạn · **thông báo realtime (SSE)** khi CV chấm xong hoặc lỗi, chuông thông báo, thay việc hỏi lại mỗi 3 giây · **nhật ký kiểm toán** (xem CV, đổi trạng thái, ẩn danh, đổi quyền; chỉ ghi thêm) · cache Redis cho dashboard (230 ms → 10 ms) · bộ đánh giá chất lượng AI (10 CV × 2 JD) · prerender trang job công khai · cấu hình deploy (Vercel + Render + Neon + Backblaze B2) + CI.

Đã làm thêm: **phỏng vấn và phiếu đánh giá** với role Interviewer (đặt lịch, chặn trùng giờ, Interviewer chỉ thấy hồ sơ được giao và chấm độc lập không thấy điểm AI, phiếu 1–5 theo tiêu chí sửa trong 24 giờ).

### Mở rộng MVP 2 (04–05/11/2026)

**E1** tìm kiếm lai full-text không dấu + vector (gộp RRF) cho Hỏi kho CV và Kho ứng viên · **E2** tin có cấu trúc (lương, cấp bậc, hình thức, chế độ, số lượng, hạn nộp, quyền lợi) · **E3** hồ sơ công ty, trang `/careers` · **E4** SEO trang tuyển dụng (JSON-LD, sitemap) · **E5** gợi ý câu hỏi phỏng vấn theo tiêu chí và CV · **E6** xuất CSV hồ sơ theo bộ lọc, có ghi nhật ký · **E7** số liệu trang Hôm nay. Giao diện làm lại theo Design Spec v1.0 "Bàn duyệt hồ sơ".

### Mở rộng sau deploy (11/11/2026)

- **F1 Báo cáo phễu tuyển dụng:** tỉ lệ chuyển bước, số ngày trung vị ở mỗi bước, số hồ sơ rơi ở mỗi bước, chia theo nguồn hồ sơ. Ở trang Hôm nay và trong từng tin.
- **F2 Đổi trạng thái hàng loạt:** tối đa 100 hồ sơ mỗi lần, một request, kết quả theo từng hồ sơ (thành công / không đổi / lỗi); từ chối hàng loạt dùng chung một lý do, không từ chối hồ sơ ở bước Đề nghị.
- **F3 So sánh 2–3 ứng viên** cùng tin theo từng tiêu chí: mức khớp, trích dẫn, điểm phiếu phỏng vấn; cảnh báo hồ sơ chấm theo tiêu chí cũ.
- **F4 Nhân bản tin** thành bản nháp, chỉ copy tiêu chí của phiên bản mới nhất.

### MVP 3 – Sàn tuyển dụng nhiều công ty (17–18/11/2026)

HireFlow chuyển từ ATS của một công ty thành sàn cho nhiều công ty. Kế hoạch: `docs/HireFlow — Kế hoạch MVP 3 Sàn tuyển dụng nhiều công ty.md`.

- **Cách ly dữ liệu giữa các công ty:** mọi bảng gốc có `organization_id`; mọi truy vấn, cache dashboard, sự kiện realtime, Hỏi kho CV, gợi ý ứng viên và hàng đợi AI đều lọc theo công ty. Bộ test chéo công ty tự lấy mọi route có `:id` và kiểm công ty B không đọc hay sửa được dữ liệu công ty A.
- **Công ty tự đăng ký:** `/employers/register` → email xác minh (Mailjet ở production, Mailpit ở local) → đăng nhập ngay với vai Admin công ty, chuẩn bị tin trong lúc chờ duyệt.
- **Quản trị sàn** (vai `platform_admin`, không thuộc công ty nào, không xem hồ sơ ứng viên): duyệt, từ chối, khoá, mở khoá công ty (mỗi thao tác gửi email và ghi nhật ký); xem và sửa hạn mức AI; xem hàng đợi toàn hệ thống.
- **Hạn mức AI mỗi ngày theo công ty** (giờ Việt Nam): hết lượt đọc CV thì hồ sơ chờ tới 0 giờ, hết lượt hỏi thì Hỏi kho CV và các gợi ý báo 429.
- **Trang công khai của sàn:** `/jobs` lọc theo công ty và địa điểm, tìm cả trong JD; danh bạ `/companies`; trang công ty `/companies/:slug` (`/careers` chuyển hướng 301); chi tiết tin có khối công ty và "Tin khác của công ty"; chỉ công ty đã duyệt mới hiện công khai và nhận CV.

### Không nằm trong phạm vi

Tự động loại ứng viên · lương, ký offer điện tử · SSO, mobile app · tích hợp job board (LinkedIn, TopCV) · OCR CV dạng ảnh scan.

---

## Trạng thái

Cập nhật 18/11/2026. Chi tiết từng feature: tài liệu "Danh mục Feature theo Actor" (thư mục `docs/`, không đưa lên git).

| Phần | Trạng thái | Minh chứng |
| --- | --- | --- |
| Auth JWT + refresh token xoay vòng, quản lý user, phòng ban, RBAC + phạm vi phòng ban (3 role) | Xong | E2E cho từng role |
| Job + tiêu chí có phiên bản, kho ứng viên, hồ sơ, pipeline trạng thái + lịch sử, ghi chú, HR tải CV hộ, ẩn danh | Xong | E2E theo mã quy tắc BR-xx |
| Upload CV lên S3 (RustFS khi dev), presigned URL, trang nộp CV công khai | Xong | E2E giả mime, quá 5MB, nộp trùng, honeypot, 429 |
| Pipeline AI qua BullMQ: đọc CV → trích xuất (LLM) + embedding → chấm điểm có bằng chứng | Xong | [be/docs/ai-eval.md](be/docs/ai-eval.md): 90/90 ô tiêu chí đúng, 100% bằng chứng hiển thị có thật |
| Bảng xếp hạng + thanh trọng số (< 100 ms với 1.107 hồ sơ) | Xong | [fe/docs/rendering.md](fe/docs/rendering.md) mục 6 (React Profiler) |
| Chat AI (RAG) stream SSE, trích dẫn, lọc theo quyền | Xong | E2E Hiring Manager không nhận đoạn CV phòng khác |
| Tối ưu query 200k hồ sơ (p95 < 300 ms, không N+1) | Xong | [be/docs/perf-report.md](be/docs/perf-report.md) |
| Hàng đợi AI cho Admin, health check DB + Redis + storage | Xong | – |
| Rate limit theo người dùng và theo tài khoản, `npm audit` trong CI, coverage service lõi | Xong | Coverage 92,6% (mục tiêu 70%) |
| Prerender trang job công khai (SSG + hydrate), tài liệu rendering | Xong | [fe/docs/rendering.md](fe/docs/rendering.md) |
| `docker compose up` chạy toàn hệ thống, kiểm giao diện 3 role × 3 độ rộng | Xong | [fe/docs/qa-responsive.md](fe/docs/qa-responsive.md) |
| Deploy Vercel + Render + Neon + Backblaze B2 | Đang chạy production (từ 11/11) | https://hireflow-gray-zeta.vercel.app; `scripts/smoke.mjs` đạt 12/12 mục (có đăng nhập, refresh cookie, SSE) |
| Gợi ý ứng viên cũ khi đăng tin, mời vào tin (US-10) | Xong | E2E `be/test/matching.e2e-spec.ts`; tin nháp demo “Fullstack Developer (NestJS + React)” |
| Mở lại hồ sơ đã kết thúc, nhập text CV thủ công, tự ẩn danh khi hết hạn lưu, dọn token (D5) | Xong | E2E `be/test/data-lifecycle.e2e-spec.ts`, `ai-pipeline.e2e-spec.ts` (CV scan → nhập text → có điểm) |
| Cache dashboard, thông báo realtime (SSE), nhật ký kiểm toán (D6) | Xong | E2E `be/test/realtime-audit.e2e-spec.ts`; số đo cache ở [perf-report.md](be/docs/perf-report.md) mục 3.5 |
| Phỏng vấn, phiếu đánh giá, role Interviewer (D7) | Xong | E2E `be/test/interviews.e2e-spec.ts`; FE `fe/src/test/flows/interviews.test.tsx` |
| Mở rộng MVP 2 E1–E7: tìm kiếm lai, tin có cấu trúc, `/careers`, SEO, gợi ý câu hỏi phỏng vấn, xuất CSV | Xong | E2E theo từng hạng mục; số đo tìm kiếm lai ở [be/docs/ai-eval.md](be/docs/ai-eval.md) |
| Mở rộng sau deploy F1–F4: phễu, đổi trạng thái hàng loạt, so sánh ứng viên, nhân bản tin | Xong, đã kiểm trên production | E2E `funnel`, `bulk-status`, `compare`, `clone-job` (`be/test/`); số đo phễu trên 200k hồ sơ ~275 ms |
| Health check không gọi B2 cho Render (`/api/health/live`) | Xong | E2E `be/test/app.e2e-spec.ts` |
| Thử khôi phục backup Neon (point-in-time) | Đã thử 12/11 | Tạo branch từ thời điểm cũ: đủ 10 bảng, cùng migration mới nhất, số dòng khớp production. Cách làm ở [Deploy, bước 8](#8-thử-khôi-phục-backup-neon) |
| MVP 3 · P1: cách ly dữ liệu giữa các công ty | Xong (#90, #91) | E2E `be/test/cross-tenant.e2e-spec.ts` phủ mọi route có `:id`, danh sách, số đếm, xuất CSV |
| MVP 3 · P2: email outbox, công ty tự đăng ký + xác minh email, Quản trị sàn | Đã phát hành 18/11 (#92, #95) | E2E `employer-registration`, `platform`; smoke tay đăng ký → Mailpit → duyệt |
| MVP 3 · P4: hạn mức AI theo công ty | Đã phát hành 18/11 (#93, #95) | E2E `ai-quota.e2e-spec.ts` (hồ sơ vượt lượt bị hoãn tới 0 giờ, chat thứ 2 bị 429) |
| MVP 3 · P3: trang công khai của sàn | Đã phát hành 18/11 (#94, #95); smoke prod 5/5 | E2E `public-marketplace.e2e-spec.ts`; k6 API công khai và Lighthouse ở mục [Load test k6](#load-test-k6) |
| Load test k6 (DB 200k hồ sơ, 50 người dùng ảo) | Đã chạy 12/11: 0 lỗi, ~105 request/s; p95 tổng 363 ms, vượt mục tiêu 300 ms ở 3 API do payload của API xếp hạng; bỏ xếp hạng thì p95 82 ms | Mục [Load test k6](#load-test-k6); script `be/scripts/load.k6.js` |

---

## Kiến trúc

```
[React + Vite] ──HTTPS──▶ [NestJS API] ──▶ [PostgreSQL 18 + pgvector]
CSR; trang job công khai             │
prerender lúc build                  ├──▶ [Redis]        BullMQ (queue), cache dashboard, pub/sub thông báo SSE
                                     ├──▶ [RustFS / S3]  file CV
                                     └──▶ [LlmProvider]  LLM + embedding (API hoặc Ollama)
                                     ▼
                              [BullMQ workers]
                  parse-cv · extract-cv · embed-cv · score
                  match-job · maintenance (02:00 ẩn danh CV hết hạn, 02:30 dọn token)
```

**Pipeline xử lý CV (event-driven):**

```
cv.uploaded ──▶ parse-cv   trích text PDF/DOCX, chia đoạn theo phần CV
                    │
          ┌─────────┴─────────┐   (song song)
          ▼                   ▼
     extract-cv           embed-cv
     LLM → hồ sơ JSON     embedding từng đoạn
          │
          ▼
        score     đối chiếu tiêu chí, kiểm tra bằng chứng, lưu điểm
```

Chấm điểm không phụ thuộc embedding, nên embedding lỗi không chặn việc chấm. Job được đưa vào queue sau khi transaction commit, có `jobId` idempotent, retry 3 lần với backoff mũ.

**Quyết định kiến trúc chính:**

| Quyết định | Lý do |
| --- | --- |
| Modular monolith, không dùng microservice | Đủ cho một người trong 2 tháng; ranh giới module vẫn rõ để tách sau |
| PostgreSQL thay vì MySQL | pgvector + JSONB + full-text trong một DB, không cần vector DB riêng |
| Việc nặng (parse, LLM, embedding) chạy qua queue | API không bị chặn, retry được |
| LLM chỉ trích xuất một lần; điểm tính bằng công thức | Điểm ổn định, rẻ, giải thích được |
| Frontend CSR bằng Vite, không dùng Next.js; prerender riêng trang job công khai | Ứng dụng chủ yếu sau đăng nhập; chỉ 2 trang công khai cần SEO, prerender lúc build rẻ hơn đổi framework ([rendering.md](fe/docs/rendering.md)) |
| Server state (TanStack Query) tách khỏi client state (Zustand) | Tránh trùng nguồn dữ liệu, dễ cache và invalidate |

---

## Công nghệ

| Lớp | Lựa chọn |
| --- | --- |
| Backend | NestJS 12 (ESM, TypeScript strict), TypeORM, class-validator, Passport JWT, Swagger |
| Database | PostgreSQL 18 + pgvector 0.8 (image `pgvector/pgvector:0.8.7-pg18-trixie`) |
| Queue / cache | Redis + BullMQ |
| Lưu trữ file | RustFS khi dev (thay MinIO đã ngừng phát hành image), S3 tương thích khi deploy (Backblaze B2) |
| AI | Qua interface `LlmProvider`, thứ tự dự phòng cấu hình được: Gemini → Groq → Ollama (đều miễn phí); embedding Gemini hoặc Ollama bge-m3, 1024 chiều; LLM giả cho test và CI |
| Frontend | React 19, Vite 8, TypeScript 7, React Router 8, TanStack Query 5, Zustand 5, React Hook Form + Zod 4, Axios, Tailwind CSS 4 |
| Test | Vitest, Supertest, Testing Library |
| Chất lượng code | oxlint, Prettier, TypeScript strict |
| Hạ tầng | Dev: Docker Compose. Deploy: Vercel (FE), Render (API + Redis), Neon (PostgreSQL), Backblaze B2 (file CV); CI bằng GitHub Actions |

---

## Cấu trúc repo

```
hireflow/
├── be/                     # Backend NestJS – xem be/README.md
│   ├── src/
│   │   ├── config/         # Cấu hình theo nhóm + validate biến môi trường
│   │   ├── common/         # Decorator, guard, interceptor, filter, DTO dùng chung
│   │   ├── database/       # data-source, migrations, seeds
│   │   └── modules/        # auth, users, departments, jobs, candidates, applications, files, public, ai, rag, matching, maintenance, dashboard, health
│   ├── test/               # E2E test
│   ├── docs/               # perf-report.md, ai-eval.md
│   └── docker-compose.yml  # Postgres, Redis, RustFS, API, web
├── fe/                     # Frontend React + Vite – xem fe/README.md
│   ├── docs/               # rendering.md, qa-responsive.md
│   ├── scripts/            # prerender.mjs, perf/ (đo Lighthouse, Profiler), qa/
│   └── src/
│       ├── app/            # providers, layouts
│       ├── routes/         # router, guards, paths
│       ├── features/       # mỗi nghiệp vụ một module: api, hooks, components, pages, schemas
│       ├── components/     # ui (primitive), shared (composite)
│       ├── prerender/      # render trang công khai lúc build, hydrate ở client
│       ├── lib/            # api-client, query-client, errors, profiler
│       └── stores/         # Zustand store
├── docker-compose.yml      # include be/docker-compose.yml: chạy toàn hệ thống từ gốc repo
└── render.yaml             # Blueprint deploy Render
```

Frontend chia code theo tính năng và chỉ cho import một chiều giữa các tầng: `app/routes → features → components → lib`. Feature khác chỉ được import qua `index.ts`; oxlint chặn import sâu vào bên trong feature.

---

## Chạy trên máy

### Cách 1: một lệnh, chỉ cần Docker

Chạy toàn bộ hệ thống (PostgreSQL + pgvector, Redis, RustFS, API, giao diện web), không cần cài Node:

```bash
git clone https://github.com/VuTungLam39/hireflow.git
cd hireflow
docker compose up -d --build                                    # lần đầu khoảng 1–2 phút
docker compose exec api node dist/database/seeds/seed.js        # dữ liệu demo
```

Mở http://localhost:8080 và đăng nhập bằng [tài khoản demo](#4-đăng-nhập). Container API tự chạy migration khi khởi động.

- Mặc định dùng **LLM giả** (điểm và gợi ý tiêu chí có thật nhưng do code giả lập sinh ra). Muốn dùng AI thật: tạo `be/.env` từ `be/.env.example`, điền `LLM_PROVIDERS=gemini`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_MODEL_FALLBACK`, `EMBEDDING_PROVIDER=gemini` rồi `docker compose up -d api`.
- Đổi cổng bằng `WEB_PORT`, `API_HOST_PORT` (mặc định 8080 và 3000).
- Giao diện trong container là bản build chạy CSR; prerender trang công khai chỉ chạy khi build có API (xem [rendering.md](fe/docs/rendering.md)).
- Dừng: `docker compose down` (giữ dữ liệu), `docker compose down -v` (xoá cả dữ liệu).

### Cách 2: chạy để phát triển

#### Yêu cầu

- **Node.js ≥ 22**
- **Docker Desktop** cho PostgreSQL 18 + pgvector, Redis, RustFS (hoặc tự cài; PostgreSQL cần extension pgvector)
- Git

#### 1. Lấy code

```bash
git clone https://github.com/VuTungLam39/hireflow.git
cd hireflow
```

#### 2. Backend

```bash
cd be
npm ci
cp .env.example .env        # đặt DB_PORT=5433 nếu dùng infra:up; đổi JWT_ACCESS_SECRET (≥ 32 ký tự); AI thật thì điền khoá Gemini/Groq
npm run infra:up            # PostgreSQL (cổng 5433), Redis, RustFS bằng Docker
npm run migration:run       # tạo bảng
npm run seed                # dữ liệu demo: phòng ban, user 3 role, job, hồ sơ có CV thật
npm run start:dev           # http://localhost:3000
```

Tạo JWT secret ngẫu nhiên:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

#### 3. Frontend

Mở terminal khác:

```bash
cd fe
npm ci
cp .env.example .env
npm run dev                 # http://localhost:5173
```

Khi chạy dev, mọi request tới `/api/...` được Vite chuyển tiếp sang backend, nên không phải cấu hình CORS và cookie đăng nhập hoạt động như cùng một trang.

#### 4. Đăng nhập

Mở http://localhost:5173 (cách 2) hoặc http://localhost:8080 (cách 1). Mọi tài khoản seed có mật khẩu `Admin@123` (đổi bằng `SEED_ADMIN_PASSWORD`):

| Role | Email | Thấy gì |
| --- | --- | --- |
| Admin | `admin@example.com` | Toàn hệ thống, quản lý user, phòng ban, hàng đợi AI |
| HR | `hr@hireflow.dev` | Mọi job, hồ sơ, ứng viên; đổi trạng thái, chấm lại |
| Hiring Manager | `hm.eng@hireflow.dev` | Chỉ phòng "Phát triển phần mềm"; duyệt hoặc từ chối ở bước OFFER |
| Người phỏng vấn | `interviewer@hireflow.dev` | Chỉ hồ sơ có buổi phỏng vấn được giao; không thấy điểm AI; gửi phiếu đánh giá |
| Quản trị sàn (MVP 3) | `platform@example.com` | Chỉ màn Công ty trên sàn và Hàng đợi hệ thống; không thấy dữ liệu tuyển dụng của công ty nào |
| Admin công ty demo khác | `admin@vi-may.example`, `admin@cho-lanh.example` | Dữ liệu của Ví Mây / Chợ Lành (dữ liệu giả); dùng để thử cách ly giữa các công ty. Mỗi công ty có thêm `hr@`, `hm@`, `interviewer@` cùng tên miền |

Email (xác minh khi đăng ký công ty, báo duyệt hoặc khoá) đi vào Mailpit: xem ở http://localhost:8025 (`npm run infra:up` đã bật Mailpit, đặt `EMAIL_PROVIDER=mailpit` trong `be/.env`).

**Không dùng các tài khoản này ở môi trường thật.**

#### Địa chỉ hữu ích

| Địa chỉ | Nội dung |
| --- | --- |
| http://localhost:5173 | Giao diện web (cách 2) |
| http://localhost:8080 | Giao diện web (cách 1, Nginx chuyển `/api` sang API) |
| http://localhost:3000/api/v1 | REST API |
| http://localhost:3000/api/docs | Swagger (tắt ở production) |
| http://localhost:3000/api/health | Health check: DB, Redis, kho file |
| http://localhost:8025 | Mailpit: hộp thư giả xem email hệ thống gửi (MVP 3) |

---

## Kịch bản demo (15 phút)

Theo Kickoff 22.2. Chuẩn bị: hệ thống chạy với AI thật (Gemini) để bước 1 và 6 có kết quả có nghĩa; mở sẵn 2 cửa sổ trình duyệt (một cửa sổ ẩn danh cho Hiring Manager).

| # | Phút | Người dùng | Thao tác | Điểm cần chỉ ra |
| --- | --- | --- | --- | --- |
| 1 | 0–2 | HR `hr@hireflow.dev` | Tin tuyển dụng → Tạo job → dán JD → Lưu → "AI gợi ý từ JD" → sửa một tiêu chí → Lưu tiêu chí → Đăng tin | AI chỉ gợi ý (BR-JOB-05), HR quyết định; job hiện ngay ở `/jobs` |
| 2 | 2–4 | Ứng viên (không đăng nhập) | Mở `/jobs` → chọn job vừa đăng → nộp CV (PDF/DOCX) | Trang công khai không lộ trọng số, từ khoá; sau khi nộp không lộ điểm (BR-APP-07) |
| 3 | 4–6 | HR | Bảng hồ sơ → mở hồ sơ vừa nộp: trạng thái AI từ "Chờ xử lý" sang "Đang chấm" rồi có điểm | Pipeline BullMQ: đọc CV → trích xuất + embedding → chấm điểm; mỗi tiêu chí có trích dẫn, bấm vào để xem đúng đoạn trong CV |
| 4 | 6–7 | HR | Mở hồ sơ **Lê Văn Thắng** (job Senior Java Developer) | Một bằng chứng bị loại vì không có trong CV, cờ "Có bằng chứng bị loại" (BR-AI-03); xem thêm `be/docs/ai-eval.md` |
| 5 | 7–9 | HR | Tin tuyển dụng → Xếp hạng của "Backend Developer (NestJS)" → kéo thanh trọng số | Xếp hạng đổi ngay, không gọi LLM; số liệu Profiler ở [rendering.md](fe/docs/rendering.md) mục 6 |
| 6 | 9–11 | HR | Bảng hồ sơ: lọc theo trạng thái, khoảng điểm, cờ "thiếu tiêu chí bắt buộc", sắp xếp, phân trang | Bộ lọc nằm trên URL; số liệu 200k hồ sơ ở [perf-report.md](be/docs/perf-report.md) (số query không đổi theo số dòng, p95 < 300 ms) |
| 7 | 11–12 | HR | Trợ lý AI → hỏi "Ai từng làm với Kafka hoặc microservices?" | Trả lời stream, mỗi ý có trích dẫn mở đúng đoạn CV; thiếu dữ liệu thì nói không đủ thông tin |
| 8 | 12–14 | Hiring Manager `hm.eng@hireflow.dev` | Dashboard, Bảng hồ sơ chỉ thấy phòng "Phát triển phần mềm"; hỏi lại câu ở bước 7; mở hồ sơ **Phạm Quang Huy** (OFFER) → Duyệt nhận việc | Phạm vi phòng ban áp dụng cả cho chat AI (BR-ACC-07); HR không tự chuyển HIRED (BR-STS-04) |
| 9 | 14–15 | – | Mở `/jobs` với "View source" (hoặc tắt JavaScript) | HTML đã có nội dung nhờ prerender; trang nội bộ là CSR – lý do ở [rendering.md](fe/docs/rendering.md) |

Dự phòng khi không có mạng hoặc hết hạn mức AI: đặt `LLM_PROVIDERS=fake` để bước 1, 3 vẫn chạy (kết quả giả lập); bước 4, 5, 6, 8, 9 dùng dữ liệu seed nên không phụ thuộc AI.

---

## Deploy

Frontend chạy trên **Vercel**, API và worker chạy trên **Render**. Tất cả đều dùng gói miễn phí.

**Production:** https://hireflow-gray-zeta.vercel.app (API gốc: `https://hireflow-api-z99n.onrender.com`, chỉ gọi qua `/api` của Vercel).

```
Trình duyệt ──► Vercel (hireflow-gray-zeta.vercel.app)
                 ├─ /*      → file tĩnh của fe/dist
                 └─ /api/*  → chuyển tiếp sang Render ──► hireflow-api (NestJS + 4 worker BullMQ)
                                                           ├─ Neon            PostgreSQL + pgvector
                                                           ├─ Render Key Value Redis cho BullMQ
                                                           ├─ Backblaze B2    file CV (S3)
                                                           └─ Gemini          LLM (chính → lite) + embedding
```

FE và API dùng chung domain Vercel, vì cookie refresh token đặt `SameSite=Strict`. Gọi thẳng `*.onrender.com` từ trình duyệt thì sẽ không đăng nhập lại được sau khi tải lại trang.

Các file cấu hình: [`render.yaml`](render.yaml) (Blueprint của Render) và [`fe/vercel.json`](fe/vercel.json) (rewrite `/api` và fallback SPA).

### Giới hạn gói miễn phí

| Dịch vụ | Giới hạn | Ảnh hưởng |
| --- | --- | --- |
| Render web (free) | 512 MB RAM, 0,1 CPU. Ngủ sau 15 phút không có request, mở lại mất khoảng 1 phút | Lúc ngủ, worker cũng dừng: CV vừa nộp chỉ được xử lý khi API thức dậy. Xem bước 7 |
| Render Key Value (free) | 25 MB, **không lưu xuống đĩa** | Redis khởi động lại thì job đang chờ trong hàng đợi bị mất |
| Neon (free) | 0,5 GB, tự tạm dừng khi không dùng | Truy vấn đầu tiên sau khi tạm dừng chậm hơn một chút |
| Backblaze B2 | 10 GB, tải xuống miễn phí tới 3 lần dung lượng lưu; **hạn mức giao dịch mỗi ngày** (reset 07:00 giờ VN) | Server ở Mỹ hoặc châu Âu, mỗi lần đọc/ghi file chậm thêm khoảng 0,2 giây. Vượt hạn mức thì B2 từ chối mọi request: vì vậy Render kiểm `/api/health/live` (không gọi B2), còn `/api/health` giữ kết quả kho file 5 phút |
| Vercel (Hobby) | Chỉ dùng cho mục đích phi thương mại | Đủ cho demo và thực tập |

### 1. Neon (database)

1. Tạo project ở https://console.neon.tech, chọn region **AWS Asia Pacific (Singapore)** cho gần Render.
2. Tạo database `hireflow`.
3. Bấm **Connect**, **tắt Connection pooling** rồi copy chuỗi kết nối. Chuỗi đúng không có `-pooler` trong host. Migration của TypeORM cần kết nối trực tiếp. Chuỗi có dạng:
   ```
   postgresql://<user>:<password>@ep-xxx.ap-southeast-1.aws.neon.tech/hireflow?sslmode=require
   ```
4. Không cần bật extension bằng tay: migration tự chạy `CREATE EXTENSION` cho `vector`, `pg_trgm`, `unaccent`, và Neon hỗ trợ cả ba.

### 2. Backblaze B2 (file CV)

1. Đăng ký ở https://www.backblaze.com/sign-up/cloud-storage. Region (US West hoặc EU Central) gắn với tài khoản và không đổi được về sau.
2. **Buckets → Create a Bucket**: đặt tên riêng (tên bucket B2 là duy nhất trên toàn hệ thống, ví dụ `hireflow-cv-<tên bạn>`), chọn **Private**. **Không** để Public, vì API trả file qua presigned URL. Phải tạo bucket trước: key ở bước 3 chỉ có quyền trong bucket nên API không tự tạo được.
3. **Application Keys → Add a New Application Key**: chỉ cho bucket vừa tạo, quyền **Read and Write**. Key chỉ hiện một lần.
4. Ghi lại:

   | Giá trị | Lấy ở đâu |
   | --- | --- |
   | `S3_ENDPOINT` | Mục **Endpoint** trên trang bucket, thêm `https://`, ví dụ `https://s3.us-west-004.backblazeb2.com` |
   | `S3_REGION` | Phần giữa của endpoint, ví dụ `us-west-004` |
   | `S3_BUCKET` | Tên bucket |
   | `S3_ACCESS_KEY`, `S3_SECRET_KEY` | **keyID** và **applicationKey** |

   B2 cần địa chỉ dạng path-style, đã đặt sẵn `S3_FORCE_PATH_STYLE=true` trong `render.yaml`. Code đã tắt checksum mặc định của AWS SDK (`requestChecksumCalculation: 'WHEN_REQUIRED'`) nên không cần chỉnh gì thêm.

### 3. Render (API + Redis)

1. Ở https://dashboard.render.com, chọn **New → Blueprint** rồi chọn repo này. Render đọc `render.yaml` và tạo 2 dịch vụ: `hireflow-api` (Docker, region Singapore) và `hireflow-redis`.
2. Điền các biến Render hỏi (những biến `sync: false`):

   | Biến | Giá trị |
   | --- | --- |
   | `DATABASE_URL` | Chuỗi kết nối Neon ở bước 1 |
   | `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` | Bước 2 |
   | `GEMINI_API_KEY`, `GEMINI_MODEL` | Key ở https://aistudio.google.com. `LLM_PROVIDERS=gemini`, model dự phòng `GEMINI_MODEL_FALLBACK` đã khai báo trong `render.yaml`. Groq không dùng trên production: đã tắt `llama-3.3-70b-versatile` (16/08/2026) và trả 403 "Access denied" khi gọi từ mạng dev ở Việt Nam (thử 16/11/2026); muốn bật lại thì thêm `groq` vào `LLM_PROVIDERS` cùng `GROQ_API_KEY`, `GROQ_MODEL` |
   | `AI_LLM_PER_MINUTE` | Số CV tối đa được trích xuất bằng LLM mỗi phút, tính cho cả hệ thống (mặc định và trong `render.yaml`: 10, giữ hạn mức Gemini miễn phí). CV vượt mức chờ sang phút sau với trạng thái "Đang xử lý": 30 CV nộp cùng phút thì CV cuối chờ khoảng 3 phút. Tăng giá trị khi đổi sang gói trả phí hoặc có đợt nộp lớn, sửa ở Render rồi khởi động lại dịch vụ |
   | `CORS_ORIGINS` | **Bắt buộc** (thiếu thì API không khởi động): domain Vercel dự kiến, ví dụ `https://hireflow.vercel.app`; nhiều domain ngăn cách bằng dấu phẩy |

   Các biến còn lại đã có sẵn trong `render.yaml`. `JWT_ACCESS_SECRET` do Render tự sinh, còn `REDIS_URL` lấy từ `hireflow-redis` qua mạng nội bộ.
3. Mỗi lần khởi động, container chạy `typeorm migration:run` rồi mới bật server (xem `be/Dockerfile`).
4. Mở `https://hireflow-api-z99n.onrender.com/api/health`. Ba mục `database`, `redis`, `storage` đều phải là `up`.

> Nếu tên `hireflow-api` đã có người dùng, Render sẽ thêm hậu tố vào URL. Khi đó sửa `destination` trong `fe/vercel.json` cho khớp.

### 4. Tạo dữ liệu ban đầu (seed)

Gói free của Render không có shell, nên chạy seed từ máy mình, trỏ thẳng vào Neon và B2. Biến đặt trong shell được ưu tiên hơn `be/.env`. Chạy trong một cửa sổ PowerShell riêng rồi đóng lại, để key không nằm trong lịch sử của công cụ khác.

```powershell
cd be
$env:DATABASE_URL = "postgresql://...neon.tech/hireflow?sslmode=require"
$env:DB_SSL = "true"
$env:STORAGE_DRIVER = "s3"
$env:S3_ENDPOINT = "https://s3.<region>.backblazeb2.com"
$env:S3_REGION = "<region>"
$env:S3_BUCKET = "<tên bucket>"
$env:S3_FORCE_PATH_STYLE = "true"
$env:S3_ACCESS_KEY = "..."
$env:S3_SECRET_KEY = "..."
$env:SEED_ADMIN_PASSWORD = "<mật khẩu mạnh>"
npm run seed
```

**Quản trị sàn (MVP 3):** chỉ tạo bằng script, không có màn tạo. Chạy cùng cửa sổ trên (dùng lại `SEED_ADMIN_PASSWORD`; tài khoản đã có thì giữ nguyên mật khẩu):

```powershell
$env:PLATFORM_ADMIN_EMAIL = "<email quản trị sàn>"
npm run seed:platform-admin
```

**Hai công ty demo (MVP 3):** `npm run seed` không chạy được trên DB đã có dữ liệu (bắt buộc `--reset`), nên dùng script chỉ thêm: tạo Ví Mây và Chợ Lành (dữ liệu giả, mỗi công ty có logo, 2 tin, tài khoản `admin@`, `hr@`, `hm@`, `interviewer@` theo tên miền `.example`, mật khẩu `SEED_ADMIN_PASSWORD`). Đã có thì bỏ qua, không xoá gì. Cùng cửa sổ trên (cần biến `S3_*` để đưa logo lên B2):

```powershell
npm run seed:tenants
```

**Email (MVP 3):** Render free chặn cổng SMTP (25/465/587) từ 26/09/2025, nên email gửi qua API HTTPS của Mailjet (gói free 200 email/ngày, 6.000/tháng). Tạo tài khoản Mailjet → *Senders & Domains* → thêm địa chỉ gửi và bấm link xác minh → *API keys* lấy key và secret → điền `MAILJET_API_KEY`, `MAILJET_SECRET_KEY`, `EMAIL_FROM` trên Render. Gửi từ địa chỉ Gmail qua dịch vụ trung gian dễ vào Spam; khi có tên miền riêng thì xác minh tên miền trên Mailjet.

Không dùng `--reset` trên database thật. Seed tự chặn khi DB đích không phải local: bắt buộc `SEED_ADMIN_PASSWORD` mạnh (từ 12 ký tự, có chữ và số, khác `Admin@123`), và `--reset` phải kèm `--allow-remote-reset`. URL deploy là công khai, nên mật khẩu mặc định ở README không được dùng trên đó.

### 5. Vercel (frontend)

1. Ở https://vercel.com/new, import repo và đặt **Root Directory = `fe`**. Vercel tự nhận Vite; build command và output đã khai báo trong `fe/vercel.json`.
2. Đặt biến môi trường `PRERENDER_API_URL=https://hireflow-api-z99n.onrender.com/api/v1` để build dựng sẵn trang job công khai (F-PUB-04, xem [rendering.md](fe/docs/rendering.md)). Không đặt thì trang công khai chạy CSR như các trang khác. `VITE_API_URL` để mặc định `/api/v1`, Vercel chuyển tiếp `/api/*` sang Render.
3. Deploy xong, nếu domain Vercel khác giá trị đã điền thì sửa `CORS_ORIGINS` trên Render cho khớp.
4. Tạo Deploy Hook để trang công khai được build lại khi HR đăng, đóng hoặc sửa job: Vercel → Project Settings → Git → **Deploy Hooks** → tạo hook cho nhánh `main` → copy URL vào biến `PRERENDER_DEPLOY_HOOK_URL` của `hireflow-api` trên Render. Các thay đổi trong 30 giây được gộp thành một lần build.
5. Mở domain Vercel và đăng nhập bằng tài khoản seed. Tải lại trang (F5) để kiểm tra phiên đăng nhập vẫn còn. Mở `/jobs` → View source để thấy HTML đã có danh sách job.

### 6. Kiểm tra `TRUST_PROXY`

Rate limit dựa vào IP người dùng (`req.ip`). Đo trên production ngày 12/11/2026, `X-Forwarded-For` có 4 địa chỉ: IP người dùng, IP của Vercel, IP Cloudflare (lớp ngoài của Render) và IP bộ cân bằng tải nội bộ của Render. Vì vậy `render.yaml` đặt `TRUST_PROXY=4`. Giá trị cũ `2` làm `req.ip` thành IP Cloudflare, nên mọi người dùng chung một giới hạn tần suất. Kiểm tra lại như sau:

1. Trên Render, đặt `DEBUG_CLIENT_IP=true` (service tự deploy lại).
2. Mở `https://<domain-vercel>/api/health/ip` và so `ip` với IP thật của bạn (xem ở https://api.ipify.org).
3. Nếu khác, nhìn mảng `ips` (danh sách IP từ người dùng đến Render), tăng hoặc giảm `TRUST_PROXY` cho tới khi `ip` đúng.
4. Đặt lại `DEBUG_CLIENT_IP=false`. Khi tắt, route trả 404.

### Kiểm tra sau mỗi lần deploy

```powershell
cd be
$env:SMOKE_EMAIL = "hr@hireflow.dev"; $env:SMOKE_PASSWORD = "<mật khẩu đã seed>"
node scripts/smoke.mjs https://<domain-vercel>
```

Script chờ API thức dậy (tối đa 3 phút) rồi kiểm: `/api/health` có database, redis, storage đều `up`; SPA fallback; `/jobs` đã prerender; asset cache lâu; header bảo mật; 401 có mã lỗi; CORS không mở cho domain lạ; Swagger và `/health/ip` tắt; đăng nhập đặt cookie `Secure` + `SameSite=Strict`; refresh qua cookie; stream SSE đi qua rewrite của Vercel. Lỗi nào thì in lý do và thoát mã 1.

Nếu `/api/health` trả HTML hoặc không phản hồi: URL Render thật khác `hireflow-api.onrender.com` (tên đã có người dùng thì Render thêm hậu tố). Sửa `destination` trong `fe/vercel.json` rồi deploy lại Vercel.

### 7. Giữ API không ngủ (tuỳ chọn)

Tạo một job miễn phí ở https://cron-job.org gọi `https://<domain-vercel>/api/health/live` mỗi 10 phút. Dùng `/live` chứ không dùng `/api/health`, vì `/live` không gọi B2 nên không tốn hạn mức giao dịch. Render free có 750 giờ mỗi tháng, đủ cho một service chạy cả tháng. Nếu có ngân sách, nâng `hireflow-api` lên gói Starter (7$/tháng) để bỏ hẳn chế độ ngủ.

### 8. Thử khôi phục backup Neon

Neon giữ lịch sử thay đổi trong một khoảng thời gian (gói free ngắn, xem trên giao diện), nên khôi phục là tạo **branch mới** từ thời điểm cũ, không ghi đè production. Không dùng nút Restore trên branch production.

1. Neon → **Branches** → **New branch**: parent là branch production, chọn **Specific date and time**, đặt tên `restore-test`.
2. **Connect** → branch `restore-test`, tắt Connection pooling, copy chuỗi kết nối (host `ep-...` phải khác production).
3. So số dòng các bảng chính và migration mới nhất giữa branch mới và production (chỉ đọc, trong transaction `READ ONLY`).
4. Kiểm xong thì xoá branch `restore-test`.

Đã thử ngày 12/11/2026: đủ 10 bảng, migration mới nhất `AddHistoryPrevStageSeconds1792600000021`, số dòng khớp production.

### Deploy tự động

- **Render:** deploy lại `hireflow-api` mỗi khi có commit mới trên `main` (`autoDeployTrigger: commit`, `rootDir: be`, nên chỉ sửa trong `be/` mới deploy lại).
- **Vercel:** deploy production từ `main`, mỗi PR có một preview riêng. Preview cũng gọi API production qua rewrite.

### Biến môi trường theo dịch vụ

| Nơi đặt | Biến |
| --- | --- |
| Render `hireflow-api` | `NODE_ENV`, `CORS_ORIGINS`, `TRUST_PROXY`, `DEBUG_CLIENT_IP`, `DATABASE_URL`, `DB_SSL`, `REDIS_URL`, `JWT_*`, `STORAGE_DRIVER`, `S3_*`, `LLM_PROVIDERS`, `GEMINI_*`, `AI_LLM_PER_MINUTE`, `EMBEDDING_*`, `CV_RETENTION_MONTHS`, `PRERENDER_DEPLOY_HOOK_URL`; MVP 3: `EMAIL_PROVIDER=mailjet`, `MAILJET_API_KEY`, `MAILJET_SECRET_KEY`, `EMAIL_FROM` (địa chỉ gửi đã xác minh trên Mailjet), `EMAIL_FROM_NAME`, `APP_PUBLIC_URL` (bắt buộc ở production, dùng dựng link trong email) |
| Render `hireflow-redis` | Không có. `maxmemoryPolicy: noeviction` để BullMQ không bị mất key |
| Vercel | `PRERENDER_API_URL` (tuỳ chọn, nên đặt). URL API cho rewrite nằm trong `fe/vercel.json` |
| Máy local khi seed | Xem bước 4 |

---

## Kiểm thử và chất lượng code

Chạy trong từng thư mục `be/` và `fe/`:

| Lệnh | Mô tả |
| --- | --- |
| `npm run lint` | oxlint |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm test` | Unit test (Vitest) |
| `npm run format:check` / `npm run format` | Kiểm tra / tự sửa format (Prettier) |
| `npm run test:e2e` | **Chỉ backend:** E2E trên DB `hireflow_test` (tự tạo và migrate), không đụng DB dev trong `be/.env` |
| `npm run build` | Build bản production |

Trước khi mở PR, cả bốn lệnh `lint`, `typecheck`, `test`, `build` phải chạy được ở cả hai thư mục.

**Kết quả hiện tại (27/10/2026):**

- Backend: 317 unit test, 218 E2E (PostgreSQL + pgvector, Redis thật); coverage service lõi 92,7% (mục tiêu 70%, CI báo lỗi nếu tụt dưới).
- Frontend: 99 test, gồm test hydrate trang dựng sẵn và virtualization bảng xếp hạng; contract test FE ↔ BE.
- E2E phân quyền cho từng role, gồm cả chat RAG và link tải CV; tên test bắt đầu bằng mã quy tắc (ví dụ `BR-STS-02: …`).
- Ca bắt buộc: sai quyền / sai phạm vi, chuyển trạng thái sai luồng, upload giả mime, nộp trùng, LLM trả sai schema, bằng chứng bịa bị loại, job queue lỗi và retry.
- CI dùng LLM giả để test không tốn tiền; `npm audit` chặn lỗ hổng mức high.

**Báo cáo đo đạc:**

| Báo cáo | Nội dung |
| --- | --- |
| [be/docs/perf-report.md](be/docs/perf-report.md) | Tối ưu query trên 200k hồ sơ: N+1, index, phân trang cursor, số liệu trước/sau |
| [be/docs/ai-eval.md](be/docs/ai-eval.md) | Chất lượng AI: 10 CV × 2 JD có đáp án, tỉ lệ tiêu chí đúng, bằng chứng có thật, token; thời gian từ lúc nộp CV đến khi có điểm (G2, p95 10–31 s) |
| [fe/docs/rendering.md](fe/docs/rendering.md) | CSR/SSR/SSG/ISR, prerender, Lighthouse, waterfall loader, React Profiler bảng xếp hạng |
| [fe/docs/qa-responsive.md](fe/docs/qa-responsive.md) | Kiểm giao diện 3 role × 360/768/1280px trên hệ thống chạy bằng compose |

### Load test k6

`be/scripts/load.k6.js` mô phỏng HR làm việc: mỗi vòng gọi 7 API đọc (danh sách hồ sơ, danh sách lọc theo tin + trạng thái + điểm, tin, xếp hạng, kho ứng viên, dashboard, phễu) rồi nghỉ 1 giây; tải tăng 0 → 20 → 50 người dùng ảo trong 2 phút. Ngưỡng đạt: p95 < 300 ms mỗi API, lỗi < 1%.

```bash
# API trỏ vào DB perf (xem perf-report), tắt rate limit vì đây là đo sức chịu tải
PORT=3001 DB_DATABASE=ncc_intern_perf THROTTLE_LIMIT=1000000 LLM_PROVIDERS=fake node dist/main.js
BASE_URL=http://localhost:3001 K6_EMAIL=admin@perf.local K6_PASSWORD=<mật khẩu seed perf> k6 run scripts/load.k6.js
```

Kết quả 12/11/2026 (k6, API và PostgreSQL chạy chung một laptop; 2 lượt cho số gần như nhau): 12.728 request, **0 lỗi**, ~105 request/s.

| API | p95 | Đạt |
| --- | ---: | --- |
| Phễu `/dashboard/funnel` (cache 5 phút) | 110 ms | ✔ |
| Dashboard `/dashboard/summary` (cache) | 150 ms | ✔ |
| Hồ sơ lọc theo tin + trạng thái + điểm | 207 ms | ✔ |
| Danh sách tin | 231 ms | ✔ |
| Danh sách hồ sơ không lọc (phân trang offset) | 430 ms | ✘ |
| Xếp hạng một tin (~1.000 hồ sơ mỗi tin) | 429 ms | ✘ |
| Kho ứng viên (đếm hồ sơ mỗi ứng viên) | 444 ms | ✘ |

**Nguyên nhân: API xếp hạng.** Đo từng request một (perf-report) cả ba đều đạt: kho ứng viên 15 ms, xếp hạng 158 ms (phần lớn là dựng JSON `score_breakdown` của ~1.050 hồ sơ, query chỉ 8 ms). Dưới tải, xếp hạng trả payload lớn (cả lượt nhận ~758 MB) và việc dựng JSON chạy trên luồng chính của Node, nên mọi request khác phải chờ. Chạy lại bỏ xếp hạng (`SKIP=ranking`) xác nhận điều này: 15.842 request, 0 lỗi, ~131 request/s, **p95 tổng 82 ms**, mọi API dưới 100 ms (danh sách hồ sơ 430 → 91 ms, kho ứng viên 444 → 97 ms).

**API công khai của sàn (MVP 3, đo 18/11/2026).** `be/scripts/public.k6.js` mô phỏng khách xem việc làm, cùng tải 0 → 20 → 50 người dùng ảo trong 2 phút, trên DB perf (180 tin đang mở): danh sách tin, tìm trong JD (`postgresql`, 15 kết quả), lọc công ty + địa điểm, chi tiết tin (kèm khối công ty và "tin khác"), danh bạ công ty.

```bash
PORT=3001 DB_DATABASE=ncc_intern_perf THROTTLE_LIMIT=1000000 LLM_PROVIDERS=fake node dist/main.js
BASE_URL=http://localhost:3001 k6 run scripts/public.k6.js
```

Bốn lượt, mọi lượt **0 lỗi** (~80–110 request/s). p95 tổng: 129 ms, 388 ms, 222 ms, 122 ms; 3/4 lượt đạt p95 < 300 ms ở cả 5 API. Lượt chậm thì chậm đều ở mọi API, kể cả danh bạ (truy vấn rẻ nhất), nên nguyên nhân là laptop đang bận (API, PostgreSQL, k6 chạy chung máy) chứ không riêng truy vấn nào. API nặng nhất là chi tiết tin (p95 139–461 ms) vì thêm 2 truy vấn (khối công ty, tin khác). Tìm trong JD dùng `LIKE` không có index, ở 180 tin vẫn dưới 400 ms; khi số tin lên hàng chục nghìn thì cần index trigram.

**Lighthouse trang công khai (MVP 3, PageSpeed Insights mobile trên prod 18/11/2026).** Performance / Hỗ trợ tiếp cận / Phương pháp hay / SEO: `/jobs` 100/100/100/100, `/jobs/:id` 98/100/96/100, `/companies` 100/100/100/100, `/companies/hireflow-demo` 84/100/100/100, `/chinh-sach-du-lieu` 97/100/100/66. Số đo trên laptop cùng ngày (65–75) bị máy làm nhiễu nên bỏ. Sau #98 (đo lại PSI trên prod 18/11): `/chinh-sach-du-lieu` SEO **100** (`robots.txt` thêm `Allow: /chinh-sach-du-lieu`). Ảnh công khai nay được Vercel cache (`/api/v1/public/media/*`, lần đầu MISS 1,2–1,6 s, sau đó HIT ~0,14 s; API khác vẫn không cache), thời gian tải ảnh bìa trong báo cáo LCP giảm 940 → 280 ms. Sau #101: ảnh công khai được prerender chép thành file tĩnh cùng đường dẫn (CDN mọi vùng), trang dựng sẵn bỏ modulepreload. **`/companies/hireflow-demo` trên PSI vẫn 83–85 điểm, nhưng đó là LCP mô phỏng (4,4–4,5 s)**: Lighthouse giả lập Slow 4G và gộp ~260 KB JS mà `index.js` tải ngay vào thời gian vẽ ảnh bìa. Trace quan sát của chính PSI: tải ảnh 70 ms, LCP ~0,26 s, Speed Index 0,9 s; Lighthouse cục bộ vào URL prod: 99 điểm, LCP 1,6 s. Người dùng thật đã nhanh nên chấp nhận và đóng (19/11); không hoãn tải `index.js` vì form nộp CV sẽ tương tác muộn.

Payload đầy đủ của xếp hạng là có chủ đích, để FE tự tính lại điểm khi kéo trọng số mà không gọi lại API (US-05). Hướng xử lý nếu cần chịu tải cao: cache kết quả xếp hạng theo tin và phiên bản tiêu chí, hoặc rút gọn `score_breakdown` chỉ còn các trường FE dùng. Production hiện chỉ có 31 hồ sơ nên chưa chạm giới hạn này.

---

## Xác thực và bảo mật

**Luồng đăng nhập:**

| Token | Thời hạn | Nơi lưu |
| --- | --- | --- |
| Access token | 15 phút | Bộ nhớ của frontend (không lưu localStorage) |
| Refresh token | 7 ngày | Cookie `refresh_token`: httpOnly, SameSite=Strict, Secure ở production, chỉ gửi tới `/api/v1/auth` |

1. Đăng nhập: API trả access token trong body và đặt refresh token vào cookie.
2. Access token hết hạn: frontend gọi `POST /auth/refresh` (cookie tự gửi kèm), nhận token mới rồi gửi lại request. Refresh token **xoay vòng** mỗi lần dùng; token cũ bị từ chối.
3. Tải lại trang: frontend tự khôi phục phiên từ cookie trước khi hiển thị trang cần đăng nhập.
4. Đăng xuất: API thu hồi token và xoá cookie.

**Các biện pháp khác:** mật khẩu băm bằng bcrypt; refresh token chỉ lưu hash (SHA-256) trong DB; `helmet`; CORS whitelist; rate limit (đăng nhập 5 lần/phút); validation whitelist cho mọi request; kiểm tra biến môi trường lúc khởi động. Tài khoản nội bộ do Admin tạo; endpoint đăng ký sẽ bị gỡ khi có đủ role.

**Dữ liệu cá nhân** (theo Nghị định 13/2023/NĐ-CP): ứng viên phải đồng ý khi nộp CV; email và số điện thoại được che trước khi gửi cho LLM; hỗ trợ xoá / ẩn danh theo yêu cầu; thời hạn lưu CV cấu hình được (`CV_RETENTION_MONTHS`, mặc định 12 tháng); job định kỳ tự ẩn danh ứng viên quá hạn lúc 02:00 mỗi ngày. Dự án chỉ dùng CV mẫu tự soạn, không dùng CV thật của người khác.

**Nội dung CV được coi là dữ liệu, không phải chỉ dẫn** cho LLM (chống prompt injection, kể cả chữ ẩn trong PDF). Không dùng giới tính, tuổi, quốc tịch, tôn giáo, tình trạng hôn nhân hay ảnh làm tiêu chí chấm điểm.

---

## API

Prefix `/api/v1`, REST + JSON. Tài liệu đầy đủ ở Swagger: http://localhost:3000/api/docs.

**Response thành công:**

```json
{ "success": true, "statusCode": 200, "message": "Success", "data": {}, "meta": {}, "timestamp": "..." }
```

`meta` chỉ có ở danh sách phân trang: `{ page, limit, totalItems, totalPages, hasNextPage, hasPreviousPage }`.

**Response lỗi:**

```json
{ "success": false, "statusCode": 400, "message": "Validation failed",
  "errors": [{ "field": "email", "messages": ["email must be an email"] }], "path": "...", "timestamp": "..." }
```

**Endpoint hiện có:**

| Method | Route | Quyền |
| --- | --- | --- |
| POST | `/auth/login` | Công khai |
| POST | `/auth/refresh` | Công khai (đọc refresh token từ cookie) |
| POST | `/auth/logout` | Đã đăng nhập |
| GET | `/auth/me` | Đã đăng nhập |
| POST | `/auth/register` | Công khai (sẽ gỡ) |
| GET, POST | `/users` | Admin |
| GET, PATCH, DELETE | `/users/:id` | Admin (DELETE là xoá mềm) |
| GET | `/api/health` | Công khai (không có `/v1`) |

---

## Quy trình phát triển

- **Nhánh:** `main` luôn chạy được. Làm việc trên nhánh `feature/<mã>-<mô-tả>` hoặc `fix/<mã>-<mô-tả>`, rồi mở Pull Request vào `main`.
- **Commit:** theo [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`.
- **Definition of Done:** đã review; có test; Swagger cập nhật; migration chạy được từ DB trống; không lỗi lint/typecheck; tài liệu liên quan đã sửa.
- **Database:** mọi thay đổi schema phải qua migration (`npm run migration:generate`); `DB_SYNCHRONIZE` luôn tắt.
- **Backend dùng ESM:** import file nội bộ phải có đuôi `.js`, ví dụ `import { UsersService } from './users.service.js'`.
- **Frontend:** import qua alias `@/`; feature khác chỉ import qua `@/features/<tên>`.

**Checklist cho PR frontend:**

- [ ] Đã tìm trong `components/ui` và `components/shared` trước khi tạo component mới.
- [ ] State đặt đúng loại: dữ liệu server dùng TanStack Query, bộ lọc và phân trang lưu trên URL, form dùng React Hook Form.
- [ ] Không fetch trong `useEffect`; effect có cleanup.
- [ ] Mỗi màn hình có đủ 4 trạng thái: loading, empty, error, success.
- [ ] Dùng được ở độ rộng 360px.

---

## Lộ trình

Ngày 26/10/2026 lịch được rút lại: hoàn thiện cả MVP 1 và MVP 2 trước **01/11/2026** (Kickoff ghi 13/11 và ~11/12 là lịch cũ). Chỉ có **một buổi demo duy nhất ngày 01/11**, nên ngừng thêm tính năng từ cuối ngày 30/10 và dành 31/10 để tập demo.

| Ngày | Nội dung | Trạng thái |
| --- | --- | --- |
| 19–25/10 | Toàn bộ tính năng MVP 1: nền tảng, ATS lõi, AI Screening, RAG, tối ưu query, hàng đợi AI, bộ đánh giá AI | Xong |
| 26/10 (D2, D3) | Siết MVP 1 (rate limit, quyền, audit, coverage); cấu hình deploy; prerender trang công khai; virtualization + Profiler; rendering.md; compose toàn hệ thống; README + kịch bản demo; kiểm giao diện; đồng bộ tài liệu | **Mốc M4: MVP 1 hoàn chỉnh** |
| 26/10 (D4) | Đặc tả US-10 và BR-MATCH-01 → 04; gợi ý ứng viên cũ + mời vào tin | Xong (sớm 2 ngày) |
| 27/10 (D5) | Job định kỳ tự ẩn danh khi hết hạn lưu, dọn token; mở lại hồ sơ đã kết thúc; nhập text CV thủ công | Xong |
| 27/10 (D6) | Cache dashboard; thông báo realtime (SSE); nhật ký kiểm toán (kéo lên từ 28–29/10 vì chưa có tài khoản deploy) | Xong |
| 28/10 | Deploy thật (Vercel + Render + Neon + Backblaze B2), backup và thử khôi phục | Deploy dời sang 10–11/11; thử khôi phục chưa làm |
| 29/10 | ai-eval 30 CV | Chưa làm (bộ hiện có 10 CV × 2 JD) |
| 27/10 (D7) | Phỏng vấn + role Interviewer; chốt các quy tắc ⚠ (BR-MATCH-01, 04, BR-NOTI-01, BR-AUDIT-01, BR-INT-01 → 03) | Xong |
| 30/10 | Load test k6, cổng chất lượng production. Ngừng thêm tính năng cuối ngày | Load test k6 làm ngày 12/11 (mục [Load test k6](#load-test-k6)) |
| 31/10 | Kịch bản demo gộp MVP 1 + 2, tập demo trên bản deploy, báo cáo cuối kỳ, sửa lỗi | |
| 01/11 | Buổi demo duy nhất | **Phát hành MVP 2** |
| 03–04/11 | Làm lại giao diện theo Design Spec v1.0 "Bàn duyệt hồ sơ" (PR #34 → #38) | Xong |
| 04–05/11 | Mở rộng MVP 2: E1 → E7 | Xong |
| 10–11/11 | Deploy production; health check `/api/health/live` | Xong |
| 11/11 | Mở rộng sau deploy: F1 → F4 | Xong |

Giao diện (chốt 30/10): demo dùng theme Indigo Night, bỏ icon lấp lánh và đổi "Điểm AI" thành "Mức phù hợp". Đặc tả thẩm mỹ mới "Bàn duyệt hồ sơ" (Design Spec v1.0, ước tính 4–5 ngày) làm sau buổi demo.

Hybrid search chỉ làm nếu đi trước lịch. Nếu trễ: bỏ hybrid search trước, sau đó đến module phỏng vấn; luôn giữ gợi ý ứng viên cũ, deploy và bộ đánh giá AI (Kickoff 20.3).

---

## Lỗi thường gặp

| Lỗi | Cách xử lý |
| --- | --- |
| `npm install <package>` báo `Cannot read properties of null (reading 'edgesOut')` | Lỗi của npm 10. Dùng `npx npm@11 install <package>` |
| Backend không chạy, báo `Invalid environment variables` | So `be/.env` với `be/.env.example`; JWT secret phải có tối thiểu 32 ký tự |
| `migration:run` không kết nối được DB | Kiểm tra PostgreSQL đang chạy (`npm run infra:up` nếu dùng Docker) và thông tin `DB_*` trong `be/.env` (Postgres trong Docker ở cổng 5433) |
| Đăng nhập xong, tải lại trang thì bị đăng xuất | Mở frontend qua `http://localhost:5173` (dev server có proxy). Nếu frontend và API khác domain, thêm domain frontend vào `CORS_ORIGINS` và bật HTTPS để cookie hoạt động |
| Cổng 3000 hoặc 5173 đang bị dùng | Đổi `PORT` trong `be/.env`; với frontend chạy `npm run dev -- --port 5174` (và cập nhật `CORS_ORIGINS`) |
| `/api/health` trên Render báo `database` down | Kiểm tra `DATABASE_URL` là chuỗi **không** có `-pooler` và `DB_SSL=true` |
| Trên Vercel, `/api/...` trả 404 hoặc 502 | `destination` trong `fe/vercel.json` phải khớp URL thật của `hireflow-api`; API có thể đang ngủ, đợi khoảng 1 phút rồi thử lại |
| CV nộp lên Render bị kẹt ở trạng thái chờ | API vừa ngủ hoặc Redis free vừa khởi động lại. Xem [Deploy, bước 7](#7-giữ-api-không-ngủ-tuỳ-chọn) |
