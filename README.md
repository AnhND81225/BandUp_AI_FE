# BandUp AI

Ứng dụng luyện IELTS với lộ trình học cá nhân hóa, bài tập theo kỹ năng và phản hồi AI từ Gemini.

> Dự án hiện là bản prototype. Một phần nội dung, tiến độ và lịch sử học sử dụng dữ liệu mẫu; điểm luyện tập không phải kết quả IELTS chính thức.

## Chạy nhanh

Môi trường đã kiểm tra: **Node.js 26** và **npm**.

```bash
git clone https://github.com/AnhND81225/BandUp_AI_FE.git
cd BandUp_AI_FE
npm install --legacy-peer-deps --package-lock=false
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000).

Lệnh cài đặt trên xử lý xung đột peer dependency hiện có giữa Vite và esbuild, đồng thời giữ nguyên lockfile của repository. Repository có `bun.lock`; Bun 1.3.14 chưa đọc được định dạng lockfile này.

Ứng dụng vẫn mở được khi chưa cấu hình AI. Các thao tác yêu cầu Gemini sẽ báo lỗi dịch vụ cho đến khi có API key hợp lệ.

## Cấu hình AI

Tạo file `.env` tại thư mục gốc:

```dotenv
GEMINI_API_KEY=your_gemini_api_key
PORT=3000
```

Khởi động lại server sau khi thay đổi cấu hình. API key được đọc ở server; không đặt key trong biến có tiền tố `VITE_`. File `.env` đã được loại khỏi Git bằng `.gitignore`.

| Biến | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `GEMINI_API_KEY` | Chưa cấu hình | Bắt buộc cho các chức năng AI |
| `PORT` | `3000` | Cổng của Express server |
| `NODE_ENV` | Development khi khác `production` | Chọn phục vụ qua Vite hoặc từ `dist/` |
| `DISABLE_HMR` | Chưa bật | Đặt `true` để tắt HMR và theo dõi file trong development |

Model Gemini được khai báo trong `server.ts`. Tài khoản/API key cần có quyền truy cập model đó; kiểm tra cấu hình model nếu dịch vụ trả lỗi không khả dụng.

## Tính năng và trạng thái

| Khu vực | Hiện có |
| --- | --- |
| Today & Learning Hub | Gợi ý phiên học, lọc và tìm bài học trên bộ nội dung mẫu |
| Writing Task 1 | Đề bảng dữ liệu, outline, mục tiêu 150 từ, timer luyện tập 20 phút |
| Writing Task 2 | Đề luận, gợi ý chỉnh sửa, mục tiêu 250 từ, timer luyện tập 25 phút |
| Reading | Bài đọc, tra từ, chọn đáp án và kiểm tra điểm |
| Listening | Phát câu mẫu bằng speech synthesis của trình duyệt, Quiz và Dictation |
| Speaking & AI Coach | Gửi nội dung đến API Gemini để nhận phản hồi; cần cấu hình AI |
| Knowledge Hub & Progress | Flashcards, thông tin tiến độ và phân tích dựa trên dữ liệu mẫu/trạng thái phiên |
| Admin Console (Demo) | Theo dõi token/chi phí mẫu, lọc job, mô phỏng quota, xử lý lỗi và thử ma trận quyền |
| Settings & Onboarding | Thiết lập mục tiêu và hồ sơ học tập |

**Chưa hỗ trợ:** phiên thi Full Mock hoặc từng section theo điều kiện thi thật; ghi âm và chấm phát âm Shadowing. Các chức năng này được ghi rõ là chưa khả dụng trên UI. Exam Center có lối vào bài luyện riêng cho từng kỹ năng.

Hồ sơ và bản nháp Writing Task 1/Task 2 được lưu bằng `localStorage`, riêng theo trình duyệt và địa chỉ truy cập. Flashcards cùng các trạng thái phiên khác chưa có đồng bộ lên server. Xóa dữ liệu website sẽ xóa các bản nháp đã lưu; ứng dụng hiển thị lỗi lưu nếu browser storage không khả dụng.

## Admin Console

Mở **Admin Console · Demo** trong menu hoặc truy cập `/#admin`. Console được tải riêng khi mở, gồm Tokens/Cost, AI Jobs, Quotas, Errors và Permissions.

- Toàn bộ số liệu, mức giá, email, job và role trong Console là dữ liệu mẫu. Đây không phải báo cáo sử dụng hoặc hóa đơn OpenAI/Gemini thực tế.
- Retry, Cancel, quota, budget và provider routing chỉ cập nhật mô phỏng trong phiên trang; rời Console hoặc reload sẽ khôi phục dữ liệu mẫu. Retry chuyển job lỗi về queued, không chạy request AI.
- **Simulate role** dùng để xem trước quyền thao tác. Nó không xác thực người dùng và không phải rào bảo mật; không dùng giao diện này để quản trị dữ liệu thật trước khi có authentication, phân quyền server và API quản trị.
- Quyền xem token ledger được áp dụng trong demo; các thao tác chỉnh sửa bị khóa theo role. Bộ lọc Jobs đồng bộ với inspector; Errors có thể mở đúng job liên quan.
- Backend AI hiện vẫn dùng Gemini như phần cấu hình ở trên. Các tên model OpenAI trong Console chỉ thuộc dữ liệu mẫu; Console không chuyển provider thật.

## Lệnh phát triển

| Lệnh | Công dụng |
| --- | --- |
| `npm run dev` | Chạy Express và Vite middleware cùng cổng |
| `npm run test:admin` | Chạy unit tests cho logic Admin Console |
| `npm run lint` | Kiểm tra TypeScript bằng `tsc --noEmit` |
| `npm run build` | Build frontend vào `dist/` |
| `npm start` | Chạy `server.ts` bằng Node.js; cần runtime hỗ trợ chạy TypeScript trực tiếp |
| `npm run preview` | Xem bản frontend đã build bằng Vite; không cung cấp các API AI |
| `npm run clean` | Xóa `dist/` và `server.js` nếu có |

Để chạy bản build cùng API server trên macOS/Linux:

```bash
npm run build
NODE_ENV=production npm start
```

Server phục vụ frontend từ `dist/` và xử lý `/api/ai/*` trên cùng cổng. Nếu đặt `PORT`, truy cập theo cổng tương ứng.

## Cấu trúc dự án

```text
src/
├── components/       # Layout, drawer, hình ảnh và hiệu ứng dùng chung
├── data/             # Nội dung mẫu và cấu hình Writing tasks
├── features/         # Các màn học, studio, tiến độ và thiết lập
├── hooks/            # Hook lưu bản nháp
├── store/            # React Context và trạng thái ứng dụng
├── types/            # Kiểu dữ liệu dùng chung
├── App.tsx           # Điều hướng theo URL hash
└── index.css         # Theme và CSS
server.ts             # Express server và Gemini API endpoints
vite.config.ts        # Cấu hình React, Tailwind và build
design/              # HTML tham chiếu giao diện
```

Ứng dụng dùng **React 19, TypeScript, Tailwind CSS 4, Vite 8, Express** và **Google GenAI SDK**. Điều hướng bằng URL hash, ví dụ `/#learning-hub`, `/#writing-task1`, `/#writing-studio`.

## Kiểm tra trước khi gửi thay đổi

```bash
npm run test:admin
npm run lint
npm run build
git diff --check
```

Repository có unit tests cho logic Admin; kiểm tra UI dưới đây vẫn cần chạy trên trình duyệt. Với thay đổi UI, kiểm tra thêm trên trình duyệt: điều hướng bằng bàn phím, bố cục mobile, bản nháp sau reload, đáp án trống/sai/đúng và trạng thái lỗi khi AI chưa được cấu hình.


## Java backend integration branch

The `codex/backend-integration` branch uses Keycloak/BFF authentication and server-owned profile/preferences from BandUp_AI_BE. Use `npm ci --ignore-scripts`, `npm run lint`, `npm run build`, `npm run test:admin` and `npm run test:api`. npm package-lock.json is authoritative for this branch; the pre-existing Bun v2 lockfile is not consumed by CI.

The FE server streams `/api/v1/*`, `/oauth2/*`, and `/login/*` to `BANDUP_GATEWAY_URL` (default local port 8080). It does not load an env file or receive AI provider keys. The four legacy `/api/ai/*` routes return 410 and the Gemini dependency is removed. Onboarding and Settings persist to the authenticated account; unimplemented learning screens retain their design with an explicit preview notice.

For isolated end-to-end verification, keep both checkouts adjacent and run `python3 scripts/local-check.py --frontend` from the BE repo. That starts only a disposable test stack and shuts it down afterward. Normal persistent usage requires operator-supplied backend runtime configuration and matching public callback origin; do not put provider credentials in FE or Vite variables.
