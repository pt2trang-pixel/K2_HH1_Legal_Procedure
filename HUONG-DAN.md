# Hướng dẫn cập nhật

## Xem

- **Trên GitHub:** mở kho, bảng tóm tắt nằm ngay trang đầu (README.md).
- **Trang đầy đủ:** mở `dist/k2-hh1.html`, bấm nút tải về, rồi mở tệp bằng trình duyệt. Trang không cần mạng và không gửi dữ liệu đi đâu.

## Cập nhật bằng trang (không cần biết code)

1. Mở trang, bấm vào mục cần sửa, đổi trạng thái, hạn, người phụ trách hoặc ghi chú.
2. Bấm **Tải tệp dữ liệu** ở cuối màn hình để lấy `tracker.json`.
3. Trên GitHub, vào thư mục `data`, chọn **Add file**, **Upload files**, thả `tracker.json` vào rồi **Commit changes**.
4. Khoảng một phút sau, README và `dist/k2-hh1.html` tự cập nhật.

Trước khi sửa, hãy tải bản `dist/k2-hh1.html` mới nhất. Nếu sửa trên bản cũ, tệp tải lên sẽ ghi đè thay đổi của người khác.

## Cập nhật trực tiếp

Sửa `data/tracker.json` trên GitHub. Ngày viết dạng `YYYY-MM-DD`. Trạng thái là một trong: `chua_cap_nhat`, `chua_bat_dau`, `dang_lam`, `cho_ben_ngoai`, `vuong`, `xong`.

Một mục chỉ được ghi `xong` khi có bằng chứng (`bangChung`), kết quả quyết định (`ketQua`) hoặc ghi chú (`ghiChu`), tùy loại mục. Dữ liệu sai sẽ bị chặn, lỗi hiện ở thẻ **Actions**.

Năm thủ tục với cơ quan nhà nước nằm trong danh sách `thuTuc`. Khi quy định thay đổi, sửa bước, thời hạn, căn cứ và ngày hiệu lực tại đó. Phần này chỉ sửa được trong tệp dữ liệu, không sửa trên trang.

## Bảo mật

Dữ liệu có nội dung từ dự thảo JVA. Giữ kho riêng tư, chỉ mời người cần biết, không bật GitHub Pages. Không đưa bản quét GCN, JVA hoặc giấy tờ cá nhân vào kho; chỉ ghi đường dẫn đến nơi lưu có phân quyền.

## Chạy trên máy

Cần Node.js 20 trở lên: `npm test` và `npm run build`. Không có thư viện phụ thuộc.
