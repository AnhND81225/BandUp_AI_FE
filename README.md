# BandUp AI Frontend

FE React/TypeScript cho backend Java [BandUp_AI_BE](https://github.com/AnhND81225/BandUp_AI_BE). M1–M9 đã merge; M10a Speaking/Deepgram và cấu hình local đang được kiểm thử trên nhánh riêng. Dữ liệu học chính lấy từ API theo tài khoản đăng nhập. Điểm IELTS chỉ hiển thị khi có evidence và calibration hợp lệ; không dùng điểm mẫu làm kết quả.

## Chạy local

Dùng Node24+ và npm; lockfile được giữ nguyên:

```sh
npm ci --ignore-scripts
npm run dev
```

Mở http://localhost:3000. FE proxy cùng origin tới Gateway mặc định http://127.0.0.1:8080. Backend, Keycloak, cookie/redirect và cơ sở dữ liệu phải được cấu hình phù hợp; chạy riêng FE không tạo dịch vụ hoặc nội dung đã review. Có thể cung cấp `BANDUP_GATEWAY_URL` và `PORT` qua runtime. Không đặt provider key trong FE hay biến VITE_. Các endpoint AI Express cũ trả410; không còn tích hợp Gemini trực tiếp.

Để kiểm thử đầy đủ bằng tài khoản, dữ liệu và provider giả lập cô lập: đặt hai checkout cạnh nhau, cài dependencies FE, rồi từ BE chạy `python3 scripts/local-check.py --frontend --operations --speaking`. Harness không đọc env bí mật hoặc gọi AI tính phí; chỉ dọn stack test do nó tạo.


Chạy cả stack local từ BE bằng `./scripts/run-local.sh`. File `.env` ở **BE** được tạo nếu còn thiếu: biến và mật khẩu nội bộ đã có, hai API key để trống. Tự điền `OPENAI_API_KEY`/`DEEPGRAM_API_KEY` rồi chạy lại launcher. App localhost3000, Keycloak8081, Mailpit8025; không cần env/key ở FE. Hướng dẫn và các gate corpus/provider/staging trong [LOCAL-SETUP của BE](https://github.com/AnhND81225/BandUp_AI_BE/blob/m10a-speaking/docs/engineering/LOCAL-SETUP.md).

## Trạng thái tính năng

- Login, onboarding, hồ sơ, catalog, Writing Task1/2, server autosave, submit bất biến, feedback, correction, reattempt, Mistake DNA, kế hoạch và tiến độ dùng API thực.
- Learning Hub liệt kê bài Writing đã lưu; URL chứa ID tài nguyên để mở lại trên thiết bị khác. Server luôn kiểm tra quyền sở hữu. Buffer trong máy chỉ hỗ trợ khôi phục, không phải xác nhận lưu.
- M10a Speaking bổ sung thu âm thật bằng MediaRecorder, lưu/phát audio riêng tư, Deepgram STT với uncertainty, xác nhận bản sửa, follow-up/review có trích dẫn và xóa dữ liệu liên quan. Hội thoại text được giữ lại. Không chấm phát âm hoặc band chưa calibration.
- Knowledge Hub là thư viện kiến thức đã review; SRS, Reading, Listening và full mock exam thuộc M10. Màn chưa hỗ trợ báo rõ trạng thái; không trả kết quả giả.
- Admin dùng quyền từ server và API vận hành theo role; không có giả lập role/số liệu trong production. Cấu hình staging và diễn tập vận hành thuộc M9.
- Mất mạng, timeout, xung đột phiên bản và kết quả submit chưa xác định có hướng khôi phục; không tự phát lại mutation. Trình duyệt chặn storage được thông báo rõ, không báo backup thành công.

Route manifest ở `src/services/routes.ts`; ma trận18 route/API, import và rollback ở BE `docs/engineering/M8-ROUTES.md`. Prototype cũ chỉ có thể mở trong development với flag rõ ràng; luôn bị loại khỏi production build. Hồ sơ cũ chỉ import khi người dùng đồng ý qua Settings, với ledger server; không tự import/xóa draft hay điểm local cũ.

## Kiểm tra

```sh
npm run format:check
npm run lint
npm run build
npm run test:api
npm run test:admin
npm run test:legacy
npm audit --omit=dev
```

FE không lưu token trong localStorage. Cấu hình và API key do chủ dự án cung cấp qua runtime/secret khi tích hợp cuối; agent không đọc hoặc sửa env bí mật. Corpus có quyền sử dụng, đánh giá độc lập và calibration vẫn là điều kiện riêng trước pilot thật. Dừng ở M8 để chủ dự án duyệt trước merge/deploy/M9.

## M9 operations and privacy

Settings → Your account data supports confirmed export/delete requests and fresh identity verification. Exports download only after a verified final completion manifest; partial streams cannot produce success. Deletion queues controlled review, with retained-copy status shown honestly and no automatic deletion by age. Admin uses real incident and privacy grants from the server.

`docker build -t bandup/frontend:m9-local .` produces a nonroot Nginx static image. Use the paired BE `infra/compose.frontend.yaml` behind its trusted TLS template; runtime secrets remain in BE/IdP, never FE build arguments or Vite variables. The image denies private/metrics/dotfile routes and uses same-origin bounded proxying without unsafe retries. Manual image publication requires review; no deployment runs automatically. See paired BE `docs/engineering/M9-OPERATIONS.md` for the isolated local check and release gates.
