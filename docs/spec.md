# quit-let — spec MVP

SaaS flashcard của riêng mình. Cách dùng quen thuộc với người học (lật thẻ, Learn, Test, Match),
nhưng **tên, logo, màu, font, icon, câu chữ là của quit-let** — không copy giao diện, asset hay code của Quizlet.

## Quan sát từ Quizlet (REA + HAR, 2026-12-23, chỉ cấu trúc, không lấy dữ liệu)

- Frontend: Next.js + React, KaTeX (công thức toán trên thẻ), rich text dạng JSON `{type, content}`.
- API kiểu `POST /webapi/3.x/<model>/save` với body `{data: [...]}`, trả `{responses: [{models: {...}}]}`.
- Mô hình chính:
  - **set**: title, description, accessType (public/private), wordLang/defLang, numTerms.
  - **term / studiableItem**: mỗi thẻ có `cardSides[]` (mặt thuật ngữ, mặt định nghĩa), mỗi mặt có
    `media[]` (text, rich text, ảnh, TTS) và `distractors[]` (đáp án sai tự đặt cho trắc nghiệm).
  - **session**: một lượt học theo chế độ (flashcards/learn/test/match), có score, start/end.
  - **studiableAnswer**: từng câu trả lời: chế độ, vòng (round), đúng/sai, mặt hỏi/mặt đáp.
  - **studySetting**: tuỳ chọn học theo người dùng + bộ thẻ (đảo thứ tự, trả lời bằng mặt nào…).
  - **selectedTerm**: thẻ được đánh sao.
  - **folder**: thư mục chứa bộ thẻ, có thư mục con.
- Tiện ích khi tạo bộ thẻ: gợi ý định nghĩa, nhận diện ngôn ngữ, lọc từ tục, TTS đọc thuật ngữ.

## Thiết kế của mình (tối giản hơn)

| Bảng | Vai trò | Trạng thái |
|---|---|---|
| user/session/account/verification | Better Auth (email + mật khẩu) | ✅ |
| study_set | bộ thẻ của một user | ✅ |
| card | thuật ngữ, định nghĩa, thứ tự (chưa có ảnh) | ✅ |
| card_progress | mức thuộc từng thẻ theo user: 0 chưa học, 1 đang học, 2 đã thuộc | ✅ |
| study_session | điểm Kiểm tra (%) và thời gian Ghép cặp (ms) | ✅ |
| folder, folder_set | thư mục riêng của user, chứa bộ thẻ của mình hoặc bộ công khai (chưa có thư mục con) | ✅ |
| set_visit | lần cuối user mở một bộ thẻ: cho Gần đây, Học tiếp, và bộ của người khác trong thư viện | ✅ |
| card_star | thẻ user đánh sao, cho "chỉ học thẻ đã đánh sao" | ✅ |

## Lộ trình

1. ✅ Nền: Next.js 16, Postgres (Docker), Drizzle, Better Auth.
2. ✅ Giao diện nền + nhận diện thương hiệu riêng, trang đăng ký/đăng nhập, chặn trang khi chưa đăng nhập.
3. ✅ Tạo/sửa/xoá bộ thẻ (Tab để thêm dòng), trang bộ thẻ.
4. ✅ Flashcards: lật (Space), chuyển thẻ (←/→), xáo trộn.
5. ✅ Learn + Test: trắc nghiệm, gõ đáp án, đúng/sai; lưu tiến độ.
6. ✅ Match: ghép cặp tính giờ, lưu kỷ lục.
7. ✅ Bố cục và luồng theo Quizlet (quan sát 2026-12-23), giữ thương hiệu riêng:
   - Khung app: thanh bên (Trang chủ, Thư viện, thư mục, thu gọn được), thanh trên (tìm kiếm, nút +, menu tài khoản).
   - Trang chủ: Học tiếp, Gần đây, Bộ thẻ công khai mới. Người đã đăng nhập vào `/` được chuyển sang `/home`.
   - Thư viện có tab Bộ thẻ/Thư mục, lọc theo tên, nhóm theo tuần/tháng. Thư mục: tạo, đổi tên, xoá, thêm/bỏ bộ thẻ.
   - Trang bộ thẻ: thư mục chứa nó, chia sẻ, thêm vào thư mục, menu sửa/xoá, ô chế độ học, thẻ lật nhúng, người tạo, danh sách thẻ chia theo Đang học/Đã thuộc/Chưa học.
   - Chế độ học toàn màn hình với thanh đổi chế độ. Lật thẻ: theo dõi tiến độ (←/→), tự chạy, xáo trộn, chọn mặt trước. Học: thanh tiến độ chia đoạn, phím 1–4, đúng tự chuyển, sai bấm Tiếp tục, tổng kết mỗi 7 câu, trả lời bằng thuật ngữ hoặc định nghĩa. Kiểm tra: hộp thiết lập (số câu, trả lời bằng, loại câu), tự cuộn sang câu sau, nộp bài ở cuối. Ghép cặp: màn hình bắt đầu, nối sai cộng 1 giây.
   - Tạo/sửa bộ thẻ: chọn ai xem được, nhập hàng loạt từ văn bản (Tab/phẩy/gạch ngang), đảo thuật ngữ và định nghĩa.
   - Tìm bộ thẻ công khai theo tên, trang Cài đặt (đổi tên hiển thị, đổi mật khẩu).
8. ✅ Chính tả (Spell): nghe thuật ngữ bằng giọng đọc của trình duyệt, nhìn định nghĩa, gõ lại. Sai thì tô chữ lệch và phải gõ lại đúng mới đi tiếp. Mỗi thẻ cần đúng 2 lần, lượt 7 thẻ, tuỳ chọn tự đọc và ngôn ngữ giọng đọc. Tiến độ chỉ giữ trong trang, chưa lưu DB.
9. ✅ Đánh sao (từng thẻ hoặc cả nhóm; lọc thẻ có sao trong Lật thẻ, Học, Chính tả, Kiểm tra), nút loa trên thẻ và danh sách, đọc to trong Lật thẻ, sắp xếp danh sách (tiến độ/gốc/A–Z), ẩn định nghĩa, tạo bản sao, trang in, xuất văn bản. Đổi theme sang xanh chàm + Plus Jakarta Sans.

Sau MVP: AI tạo thẻ từ PDF/ghi chú, ảnh trên thẻ, lặp lại ngắt quãng, chuỗi ngày học, KaTeX, lưu tiến độ Chính tả, giọng đọc phía server (TTS), lưu kết quả “theo dõi tiến độ” của Lật thẻ, thư mục con, lớp học, thông báo, thanh toán.

## Thiết kế

Nền trắng, bề mặt xám xanh `#f6f7fb`, màu chính xanh chàm `#4255ff`, chữ `#282e3e`, font Plus Jakarta Sans (bản miễn phí gần với font của Quizlet, có tiếng Việt). Logo và tên vẫn là của quit-let. Token trong `src/app/globals.css`.

## Ngôn ngữ giao diện (vi, en)

- Mọi trang nằm dưới `src/app/[lang]/`. URL không có tiền tố: `src/proxy.ts` đọc cookie `lang` (chưa có thì đoán theo Accept-Language: `en*` là tiếng Anh, còn lại tiếng Việt) rồi rewrite `/library` thành `/en/library`. Vào `/en/...` sẽ bị chuyển về URL không tiền tố.
- Chữ trên giao diện nằm trong `src/i18n/vi.ts` và `src/i18n/en.ts`. `en` có kiểu `typeof vi`, nên thiếu một khoá là typecheck báo lỗi.
- Server Component dùng `getT()`, Server Action dùng `getActionT()` (đọc cookie, vì action không đọc được root param), Client Component dùng `useT()`.
- Đổi ngôn ngữ ở Cài đặt (hoặc ô chọn trên trang chưa đăng nhập): lưu cookie rồi tải lại trang. Lựa chọn gắn với trình duyệt, chưa lưu vào tài khoản.
- Thêm ngôn ngữ: tạo `src/i18n/<mã>.ts` cùng dạng với `vi.ts`, thêm mã vào `LOCALES` và `dict()` trong `src/i18n/index.ts`, thêm tên hiển thị vào mục `language` của mọi file từ điển.

## Chạy local

```bash
docker compose up -d      # Postgres ở cổng 5433
cp .env.example .env.local  # rồi đổi BETTER_AUTH_SECRET (openssl rand -base64 32)
pnpm install
pnpm db:migrate
pnpm dev                  # http://localhost:3000
pnpm test                 # logic học (chấm đáp án, cấp độ thuộc, sinh đề, ghép cặp)
```
