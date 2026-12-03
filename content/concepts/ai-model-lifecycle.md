---
id: ai-model-lifecycle
title: "Model AI nghỉ hưu: chuyển trước khi app ngừng trả lời"
group: deploy
prerequisites: [environment-variables, automated-tests, ai-cost-limits]
priority: 2
stage: 3
format: 2
sources:
  - title: OpenAI — Trạng thái model và hướng dẫn chuyển đổi
    url: https://developers.openai.com/api/docs/deprecations
  - title: Anthropic — Lịch nghỉ hưu model
    url: https://platform.claude.com/docs/en/about-claude/model-deprecations
  - title: Google — Chỉ mục tài liệu Gemini, tra Models và Release notes
    url: https://aistudio.google.com/llms.txt
signals: ["AI_MODEL", "deprecated", "shutdown", "latest", "not_found_error"]
---

## Nhắc lại

### Đặt tên model trong biến cấu hình giúp gì khi cần thay đổi?

Bạn có một nơi để đổi và đối chiếu giữa bản thử với bản thật, thay vì tìm nhiều tên model viết cứng trong code. Phải kiểm bản đang chạy đã nhận cấu hình mới.

### Test dùng phản hồi AI giả đã xanh. Nó chứng minh model thật trả lời tốt chưa?

Chưa. Test đó kiểm code xử lý phản hồi. Chất lượng, độ trễ và chi phí của model thật cần đo riêng bằng những việc app thực sự làm.

## Đoán trước

Shop giả định dùng AI soạn nháp trả lời khách. Hãng đã báo lịch ngừng model, nhưng bạn nghĩ agent sẽ tự cập nhật. Tới hạn, mọi nháp đều lỗi. Agent đề xuất quay lại bản deploy tuần trước; bản đó vẫn gọi cùng model cũ. Rollback này có cứu được tính năng không?

### Đáp án

Không. Bản code cũ vẫn gọi dịch vụ đã tắt. Bạn cần chuyển sang model còn được hỗ trợ và đã thử tương thích, hoặc tạm để nhân viên soạn nháp thủ công. Lịch nghỉ hưu là việc phải chuẩn bị trước khi đến hạn.

## Ví dụ mẫu

Giống nhà cung cấp báo trước ngày ngừng bán một nguyên liệu, app cần người nhận thông báo và thử nguyên liệu thay thế. Hãng có thể đổi cả model lẫn **endpoint**, tức điểm nhận yêu cầu API, nên kiểm mỗi tên model là chưa đủ.

Phân biệt ba tình huống:

- **Deprecated:** đã thông báo nghỉ hưu, vẫn dùng được đến hạn; **shutdown:** không còn nhận yêu cầu qua API tiêu chuẩn (theo OpenAI, 12/2026). Đừng hiểu deprecated là đã tắt ngay, cũng đừng hiểu là dùng mãi được.
- **Retired:** tên trạng thái ngừng dùng của Anthropic; Messages API trả `404 not_found_error` khi gọi model đã nghỉ hưu (theo Anthropic, 12/2026). Mã lỗi này cần đối chiếu model và thông báo hãng, không tự kết luận mọi lỗi 404 đều do nghỉ hưu.
- **Alias:** tên đại diện có thể trỏ sang phiên bản khác. Với tên Gemini dạng `latest`, phiên bản phía sau được đổi theo lần phát hành (theo Google, 12/2026). App không sửa code vẫn có thể đổi hành vi; cần đo lại chi phí và độ trễ.

Bảng kiểm SAI của shop: “model chính vẫn trả lời, vậy chưa cần làm gì”. Bảng ĐÚNG hơn ghi cả đường lui. Đây là mẫu giả định, các tên trong ngoặc nhọn phải được xác minh trước khi dùng:

```text
Tính năng: soạn nháp trả lời về đổi hàng
Model chính: <mã model đã xác minh> | nơi đặt: AI_MODEL
Model dự phòng: <mã model còn hỗ trợ đã thử> | nơi đặt: AI_FALLBACK_MODEL
Endpoint hãng: <địa chỉ API thực tế> | nơi gọi: <file:dòng>
Người theo dõi: Lan | nguồn: trang deprecations đúng nền tảng đang dùng
Hạn tắt: <theo thông báo> | ngày chuyển: <trước hạn, có thời gian sửa>
Lần kiểm tiếp: <ngày trong lịch> | người duyệt bản thật: chủ shop
```

Nhờ agent gom tên model chính về một biến cấu hình `AI_MODEL`; model dự phòng có mục riêng, không để tên rải rác. Nếu dùng qua nền tảng trung gian, tra đúng lịch của nền tảng đó: lịch Anthropic và nền tảng đối tác có thể khác nhau (theo Anthropic, 12/2026).

Đặt lịch xem deprecations định kỳ, chẳng hạn mỗi tuần theo quy ước của shop và ngay khi có thông báo mới. Chốt ngày chuyển **trước hạn tắt**, người thực hiện và người duyệt. Đọc hướng dẫn chuyển để kiểm tham số, định dạng phản hồi và công cụ còn hợp lệ; đổi một chuỗi tên không bảo đảm tương thích.

Trên **môi trường thử**, chạy các **tác vụ đại diện** như đổi hàng trong hạn, ngoài hạn và thiếu ngày mua, dùng dữ liệu giả. So sánh câu trả lời, độ trễ, chi phí giữa hai model trước khi chuyển bản thật; đây cũng là hướng dẫn chuyển của OpenAI (theo OpenAI, 12/2026). Founder duyệt ngưỡng chấp nhận và bằng chứng, agent thực hiện thay đổi. Nếu chưa đạt thì sửa và thử lại trước hạn.

Lập lịch **theo dõi sau chuyển**: người trực xem lỗi API, câu trả lời sai quy định, thời gian chờ và tiền mỗi tác vụ; vượt ngưỡng đã duyệt thì dùng đường lui đã thử. Đường lui phải là **model còn được hỗ trợ**, không quay về model đã tắt. Bài này xử lý thay đổi **có lịch** của hãng; tình huống hãng sập hoặc mất hẳn quyền dùng AI nằm ở bài [Chuẩn bị khi không còn AI](/concepts/ai-fallback-control).

## Khi nào chưa cần

Một bảng và lịch nhắc có người chịu trách nhiệm là điểm bắt đầu phù hợp.

- **Tự động hóa theo dõi mọi hãng** — chưa cần khi app chỉ dùng một hãng và có người kiểm lịch; cần khi số tích hợp khiến việc rà thủ công bỏ sót thông báo.
- **Tự động chuyển model theo alias** — chưa cần khi chưa có bộ nghiệm thu và ngưỡng chi phí; cần khi đã kiểm được thay đổi và có quy trình duyệt trước khi phục vụ khách.

## Tìm trong project của bạn

1. Nhờ agent tìm `model:`, `AI_MODEL`, `latest` trong code và cấu hình mẫu không chứa bí mật; ghi file:dòng. Không đọc file khóa hay chép giá trị khóa vào chat.
2. Lập bảng cho model chính, model dự phòng và mọi tác vụ chạy nền. Ghi endpoint, SDK đang dùng và người theo dõi; để “chưa xác minh” nếu không có bằng chứng.
3. Đối chiếu trang deprecations và changelog đúng hãng, đúng nền tảng. Ghi trạng thái, hạn tắt hoặc “chưa có thông báo”, đường dẫn nguồn và ngày kiểm.
4. Giao agent lập danh sách tham số cần đổi, bộ tác vụ thử và đường lui. Bạn chọn ngày chuyển trước hạn tắt, người duyệt và ngưỡng dừng.
5. Ghi kết quả: `[model: ...] [hạn: ...] [ngày chuyển: ...] [người theo dõi: ...] [bằng chứng thử: ...] [đường lui: ...]`.

## Tự giải thích

### Vì sao phải kiểm model dự phòng dù bình thường app không gọi nó?

Nó cũng có lịch nghỉ hưu. Tới lúc model chính lỗi mới phát hiện đường lui đã tắt thì bảng dự phòng chỉ có giá trị trên giấy.

### Giữ nguyên alias có nghĩa là app giữ nguyên cách trả lời không?

Không. Tên đại diện có thể đổi đích. Cần ghi model thực tế nếu hãng cung cấp thông tin đó và chạy lại tác vụ đại diện; không suy ra chất lượng từ tên cấu hình.

## Trắc nghiệm

### Agent thấy `deprecated` và đề nghị tắt toàn bộ shop ngay. Bạn chọn gì?

- [ ] Đồng ý vì deprecated nghĩa là API đã ngừng
- [x] Kiểm hạn tắt và nền tảng, lên lịch thử rồi chuyển trước hạn
- [ ] Bỏ qua vì hôm nay vẫn trả lời được

**Giải thích:** Deprecated là cảnh báo có thời gian chuyển, không phải shutdown. Chờ lỗi mới sửa sẽ mất thời gian nghiệm thu.

### Cấu hình vẫn là `AI_MODEL=<alias latest>` nhưng câu trả lời đổi. Việc nào cần kiểm?

- [x] Phiên bản phía sau alias và thông báo hãng, rồi đo lại tác vụ đại diện
- [ ] Chỉ kiểm commit vì không sửa code thì model không thể đổi
- [ ] Chỉ tăng timeout, miễn không báo lỗi là đủ

**Giải thích:** Alias có thể đổi đích mà code không đổi. Tăng thời gian chờ không chứng minh câu trả lời hay chi phí đạt yêu cầu.

### Hết hạn model cũ, agent muốn rollback về cấu hình gọi đúng model đó. Bạn duyệt không?

- [ ] Duyệt vì bản cũ từng chạy tốt
- [ ] Duyệt nếu khóa API còn hạn
- [x] Không; dùng model còn hỗ trợ đã thử hoặc cách xử lý thủ công

**Giải thích:** Rollback code không khôi phục dịch vụ hãng đã tắt. Khóa còn hạn cũng không làm model sống lại.

### Bản thử gọi model mới không lỗi nhưng trả sai chính sách đổi hàng. Đã đủ để chuyển chưa?

- [ ] Đủ vì endpoint trả thành công
- [x] Chưa; cần đạt bộ tác vụ đại diện và ngưỡng chất lượng, độ trễ, chi phí
- [ ] Đủ nếu model được hãng khuyến nghị thay thế

**Giải thích:** Không lỗi kỹ thuật chưa chứng minh đúng nghiệp vụ. Khuyến nghị của hãng là đầu vào để thử, không thay nghiệm thu của shop.

## Kiểm tra không dùng AI

### App lớp học có model chính còn hoạt động, model dự phòng sắp tắt, endpoint chấm bài cũng được báo thay đổi. Bạn giao việc gì trước đợt tuyển sinh?

#### Đáp án

Kiểm kê cả hai model và endpoint, xác nhận lịch đúng nền tảng. Chọn đường dự phòng còn hỗ trợ, rà tham số, thử chấm bài giả theo tiêu chí của giáo viên trên môi trường thử. Chốt ngày chuyển trước hạn, người duyệt và người theo dõi sau chuyển. Không đợi model chính hỏng mới thử đường lui.

## Lỗi suy luận hay gặp

### “Agent viết app thì tự biết khi nào hãng tắt model”

Agent chỉ xử lý khi được giao việc và có nguồn. Ghi tên người theo dõi, ngày kiểm tiếp và bằng chứng trong bảng để tránh trách nhiệm bị bỏ trống.

### “Chuyển model chỉ là thay tên”

Tham số, phản hồi hoặc công cụ có thể khác. Yêu cầu agent chỉ ra phần phải sửa và kết quả thử trước khi duyệt, không chỉ ảnh chụp test xanh.

## Bài tập thực hành

Lập kế hoạch chuyển cho một tính năng AI, chưa thay cấu hình bản thật.

### Việc cần làm

1. Nhờ agent kiểm kê nơi đặt model và endpoint bằng code không chứa bí mật.
2. Bạn đối chiếu tài liệu hãng, điền trạng thái và nguồn cho cả model chính lẫn dự phòng.
3. Chọn tác vụ giả đại diện, ghi tiêu chí đạt, hạn chi phí và môi trường thử.
4. Ghi ngày chuyển, người duyệt, cách theo dõi và đường lui còn hỗ trợ. Chưa gọi API khi chưa duyệt chi phí chạy thử.

### Kết quả đúng

Có bảng không bỏ sót model dự phòng, kế hoạch chuyển trước hạn và cách kiểm đường lui. Mục chưa có nguồn được đánh dấu chưa xác minh; chưa sửa production hay gửi dữ liệu khách.

### Nhờ AI rà lại

```text
Chỉ báo cáo, không tự sửa, không gọi API, không đọc hay in khóa bí mật.
1. Kiểm kê: tìm AI_MODEL, model và endpoint trong code; đối chiếu bảng, nêu file:dòng còn thiếu.
2. Lịch chuyển: đối chiếu nguồn tôi cung cấp, chỉ ra hạn tắt, ngày chuyển và tham số chưa kiểm.
3. Nghiệm thu và đường lui: đọc kế hoạch thử, kiểm có tác vụ đại diện, ngưỡng chi phí và model còn hỗ trợ không.
Báo cáo đạt / chưa đạt / chưa xác minh, kèm bằng chứng; không đoán trạng thái model từ tên.
```
