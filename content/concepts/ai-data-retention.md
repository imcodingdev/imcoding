---
id: ai-data-retention
title: Dữ liệu gửi cho AI được giữ ở đâu?
group: auth
prerequisites: [security-boundaries, secrets]
priority: 2
stage: 3
format: 2
sources:
  - title: Google — Chỉ mục tài liệu Gemini, tra Release notes và Logs and datasets
    url: https://aistudio.google.com/llms.txt
  - title: Anthropic — Lưu dữ liệu, message threads và điều kiện ZDR
    url: https://platform.claude.com/docs/en/release-notes/overview
signals: ["store", "store=false", "thread", "console.log", "ZDR"]
---

## Nhắc lại

### Khóa API chỉ ở máy chủ thì dữ liệu khách có chắc không ra ngoài app không?

Không. Khóa bảo vệ quyền gọi dịch vụ; nội dung request vẫn được gửi tới hãng khi app gọi AI. Phải xem dữ liệu nào thực sự rời máy chủ.

### Theo bài ranh giới tin cậy, ai nên quyết định dữ liệu nào AI được đọc?

Code giới hạn quyền và người phụ trách sản phẩm duyệt phạm vi. Không đưa toàn bộ dữ liệu rồi chỉ dặn model đừng tiết lộ phần nhạy cảm.

## Đoán trước

App đặt lịch giả định dùng AI soạn tin xác nhận. Bạn đã bỏ `console.log` và viết trên trang quyền riêng tư: “Không lưu nội dung gửi cho AI ở bất cứ đâu”. Agent chuyển sang project AI trả phí mới để tách môi trường. Bạn chưa mở cài đặt lưu dữ liệu phía hãng. Cam kết đó đã có đủ căn cứ chưa?

### Đáp án

Chưa. Bạn mới kiểm log app. Request có thể được lưu ở hãng, lịch sử hội thoại có thể nằm ở một dịch vụ khác. Project mới cũng không mặc nhiên kế thừa cài đặt cũ. Cần lập bản đồ các bản sao và kiểm cấu hình thực tế trước khi hứa với khách.

## Ví dụ mẫu

Xóa bản giấy trên bàn không chứng minh bản đã gửi cho đối tác cũng biến mất. **Data retention** là việc giữ dữ liệu trong bao lâu và theo điều kiện nào. Câu “ở đâu” cần trả lời cả hệ thống nào giữ, ai quản lý và vùng lưu trữ nào nếu có yêu cầu; chưa có bằng chứng thì ghi chưa xác minh.

Vẽ luồng của app đặt lịch để giao agent rà từng nơi:

```text
Khách nhập ghi chú → máy chủ app → request gửi hãng AI → phản hồi
                         ↓                 ↓               ↓
                      log app      log/lịch sử phía hãng   app lưu nháp?
                         ↓                 ↓
                 nơi thu lỗi riêng?   thread / session?
```

Mỗi dấu hỏi cần bằng chứng, không có nghĩa dịch vụ nào cũng tạo đủ mọi bản sao. **Thread** là luồng hội thoại; Anthropic có tính năng message threads giữ hội thoại trên máy chủ để lượt sau chỉ gửi tin mới (theo Anthropic, 11/2026). Vì vậy chỉ đọc code gửi request hiện tại có thể chưa cho thấy toàn bộ lịch sử đang được giữ.

Mặc định lưu phải xét theo **dự án, gói, model và endpoint**, không đoán theo chữ “trả phí”. Chẳng hạn Generate Content API lưu request mặc định với **dự án trả phí mới**, gồm `generateContent`, `streamGenerateContent` và `batchGenerateContent`; **dự án cũ** giữ thiết lập hiện tại (theo Google, 10/2026). Với các request đó, `store=false` hoặc tắt Generate Content API logging trong Settings của Logs and Datasets là cách tắt lưu được công bố (theo Google, 10/2026). Không suy rộng cờ này sang mọi API của mọi hãng.

**Tắt ghi log khác với ZDR.** Zero Data Retention (ZDR) là chế độ không lưu dữ liệu **có điều kiện** theo phạm vi hãng công bố, không phải lời hứa tự có khi bỏ `console.log`. Ví dụ Claude Fable 5.2 và Claude Mythos 5.2 yêu cầu giữ dữ liệu 30 ngày và không dùng được dưới ZDR trừ khi Anthropic cho phép rõ ràng (theo Anthropic, 11/2026). Không áp con số này cho toàn bộ model Claude.

Ngay cả một cơ chế ZDR cũng cần đọc rõ nơi giữ bản sao: Enterprise Frontier Safeguards của Anthropic áp dụng cho tổ chức đủ điều kiện, hãng không giữ prompt/phản hồi nhưng bản sao mã hóa nằm trong tài khoản đám mây của khách; workspace dùng kho do Anthropic quản lý không thuộc cơ chế này (theo Anthropic, 11/2026). “Hãng không giữ” không đồng nghĩa “không có bản sao ở đâu cả”.

Giao agent lập danh sách trường được gửi, founder là **người duyệt**. Với tin nhắc lịch, dùng mã giả và giờ hẹn; bỏ **thông tin cá nhân** không cần như số điện thoại, email, địa chỉ và ghi chú sức khỏe. Dịch vụ gửi tin có thể cần số điện thoại, nhưng model soạn câu chữ không nhất thiết cần. Nội dung tự do cũng có thể chứa tên hoặc bí mật, nên không chỉ rà tên cột.

Mẫu bàn giao dùng dữ liệu giả, chưa phải cấu hình SDK:

```text
SAI: gửi toàn bộ hồ sơ khách + lịch sử tư vấn để soạn tin nhắc lịch
ĐÚNG hơn: gửi loại lịch và giờ hẹn giả; app tự gắn người nhận sau
Nơi giữ | dữ liệu | thời hạn | người truy cập | bằng chứng cấu hình
Log app | mã yêu cầu, trạng thái | <đã duyệt> | <vai trò> | <file:dòng>
Hãng AI | nội dung tối thiểu | <theo cấu hình/điều kiện> | <vai trò> | <ảnh đã che khóa>
Thread  | <có/không/chưa rõ> | <theo tính năng> | <vai trò> | <nguồn và ngày kiểm>
```

Lưu **bằng chứng cấu hình** kèm project, endpoint, model, ngày kiểm và người kiểm trong nơi nội bộ được phân quyền; không đưa ảnh chứa khóa lên repo. Khi đổi hãng, model hay project, rà lại bảng và cập nhật **trang quyền riêng tư** trước khi đưa thay đổi vào phục vụ khách. Không biết thời hạn thì ghi chưa xác minh, không ghi bằng không.

## Khi nào chưa cần

Giảm dữ liệu gửi đi và kiểm bản sao là việc nên làm ngay; giải pháp lớn phải theo nhu cầu thực tế.

- **Đầu tư hệ thống lưu trữ riêng cho AI** — chưa cần khi tác vụ chỉ dùng dữ liệu giả hoặc công khai và cấu hình hiện tại đáp ứng yêu cầu; cần khi điều kiện dữ liệu đã chốt đòi hỏi nơi lưu do bạn kiểm soát.
- **Giữ toàn bộ lịch sử để tiện debug** — chưa cần khi mã yêu cầu và trạng thái đủ tìm lỗi; cần khi có mục đích cụ thể, dữ liệu tối thiểu, thời hạn và quyền truy cập đã được duyệt.

## Tìm trong project của bạn

1. Nhờ agent tìm chỗ tạo `input`, `messages`, `prompt` và lời gọi AI trong code. Ghi từng trường rời app và lý do cần nó, không gửi dữ liệu khách cho agent rà.
2. Tìm `console.log`, nơi thu lỗi, `thread`, `session`, `store`. Ghi nơi giữ prompt và phản hồi; không suy ra “không lưu” chỉ vì tìm không thấy từ khóa.
3. Bạn mở cài đặt đúng project của hãng, đối chiếu model, endpoint, gói và chính sách. Ghi thời hạn, vùng lưu nếu cần và ngoại lệ; che khóa trong mọi bằng chứng.
4. Điền bảng các bản sao; đánh dấu trường cá nhân không cần, người duyệt việc gửi và mục chưa xác minh. Nhờ agent lập phương án giảm dữ liệu để bạn duyệt.
5. Đối chiếu lời hứa trên trang quyền riêng tư với bảng; ghi `[điểm chưa khớp: ...] [bằng chứng: ...] [người xử lý: ...]` trước lần đổi model tiếp theo.

## Tự giải thích

### Vì sao đổi project mà giữ nguyên code vẫn phải kiểm lại lưu dữ liệu?

Mặc định của project mới có thể khác. Bằng chứng của project cũ không nói lên thiết lập đang áp dụng cho request của project mới.

### Vì sao chỉ thay tên khách bằng mã giả chưa đủ?

Ghi chú tự do hoặc lịch sử hội thoại vẫn có thể chứa số điện thoại và thông tin nhận diện. Cần rà toàn bộ nội dung gửi đi, chỉ giữ phần thực sự phục vụ tác vụ.

## Trắc nghiệm

### Agent bỏ `console.log(prompt)` rồi báo “đã đạt ZDR”. Bạn kết luận gì?

- [ ] Đúng vì app không còn in prompt
- [x] Mới xử lý một nơi; cần kiểm hãng, thread và điều kiện ZDR
- [ ] Đúng nếu endpoint luôn trả thành công

**Giải thích:** Log app chỉ là một bản sao. Trạng thái API thành công không chứng minh điều kiện lưu dữ liệu.

### Bạn tạo project Gemini trả phí mới dùng Generate Content API theo mặc định đã nêu trong bài. Việc nào hợp lý?

- [x] Kiểm Settings và request của project mới, không lấy cài đặt project cũ làm bằng chứng
- [ ] Giữ cam kết không lưu vì gói trả phí tự bảo đảm
- [ ] Chỉ kiểm file log ở máy cá nhân

**Giải thích:** Chính sách nêu dự án trả phí mới lưu mặc định, dự án cũ giữ thiết lập. Chữ “trả phí” không xác nhận việc đã tắt lưu.

### App chỉ cần AI soạn câu nhắc giờ hẹn, request chứa cả số điện thoại và ghi chú sức khỏe. Nên giao agent việc gì?

- [ ] Giữ toàn bộ để AI trả lời tự nhiên hơn
- [ ] Đổi tên biến cho bớt nhạy cảm
- [x] Đề xuất danh sách trường tối thiểu để founder duyệt, tách việc gắn người nhận khỏi model

**Giải thích:** Đổi tên biến không thay dữ liệu bị gửi. Tác vụ soạn câu chữ không cần toàn bộ hồ sơ.

### Đổi sang model có điều kiện lưu khác, nhưng trang quyền riêng tư vẫn hứa như cũ. Bạn làm gì?

- [ ] Chỉ cập nhật khi khách hỏi
- [x] Rà điều kiện và bằng chứng, sửa lời hứa hoặc chọn cấu hình phù hợp trước khi chuyển
- [ ] Coi gói hiện tại bảo đảm mọi model giống nhau

**Giải thích:** Điều kiện có thể riêng từng model. Lời hứa phải khớp cách app và hãng thực sự xử lý dữ liệu.

## Kiểm tra không dùng AI

### App lớp học tóm tắt nhận xét học viên. Chủ app đã tắt log nội bộ nhưng bật hội thoại dài phía hãng. Họ muốn ghi “không lưu nhận xét”. Bạn yêu cầu bằng chứng gì?

#### Đáp án

Lập bảng đường đi của nhận xét, lịch sử hội thoại và phản hồi. Kiểm model, project, endpoint, thời hạn và quyền truy cập phía hãng, không chỉ log nội bộ. Bỏ tên và phần nhận xét không cần gửi; dùng dữ liệu giả để rà. Chỉ chốt câu trên trang quyền riêng tư sau khi các nơi giữ dữ liệu đã có bằng chứng, không tự suy ra ZDR.

## Lỗi suy luận hay gặp

### “Không dùng dữ liệu để huấn luyện nghĩa là không lưu”

Đó là hai câu hỏi khác nhau. Không lấy một cam kết về mục đích sử dụng để điền thời hạn lưu; yêu cầu bằng chứng đúng phạm vi dữ liệu, model và dịch vụ.

### “Bật ZDR ở hãng thì app cũng không giữ bản sao”

App vẫn có thể tự lưu nháp, log hoặc gửi sang nơi thu lỗi. Rà từng hệ thống do bạn quản lý và phạm vi điều kiện hãng áp dụng.

## Bài tập thực hành

Vẽ bản đồ dữ liệu cho một tác vụ AI bằng nội dung giả, chưa đổi cấu hình hay gửi request thật.

### Việc cần làm

1. Chọn tác vụ và nhờ agent chỉ ra dữ liệu sẽ gửi từ code, không đọc khóa hay log khách thật.
2. Vẽ các bản sao ở app, hãng, lịch sử hội thoại và nơi thu lỗi nếu có.
3. Tự kiểm cài đặt hãng, ghi bằng chứng đã che bí mật; mục thiếu quyền xem ghi chưa xác minh.
4. Đánh dấu trường cần bỏ, người duyệt và câu trên trang quyền riêng tư cần sửa; lưu bản ghi nội bộ.

### Kết quả đúng

Có bảng từng nơi giữ, dữ liệu, thời hạn, quyền truy cập và bằng chứng hoặc trạng thái chưa xác minh. Phân biệt được tắt log với ZDR; chưa gửi dữ liệu khách để kiểm chứng.

### Nhờ AI rà lại

```text
Chỉ báo cáo, không tự sửa, không gọi API, không đọc hay in khóa bí mật hoặc log khách thật.
1. Đường đi: đọc code tạo request, ghi file:dòng cho từng trường gửi và nơi lưu phản hồi.
2. Bản sao: đối chiếu bảng log app, hãng, thread với bằng chứng cấu hình tôi cung cấp; thiếu thì ghi chưa xác minh.
3. Cam kết: so lời trên trang quyền riêng tư với bảng, chỉ ra điều kiện ZDR và dữ liệu không cần gửi chưa được duyệt.
Báo cáo đạt / chưa đạt / chưa xác minh kèm bằng chứng; không suy ra thời hạn lưu từ tên gói.
```
