# Gia phả dòng tộc Lc

Ứng dụng web quản lý, lưu trữ và tra cứu gia phả theo dạng cây. Dự án sử dụng **React + TypeScript + Vite** ở giao diện, **Supabase** làm nơi lưu trữ dữ liệu và xác thực người dùng; có thể triển khai giao diện web trên **Cloudflare Workers**.,,,,,

Ứng dụng hướng tới việc số hóa gia phả giấy, giúp các thành viên tra cứu thông tin, xem quan hệ huyết thống, quản lý nhiều nhánh và lưu giữ dữ liệu qua nhiều thế hệ.

> **Lưu ý về dữ liệu:** Dữ liệu gia phả chính thức được lưu trong Supabase của chủ sở hữu triển khai. Mã nguồn công khai không chứa dữ liệu riêng tư hoặc khóa bí mật của dự án. Khi tự triển khai, bạn phải kết nối một Supabase project do mình quản lý.nnnhh

## Tính năng chính

### Quản lý và tra cứu gia phả
- Hiển thị cây gia phả theo thế hệ và các nhánh.
- Tra cứu thành viên theo tên; hỗ trợ tìm kiếm không dấu.
- Xem hồ sơ và thông tin quan hệ của từng người.
- Thể hiện quan hệ cha, mẹ, vợ, chồng, con; hỗ trợ trường hợp nhiều hôn phối và con nối theo mẹ.
- Tra cứu quan hệ, cách xưng hô và các thông tin liên quan giữa thành viên.
- Theo dõi thông tin ngày sinh, ngày mất và ngày giỗ theo dữ liệu đã nhập.

### Quản trị và bảo đảm dữ liệu
- Phân quyền Admin và Thành viên.
- Thành viên gửi đề xuất chỉnh sửa; Admin xem xét và quyết định cập nhật.
- Ghi nhật ký thay đổi để theo dõi và đối chiếu.
- Kiểm tra tính hợp lệ của dữ liệu trước khi nhập và trước các thao tác xuất bản.
- Các quy tắc kiểm tra gồm mã định danh trùng, liên kết cha mẹ, logic thế hệ, hôn phối, mốc thời gian, vòng lặp quan hệ và tính nhất quán số liệu khi xuất.
- Không tự động thay thế dữ liệu gia phả chính thức bằng dữ liệu minh họa khi Supabase trống hoặc gặp lỗi.

### Xuất và in phả đồ
Hiện có hai kiểu xuất chính:

1. **Xuất bản in gia phả:** bố cục hàng ngang theo đời, phù hợp với phương án in khổ lớn.
2. **Xuất phả đồ trực quan:** bố trí theo nhánh, cha nằm giữa các con; định hướng xuất toàn bộ cây thành một ảnh PNG duy nhất, tự mở rộng kích thước theo nội dung thay vì ép vào khổ 120 × 240 cm.

Bản xuất trực quan đang được hoàn thiện. Kích thước ảnh thực tế phụ thuộc số thành viên, số thế hệ và độ rộng của các nhánh. Nên thực hiện xuất ảnh trên máy tính có bộ nhớ và trình duyệt đủ khả năng xử lý canvas lớn; cần kiểm tra ảnh sau khi tải về trước khi gửi in.

## Công nghệ sử dụng

- **Frontend:** React 19, TypeScript, Vite 6.
- **Giao diện và biểu tượng:** Tailwind CSS, Lucide React.
- **Cơ sở dữ liệu và xác thực:** Supabase.
- **Triển khai giao diện:** Cloudflare Workers / Workers Builds.
- **Kiểm tra mã nguồn:** TypeScript, Vite build và script kiểm tra dữ liệu CSV.

## Cấu trúc thư mục

```text
.
├── public/                 # Tài nguyên tĩnh, hình ảnh và biểu tượng
├── src/
│   ├── components/         # Các thành phần giao diện
│   ├── utils/              # Xử lý dữ liệu, bố cục cây và xuất ảnh
│   └── ...                 # Ứng dụng và cấu hình giao diện
├── data/                   # Dữ liệu CSV minh họa
├── docs/                   # Ảnh minh họa và tài liệu
├── scripts/                # Kiểm tra dữ liệu và kiểm thử
├── supabase/
│   └── schema.sql          # Cấu trúc cơ sở dữ liệu và chính sách truy cập
├── .env.example            # Mẫu biến môi trường
└── package.json
```

## Yêu cầu

- Node.js 18 trở lên (khuyến nghị bản LTS đang được hỗ trợ).
- npm.
- Một Supabase project riêng.
- Tài khoản Cloudflare nếu muốn triển khai lên Cloudflare Workers.

## Cài đặt và chạy trên máy

### 1. Lấy mã nguồn

```bash
git clone https://github.com/lecongsang2012-source/gia-pha-tree.git
cd gia-pha-tree
npm install
```

### 2. Tạo và cấu hình Supabase

1. Tạo một project Supabase mới.
2. Mở **SQL Editor**.
3. Chạy nội dung file `supabase/schema.sql` để tạo cấu trúc dữ liệu và các chính sách truy cập.
4. Trong phần **Project Settings → API**, lấy Project URL và publishable key (hoặc anon key tương thích với cấu hình dự án).

Không dùng Service Role Key ở phía trình duyệt. Khóa Service Role có quyền cao và chỉ được sử dụng trong môi trường máy chủ an toàn nếu có chức năng máy chủ tương ứng.

### 3. Cấu hình biến môi trường

Sao chép `.env.example` thành `.env` rồi điền thông tin Supabase:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_ADMIN_EMAIL=
VITE_MEMBER_EMAIL=
```

Ý nghĩa:
- `VITE_SUPABASE_URL`: URL của Supabase project.
- `VITE_SUPABASE_ANON_KEY`: publishable/anon key dùng ở phía trình duyệt.
- `VITE_ADMIN_EMAIL`: định danh tài khoản Admin theo cấu hình ứng dụng.
- `VITE_MEMBER_EMAIL`: định danh tài khoản Thành viên theo cấu hình ứng dụng.

Các biến có tiền tố `VITE_` được đưa vào mã frontend khi build. Không đặt mật khẩu, Service Role Key hoặc bí mật máy chủ vào các biến này.

### 4. Tạo tài khoản và phân quyền

Tạo tài khoản người dùng trong **Supabase → Authentication → Users**, sau đó cấu hình vai trò theo cơ chế phân quyền của ứng dụng và chính sách trong database.

- Tài khoản Admin dành cho người quản lý dữ liệu.
- Tài khoản Thành viên dành cho người tra cứu và gửi đề xuất theo quyền được cấp.

Không sử dụng mật khẩu mẫu hoặc thông tin đăng nhập công khai. Hãy tự tạo mật khẩu mạnh và chỉ chia sẻ tài khoản dùng chung khi thật sự cần thiết.

### 5. Chạy ứng dụng và kiểm tra

```bash
npm run dev
```

Mở địa chỉ localhost do Vite hiển thị trong terminal.

Trước khi triển khai, chạy:

```bash
npm run validate
npm test
npm run build
```

Lệnh build thực hiện kiểm tra CSV, kiểm tra kiểu TypeScript và đóng gói ứng dụng bằng Vite. Nếu build báo lỗi, cần xử lý hết lỗi chặn trước khi deploy.

## Triển khai lên Cloudflare Workers

Repository được triển khai bằng **Cloudflare Workers Builds** kết nối với GitHub.

Thiết lập tham khảo trong Cloudflare Dashboard:

1. Vào **Workers & Pages → Create → Connect to Git**.
2. Chọn repository `lecongsang2012-source/gia-pha-tree`.
3. Chọn nhánh triển khai `main`.
4. Cấu hình:
   - Root directory: `/`
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
5. Khai báo các biến frontend cần thiết trong phần cấu hình build:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_ADMIN_EMAIL`
   - `VITE_MEMBER_EMAIL`
6. Lưu cấu hình và chạy build/deploy.

Sau mỗi lần cập nhật mã nguồn trên `main`, Cloudflare Workers Builds sẽ thực hiện quy trình theo cấu hình đã thiết lập. Chỉ coi là triển khai thành công khi build hoàn tất và phiên bản Worker mới đã được phát hành.

> Các API dạng serverless trong thư mục `api/` của dự án có thể phụ thuộc nền tảng triển khai. Nếu sử dụng chức năng nhắc giỗ, gửi email hoặc keep-alive, cần kiểm tra và cấu hình riêng runtime/cron tương thích với nền tảng đang chạy; không mặc định rằng các API route kiểu Vercel tự hoạt động trên Cloudflare Workers.

## Dữ liệu gia phả và dữ liệu minh họa

Thư mục `data/` có thể chứa CSV minh họa để kiểm tra giao diện và quy trình nhập dữ liệu. Trước khi sử dụng thực tế:

1. Sao lưu dữ liệu hiện có.
2. Chuẩn bị CSV theo đúng cấu trúc cột của file mẫu.
3. Kiểm tra file bằng:

```bash
node scripts/validate-csv.mjs <duong-dan-file.csv>
```

4. Đăng nhập Admin và sử dụng chức năng nhập dữ liệu; kiểm tra phần so sánh trước khi xác nhận lưu.

**Không nhập dữ liệu minh họa vào cơ sở dữ liệu chính thức. Không xóa hoặc ghi đè dữ liệu thật nếu chưa có bản sao lưu và chưa xác nhận rõ phạm vi thao tác.**

## Ảnh minh họa

Các ảnh trong thư mục `docs/` minh họa giao diện và dữ liệu mẫu của dự án. Dữ liệu trong ảnh không đại diện cho dữ liệu gia phả riêng tư của bất kỳ dòng họ nào đang triển khai.

## Đóng góp và báo lỗi

Nếu phát hiện lỗi hoặc muốn đề xuất tính năng, hãy tạo GitHub Issue kèm:
- Mô tả thao tác dẫn đến lỗi.
- Kết quả mong đợi và kết quả thực tế.
- Ảnh chụp màn hình hoặc log lỗi (che email, thông tin cá nhân và khóa truy cập).
- Môi trường sử dụng: trình duyệt, thiết bị và thời điểm xảy ra lỗi.

Khi sửa mã nguồn, nên kiểm tra `npm test` và `npm run build` trước khi commit.

## Giấy phép

Xem nội dung file [LICENSE](LICENSE) để biết điều kiện sử dụng, sửa đổi và phân phối dự án.
