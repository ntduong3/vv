# vn
web admin

## Cấu trúc

- `index.html`: khung chính của dashboard
- `assets/css`: CSS nền, layout, component dùng chung
- `assets/js/core`: file import thư viện và điều hướng menu
- `pages/<menu>`: mỗi menu có `html`, `css`, `js` riêng và được nạp trong `iframe`

## Chạy local

Mở trực tiếp `index.html` là chạy được. Không cần web server.

## JSON sản phẩm

- File dữ liệu mẫu: `assets/data/products.json`
- App luôn lưu tức thời vào `localStorage` để tránh mất dữ liệu trong phiên làm việc hiện tại.
- Có thể `Liên kết JSON` hoặc `Xuất JSON` để đọc/ghi file `.json` thật bằng trình duyệt hỗ trợ File System Access API.
- Nếu muốn dữ liệu dùng chung giữa nhiều máy khi deploy bằng GitHub Pages, mở trang `Sản phẩm` và cấu hình `GitHub Sync`.
- `GitHub Sync` sẽ ghi trực tiếp vào `assets/data/products.json` của repo thông qua GitHub Contents API.
- Không nhúng token vào source code. Chỉ nhập token trong giao diện khi chạy app.

## Deploy GitHub Pages

- Repo đã có thể publish như static site trên GitHub Pages.
- Sau khi push code lên GitHub, vào `Settings` > `Pages` và chọn `GitHub Actions` nếu dùng workflow trong `.github/workflows/deploy-pages.yml`.
- Khi mở từ máy khác, dữ liệu mới nhất sẽ được nạp từ `assets/data/products.json` nếu bạn đã bật `GitHub Sync` và đồng bộ thành công trước đó.
