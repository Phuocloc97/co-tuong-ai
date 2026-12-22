# Cờ Tướng AI Phước Lộc
Ứng dụng phân tích thế cờ bằng Pikafish NNUE WebAssembly, nhận diện chữ Hán/ảnh bàn cờ cục bộ. Chỉ dùng để luyện tập và nghiên cứu. Kiểm tra quân cờ và bên tới lượt trước khi sử dụng kết quả. Độ mạnh phụ thuộc thiết bị; cố định 30 giây, một luồng. PWA hỗ trợ iPhone Safari, lần đầu cần Internet (~50 MB).
Mã nguồn engine, thông tin build và giấy phép: [SOURCE](engine2026/SOURCE.md), [licenses](engine2026/licenses). Trọng số NNUE chỉ sử dụng phi thương mại khi chưa được cấp phép.

## Đấu với máy
Chọn bên đỏ hoặc đen, chạm quân và ô đích. Pikafish tự đánh sau 5 giây suy nghĩ; phân tích ảnh vẫn 30 giây. Có kiểm tra luật đi quân, chiếu, hết nước đi và hoàn tác một lượt. Chưa phân xử chuyên sâu luật lặp lại (trường chiếu, trường tróc).
