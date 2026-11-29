---
id: ai-inference-roadmap
title: Lộ trình 12 cấp độ hạ tầng AI và tối ưu suy luận
group: systems
prerequisites: [ai-cost-limits, system-tradeoffs, python-scripts]
priority: 2
stage: 4
format: 2
signals:
  - "vllm"
  - "sglang"
  - "kv_cache"
  - "quantization"
  - "tensorrt"
  - "cuda"
  - "nvidia-smi"
  - "llama.cpp"
---

## Nhắc lại

### Theo bài Hạn mức chi phí, vì sao văn bản dài tốn tiền hơn nhiều so với văn bản ngắn?

Vì nhà cung cấp AI tính tiền theo **token**. Đầu vào và đầu ra càng dài thì lượng tính toán và bộ nhớ GPU càng lớn, kéo theo chi phí tăng mạnh.

### Theo bài Đánh đổi độ phức tạp và chi phí, khi nào mới nên tự dựng hạ tầng thay vì dùng dịch vụ có sẵn?

Chỉ khi đã đo được giới hạn thật về chi phí, độ trễ hoặc bảo mật từ dịch vụ sẵn có, và có người chịu trách nhiệm vận hành phần hạ tầng đó.

## Đoán trước

Sản phẩm của bạn có tính năng hỏi đáp tài liệu dài. Hóa đơn API tăng nhanh nên bạn thuê máy chủ GPU để tự chạy mô hình mã nguồn mở. Lúc thử một mình thì ổn, nhưng khi 20 người hỏi cùng lúc, thời gian chờ chữ đầu tiên (TTFT) lên hơn 20 giây rồi máy chủ tràn bộ nhớ GPU (OOM) và sập. Vì sao phần cứng đắt tiền vẫn chậm và tràn VRAM nhanh như vậy?

### Đáp án

Chạy mô hình ở production không giống chạy script cho một người. Mỗi phiên hội thoại dài giữ một vùng **KV Cache** trên VRAM; 20 người cùng lúc làm VRAM đầy rất nhanh. Nếu thiếu **Continuous Batching** và **PagedAttention**, GPU vừa lãng phí bộ nhớ vừa phải chờ từng yêu cầu xong mới xử lý tiếp, khiến độ trễ tăng vọt.

## Ví dụ mẫu

Thay vì chỉ học cách gọi API của một mô hình, lộ trình 12 cấp độ (tổng hợp từ `@suraj_sharma14`) dạy bạn hiểu và xây dựng **hệ thống đứng phía sau cái API đó**. Ở quy mô doanh nghiệp chi 10 triệu USD/năm cho inference, tối ưu giảm 20% chi phí vận hành đồng nghĩa giữ lại 2 triệu USD mỗi năm.

1. **Nền tảng lập trình hệ thống:** C/C++, Rust, Python Performance Profiling, Linux Internals, kiến trúc bộ nhớ và khác biệt cơ chế xử lý giữa CPU, GPU, NPU.
2. **Kiến trúc phần cứng AI:** CUDA, Tensor Core, HBM3e, SM Occupancy, Hopper/Blackwell, Chiplet và công cụ giám sát GPU như `nvidia-smi`, DCGM.
3. **Cách mô hình AI vận hành:** Phân biệt **Prefill** (đọc prompt, nặng tính toán) và **Decode** (sinh từng token, nặng băng thông bộ nhớ), Attention, **KV Cache**, Mixture-of-Experts (MoE), ngữ cảnh dài.
4. **Triển khai production:** vLLM, SGLang, TGI, TensorRT-LLM; **Continuous Batching**, **PagedAttention** và kiểm soát cấu trúc đầu ra.
5. **Tối ưu bộ nhớ & KV Cache:** Prefix Caching, Chunked Prefill, lượng tử hóa KV Cache, phân bổ cache giữa GPU/CPU/SSD và tái sử dụng cache trong hội thoại nhiều lượt.
6. **Nén mô hình giảm chi phí:** FP4, FP8, INT8, AWQ, GPTQ, Sparsity, Mixed Precision — cân bằng chất lượng, tốc độ và tài nguyên.
7. **Tăng tốc sinh token:** Speculative Decoding, Draft-Target Pipeline, Medusa, EAGLE; Tensor, Pipeline, Expert và Sequence Parallelism.
8. **Tối ưu cấp độ GPU Kernel:** Triton, FlashAttention-3, CUDA Graph, Operator Fusion, tự viết Attention Kernel, phân tích hiệu năng bằng Nsight Compute và Roofline Model.
9. **Hệ thống inference phân tán:** Multi-node Serving, NVLink, InfiniBand, RDMA, phân tách cụm Prefill/Decode và tối ưu tài nguyên cho mô hình MoE.
10. **Quản trị chi phí & mở rộng:** Autoscaling với KEDA, xử lý Cold Start, tận dụng Spot GPU, tính chi phí mỗi token, theo dõi hiệu suất phần cứng và ngân sách inference.
11. **AI Gateway đáng tin cậy:** Model Routing, Fallback, Semantic Caching, Rate Limiting, Observability, Chaos Testing và quản lý độ trễ TTFT, ITL.
12. **Đưa AI ra khỏi data center & portfolio:** Chạy trên thiết bị bằng MLX, `llama.cpp`, WebGPU; tự dựng hệ thống inference, công bố benchmark, phân tích chi phí và viết bài kỹ thuật.

Chạy vLLM mặc định (dễ tràn VRAM khi nhiều người gửi prompt dài):

```bash
vllm serve meta-llama/Llama-3.3-70B-Instruct
```

Cấu hình production (cấp 4–7) kết hợp nén FP8, tái sử dụng cache, chia nhỏ Prefill và chạy song song nhiều GPU:

```bash
vllm serve meta-llama/Llama-3.3-70B-Instruct \
  --quantization fp8 \
  --enable-prefix-caching \
  --enable-chunked-prefill \
  --tensor-parallel-size ___ \
  --max-model-len 16384
```

Lệnh trên giảm gần nửa VRAM nhờ `fp8`, tránh tính lại system prompt nhờ `prefix-caching`, giữ độ trễ mượt nhờ `chunked-prefill`, và chia tải qua nhiều GPU bằng `tensor-parallel-size`.

## Tìm trong project của bạn

1. **Xác định tầng hiện tại:** Tìm toàn dự án `openai`, `anthropic`, `vllm`, `ollama`, `sglang`, `llama.cpp`. Ghi lại bạn đang gọi API hay tự host.
2. **Kiểm tra độ dài ngữ cảnh:** Mở file dựng prompt, xem app có gửi toàn bộ lịch sử chat không cắt gọn hay lặp lại system prompt dài không.
3. **Kiểm tra chỉ số độ trễ và chi phí:** Xem log đã tách riêng **TTFT** (thời gian tới chữ đầu tiên), **ITL** (khoảng cách giữa các token) và chi phí trên mỗi yêu cầu chưa.
4. **Rà soát tầng AI Gateway (cấp 11):** Kiểm tra đã có rate limit, fallback, caching hoặc routing theo độ khó tác vụ (model nhỏ cho việc dễ) chưa.
5. **Ghi lại kết quả:**
   - Cách chạy AI hiện tại: `[ API ngoài / Tự host với ... ]`
   - Tác vụ tốn token hoặc chậm nhất: `[ ... ]`
   - Đã đo TTFT, ITL và chi phí mỗi token chưa: `[ Có / Chưa ]`

## Tự giải thích

### Vì sao cần phân biệt pha Prefill và pha Decode (thậm chí tách cụm ở cấp 9)?

**Prefill** đọc toàn bộ đầu vào cùng lúc nên nghẽn tính toán (compute-bound) và quyết định TTFT. **Decode** sinh từng token và phải đọc lại trọng số cùng KV Cache mỗi bước nên nghẽn băng thông bộ nhớ (memory-bandwidth-bound) và quyết định ITL. Tách tối ưu (hoặc tách cụm ở quy mô lớn) giúp prompt dài không làm khựng người đang nhận chữ.

### Vì sao lộ trình lại đi từ phần cứng, engine cho tới tận AI Gateway và on-device?

Vì tối ưu inference là bài toán xuyên suốt. Phần cứng và kernel (cấp 1–2, 8) đặt trần tốc độ; engine, KV Cache và nén model (cấp 3–7) tăng thông lượng trên mỗi GPU; phân tán, autoscaling và AI Gateway (cấp 9–11) quyết định độ ổn định và chi phí mỗi token; còn chạy on-device (cấp 12) đưa chi phí máy chủ về gần bằng 0 cho tác vụ nhẹ.

### Vì sao nén mô hình (FP8, INT8, AWQ, GPTQ) luôn là bài toán đánh đổi?

Giảm độ chính xác trọng số giúp giảm VRAM và tăng tốc pha Decode, giảm số GPU cần thuê. Nhưng nén quá mạnh có thể làm giảm độ chính xác ở suy luận phức tạp hoặc tool calling, nên luôn phải đo bằng bộ benchmark thật.

## Trắc nghiệm

### Vì sao bộ nhớ GPU thường đầy nhanh khi tăng số người dùng đồng thời và độ dài hội thoại?

- [ ] Trọng số mô hình bị nhân bản riêng cho từng người dùng
- [x] Mỗi phiên hội thoại giữ KV Cache tăng theo độ dài ngữ cảnh và số người dùng
- [ ] CPU không kịp gửi JSON qua mạng
- [ ] Python tự ghi toàn bộ lịch sử ra ổ cứng

**Giải thích:** Trọng số mô hình dùng chung, nhưng KV Cache của từng phiên là riêng biệt và phình to theo độ dài ngữ cảnh cũng như số phiên chạy đồng thời.

### Dùng vLLM hoặc SGLang ở production giải quyết vấn đề gì so với vòng lặp `model.generate()` đơn giản?

- [x] Hỗ trợ Continuous Batching và PagedAttention để tận dụng GPU và quản lý KV Cache hiệu quả
- [ ] Tự động biến mô hình nhỏ thành mô hình thông minh hơn
- [ ] Không cần GPU vẫn chạy nhanh như cụm máy chủ lớn
- [ ] Loại bỏ hoàn toàn nhu cầu rate limit

**Giải thích:** Engine chuyên dụng xử lý ghép batch động và phân bổ bộ nhớ KV Cache ở cấp hệ thống; vẫn cần rate limit và kiểm soát chi phí.

### Ở cấp độ 11 (AI Gateway), chỉ số TTFT và ITL lần lượt đo điều gì?

- [ ] Tổng số GPU đang chạy và dung lượng ổ cứng trống
- [ ] Số lượng người dùng đăng ký và số lỗi 404
- [x] Thời gian chờ tới token đầu tiên (TTFT) và độ trễ giữa các token liên tiếp (ITL)
- [ ] Tỉ lệ nén FP8 và dung lượng file trọng số

**Giải thích:** TTFT (Time To First Token) phản ánh độ trễ pha Prefill và hàng đợi, còn ITL (Inter-Token Latency) phản ánh tốc độ sinh chữ ở pha Decode.

### Doanh nghiệp đang chi lớn cho inference muốn giảm 20% chi phí mà chưa cần viết CUDA kernel. Tổ hợp nào mang lại hiệu quả thực tế sớm nhất?

- [ ] Mua thêm màn hình và nâng cấp mạng Wi-Fi văn phòng
- [ ] Bắt đầu ngay bằng việc tự viết Attention Kernel từ đầu bằng CUDA
- [ ] Tắt toàn bộ hệ thống giám sát để tiết kiệm CPU
- [x] Bật Prefix/Semantic Caching, lượng tử hóa (FP8/AWQ), dùng Model Routing cho việc nhẹ và autoscaling/Spot GPU theo tải thật

**Giải thích:** Phần lớn mức tiết kiệm đến từ đúng cỡ model, caching, nén trọng số và quản trị tải (cấp 4–6, 10–11) trước khi cần tối ưu xuống tận kernel (cấp 8).

## Kiểm tra không dùng AI

### Tình huống: Hệ thống tự host mô hình 70B bằng vLLM trên 2 GPU bị phàn nàn rằng hễ có người dán tài liệu 20 trang, mọi người dùng khác đang chat câu ngắn đều bị đứng hình nhiều giây, đồng thời hóa đơn GPU ban đêm (lúc không có khách) vẫn giữ nguyên. Hãy nêu nguyên nhân và bốn hướng xử lý theo lộ trình 12 cấp độ.

#### Đáp án

Nguyên nhân: tài liệu 20 trang gây pha **Prefill** nặng chiếm trọn GPU làm kẹt pha Decode của người khác; và cụm GPU chạy cố định 24/7 không tự co giãn theo tải.

Bốn hướng xử lý:

1. **Bật Chunked Prefill & Prefix Caching (cấp 5):** chia nhỏ pha Prefill để xen kẽ với Decode, đồng thời tái sử dụng KV Cache cho phần prompt/tài liệu lặp lại.
2. **Lượng tử hóa FP8/AWQ và đặt trần ngữ cảnh (cấp 6):** giảm VRAM tiêu thụ để phục vụ nhiều phiên song song hơn.
3. **Autoscaling với KEDA + Spot GPU (cấp 10):** tự giảm số bản chạy GPU vào ban đêm và tối ưu xử lý Cold Start để cắt chi phí chết.
4. **Giám sát TTFT, ITL và GPU qua DCGM / AI Gateway (cấp 2, 11):** định tuyến câu hỏi đơn giản sang model nhỏ hơn và theo dõi chi phí trên mỗi token.

## Lỗi suy luận hay gặp

### "Cứ thuê GPU đắt nhất là mô hình tự động chạy nhanh"

- **Vì sao sai:** Thiếu Continuous Batching, PagedAttention, hoặc nghẽn ở cấu hình bộ nhớ sẽ khiến GPU đắt tiền vẫn có SM Occupancy thấp.
- **Cách sửa:** Đo bằng `nvidia-smi`, DCGM hoặc Nsight Compute để tìm đúng nút thắt (tính toán, băng thông bộ nhớ hay VRAM) trước khi nâng phần cứng.

### "Tự host mô hình mã nguồn mở luôn rẻ hơn gọi API"

- **Vì sao sai:** GPU thuê 24/7 tốn tiền cố định ngay cả khi vắng khách, cộng thêm chi phí kỹ sư vận hành, autoscaling và xử lý sự cố.
- **Cách sửa:** Tính tổng chi phí mỗi token (tiền GPU + công vận hành) ở lưu lượng thật trước khi chuyển khỏi API.

### "Phải biết viết CUDA kernel mới tối ưu được AI"

- **Vì sao sai:** Kernel (cấp 8) chỉ phát huy khi các tầng trên đã tối ưu. Phần lớn dự án tiết kiệm mạnh nhất từ cấp 4–6 và 10–11 (engine chuẩn, caching, lượng tử hóa, routing, autoscaling).
- **Cách sửa:** Đo đạc và tối ưu từ tầng ứng dụng, gateway, engine rồi mới xuống sâu hơn khi số liệu chứng minh cần thiết.

## Bài tập thực hành

Mục tiêu: lập hồ sơ chi phí và độ trễ hiện tại của các lời gọi AI trong dự án để biết mình đang ở đâu trên lộ trình 12 cấp độ. Chỉ đọc và đo, không sửa code.

### Việc cần làm

1. Liệt kê mọi tính năng gọi AI trong dự án (tên tính năng, model, API hay tự host).
2. Chọn tính năng dùng nhiều nhất, đo độ dài prompt trung bình, TTFT và tổng thời gian trả lời.
3. Kiểm tra tính năng đó có lặp system prompt dài hoặc gửi toàn bộ lịch sử không cắt gọn không.
4. Chọn hai cải tiến ở tầng nhẹ nhất (Model Routing sang model nhỏ, bật Prefix/Semantic Caching, đặt trần token, hoặc thử chạy local bằng `llama.cpp`/Ollama cho việc nhẹ).

### Kết quả đúng

Bạn có bảng tóm tắt các tính năng AI kèm model, độ dài prompt, TTFT và ít nhất hai phương án tối ưu dựa trên số liệu đo thật.

### Nhờ AI rà lại

```text
Chỉ báo cáo, không tự sửa, không chạy lệnh ghi/xóa/push, không đọc hay in khóa bí mật.
1. Danh sách lời gọi AI: cách kiểm: tìm toàn dự án các điểm gọi SDK/API hoặc inference engine (openai, anthropic, vllm, ollama, llama.cpp) và liệt kê file, dòng, tên model.
2. Ngữ cảnh và caching: cách kiểm: kiểm tra nơi ghép lịch sử chat hoặc system prompt, chỉ ra chỗ không giới hạn độ dài hoặc lặp phần đầu dài có thể bật caching.
3. Đo đạc và gateway: cách kiểm: kiểm tra đã có log TTFT/ITL, giới hạn max tokens, fallback hay model routing chưa.
Báo cáo từng điểm: đạt / chưa đạt / chưa xác minh, kèm bằng chứng và phần còn thiếu.
```
