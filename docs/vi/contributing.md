# Đóng góp cho svgdiagram

[Hướng dẫn chính](../vi.md) · [Tên trường và tùy chọn](./vocabulary.md) · [Hướng dẫn tiếng Anh](../../CONTRIBUTING.md)

Chúng tôi hoan nghênh mọi đóng góp, đặc biệt là mẫu sơ đồ mới, cải tiến bố cục và các bản sửa lỗi.

## Thiết lập môi trường phát triển

Dùng Node.js 22 trở lên để cài đặt. Chương trình cũng chạy được với Node.js 20.6 trở lên hoặc Bun. Khi npm kiểm tra nghiêm ngặt phiên bản môi trường chạy, một gói phụ thuộc yêu cầu Node.js 22.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram
npm install
npm run test:quick
```

Với các thay đổi hằng ngày, lệnh kiểm thử nhanh sẽ dựng dự án và kiểm tra danh mục, SDK, CLI cùng máy chủ MCP. Để chạy toàn bộ bộ kiểm thử, hãy chạy `npm run build` rồi `npm test`. Bộ kiểm thử đầy đủ còn kết xuất mọi ví dụ đã dịch bằng tối đa hai tiến trình và báo tiến độ theo từng ngôn ngữ.

Người bảo trì có thể chạy `npm run release:prepare` để dựng dự án một lần, đóng gói và chạy toàn bộ kiểm thử trên các tệp đã giải nén. Gói đã xác minh và giá trị kiểm tra SHA-256 được lưu trong `releases/`. Chạy `npm run release:publish -- --dry-run` để xem trước nội dung sẽ tải lên. Lệnh `npm run release:publish` đối chiếu giá trị kiểm tra rồi phát hành chính gói đó. Nếu có thay đổi, hãy chạy lại bước chuẩn bị.

Dùng React và React DOM thuộc cùng một dòng phiên bản. Trước khi nâng cấp, ngoài các kiểm thử trên Node, hãy chạy `NODE_ENV=production bun test test/oss.test.mjs`. React DOM 19.3.1 từng không tải được trên Bun 1.3.8 trong chế độ sản xuất. Chúng tôi đã xác minh phiên bản 19.2.9 trên Bun 1.3.8 và 1.3.14.

## Đóng góp mẫu sơ đồ mới

Mỗi mẫu có thư mục riêng trong `library/<id>/`.

```text
library/<id>/
  design.json        # siêu dữ liệu id, title, description, usageNote, categories, sourceFile
  <id>.jsx           # thành phần bố cục SVG viết bằng React, nhập từ "svgdiagram-ai/kit"
  stable.js          # responseSchema, validate(), systemInstruction, options, render()
  fixtures/
    canonical.json   # ví dụ chính chạy được, hiển thị bằng `node bin/svgdiagram.js design <id>`
    minimum.json     # số lượng mục hợp lệ nhỏ nhất
    maximum.json     # số lượng mục hợp lệ lớn nhất, điền đủ mọi trường trong lược đồ
    long-words.json  # kiểm thử sức chịu đựng với từng chuỗi ký tự dài liền nhau
    uneven.json      # các mục có nhãn dài ngắn chênh lệch nhau
    unicode.json     # ký tự Latinh có dấu
```

### Quy tắc mọi mẫu phải tuân thủ

1. **Chỉ nhập từ `"react"`, `"svgdiagram-ai/kit"` và các tệp cùng thư mục.** Không nhập từ đường dẫn nội bộ `src/` hoặc mô-đun trên mạng.
2. **Dùng tên trường và tùy chọn chung trong [`docs/vocabulary.md`](./vocabulary.md).**
3. **Đảm bảo đo được văn bản và tránh chồng lấn.** Đo nhãn bằng `measureText` và `wrapLines` trong `svgdiagram-ai/kit` để xác định chính xác chiều rộng của khung.
4. **Hỗ trợ giao diện sáng và tối cùng cả 4 phông chữ đi kèm.** Đọc màu từ `useTheme()`. Tránh ghi cố định các mã màu thập lục phân chỉ phù hợp với giao diện sáng.
5. **Từ chối mọi dữ liệu đầu vào không hợp lệ.** Hàm `validate()` phải phát sinh lỗi nếu dữ liệu vi phạm `responseSchema`, bao gồm `maxLength`, `minItems`, `maxItems`, `required`, `enum` và các giới hạn số.

### Bản địa hóa mẫu mới

Dữ liệu kiểm thử chuẩn cung cấp ví dụ tiếng Anh. Với từng ngôn ngữ khác trong `src/library/diagram-languages.js`, hãy thêm ID mẫu vào các tệp sau trong `src/library/`. Mỗi chỉ mục tiêu đề và tệp ví dụ đã dịch phải chứa đúng tập hợp ID đã xuất bản.

- Đặt tên mẫu trong `titles/<tag>.js`, còn phần mô tả và ghi chú sử dụng trong `descriptions/<tag>.js`.
- Đặt tiêu đề ví dụ đã dịch trong `example-titles/<tag>.js`. Trong `examples/<tag>.json`, ánh xạ từng chuỗi hiển thị của dữ liệu kiểm thử chuẩn sang bản dịch, kể cả tiêu đề và các tên thương hiệu giữ nguyên. Giữ nguyên khóa lược đồ, ID, số liệu, đơn vị và tham chiếu.
- Thêm tên trường, nhãn tùy chọn và nhãn của từng giá trị lựa chọn mới vào `fields/<tag>.js`. Lưu các chú thích có sẵn trong `labels/<tag>.js` và dịch trước khi đo văn bản. Giữ nguyên văn bản người dùng nhập.

### Thêm ngôn ngữ

- Thêm thẻ ngôn ngữ và tên hiển thị vào `src/library/diagram-languages.js`. Tạo các tệp danh mục nêu trên cho mọi mẫu đã xuất bản. Dùng cùng một thẻ cho tên tệp và `--language`.
- Thêm tên danh mục và từ khóa tìm kiếm vào `src/library/search/<tag>.js`. Nhập và đăng ký bộ từ vựng đó trong `src/library/search/vocabulary.js`.
- Thêm `bin/messages/<tag>.json` cho CLI và giữ nguyên mọi phần giữ chỗ. Từ README, liên kết đến bản dịch đầy đủ của hướng dẫn. Liệt kê ngôn ngữ trong cả `SKILL.md` và `skills/svgdiagram/SKILL.md`.
- Dịch `docs/<tag>.md`, `docs/<tag>/contributing.md` và `docs/<tag>/vocabulary.md`. Liên kết các tài liệu này với nhau và thêm ngôn ngữ vào các hướng dẫn tiếng Anh. Khi thêm trường hoặc tùy chọn, hãy cập nhật định nghĩa tiếng Anh và mọi bản dịch cùng lúc. Giữ nguyên tên, kiểu và vị trí từng hàng để trình kiểm tra có thể đối chiếu.
- Dựng dự án và chạy các kiểm thử ở trên. Dùng thẻ mới để kiểm tra tìm kiếm, tệp SVG đã lưu và thao tác kết xuất qua đường ống. Thử cả bốn phông chữ với ví dụ dài và ngắn. Kiểm tra hình dạng chữ và khung bao.

### Xác thực mẫu trên máy của bạn

Chạy trình kiểm tra đi kèm trước khi mở pull request. Thay ID trong ví dụ bằng ID mẫu của bạn và dùng cùng phiên shell cho các lệnh xem trước bên dưới.

```bash
id=swot-quadrant-letter-badges-bullets
npm run check -- "$id" --language vi
```

Lệnh `npm run check` biên dịch mẫu `.jsx`, xác thực `design.json`, đối chiếu tên trường và tùy chọn với `docs/vocabulary.md`, đồng thời kiểm tra xem `validate()` có từ chối các biến thể không hợp lệ đã chọn của `maximum.json` hay không. Mỗi bộ dữ liệu kiểm thử được kết xuất ở cả chế độ `light` và `dark` với đủ bốn phông chữ (`inter`, `source-sans-3`, `archivo`, `barlow-condensed`).

Với `check`, `--language` chỉ thay đổi ngôn ngữ thông báo. Hãy dựng lại dự án sau khi thêm mẫu hoặc dịch danh mục. Để xem trước ví dụ đã dịch, truyền cùng một thẻ ngôn ngữ cho `design` và `render`.

```bash
node bin/svgdiagram.js design "$id" --language vi --example > /tmp/example-vi.json
node bin/svgdiagram.js render "$id" --language vi --parameters /tmp/example-vi.json --out /tmp/preview-vi.svg
```

### Kết xuất bản xem trước

Trước khi gửi, hãy xem ví dụ đã dịch trong trình duyệt ở cả chế độ sáng và tối. Để kiểm tra bản gốc tiếng Anh, dùng `--language en` cùng `--parameters "library/$id/fixtures/canonical.json"`.

```bash
node bin/svgdiagram.js render "$id" \
  --language vi --parameters /tmp/example-vi.json \
  --out /tmp/preview-light.svg

node bin/svgdiagram.js render "$id" \
  --language vi --parameters /tmp/example-vi.json \
  --appearance dark \
  --out /tmp/preview-dark.svg
```

Đính kèm ảnh chụp màn hình kết quả ở cả chế độ sáng và tối vào phần mô tả pull request để người rà soát có thể nhanh chóng đánh giá kiểu chữ, khoảng cách và độ cân đối của bố cục.

## Giấy phép

Khi gửi pull request, bạn đồng ý cấp phép cho phần đóng góp của mình theo [giấy phép AGPL-3.0 kèm điều khoản về quyền sử dụng sản phẩm đầu ra (Output Grant)](../../LICENSE) của kho mã này.
