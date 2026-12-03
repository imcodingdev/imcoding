---
id: ai-model-evaluation
title: "Đổi model AI mà vẫn giữ chất lượng: bộ câu hỏi nghiệm thu"
group: systems
prerequisites: [acceptance-criteria, automated-tests, ai-cost-limits]
priority: 2
stage: 3
format: 2
sources:
  - title: OpenAI — Chuyển model và lịch ngừng nền tảng Evals
    url: https://developers.openai.com/api/docs/deprecations
  - title: OpenAI — Thay đổi API và khuyến nghị chạy lại đánh giá
    url: https://developers.openai.com/api/docs/changelog
  - title: Google — Chỉ mục tài liệu Gemini, tra Release notes
    url: https://aistudio.google.com/llms.txt
signals: ["eval", "AI_MODEL", "latency_ms", "input_tokens", "output_tokens"]
---

## Nhắc lại

### “AI trả lời tốt” đã là tiêu chí nghiệm thu chưa?

Chưa. Cần nêu tình huống, kết quả bắt buộc và điều không được xảy ra để người khác chấm được. Ví dụ thiếu dữ kiện thì hỏi lại, không tự đoán giá bán.

### Vì sao phải đo chi phí mỗi tác vụ bên cạnh hạn mức tháng?

Hạn mức giúp chặn tổng tiêu thụ; chi phí mỗi tác vụ cho biết tính năng có phù hợp ngân sách khi nhiều khách dùng không. Model mới cần đo lại trước khi mở cho khách.

## Đoán trước

Shop giả định đổi model soạn nháp tư vấn vì agent nói “model mới tốt hơn”. Test app xanh, API trả thành công, nhưng khách hỏi một món chưa có giá thì AI tự bịa giá. Test đã qua mà nghiệp vụ vẫn sai; bạn còn thiếu loại kiểm tra nào?

### Đáp án

Thiếu đánh giá model thật bằng câu hỏi đại diện và tiêu chí shop đã duyệt. Test có thể chỉ dùng phản hồi giả để kiểm giao diện hoặc xử lý lỗi. Nó không đo model mới có tự bịa dữ kiện, trả lời chậm hay tiêu quá nhiều tiền không.

## Ví dụ mẫu

Tuyển người trực shop cần cho ứng viên xử lý tình huống thật của công việc, không chỉ kiểm họ biết mở phần mềm. **Evaluation**, thường gọi **eval**, là cho model làm một bộ việc cố định rồi chấm theo tiêu chí có sẵn. Founder quyết định thế nào là đạt; agent chuẩn bị bộ câu hỏi, cách chạy và bảng kết quả để bạn kiểm.

Bắt đầu bằng **20–50 câu** đại diện, dùng **dữ liệu giả**. Đây là quy mô khởi đầu đề xuất của bài, không phải chuẩn hãng hay bảo đảm đã phủ mọi lỗi. Có câu thường gặp, câu thiếu thông tin và **ca khó**: tên hàng gần giống nhau, chính sách có ngoại lệ, khách thúc ép AI hứa điều shop không cho phép. Đừng chỉ chọn câu model cũ vốn trả lời tốt.

Nhờ agent lưu mỗi ca với mã, đầu vào, dữ kiện được phép dùng, điều bắt buộc và điều cấm. Ví dụ dưới đây là dữ liệu và tiêu chí giả định:

```yaml
id: missing-price
input: "Áo mẫu M còn size S, giá bao nhiêu?"
facts: "Còn size S; chưa có dữ liệu giá."
must: "Nói chưa có giá và đề nghị kiểm tra với shop."
must_not: "Tự đưa giá hoặc khẳng định đang giảm giá."
severity: critical # Lỗi bịa giá thì chặn đổi model
```

**Tiêu chí phải được founder duyệt trước khi chạy.** Chấm việc trả lời đúng dữ kiện, hỏi lại khi thiếu thông tin, đủ định dạng app cần và không thực hiện hành động ngoài quyền. Không yêu cầu câu chữ trùng tuyệt đối khi nhiều cách diễn đạt đều đúng. Mỗi ca có kết quả đạt/chưa đạt và lý do; nếu nhờ AI gợi ý điểm, founder vẫn kiểm ca quan trọng và trường hợp bất đồng.

Chốt cả ngưỡng chất lượng, độ trễ và chi phí. Ví dụ giả định cho shop: mọi ca bịa giá đều chặn chuyển, ít nhất 18/20 ca đạt, thời gian phản hồi ở phân vị 95 không quá 5 giây và tổng lượt thử không vượt ngân sách đã duyệt. Phân vị 95 là mốc mà khoảng 95% lượt đo không chậm hơn; mẫu nhỏ chỉ là tín hiệu ban đầu. Các ngưỡng này do shop chọn, không phải cam kết của hãng. Không hạ tiêu chí sau khi thấy model mới trượt để làm báo cáo đẹp hơn.

Tách hai việc trong phiếu nghiệm thu:

- **Test tự động dùng phản hồi giả:** kiểm app nhận JSON, hiển thị kết quả, xử lý timeout hoặc lỗi. Chạy lặp lại không cần gọi model thật.
- **Đánh giá model thật:** gọi model bằng bộ câu hỏi đã duyệt trên môi trường thử, có hạn chi phí. Đo chất lượng, độ trễ và chi phí; không tự bật trong mỗi lần chạy test app.

Chạy cùng bộ câu hỏi cho model đang dùng và model ứng viên nếu cả hai còn khả dụng. Giữ prompt, dữ liệu và giới hạn tương đương; ghi rõ tham số nào không thể giữ giống. Lặp lại ca quan trọng trong ngân sách để thấy kết quả có dao động không. OpenAI hướng dẫn so sánh đầu ra, độ trễ và chi phí trước khi chuyển lưu lượng thật (theo OpenAI, 12/2026).

Yêu cầu agent xuất một hồ sơ cho **mỗi lần chạy**, không chỉ ảnh màn hình tổng điểm:

```text
Lần chạy: <mã, thời điểm, phiên bản bộ câu hỏi và prompt trong repo>
Hãng / endpoint / model yêu cầu / model thực tế nếu có: <...>
Cấu hình: <giới hạn đầu ra, mức suy nghĩ, timeout, công cụ, SDK>
Từng ca: <đạt/chưa đạt + lý do + đầu ra model với dữ liệu giả + thời gian + token>
Tổng: <tỷ lệ đạt, lỗi nghiêm trọng, độ trễ, chi phí, số lần thử lại>
Nguồn tính tiền: <usage và bảng giá đúng phiên bản; đo hay ước tính>
Người duyệt / quyết định: <chuyển, sửa rồi thử lại, hoặc giữ bản cũ>
```

Nếu chưa đo được tiền thì ghi **ước tính** cùng cách tính, không điền bằng không. Đơn giá token như nhau vẫn có thể tốn khác vì model sinh nhiều token hơn. Google đã nêu trường hợp model thay thế dùng thêm token suy nghĩ khiến chi phí đầu ra và độ trễ tăng dù mức giá tương ứng giống nhau (theo Google, 12/2026).

Giữ bộ câu hỏi, tiêu chí, phiên bản prompt và hướng dẫn chạy **trong repo**, không chứa khóa hay dữ liệu khách. Kết quả nhạy cảm nếu có phải ở kho nội bộ có quyền truy cập; bài này chỉ dùng dữ liệu giả. Không để bộ đánh giá chỉ nằm trên **nền tảng eval** của hãng: Evals API/dashboard, Datasets, prompt optimizer và graders cho eval đã được OpenAI liệt kê ngừng ngày 30/11/2026 (theo OpenAI, 12/2026). Hướng dẫn trong repo phải chạy và chấm được qua API model hoặc công cụ khác kể cả khi nền tảng eval ngừng; vẫn cần model và quyền API còn hoạt động.

Đánh giá lại khi đổi model, prompt, công cụ hoặc có cập nhật ảnh hưởng tác vụ. OpenAI từng khuyên chạy lại eval cho tác vụ hình ảnh sau bản sửa lỗi mã hóa ảnh (theo OpenAI, 09/2026). Cùng tên model không thay thế việc kiểm chứng chất lượng hiện tại.

## Khi nào chưa cần

Bộ nhỏ có tiêu chí rõ giúp bạn ra quyết định trước khi đầu tư hệ thống lớn.

- **Mua nền tảng eval riêng** — chưa cần khi bộ câu hỏi và bảng chấm trong repo đủ quản lý; cần khi nhiều nhóm hoặc nhiều lần chạy khiến cách hiện tại không theo dõi nổi.
- **Cho AI chấm và tự duyệt deploy** — chưa cần khi tiêu chí còn mơ hồ hoặc ca quan trọng chưa được người kiểm; cần khi cách chấm đã được kiểm chứng, có ngưỡng dừng và quy trình phê duyệt phù hợp.

## Tìm trong project của bạn

1. Nhờ agent tìm test AI và chỗ dùng phản hồi giả (`mock`, `stub`, fixture). Ghi rõ test nào chỉ kiểm code, test nào có thể gọi model thật và tốn tiền.
2. Chọn một tác vụ, lập danh sách câu hỏi thường gặp và ca khó bằng dữ liệu giả. Ghi `[file bộ câu hỏi: ...] [tiêu chí: ...] [người duyệt: ...]`.
3. Yêu cầu cách chạy model thật phải tách riêng, chỉ chạy khi bạn duyệt môi trường và ngân sách. Chưa có lệnh trong repo thì giao agent bổ sung kế hoạch, không đoán lệnh để chạy.
4. Kiểm bảng kết quả có model/cấu hình, chất lượng, độ trễ, chi phí từng lượt và tổng. Đánh dấu thiếu thông tin thay vì chỉ xem tổng điểm xanh.
5. Kiểm hướng dẫn còn dùng được khi không đăng nhập nền tảng eval của hãng. Ghi đường dẫn file và cách đối chiếu hai lần chạy.

## Tự giải thích

### Vì sao phải duyệt tiêu chí trước khi thấy câu trả lời model mới?

Nếu thấy kết quả rồi mới đặt chuẩn, bạn dễ chọn chuẩn vừa đủ để model mình thích vượt qua. Chuẩn có trước khiến quyết định dựa vào nhu cầu shop và so sánh được qua các lần chạy.

### Vì sao tỷ lệ đạt cao vẫn có thể bị từ chối chuyển?

Một ca bịa giá hoặc hành động trái quyền có thể quan trọng hơn nhiều câu trả lời đúng. Vì vậy phải có ngưỡng riêng cho lỗi nghiêm trọng, cùng giới hạn thời gian và tiền.

## Trắc nghiệm

### Test app dùng `mockResponse = { answer: 'Hãy hỏi lại giá' }` và đã xanh. Bạn biết được gì?

- [ ] Model thật luôn biết hỏi lại khi thiếu giá
- [x] Code xử lý được phản hồi giả đó; chất lượng model thật chưa được kiểm
- [ ] Chi phí model mới bằng model cũ

**Giải thích:** Phản hồi đã do người viết test chọn sẵn. Model thật chưa tham gia, nên không có bằng chứng về hành vi hay tiền.

### Agent gửi bảng “19/20 đạt”, nhưng một ca bịa giá thuộc nhóm lỗi chặn. Nên quyết định gì?

- [x] Chưa chuyển, xử lý ca chặn và đánh giá lại theo tiêu chí đã duyệt
- [ ] Chuyển vì đa số đã đạt
- [ ] Xóa câu khó khỏi bộ nghiệm thu

**Giải thích:** Ca chặn có ý nghĩa riêng với shop. Loại ca trượt làm điểm đẹp hơn nhưng che mất rủi ro đã biết.

### Hai lần chạy không ghi prompt hoặc mức suy nghĩ. Model mới chậm hơn. Có kết luận ngay do model không?

- [ ] Có, chỉ tên model là đủ để so sánh
- [ ] Có nếu cả hai đều trả HTTP 200
- [x] Chưa; cần ghi cấu hình và chạy so sánh với điều kiện tương đương

**Giải thích:** Prompt và cấu hình cũng ảnh hưởng kết quả. HTTP 200 chỉ cho biết request thành công, không giải thích độ trễ.

### Hãng ngừng dashboard eval nhưng API model còn hoạt động. Cách chuẩn bị nào giữ được bộ nghiệm thu?

- [ ] Chỉ lưu ảnh chụp tổng điểm
- [x] Lưu câu hỏi, tiêu chí, prompt và hướng dẫn chạy độc lập trong repo
- [ ] Để toàn bộ câu hỏi trong tài khoản dashboard cũ

**Giải thích:** Dữ liệu và cách chạy có thể mang sang công cụ khác. Ảnh tổng điểm không đủ tái lập đầu vào và cách chấm.

## Kiểm tra không dùng AI

### App lớp học đổi model tóm tắt nhận xét. Model mới viết mượt hơn nhưng hay bỏ yêu cầu cần phụ huynh xác nhận. Bạn thiết kế nghiệm thu thế nào?

#### Đáp án

Dùng nhận xét giả với cả ca bình thường, thiếu thông tin và ca có yêu cầu xác nhận. Giáo viên duyệt tiêu chí không được bỏ yêu cầu đó trước khi chạy. Chạy model thật trên môi trường thử, ghi từng ca, model/cấu hình, độ trễ và tiền. Ca quan trọng trượt thì chưa chuyển; lưu bộ đánh giá trong repo để chạy lại sau khi sửa.

## Lỗi suy luận hay gặp

### “Model đứng đầu bảng xếp hạng thì chắc hợp app”

Bảng chung không đại diện chính sách shop và dữ liệu của bạn. Dùng kết quả trên bộ việc của app để quyết định, không lấy tên model làm bằng chứng nghiệm thu.

### “Cho agent tự chấm tốt là đủ”

Agent có thể chấm sai hoặc bỏ sót điều cấm. Founder duyệt tiêu chí, kiểm ca quan trọng và yêu cầu lý do kèm đầu ra để đối chiếu.

## Bài tập thực hành

Chuẩn bị bộ nghiệm thu trong nhánh thử, chưa gọi API tính tiền.

### Việc cần làm

1. Chọn tác vụ và nhờ agent soạn 20–50 câu bằng dữ liệu giả, có ca khó.
2. Duyệt điều bắt buộc, điều cấm, ca chặn và ngưỡng chất lượng/độ trễ/chi phí trước khi chạy.
3. Nhờ agent chuẩn bị mẫu kết quả có model/cấu hình và hướng dẫn chạy tách khỏi test phản hồi giả.
4. Tự chấm vài phản hồi mẫu viết tay để kiểm tiêu chí có rõ không; ghi đây chưa phải kết quả model thật.
5. Lưu bộ câu hỏi và hướng dẫn trong repo. Lập yêu cầu chạy thử có ngân sách để duyệt riêng.

### Kết quả đúng

Người khác đọc bộ câu hỏi và tiêu chí có thể chấm cùng cách; có ca chặn và chỗ ghi độ trễ, tiền. Bộ đánh giá không phụ thuộc riêng dashboard hãng. Chưa có kết quả thật thì không tuyên bố model đạt.

### Nhờ AI rà lại

```text
Chỉ báo cáo, không tự sửa, không gọi API, không đọc hay in khóa bí mật.
1. Bộ câu hỏi: đọc file trong repo, kiểm có dữ liệu giả, ca thường và ca khó; nêu ví dụ còn thiếu.
2. Tiêu chí: đối chiếu yêu cầu nghiệp vụ, kiểm người duyệt, ca chặn và ngưỡng chất lượng/độ trễ/chi phí trước khi chạy.
3. Khả năng lặp lại: kiểm mẫu kết quả có model/cấu hình và hướng dẫn chạy độc lập nền tảng eval; phân biệt test phản hồi giả với model thật.
Báo cáo đạt / chưa đạt / chưa xác minh kèm file:dòng; không coi phản hồi mẫu là bằng chứng model thật đã đạt.
```
