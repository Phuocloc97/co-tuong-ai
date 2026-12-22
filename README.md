# Cờ Tướng AI Phước Lộc
Ứng dụng phân tích thế cờ bằng Pikafish NNUE WebAssembly, nhận diện chữ Hán/ảnh bàn cờ cục bộ. Chỉ dùng để luyện tập và nghiên cứu. Kiểm tra quân cờ và bên tới lượt trước khi sử dụng kết quả. Độ mạnh phụ thuộc thiết bị; cố định 30 giây, một luồng. PWA hỗ trợ iPhone Safari, lần đầu cần Internet (~50 MB).
Mã nguồn engine, thông tin build và giấy phép: [SOURCE](engine2026/SOURCE.md), [licenses](engine2026/licenses). Trọng số NNUE chỉ sử dụng phi thương mại khi chưa được cấp phép.

## Đấu với máy
Chọn bên đỏ hoặc đen, chạm quân và ô đích. Pikafish tự đánh sau 5 giây suy nghĩ; phân tích ảnh vẫn 30 giây. Có kiểm tra luật đi quân, chiếu, hết nước đi và hoàn tác một lượt. Chưa phân xử chuyên sâu luật lặp lại (trường chiếu, trường tróc).

## Bàn cờ v3
Điều khiển AI riêng từng bên, phân tích thế cờ sau nước đi, xem lại biên bản từng nước hoặc tự phát lại. Lưu/nhập/xuất biên bản JSON cục bộ. Nhập vị trí bằng ảnh hoặc FEN, sửa quân rồi chuyển sang bàn cờ. Mũi tên xanh là nước chính và mũi tên cam nét đứt là dự đoán trả lời. Không có kho cờ đám mây, bộ khai cuộc trực tuyến hoặc chấm lỗi toàn ván.

## Tự nhận diện v4
Tải/chụp ảnh ngay tại bàn cờ. Dò lưới tự động bằng chiếu ảnh theo hai trục, xoay, tìm bề mặt và hiệu chỉnh phối cảnh; nhận quân qua mẫu chữ. Nếu thế cờ hợp lệ, chuyển trực tiếp sang phân tích. Có Đổi lượt và Sửa quân. Kiểm thử trên ảnh mẫu và các biến thể tổng hợp (ảnh có giao diện xung quanh, xoay 180 độ, xoay nhẹ, phối cảnh và giữa trận). Với ảnh thật/chữ lạ có thể cần chụp lại hoặc sửa quân; không cam kết nhận đúng mọi ảnh.

## Nhận diện v5
Cải thiện nhận dạng quân viền nổi, chữ thư pháp và các nét trang trí trên bàn. Chỉ lưu đặc trưng chữ dùng cho nhận dạng, không lưu ảnh người dùng trong repository. Kiểm tra các ô hợp lệ của Sĩ, Tượng và Tốt để giảm nhận nhầm. Đã kiểm thử ảnh mẫu thực tế 14 quân và các biến thể cắt, giảm sáng, thu nhỏ.

## Tốc độ và Máy đi v6
Bản WebAssembly đa luồng được bật khi trình duyệt hỗ trợ cross-origin isolation; tối đa hai luồng trên iPhone/iPad, tối đa bốn trên máy tính. Tự dùng một luồng nếu không hỗ trợ hoặc khởi tạo thất bại. Dùng service worker thêm COOP/COEP trong HTTPS, tự tải lại một lần lúc rảnh để bật hỗ trợ. Tự nạp engine khi rảnh; dùng lại engine giữa lượt. Chế độ đấu tự tính khoảng 2,4–3,8 giây tùy số quân và số luồng; phân tích sâu vẫn 30 giây. Nút Máy đi thực hiện kết quả từ Pikafish ở thế hiện tại hoặc bắt đầu tìm nước nếu chưa có, kể cả sau khi nhận diện ảnh. Chưa đo trực tiếp tốc độ trên iPhone thật.
