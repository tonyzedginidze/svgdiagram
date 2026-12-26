# Vẽ sơ đồ bằng SVG Diagram

[English](../README.md) · [简体中文](./zh-Hans.md) · [Deutsch](./de.md) · [Español](./es.md) · [Français](./fr.md) · [Português (Brasil)](./pt-BR.md) · [日本語](./ja.md) · [Bahasa Indonesia](./id.md) · [繁體中文](./zh-Hant.md) · **Tiếng Việt** · [한국어](./ko.md) · [Italiano](./it.md) · [Nederlands](./nl.md) · [Türkçe](./tr.md) · [Polski](./pl.md)

[Tài liệu API](https://docs.svgdiagram.ai/vi/templates/) · [Giấy phép](../LICENSE) · [Đóng góp](./vi/contributing.md) · [Tên trường và tùy chọn](./vi/vocabulary.md)

**1.073 mẫu SVG thuộc 27 danh mục.** Tác nhân AI chọn bố cục và cung cấp dữ liệu JSON. Bộ kết xuất trên máy tạo một sơ đồ vectơ độc lập có nhúng phông chữ.

[Vì sao nên dùng SVG Diagram?](#vì-sao-nên-dùng-svg-diagram) · [Tạo SVG ngay trên máy](#tạo-svg-ngay-trên-máy) · [Ngôn ngữ và ví dụ](#ngôn-ngữ-và-ví-dụ) · [Bộ sưu tập mẫu](#bộ-sưu-tập-mẫu) · [Thiết lập MCP](#thiết-lập-mcp) · [Kỹ năng cho tác nhân](#kỹ-năng-cho-tác-nhân) · [CLI](#cli) · [JavaScript SDK](#javascript-sdk) · [Đóng góp](#đóng-góp) · [Trình chỉnh sửa trên web và các tiện ích tích hợp](#trình-chỉnh-sửa-trên-web-và-các-tiện-ích-tích-hợp) · [Giấy phép](#giấy-phép)

## Vì sao nên dùng SVG Diagram?

Tác nhân lập trình có thể đọc kho mã và mô tả kiến trúc dự án. Khi tự viết SVG hoặc chuẩn bị [sơ đồ Mermaid](https://svgdiagram.ai/vi/agents#difference-title) để xuất bản, bạn còn phải chọn vị trí, khoảng cách và chỗ ngắt dòng. SVG Diagram đo từng nhãn bằng chính phông chữ sẽ dùng và tự động đặt nhãn vào đúng vị trí. Cùng nội dung và thiết lập sẽ cho ra cùng một sơ đồ.

- Các **mẫu** gồm kiến trúc hệ thống, hình chiếu trục đo đều, lưu đồ, dòng thời gian, lộ trình, ma trận, biểu đồ, phễu, chu trình, sơ đồ tổ chức, bản đồ tư duy, sơ đồ so sánh, hình giải phẫu và bản đồ địa lý.
- Sau khi cài đặt, CLI, máy chủ MCP dùng stdio, kỹ năng của tác nhân và SDK JavaScript đều hoạt động **ngay trên máy**. Bạn không cần kết nối mạng, khóa API hay trình duyệt chạy ở chế độ không giao diện để kết xuất sơ đồ.
- Bộ kết xuất đo văn bản bằng **Inter, Source Sans 3, Archivo hoặc Barlow Condensed** và chỉ nhúng những ký tự đã dùng ở định dạng WOFF2. Bạn có thể chọn biểu tượng Tabler hoặc logo gốc của các thương hiệu trong bộ `thesvg-color`.
- Chọn `clean`, `mono` hoặc `color` trong chế độ sáng hoặc tối. Bạn có thể đặt bảng màu bằng mã thập lục phân và xuất sơ đồ với nền trong suốt.

Bạn thích làm việc trên trình duyệt? [Duyệt mẫu, chỉnh sửa và tải tệp SVG hoặc PNG](https://svgdiagram.ai/vi) miễn phí, không cần tài khoản hay cài đặt.

## Tạo SVG ngay trên máy

Thử phân tích SWOT của Brightside, một công ty khởi nghiệp bán bộ nguyên liệu nấu ăn. Thay một điểm mạnh bằng nhận xét của bạn rồi so sánh các điểm mạnh, điểm yếu, cơ hội và thách thức.

[Chỉnh sửa ví dụ này](https://svgdiagram.ai/vi/edit/swot-quadrant-letter-badges-bullets) · [Tất cả mẫu](https://svgdiagram.ai/vi/templates) · [Tải toàn bộ ví dụ trong một tệp ZIP](https://svgdiagram.ai/rest/v1/designs/pack.zip?language=vi)

<a href="https://svgdiagram.ai/vi/edit/swot-quadrant-letter-badges-bullets"><img src="https://svgdiagram.ai/examples/vi/swot-quadrant-letter-badges-bullets.webp" width="460" alt="Ma trận SWOT thể hiện điểm mạnh, điểm yếu, cơ hội và thách thức của Brightside." /></a>

Dùng **Node.js 22 trở lên** để cài đặt. Bộ kết xuất cũng hoạt động với Node.js 20.6 trở lên và Bun. Khi npm kiểm tra nghiêm ngặt phiên bản môi trường chạy, một gói phụ thuộc yêu cầu Node.js 22.

Cài bản đa ngôn ngữ vào thư mục bạn sẽ chạy CLI hoặc nhập SDK. Hãy thử tìm kiếm trên máy rồi lưu bản phân tích SWOT dưới dạng JSON và SVG.

Cờ `--allow-remote=root` cho phép npm tải các gói phụ thuộc trực tiếp được chỉ định bằng URL khi chạy lệnh này. Trước tiên, hãy kiểm tra các URL trong dự án. Với npm 12, dùng `npm ci --allow-remote=root` để cài mới từ tệp khóa phiên bản.

```bash
npm install --allow-remote=root https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz
npx svgdiagram-ai search "Lưu đồ" --language vi
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language vi --example > brightside.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language vi --parameters brightside.json --out brightside.svg
```

Mở `brightside.svg` trong trình duyệt. Đổi giá trị `strengths.points[0]` trong `brightside.json`, lưu tệp với mã hóa UTF-8 và chạy lại lệnh cuối cùng. Cờ `--example` chỉ trả về dữ liệu. Nếu bỏ cờ này, `design` còn hiển thị `parameterSchema`, giới hạn của từng trường, hướng dẫn viết nội dung và các tùy chọn của mẫu.

## Ngôn ngữ và ví dụ

Mỗi mẫu đều có tiêu đề, bản xem trước, ví dụ có thể chỉnh sửa và tệp SVG để tải về bằng cả 15 ngôn ngữ. Bạn có thể tìm kiếm bằng bất kỳ ngôn ngữ nào dưới đây.

| Ngôn ngữ | Mã |
| --- | --- |
| English | `en` |
| 简体中文 | `zh-Hans` |
| Deutsch | `de` |
| Español | `es` |
| Français | `fr` |
| Português (Brasil) | `pt-BR` |
| 日本語 | `ja` |
| Bahasa Indonesia | `id` |
| 繁體中文 | `zh-Hant` |
| Tiếng Việt | `vi` |
| 한국어 | `ko` |
| Italiano | `it` |
| Nederlands | `nl` |
| Türkçe | `tr` |
| Polski | `pl` |

- Dùng `--language vi` trong CLI và `language: "vi"` trong SDK hoặc MCP. Dùng cùng một mã ngôn ngữ khi tìm kiếm, lấy thông tin chi tiết của mẫu và kết xuất. SDK xuất các giá trị `DIAGRAM_LANGUAGES`, `LANGUAGE_TAGS` và `LOCALIZED_DESIGNS`.
- Trong `design.options`, hiển thị `option.label` cho từng tùy chọn và `option.choiceLabels?.[value] ?? value` cho từng giá trị có thể chọn. Khi kết xuất, gửi các khóa gốc và giá trị trong `choices`.
- Ngôn ngữ quyết định nội dung danh mục, ví dụ, nhãn tích hợp, định dạng ngày tháng và số cũng như dạng chữ theo khu vực. Văn bản bạn nhập vẫn giữ nguyên ngôn ngữ ban đầu. Đừng thay đổi khóa JSON, ID mẫu, ID biểu tượng hay tham chiếu giữa các nút.
- Với chữ Hán dùng chung giữa nhiều ngôn ngữ, hãy chọn `zh-Hans` cho tiếng Trung giản thể, `zh-Hant` cho tiếng Trung phồn thể, `ja` cho tiếng Nhật hoặc `ko` cho tiếng Hàn. Khi không có thẻ ngôn ngữ, hệ thống nhận diện tiếng Nhật qua chữ kana, tiếng Hàn qua chữ Hangul và tiếng Trung phồn thể qua ký hiệu chú âm Bopomofo. Nếu chỉ có chữ Hán, hệ thống mặc định dùng tiếng Trung giản thể.
- Bộ kết xuất đo và nhúng các dạng chữ Noto Sans SC, TC, JP hoặc KR có trong văn bản. Nếu gặp ký tự không được hỗ trợ, hệ thống báo tên trường và điểm mã Unicode. Xem `repairs` trong SDK để biết ký hiệu nào đã được thay thế và biểu tượng nào đã được sửa.

Cảm ơn [KakuSVG](https://github.com/lummmmpy/KakuSVG) đã [triển khai hỗ trợ phông chữ CJK ban đầu](https://github.com/tonyzedginidze/svgdiagram/issues/1). Noto Sans SC, TC, JP và KR được phân phối theo [SIL Open Font License](./Noto-OFL.txt).

## Bộ sưu tập mẫu

Mười hai ví dụ dưới đây lấy từ `library/`. Chọn bản xem trước để mở trong trình chỉnh sửa. Trong CLI, MCP hoặc SDK, dùng đúng ID hiển thị bên dưới từng hình.

<table>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/vi/edit/architecture-isometric-zone-platforms-service-blocks"><img src="https://svgdiagram.ai/examples/vi/architecture-isometric-zone-platforms-service-blocks.webp" alt="Các nền hình chiếu trục đo đều minh họa đường đi của một yêu cầu qua các dịch vụ của cửa hàng trực tuyến." /></a><br />
      <sub><code>architecture-isometric-zone-platforms-service-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/vi/edit/architecture-layered-bands-logo-service-cards"><img src="https://svgdiagram.ai/examples/vi/architecture-layered-bands-logo-service-cards.webp" alt="Các mũi tên nối những dịch vụ của nền tảng SaaS qua bốn tầng kiến trúc." /></a><br />
      <sub><code>architecture-layered-bands-logo-service-cards</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/vi/edit/chart-isometric-prism-columns-exact-heights"><img src="https://svgdiagram.ai/examples/vi/chart-isometric-prism-columns-exact-heights.webp" alt="Các cột hình chiếu trục đo đều so sánh doanh thu hằng quý theo khu vực." /></a><br />
      <sub><code>chart-isometric-prism-columns-exact-heights</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/vi/edit/comparison-isometric-balance-beam-weighted-blocks"><img src="https://svgdiagram.ai/examples/vi/comparison-isometric-balance-beam-weighted-blocks.webp" alt="Chiếc cân đối chiếu lý do nên tự phát triển hoặc mua một nền tảng thanh toán." /></a><br />
      <sub><code>comparison-isometric-balance-beam-weighted-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/vi/edit/cycle-synchronized-rings-shared-phase-seams"><img src="https://svgdiagram.ai/examples/vi/cycle-synchronized-rings-shared-phase-seams.webp" alt="Hai vòng tròn cho thấy hoạt động của khách hàng và nhóm phối hợp ra sao trong từng giai đoạn." /></a><br />
      <sub><code>cycle-synchronized-rings-shared-phase-seams</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/vi/edit/framework-radar-ring-quadrants-numbered-blips"><img src="https://svgdiagram.ai/examples/vi/framework-radar-ring-quadrants-numbered-blips.webp" alt="Ra đa công nghệ sắp xếp công cụ và phương pháp trong bốn góc phần tư và bốn vòng tròn." /></a><br />
      <sub><code>framework-radar-ring-quadrants-numbered-blips</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/vi/edit/funnel-stacked-right-callouts"><img src="https://svgdiagram.ai/examples/vi/funnel-stacked-right-callouts.webp" alt="Phễu bán hàng minh họa từng bước từ lần đầu truy cập đến lúc đăng ký sử dụng dịch vụ." /></a><br />
      <sub><code>funnel-stacked-right-callouts</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/vi/edit/hub-orbit-rings-icon-satellites"><img src="https://svgdiagram.ai/examples/vi/hub-orbit-rings-icon-satellites.webp" alt="Logo của các dịch vụ được kết nối bao quanh Acme Workspace." /></a><br />
      <sub><code>hub-orbit-rings-icon-satellites</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/vi/edit/matrix-wave-arc-bands-scored-vendors"><img src="https://svgdiagram.ai/examples/vi/matrix-wave-arc-bands-scored-vendors.webp" alt="Các dải cong nhóm những nền tảng CRM theo chiến lược và sản phẩm hiện có." /></a><br />
      <sub><code>matrix-wave-arc-bands-scored-vendors</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/vi/edit/matrix-risk-likelihood-impact-graded-cells-keyed-risks"><img src="https://svgdiagram.ai/examples/vi/matrix-risk-likelihood-impact-graded-cells-keyed-risks.webp" alt="Ma trận đánh giá rủi ro khi chuyển đổi hệ thống ERP theo khả năng xảy ra và mức độ tác động." /></a><br />
      <sub><code>matrix-risk-likelihood-impact-graded-cells-keyed-risks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/vi/edit/cards-landscape-category-panels-logo-tiles"><img src="https://svgdiagram.ai/examples/vi/cards-landscape-category-panels-logo-tiles.webp" alt="Các ô nhóm logo ứng dụng AI tạo sinh theo danh mục." /></a><br />
      <sub><code>cards-landscape-category-panels-logo-tiles</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/vi/edit/cycle-quarter-panels-stage-output-inner-loop"><img src="https://svgdiagram.ai/examples/vi/cycle-quarter-panels-stage-output-inner-loop.webp" alt="Bốn giai đoạn và kết quả tương ứng cho thấy phản hồi của khách hàng dẫn đến thay đổi dịch vụ như thế nào." /></a><br />
      <sub><code>cycle-quarter-panels-stage-output-inner-loop</code></sub>
    </td>
  </tr>
</table>

[Xem đủ 1.073 mẫu trên trình duyệt](https://svgdiagram.ai/vi/templates)

## Thiết lập MCP

Máy chủ MCP cục bộ sử dụng luồng vào và ra tiêu chuẩn (`stdio`). Sau khi cài gói, chạy `npx svgdiagram-ai mcp` trong thư mục dự án hoặc cấu hình lệnh trong ứng dụng khách MCP.

Các cấu hình này tải phiên bản 0.4.0 ở lần khởi chạy đầu tiên. Sau đó, quá trình kết xuất diễn ra trên máy, không cần tài khoản hay khóa API. Chọn cấu hình phù hợp với ứng dụng khách của bạn.

### Claude Code

```bash
claude mcp add svgdiagram -- npx -y --allow-remote=root --package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz svgdiagram-ai mcp
```

### Antigravity

Thêm máy chủ vào `~/.gemini/config/mcp_config.json`.

```json
{
  "mcpServers": {
    "svgdiagram": {
      "command": "npx",
      "args": ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
    }
  }
}
```

### Codex

Thêm phần này vào `~/.codex/config.toml`.

```toml
[mcp_servers.svgdiagram]
command = "npx"
args = ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
```

### VS Code

Thêm máy chủ vào `.vscode/mcp.json`.

```json
{
  "servers": {
    "svgdiagram": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
    }
  }
}
```

### Khởi chạy máy chủ từ mã nguồn

Sao chép kho mã về máy, cài các gói phụ thuộc rồi biên dịch gói.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram && npm install && npm run build
node bin/svgdiagram.js mcp
```

### Công cụ MCP cục bộ

| Công cụ | Công dụng |
| --- | --- |
| `list_diagram_designs` | Tìm trong toàn bộ 1.073 mẫu theo cấu trúc hoặc danh mục. Bỏ bộ lọc và tăng `offset` thêm 25 mỗi lần để duyệt từng trang. |
| `get_diagram_design` | Lấy chính xác `parameterSchema`, hướng dẫn viết nội dung, các tùy chọn và một ví dụ dùng được ngay. |
| `find_diagram_icons` | Tìm ID của các biểu tượng Tabler được hỗ trợ và logo thương hiệu từ `thesvg-color`. |
| `render_diagram` | Kết xuất SVG ngay trên máy. Đặt `outPath` để ghi tệp trực tiếp ra đĩa và tránh đưa mã SVG vào ngữ cảnh của tác nhân. |

Xem chi tiết mẫu bằng `get_diagram_design` trong MCP, `getDesign` trong SDK JS hoặc `design` trong CLI. Trường `example` chứa dữ liệu có thể chỉnh sửa bằng ngôn ngữ đã chọn. Trường `guidance` chứa hướng dẫn viết bằng tiếng Anh cho tác nhân. Thêm `--example` sau ID mẫu trong lệnh `design` để chỉ in dữ liệu ví dụ.

## Kỹ năng cho tác nhân

Kỹ năng đi kèm sử dụng CLI cục bộ. Sau khi cài cả hai, bạn có thể làm việc ngoại tuyến. Kỹ năng này lưu SVG trên máy mà không tạo liên kết chỉnh sửa. Kỹ năng riêng [svgdiagram-skill](https://github.com/tonyzedginidze/svgdiagram-skill/blob/main/docs/vi.md) gửi nội dung sơ đồ đến svgdiagram.ai và có thể trả về liên kết chỉnh sửa. Để cài kỹ năng cục bộ, hãy chạy lệnh sau.

```bash
npx skills add tonyzedginidze/svgdiagram
```

### Yêu cầu tác nhân vẽ sơ đồ

Viết yêu cầu bằng ngôn ngữ của bạn. Bạn có thể nêu đường dẫn tệp, loại sơ đồ và hình thức hiển thị.

> Vẽ lưu đồ xử lý đơn hàng trực tuyến. Kiểm tra tồn kho, đặt thêm các mặt hàng còn thiếu và chỉ giao hàng khi thanh toán thành công. Nếu thanh toán thất bại, hãy thông báo cho khách hàng. Lưu sơ đồ vào `order.svg`.

- Vẽ kiến trúc của kho mã này và lưu vào `docs/architecture.svg`.
- Chuyển ghi chú phát hành này thành dòng thời gian ở chế độ tối và lưu dưới dạng SVG.
- So sánh ba phương án triển khai của chúng ta trong một ma trận.

## CLI

Chạy `npx svgdiagram-ai search --language vi` để xem toàn bộ mẫu, bắt đầu từ các mẫu nổi bật. Mỗi trang có tối đa 25 mẫu. Dùng `npx svgdiagram-ai search --language vi --offset 25` để xem các mẫu từ 26 đến 50. Với trang kế tiếp, đặt `--offset 50`.

Tìm theo cấu trúc hoặc danh mục rồi kiểm tra lược đồ và các tùy chọn. Các lệnh sau tạo tệp `content.json` để bạn chỉnh sửa trước khi kết xuất sơ đồ kiến trúc.

```bash
# 1. Tìm theo cấu trúc hoặc lọc theo danh mục
npx svgdiagram-ai search "Kiến trúc hệ thống" --language vi
npx svgdiagram-ai search --category timeline --language vi

# 2. Kiểm tra mẫu và lưu tham số ví dụ
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language vi
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language vi --example > content.json

# 3. Tìm ID biểu tượng và logo thương hiệu
npx svgdiagram-ai icons postgresql --language vi

# 4. Lưu SVG ở chế độ tối
npx svgdiagram-ai render architecture-layered-bands-logo-service-cards \
  --language vi \
  --parameters content.json \
  --style clean \
  --appearance dark \
  --out docs/architecture.svg
```

- Đọc JSON từ đầu vào tiêu chuẩn bằng `--parameters -`. Ghi SVG ra đầu ra tiêu chuẩn bằng `--out -`.
- Đặt tiêu đề và chú thích bằng `--title` và `--caption`. Dùng `--font` để chọn `inter`, `source-sans-3`, `archivo` hoặc `barlow-condensed`.
- Thử `--palette "#2563eb,#0ea5e9,#10b981"` và `--background transparent`. Bạn cũng có thể đặt màu nền theo dạng `#RRGGBB`.
- Truyền các tùy chọn của mẫu dưới dạng đối tượng JSON bằng `--options`. Dùng chính xác các ID do `icons` trả về, chẳng hạn như `thesvg-color:postgresql`.

## JavaScript SDK

Dùng `svgdiagram-ai` trong các dự án tài liệu với VitePress, Docusaurus, Astro hoặc Next.js hay trong quy trình CI. Quản lý phiên bản nội dung sơ đồ bằng Git dưới dạng JSON và tạo SVG khi biên dịch dự án. Lưu mỗi ví dụ vào một tệp `.mjs` riêng rồi chạy bằng Node.js.

### Chỉnh sửa ví dụ bằng JavaScript

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "vi";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "Thực đơn tuần tùy chỉnh";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("brightside.svg", svg, "utf8");
```

### Tìm và kết xuất sơ đồ kiến trúc

Dùng `listDesigns({ language: "vi", offset: 25 })` để lấy trang thứ hai của danh mục. Hàm trả về trang hiện tại trong `designs` và tổng số kết quả trên mọi trang trong `total`. Giá trị mặc định của `limit` là 25, tối đa là 200.

```js
import { writeFile } from "node:fs/promises";
import { getDesign, listDesigns, renderDiagram } from "svgdiagram-ai";

const language = "vi";
const { designs } = await listDesigns({ language, query: "Kiến trúc hệ thống" });
if (!designs.length) throw new Error("Không tìm thấy mẫu phù hợp.");
const design = designs[0].id;
const { example } = await getDesign(design, { language });

const { svg, width, height, repairs } = await renderDiagram({
  design,
  language,
  parameters: example,
  style: "clean",
  appearance: "light",
  font: "inter",
  palette: ["#2563eb", "#0ea5e9", "#10b981"],
});

await writeFile("architecture.svg", svg, "utf8");
console.log({ width, height });
if (repairs.length) console.warn(repairs);
```

## Đóng góp

Chúng tôi hoan nghênh các yêu cầu hợp nhất mã (pull request) bổ sung mẫu mới, thành phần bố cục và bản sửa lỗi. Mỗi mẫu gồm một thành phần React SVG tạo bằng `svgdiagram-ai/kit`, một lược đồ JSON nghiêm ngặt và dữ liệu kiểm thử có thể tái lập.

Chạy các lệnh sau trong thư mục gốc của bản sao kho mã trên máy. Thay `architecture-layered-bands-logo-service-cards` bằng ID mẫu của bạn để kiểm thử.

```bash
npm install
npm run build
npm run check -- architecture-layered-bands-logo-service-cards --language vi
```

Công cụ kiểm tra xác thực lược đồ và kết xuất từng bộ dữ liệu thử ở cả hai chế độ với đủ bốn phông chữ. Xem toàn bộ yêu cầu trong [hướng dẫn đóng góp](./vi/contributing.md) và [danh sách tên trường và tùy chọn](./vi/vocabulary.md).

## Trình chỉnh sửa trên web và các tiện ích tích hợp

Dùng [trình chỉnh sửa trên web](https://svgdiagram.ai/vi) để xem đủ 1.073 mẫu, chỉnh sửa nội dung và tải tệp SVG hoặc PNG. Không cần cài đặt, tạo tài khoản hay thanh toán.

Để chuyển văn bản thành đường nét vectơ, hãy đăng nhập và lưu sơ đồ vào không gian làm việc từ trình chỉnh sửa mẫu. Trong không gian làm việc, chọn **Export → Outlined SVG**. Cách này giữ nguyên hình dạng chữ khi mở tệp trong ứng dụng khác, nhưng bạn sẽ không còn chỉnh sửa được dưới dạng văn bản. Nếu có tài khoản, bạn cũng có thể dùng [một điểm](https://docs.svgdiagram.ai/vi/errors/) để nhờ AI tạo sơ đồ riêng mà không dùng mẫu.

- Chèn và chỉnh sửa sơ đồ SVG bên cạnh tệp Markdown trong [VS Code](https://marketplace.visualstudio.com/items?itemName=boringdystopia.svgdiagram).
- Duyệt mẫu và nhúng SVG trực tiếp vào kho ghi chú [Obsidian](https://community.obsidian.md/plugins/svgdiagram) của bạn.
- Chèn sơ đồ vectơ có thể chỉnh sửa vào vùng vẽ của [Figma](https://www.figma.com/community/plugin/1690874167414800723).
- Duyệt mẫu và kết xuất sơ đồ trong cuộc trò chuyện với [ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6acfd788f49081918070f7044438cf0b).
- [Ứng dụng Windows](https://apps.microsoft.com/detail/9NL4T562L661) hỗ trợ mẫu ngoại tuyến, bố cục cho dữ liệu dạng bảng và xuất tệp SVG, PNG và PDF.
- Duyệt mẫu trong trình duyệt và lưu SVG bằng các tiện ích mở rộng cho [Chrome](https://chromewebstore.google.com/detail/svg-diagram/fbdcpmiendmdmhnikebjkcncmdlngehh) và [Microsoft Edge](https://microsoftedge.microsoft.com/addons/detail/svg-diagram/fbhlknblfbhepagamdobmjjjfbhnhmee).

## Giấy phép

Phần mềm và các mẫu được cấp phép theo [GNU AGPL-3.0](../LICENSE).

**Bạn sở hữu các sơ đồ mình tạo ra.** Quyền bổ sung tại mục 7 của [giấy phép](../LICENSE) nêu rõ rằng sơ đồ tạo từ nội dung của bạn, bao gồm cả tệp SVG và PNG, không phải là tác phẩm phái sinh của phần mềm hoặc các mẫu. Bạn có thể tự do sử dụng, chỉnh sửa và phân phối các sơ đồ này cho mục đích cá nhân và thương mại mà không phải ghi nguồn hoặc tuân theo các nghĩa vụ copyleft.
