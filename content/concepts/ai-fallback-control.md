---
id: ai-fallback-control
title: Chuẩn bị gì nếu không còn được dùng AI nữa
group: ai-git
prerequisites: [ai-cost-limits, error-handling, agent-handoff]
priority: 2
stage: 4
format: 2
signals:
  - "429"
  - "fallback"
  - "ollama"
  - "openrouter"
  - "AI_ENABLED"
  - "ANTHROPIC_API_KEY"
  - "OPENAI_API_KEY"
---

## Nhắc lại

### Theo bài Xử lý lỗi, vì sao một dịch vụ bên ngoài bị lỗi không được phép làm sập cả ứng dụng?

Vì dịch vụ bên ngoài có thể chậm, hết hạn mức hoặc ngừng hoạt động bất cứ lúc nào. Code phải bắt lỗi, ghi log và trả trạng thái dự phòng tử tế thay vì làm treo hay sập toàn bộ app.

### Theo bài Bàn giao cho agent, vì sao kiến thức dự án phải nằm trong repo thay vì nằm trong khung chat AI?

Khung chat gắn chặt với một tài khoản và một công cụ. Khi tài liệu kiến trúc, quy ước và lệnh kiểm thử nằm trong repo, bạn vẫn đọc được, tự sửa được hoặc bàn giao cho người khác/công cụ khác mà không mất bối cảnh.

## Đoán trước

Giả sử sáng thứ Hai bạn không còn được dùng các mô hình AI quen thuộc nữa: tài khoản Claude hết hạn, ChatGPT cháy quota, hoặc API bị gián đoạn diện rộng. Trong sản phẩm của bạn, trang chính gọi thẳng Claude API để gợi ý nội dung; còn trong công việc hàng ngày, bạn chưa từng tự chạy test, không biết nút tắt tính năng AI ở đâu, và mọi giải thích về code đều nằm trong lịch sử chat cũ. Điều gì sẽ xảy ra với app và với quyền kiểm soát của bạn?

### Đáp án

App của bạn sẽ sập hoặc báo lỗi 500 ngay cả ở những luồng vốn không cần AI, vì không có lớp dự phòng và không cô lập tính năng AI. Còn bản thân bạn rơi vào thế tê liệt: không biết dự án chạy thế nào, không biết quay lại bản ổn định ra sao và không thể chuyển sang phương án thay thế, vì bạn đã giao toàn bộ trí nhớ và quyền kiểm soát cho một công cụ AI duy nhất.

## Ví dụ mẫu

Để **không bị động nếu một ngày không còn được dùng AI nữa** (hết quota, hết gói, đổi chính sách hay sập dịch vụ), bạn cần chuẩn bị sẵn ba lớp phòng thủ ngay từ lúc mọi thứ vẫn đang chạy bình thường:

**1. Chuẩn bị cho sản phẩm (App vẫn sống khi tắt AI):**
- **Tách tính năng AI khỏi luồng cốt lõi:** Đăng nhập, xem dữ liệu, thanh toán, tạo đơn phải chạy độc lập, không bao giờ chờ API AI mới hiển thị được.
- **Một lớp trung gian (Adapter) + công tắc tắt nhanh (`AI_ENABLED`):** Gom mọi lời gọi AI vào một chỗ để bật/tắt bằng biến môi trường trong 10 giây mà không cần sửa code.
- **Chuỗi dự phòng (Fallback Chain) & Hạ cấp mềm (Graceful Degradation):** Provider chính (Claude) → Provider dự phòng (OpenAI/Gemini/OpenRouter) → Model chạy nội bộ không tốn quota (Ollama / `llama.cpp`) → **Chế độ không dùng AI** (dùng cache cũ, tìm kiếm thường, mẫu có sẵn, hoặc báo tính năng AI đang tạm nghỉ).

Code khóa cứng vào một hãng AI (mất AI là hỏng hẳn):

```ts
export async function summarize(text: string) {
  const res = await anthropic.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: 500,
    messages: [{ role: 'user', content: text }],
  })
  return res.content[0].type === 'text' ? res.content[0].text : ''
}
```

Code đã chuẩn bị sẵn cho kịch bản mất AI (có công tắc tắt, chuyển bậc dự phòng khi `429`/timeout và hạ cấp mềm không cần AI):

```ts
export async function summarize(text: string) {
  if (process.env.AI_ENABLED === 'false') return nonAiFallback(text)
  const providers = [callPrimaryAI, callBackupAI, callLocalOllama]
  for (const run of providers) {
    try {
      return await run(text, { timeoutMs: 8000 })
    } catch (err) {
      if (!isQuotaOrOutage(err)) throw err // lỗi dữ liệu đầu vào thì báo ngay
    }
  }
  return ___ // hạ cấp mềm: trả bản cache hoặc đoạn trích đầu, không sập app
}
```

**2. Chuẩn bị cho codebase (Con người đọc và sửa được không cần AI):**
- **Giữ code đơn giản, rõ ràng:** Từ chối kiến trúc phức tạp không cần thiết mà AI hay tự thêm; code càng rối thì khi mất AI bạn càng khó tự xử lý hoặc thuê người tiếp quản.
- **Tài liệu sống trong repo:** `README.md` và `AGENTS.md` phải ghi đủ lệnh chạy local, chạy test, bản đồ thư mục chính, danh sách dịch vụ ngoài và cách rollback.
- **Bộ test tự động và sao lưu dữ liệu:** Khi tự sửa tay hoặc bàn giao cho kỹ sư khác, bộ test báo ngay chỗ nào bị vỡ.

**3. Chuẩn bị cho chính bạn (Bốn thao tác sống còn không cần AI):**
- Tự đọc log lỗi và stack trace để biết lỗi ở file nào, dòng nào.
- Tự chạy bộ test (`npm test`) và build (`npm run build`) trên máy.
- Tự dùng `git revert` hoặc nút rollback trên nền tảng hosting để quay lại bản chạy ổn.
- Tự đổi biến môi trường (`AI_ENABLED=false`) để tắt tính năng đang gặp sự cố.

## Tìm trong project của bạn

1. **Kiểm tra độ phụ thuộc cứng vào một hãng AI:** Tìm toàn dự án `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `openai`, `anthropic`. Xem lời gọi AI đã gom vào một file adapter hay rải rác nhiều file.
2. **Kiểm tra kịch bản không có AI:** Đọc khối `try / catch` quanh lời gọi AI. Nếu API trả `429` (hết quota), `529` (quá tải) hoặc tắt hẳn, người dùng vẫn dùng được các tính năng chính của app chứ?
3. **Tìm công tắc tắt nhanh AI:** Kiểm tra `.env.example` và code xem đã có cờ `AI_ENABLED` hoặc `AI_PROVIDER` để tắt AI hoặc đổi nhà cung cấp mà không cần sửa code chưa.
4. **Kiểm tra khả năng tự vận hành không cần AI:** Mở `README.md`. Thử kiểm tra xem nếu tắt mọi công cụ AI ngay bây giờ, bạn có đủ hướng dẫn để chạy local, chạy test, xem log và rollback bản deploy hay không.
5. **Ghi lại kết quả:**
   - Số file gọi trực tiếp SDK một hãng AI: `[ ... ]`
   - Có chế độ không AI (hạ cấp mềm) khi lỗi `429`/timeout không: `[ Có / Chưa ]`
   - Có biến môi trường tắt nhanh AI (`AI_ENABLED`) không: `[ Có / Chưa ]`
   - Tự thực hiện được 4 thao tác sống còn không cần AI: `[ Đủ / Thiếu ... ]`

## Tự giải thích

### Vì sao chuẩn bị cho kịch bản "không còn AI" phải làm từ lúc AI vẫn đang chạy tốt?

Vì khi AI đã ngừng hoạt động hoặc hết quota, bạn không còn nó để viết lớp adapter, bổ sung test hay viết lại tài liệu kiến trúc nữa. Lúc đang có sự cố, bạn chỉ có thể dùng những thứ đã chuẩn bị sẵn từ trước.

### "Hạ cấp mềm" (Graceful Degradation) khác gì với việc báo lỗi 500 khi AI ngừng hoạt động?

Báo lỗi 500 chặn người dùng khỏi toàn bộ trang, kể cả phần không dùng AI. Hạ cấp mềm cô lập phần AI: các luồng cốt lõi vẫn chạy bình thường, còn tính năng AI chuyển sang bản cache, xử lý bằng quy tắc thường hoặc thông báo tạm nghỉ một cách tử tế.

### Vì sao giữ codebase đơn giản lại là khoản bảo hiểm tốt nhất nếu một ngày không còn AI viết code?

Khi không còn AI giải thích và sửa hộ, chính bạn hoặc kỹ sư bạn thuê phải đọc code. Code ít tầng trừu tượng thừa, có test tự động và có `README.md` rõ ràng giúp con người tiếp quản trong vài giờ thay vì bế tắc nhiều tuần.

## Trắc nghiệm

### App đang gọi API AI chính thì nhận mã `429` (hết quota). Cách xử lý nào ở máy chủ giúp giữ quyền kiểm soát tốt nhất?

- [ ] Cho vòng lặp `while (true)` gọi lại liên tục tới khi được
- [x] Ghi log sự cố, chuyển sang provider dự phòng hoặc chế độ hạ cấp mềm, và giữ luồng cốt lõi hoạt động bình thường
- [ ] In nguyên thông báo lỗi kèm khóa API lên màn hình người dùng
- [ ] Ngắt kết nối database để dừng toàn bộ app

**Giải thích:** Gọi lại vô hạn làm treo server; in khóa API gây lộ bảo mật. Chuyển bậc dự phòng hoặc hạ cấp mềm giúp sản phẩm vẫn phục vụ người dùng.

### Trong chuỗi fallback nhiều nhà cung cấp AI, lỗi nào KHÔNG nên tự động chuyển sang nhà cung cấp tiếp theo?

- [ ] Lỗi `429` hết quota hoặc vượt rate limit
- [ ] Lỗi `503` / `529` máy chủ AI quá tải
- [ ] Hết thời gian chờ (timeout)
- [x] Lỗi `400` do dữ liệu đầu vào sai định dạng hoặc quá độ dài cho phép

**Giải thích:** Lỗi `400` là lỗi đầu vào từ phía gọi; chuyển sang nhà cung cấp khác vẫn sai và tăng độ trễ. Chỉ fallback với lỗi quota, quá tải hoặc mạng.

### Công cụ AI viết code của bạn hết lượt đúng lúc bản deploy mới gây lỗi ở production. Bạn nên làm gì đầu tiên?

- [x] Đọc log lỗi và dùng `git revert` hoặc rollback trên nền tảng hosting về bản ổn định trước đó
- [ ] Sửa đại nhiều file cùng lúc rồi deploy thử liên tục
- [ ] Đợi tới chu kỳ gia hạn quota tháng sau mới xử lý
- [ ] Xóa nhánh `main` để tạo dự án mới

**Giải thích:** Rollback đưa hệ thống về trạng thái an toàn trong vài phút mà không cần AI, sau đó bạn có thời gian bình tĩnh tìm nguyên nhân.

### Chuẩn bị sẵn một mô hình mã nguồn mở chạy local (như Ollama hoặc `llama.cpp`) mang lại lợi ích gì trong kịch bản mất AI đám mây?

- [ ] Luôn thông minh hơn mọi mô hình đám mây lớn nhất
- [ ] Chạy được mà không cần máy tính hay điện năng
- [x] Tạo một lớp dự phòng không phụ thuộc quota hay mạng bên ngoài cho các tác vụ cơ bản
- [ ] Tự động gia hạn gói trả phí cho tài khoản API cũ

**Giải thích:** Model local tuy nhỏ hơn model đám mây đầu bảng nhưng không bị khóa bởi quota bên thứ ba, rất hữu ích làm bậc dự phòng cho tác vụ nhẹ và hỗ trợ dev khi mất kết nối.

## Kiểm tra không dùng AI

### Tình huống: Bạn có app quản lý công việc gồm 3 phần: (A) Tạo/sửa/xem danh sách việc, (B) Gợi ý chia nhỏ công việc bằng Claude, (C) Tóm tắt tuần bằng ChatGPT. Hôm nay cả Claude lẫn ChatGPT đều ngừng hoạt động và bạn cũng hết lượt AI viết code. Hãy nêu kế hoạch giữ app chạy ổn và giữ quyền kiểm soát dự án.

#### Đáp án

1. **Cô lập luồng cốt lõi:** Phần (A) hoạt động hoàn toàn độc lập với AI, khách vẫn tạo và quản lý công việc bình thường.
2. **Tắt nhanh & hạ cấp mềm:** Bật biến môi trường `AI_ENABLED=false` trên hosting để tắt (B) và (C) mà không cần sửa code; giao diện hiện thông báo tính năng AI đang tạm bảo trì, đồng thời cung cấp bảng thống kê số việc hoàn thành trực tiếp từ database thay cho tóm tắt AI.
3. **Đổi bậc dự phòng (nếu cần giữ AI):** Chuyển biến `AI_PROVIDER` sang provider dự phòng (Gemini/OpenRouter) hoặc model local đã cấu hình sẵn trong adapter.
4. **Tự vận hành không cần AI:** Dựa vào `README.md`, log máy chủ và bộ test tự động để theo dõi trạng thái hệ thống; nếu bản deploy gần nhất có lỗi thì rollback ngay bằng Git/hosting.

## Lỗi suy luận hay gặp

### "Trả gói cao nhất của một hãng AI thì không bao giờ sợ gián đoạn"

- **Vì sao sai:** Dù trả gói cao, dịch vụ vẫn có thể sập diện rộng, lỗi thanh toán, đổi chính sách hoặc chạm rate limit khi tải tăng đột biến.
- **Cách sửa:** Luôn có lớp adapter, timeout, công tắc `AI_ENABLED` và chế độ hạ cấp mềm không cần AI.

### "Không có AI viết code thì tôi không làm chủ được dự án nữa"

- **Vì sao sai:** Làm chủ không có nghĩa là tự gõ lại toàn bộ hệ thống từ đầu. Chỉ cần nắm 4 thao tác sống còn (đọc log, chạy test, rollback, đổi biến môi trường) và giữ tài liệu trong repo, bạn luôn kiểm soát được rủi ro.
- **Cách sửa:** Diễn tập 4 thao tác đó ít nhất một lần khi chưa có sự cố, và giữ `README.md` luôn đúng với hiện trạng.

### "Phòng hờ nghĩa là gọi song song ba hãng AI cùng lúc cho chắc"

- **Vì sao sai:** Gọi song song mọi lúc làm nhân ba chi phí ngay cả khi hệ thống chính đang bình thường.
- **Cách sửa:** Chỉ chuyển sang bậc dự phòng khi bậc chính trả lỗi quota/quá tải/timeout, kết hợp tạm ngắt (circuit breaker) vài phút nếu bậc chính lỗi liên tục.

## Bài tập thực hành

Mục tiêu: diễn tập kịch bản "mất AI hoàn toàn" trên máy cá nhân để kiểm chứng cả app lẫn bạn đều đứng vững. Chỉ thử ở môi trường local hoặc Preview.

### Việc cần làm

1. Đổi khóa API AI trong `.env.local` thành chuỗi sai (hoặc đặt `AI_ENABLED=false`) để giả lập tình huống không còn AI.
2. Mở app trên trình duyệt, kiểm tra 1 tính năng dùng AI và 2 tính năng cốt lõi không dùng AI. Ghi lại mã trạng thái và trải nghiệm người dùng.
3. Đóng toàn bộ cửa sổ chat AI, tự chạy lệnh `npm test` và `git log -n 5` trong terminal.
4. Mở `README.md` và kiểm tra xem người khác (hoặc chính bạn sau 3 tháng không có AI) có đủ thông tin để chạy app và rollback không.
5. Khôi phục `.env.local` và ghi lại danh sách việc cần bổ sung vào lớp dự phòng.

### Kết quả đúng

Khi AI ngừng hoạt động, các tính năng cốt lõi vẫn chạy bình thường, tính năng AI hạ cấp mềm rõ ràng (không lỗi 500/trắng trang), và bạn tự chạy được test cùng lệnh kiểm tra Git mà không cần AI.

### Nhờ AI rà lại

```text
Chỉ báo cáo, không tự sửa, không chạy lệnh ghi/xóa/push, không đọc hay in khóa bí mật.
1. Cô lập lời gọi AI: cách kiểm: tìm mọi nơi import SDK AI hoặc gọi endpoint LLM, chỉ ra đang gom vào một adapter hay gọi rải rác nhiều file.
2. Hạ cấp mềm và fallback: cách kiểm: đọc khối xử lý lỗi ở từng điểm gọi AI, cho biết đã bắt mã 429/503/timeout, có fallback hoặc chế độ không AI chưa.
3. Công tắc tắt nhanh và tài liệu tự chủ: cách kiểm: kiểm tra có biến môi trường AI_ENABLED/AI_PROVIDER không, và README/AGENTS.md đã có lệnh chạy local, test, rollback chưa.
Báo cáo từng điểm: đạt / chưa đạt / chưa xác minh, kèm bằng chứng và phần còn thiếu.
```
