# Tên trường và tùy chọn

[Hướng dẫn chính](../vi.md) · [Hướng dẫn đóng góp](./contributing.md) · [Tài liệu tham khảo tiếng Anh](../vocabulary.md)

Trang này liệt kê tên các trường nội dung và tùy chọn trong các mẫu sơ đồ ổn định. Mô hình đọc những tên này trong từng lược đồ phản hồi. Người phát triển và người rà soát mã gặp chúng trong hàng trăm mẫu. Hãy dùng cùng một tên cho cùng một khái niệm ở mọi mẫu.

Các bảng dưới đây là bản dịch [tài liệu tham khảo tiếng Anh](../vocabulary.md) mà `designVocabularyIssues` sử dụng. Chạy `npm run check -- <id>` để gọi `node bin/svgdiagram.js check`. Trình kiểm tra sẽ từ chối tên không có trong tài liệu, tên đã có nhưng dùng sai kiểu và mọi thay đổi đối với tùy chọn dùng chung ngoài nhãn và giá trị mặc định. Xem [hướng dẫn đóng góp](./contributing.md) để biết cách tạo mẫu.

## Quy tắc đặt tên

- Mỗi tên chỉ có một nghĩa. Chỉ liệt kê nhiều kiểu khi cùng một khái niệm có nhiều cách biểu diễn. Chẳng hạn, `value` là số khi được vẽ theo tỉ lệ và là văn bản khi cần hiển thị đúng như đã nhập.
- Trước khi thêm tên, hãy kiểm tra xem đã có tên phù hợp với khái niệm đó chưa. Nếu cần tên mới, hãy thêm tên, kiểu và ý nghĩa trong cùng lần thay đổi với mẫu sử dụng tên đó.
- Chọn trường cho tiêu đề hoặc nhãn theo vai trò của nó.
  - `title` là tiêu đề của một thẻ, một khối hoặc toàn bộ sơ đồ.
  - `name` là tên riêng của một thực thể độc lập, chẳng hạn như một người, gói dịch vụ, tùy chọn, tập hợp, làn hoặc nhóm.
  - `label` là nhãn ngắn trên một phần tử đồ họa ngoài thẻ, chẳng hạn như nút, cạnh, thanh, lát cắt, sự kiện, số liệu thống kê hoặc trục.
- Dùng `description` cho văn bản bổ sung bên dưới các trường trên, bất kể độ dài. Giới hạn trường và hướng dẫn viết quyết định độ dài. Dùng `points` cho các cụm từ bổ trợ ngắn được liệt kê dưới một mục.
- Đặt tên theo vai trò của trường trong cấu trúc. Chẳng hạn, một nhánh có thể đại diện cho nhóm đối tượng và một thẻ có thể biểu thị kênh. Khi đó, dùng `branches` và `tag` thay cho `audiences` và `channel`. Chỉ dùng tên gắn với chủ đề khi mẫu có chủ đề cố định, chẳng hạn như các khối của một mô hình cụ thể hoặc cách diễn đạt nên dùng và nên tránh.
- Đặt tên tập hợp theo dạng số nhiều của các phần tử trong đó (`steps`, `nodes`, `stages`). Mỗi vai trò trong một cặp có tên riêng (`pros` và `cons`, `dos` và `donts`). Dùng `<role>Label` cho tiêu đề của một vai trò hoặc cột, chẳng hạn như `prosLabel` hoặc `statusLabel`.
- Dùng `start` và `end` cho hai đầu của một khoảng. Dùng `from` và `to` cho hai đầu của một cạnh, tham chiếu đến `id` của từng nút.
- Dùng `kind` cho biến thể thuộc một tập hợp cố định và `tone` cho màu sắc mang ý nghĩa cụ thể. Dùng `status` cho văn bản trạng thái và `tone` cho màu của trạng thái.
- Dùng toán tử spread để lấy nguyên các tùy chọn kiểu dáng dùng chung từ `DESIGN_STYLE_OPTIONS`, `LINE_STYLE_OPTIONS`, `TIMELINE_STYLE_OPTIONS`, `GRID_STYLE_OPTIONS` và `PERSON_STYLE_OPTIONS`. Mẫu có thể đổi nhãn để giải thích tùy chọn đó điều khiển thành phần nào, chẳng hạn như `Sub-item markers`. Mẫu cũng có thể đổi giá trị mặc định khi bố cục yêu cầu, chẳng hạn như dùng nét đứt cho một lộ trình uốn lượn. Bảng tùy chọn còn liệt kê các tùy chọn ngoài những nhóm dùng chung này.

## Trường nội dung

| Tên | Kiểu | Ý nghĩa |
| --- | --- | --- |
| `ab` | string | Nhãn phần giao của tập hợp thứ nhất và thứ hai. |
| `aboveLabel` | string | Ý nghĩa của dấu nằm phía trên đường tham chiếu được cung cấp, hiển thị dưới dạng chú giải, chẳng hạn như Thua lỗ. |
| `absoluteColumn` | boolean | Giữ nguyên tọa độ cột được cung cấp khi sao chép công thức. |
| `absoluteRow` | boolean | Giữ nguyên tọa độ hàng được cung cấp khi sao chép công thức. |
| `acceptanceNumber` | integer | Số lỗi quan sát được tối đa mà quy tắc lấy mẫu nghiệm thu được cung cấp cho phép. |
| `ac` | string | Nhãn phần giao của tập hợp thứ nhất và thứ ba. |
| `accessSide` | string | Mặt của vùng chiếm chỗ được cung cấp theo hướng tường, từ đó vùng phục vụ mở rộng ra. |
| `accurateWithin` | number | Khoảng cách tối đa được cung cấp từ vị trí trượt trung bình của một nhóm đến tâm mà nhóm vẫn được coi là chính xác, tính theo đơn vị chung. |
| `acquisitionCost` | number | Chi phí thu hút một nhóm đối tượng, tính trên cùng cơ sở với phần đóng góp sau đó. |
| `active` | array | Kích thước được cung cấp của các hạng mục đang thực hiện trong một nhóm, theo thứ tự bắt đầu, mỗi hạng mục một dấu. |
| `activeCount` | integer | Số nguyên được cung cấp cho biết số đơn vị đang sử dụng của một nhóm, tối đa bằng `capacity` của nhóm đó. |
| `actualCost` | number | Chi tiêu lũy kế phát sinh tính đến ngày báo cáo. |
| `actualCount` | integer | Số lượng thực tế tính bằng số nguyên trên cùng cơ sở đo lường với kế hoạch. |
| `added` | integer | Khối lượng công việc được cung cấp dưới dạng số nguyên, được bổ sung vào phạm vi trong một kỳ và đối chiếu với khối lượng công việc hoàn thành trong kỳ đó. |
| `adoptionPercent` | number | Tỷ lệ phần trăm được cung cấp của người dùng hoặc tài khoản mục tiêu có sử dụng một tính năng, trong đó 1 tương ứng với 1%. Nếu bỏ trống thì chưa có dữ liệu. |
| `actualMass` | number | Khối lượng đo được của bưu kiện hoặc kiện hàng do bên gọi cung cấp. |
| `ad` | string | Nhãn phần giao của tập hợp thứ nhất và thứ tư. |
| `accounts` | array | Các tài khoản sổ cái có mã định danh được cung cấp và được sử dụng trong một tập hợp bút toán hữu hạn, đầy đủ. |
| `accountId` | string | Tham chiếu chính xác đến tài khoản sổ cái được cung cấp để ghi nhận bút toán. |
| `action` | string | Hành động của người đó ở một giai đoạn trong hành trình. |
| `actors` | array | Những người hoặc ứng dụng khách sử dụng hệ thống trong sơ đồ ngữ cảnh. |
| `adapterVersion` | string | Tham chiếu chính xác được cung cấp đến phiên bản bộ điều hợp trong một tổ hợp các phiên bản tương thích đồng thời. |
| `adapterVersions` | array | Các nhãn đầy đủ được cung cấp trên trục phiên bản bộ điều hợp. |
| `addressableCount` | integer | Số bản ghi thuộc tập con được xác định là có thể tiếp cận theo cách phân loại đã nêu, do bên gọi cung cấp. |
| `ageIndex` | integer | Tuổi phát triển trong một nhóm có cùng kỳ gốc, đánh số từ 1. |
| `ageMonths` | integer | Số tháng tròn được cung cấp cho biết thời gian một mục đã tồn tại hoặc còn tồn đọng. |
| `ages` | array | Số ngày tròn đã thực hiện được cung cấp cho từng hạng mục đang thực hiện, mỗi hạng mục một dấu, theo thứ tự trong yêu cầu. |
| `agents` | array | Các bên có mã định danh được cung cấp, với mô hình ưu tiên tài nguyên đã khai báo. |
| `ageRange` | object | Khoảng tuổi chính xác được cung cấp, chọn trong phạm vi trục tuổi chung đã khai báo. |
| `after` | object or string or number | Phía sau thay đổi trong phép so sánh hoặc giá trị sau thay đổi của một hàng, có kiểu số khi vẽ theo tỷ lệ. |
| `afterLabel` | string | Tên của phía sau thay đổi trong biểu đồ trước/sau, hiển thị trong chú giải. |
| `aisle` | integer | Số thứ tự lối đi trong khu lưu trữ, bắt đầu từ 1. |
| `aisleClearance` | integer | Khoảng cách được cung cấp từ mặt trước ngăn kéo khi đóng đến mặt phẳng giới hạn khoảng trống theo hướng chuyển động. |
| `aisles` | integer | Số lối đi song song trong khu lưu trữ. |
| `aisleSpacing` | number | Khoảng cách tính bằng mét giữa các đường tâm của hai lối đi liền kề. |
| `alignedLabel` | string | Ý nghĩa của dấu thẳng hàng, hiển thị dưới dạng chú giải, chẳng hạn như Thẳng hàng bằng ngôn ngữ của yêu cầu. |
| `aliveThrough` | integer | Năm cuối cùng được cung cấp mà người đó được xác nhận là còn sống khi không có thông tin về năm mất. |
| `allocations` | array | Các phần có mã định danh được cung cấp của một gói tài nguyên đầy đủ, được phân bổ cho các bên hoặc các sáng kiến được nhóm lại. |
| `alternatePath` | array | Các điểm trung gian chính xác theo thứ tự trên tuyến thay thế giữa hai đầu mút chung của các tuyến. |
| `alternatives` | array | Các chuỗi loại trừ lẫn nhau, mỗi chuỗi gồm các tham chiếu chính xác đến ký hiệu theo thứ tự trong một mệnh đề ngữ pháp được cung cấp. |
| `angleUnit` | string | Đơn vị được cung cấp của một đại lượng góc. |
| `annualDemand` | number | Số đơn vị hàng tồn kho dự kiến tiêu thụ trong một năm. |
| `answer` | string | Câu trả lời trên cạnh dẫn vào một nút của cây quyết định. |
| `answerSeconds` | number | Thời gian chờ tối đa đặt làm mục tiêu để một yêu cầu liên hệ được trả lời, tính bằng giây. |
| `appliedLoads` | array | Các tải trọng được cung cấp kèm vị trí hoặc vùng tác dụng chính xác trong mô hình tĩnh học đã khai báo. |
| `area` | number | Diện tích sàn hoặc diện tích một cụm phòng được cung cấp, tính theo đơn vị đo không gian chung. |
| `arrival` | integer or number | Thời điểm đến được cung cấp của một bản ghi trong hệ tọa độ thời gian chung. |
| `arrivalRate` | integer or number | Tốc độ công việc đến được cung cấp, tính trên mỗi đơn vị thời gian đã khai báo trong mô hình hàng đợi. |
| `arrivals` | array | Thời điểm đến được cung cấp của các bản ghi thuộc một làn, tính theo cùng một đồng hồ trong cùng một ngày. |
| `aspect` | string | Khía cạnh được so sánh trên một hàng trước/sau. |
| `artboard` | object | Các giới hạn được cung cấp của vùng đồ họa phẳng đã khai báo. |
| `assemblies` | array | Các cụm lắp ráp con có mã định danh và số bản sao được cung cấp cần có trong một cụm lắp ráp hoàn chỉnh. |
| `assemblyId` | string | Tham chiếu chính xác đến một cụm lắp ráp hoặc cụm lắp ráp con được cung cấp. |
| `assessments` | array | Các đánh giá không trùng lặp về mức độ đáp ứng điều kiện hoặc mức độ sẵn sàng của từng cặp vai trò–ứng viên. |
| `asset` | object | Đồ họa nguồn có mã định danh và các kích thước hình học của đồ họa đó do bên gọi cung cấp. |
| `assets` | array | Các tài sản tài chính có thể đưa vào danh mục đầu tư với cùng thời hạn đầu tư. |
| `assignedSeats` | integer | Số chỗ làm việc được phân bổ cho một nhóm trong một dãy bàn. |
| `asOf` | string | Thời điểm ghi nhận trạng thái được cung cấp theo định dạng 24 giờ, HH:MM. |
| `attributes` | array | Các thuộc tính dùng để so sánh các phương án. |
| `atoms` | array | Các nguyên tử có mã định danh được cung cấp trong mô hình Lewis hữu hạn đã khai báo. |
| `atRiskLabel` | string | Chú giải cho các bộ phận được xác định là có nguy cơ do tựa lên một bộ phận dễ vỡ, chẳng hạn như Rơi theo. |
| `atRiskTimes` | array | Các mốc thời gian được cung cấp tăng nghiêm ngặt từ 0, tại đó trục thời gian của biểu đồ sống còn được chia vạch và số đối tượng còn có nguy cơ được tính toán rồi lập bảng. |
| `audience` | string | Đối tượng mà kế hoạch hoặc dịch vụ được mô tả trên sơ đồ phục vụ. |
| `averageAssets` | number | Tổng tài sản bình quân trong kỳ báo cáo. |
| `averageEquity` | number | Vốn chủ sở hữu bình quân trong kỳ báo cáo, tính trên cùng cơ sở về quyền sở hữu với lợi nhuận ròng. |
| `axis` | object | Trục duy nhất có tên của một phổ, gồm nhãn và hai đầu thấp, cao của trục. |
| `averageLabel` | string | Tiêu đề của hàng hoặc dấu biểu thị giá trị trung bình được tính toán. |
| `backLabel` | string | Tên hàng sau trong bố cục hai hàng, chứa các hạng mục được chủ động hoãn lại, chẳng hạn như Tạm gác. |
| `backstage` | string | Hoạt động dịch vụ mà khách hàng không thấy ở một giai đoạn trong hành trình. |
| `ballots` | array | Các bản ghi phiếu bầu xếp hạng khác nhau và số lượng được cung cấp tương ứng. |
| `bands` | array | Các khoảng giá trị của một đại lượng được tính giá theo mức sử dụng. |
| `bandwidth` | number or integer | Nửa độ rộng miền hỗ trợ làm trơn được cung cấp, tính theo đơn vị của trục quan sát trong mô hình mật độ đã khai báo. |
| `bankTransactions` | array | Các mục trên sao kê ngân hàng được cung cấp, kèm nhóm đối soát đã xác định rõ nếu có. |
| `bars` | array | Các thanh hoặc cột của biểu đồ thanh hoặc biểu đồ cột. |
| `base` | number | Kết quả của trường hợp cơ sở được cung cấp, dùng làm mốc đo các biến động trong phân tích độ nhạy. |
| `baseCharge` | integer | Khoản tiền cố định phải trả trước khi áp dụng các bậc tính phí lũy tiến theo mức sử dụng. |
| `baseLabel` | string | Tiêu đề nêu tên trường hợp cơ sở trong phân tích độ nhạy, chẳng hạn như Trường hợp cơ sở. |
| `baselineCount` | integer | Số phép đo ban đầu dùng để ước tính các giới hạn tham chiếu của quá trình. |
| `basket` | string | Mã định danh chính xác của giỏ hàng cho một giao dịch mua đã ghi nhận. |
| `baskets` | array | Các giỏ hàng hoặc hóa đơn có tên chứa các sản phẩm được mua cùng nhau. |
| `bay` | integer | Vị trí lấy hàng đánh số từ 1, tính từ lối đi ngang phía trước. |
| `bays` | integer | Số vị trí làm việc hoặc lưu trữ lặp lại dọc theo một dãy hoặc lối đi. |
| `baySpacing` | number | Khoảng cách tính bằng mét giữa các vị trí lấy hàng liên tiếp. |
| `benefit` | integer | Lợi ích có thể cộng dồn của một dự án được chọn, tính bằng số nguyên đơn vị. |
| `benefitUnit` | string | Đơn vị chung của các lợi ích dự án có thể cộng dồn. |
| `better` | string | Chiều biến thiên có lợi của một chỉ số do bên gọi cung cấp, cao hơn hoặc thấp hơn. |
| `ball` | object | Mốc tham chiếu của bóng về phía khung thành được cung cấp trong bản ghi vị trí trên sân tại một thời điểm đã khai báo. |
| `basis` | string | Cho biết các giá trị trên biểu đồ là số lượng hay tỷ lệ phần trăm của cùng một tổng thể. |
| `bearing` | integer | Góc chỉ hướng gió thổi đến từ đâu được cung cấp, đo bằng độ theo chiều kim đồng hồ trong mặt phẳng bắc/đông đã khai báo. Khi lặng gió, phải cung cấp rõ giá trị null. |
| `bids` | array | Các lệnh có mã định danh, giá và số lượng trong sổ lệnh phân bổ. |
| `billedQuantity` | integer | Số nguyên đơn vị được tính phí trên một dòng hóa đơn đã đối chiếu, do bên gọi cung cấp. |
| `billedUnitPrice` | number | Đơn giá được cung cấp đã tính trên một dòng hóa đơn đã đối chiếu. |
| `bleed` | number | Phần đồ họa được cung cấp kéo dài ra ngoài đường xén thành phẩm ở mỗi cạnh. |
| `bonds` | array | Các liên kết có mã định danh được cung cấp giữa các nguyên tử được xác định chính xác trong mô hình hữu hạn đã khai báo. |
| `boats` | array | Các mục được vẽ dưới dạng thuyền neo đậu nổi trên một mực tham chiếu được cung cấp, mỗi thuyền được đối chiếu với mực này theo giá trị riêng được cung cấp. |
| `both` | integer | Số đối tượng thuộc đồng thời cả hai tập hợp đã khai báo trong bản ghi hai tập hợp tại một thời điểm. |
| `backgroundTint` | integer or number | Thành phần nền được cung cấp của một chất tạo màu in đã khai báo. |
| `bc` | string | Nhãn phần giao của tập hợp thứ hai và thứ ba. |
| `before` | object or string or number | Phía trước thay đổi trong phép so sánh hoặc giá trị trước thay đổi của một hàng, có kiểu số khi vẽ theo tỷ lệ. |
| `beforeLabel` | string | Tên của phía trước thay đổi trong biểu đồ trước/sau, hiển thị trong chú giải. |
| `belowLabel` | string | Ý nghĩa của dấu nằm trên hoặc dưới đường tham chiếu được cung cấp, hiển thị dưới dạng chú giải, chẳng hạn như Có lãi ở mức giá này. |
| `bestFor` | string | Trường hợp một phương án là lựa chọn phù hợp. |
| `billingMode` | string | Cách tính phí theo các bậc sử dụng. |
| `birthAssignment` | string | Thông tin được cung cấp, nêu rõ giới tính được chỉ định khi sinh, kể cả trường hợp xác nhận không chỉ định giới tính. |
| `birthYear` | integer | Năm sinh của một người theo lịch Gregory do bên gọi cung cấp. |
| `bins` | array | Các khoảng số và số lượng quan sát tương ứng do bên gọi cung cấp. |
| `binWidth` | integer | Độ rộng của mỗi khoảng trong phân phối được chia thành các khoảng có độ rộng bằng nhau. |
| `booked` | number | Giá trị các đơn hàng đã chốt, tính theo đồng tiền và kỳ báo cáo. |
| `bottomHeight` | integer | Độ cao đáy được cung cấp của một khu trưng bày theo chiều dọc. |
| `breakdown` | array | Các phần nhỏ được cung cấp khi phân tách một phần của tổng thể, có tổng bằng đúng phần đó. |
| `breakdownOf` | string | Nhãn chính xác của phần trong tổng thể được phân tách thành các phần nhỏ. |
| `breakers` | array | Các mạch điện trong tủ cầu dao tự động theo thứ tự đánh số, mỗi mạch có tải được cung cấp để đối chiếu với khả năng chịu tải riêng và thông tin cho biết cầu dao có nhảy hay không. |
| `bits` | string | Tổ hợp bit đầu vào chính xác theo thứ tự các biến Boolean đã khai báo. |
| `block` | string | Khối cố định trên vùng vẽ mà một mục sẽ điền vào. |
| `blockers` | array | Các chướng ngại cùng tạo thành một rào cản, mỗi chướng ngại được vẽ thành một hàng gạch của bức tường, từ chân tường lên trên. |
| `blockersLabel` | string | Tên rào cản do các chướng ngại tạo thành, hiển thị dưới dạng tiêu đề phía trên chúng. |
| `blocks` | array | Các khối có nhãn trên vùng vẽ, mỗi khối chứa các ý, hoặc các thành phần cố định của một khung phương pháp có tên. |
| `boardSize` | integer | Số giao điểm được cung cấp trên mỗi trục của một bàn cờ hữu hạn, đầy đủ. |
| `borderWidth` | integer or number | Độ dày đường viền của đồ họa nguồn được cung cấp, tính theo đơn vị tọa độ đã khai báo của đồ họa đó. |
| `bottomLeft` | string | Nhãn góc phần tư phía dưới bên trái. |
| `bottomRight` | string | Nhãn góc phần tư phía dưới bên phải. |
| `bottom` | integer or number | Khoảng lùi vào trong từ biên dưới của nguồn được cung cấp, tính theo đơn vị tọa độ đã khai báo. |
| `boundary` | object | Nhóm ngoài cùng chứa mọi nhóm khác. |
| `boxes` | array | Các vùng chiếm chỗ được cung cấp của các hộp không trong suốt đã định vị, kèm chuỗi ngữ cảnh cấp trên và cấp xếp chồng trong nguồn được xác định chính xác. |
| `branches` | array | Các nhánh tỏa ra từ một chủ đề trung tâm. |
| `branchLabel` | string | Tiêu đề phía trên tên các nhánh. |
| `budget` | integer or number | Hạn mức chi tiêu được cung cấp cho một gói, một đề nghị đủ điều kiện hoặc một sổ theo dõi cam kết, tính theo đơn vị giá trị đã khai báo. |
| `buffers` | array | Các khoảng dự phòng an toàn được cung cấp, mỗi khoảng có phần dư và mức rủi ro gây áp lực lên phần dư đó, cùng tính bằng một đơn vị. |
| `buffer` | integer | Mức dự phòng cho một kế hoạch hoặc đợt triển khai, được khai báo bằng số nguyên. |
| `bufferUsed` | integer | Số đơn vị dự phòng đã sử dụng tính đến một mốc kiểm tra, biểu thị bằng số nguyên. |
| `buckets` | array | Các bậc có giới hạn, được phân bổ từ một lượng duy nhất được cung cấp theo đúng thứ tự ưu tiên, mỗi bậc nhận tối đa đến giới hạn của mình trước khi phần dư chuyển sang bậc tiếp theo. |
| `cabinetDepth` | integer | Chiều dài được cung cấp, đo từ mặt sau tủ đến mặt trước khi đóng dọc theo trục chuyển động của ngăn kéo. |
| `calendars` | array | Các lịch có mã định danh, kèm chính xác những ngày trong tuần thường được tính. |
| `callouts` | array | Các nhãn trỏ đến từng bộ phận của đối tượng. |
| `candidateLabel` | string | Tiêu đề phía trên cột ứng viên. |
| `candidates` | array | Các phương án trong một quyết định có chấm điểm hoặc xếp hạng. |
| `candidateStarts` | array | Hai vị trí bắt đầu có nhãn được cung cấp cho tác vụ có thể dịch chuyển trong phép so sánh. |
| `capitalCall` | number | Vốn nhà đầu tư đã góp vào quỹ trong kỳ được nêu. |
| `cards` | array | Các thẻ trong bố cục dạng thẻ. |
| `capacity` | integer or number | Lượng tài nguyên khả dụng được cung cấp rõ ràng, tính trên cùng cơ sở với các cam kết. |
| `capacityLabel` | string | Tiêu đề nêu tên lượng tài nguyên khả dụng được chỉ định rõ. |
| `cars` | array | Các cabin hoặc nhóm thang máy được cung cấp kèm tên và chính xác các tầng mà từng cabin hoặc nhóm phục vụ. |
| `cartonLength` | number | Chiều dài đáy thùng các tông được cung cấp, đo dọc theo chiều dài pallet. |
| `cartonWidth` | number | Chiều rộng đáy thùng các tông được cung cấp, đo theo chiều ngang pallet. |
| `cashFlows` | array | Các khoản thu hoặc chi có ghi ngày, được quy cho các dự án đầu tư vốn. |
| `cashReceived` | number | Số tiền thực thu trong kỳ theo hợp đồng đã khai báo hoặc toàn bộ sổ quyết toán đã khai báo. |
| `caught` | integer | Số nguyên được cung cấp cho biết số đơn vị mà lưới an toàn, biện pháp kiểm soát hoặc chính sách đã chặn được, đặt cạnh số đơn vị đã lọt qua các kẽ hở. |
| `ceiling` | number | Mức đáp ứng giới hạn theo mô hình của một kênh có hiện tượng bão hòa. |
| `censored` | integer | Số đối tượng kết thúc theo dõi ở độ tuổi chỉ định mà chưa ghi nhận biến cố. |
| `centerSeats` | integer | Số ghế trong khối ghế giữa của một hàng. |
| `challenges` | array | Các ý kiến phản đối được cung cấp, gắn với đúng các lý do làm căn cứ và kèm lời đáp tương ứng. |
| `changeLabel` | string | Tiêu đề phía trên mức thay đổi được tính so với kỳ trước, chẳng hạn như so với tháng Bảy. |
| `channels` | array | Các kênh truyền thông có tên, kèm mức chi và các tham số của mô hình đáp ứng. |
| `cheap` | number | Tỷ lệ người trả lời khảo sát cho rằng một mức giá nhất định là rẻ, bao gồm cả những người cho là quá rẻ. |
| `checkpoints` | array | Các mốc kiểm tra đã ghi nhận, chẳng hạn như bản sao dùng để khôi phục, thông tin trạng thái có ghi ngày hoặc khoảng dự báo có ghi ngày. |
| `choice` | string | Phương án quyết định ứng với một kết quả. |
| `choices` | array | Các phương án phân loại được cung cấp, mỗi phương án thuộc đúng chiều dữ liệu có tên tương ứng. |
| `claim` | string | Luận đề trọng tâm được cung cấp để sơ đồ lập luận xem xét. |
| `claims` | array | Các trường hợp tổn thất độc lập được cung cấp, được đánh giá theo cùng một quy tắc áp dụng cho từng sự kiện. |
| `classes` | array | Các hạng vé có tên, kèm mệnh giá. |
| `clientVersion` | string | Tham chiếu chính xác được cung cấp đến phiên bản máy khách trong một tổ hợp các phiên bản tương thích đồng thời. |
| `clientVersions` | array | Toàn bộ nhãn được cung cấp trên trục phiên bản máy khách. |
| `cliffMonths` | integer | Số tháng làm việc trước lần đầu tiên được xác lập quyền hưởng. |
| `closePrice` | number | Giá đóng cửa được cung cấp cho một phiên giao dịch được quan sát. |
| `closures` | array | Các ngày ngoại lệ được cung cấp mà vào đó công việc theo lịch thông thường tạm ngừng. |
| `cohort` | string | Nhóm thuần tập chính xác của một quan sát. |
| `color` | string | Màu của vật liệu hoặc thành phần thực tế được thể hiện trong hình cắt, dưới dạng giá trị thập lục phân gồm sáu chữ số. |
| `combinations` | array | Các tổ hợp có tên, mỗi tổ hợp chọn đúng một phương án được cung cấp cho mỗi chiều phân loại. |
| `completed` | integer | Khối lượng công việc hoàn thành trong một kỳ được cung cấp dưới dạng số nguyên và được trừ khỏi khối lượng còn tồn đọng. |
| `commissionPercent` | number | Hoa hồng bán hàng biên tính theo tỷ lệ phần trăm giá trị đơn hàng được ghi nhận trong một bậc. |
| `commitments` | array | Các nhu cầu tài nguyên theo kế hoạch được cung cấp, có thể thấp hơn hoặc vượt quá lượng khả dụng. |
| `compartments` | array | Các ngăn có kích thước cố định bằng nhau trong cùng một vật chứa, theo thứ tự được cung cấp, mỗi ngăn chứa một lượng được cung cấp và được vẽ thành các đơn vị đếm được. |
| `capInsets` | object | Các khoảng lùi từ mép được cung cấp theo tọa độ nguồn, xác định các vùng góc cố định và một dải co giãn ở giữa trên mỗi trục. |
| `categories` | array | Các nhãn có thứ tự dọc theo trục danh mục của biểu đồ hoặc trên các nhánh nguyên nhân được phân nhóm. |
| `category` | string | Nhãn danh mục nhỏ phía trên thẻ hoặc tham chiếu chính xác đến danh mục của một nguyên nhân được thống kê. |
| `cells` | array | Các ô trong lưới, mỗi ô được định vị bằng `row` và `column`. |
| `children` | array | Các quan hệ thành viên cấp con được cung cấp, giữ nguyên thứ tự ban đầu. |
| `chromosomes` | array | Các bản ghi được cung cấp cho những nhiễm sắc thể tương đồng có tâm động và có mã định danh trong một bộ nhiễm sắc thể minh họa đầy đủ. |
| `clauses` | array | Các mệnh đề ngữ pháp đơn vị từ vựng được cung cấp theo thứ tự, mỗi mệnh đề giữ nguyên các chuỗi thay thế và giới hạn số lần xuất hiện. |
| `classLabels` | object | Bản dịch tùy chọn, bao gồm đầy đủ các lớp cố định trong biểu đồ phân loại. |
| `cliffLabel` | string | Tiêu đề đặt tên cho ranh giới mà tại đó một trạng thái có trật tự có thể đột ngột chuyển sang mất trật tự, chẳng hạn như Ngưỡng sụp đổ do tự mãn. |
| `causes` | array | Các nguyên nhân trong phân tích nhân quả, được nhóm theo danh mục hoặc nêu rõ chính xác các đường dẫn đến sự kiện mất kiểm soát. |
| `center` | string | Nhãn được vẽ ở giữa vòng, vùng giao nhau hoặc khung đề xuất thay đổi. |
| `cd` | string | Nhãn của phần giao giữa tập hợp thứ ba và tập hợp thứ tư. |
| `centerLabel` | string | Tiêu đề nêu nội dung mà `center` biểu thị, chẳng hạn như mục tiêu chung. |
| `championLabel` | string | Tiêu đề nêu danh hiệu của người thắng chung cuộc trong sơ đồ đấu loại trực tiếp, chẳng hạn như Nhà vô địch. |
| `change` | string | Mức thay đổi được cung cấp cho một chỉ số, hiển thị nguyên văn. |
| `changeovers` | array | Thời gian thiết lập được cung cấp cho từng chiều chuyển đổi giữa các trạng thái vận hành xác định. |
| `changes` | array | Các hàng trước/sau. |
| `attacks` | array | Các lần bắt đầu phát âm trong bản nhạc được cung cấp theo thứ tự, kèm trường độ tính bằng đơn vị phách đã khai báo. |
| `barres` | array | Các thế chặn bằng một ngón tay được cung cấp, trải trên đúng các dây đàn chỉ định tại cùng một phím. |
| `baseId` | string | Mặt nguồn chính xác làm mốc cho hướng gấp khối đa diện đã khai báo. |
| `characteristics` | array | Các đặc tính kỹ thuật được cung cấp có mối quan hệ và tương quan từng cặp được thể hiện trên sơ đồ. |
| `characteristicId` | string | Tham chiếu chính xác đến một đặc tính kỹ thuật được cung cấp. |
| `characteristicIds` | array | Các tham chiếu chính xác đến những đặc tính kỹ thuật được cung cấp trong một cặp tương quan không phân biệt thứ tự. |
| `check` | object | Quyết định mà luồng thử lại quay về sau mỗi vòng lặp. |
| `checked` | boolean | Cho biết tác vụ đã hoàn thành hay chưa. |
| `chasm` | string | Ghi chú về khoảng cách giữa nhóm chấp nhận sớm và nhóm đa số sớm trên đường cong chấp nhận. |
| `chip` | string | Văn bản ngắn trong nhãn nhỏ của một bước. |
| `chipKind` | string | Loại nội dung trong nhãn nhỏ của một bước. |
| `code` | string | Mã ngắn của một dấu, gồm một chữ cái hoặc chữ số, dùng để chỉ một mục trong `codes`. |
| `codes` | array | Chú giải của lưới mã hóa, gồm từng mã và ý nghĩa tương ứng. |
| `cohorts` | array | Các nhóm bắt đầu cùng thời điểm, mỗi nhóm có số thành viên ban đầu và số thành viên còn lại trong từng kỳ tiếp theo. |
| `colorants` | array | Toàn bộ thành phần mực in có mã định danh được cung cấp theo mô hình tách màu đã khai báo. |
| `column` | integer or string | Cột của ô, được biểu thị bằng chỉ số bắt đầu từ 0 hoặc đúng định danh cột được cung cấp, theo khai báo trong đặc tả. |
| `committed` | number | Giá trị bổ sung của các cơ hội bán hàng đã có cam kết, không bao gồm doanh số đã ghi nhận. |
| `comparisonLabel` | string | Tên hiển thị chính xác của nhóm hoặc chuỗi dữ liệu so sánh được cung cấp. |
| `comparisonValue` | number | Giá trị cùng thời điểm được cung cấp cho đối tượng so sánh, tính trên cùng cơ sở quan sát. |
| `componentUses` | array | Số lượng từng linh kiện được cung cấp cho mỗi bản của các cụm lắp ráp con có mã định danh. |
| `containers` | array | Các thùng có mã định danh, kèm tầng, chồng và điểm đến để dỡ hàng. |
| `contracts` | array | Các thỏa thuận thương mại có tên, kèm ngày thông báo và ngày gia hạn. |
| `contribution` | number | Số dư đảm phí của sản phẩm được cung cấp sau khi trừ biến phí, tính bằng cùng đơn vị tiền tệ với doanh thu. |
| `controlCount` | integer | Tổng số đối tượng được quan sát trong nhóm đối chứng của một thí nghiệm. |
| `controlSuccesses` | integer | Số lượt chuyển đổi ghi nhận được trong nhóm đối chứng. |
| `coreRadius` | number | Bán kính được cung cấp của bề mặt ngoài lõi, nằm dưới mọi lớp vật liệu quấn quanh lõi. |
| `correlation` | number | Hệ số tương quan giữa tỷ suất sinh lợi của hai tài sản đã khai báo. |
| `cost` | integer or number | Vốn đầu tư cần thiết cho một dự án không thể chia nhỏ hoặc tổng giá trị có thể dùng để so sánh của một đề nghị được cung cấp. |
| `costCells` | array | Toàn bộ số liệu chi phí quan sát được cung cấp cho các cặp kịch bản–phương án được xác định rõ. |
| `courses` | array | Các lần xuất hiện có mã định danh của hàng vòng sợi trong phần hình cắt cúp, được cung cấp theo thứ tự đã khai báo. |
| `columnAxis` | string | Nhãn của trục cột. |
| `columns` | array | Các cột của bảng hoặc lưới. |
| `components` | array | Các bộ phận của một cụm lắp ráp hoặc các bộ phận được liệt kê trong một lớp. |
| `coefficients` | array | Các hệ số tuyến tính được cung cấp theo thứ tự, tương ứng chính xác với các biến X và Y đã đặt tên. |
| `conclusion` | object | Kết luận rút ra từ một tập con của các nút được cung cấp, gồm nhãn và các nút thành viên theo thứ tự trong vòng lặp. |
| `constraints` | array | Các bất đẳng thức tuyến tính có tên được cung cấp để xác định một miền khả thi liên tục. |
| `contours` | array | Các đường biên khép kín có mã định danh của mục tiêu được cung cấp theo một mô hình không gian được khai báo rõ ràng. |
| `cons` | array | Các luận điểm phản đối. |
| `consLabel` | string | Tiêu đề phía trên các luận điểm phản đối. |
| `consumers` | array | Các nút đọc dữ liệu từ một nút trung tâm. |
| `contenderLabel` | string | Tiêu đề nêu tên nhóm đối tượng cạnh tranh để giành một số suất cố định, chẳng hạn như Ứng viên hoặc các SKU. |
| `contenders` | array | Tên chính xác được cung cấp của các đối tượng cạnh tranh để giành số suất cố định `capacity`, trong đó các đối tượng được yêu cầu xếp vào suất được liệt kê trước. |
| `continuation` | array | Các bước sau khi vượt qua bước kiểm tra thử lại. |
| `condition` | string | Kiểu hình được cung cấp có trạng thái quan sát được ở từng người được biểu thị theo chú giải. |
| `consultandId` | string | Tham chiếu chính xác đến người được cung cấp thông tin và đang tìm kiếm tư vấn. |
| `count` | integer | Số quan sát hoặc thành viên được cung cấp trong một khoảng, nhóm thuần tập, tổ hợp danh mục hoặc quỹ đạo hoàn chỉnh, số đơn vị trong một cơ cấu đầy đủ gồm một trăm đơn vị, số thẻ được cung cấp rõ ràng tại một vị trí trong mạng Petri, số cặp electron dùng chung trong một liên kết Lewis đã khai báo hoặc số ký hiệu liên tiếp mà một phép toán đã khai báo tiêu thụ hoặc phát ra. |
| `countLabel` | string | Tiêu đề phía trên các số đếm được cung cấp, chẳng hạn như số thành viên ban đầu bên cạnh các hàng của từng nhóm thuần tập. |
| `counts` | array | Số quan sát được cung cấp trong các khoảng phân phối liên tiếp có độ rộng bằng nhau. |
| `cutoff` | integer | Mốc thời gian đã trôi qua muộn nhất vẫn được tính cho một chuyến xuất phát đã khai báo. |
| `days` | number | Số ngày đã trôi qua ở trạng thái hiện tại. |
| `deadline` | integer | Mốc thời gian đã trôi qua muộn nhất được cung cấp để hoàn thành mọi tác vụ bắt buộc theo mô hình đã khai báo. |
| `deals` | array | Các giao dịch bán hàng đã chốt được ghi nhận trong cùng kỳ tính hoa hồng, theo thứ tự thời gian. |
| `defectPercentages` | array | Các tỷ lệ phần trăm đơn vị lỗi trong tổng thể được cung cấp trên thang 0–100 cho một quy tắc lấy mẫu cố định. |
| `deliverySite` | object | Tọa độ và nhãn được cung cấp cho điểm đến cuối cùng của lô hàng. |
| `demand` | integer | Số đơn vị nhu cầu ngắn hạn dự báo trong một kỳ tính công suất. |
| `peakDemand` | number | Mức tải đỉnh dự báo mà một tài nguyên phải đáp ứng, được cung cấp theo cùng đơn vị với `capacity` của tài nguyên đó. |
| `demandLabel` | string | Tiêu đề nêu đại lượng mà các mức nhu cầu đỉnh được cung cấp đo lường, chẳng hạn như Nhu cầu đỉnh dự báo. |
| `devices` | array | Thiết bị đã lắp đặt, kèm vị trí trên giá đỡ và phụ tải điện. |
| `dimensionUnit` | string | Đơn vị đo chiều dài chung được cung cấp cho các kích thước bên ngoài của kiện hàng. |
| `directDistance` | number | Khoảng cách được cung cấp từ một điểm xuất phát đến địa điểm nhận hàng theo tuyến đường trực tiếp giữa hai điểm. |
| `dispatches` | array | Các chuyến xuất phát có tên được cung cấp, kèm thời hạn chót tính theo cùng một mốc thời gian. |
| `displayDistance` | integer | Vị trí theo phương ngang được cung cấp của màn hình trên trục mặt cắt chung. |
| `displayPlane` | object | Các vị trí và giới hạn theo phương thẳng đứng được cung cấp của màn hình trong mặt cắt đường ngắm. |
| `distance` | integer | Độ lệch tính bằng byte được cung cấp, tính lùi từ vị trí đầu ra hiện tại trong mô hình giải mã bằng cách ghi trực tiếp hoặc sao chép đã khai báo. |
| `densityModel` | string | Mô hình làm trơn bằng toán học được cung cấp tường minh, phân biệt với các giá trị quan sát được và phân phối tổng thể suy ra từ dữ liệu. |
| `correlations` | array | Các mối tương quan định tính được cung cấp giữa các cặp đặc tính kỹ thuật xác định chính xác. |
| `coverage` | string | Khai báo tường minh về mức độ đầy đủ của các quan sát được cung cấp và điều kiện ban đầu nếu có liên quan. |
| `crossings` | array | Các thao tác bắt chéo sợi cục bộ theo kiểu đè trên hoặc luồn dưới được cung cấp theo thứ tự trong nguồn. |
| `crossoverLabel` | string | Chú thích cho kỳ đầu tiên mà mức tăng trưởng tính được đạt đến tổng số tiền đã gửi, chẳng hạn như Tăng trưởng vượt số tiền đóng góp. |
| `criteria` | array | Các tiêu chí dùng để đánh giá ứng viên hoặc phương án. |
| `critical` | number | Ngưỡng được cung cấp mà tại đó hệ tích trữ trở nên mất ổn định, tính theo cùng thang đo với lượng tích trữ. |
| `currentLabel` | string | Tên gọi của các giá trị hiện tại hoặc giá trị đánh giá được cung cấp, chẳng hạn như dấu chỉ mức hiện tại trong bảng chú giải mức độ trưởng thành. |
| `currentLevel` | string | Tên chính xác của mức được cung cấp mà một mục hiện được đánh giá là đạt được. |
| `currentStage` | string | Tiêu đề chính xác của giai đoạn được cung cấp mà một hành trình đã đạt tới. |
| `currentMarker` | object | Mức hiện tại chính xác và chú thích đánh dấu mức đó. |
| `cta` | string | Nội dung lời kêu gọi hành động trên một gói giá. |
| `cycles` | array | Các chu kỳ cải tiến liên tiếp theo thứ tự thời gian, mỗi chu kỳ có khoảng thời gian, mức đạt được và tiêu chuẩn giúp duy trì mức đó. |
| `customerNeeds` | array | Các nhu cầu của khách hàng được cung cấp kèm trọng số tầm quan trọng tương đối được nêu rõ cho từng nhu cầu. |
| `cut` | object | Đa giác cắt xuyên được cung cấp trong hệ tọa độ của tờ giấy sau lần gấp cuối cùng. |
| `dataType` | string | Kiểu của một trường dữ liệu, giữ nguyên cách viết (uuid, text, timestamp). |
| `date` | string | Thời điểm xảy ra sự việc, giữ nguyên cách viết. |
| `dateLabel` | string | Tiêu đề phía trên cột ngày tháng. |
| `delta` | number | Mức thay đổi của một chỉ số. |
| `deltaUnit` | string | Đơn vị đo mức thay đổi của một chỉ số. |
| `department` | string | Phòng ban của một thành viên. |
| `deathYear` | integer | Năm mất của một người theo lịch Gregory được cung cấp. |
| `delay` | string | Khoảng thời gian chậm trễ được cung cấp của một mục bị trễ, giữ nguyên cách viết, chẳng hạn như 2 tuần. |
| `deceased` | boolean | Thông tin được cung cấp tường minh về việc một người đã qua đời hay chưa. |
| `departure` | number | Thời điểm rời đi được cung cấp của một bản ghi đã ghép khớp trên hệ tọa độ thời gian chung. |
| `departments` | array | Các phòng ban trực thuộc một lãnh đạo. |
| `denominators` | array | Các tổng số được cung cấp, tương ứng một đối một với các tử số hoặc danh mục đã đánh chỉ mục. |
| `denominator` | integer | Tổng số đơn vị được cung cấp làm cơ sở tính tỷ phần chính xác, giá trị null được chỉ định tường minh nghĩa là chưa biết tổng số. |
| `description` | string | Văn bản phụ bên dưới tiêu đề, tên hoặc nhãn. |
| `depth` | integer or number | Kích thước theo phương ngang được cung cấp dọc theo trục thứ hai của mặt bằng phòng hoặc phần diện tích đồ nội thất chiếm trên sàn. |
| `destination` | object | Vị trí đích được cung cấp mà một mục di chuyển đến, xác định bằng `x` và `y` trên cùng các trục với vị trí hiện tại. |
| `detailLabel` | string | Tiêu đề phía trên phần nội dung mà mỗi nhánh điều chỉnh từ chủ đề chung. |
| `detractorsLabel` | string | Tên đã dịch của nhóm người chấm từ 0 đến 6 điểm, bao gồm cả hai đầu mút, trong chỉ số Net Promoter Score. |
| `dimensions` | array | Các yếu tố phân loại có tên kèm các phương án được cung cấp cho từng yếu tố. |
| `direction` | string | Hướng diễn biến của một đối tượng, cho biết một chỉ số tăng, giảm hay giữ nguyên hoặc một luồng tách khỏi dòng chính theo hướng lên hay xuống. |
| `downLabel` | string | Tên của nhóm luồng được cung cấp tách khỏi dòng chính theo hướng xuống. |
| `distanceFromStart` | number | Khoảng cách được cung cấp từ điểm dừng đầu tiên đến một điểm dừng dọc theo tuyến, tính bằng `distanceUnit`, bằng 0 đối với điểm dừng đầu tiên. |
| `distanceUnit` | string | Đơn vị được cung cấp dùng chung cho các khoảng cách trên tuyến. |
| `distribution` | number | Số tiền mặt hoàn trả cho các nhà đầu tư của quỹ trong kỳ. |
| `doLabel` | string | Tiêu đề phía trên những việc nên làm. |
| `dontLabel` | string | Tiêu đề phía trên những việc không nên làm. |
| `dropLabel` | string | Tiêu đề chỉ tỷ lệ hao hụt ở mỗi giai đoạn so với giai đoạn trước, được tính toán và làm tròn, chẳng hạn như Tỷ lệ hao hụt so với giai đoạn trước, đã làm tròn. |
| `donts` | array | Những việc cần tránh. |
| `dos` | array | Những việc cần làm. |
| `doors` | array | Các ô được đánh số theo thứ tự đếm ngược, mỗi ô được mở khi hoàn thành công việc tương ứng. |
| `dropped` | array | Kích thước được cung cấp của các mục bị loại bỏ hoặc bỏ sót trong một nhóm, mỗi mục được biểu thị bằng một dấu. |
| `drawerDepth` | integer | Chiều dài ngăn kéo được cung cấp dọc theo trục tịnh tiến. |
| `drawerHeight` | integer | Chiều cao ngăn kéo được cung cấp theo phương thẳng đứng. |
| `drawers` | array | Các ngăn kéo của tủ theo thứ tự từ trên xuống, mỗi danh mục có một ngăn với số lượng được cung cấp dưới dạng số nguyên. |
| `drawerTravel` | integer | Độ dịch chuyển tịnh tiến yêu cầu của ngăn kéo, đo từ vị trí đóng hoàn toàn. |
| `drawerWidth` | integer | Chiều rộng ngăn kéo được cung cấp theo phương vuông góc với trục chuyển động. |
| `drivingForces` | array | Các yếu tố định tính được cung cấp tường minh có tác dụng thúc đẩy một thay đổi được đề xuất. |
| `drivers` | array | Các lực làm quay bánh đà. |
| `driverId` | string | Định danh chính xác được cung cấp của bộ phận chủ động trong bộ truyền động cơ khí đã khai báo. |
| `driverLength` | integer | Chiều dài chốt trên được cung cấp, tính theo đơn vị đo không gian đã khai báo. |
| `duration` | integer or number | Thời gian đã trôi qua của một hoạt động được cung cấp theo một đơn vị chung. |
| `durations` | array | Các khoảng thời gian đã trôi qua được cung cấp theo đúng thứ tự của các hoạt động tương ứng. |
| `demandRate` | integer or number | Tốc độ tiêu thụ lượng dự trữ trong mô hình được cung cấp, tính trên mỗi đơn vị thời gian đã nêu. |
| `deposit` | number | Khoản tiền bằng nhau được cung cấp để cộng vào số dư tính lãi kép vào đầu mỗi kỳ. |
| `depositLabel` | string | Tiêu đề chỉ số tiền nộp vào số dư tính lãi kép, chẳng hạn như Các khoản đóng góp của bạn. |
| `depletionLabel` | string | Tiêu đề chỉ thời điểm tính được khi nguồn lực sẽ cạn kiệt nếu tiếp tục được sử dụng với các tốc độ hiện tại, chẳng hạn như Hết số giờ khả dụng. |
| `durationLabel` | string | Tiêu đề cho biết ý nghĩa của các khoảng thời gian được vẽ, chẳng hạn như Số ngày trung bình ở mỗi giai đoạn. |
| `durationUnit` | string | Đơn vị chung chính xác dùng để cung cấp các khoảng thời gian đã trôi qua. |
| `earliest` | integer | Thời gian từ lúc bắt đầu đến lúc hoàn thành sớm nhất được cung cấp trong ước lượng ba điểm. |
| `earliestDate` | string | Ngày giao hàng sớm nhất được cung cấp trong khoảng thời gian dự báo đã ghi rõ. |
| `elapsed` | integer | Thời gian đã trôi qua kể từ khi bắt đầu chuỗi khoảng thời gian liên tiếp, được cung cấp theo đơn vị chung của các khoảng đó. |
| `earnedValue` | number | Giá trị lũy kế theo ngân sách của khối lượng công việc đã thực hiện tính đến ngày báo cáo. |
| `edgeLabel` | string | Ý nghĩa của đường nối giữa các nút, hiển thị dưới dạng chú giải cho đường nối đó, chẳng hạn như Đã tích hợp hoặc Tài khoản dùng chung. |
| `edges` | array | Các liên kết giữa các nút. |
| `effect` | object | Vấn đề hoặc kết quả mà phân tích nhân quả giải thích. |
| `effectiveDate` | string | Ngày được cung cấp mà một sự kiện hoặc thay đổi đã ghi nhận bắt đầu có hiệu lực. |
| `effectLabel` | string | Tên ngắn gọn của kết quả quan sát được trong sơ đồ nhân quả có ghi số đếm. |
| `elements` | array | Các phần tử của một tập hợp hoặc phần giao. |
| `end` | integer or number or string | Điểm cuối của một phạm vi, có thể là ngày tháng giữ nguyên cách viết, giới hạn dạng số hoặc chỉ mục ô dạng số nguyên. |
| `exposure` | number | Mức áp lực hoặc nhu cầu được cung cấp để đối chiếu với biên dự phòng an toàn hoặc các giới hạn rủi ro, tính theo cùng đơn vị. |
| `exposureLabel` | string | Tiêu đề cho biết các mức phơi nhiễm đo lường điều gì, chẳng hạn như Mức giảm EBITDA trong kịch bản bất lợi. |
| `risks` | array | Các rủi ro được cung cấp, mỗi rủi ro có các giới hạn về khẩu vị, mức dung sai và khả năng chịu đựng rủi ro cùng mức phơi nhiễm hiện tại, tất cả tính theo cùng một thước đo. |
| `appetite` | number | Giới hạn trên được cung cấp của mức rủi ro mà một tổ chức chủ động chấp nhận, tính theo thước đo mức phơi nhiễm. |
| `tolerance` | number | Giới hạn trên được cung cấp của mức biến động có thể chấp nhận vượt quá khẩu vị rủi ro, tính theo thước đo mức phơi nhiễm. |
| `endLabel` | string | Tên điểm kết thúc của các tuyến, tương ứng với `startLabel` ở đầu tuyến. |
| `endMinute` | integer | Thời điểm kết thúc khung giờ làm việc định kỳ, tính bằng số phút kể từ nửa đêm theo giờ địa phương. |
| `endPercent` | number | Giá trị cuối của đường biên được cung cấp, tính bằng điểm phần trăm, trong đó 1 biểu thị 1%. |
| `energyReference` | string | Mốc tham chiếu chung được cung cấp cho các tọa độ năng lượng. |
| `entries` | array | Các bản ghi trong một danh sách, dòng thời gian, bảng xếp hạng hoặc thang đo thứ bậc có tên. |
| `entrances` | array | Các cổng song song được cung cấp để mọi người đi qua, mỗi cổng có thông tin về hàng người đang chờ, số người đã được cho qua trong khoảng thời gian kiểm đếm và trạng thái đóng hay mở. |
| `entities` | array | Các thực thể của mô hình dữ liệu, mỗi thực thể được vẽ dưới dạng một hộp liệt kê các trường của thực thể đó. |
| `endpoints` | array | Điểm đầu và điểm cuối trong không gian được cung cấp cho một kết nối hoặc tuyến đường. |
| `entity` | string | `id` của thực thể chứa trường đó. |
| `equipment` | array | Phần diện tích chiếm trên sàn của các thiết bị có định danh và các vùng cần thiết để bảo trì, được cung cấp cho một tầng đã khai báo. |
| `eventCount` | integer | Số biến cố quan sát được ở một độ tuổi theo dõi nhất định trong số các đối tượng vẫn có nguy cơ. |
| `eventDate` | string | Ngày chính xác theo lịch được cung cấp mà thay đổi đã nêu tên bắt đầu có hiệu lực. |
| `eventLabel` | string | Nhãn ngắn của một sự kiện hoặc thay đổi được cung cấp, hiển thị tại ranh giới tương ứng. |
| `events` | array | Các thời điểm hoặc khoảng thời gian có ranh giới được xác định tường minh trên dòng thời gian. |
| `evidence` | string | Quan sát hoặc mệnh đề nguồn được cung cấp để hỗ trợ một lập luận, bao gồm cả mệnh đề quan sát được có tỷ số khả dĩ có điều kiện được mô hình hóa. |
| `evidenceRecords` | array | Các bản ghi được cung cấp có nguồn gốc bằng chứng được truy nguyên chính xác đến một bản ghi cha duy nhất. |
| `excessLabel` | string | Tiêu đề chỉ phần vượt quá năng lực đáp ứng của các cam kết theo kế hoạch, được tính từ dữ liệu. |
| `expectedReturn` | number | Tỷ suất sinh lợi kỳ vọng của tài sản tính theo phần trăm trong kỳ hạn đã khai báo. |
| `expensive` | number | Tỷ lệ người trả lời khảo sát cho rằng một mức giá nhất định là đắt, bao gồm cả những người cho là quá đắt. |
| `experiments` | array | Các thử nghiệm đề xuất được cung cấp, gắn với chính xác từng giải pháp được đề xuất tương ứng. |
| `expiryYear` | integer | Năm dương lịch mà hợp đồng thuê hết hạn. |
| `externals` | array | Các hệ thống nằm ngoài hệ thống đang xét mà hệ thống này sử dụng hoặc nhận lời gọi từ đó. |
| `entrants` | array | Các đối thủ có định danh được cung cấp trong sơ đồ thi đấu đã khai báo là đầy đủ. |
| `electronPairs` | array | Các cặp gồm hai electron không tham gia liên kết có định danh được cung cấp, gắn với các nguyên tử được xác định chính xác. |
| `exclusion` | object | Vùng dành riêng được cung cấp mà văn bản trong dòng không được phép chiếm trong mô hình dàn dòng đã khai báo. |
| `eyeDistance` | integer | Vị trí theo phương ngang được cung cấp của mắt trên trục mặt cắt chung. |
| `eyeHeight` | integer | Độ cao của mắt được cung cấp trong mặt cắt đường ngắm. |
| `facings` | integer | Số gói hàng liền kề có thể nhìn thấy trong một dãy sản phẩm. |
| `factor` | number | Hệ số nhân được cung cấp biểu thị mức thay đổi của một đại lượng đo được sau mỗi khoảng trọn vẹn. |
| `factors` | array | Các yếu tố bên trong và bên ngoài có định danh mà các chiến lược đề xuất tham chiếu đến. |
| `faces` | array | Các tấm mặt đa diện có định danh được cung cấp tại vị trí chính xác của các ô trên mặt phẳng. |
| `failedSupplierId` | string | Tham chiếu chính xác đến nhà cung cấp bị loại khỏi mô hình phân công. |
| `failure` | string | Sự cố xảy ra tại giai đoạn duy nhất được quy trình đánh dấu là bị lỗi. |
| `firstAcceptedCount` | integer | Số thành viên trong nhóm ban đầu được thông qua ngay ở lần xét duyệt đầu tiên. |
| `firstCompletion` | integer | Thời gian đã trôi qua được cung cấp tính đến lần đầu tiên hoàn thành một hành động định kỳ. |
| `firstDue` | integer | Thời hạn đầu tiên được cung cấp, tính từ đầu khung thời gian làm việc định kỳ. |
| `firstOnly` | integer | Số đối tượng chỉ thuộc tập hợp thứ nhất trong bản ghi độ bao phủ tại một thời điểm. |
| `floats` | array | Các khoản được cung cấp giúp một chủ thể duy trì khả năng đáp ứng các `commitments` của mình, tính trên cùng một cơ sở. |
| `floor` | string | Tầng chính xác áp dụng hợp đồng thuê đã khai báo. |
| `floors` | array | Các tầng của một bất động sản theo thứ tự từ dưới lên, kèm diện tích có thể cho thuê của từng tầng. |
| `focusLabel` | string | Nhãn chính xác xác định quan sát duy nhất cần nhấn mạnh trong số các quan sát được cung cấp. |
| `foreignAmount` | integer | Giá trị danh nghĩa bằng ngoại tệ được cung cấp cần thanh toán trong phép so sánh đã khai báo. |
| `foreignUnit` | string | Tên chính xác của một đơn vị ngoại tệ trong mô hình thanh toán đã nêu. |
| `forwardRate` | number | Số tiền nội tệ được cung cấp cho mỗi đơn vị ngoại tệ trong giao dịch thanh toán theo tỷ giá cố định đã khai báo. |
| `fragments` | array | Các đoạn mạch con có định danh được cung cấp theo các mốc đã khai báo trên sơ đồ chạc tái bản. |
| `fragile` | string | Tên chính xác của bộ phận duy nhất được cung cấp mà sơ đồ mô tả diễn biến sự cố của bộ phận đó. |
| `fragileLabel` | string | Chú thích trong bảng chú giải cho bộ phận dễ gặp sự cố được cung cấp, chẳng hạn như Điểm lỗi duy nhất. |
| `formalCharge` | integer | Điện tích nguyên tử được cung cấp theo quy ước phân bổ electron Lewis đã khai báo. |
| `frame` | string | Quy ước về hệ quy chiếu quan sát được cung cấp, xác định sự kiện tại đó các vị trí được quan sát. |
| `frames` | array | Các khung cầu ong được nhấc khỏi thùng ong theo thứ tự trong yêu cầu, mỗi nhóm hoặc tài nguyên có một khung, với mức tải được cung cấp theo tỷ lệ phần trăm sức chứa riêng của từng khung. |
| `frictions` | array | Các điểm gây trở ngại được cung cấp dọc theo hành trình có trình tự, theo thứ tự các giai đoạn, mỗi giai đoạn có tối đa một điểm, mỗi điểm nêu rõ giai đoạn, nguyên nhân và tỷ lệ phần trăm số lượt đến bị mất tại đó. |
| `finger` | integer | Số hiệu ngón tay chơi đàn được cung cấp tại một điểm tiếp xúc với nhạc cụ. |
| `folds` | array | Các nếp gấp của tờ vật liệu được cung cấp theo thứ tự và theo quy ước gấp đã khai báo. |
| `forecastDates` | array | Các ngày dự kiến đạt mốc đã ghi nhận, tương ứng một đối một theo đúng thứ tự các ngày báo cáo. |
| `gates` | array | Các điểm ra quyết định giữa các giai đoạn liên tiếp, mỗi điểm nêu rõ quyết định và tiêu chí để được thông qua. |
| `gears` | array | Các bánh răng có định danh được cung cấp kèm số răng thực tế của từng bánh. |
| `grade` | string | Bậc lương chính xác của người đang giữ chức vụ tại thời điểm ghi nhận mức lương. |
| `grades` | array | Các bậc lương theo thứ tự kèm khoảng lương. |
| `grants` | array | Các khoản thưởng bằng cổ phần kèm số lượng cổ phần và lịch xác lập quyền sở hữu riêng cho từng khoản. |
| `groupRate` | number | Mức đóng góp ròng trên mỗi phòng phân bổ cho một đoàn khách được đề xuất. |
| `handleSeconds` | number | Thời gian trung bình tính bằng giây mà một lượt liên hệ được chuyển đến chiếm dụng một nhân viên. |
| `hedgedAmount` | integer | Số đơn vị nguyên được cung cấp của khoản tiền danh nghĩa bằng ngoại tệ được phòng ngừa rủi ro bằng hợp đồng tỷ giá cố định. |
| `highPrice` | number | Mức giá cao nhất trong phiên được cung cấp theo đơn vị giá chung. |
| `holders` | array | Các chủ sở hữu hiện hữu được cung cấp, mỗi người nắm giữ số nguyên đơn vị thuộc cùng một loại quyền sở hữu. |
| `holdingPercent` | number | Chi phí lưu kho hằng năm tính theo tỷ lệ phần trăm giá trị mỗi đơn vị. |
| `holes` | array | Các mục được cung cấp, mỗi mục được vẽ thành một hố gôn, với số lượng dự kiến là số gậy chuẩn và số lượng thực tế là số gậy đã đánh. |
| `holeRadius` | number | Bán kính được cung cấp của mỗi lỗ tròn trong sơ đồ bố trí lỗ lắp ghép. |
| `horizonLength` | integer | Thời lượng được cung cấp của cửa sổ mô hình tính từ thời điểm không. |
| `horizontalRun` | integer | Khoảng cách theo phương ngang được cung cấp dọc theo một đoạn đường dốc. |
| `hubDistance` | number | Khoảng cách được cung cấp từ nơi xuất phát của lô hàng đến trung tâm trung chuyển. |
| `hypothesis` | string | Mệnh đề được cung cấp để đối chiếu với mệnh đề phủ định chính xác của nó trong mô hình xác suất nhị phân. |
| `hypotheses` | array | Các mệnh đề ngang hàng được cung cấp để khảo sát, không khẳng định đó là những nguyên nhân đã được xác lập. |
| `fail` | string | Nhãn của nhánh không đạt trong một phép kiểm tra. |
| `feature` | string | Tính năng mà một hàng trong bảng mô tả. |
| `features` | array | Các tính năng của sản phẩm, gói dịch vụ hoặc bố cục thẻ. |
| `feeling` | string | Cảm xúc của người đó tại một giai đoạn của hành trình. |
| `feelingLabel` | string | Từ ngữ diễn tả cảm xúc đó. |
| `fields` | array | Các trường của mô hình dữ liệu có nêu tên thực thể tương ứng, hoặc các trường theo thứ tự của khung giao thức kèm độ dài được cung cấp. |
| `flagged` | boolean | Cho biết mục có mang dấu cờ được cung cấp cho thiết kế và được giải thích bằng `flagLabel` hay không. |
| `flagLabel` | string | Ý nghĩa của dấu cờ trên các mục được gắn cờ, hiển thị trong phần chú giải. |
| `footer` | array | Hàng cuối của bảng, mỗi cột có một giá trị được cung cấp, chẳng hạn như tổng cộng. |
| `fixedCost` | integer | Chi phí cố định không âm được cung cấp dưới dạng số nguyên đơn vị tiền tệ phụ cho mô hình chi phí đã khai báo. |
| `focus` | string | Nhãn chính xác của phần duy nhất mà biểu đồ làm nổi bật, chẳng hạn như tỷ trọng hiển thị ở tâm mỗi biểu đồ vành khuyên hoặc mục có hàng được tô nổi bật trong ma trận quan hệ. |
| `footnote` | string | Nguồn hoặc ghi chú bên dưới một mục. |
| `foundCount` | integer | Số nguyên được cung cấp cho biết có bao nhiêu mục liên quan đã được tìm thấy trong tập hợp được tìm kiếm. |
| `foundLabel` | string | Tên gọi các mục liên quan đã tìm thấy trong tập hợp được tìm kiếm, chẳng hạn như Được gắn cờ theo quy tắc. |
| `foundation` | object | Phần nền bên dưới các trụ. |
| `from` | string | Định danh chính xác của bản ghi nguồn cho một quan hệ hoặc phép toán đã khai báo. |
| `fullSupportEnd` | string | Ngày kết thúc hỗ trợ đầy đủ theo lịch, không tính ngày này vào thời gian hỗ trợ đầy đủ, sau đó bắt đầu hỗ trợ bảo trì. |
| `extendedSupportEnd` | string | Ngày kết thúc theo lịch của giai đoạn hỗ trợ mở rộng tùy chọn có trả phí sau `supportEnd` của một phiên bản, không tính ngày này vào thời gian hỗ trợ mở rộng. |
| `fromCardinality` | string | Số lượng thể hiện của thực thể `from` tham gia vào một mối quan hệ. |
| `frontLabel` | string | Tên hàng trước trong bố cục hai hàng, chứa các mục đang được ưu tiên triển khai, chẳng hạn như Ưu tiên trước mắt. |
| `frontstage` | string | Hoạt động dịch vụ mà khách hàng nhìn thấy tại một giai đoạn của hành trình. |
| `growthLabel` | string | Tiêu đề đặt tên cho phần số dư tăng thêm ngoài các khoản tiền gửi nhờ lãi kép, chẳng hạn như Tăng trưởng đầu tư. |
| `group` | string | Nhóm mà một mục thuộc về. |
| `goods` | array | Các tài nguyên có định danh được cung cấp kèm toàn bộ số lượng hiện có và đơn vị của từng tài nguyên. |
| `goal` | string | Mục tiêu tổng thể mà một tập hợp các mục tiêu cụ thể hướng tới. |
| `goals` | array | Các mục tiêu được cung cấp để dành riêng tiền cho từng mục tiêu, mỗi mục tiêu có số tiền đã tích lũy và số tiền cần đạt theo cùng một đơn vị. |
| `gender` | string | Nhóm giới tính được cung cấp rõ ràng. |
| `gapLabel` | string | Tên khoảng cách giữa trạng thái hiện tại và trạng thái mục tiêu, hiển thị bên cạnh dấu ngoặc trải hết khoảng cách đó. |
| `gaps` | array | Các lỗ hổng được cung cấp trong phạm vi bảo vệ của lưới an toàn, mỗi lỗ hổng kèm rủi ro chưa được che chắn và số đơn vị đã lọt qua. |
| `groups` | array | Các nhóm chứa các mục. |
| `handoffs` | array | Các lần bàn giao giữa các giai đoạn liên tiếp, theo thứ tự và ít hơn số giai đoạn một lần, mỗi lần nêu tên bàn giao và số lượng bị mất được cung cấp cho lần đó. |
| `headline` | object | Số liệu thống kê chính. |
| `hardLabel` | string | Tiêu đề đặt tên cho các yếu tố cứng của một khung phân chia các yếu tố thành hai nhóm cứng và mềm. |
| `heat` | string | Cường độ của một ô lưới. |
| `height` | integer or number | Kích thước theo chiều dọc được cung cấp của một hình không gian, tính theo đơn vị tọa độ đã khai báo cho hình đó. |
| `heightLabel` | string | Tiêu đề đặt tên cho đại lượng thứ hai mà chiều cao khối của một phần biểu thị cùng với `value` của phần đó, chẳng hạn như Tăng trưởng hoặc Điểm rủi ro. |
| `heightUnit` | string | Đơn vị chung của các giá trị `heightValue`. |
| `heightValue` | number | Đại lượng thứ hai của một phần, được biểu diễn theo tỷ lệ bằng chiều cao khối tính từ mức không, cùng với `value` được biểu thị bằng góc hoặc diện tích của phần đó. |
| `hydrogens` | integer | Số nguyên tử hiđrô liên kết được nêu rõ và hiển thị theo ký pháp hóa học rút gọn đã khai báo. |
| `forecastLabel` | string | Tiêu đề phía trên khoảng dự báo của biểu đồ nối tiếp chuỗi dữ liệu thực tế trong quá khứ. |
| `forecast` | object | Cặp thông tin xác định phần dự báo gồm kỳ đầu tiên chính xác trong `start` và nhãn hiển thị của kỳ đó trong `label`. |
| `foreground` | object | Vùng chiếm chỗ có định danh được cung cấp của hình đồ họa trên cùng theo quy ước tô vẽ đã khai báo. |
| `foregroundTint` | integer or number | Thành phần tiền cảnh được cung cấp của một chất tạo màu in đã khai báo. |
| `hero` | object | Thẻ chính được làm nổi bật ở đầu. |
| `high` | string | Nhãn ở đầu có giá trị cao của một trục. |
| `highInput` | string | Mức cao được cung cấp của một đầu vào được kiểm tra trong phân tích độ nhạy, chẳng hạn như +10%. |
| `highValue` | number | Kết quả được cung cấp khi một đầu vào ở mức cao. |
| `highlight` | object | Mục được làm nổi bật và huy hiệu gắn trên mục đó. |
| `hops` | array | Các điểm mà một yêu cầu đi qua, theo thứ tự. |
| `horizon` | string | Khoảng thời gian trên lộ trình mà một mục thuộc về. |
| `horizons` | array | Các khoảng thời gian cố định của mô hình các chân trời tăng trưởng, theo thứ tự. |
| `hourglasses` | array | Các hạn mức hữu hạn được vẽ cạnh nhau dưới dạng đồng hồ cát, mỗi hạn mức có tổng lượng và lượng đã sử dụng. |
| `hub` | object | Trung tâm mà mọi thành phần khác đều kết nối đến. |
| `hurdles` | array | Các trở ngại gặp phải theo thứ tự trên đường đến mục tiêu, mỗi trở ngại được vẽ thành một rào chắn có chiều cao bằng điểm số của nó. |
| `housings` | array | Các mục được theo dõi, mỗi mục được vẽ thành một hộp đèn tín hiệu có các đèn sáng từ dưới lên đến mức điểm của mục đó. |
| `icon` | string | Định danh biểu tượng. |
| `id` | string | Định danh mà các cạnh và nút cha tham chiếu đến. |
| `importance` | integer | Trọng số không thứ nguyên được cung cấp cho biết tầm quan trọng tương đối của một nhu cầu của khách hàng. |
| `inset` | number | Khoảng cách đồng đều được cung cấp từ đường biên xén vào phía trong đến vùng an toàn. |
| `instrument` | string | Nhạc cụ không có cao độ xác định được cung cấp kèm tên. |
| `inbound` | boolean | Cho biết liên kết của một nút ngữ cảnh có hướng về hệ thống hay không. |
| `hiddenLabel` | string | Tên gọi các mục liên quan chưa được tìm thấy trong tập hợp được tìm kiếm, chẳng hạn như Vẫn chưa phát hiện. |
| `inCount` | integer | Số nguyên được cung cấp cho biết số thành viên gia nhập một quần thể trong một kỳ, chẳng hạn như nhân viên mới tuyển hoặc khách hàng mới thu hút được. |
| `inLabel` | string | Tên gọi các thành viên gia nhập quần thể mỗi kỳ, chẳng hạn như Nhân viên mới tuyển, tương ứng với `outLabel` ở chiều ngược lại. |
| `inService` | string | Nhãn của mục được cung cấp mà một tài nguyên có năng lực hạn chế đang phục vụ, tách biệt với các mục đang xếp hàng chờ tài nguyên đó. |
| `initiatives` | array | Các hạng mục công việc được đưa vào lộ trình. |
| `input` | object | Chuỗi mẫu có tên được cung cấp làm nguồn cho một phép biến đổi rời rạc. |
| `inputs` | array | Tài nguyên, dữ liệu hoặc yêu cầu mà một phép biến đổi sử dụng, hoặc các đầu vào logic có tên của một cổng theo thứ tự. |
| `intensity` | integer or number | Cường độ vật lý tới được cung cấp theo đơn vị và mô hình lan truyền đã khai báo. |
| `intervalDays` | integer | Số ngày nguyên được cung cấp giữa các bản sao liên tiếp mà một cấp lưu giữ duy trì. |
| `intervalLength` | integer | Thời lượng chung của mỗi khoảng vận hành được quan sát. |
| `introduced` | array | Công việc được cung cấp, bổ sung khi điều chỉnh kế hoạch hoặc phạm vi. |
| `introducedLabel` | string | Tiêu đề đặt tên cho công việc được bổ sung vào kế hoạch hoặc phạm vi đã điều chỉnh. |
| `inputsLabel` | string | Tiêu đề phía trên các đầu vào của một phép biến đổi. |
| `inflows` | array | Các lượng được cung cấp đi từ bên ngoài vào các trạng thái của vòng lặp, mỗi lượng nêu rõ trạng thái tiếp nhận, nguồn và số lượng. |
| `inflow` | number | Lượng đi vào trong một kỳ được cung cấp để đối chiếu với `capacity` của kỳ đó. |
| `inflowLabel` | string | Tiêu đề đặt tên cho đối tượng đi vào mỗi kỳ để đối chiếu với năng lực tiếp nhận. |
| `inlet` | object | Lượng được cung cấp đi vào một luồng tuyến tính trước khi bất kỳ vòng lặp nào đưa một phần lượng đó trở lại, kèm nhãn và mô tả. |
| `issuedCount` | integer | Tổng số đơn vị đã xuất từ các lô nhập kho hiện có theo thứ tự xuất kho được chỉ định. |
| `issuedShares` | integer | Số nguyên đơn vị quyền sở hữu được cung cấp, bổ sung trong đợt phát hành đã khai báo. |
| `issues` | array | Các vấn đề tiềm ẩn được cung cấp, mỗi vấn đề có quy mô tính theo cùng một đơn vị và số tháng tròn chưa được phát hiện. |
| `jobs` | array | Các lượt đến theo thứ tự kèm thời lượng phục vụ của từng lượt cho một bộ xử lý duy nhất. |
| `inviteCount` | integer | Tổng số nguyên lời mời được cung cấp đã gửi đến một thế hệ trong vòng lặp mời hoặc giới thiệu, trong đó số lời mời được chấp nhận là `value` của thế hệ đó. |
| `inventoryDays` | number | Số ngày trung bình hàng tồn kho được lưu giữ. |
| `investment` | number | Khoản vốn đầu tư ban đầu có giá trị dương, được ghi nợ khi bắt đầu dự án. |
| `itemLabel` | string | Tiêu đề phía trên cột mục. |
| `items` | array | Các bản ghi được xếp vào các khoảng thời gian trên lộ trình. |
| `journalEntries` | array | Các bút toán nhật ký có định danh được cung cấp, với toàn bộ các khoản ghi nợ và ghi có của từng bút toán cân đối trong mô hình đã khai báo. |
| `entryId` | string | Tham chiếu chính xác đến bút toán nhật ký được cung cấp có chứa một khoản ghi sổ. |
| `itinerary` | array | Các chặng di chuyển được cung cấp theo thứ tự trên các tuyến có tên chính xác giữa các ga được tham chiếu. |
| `kernel` | object | Chuỗi mẫu đáp ứng có tên được tích chập với một chuỗi đầu vào được cung cấp. |
| `kerf` | number | Toàn bộ chiều rộng phần vật liệu bị loại bỏ được cung cấp theo đơn vị không gian đã khai báo, với đường cắt nằm chính giữa. |
| `kind` | string | Một biến thể thuộc tập hợp cố định. |
| `kindCounts` | array | Các số nguyên được cung cấp cho biết số câu trả lời khảo sát xếp cùng một mục vào từng loại cố định của một khung phân loại, theo thứ tự các loại. |
| `kinks` | array | Các điểm cản được cung cấp dọc theo một dòng chảy, theo thứ tự dòng chảy gặp chúng, mỗi điểm chặn một tỷ lệ phần trăm lượng dòng chảy đến đó. |
| `kinds` | array | Tên và mô tả đã dịch được cung cấp cho các loại cố định của một khung, theo thứ tự các loại. |
| `keys` | array | Các biên dạng đỡ chốt đầy đủ của chìa khóa được cung cấp theo thứ tự buồng chốt ban đầu. |
| `keyLifts` | array | Chiều cao đỡ chốt của chìa khóa được cung cấp theo thứ tự ban đầu của các buồng chốt. |
| `keyResults` | array | Các kết quả then chốt đã đo lường của các mục tiêu OKR, mỗi kết quả ghi tên mục tiêu trong `group` cùng với giá trị ban đầu, giá trị hiện tại và giá trị đích. |
| `label` | string | Đoạn văn bản ngắn trên một dấu biểu thị không phải là thẻ. |
| `latestDate` | string | Ngày giao hàng muộn nhất được cung cấp trong một khoảng dự báo được ghi nhận rõ ràng. |
| `ledgerEntries` | array | Các bút toán ghi nhận khoản thu được cung cấp trong sổ cái, kèm nhóm đối soát đã xác định rõ nếu có. |
| `leftLabel` | string | Tên của bên thứ nhất hoặc bên trái trong phép so sánh theo cặp. |
| `leftSampleCount` | integer | Số mẫu đo được ở bên trái của một phân đoạn ghép cặp. |
| `leftSuccessCount` | integer | Số lần thành công đo được ở bên trái của một phân đoạn ghép cặp. |
| `limit` | number | Mức bảo hiểm tối đa được cung cấp cho mỗi sự kiện sau khi trừ phần tự giữ lại. |
| `latest` | integer | Khoảng thời gian từ lúc bắt đầu đến lúc hoàn thành muộn nhất được cung cấp trong ước tính ba điểm. |
| `layout` | string | Cấu hình chính xác của đồ nội thất hoặc hàng tồn kho được cung cấp mà vị trí bố trí thuộc về. |
| `lane` | string | Làn chứa một mục. |
| `laneLabel` | string | Tiêu đề phía trên cột làn. |
| `lanes` | array | Các hàng của bố cục phân làn. |
| `landingDepth` | integer or number | Kích thước chiếu nghỉ phía trên được cung cấp theo phương ngang của vế thang. |
| `later` | string | Ghi chú bên dưới giai đoạn xa hơn. |
| `layer` | string | Lớp chứa một mục. |
| `layers` | array | Các tầng xếp chồng của một hệ thống. |
| `leader` | object | Người đứng đầu một tổ chức. |
| `leadTime` | integer or number | Khoảng thời gian được cung cấp từ khi đặt hàng đến khi nhận hàng trong mô hình tồn kho đã khai báo. |
| `leanPercentage` | number | Độ lệch ngang có dấu được cung cấp giữa tâm của một vật xếp chồng và tâm của vật ngay bên dưới, tính theo tỷ lệ phần trăm nửa chiều rộng của vật bên dưới, với giá trị âm biểu thị độ lệch sang trái. |
| `leases` | array | Toàn bộ các đơn vị mặt bằng đã có người thuê trong bảng kê tiền thuê của một bất động sản. |
| `left` | object or integer or number | Bên trái hoặc khoảng lùi từ biên trái được cung cấp theo đơn vị tọa độ đã khai báo. |
| `leftSupport` | integer | Vị trí theo phương ngang của gối đỡ bên trái so với gốc tọa độ của sàn đỡ. |
| `legs` | array | Các chặng vận chuyển liền nhau giữa các điểm bàn giao liên tiếp. |
| `length` | integer or number | Chiều dài vật lý được cung cấp của một nhịp được mô hình hóa. |
| `lift` | integer | Độ dịch chuyển lên trên được cung cấp của một tải trọng được mô hình hóa, tính theo đơn vị chiều dài đã khai báo. |
| `level` | string | Tên chính xác của mức đánh giá theo thứ bậc được cung cấp cho một ô lưới. |
| `levelLabel` | string | Tiêu đề cho biết các mức của thang thứ bậc đánh giá điều gì, chẳng hạn như Mức độ trưởng thành, hiển thị phía trên chú giải của thang. |
| `levelNames` | array | Tên các mức của thang thứ bậc. |
| `letters` | array | Các từ tạo thành một từ viết tắt, theo thứ tự đánh vần, mỗi từ được biểu diễn bằng chữ cái đầu. |
| `levels` | array | Các tầng của kim tự tháp hoặc các mức của thang trưởng thành theo thứ tự, hoặc các ngưỡng giá trị vô hướng được cung cấp rõ ràng cho các đường đồng mức. |
| `likelihoodRatio` | number | Tỷ số được cung cấp giữa xác suất có bằng chứng khi một mệnh đề đúng và xác suất có bằng chứng khi mệnh đề phủ định của nó đúng. |
| `ligands` | array | Các nhóm thế khác nhau được cung cấp tại một tâm sinh lập thể tứ diện đã khai báo. |
| `latitude` | number or integer | Vĩ độ địa lý được cung cấp theo đơn vị góc và mô hình phép chiếu đã khai báo. |
| `lineItems` | array | Số lượng và đơn giá trên báo giá và hóa đơn đã được ghép tương ứng cho các dòng hóa đơn đã xác định. |
| `loadAmount` | number | Độ lớn của lực hoặc trọng lượng được cung cấp, tính theo đơn vị tải trọng đã khai báo. |
| `loadPercent` | number | Tải được cung cấp tính theo tỷ lệ phần trăm khả năng chịu tải của chính mục đó, trong đó 100 nghĩa là vừa đủ tải và trên 100 là quá tải. |
| `loadLabel` | string | Tiêu đề cho biết các giá trị `loadPercent` được cung cấp đo lường điều gì, hiển thị trên trục tương ứng, chẳng hạn như Mức sử dụng năng lực của nhóm. |
| `losses` | array | Các lượng hao hụt có tên được cung cấp, mỗi lượng làm giảm mức của giai đoạn mà nó nêu tên, được vẽ theo thứ tự cung cấp. |
| `lossPercent` | integer | Tỷ lệ phần trăm nguyên được cung cấp của lượng dòng chảy đến một điểm cản bị điểm đó chặn lại, trong đó 20 nghĩa là 20%. |
| `loadIntervals` | array | Các khoảng thời gian có công suất tiêu thụ không đổi được cung cấp theo đúng mã định danh của từng lịch. |
| `loadPosition` | integer | Vị trí theo phương ngang của điểm đặt lực so với gốc tọa độ của sàn đỡ. |
| `locations` | array | Các địa điểm phục vụ kèm tọa độ và nhu cầu quan sát được tại từng nơi. |
| `lots` | array | Các lô nhập gồm những đơn vị có thể thay thế lẫn nhau, có ghi ngày và nhãn, theo thứ tự có thể xuất kho. |
| `longitude` | number or integer | Kinh độ địa lý được cung cấp theo đơn vị góc và mô hình phép chiếu đã khai báo. |
| `locations` | array | Các địa điểm làm việc liên tiếp có tên, được sắp xếp theo vị trí dọc theo hướng tiến triển đã khai báo. |
| `loop` | string | Vòng lặp mà một giai đoạn thuộc về. |
| `loopCount` | integer | Số lần được cung cấp mà một lộ trình đi lại đoạn đã đi qua (các lượt làm lại, nộp lại, liên hệ lại). |
| `loops` | array | Các vòng lặp của một chu trình gồm hai vòng lặp, bao gồm cả các dãy cạnh có hướng khép kín chính xác của mô hình nhân quả có dấu. |
| `loadUnit` | string | Đơn vị của tải trọng vật lý được cung cấp, phân bố hoặc tập trung theo khai báo, khác với đơn vị chiều dài của nhịp. |
| `localTime` | integer | Tọa độ thời gian theo đồng hồ địa phương được cung cấp để tra cứu theo các pha có thời điểm chính xác và các độ lệch đã khai báo, tất cả dùng chung một đơn vị thời gian. |
| `load` | integer | Lực cản được cung cấp của một mô hình nâng đã khai báo. |
| `loads` | array | Các tải điện phức được cung cấp, giữ nguyên giá trị chính xác của điện trở và điện kháng. |
| `low` | string | Nhãn ở đầu có giá trị thấp của một trục. |
| `lowInput` | string | Mức thấp được cung cấp của một đầu vào được thử trong phân tích độ nhạy, chẳng hạn như -10%. |
| `lowPrice` | number | Giá thấp nhất trong phiên được cung cấp theo đơn vị giá chung. |
| `lowValue` | number | Kết quả được cung cấp khi đầu vào ở mức thấp. |
| `machineSeconds` | number | Thời gian thiết bị hoạt động không cần người trông coi sau khi nạp thủ công, tính bằng giây. |
| `manualSeconds` | number | Thời gian người vận hành làm việc tại một trạm, tính bằng giây. |
| `marks` | array | Các dấu được mã hóa trên lưới, mỗi dấu được định vị bằng `row` và `column`. |
| `markValue` | integer | Số thành viên nguyên được cung cấp mà mỗi dấu giống nhau trên biểu đồ đơn vị đại diện. |
| `marginLabel` | string | Tên đã dịch của phần lợi nhuận trong chuỗi giá trị, được cung cấp cùng với tên đã dịch của các nhóm khác. |
| `marginPercent` | number | Phần lợi nhuận được cung cấp dưới dạng tỷ lệ phần trăm của cùng tổng thể dùng để tính tỷ trọng các hoạt động, trong đó 1 biểu thị 1%. |
| `margin` | number | Phần dư địa được cung cấp của khoảng đệm an toàn, tính theo cùng đơn vị với mức phơi nhiễm tương ứng. |
| `massUnit` | string | Đơn vị chung được cung cấp cho khối lượng thực tế, khối lượng quy đổi theo thể tích và khối lượng tính cước. |
| `majorityLabel` | string | Tên của số lượng tối thiểu được tính ra khi chọn từ những người nắm giữ nhiều nhất sao cho tổng tỷ trọng của họ vượt quá một nửa tổng thể, chẳng hạn như Hệ số xe buýt. |
| `maturities` | array | Các kỳ hạn của đường cong lãi suất theo thứ tự từ ngắn nhất đến dài nhất, mỗi kỳ hạn gồm một nhãn và thời hạn tính bằng năm trong `x`. |
| `maturity` | number | Số tiền gốc của một danh mục nghĩa vụ cố định đến hạn trong kỳ được cung cấp. |
| `maximum` | integer or number | Giới hạn trên được cung cấp của đại lượng được biểu diễn. |
| `maxLeadTime` | integer | Thời gian giao hàng tối đa được chấp nhận khi so sánh báo giá, tính theo số ngày nguyên và bao gồm cả mức tối đa. |
| `measureLabel` | string | Tên hiển thị chính xác của đại lượng được cung cấp mà các số đếm đã ghi nhận biểu thị. |
| `members` | array | Những người trong các phòng ban, mã định danh chính xác của các phần tử trong một tập hợp hoặc những người phê duyệt có tên kèm trọng số biểu quyết. |
| `merges` | array | Các lần hợp nhất được cung cấp trong quá trình phân cụm phân cấp theo thứ tự diễn ra, mỗi lần nêu tên hai thành phần và khoảng cách tại đó chúng hợp nhất. |
| `maxOccurs` | integer | Tổng số lần xuất hiện tối đa được phép của một mệnh đề ngữ pháp được cung cấp, bao gồm cả mức tối đa. |
| `midpoint` | number | Mốc tham chiếu theo chính sách trong một khoảng lương được cung cấp. |
| `middleLabel` | string | Chú thích cho phần giữa được chủ ý để trống giữa hai đầu có trọng số, chẳng hạn như Không có gì ở giữa. |
| `minimum` | integer or number | Cận dưới được cung cấp của một đại lượng, quy mô lô hàng ứng với một bậc giá hoặc một khoảng áp dụng chính sách. |
| `minimumLabel` | string | Tên của mức tối thiểu được cung cấp và vẽ thành đường sàn, chẳng hạn như Mức tối thiểu theo cam kết. |
| `minimumReturn` | number | Mức sinh lợi cận biên thấp nhất được cung cấp mà tại đó vẫn đáng tiếp tục, tính bằng kết quả thu thêm trên mỗi đơn vị chi tiêu tăng thêm, cả hai dùng cùng đơn vị (1 là hòa vốn). |
| `minute` | integer | Số phút nguyên tính từ nửa đêm theo giờ địa phương trong một bản ghi nhu cầu quan sát được. |
| `mostLikely` | integer | Khoảng thời gian từ lúc bắt đầu đến lúc hoàn thành có khả năng xảy ra cao nhất được cung cấp trong ước tính ba điểm. |
| `minOccurs` | integer | Tổng số lần xuất hiện tối thiểu được phép của một mệnh đề ngữ pháp được cung cấp, bao gồm cả mức tối thiểu. |
| `messageId` | string | Tham chiếu chính xác đến một thông điệp được cung cấp. |
| `messages` | array | Các thông điệp giữa những người tham gia, theo thứ tự gửi. |
| `measurement` | object | Nhãn và đơn vị chung tùy chọn cho một chuỗi giá trị định lượng. |
| `metric` | string | Đối tượng đo lường của một đại lượng được tính giá theo mức sử dụng. |
| `metrics` | array | Các số liệu thống kê trong bố cục thống kê hoặc các hàng kết quả đo của một phép đo chuẩn. |
| `metronomes` | array | Các mục được vẽ dưới dạng máy đếm nhịp hình kim tự tháp trên cùng một thang nhịp độ, mỗi mục có nhịp độ được cung cấp theo một đơn vị chung và nhịp độ mục tiêu tùy chọn. |
| `milestones` | array | Các mốc có ngày trên dòng thời gian hoặc lộ trình, hoặc các cột mốc theo thứ tự trên đường tiến độ của một nhóm. |
| `model` | string | Giả định về mô hình toán học hoặc thống kê được cung cấp để tính toán, do tác giả khai báo và chưa được kiểm chứng độc lập. |
| `month` | integer | Chỉ số quan sát hằng tháng tính theo số tháng đã trôi qua kể từ mốc bắt đầu đã khai báo. |
| `months` | array | Các tháng theo lịch Gregory được cung cấp kèm tên, có ít nhất một ngày nằm trong khoảng ngày hiển thị. |
| `meter` | string | Số chỉ nhịp đã khai báo của bản nhạc. |
| `module` | integer | Môđun răng bánh răng được cung cấp, bằng đường kính vòng chia chia cho số răng, tính theo đơn vị chiều dài đã khai báo. |
| `movableTask` | object | Một công việc có vị trí bố trí khác nhau giữa các phương án lịch trình được cung cấp. |
| `movingPulleys` | integer | Số bánh ròng rọc gắn với tải được cung cấp trong một nhóm cấu hình luồn dây đã khai báo. |
| `name` | string | Tên riêng của một thực thể tồn tại độc lập. |
| `need` | string | Tham chiếu chính xác đến một nhu cầu của người dùng hoặc khách hàng được cung cấp trong chuỗi giá trị, ma trận quan hệ hoặc bản đồ Wardley. |
| `negativeCount` | integer | Số nguyên biểu thị số kết quả âm tính đã biết tại một điểm quan sát hoặc mức điểm được cung cấp. |
| `negativeLabel` | string | Tên được cung cấp của lớp âm tính quan sát được trong phép phân loại nhị phân. |
| `neither` | integer | Số cá thể không thuộc tập nào trong hai tập hợp đã khai báo tại thời điểm ghi nhận độ bao phủ. |
| `netAssetValue` | number | Giá trị còn lại trong quỹ vào cuối kỳ theo cơ sở lập báo cáo cho nhà đầu tư. |
| `netIncome` | number | Thu nhập ròng trong kỳ báo cáo đã khai báo, tính trên cùng cơ sở kế toán với doanh thu. |
| `newest` | object | Đơn vị duy nhất được đếm gần đây nhất, được vẽ tách khỏi cơ cấu chung và tính vào phân đoạn có tên trong `group` của đơn vị đó. |
| `newHolder` | string | Tên người nắm giữ nhận toàn bộ đơn vị mới trong đợt phát hành đã khai báo. |
| `normalStressX` | number | Ứng suất pháp có dấu được cung cấp trên mặt vuông góc với trục x, theo quy ước tenxơ đã khai báo. |
| `normalStressY` | number | Ứng suất pháp có dấu được cung cấp trên mặt vuông góc với trục y, theo quy ước tenxơ đã khai báo. |
| `next` | string | Ghi chú bên dưới giai đoạn tiếp theo. |
| `nodes` | array | Các nút của đồ thị, cây hoặc biểu đồ. |
| `nominal` | number | Kích thước danh nghĩa được cung cấp cho một chi tiết hoặc khe vật lý. |
| `motif` | object | Hình học của đồ họa nguồn được cung cấp, có vị trí và phạm vi theo phép biến đổi đã khai báo. |
| `matches` | array | Toàn bộ kết quả thi đấu được cung cấp theo thể thức phân nhánh đã khai báo và thứ tự các ô nguồn. |
| `matchScores` | object | Cặp điểm số được cung cấp cho kết quả của một trận đấu. |
| `loserScore` | string | Kết quả được cung cấp của bên thua trong một trận đấu, hiển thị nguyên văn. |
| `moves` | array | Các điểm đến khả dĩ có mã định danh được cung cấp trong một mô hình di chuyển hữu hạn trên bàn cờ đã khai báo. |
| `observations` | array | Chuỗi giá trị đo hoặc số đếm được cung cấp tại các tọa độ, giờ hoặc ngày quan sát đã khai báo. |
| `obstacleId` | string | Tham chiếu chính xác đến một chướng ngại vật được đặt trong sơ đồ mặt bằng đã cung cấp. |
| `obstacles` | array | Các vùng không gian có định danh được cung cấp theo quy ước va chạm đã khai báo. |
| `note` | object | Ghi chú bên cạnh một bước. |
| `notes` | object | Các ghi chú giải thích được nhóm theo phần hoặc hướng của sơ đồ. |
| `now` | string | Ghi chú bên dưới mốc thời gian hiện tại. |
| `observationTime` | number | Thời điểm được cung cấp để hiển thị trạng thái của một mô hình sự kiện hoàn chỉnh. |
| `observation` | string | Tình trạng hoặc triệu chứng quan sát được do bên gọi cung cấp, phân biệt với các giả thuyết về tình trạng hoặc triệu chứng đó. |
| `numerator` | integer | Số đơn vị được chọn do bên gọi cung cấp trong một tỷ lệ chính xác. Giá trị null được chỉ định rõ nghĩa là chưa biết số đơn vị được chọn. |
| `objective` | object | Đại lượng tuyến tính có tên được cung cấp để tối đa hóa trên miền khả thi liên tục. |
| `objectives` | array | Các mục tiêu của cây OKR, mỗi mục tiêu có một tiêu đề. |
| `offers` | array | Các báo giá được cung cấp cho cùng một phạm vi công việc, có thể so sánh về giá và thời gian thực hiện. |
| `offsetMinutes` | integer | Số phút nguyên cộng vào UTC để thu được độ lệch giờ địa phương đã cung cấp cho địa điểm đó. |
| `offset` | integer | Độ lệch có dấu được cung cấp giữa giờ trên đồng hồ địa phương và thời gian chính xác trong một giai đoạn đã khai báo có độ lệch không đổi. |
| `onwardDistance` | number | Quãng đường chung được cung cấp cho tuyến từ trung tâm trung chuyển đến điểm đến của lô hàng. |
| `openPrice` | number | Giá mở cửa được cung cấp cho một phiên giao dịch được quan sát. |
| `operators` | array | Các toán tử giữa các toán hạng, ít hơn số toán hạng một toán tử, gồm cộng, trừ, nhân hoặc chia. |
| `operations` | array | Các phép toán ký hiệu được cung cấp theo thứ tự trong nguồn, với ngữ nghĩa chính xác về việc tiêu thụ dữ liệu nguồn hoặc phát dữ liệu đầu ra. |
| `opportunities` | object or array | Góc phần tư cơ hội hoặc các cơ hội có định danh được cung cấp để cải thiện một kết quả có tên cụ thể. |
| `opportunity` | string | Điều có thể giúp cải thiện một giai đoạn trong hành trình. |
| `optionName` | string | Tham chiếu chính xác đến một phương án ra quyết định đã cung cấp. |
| `options` | array | Các lựa chọn đang được so sánh. |
| `orbitals` | array | Mức năng lượng, định danh và số electron chiếm giữ của các obitan được cung cấp. |
| `obstacle` | object | Vật cản không gian được cung cấp mà tuyến đường không được đi vào phần bên trong. |
| `orderCost` | number | Chi phí cố định để đặt một đơn hàng bổ sung tồn kho. |
| `orders` | array | Các bản ghi đơn hàng có tên được cung cấp kèm thời điểm sẵn sàng chính xác theo cùng một đồng hồ. |
| `orientation` | string | Hướng đặt ngang hoặc dọc của phần diện tích chiếm chỗ cố định của một món đồ nội thất trên sơ đồ mặt bằng. |
| `origins` | array | Các địa điểm xuất phát được cung cấp, mỗi địa điểm có số lô hàng và các khoảng cách dùng để so sánh. |
| `outages` | array | Thời điểm bắt đầu và kết thúc được cung cấp cho các khoảng thời gian mà những dịch vụ có định danh không khả dụng. |
| `outcome` | object | Điểm kết thúc của một luồng. |
| `outcomeLabel` | string | Nhãn được cung cấp cho một kết quả đo được hoặc một trường hợp thành công được định nghĩa để đếm. |
| `outcomes` | array | Toàn bộ các kết quả ngẫu nhiên có thể xảy ra, kèm xác suất và mức lợi ích tương ứng với các lựa chọn đã khai báo. |
| `outputs` | array | Kết quả, sản phẩm hoặc hạng mục bàn giao do một quá trình biến đổi tạo ra. |
| `outflows` | array | Các lượng được cung cấp đi từ các trạng thái trong vòng lặp ra bên ngoài, mỗi lượng nêu rõ trạng thái xuất phát, đích đến và độ lớn. |
| `outCount` | integer | Số nguyên được cung cấp cho biết số đối tượng rời khỏi một quần thể trong một kỳ, chẳng hạn như người nghỉ việc hoặc khách hàng ngừng sử dụng dịch vụ. |
| `outLabel` | string | Tên gọi các đối tượng rời khỏi quần thể mỗi kỳ, chẳng hạn như Người nghỉ việc, tương ứng với `inLabel` ở chiều ngược lại. |
| `outlet` | object | Lượng được cung cấp đi ra khỏi một luồng tuyến tính sau các vòng lặp của luồng đó, kèm nhãn và mô tả. |
| `outputsLabel` | string | Tiêu đề phía trên các đầu ra của một quá trình biến đổi. |
| `openingBacklog` | integer or number | Khối lượng công việc đang chờ phục vụ được cung cấp tại thời điểm bắt đầu mô hình hàng đợi. |
| `openingLabel` | string | Tên cột hiển thị tổng đã cung cấp trước kỳ đầu tiên, chẳng hạn như Kế hoạch hoặc Ban đầu. |
| `opening` | object | Các giới hạn kích thước được cung cấp cho một khe vật lý khi kiểm tra khoảng hở theo một chiều. |
| `openingStock` | integer or number | Số lượng hàng tồn kho được cung cấp tại thời điểm bắt đầu một chu kỳ tồn kho đã khai báo. |
| `otherCount` | integer | Số nguyên được cung cấp cho biết tổng số người ngoài nhóm được theo dõi ở một cấp. |
| `otherLabel` | string | Tên gọi chung của tất cả những người ngoài nhóm được theo dõi, tương ứng với `trackedLabel` cho nhóm còn lại. |
| `owners` | array | Các cá nhân hoặc nhóm được cung cấp theo thứ tự đọc, mỗi cá nhân hoặc nhóm có số lượng mục đang chờ riêng. |
| `outside` | boolean | Cho biết một nhóm có nằm ngoài đường biên hay không. |
| `overhangDepth` | number | Độ vươn theo phương ngang của mái che ra ngoài mặt phẳng tường được cung cấp. |
| `overhangHeight` | number | Chiều cao được cung cấp của mép ngoài mái che tính từ cạnh dưới của ô mở được che nắng. |
| `overlap` | object | Phần chung của hai tập hợp. |
| `overlaps` | object | Nhãn của các phần giao nhau theo từng cặp. |
| `overlapLabel` | string | Tiêu đề đặt tên cho phần giao chung được tính từ các khoảng hoặc vùng đã cung cấp. |
| `overallLabel` | string | Tiêu đề đặt tên cho tỷ lệ của tổng ban đầu còn lại ở cấp cuối của chuỗi phân tầng, được tính toán và làm tròn, chẳng hạn như OEE. |
| `overdueLabel` | string | Chú thích trong bảng ký hiệu cho các ô được xác định là đã vượt quá ngưỡng tuổi mục tiêu của hàng tương ứng, chẳng hạn như Quá hạn SLA. |
| `overrides` | array | Các giá trị thay thế chính xác cho các thiết lập, được định nghĩa tường minh trong một phạm vi. |
| `owner` | string | Cá nhân hoặc nhóm chịu trách nhiệm về một mục. |
| `ownerLabel` | string | Tiêu đề phía trên cột người phụ trách. |
| `ownershipPercent` | number | Tỷ lệ sở hữu tính theo phần trăm trên cơ sở vốn chủ sở hữu đã được chuyển đổi toàn bộ. |
| `packColumns` | integer | Số cột vị trí đặt từng đơn vị sản phẩm trong mỗi thùng hàng mua vào. |
| `packRows` | integer | Số hàng vị trí đặt từng đơn vị sản phẩm trong mỗi thùng hàng mua vào. |
| `painPoint` | string | Điều gây khó khăn ở một giai đoạn trong hành trình. |
| `pages` | array | Toàn bộ nội dung các trang được cung cấp theo thứ tự đọc, giữ nguyên số thứ tự bất biến của từng trang. |
| `parcels` | array | Các kiện hàng vận chuyển có tên được cung cấp kèm kích thước bên ngoài và khối lượng thực tế. |
| `parent` | string | `id` của phần tử cha của một nút hoặc nhóm. |
| `partialLabel` | string | Ý nghĩa của dấu biểu thị mức độ một phần, hiển thị trong bảng ký hiệu cho ô đáp ứng một phần trong bảng tính năng hoặc phần tử phù hợp một phần. |
| `parents` | array | Các tham chiếu chính xác đến các phần tử cha đã cung cấp của các phần tử con. |
| `particles` | array | Các trạng thái hạt ngoài được cung cấp theo thứ tự ban đầu. |
| `pairs` | array | Các quan sát được ghép cặp, gồm hai giá trị đo hoặc hai vị trí trên hai trục theo cùng một hệ quy chiếu. |
| `participants` | array | Các bên trao đổi thông điệp trong sơ đồ tuần tự, mỗi bên có một đường sống. |
| `partitionX` | number | Vị trí theo phương ngang của vách ngăn phòng có thể tháo rời, tính từ gốc tọa độ của mặt bằng chiếm chỗ. |
| `parts` | array | Các bộ phận thuộc một cụm lắp ráp hoặc các phần của một tổng thể được đo lường, kèm các trường phù hợp với mối quan hệ đó. |
| `partId` | string | Tham chiếu chính xác đến một chi tiết đã cung cấp thuộc kho hoặc cụm lắp ráp. |
| `partLabel` | string | Tên của phần duy nhất được tách riêng trong mỗi tổng thể đã cung cấp, chẳng hạn như thị phần của một công ty trong từng kỳ. |
| `pass` | string | Nhãn của nhánh ứng với kết quả đạt khi kiểm tra. |
| `passivesLabel` | string | Tên đã dịch của nhóm người thụ động trong chỉ số Net Promoter Score, gồm những người cho điểm 7 hoặc 8. |
| `pattern` | string | Số hạng kéo theo của hàm Boolean được cung cấp, giữ nguyên các bit cố định và các vị trí không bị ràng buộc theo thứ tự biến đã khai báo. |
| `payableDays` | number | Số ngày trung bình từ khi mua hàng đến khi thanh toán cho nhà cung cấp. |
| `payer` | string | Bên chịu trách nhiệm thanh toán cước vận chuyển cho một chặng vận chuyển đã cung cấp. |
| `pieces` | array | Các quân cờ vua có định danh được cung cấp, tạo thành một thế cờ đầy đủ trên bàn cờ hữu hạn. |
| `pitchRadius` | number | Khoảng cách được cung cấp từ tâm của bố trí lỗ lắp đến tâm từng lỗ. |
| `placements` | array | Các chi tiết được định vị chính xác trong từng sơ đồ bố trí trên phôi hoặc phương án lắp ghép theo kích thước danh nghĩa. |
| `plannedCount` | integer | Số lượng nguyên dự kiến theo kế hoạch đã cung cấp. |
| `plannedLabel` | string | Tên của số lượng theo kế hoạch hoặc số lượng hiện tại đã cung cấp, hiển thị bên cạnh dấu đánh dấu tương ứng, chẳng hạn như Kế hoạch tháng Năm. |
| `plannedValue` | number | Giá trị lũy kế theo ngân sách của phần công việc được lên kế hoạch thực hiện tính đến ngày báo cáo. |
| `platformDepth` | integer | Chiều sâu được cung cấp của bệ hình chữ nhật theo trục thứ hai. |
| `players` | array | Những người tham gia có định danh được cung cấp kèm tham chiếu đến các vị trí đã khai báo mà họ đủ điều kiện đảm nhiệm. |
| `people` | array | Những người được cung cấp để thể hiện trong thiết kế. |
| `period` | string | Kỳ thanh toán của một mức giá hoặc tham chiếu chính xác đến một kỳ quan sát đã khai báo. |
| `periods` | array | Các cột thời gian. |
| `periodCount` | integer | Số nguyên được cung cấp cho biết số kỳ có độ dài bằng nhau mà một chuỗi được tính toán kéo dài. |
| `periodLabel` | string | Tiêu đề nêu đại lượng được đếm qua các kỳ có thứ tự, chẳng hạn như Số năm phục vụ. |
| `phases` | array | Các khoảng thời gian trên dòng thời gian. |
| `pillars` | array | Các trụ cột của một khung lý thuyết. |
| `plan` | integer | Gói được làm nổi bật. |
| `plates` | array | Các công việc được duy trì đồng thời, mỗi công việc được vẽ dưới dạng một chiếc đĩa đang quay với độ nghiêng thể hiện giá trị đã cung cấp. |
| `platformLength` | integer | Chiều dài tuyệt đối của bệ tính từ gốc bên trái đã khai báo. |
| `plans` | array | Các gói giá. |
| `plugged` | boolean | Cho biết một khoản thất thoát đã cung cấp có được ngăn chặn hay chưa, thể hiện bằng một miếng vá không có dòng chảy ra. |
| `points` | array | Các cụm từ ngắn bổ trợ được liệt kê bên dưới một mục. |
| `pointsLabel` | string | Tiêu đề phía trên các `points` được liệt kê bên dưới mỗi bên, chẳng hạn như Các mục chưa giải quyết. |
| `ports` | array | Thứ tự đã khai báo của các điểm dỡ hàng. |
| `positiveCount` | integer | Số nguyên cho biết số kết quả dương tính đã biết tại một lần quan sát hoặc một mức điểm đã cung cấp. |
| `positiveLabel` | string | Tên được cung cấp cho lớp dương tính quan sát được trong bài toán phân loại nhị phân. |
| `power` | number | Nhu cầu công suất điện được cung cấp, tính bằng kW trong một khoảng thời gian phụ tải. |
| `powerBudget` | number | Hạn mức công suất điện khả dụng tính bằng watt. |
| `preference` | number | Khoản ưu tiên thanh toán khi thanh lý theo hợp đồng dành cho nhóm cổ phần ưu đãi trước khi phân chia cho cổ đông phổ thông. |
| `preferred` | object | Kết quả mong muốn duy nhất được chọn riêng trong số nhiều phương án, kèm tiêu đề và mô tả. |
| `priceUnit` | string | Đơn vị tiền tệ chung được cung cấp cho các mức giá và khoản phí. |
| `probabilities` | array | Các xác suất được cung cấp theo cùng thứ tự với các kết quả tương ứng. Các giả định của mô hình được khai báo riêng và chưa được kiểm chứng độc lập. |
| `probability` | number | Xác suất của kết quả đã nêu, biểu thị bằng phần trăm. |
| `probe` | object | Vị trí được cung cấp để xét phạm vi bao phủ hình học trong hệ tọa độ không gian đã khai báo. |
| `paths` | array | Các tuyến hình học có định danh được cung cấp, giữ nguyên chính xác các tham chiếu đến điểm đi qua và thứ tự của chúng. |
| `polarizers` | array | Các bộ lọc phân cực lý tưởng có định danh được cung cấp theo thứ tự lan truyền, kèm góc quay đã khai báo của các trục truyền qua. |
| `postings` | array | Toàn bộ các dòng ghi Nợ hoặc ghi Có được cung cấp, tham chiếu chính xác đến các bút toán nhật ký và tài khoản sổ cái. |
| `pins` | array | Các cặp chốt dưới và chốt trên được cung cấp theo thứ tự trong một lõi khóa hình trụ được mô hình hóa. |
| `priors` | array | Các xác suất tiên nghiệm có định danh được cung cấp cho một mệnh đề nhị phân đã khai báo. |
| `principal` | number | Số tiền vay được cung cấp theo đơn vị tiền tệ đã khai báo, dùng để tính lịch trả nợ. |
| `primer` | object | Đoạn RNA được cung cấp ở đầu năm phẩy đã khai báo của một mạch con. |
| `priority` | integer | Thứ tự ưu tiên của phối tử được cung cấp, trong đó một là cao nhất và bốn là thấp nhất. Không bao giờ suy ra thứ tự này từ nội dung nhãn. |
| `poles` | array | Ba khái niệm ngang hàng tại các đỉnh của một khung tam giác. |
| `position` | string | Vị trí của một mục. |
| `positionUnit` | string | Đơn vị chung chính xác của các vị trí và khoảng cách đã cung cấp. |
| `prefix` | string | Đơn vị tiền tệ hoặc dấu hiệu đứng trước một số. |
| `preciseWithin` | number | Độ phân tán lớn nhất được cung cấp mà các quan sát trong một nhóm có thể có quanh giá trị trung bình của nhóm mà vẫn được coi là có độ chụm đạt yêu cầu, tính theo đơn vị chung. |
| `preferenceModel` | string | Quy tắc ưu tiên tài nguyên được cung cấp tường minh và áp dụng cho mọi bên đã khai báo. |
| `primaryLabel` | string | Tên đã dịch của nhóm hoạt động chính trong chuỗi giá trị, được cung cấp cùng với tiêu đề đã dịch của các khối. |
| `primaryActivities` | array | Các hoạt động chính của chuỗi giá trị theo thứ tự luân chuyển giá trị, mỗi hoạt động có tiêu đề và tỷ trọng đã cung cấp. |
| `price` | number or string | Giá, ở dạng số khi biểu diễn trên biểu đồ và dạng văn bản khi hiển thị nguyên văn. |
| `process` | object | Quá trình biến đổi nguồn lực đầu vào thành kết quả đầu ra. |
| `profiles` | array | Các phương án bố trí không gian có tên, mỗi phương án gồm các đoạn hình học xác định chính xác theo thứ tự. |
| `progress` | number | Tỷ lệ phần trăm hoàn thành được cung cấp tại một điểm kiểm tra. |
| `progressPercent` | number | Mức độ hoàn thành chính xác được cung cấp tại một điểm kiểm tra, tính bằng điểm phần trăm, trong đó 1 tương ứng với 1%. |
| `processLabel` | string | Tiêu đề phía trên quá trình biến đổi ở trung tâm. |
| `product` | string | Định danh chính xác của sản phẩm trong một giao dịch mua được ghi nhận. |
| `products` | array | Các dãy sản phẩm có tên được bố trí trong một tập hợp sản phẩm hoặc được đặt mua theo nguyên thùng. |
| `project` | string | Dự án cụ thể mà dòng tiền thuộc về. |
| `projectionLabel` | string | Tên của phép dự báo được yêu cầu, áp dụng tốc độ trung bình được cung cấp cho các kỳ tiếp theo. |
| `producers` | array | Các nút gửi dữ liệu vào một nút trung tâm. |
| `projects` | array | Các dự án đầu tư vốn cạnh tranh với nhau trên cùng một cơ sở định giá. |
| `promotersLabel` | string | Tên đã dịch của nhóm người ủng hộ trong chỉ số Net Promoter Score, gồm những người chấm 9 hoặc 10 điểm. |
| `pros` | array | Các luận điểm ủng hộ. |
| `prosLabel` | string | Tiêu đề phía trên các luận điểm ủng hộ. |
| `purchases` | array | Thông tin ghi nhận sản phẩm đã mua thuộc những giỏ hàng nào. |
| `quadrant` | string | Góc phần tư chứa mục này. |
| `quadrants` | array or object | Bốn góc phần tư của một ma trận. |
| `quantity` | integer | Số nguyên đơn vị đã tiêu thụ hoặc được phân bổ do bên gọi cung cấp theo mô hình định giá hoặc mô hình phân bổ các đơn vị không thể chia nhỏ đã khai báo. |
| `question` | string | Câu hỏi được đặt ra trong một bước kiểm tra. |
| `queue` | integer | Số nguyên mục đang chờ trước một công đoạn của quy trình có thứ tự, do bên gọi cung cấp. |
| `quote` | string | Lời nói của một người được trích dẫn nguyên văn. |
| `quotedQuantity` | integer | Số nguyên đơn vị trong báo giá được cung cấp cho một dòng hóa đơn đã đối chiếu khớp. |
| `quotedUnitPrice` | number | Đơn giá chào bán được cung cấp cho một dòng hóa đơn đã đối chiếu khớp. |
| `quotes` | array | Các câu trích dẫn, mỗi câu kèm tên người nói. |
| `rampWidth` | integer | Chiều rộng chung của các đoạn trên một nhánh dốc theo trục thứ hai, do bên gọi cung cấp. |
| `ramps` | array | Các lượng nhập vào hoặc tách khỏi dòng đang chảy theo thứ tự được cung cấp, mỗi lượng có nhãn, giá trị và hướng (vào hoặc ra). |
| `racks` | array | Các tủ thiết bị đặt cạnh nhau, mỗi tủ có tên, chiều cao khả dụng tính bằng đơn vị U và hạn mức công suất. |
| `rank` | integer | Vị trí trong bảng xếp hạng. |
| `ranking` | array | Các tham chiếu chính xác theo thứ tự được cung cấp, thể hiện thứ tự ưu tiên trên một lá phiếu. |
| `rate` | string | Tỷ lệ chuyển đổi giữa các giai đoạn của phễu, giữ nguyên cách viết. |
| `ratePercent` | number | Lãi suất được cung cấp cho mỗi kỳ thanh toán, tính bằng điểm phần trăm, trong đó 1 tương ứng với 1%. |
| `rateLabel` | string | Tiêu đề cho biết tỷ lệ mỗi giai đoạn giữ lại từ giai đoạn trước, được tính toán và làm tròn, chẳng hạn như Tỷ lệ giữ lại từ giai đoạn trước, đã làm tròn. |
| `ratings` | array | Các điểm đánh giá của một tiêu chí. |
| `reachRadius` | number | Phạm vi tiếp cận được cung cấp, đo theo đường thẳng trên mặt phẳng từ một điểm mốc đã xác định của cơ sở. |
| `reasons` | array | Các luận cứ được cung cấp để ủng hộ cùng một luận điểm, kèm bằng chứng được xác định chính xác. |
| `receivableDays` | number | Số ngày trung bình từ khi bán hàng đến khi thu được tiền từ khách hàng. |
| `receivedDate` | string | Ngày nhận theo lịch được cung cấp, dùng làm mốc bắt đầu đếm ngược. |
| `recordedDate` | string | Ngày được cung cấp cho biết thời điểm một sự kiện hoặc thay đổi được ghi vào sổ theo dõi. |
| `relevantCount` | integer | Số nguyên mục có liên quan trong tập hợp đã tìm kiếm, do bên gọi cung cấp. |
| `recoveredCount` | integer | Số thành viên bị trả lại sau đó đã đạt yêu cầu sau khi làm lại. |
| `recovery` | array | Các bước sau khi kiểm tra thử lại không thành công. |
| `records` | array | Các bản ghi dữ liệu có định danh theo thứ tự được cung cấp, được đưa qua một phép biến đổi tất định. |
| `recoveryPointTarget` | number | Mục tiêu về số giờ dữ liệu tối đa có nguy cơ bị mất tính ngược từ thời điểm xảy ra gián đoạn. |
| `recoveryTimeTarget` | number | Mục tiêu về số giờ tối đa để khôi phục mức dịch vụ đã khai báo. |
| `referencePath` | array | Các điểm trung gian chính xác theo thứ tự trên tuyến tham chiếu giữa hai đầu mút chung của các tuyến. |
| `regions` | array | Các vùng có tên và ranh giới trong cùng một không gian, dùng để xác định từng quan sát thuộc vùng nào. |
| `relation` | string | Nội dung mà liên kết giữa một nút và hệ thống biểu thị. |
| `relationKinds` | array | Các loại quan hệ đã khai báo giữa các mục, mỗi loại có một nhãn và có thể có một sắc thái màu, được các cạnh tham chiếu chính xác. |
| `releaseDate` | string | Ngày đầu tiên theo lịch mà một phiên bản đã khai báo được hỗ trợ. |
| `remainingLabel` | string | Tiêu đề cho biết lượng còn lại được tính toán, chẳng hạn như công suất chưa sử dụng hoặc khối lượng công việc chưa hoàn thành trong một phạm vi. |
| `sourceLabel` | string | Tên của toàn bộ lượng đi vào một dòng trước khi các nhánh tách khỏi dòng đó. |
| `streams` | array | Các lượng tách khỏi dòng dọc theo chiều dài của dòng theo thứ tự được cung cấp, mỗi lượng có nhãn, giá trị và hướng. |
| `total` | integer or number | Tổng lượng ban đầu của một dòng do bên gọi cung cấp, dùng làm cơ sở để vẽ các phần của dòng theo tỷ lệ. |
| `towers` | array | Các hạng mục công việc được cung cấp, tính theo đơn vị nguyên, mỗi hạng mục được vẽ thành một tháp có chiều cao thể hiện số đơn vị thực tế đã đạt được so với số dự kiến. |
| `upCount` | integer | Số nguyên được cung cấp cho biết số đối tượng chuyển lên một cấp từ cấp ngay bên dưới trong một kỳ, chẳng hạn như số người được thăng chức, tương ứng với `inCount` đối với các đối tượng đến từ bên ngoài. |
| `upLabel` | string | Tên của nhóm nhánh dòng được cung cấp tách khỏi dòng chính theo hướng lên trên. |
| `removed` | array | Các công việc được cung cấp đã bị loại khỏi kế hoạch hoặc phạm vi khi điều chỉnh. |
| `reachedLabel` | string | Nhãn trong phần chú giải cho các bộ phận mà chuỗi nối tiếp tiếp cận và xác nhận đang hoạt động trước khi gặp lỗi đầu tiên, chẳng hạn như Đang phản hồi. |
| `removedLabel` | string | Tiêu đề cho biết công việc bị loại khỏi kế hoạch hoặc phạm vi đã điều chỉnh. |
| `repeatEvery` | integer | Khoảng thời gian dương được cung cấp giữa các thời điểm đến hạn của một hoạt động định kỳ. |
| `repeatLabel` | string | Quy tắc được cung cấp về cách lặp lại một giai đoạn, chẳng hạn như tần suất lặp hoặc điều kiện để kết thúc lặp. |
| `repeatStage` | string | Tiêu đề chính xác của giai đoạn duy nhất trong một quy trình tuyến tính được lặp lại trước khi quy trình tiếp tục. |
| `required` | integer | Số người cần có trong một kỳ, được cung cấp dưới dạng số nguyên để so sánh với số người có mặt `count` trong kỳ đó. |
| `requirements` | array | Các bước kiểm tra mức độ sẵn sàng được cung cấp, gắn với định danh chính xác của từng giai đoạn và luồng công việc. |
| `response` | string | Lời đáp được cung cấp cho một ý kiến phản đối hoặc chất vấn cụ thể. |
| `responseScale` | number | Tham số tỷ lệ chi tiêu của đường cong đáp ứng dạng hàm mũ. |
| `restrainingForces` | array | Các yếu tố định tính được cung cấp rõ ràng có tác dụng cản trở một thay đổi được đề xuất. |
| `restsOn` | array | Tên chính xác của các bộ phận được cung cấp nằm ngay bên dưới và đỡ bộ phận này. |
| `responses` | array | Số câu trả lời cho từng mức điểm của một thang đánh giá cố định, được cung cấp dưới dạng số nguyên theo thứ tự điểm. |
| `retained` | array | Các công việc được cung cấp tiếp tục được thực hiện từ kế hoạch hoặc phạm vi trước sang bản điều chỉnh. |
| `retention` | number | Mức tự chịu được cung cấp cho mỗi sự kiện trước khi áp dụng bảo hiểm theo từng sự kiện. |
| `retentionTiers` | array | Các cấp của lịch lưu giữ theo thứ tự khoảng cách thời gian tăng dần, mỗi cấp lưu một số nguyên bản sao do bên gọi cung cấp, các bản sao cách nhau một số ngày cố định. |
| `retainedLabel` | string | Tiêu đề cho biết công việc tiếp tục được thực hiện trong kế hoạch hoặc phạm vi đã điều chỉnh. |
| `retryLabel` | string | Nhãn của mũi tên quay lại. |
| `retryTo` | string | `id` của bước mà quy trình quay lại khi thử lại. |
| `residual` | object | Ô được cung cấp mà một mục dự kiến sẽ nằm trong đó sau khi xử lý, xác định bằng `row` và `column`. |
| `resources` | array | Các tài nguyên đang chịu tải, mỗi tài nguyên có mức tải hiện tại được cung cấp và khả năng chịu tải tương ứng. |
| `result` | object | Kết quả tạo ra từ các số hạng của một phương trình. |
| `reactance` | number | Phần ảo có dấu của tổng trở tải điện do bên gọi cung cấp. |
| `revisions` | array | Các giá trị kế tiếp nhau của cùng một mục tiêu được cung cấp theo thứ tự từ cũ nhất đến mới nhất, mỗi giá trị kèm ngày và lý do. Giá trị cuối cùng là giá trị hiện tại. |
| `reference` | object | Chuỗi dữ liệu đối chiếu được cung cấp và lặp lại bên cạnh từng chuỗi được so sánh, chẳng hạn như mức trung bình chung hoặc kế hoạch. |
| `referenceLine` | object | Mốc so sánh hoặc ngưỡng được cung cấp và vẽ dưới dạng đường có nhãn. Với biểu đồ phân loại, bên gọi còn cung cấp các nhãn chú giải cho các dấu biểu diễn ở mức bằng hoặc dưới đường này và các dấu ở phía trên. |
| `rejectedCount` | integer | Số đơn vị bị loại khỏi lô vừa đến tại một điểm kiểm tra xác định. |
| `receiptQuantity` | integer or number | Số lượng nhận được trong một lần bổ sung hàng tồn kho, do bên gọi cung cấp. |
| `reorderPoint` | integer or number | Mức tồn kho được cung cấp trong mô hình tồn kho đã khai báo. Khi lượng tồn kho bằng hoặc thấp hơn mức này thì đặt hàng bổ sung. |
| `referenceResistance` | number | Điện trở tham chiếu có giá trị thực dương được cung cấp để chuẩn hóa tổng trở tải. |
| `radius` | integer or number | Bán kính được cung cấp tính từ tâm đã khai báo, theo đơn vị không gian chung. |
| `recipients` | array | Các bên nhận có định danh và trọng số tương đối được cung cấp theo quy tắc phân bổ đã khai báo. |
| `relationships` | array | Toàn bộ các mối quan hệ được cung cấp giữa nhu cầu của khách hàng và đặc tính kỹ thuật, với mức độ liên hệ đã biết. |
| `resistance` | number | Phần thực của tổng trở tải điện do bên gọi cung cấp. |
| `resizedSize` | object | Kích thước đích được cung cấp cho cùng một hình đồ họa nguồn theo mô hình thay đổi kích thước đã khai báo. |
| `returnedCount` | integer | Số thành viên của nhóm ban đầu được chuyển đi làm lại một lần. |
| `revenue` | number | Doanh thu đã ghi nhận được cung cấp theo kỳ và đơn vị tiền tệ đã nêu. |
| `reviewDates` | array | Các ngày ghi nhận dự báo về các mốc tiến độ, theo thứ tự thời gian. |
| `reviewMonth` | integer | Số tháng đã trôi qua tại thời điểm rà soát lịch trình tổng hợp. |
| `right` | object or integer or number | Phía bên phải hoặc khoảng lùi vào từ biên phải được cung cấp theo đơn vị tọa độ đã khai báo. |
| `rightLabel` | string | Tên của bên thứ hai hoặc bên phải trong phép so sánh theo cặp. |
| `rightSampleCount` | integer | Số mẫu đã đo ở bên phải của một đoạn ghép cặp. |
| `rightSuccessCount` | integer | Số trường hợp thành công ghi nhận được qua đo lường ở bên phải của một đoạn ghép cặp. |
| `rightSupport` | integer | Vị trí theo phương ngang của gối đỡ bên phải so với gốc tọa độ của sàn đỡ. |
| `riserCount` | integer | Số cổ bậc được cung cấp của vế thang thẳng có các bậc đều nhau đã khai báo. |
| `riserHeight` | integer or number | Chiều cao được cung cấp của mỗi cổ bậc thang có cùng kích thước. |
| `ring` | integer | Vòng mà một mục nằm trên đó. |
| `rings` | array | Các vòng bao quanh một nút trung tâm hoặc các dải đồng tâm mở rộng dần từ một điểm gốc hoặc tâm. |
| `riskHolder` | string | Bên chịu rủi ro đối với hàng hóa trong chặng vận chuyển được cung cấp. |
| `role` | string | Chức năng đã khai báo theo ngữ cảnh của một người, một trạng thái bên ngoài được cung cấp hoặc một thành phần của lập luận. |
| `roomDepth` | integer | Chiều sâu được cung cấp của mặt bằng phòng hình chữ nhật, tính theo đơn vị chiều dài đã khai báo của phòng. |
| `roomWidth` | integer | Chiều rộng được cung cấp của mặt bằng phòng hình chữ nhật, tính theo đơn vị chiều dài đã khai báo của phòng. |
| `rotation` | integer or number | Góc xoay có dấu được cung cấp theo đơn vị góc và quy ước về chiều xoay đã khai báo rõ ràng. |
| `roof` | object | Phần mái phía trên các cột trụ. |
| `rootLabel` | string | Tên của đại lượng đầu tư ẩn được biểu diễn bằng độ sâu dưới đường mặt đất, chẳng hạn như Vốn đã đầu tư đến nay. |
| `rootValue` | number | Khoản đầu tư ẩn của một giai đoạn, được vẽ theo tỷ lệ dưới dạng độ sâu bên dưới đường mặt đất, cạnh `value` hiển thị của giai đoạn đó. |
| `rounds` | array | Các lượt liên tiếp đi qua cùng một nhóm giai đoạn lặp lại, theo thứ tự. |
| `roundLabels` | array | Mỗi vòng của sơ đồ đấu loại trực tiếp có một tiêu đề, từ vòng đầu tiên đến trận chung kết. |
| `routeId` | string | Tham chiếu chính xác đến một tuyến liên tục có tên được cung cấp. |
| `routes` | array | Các tuyến dịch vụ hoặc tuyến đường thực tế có tên được cung cấp, giữ nguyên thứ tự các đoạn, hoặc các tuyến thay thế thuộc các giai đoạn độ tin cậy được xác định chính xác. |
| `routines` | array | Các hoạt động định kỳ có tên, kèm thời điểm đến hạn đầu tiên và khoảng thời gian lặp lại được cung cấp. |
| `row` | integer or string | Hàng chứa ô, biểu thị bằng chỉ số bắt đầu từ 0 hoặc định danh hàng chính xác được cung cấp, theo khai báo trong đặc tả giao tiếp. |
| `rotated` | boolean | Cách bố trí được cung cấp trong đó bộ phận hình chữ nhật được xoay một phần tư vòng để hoán đổi hai kích thước. |
| `rowAxis` | string | Nhãn của trục hàng. |
| `rows` | array | Các hàng của bảng hoặc lưới. |
| `ruleRegions` | array | Các giới hạn hình chữ nhật được cung cấp cho các quy tắc được đánh giá độc lập trên hai trục số đã khai báo. |
| `runtimeVersion` | string | Tham chiếu chính xác được cung cấp đến phiên bản môi trường thực thi trong một tổ hợp tương thích đồng thời. |
| `runtimeVersions` | array | Các nhãn đầy đủ được cung cấp trên trục phiên bản môi trường thực thi. |
| `satellites` | array | Các mục xung quanh một nút trung tâm. |
| `scale` | string | Cho biết biểu đồ đánh giá theo cấp độ hay điểm số. |
| `scenarioName` | string | Tham chiếu chính xác đến một kịch bản được cung cấp. |
| `scopeId` | string | Tham chiếu chính xác đến một phạm vi trong cây kế thừa thiết lập. |
| `scoreMax` | integer or number | Điểm số cao nhất có thể đạt được. |
| `seats` | integer | Số ghế thực tế được bố trí cho một bàn trong sơ đồ bố trí được cung cấp. |
| `secondOnly` | integer | Số phần tử chỉ thuộc tập hợp thứ hai trong ảnh chụp hiện trạng phạm vi bao phủ. |
| `selectedAdapter` | string | Phiên bản chính xác của bộ điều hợp được so sánh giữa các môi trường thực thi. |
| `selectedClient` | string | Phiên bản chính xác của phần mềm khách được so sánh giữa các môi trường thực thi. |
| `selectedId` | string | Mã định danh chính xác của bản ghi được cung cấp có mối quan hệ đã đo được nhấn mạnh. |
| `selectedLabel` | string | Tiêu đề phía trên nhận định gắn với bản ghi được chọn. |
| `serviceDepth` | number | Khoảng cách được cung cấp mà vùng phục vụ vươn thẳng ra ngoài từ một cạnh của phần diện tích chiếm chỗ trên mặt bằng. |
| `settingId` | string | Tham chiếu chính xác đến một thiết lập được cung cấp. |
| `settings` | array | Các thiết lập có mã định danh cùng với giá trị mặc định được cung cấp ở phạm vi gốc. |
| `settlementUnit` | string | Tên chính xác của đồng nội tệ dùng để so sánh chi phí quyết toán. |
| `sharePercent` | number | Tỷ lệ phần trăm được cung cấp của một phần trong tổng thể, trong đó 1 biểu thị 1%. |
| `shares` | integer | Số đơn vị nguyên được cung cấp thuộc hạng sở hữu của một chủ sở hữu đã xác định. |
| `sizeUnit` | string | Đơn vị chung được cung cấp cho kích thước của các mục. |
| `shelf` | string | Nhãn chính xác của tầng kệ dùng để trưng bày một dãy sản phẩm. |
| `shelves` | array | Các tầng kệ theo thứ tự trong sơ đồ trưng bày hàng hóa bán lẻ. |
| `sideSeats` | integer | Số ghế trong mỗi khối thuộc hai khối ghế hai bên của một hàng. |
| `slabThickness` | integer | Độ dày theo phương thẳng đứng được cung cấp của vật liệu được vẽ trong một mặt cắt. |
| `slackLabel` | string | Từ dùng để chỉ khoảng thời gian tính được mà một luồng công việc song song có thể bị chậm mà không làm lùi thời điểm hoàn thành, chẳng hạn như thời gian dự trữ hoặc thời gian dự phòng. |
| `spend` | number | Số tiền đã chi theo cùng một cơ sở tiền tệ. |
| `spotRate` | number | Số tiền nội tệ được cung cấp cho mỗi đơn vị ngoại tệ trong một kịch bản giao ngay. |
| `stack` | integer | Vị trí chồng hàng theo chiều ngang trong một khoang xếp hàng, đánh số từ 1. |
| `stacks` | integer | Số vị trí xếp chồng theo chiều ngang của một khoang công-ten-nơ. |
| `stops` | array | Các điểm dừng theo thứ tự trong hành trình được cung cấp. |
| `strands` | array | Các định danh riêng biệt được cung cấp cho các sợi bện liên tục, theo thứ tự ban đầu. |
| `sheet` | object | Kích thước ban đầu của tấm phẳng và đơn vị đo không gian chung chính xác được cung cấp. |
| `scores` | array | Điểm số của một ứng viên. |
| `scenarios` | array | Các điều kiện vận hành có tên hoặc các chuỗi dự báo thay thế được cung cấp theo thứ tự đã khai báo. |
| `scope` | array | Tổng lũy kế cần đạt vào cuối mỗi kỳ trên biểu đồ tiến độ tích lũy, được cung cấp và có thể thay đổi giữa các kỳ. |
| `scopeLabel` | string | Tiêu đề nêu tên tổng lũy kế mà khối lượng công việc đã hoàn thành trên biểu đồ tiến độ tích lũy hướng tới. |
| `samples` | array | Các quan sát số liệu thô được cung cấp, có mã định danh và xác định chính xác nhóm mà từng quan sát thuộc về. |
| `sampleSize` | integer | Số quan sát độc lập được đánh giá theo một quy tắc lấy mẫu nghiệm thu. |
| `section` | string | Phần chứa một nhiệm vụ. |
| `sections` | array | Các phần theo thứ tự trong tài liệu hoặc biên dạng vật thể, kèm theo mục đích, nội dung hoặc đặc trưng hình học đã đo của từng phần. |
| `setupDuration` | integer or number | Thời lượng được cung cấp cho mỗi lần chuẩn bị trong mô hình công việc lặp lại đã khai báo. |
| `segment` | integer | Phân đoạn cố định được tô nổi bật trong một mô hình có tên. |
| `segments` | array | Các lát của biểu đồ vành khuyên, các hình quạt ngang cấp của sơ đồ bánh xe, các phân đoạn của cơ cấu đóng góp cộng gộp hoặc cơ cấu ghép cặp số lượng và giá trị, hoặc các phân khúc dân số cố định của đường cong tiếp nhận. |
| `selectedIndex` | integer | Chỉ số được cung cấp của đầu ra rời rạc hoặc mẫu phạm vi bao phủ có phép tính được tô nổi bật. |
| `sensitivities` | array | Các đầu vào bất định của phép phân tích độ nhạy thay đổi từng đầu vào một, kèm theo mức thấp và mức cao đã thử cùng kết quả tương ứng của từng đầu vào. |
| `series` | array | Các chuỗi giá trị có tên của biểu đồ, mỗi danh mục có một giá trị trong mỗi chuỗi. |
| `sequences` | array | Các chuỗi ký hiệu đầy đủ có mã định danh được cung cấp, kèm theo vai trò và độ lệch vị trí trong nguồn đã khai báo. |
| `sequence` | string | Các ký hiệu chính xác được cung cấp theo thứ tự của một chuỗi đã khai báo. |
| `shearStress` | number | Thành phần ứng suất cắt đối xứng có dấu được cung cấp theo quy ước đã khai báo về các mặt vuông góc với nhau. |
| `shearHeight` | integer | Chiều cao chung được cung cấp của ranh giới giữa lõi và vỏ khóa, tính từ đường chuẩn đỡ chìa khóa đã khai báo. |
| `serviceId` | string | Tham chiếu chính xác đến một dịch vụ được cung cấp. |
| `services` | array | Các dịch vụ được biểu diễn dưới dạng thẻ hoặc được xác định trên các làn biểu diễn thời gian gián đoạn. |
| `sessionCount` | integer | Số nguyên biểu thị số phiên đã đo bắt đầu truy cập trang tại đầu trang. |
| `sets` | array | Các tập hợp có tên, được vẽ dưới dạng đường bao xác định tư cách thành viên hoặc các hàng có khóa biểu thị tư cách thành viên. |
| `sides` | array | Các bên trong một phép so sánh. |
| `sites` | array | Các địa điểm có vị trí xác định được cung cấp, kèm theo các thuộc tính như khối lượng đã đo hoặc khung giờ làm việc và độ lệch so với UTC chính xác. |
| `side` | string | Thông tin được cung cấp về bên sở hữu quân cờ trong thế cờ vua đã khai báo hoặc bên mà một mục thuộc về trong phép so sánh theo cặp. |
| `slopes` | array | Các kho tích lũy được vẽ thành các sườn của cùng một ngọn đồi, mỗi kho có một lượng bổ sung mỗi kỳ và độ sâu tới hạn riêng. |
| `slots` | array | Các khung giờ dọc theo cạnh của lưới lịch. |
| `softLabel` | string | Tiêu đề nêu tên các yếu tố mềm của một khung phân chia các yếu tố thành hai nhóm cứng và mềm. |
| `solutions` | array | Các giải pháp đề xuất được cung cấp, gắn với các cơ hội được xác định chính xác. |
| `species` | string | Loại hạt được cung cấp thuộc các loại được hỗ trợ. |
| `span` | object | Một khoảng con được cung cấp trong dãy kỳ có thứ tự, biểu thị bằng tên chính xác của `start` và `end` của khoảng đó. |
| `standingPercent` | integer | Tỷ lệ phần trăm nguyên được cung cấp của phần còn đứng vững so với trạng thái nguyên vẹn của một mục, trong đó 100 nghĩa là nguyên vẹn. |
| `spins` | array | Các trạng thái chiếm chỗ theo spin của một obitan được cung cấp theo quy ước. |
| `spools` | array | Các khoản mục được vẽ thành cuộn chỉ, mỗi khoản mục có lượng ban đầu được cung cấp và lượng còn lại. |
| `standard` | string | Tiêu chuẩn, quy tắc hoặc thông lệ có tên giúp duy trì kết quả đạt được nhờ cải tiến. |
| `stage` | string | Giai đoạn hiện tại của một mục. |
| `stages` | array | Các giai đoạn của một quy trình, chu trình, phễu hoặc hành trình. |
| `stageNames` | array | Các tiêu đề đã dịch được cung cấp cho các giai đoạn cố định của một khung, theo thứ tự giai đoạn. |
| `stations` | array | Các trạm có tên trên sơ đồ hành trình được cung cấp hoặc các tham chiếu chính xác đến trạm theo thứ tự đi qua trên tuyến. |
| `stackLabel` | string | Nội dung của tập hợp được tìm kiếm và vẽ thành đống cỏ khô, chẳng hạn như các giao dịch thanh toán bằng thẻ đã qua sàng lọc. |
| `stitchCount` | integer | Số vị trí vòng sợi được cung cấp trong phần cắt của mỗi hàng vòng đã khai báo. |
| `start` | integer or number or string | Điểm bắt đầu của một khoảng, có thể là ngày giữ nguyên cách viết, một giới hạn số hoặc chỉ số ô dạng số nguyên. |
| `startCount` | integer | Số đơn vị ban đầu đến cổng kiểm tra đầu tiên trong một nhóm thuần tập đóng. |
| `startLabel` | string | Tên điểm bắt đầu của một tuyến, tương ứng với `outcome` mà tuyến đó đi tới. |
| `stateCode` | string | Khóa chính xác gồm hai chữ cái của một bang trong tập bản đồ địa lý đã khai báo. |
| `startMinute` | integer | Số phút tính từ nửa đêm theo giờ địa phương đến thời điểm bắt đầu một khung giờ làm việc định kỳ. |
| `startPercent` | number | Giá trị ban đầu của một ranh giới được cung cấp, tính bằng điểm phần trăm, trong đó 1 biểu thị 1%. |
| `states` | array | Các trạng thái đã khai báo trong một máy trạng thái hoặc một nhóm thuần tập được phân loại theo cặp. |
| `stats` | array | Các số liệu thống kê bổ trợ. |
| `status` | string | Văn bản trạng thái. |
| `statusLabel` | string | Tiêu đề phía trên cột trạng thái. |
| `staves` | array | Các yếu tố được chấm điểm và vẽ thành các thanh ghép của thùng, mỗi thanh có chiều cao bằng điểm số tương ứng nên thanh ngắn nhất quyết định mức chất lỏng mà thùng giữ được. |
| `steps` | array | Các bước của một quy trình. |
| `systems` | array | Các hệ thống, tài nguyên hoặc trách nhiệm mà người dùng có quyền tiếp cận, mỗi mục kèm theo số người có quyền được cung cấp dưới dạng số nguyên. |
| `stones` | array | Các quân cờ đen hoặc trắng có mã định danh được cung cấp tại các giao điểm chính xác trên một bàn cờ hữu hạn đầy đủ. |
| `strategies` | array | Các hành động đề xuất kèm theo tham chiếu chính xác đến các yếu tố mà từng hành động kết hợp. |
| `safetyStock` | integer or number | Lượng dự trữ được cung cấp, duy trì tại thời điểm nhận hàng trong mô hình tồn kho đã khai báo. |
| `strengths` | object | Góc phần tư điểm mạnh. |
| `strings` | array | Toàn bộ dây đàn theo thứ tự, kèm theo trạng thái được cung cấp của từng dây là bấm, buông hoặc chặn tiếng. |
| `submittedCount` | integer | Quy mô nhóm thuần tập ban đầu bước vào quy trình xét duyệt được cung cấp. |
| `sunElevation` | number | Góc cao của Mặt Trời được cung cấp, tính bằng độ so với đường chân trời trong mặt phẳng vuông góc với tường. |
| `supplier` | string | Danh tính chính xác của nhà cung cấp dùng chung cho các danh mục chi tiêu. |
| `supplierId` | string | Tham chiếu chính xác đến nhà cung cấp ban đầu được giao một nhiệm vụ. |
| `suppliers` | array | Các nhà cung cấp có mã định danh được cung cấp trong mô hình bao phủ một đối một đã khai báo. |
| `supportedCombinations` | array | Danh sách đầy đủ được cung cấp gồm các tổ hợp phiên bản chính xác được phép sử dụng đồng thời. |
| `swingLength` | integer | Tầm vươn theo bán kính được cung cấp của một tấm có bản lề trong phạm vi quét đã khai báo. |
| `tables` | array | Các bàn tại tọa độ chính xác, kèm theo phần diện tích chiếm chỗ và số ghế trong sơ đồ bố trí phòng đã khai báo. |
| `taktSeconds` | number | Số giây sản xuất khả dụng cho mỗi đơn vị cần sản xuất. |
| `targetDate` | string | Ngày mục tiêu được cung cấp cho mốc mục tiêu độc lập. |
| `tariffPeriods` | array | Các khoảng thời gian liền kề trên cùng một thang giờ trong ngày, kèm theo đơn giá chính xác được cung cấp. |
| `thickness` | number | Độ dày vật liệu hoặc chiều sâu kết cấu theo bán kính được cung cấp, tính bằng đơn vị đo không gian đã khai báo. |
| `threshold` | integer | Ngưỡng số được cung cấp để xác định ranh giới phân phối hoặc phê duyệt. |
| `timing` | object | Đầy đủ các khoảng thời gian đã trôi qua cùng đơn vị chung. |
| `thresholds` | array | Các ranh giới chính sách được cung cấp theo thứ tự để phân loại các trạng thái đã đo. |
| `tiersHigh` | integer | Số tầng công-ten-nơ tối đa có thể đỡ được theo phương thẳng đứng. |
| `time` | number | Thời điểm quan sát hoặc xảy ra sự kiện trên một trục thời gian chung được khai báo rõ ràng. |
| `tooCheap` | number | Tỷ lệ người trả lời khảo sát cho rằng một mức giá nhất định là quá rẻ. |
| `tooExpensive` | number | Tỷ lệ người trả lời khảo sát cho rằng một mức giá nhất định là quá đắt. |
| `topHeight` | integer | Độ cao được cung cấp của mép trên cùng của một khu trưng bày theo chiều dọc. |
| `tradedUnits` | integer | Khối lượng giao dịch được cung cấp trong một phiên thị trường đã quan sát. |
| `transientRate` | number | Mức đóng góp ròng trên mỗi phòng bán cho khách lẻ. |
| `turns` | integer | Số vòng quay trọn vẹn được cung cấp trong một mô hình hình học. |
| `variantCount` | integer | Tổng số đối tượng đã quan sát trong nhánh thử nghiệm biến thể của một thí nghiệm. |
| `variantSuccesses` | integer | Số lượt chuyển đổi đã quan sát trong nhánh biến thể. |
| `versions` | array | Các phiên bản phần cứng hoặc phần mềm được cung cấp, kèm theo giới hạn hỗ trợ chính xác. |
| `verticalRise` | integer | Độ cao tăng thêm theo phương thẳng đứng được cung cấp cho một đoạn đường dốc. |
| `viewpoints` | array | Các vị trí quan sát được cung cấp trong mặt cắt đường ngắm. |
| `volatility` | number | Độ lệch chuẩn của tỷ suất sinh lợi, tính theo phần trăm trên cùng một kỳ hạn. |
| `volumeDivisor` | number | Thể tích bưu kiện được cung cấp cho mỗi đơn vị khối lượng quy đổi theo thể tích theo quy tắc vận chuyển đã khai báo. |
| `voteWeight` | integer | Trọng số biểu quyết dạng số nguyên do một người phê duyệt có tên nắm giữ. |
| `walkSeconds` | number | Thời gian di chuyển của người vận hành sau bước hiện tại, tính bằng giây. |
| `warpEnds` | array | Các sợi dọc có mã định danh theo thứ tự trong sơ đồ đan xen cục bộ được cung cấp. |
| `watts` | number | Phụ tải điện đã khai báo để lập kế hoạch, tính bằng oát. |
| `weftPicks` | array | Các lượt đưa sợi ngang có mã định danh theo thứ tự trong sơ đồ đan xen cục bộ được cung cấp. |
| `subcauses` | array | Các yếu tố góp phần nằm dưới một nguyên nhân một cấp trong phân tích nhân quả, mỗi yếu tố giải thích vì sao nguyên nhân đó xảy ra. |
| `subject` | object | Đối tượng được mô tả hoặc đánh giá. |
| `subjectLabel` | string | Tiêu đề phía trên đối tượng chung. |
| `peerLabel` | string | Tên nhóm đồng cấp dùng làm chuẩn để so sánh với đối tượng. |
| `subtext` | string | Dòng văn bản bên dưới tiêu đề sơ đồ. |
| `suffix` | string | Đơn vị hoặc bậc độ lớn sau một số. |
| `support` | string | Quy trình hoặc hệ thống nội bộ hỗ trợ việc cung cấp dịch vụ ở một giai đoạn trong hành trình. |
| `supportEnd` | string | Ngày kết thúc thời hạn hỗ trợ đã công bố cho một phiên bản, không tính ngày này. |
| `supportLabel` | string | Tên đã dịch của nhóm hoạt động hỗ trợ trong chuỗi giá trị, được cung cấp cùng với tiêu đề các khối đã dịch. |
| `supports` | array | Các nguồn có tên mà một đối tượng phụ thuộc vào, mỗi nguồn có lượng được cung cấp và trạng thái còn duy trì, có nguy cơ mất hoặc đã mất. |
| `supportActivities` | array | Các hoạt động hỗ trợ trong chuỗi giá trị theo thứ tự xếp chồng từ trên xuống, mỗi hoạt động có tiêu đề và tỷ trọng được cung cấp. |
| `symbols` | array | Các định nghĩa ký hiệu của ngữ pháp đơn vị từ vựng, giữ nguyên như được cung cấp, dưới dạng đơn vị từ vựng nguyên văn hoặc tham chiếu đến ký hiệu không kết thúc có cấu trúc nội bộ được ẩn đi. |
| `targetLabel` | string | Tên của các giá trị mục tiêu hoặc kế hoạch được cung cấp, chẳng hạn như tên bên cạnh mốc mục tiêu trên đồng hồ đo hoặc phía trên cột kế hoạch. |
| `targetLevel` | string | Tên chính xác của mức được cung cấp mà một mục hướng tới. |
| `targetPeriod` | string | Tên chính xác của danh mục được cung cấp xác định hạn hoàn thành công việc, được đánh dấu xuyên suốt biểu đồ. |
| `system` | object | Hệ thống được mô tả trong sơ đồ ngữ cảnh. |
| `target` | integer or number | Đại lượng tham chiếu được cung cấp cho một giá trị đo. |
| `targetPercent` | number | Tỷ lệ phần trăm mục tiêu được cung cấp cho một khoảng thời gian, trong đó giá trị JSON `99.9` tương ứng với 99,9%. Phần còn thiếu để đạt 100 là mức cho phép. |
| `tieBreak` | string | Quy tắc ưu tiên được nêu rõ khi các phần dư tính được trong quá trình phân bổ bằng nhau tuyệt đối. |
| `teeth` | integer | Số răng thực tế được cung cấp của một bánh răng. |
| `tags` | array | Các nhãn dạng viên thuốc trên một mục. |
| `takeaways` | array | Các ý chính được đánh số. |
| `tasks` | array | Các nhiệm vụ trong danh sách kiểm tra, ma trận hoặc lịch trình, hoặc các luồng công việc có tên kèm theo thời điểm hoàn thành ước tính được cung cấp. |
| `terms` | array | Các thành phần của biểu thức hoặc phương trình được cung cấp, theo thứ tự đọc trong bản gốc. |
| `text` | string | Nội dung văn bản của một ô hoặc ghi chú. |
| `thought` | string | Điều người đó nghĩ ở một giai đoạn trong hành trình. |
| `threats` | object | Góc phần tư về các mối đe dọa. |
| `tier` | integer | Tầng được làm nổi bật. |
| `tierName` | string | Tên của hạng được cung cấp trong dãy sản phẩm hoặc dịch vụ mà một gói chào bán thuộc về. |
| `timeUnit` | string | Tên đơn vị thời gian chung cho các đại lượng trong mô hình thời gian. |
| `timeToPlateau` | string | Khoảng thời gian được cung cấp cho đến khi một mục đạt mức năng suất phổ biến, được chọn từ một thang cố định. |
| `timeToPlateauLabel` | string | Tiêu đề đã dịch được cung cấp cho chú giải về thời gian đến khi đạt mức ổn định, đi kèm với tên các giai đoạn đã dịch. |
| `timeReference` | string | Mốc tham chiếu tọa độ thời gian chung được cung cấp cho các sự kiện được đo hoặc các khoảng thời gian quan sát. |
| `timeRange` | object | Khoảng thời gian được cung cấp, chọn trên trục thời gian chung đã khai báo. Điểm đầu và điểm cuối dùng tọa độ số trên trục đó hoặc ngày lịch chính xác. |
| `timers` | array | Các khoảng thời gian hẹn giờ được cung cấp, gắn với các tham chiếu chính xác đến thông điệp. |
| `tiers` | array | Các bậc giá. |
| `tiles` | array | Các phần của biểu đồ cây có diện tích tỷ lệ với giá trị, mỗi phần ghi tên nhóm của mình. |
| `title` | string | Tiêu đề của một thẻ, một khối hoặc toàn bộ sơ đồ. |
| `to` | string | Mã định danh chính xác của bản ghi đích trong một quan hệ hoặc thao tác đã khai báo. |
| `todayDoor` | integer | Số thứ tự của ô đếm ngược ứng với ngày hiện tại, bắt đầu từ 1. |
| `toCardinality` | string | Số lượng thực thể `to` tham gia vào một mối quan hệ. |
| `tone` | string | Màu sắc biểu thị ý nghĩa của một mục. |
| `topLeft` | string | Nhãn của góc phần tư phía trên bên trái. |
| `topRight` | string | Nhãn của góc phần tư phía trên bên phải. |
| `tools` | array | Các khả năng được biểu diễn dưới dạng các dụng cụ trong cùng một bộ dụng cụ đa năng, mỗi dụng cụ mở ra theo mức độ áp dụng được cung cấp. |
| `topic` | string | Chủ đề trung tâm của sơ đồ tư duy. |
| `topic` | string | Kênh mà bên sản xuất gửi thông điệp đến hoặc bên tiêu thụ đọc thông điệp từ đó, hiển thị trên đường liên kết tương ứng. |
| `totalCount` | integer | Tổng số mục được cung cấp dưới dạng số nguyên trong tập hợp được tìm kiếm. |
| `totalLabel` | string | Nhãn của tổng được tính ra. |
| `touchpoints` | array | Những nơi người đó tiếp xúc với sản phẩm ở một giai đoạn trong hành trình. |
| `tracks` | array | Các chuỗi bước song song. |
| `trackedCount` | integer | Số lượng thành viên của nhóm được theo dõi ở một cấp, được cung cấp dưới dạng số nguyên. |
| `trackedLabel` | string | Tên nhóm có tỷ trọng được theo dõi qua các cấp. |
| `traits` | array | Các đặc điểm được liệt kê cho một bên. |
| `turn` | string | Bên đến lượt đi được cung cấp cho thế cờ đã khai báo trên bàn cờ hữu hạn. |
| `turnLabel` | string | Tiêu đề nêu tên bên được cung cấp trong `turn`, tức bên có đồng hồ đang chạy hoặc đang đến lượt đi, chẳng hạn như Lượt của họ. |
| `transitions` | array | Các lần chuyển trạng thái, mỗi lần đi từ một mã định danh trạng thái chính xác đến một mã khác, kèm số lượt của cùng một nhóm đối tượng đã được đối sánh. |
| `unalignedLabel` | string | Ý nghĩa của dấu biểu thị sự không thẳng hàng (lệch hàng), được hiển thị dưới dạng chú giải cho dấu đó, chẳng hạn như Lệch hàng bằng ngôn ngữ của yêu cầu. |
| `unavailable` | integer | Số đơn vị nguyên thuộc `capacity` của một thành viên không thể sử dụng trong kỳ, được cung cấp dưới dạng đầu vào, chẳng hạn như số ngày nghỉ phép. |
| `unavailableLabel` | string | Tiêu đề nêu tên các đơn vị năng lực không thể sử dụng, chẳng hạn như Nghỉ phép. |
| `uncapturedLabel` | string | Chú thích cho các quan sát đã đếm nằm dưới mức giá hoặc ngưỡng thấp nhất được cung cấp và không thuộc bậc nào, chẳng hạn như Không đủ khả năng chi trả. |
| `unknownLabel` | string | Nhãn hiển thị cho các quan sát không có dữ liệu hoặc chưa được chỉ rõ, phân biệt với giá trị đã biết là bằng không. |
| `unions` | array | Các cặp phụ huynh được cung cấp cùng danh sách chính xác những người con của từng cặp. |
| `unit` | string | Đơn vị của các giá trị. |
| `uniformLoad` | number | Độ lớn dương được cung cấp của tải trọng phân bố đều trên một nhịp được mô hình hóa. |
| `unitDuration` | integer or number | Thời gian xử lý được cung cấp cho mỗi đơn vị nguyên trong mô hình công việc đã khai báo. |
| `unitValue` | number | Lượng được cung cấp mà một dấu đơn vị dùng để đếm (một phỉnh, thẻ hoặc khối) đại diện, có cùng tiền tố và bậc độ lớn với các giá trị chia hết cho lượng đó. |
| `utilizationLabel` | string | Tiêu đề của tỷ lệ năng lực đang được sử dụng hoặc đang trực tuyến, được tính từ năng lực đã cung cấp rồi làm tròn, chẳng hạn như Đang chạy, đã làm tròn. |
| `unitPrice` | integer or number | Số tiền không âm được cung cấp cho mỗi đơn vị tính phí trong một dải mức sử dụng hoặc mô hình chi phí tuyến tính. |
| `variableCost` | integer | Chi phí biến đổi không âm trên mỗi đơn vị được cung cấp cho mô hình chi phí đã khai báo, tính bằng số nguyên đơn vị tiền tệ nhỏ. |
| `value` | integer or number or string | Đại lượng, biểu thị bằng một số hoặc số đếm đơn vị nguyên khi vẽ theo tỷ lệ, bằng văn bản khi hiển thị nguyên văn. |
| `viewportHeight` | integer | Chiều cao ban đầu được cung cấp của vùng trang nhìn thấy trước khi cuộn, tính bằng điểm ảnh. |
| `valueLabel` | string | Tiêu đề phía trên các giá trị, chẳng hạn như đại lượng mà kích thước bong bóng biểu thị hoặc khoảng thời gian thực tế của một dự báo. |
| `values` | array | Mỗi cột, tùy chọn, danh mục hoặc mẫu có chỉ số tương ứng với một giá trị. |
| `variables` | array | Các định nghĩa đầu vào kiểu Boolean được cung cấp theo thứ tự. |
| `verdict` | string | Kết luận của một đánh giá. |
| `vertices` | array | Các đỉnh của đa giác phẳng được cung cấp theo thứ tự trong hệ tọa độ đã khai báo. |
| `via` | string | Cách yêu cầu đi từ chặng trước đến chặng này, được biểu thị bằng giao thức hoặc thời gian trên đường liên kết tương ứng. |
| `vitalStatus` | string | Trạng thái còn sống hoặc đã qua đời được cung cấp của một người, độc lập với việc có biết các ngày liên quan hay không. |
| `wait` | integer or number | Thời gian chờ được cung cấp từ khi hoạt động trước kết thúc đến khi hoạt động này bắt đầu, tính theo đơn vị chung của các hoạt động. |
| `wholeLabel` | string | Tiêu đề nêu tên tổng lượng được cung cấp và được vẽ để so sánh với một lượng nhỏ hơn, chẳng hạn như Tất cả nguồn dữ liệu. |
| `weakPeriod` | string | Tên chính xác của kỳ được cung cấp có lớp bổ sung dễ bị tổn hại, được đánh dấu trong phần tích lũy. |
| `weaknesses` | object | Góc phần tư về các điểm yếu. |
| `weight` | integer | Tỷ trọng phần trăm của một tiêu chí trong tổng có trọng số, được cung cấp dưới dạng số nguyên. |
| `weights` | array | Các đại lượng có tên đặt tại các vị trí được cung cấp trên mặt phẳng hai trục, mỗi đại lượng kéo tâm có trọng số được tính ra về phía mình theo tỷ lệ với độ lớn của nó. |
| `weekdays` | array | Bảy tên hiển thị của các ngày trong tuần được cung cấp theo thứ tự từ thứ Hai đến Chủ nhật. |
| `weekdayIndex` | integer | Chỉ số từ không đến sáu, tính cả hai đầu, trong dãy đã khai báo từ thứ Hai đến Chủ nhật. |
| `words` | array | Từng lần xuất hiện của từ được giữ nguyên như được cung cấp, theo thứ tự trong bản gốc. Vai trò ngữ pháp và tham chiếu liên kết cú pháp đã khai báo chỉ xuất hiện khi mô hình sử dụng chúng. |
| `winner` | string | Tham chiếu chính xác đến đối thủ thi đấu ứng với kết quả cuộc thi được cung cấp. |
| `winnerScore` | string | Kết quả được cung cấp của bên thắng trong một cuộc thi, hiển thị nguyên văn. |
| `workingDaysDue` | integer | Số ngày đủ điều kiện được cung cấp để tính sau khi tiếp nhận. |
| `workingWeekdays` | array | Các ngày trong tuần được cung cấp dưới dạng số thứ tự mà lịch thường tính là ngày làm việc. |
| `workstreamId` | string | Tham chiếu chính xác đến một luồng công việc được cung cấp. |
| `x` | integer or number or string | Vị trí hoặc thành phần độ dời trên trục ngang, biểu thị bằng một mức có tên hoặc bằng một số khi vẽ theo tỷ lệ. |
| `voltage` | integer or number | Hiệu điện thế được cung cấp, tính bằng vôn như đã khai báo. |
| `width` | integer or number | Kích thước theo chiều ngang được cung cấp của một hình trong không gian hoặc hộp dòng đã kết xuất, tính theo đơn vị tọa độ đã khai báo. |
| `workstreams` | array | Các luồng công việc song song có mã định danh, kèm lịch trình được cung cấp qua các địa điểm theo thứ tự. |
| `xLower` | integer | Cận dưới theo phương ngang được cung cấp của vùng áp dụng quy tắc trên hai trục. |
| `xUpper` | integer | Cận trên theo phương ngang được cung cấp của vùng áp dụng quy tắc trên hai trục. |
| `yearIndex` | integer | Số thứ tự của năm tính từ ngày đầu tư, bắt đầu từ 1. |
| `yLower` | integer | Cận dưới theo phương dọc được cung cấp của vùng áp dụng quy tắc trên hai trục. |
| `yUpper` | integer | Cận trên theo phương dọc được cung cấp của vùng áp dụng quy tắc trên hai trục. |
| `zIndex` | integer | Mức xếp chồng CSS được cung cấp dưới dạng số nguyên, không đặt tự động, trong ngữ cảnh xếp chồng cha của một hộp đã định vị. |
| `treadDepth` | integer or number | Chiều sâu theo phương ngang được cung cấp của từng mặt bậc trong vế thang đã khai báo. |
| `top` | integer or number | Khoảng lùi vào trong được cung cấp tính từ biên trên của nguồn, theo đơn vị tọa độ đã khai báo. |
| `waypoints` | array | Các tọa độ không gian có mã định danh được cung cấp hoặc các tham chiếu chính xác theo thứ tự đến những tọa độ đó theo quy ước tuyến đường đã khai báo. |
| `xAxis` | object | Trục ngang. |
| `xReversed` | boolean | Giá trị trên trục ngang tăng về bên trái, như trong ma trận tăng trưởng và thị phần cổ điển. Dữ liệu và ý nghĩa của dữ liệu vẫn giữ nguyên. |
| `xSplit` | number | Vị trí đường phân chia cắt trục ngang, tính theo thang số của chính trục đó. |
| `y` | integer or number or string | Vị trí hoặc thành phần độ dời trên trục dọc, biểu thị bằng một mức có tên hoặc bằng một số khi vẽ theo tỷ lệ. |
| `yAxis` | object | Trục dọc. |
| `zones` | array | Các khoảng có tên được cung cấp và được tô nền trên một thang số. |
| `zone` | object | Khoảng phù hợp duy nhất được cung cấp trên thang số, không quá thấp cũng không quá cao, gồm nhãn và các cận `start` và `end`. |
| `ySplit` | number | Vị trí đường phân chia cắt trục dọc, tính theo thang số của chính trục đó. |
| `lowerQuartile` | number | Phân vị thứ 25 được cung cấp của một phân phối. |
| `median` | number | Giá trị trung vị được cung cấp của một phân phối. |
| `upperQuartile` | number | Phân vị thứ 75 được cung cấp của một phân phối. |
| `upperMultiple` | number | Giá trị cao nhất được cung cấp của khoảng ước tính tại một mốc, biểu thị dưới dạng bội số của giá trị cuối cùng hoặc giá trị tham chiếu. |
| `lowerMultiple` | number | Giá trị thấp nhất được cung cấp của khoảng ước tính tại một mốc, biểu thị dưới dạng bội số của giá trị cuối cùng hoặc giá trị tham chiếu. |
| `estimateMultiple` | number | Giá trị ước tính được cung cấp tại một mốc, biểu thị dưới dạng bội số của giá trị cuối cùng hoặc giá trị tham chiếu. |
| `conditions` | array | Tên các điều kiện kiểu Boolean theo thứ tự. |
| `rules` | array | Các trường hợp ra quyết định không chồng lấn, kèm các phép kiểm tra và một hành động được cung cấp. |
| `tests` | array | Mỗi điều kiện kiểu Boolean theo thứ tự có một yêu cầu là có, không hoặc bất kỳ. |
| `sources` | array | Tên các điểm xuất phát của luồng được đo, theo thứ tự. |
| `destinations` | array | Tên các điểm đến của luồng được đo, theo thứ tự. |
| `year` | string | Năm của một mục. |
| `roles` | array | Các vai trò trách nhiệm được đặt tên trong ma trận RACI. |
| `assignments` | array | Các chữ cái biểu thị trách nhiệm được cung cấp theo thứ tự vai trò đã khai báo, hoặc các đầu ra Boolean được cung cấp và gán cho từng tổ hợp bit đầu vào cụ thể. |
| `operator` | string | Một phép toán được cung cấp, có thể là một cổng logic hoặc phép toán mà một nút trong cây yếu tố tác động dùng để kết hợp các yếu tố của mình (nhân, cộng, trừ, chia, không có phép toán đối với nút lá). |
| `outputLabel` | string | Tên đầu ra được tính toán của một cổng logic. |
| `axes` | array | Các chiều định lượng theo thứ tự cùng với thang đo được cung cấp cho từng chiều. |
| `driving` | array | Các lực được cung cấp có tác dụng thúc đẩy một thay đổi đã nêu. |
| `restraining` | array | Các lực được cung cấp có tác dụng cản trở một thay đổi đã nêu. |
| `drivingLabel` | string | Tiêu đề đặt tên cho phía gồm các lực thúc đẩy một thay đổi đã nêu. |
| `restrainingLabel` | string | Tiêu đề đặt tên cho phía gồm các lực cản trở một thay đổi đã nêu. |
| `strength` | integer | Cường độ của một lực hoặc mối quan hệ được cung cấp dưới dạng số nguyên trên thang đo thứ bậc đã khai báo. |
| `strengthLevels` | array | Tên các mức cường độ được cung cấp theo thứ bậc, bắt đầu từ mức yếu nhất. |
| `placed` | boolean | Cho biết một bộ phận được cung cấp của một tổng thể đã ở đúng vị trí hay còn thiếu. |
| `placedLabel` | string | Tên trạng thái của các bộ phận đã ở đúng vị trí, hiển thị trong chú giải. |
| `missingLabel` | string | Tên trạng thái của các bộ phận còn thiếu, hiển thị trong chú giải. |
| `placedCount` | integer | Số lượng mục đã ở đúng vị trí trong một nhóm, được cung cấp dưới dạng số nguyên. |
| `missingCount` | integer | Số lượng mục còn thiếu trong một nhóm, được cung cấp dưới dạng số nguyên. |
| `missed` | integer | Số lượng mục trong một nhóm không kịp thời hạn chốt, được cung cấp dưới dạng số nguyên. |
| `missedLabel` | string | Tên trạng thái của các mục không kịp thời hạn chốt, chẳng hạn như Lỡ chuyến. |
| `shipped` | integer | Số lượng mục trong một nhóm kịp thời hạn chốt, được cung cấp dưới dạng số nguyên. |
| `shippedLabel` | string | Tên trạng thái của các mục kịp thời hạn chốt, chẳng hạn như Có trong bản phát hành. |
| `doneLabel` | string | Tên trạng thái của các bước đã hoàn tất, hiển thị trong chú giải. |
| `pendingLabel` | string | Tên trạng thái của các bước chưa hoàn tất, hiển thị trong chú giải. |
| `currentMember` | string | Tên chính xác của thành viên được cung cấp hiện đang đến lượt trong vòng luân phiên. |
| `availableLabel` | string | Tên trạng thái của các thành viên sẵn sàng nhận lượt, hiển thị trong chú giải. |
| `awayLabel` | string | Tên trạng thái của các thành viên vắng mặt khi đến lượt, hiển thị trong chú giải. |
| `threat` | string | Mối nguy được cung cấp bắt đầu đối mặt với một loạt lớp phòng vệ. |
| `loss` | string | Thiệt hại được cung cấp xảy ra khi một mối nguy vượt qua mọi lớp phòng vệ. |
| `lostLabel` | string | Tiêu đề đặt tên cho các đơn vị bị loại khỏi phễu giữa các giai đoạn và được tập hợp tại một nơi, chẳng hạn như Bị lọc ra hoặc Không được tuyển. |
| `lossAmount` | number | Mức tổn thất bằng tiền hoặc đại lượng tương đương được cung cấp cho một sự kiện riêng lẻ. |
| `hazard` | object | Nguồn có khả năng gây thiệt hại được cung cấp trong phân tích nơ bướm. |
| `topEvent` | object | Sự kiện mất kiểm soát đối với một mối nguy được cung cấp, phân biệt với các hậu quả cuối cùng của sự kiện đó. |
| `consequences` | array | Các kết quả có thể xảy ra được cung cấp cho một sự kiện mất kiểm soát. |
| `barriers` | array | Các biện pháp kiểm soát phòng ngừa hoặc khắc phục được cung cấp và gán cho từng nhánh nguyên nhân hoặc hậu quả cụ thể. |
| `path` | string | Mã định danh chính xác của nhánh nguyên nhân hoặc hậu quả mà một rào cản thuộc về. |
| `times` | array | Các mốc thời gian được cung cấp theo thứ tự tăng nghiêm ngặt. Hai mốc liền kề giới hạn mỗi khoảng quan sát tín hiệu. |
| `trajectories` | array | Các lộ trình đầy đủ được cung cấp cho từng nhóm qua mọi giai đoạn đã đặt tên, giữ nguyên chính xác các nút mà nhóm đi qua và số lượng thành viên trên toàn bộ lộ trình. |
| `vectors` | array | Các thành phần có dấu trong hệ tọa độ Descartes của cùng một đại lượng, được cung cấp kèm tên và vẽ theo cùng một tỉ lệ Euclid. |
| `flows` | array | Các dòng chuyển vật chất được cung cấp giữa các kho tích lũy và các ranh giới được xác định rõ của mô hình, mỗi dòng được nhận diện bằng van điều tiết lưu lượng tương ứng. |
| `polarity` | string | Tác động nhân quả dương hoặc âm được cung cấp, trong đó đại lượng đích thay đổi cùng chiều hoặc ngược chiều với đại lượng nguồn khi các tác động khác được giữ cố định. |
| `windowSize` | integer | Số quan sát liên tiếp được cung cấp cho phép tính trên khoảng quan sát gần nhất tính đến thời điểm xét. |
| `window` | string | Phạm vi quan sát hoặc khoảng thời gian chung được cung cấp cho các trao đổi ngang hàng được đo lường. |
| `windowDays` | integer | Độ dài khoảng thời gian áp dụng mục tiêu hoặc hạn mức, được cung cấp theo số ngày nguyên. |
| `terminals` | array | Các đầu nối điện được cung cấp kèm tên của một mạng điện trở. |
| `triangles` | array | Các tập hợp nút được cung cấp cho từng tam giác trong lưới, mỗi tập hợp chứa ba tham chiếu chính xác đến các nút. |
| `resistors` | array | Các điện trở có giá trị dương được cung cấp kèm mã định danh và các vai trò được hỗ trợ đã khai báo trong mạng. |
| `focalLength` | integer or number | Tiêu cự hoặc khoảng cách đến mặt phẳng chiếu được cung cấp theo mô hình quang học lý tưởng đã khai báo và đơn vị đo độ dài chung. |
| `objectDistance` | number | Khoảng cách từ vật đến mặt phẳng quang học của một thấu kính mỏng lý tưởng được cung cấp. |
| `objectHeight` | number | Chiều cao của vật phía trên trục quang học được cung cấp theo đơn vị đo độ dài chung của mô hình thấu kính. |
| `exons` | array | Các khoảng exon trên hệ gen được cung cấp hoặc các tham chiếu chính xác theo thứ tự của một bản phiên mã đến các khoảng đó. |
| `transcripts` | array | Các dạng đồng phân phiên mã đầy đủ được cung cấp cùng danh sách chính xác các exon cấu thành theo đúng thứ tự. |
| `strand` | string | Chiều phiên mã trên hệ gen được cung cấp, dương hoặc âm, theo quy ước tọa độ được khai báo rõ ràng. |
| `pressure` | integer or number | Áp suất của trạng thái nhiệt động lực học được cung cấp. |
| `pressureUnit` | string | Đơn vị áp suất chính xác đã khai báo cho trạng thái. |
| `volume` | integer or number | Thể tích vật lý được cung cấp. |
| `volumeUnit` | string | Đơn vị thể tích vật lý chính xác đã khai báo. |
| `compressionRatio` | integer or number | Tỉ số giữa thể tích khí ban đầu và thể tích khí cuối cùng trong quá trình nén được cung cấp. |
| `heatPressureRatio` | integer or number | Tỉ số áp suất sau và trước quá trình cấp nhiệt đẳng tích đã khai báo, do bên gọi cung cấp. |
| `policies` | array | Các đoạn chính sách quy trình thay thế được cung cấp. |
| `activity` | object | Một tác vụ duy nhất đang hoạt động được cung cấp. |
| `completion` | object | Tác vụ tiếp theo trong luồng bình thường được cung cấp. |
| `handler` | object | Tác vụ xử lý sự kiện có điều kiện được cung cấp. |
| `cancelActivity` | boolean | Cho biết sự kiện đính kèm đã khai báo có chấm dứt hoạt động mà nó gắn vào hay không. |
| `pallet` | object | Diện tích mặt đỡ hình chữ nhật có thể sử dụng được cung cấp. |
| `cartons` | array | Các kiện hàng hình chữ nhật xếp thành một lớp được cung cấp kèm mã định danh, kích thước ban đầu, vị trí trên mặt phẳng và hướng đặt. |
| `parameter` | number | Tham số không thứ nguyên được cung cấp cho một phép dựng đường cong đã khai báo. |
| `samplingRate` | integer or number | Số mẫu được lấy đều đặn trên mỗi đơn vị thời gian, do bên gọi cung cấp. |
| `frequency` | integer or number | Số chu kỳ trên mỗi đơn vị thời gian được cung cấp. |
| `signals` | array | Các mô hình tín hiệu giải tích được cung cấp kèm mã định danh. |
| `density` | integer or number | Khối lượng trên một đơn vị thể tích được cung cấp cho một vật liệu đồng nhất đã khai báo. |
| `densityUnit` | string | Đơn vị khối lượng trên thể tích chính xác đã khai báo. |
| `baseline` | integer or number | Khoảng cách giữa các quang tâm của máy ảnh được cung cấp trong một mô hình thị giác lập thể đã khai báo. |
| `backlog` | object | Giai đoạn các mục chờ trước một điểm giới hạn, được cung cấp kèm nhãn và số nguyên biểu thị số mục đang chờ. |
| `constraint` | object | Điểm giới hạn mà hàng đợi đi qua, được cung cấp kèm nhãn và năng lực xử lý trên mỗi đơn vị thời gian đã khai báo. |
| `passed` | object | Giai đoạn các mục đạt tới sau một điểm giới hạn, được cung cấp kèm nhãn và số nguyên biểu thị số mục đã đi qua. |
| `closed` | boolean | Cho biết một kênh được cung cấp hiện không cho bất cứ thứ gì đi qua nên không có lưu lượng hay không. |
| `tubes` | array | Các bình chứa trên cùng một giá, mỗi bình được đổ đầy đến mức được cung cấp so với mức mục tiêu riêng. |
| `concluded` | boolean | Cho biết một thử nghiệm hoặc chương trình được cung cấp đã kết thúc hay vẫn đang diễn ra. |
| `concludedLabel` | string | Tên trạng thái đã kết thúc theo thuật ngữ của yêu cầu, được cung cấp khi có bất kỳ mục nào đã kết thúc. |
| `controls` | array | Các biện pháp bảo vệ được đặt tên cùng nâng đỡ một đối tượng, mỗi biện pháp kèm thông tin cho biết còn nguyên vẹn hay đã bị cắt đứt. |

## Tùy chọn

| Tên | Kiểu | Ý nghĩa |
| --- | --- | --- |
| `accent` | color | Một màu nhấn duy nhất do chủ đề tự điền. |
| `accents` | colors | Mỗi bên hoặc mỗi chuỗi có một màu nhấn do chủ đề tự điền. |
| `alignment` | choice | Cách căn chỉnh văn bản dùng chung. |
| `avatarShape` | choice | Hình dạng ảnh đại diện dùng chung. |
| `borderWeight` | choice | Độ dày đường viền thẻ dùng chung. |
| `cardFill` | choice | Kiểu tô nền thẻ dùng chung. |
| `cardShape` | choice | Bán kính bo góc thẻ dùng chung. |
| `colors` | choice | Tùy chọn dùng chung giữa một màu nhấn duy nhất và một màu cho mỗi mục. |
| `columns` | number | Số cột lưới dùng chung. |
| `finish` | choice | Chất liệu dùng chung. |
| `iconPaint` | choice | Kiểu tô biểu tượng dùng chung. |
| `iconShape` | choice | Hình dạng huy hiệu biểu tượng dùng chung. |
| `iconShell` | boolean | Nền trắng dùng chung bao quanh huy hiệu biểu tượng. |
| `iconSize` | choice | Kích thước huy hiệu biểu tượng dùng chung. |
| `lineStyle` | choice | Kiểu nét đứt của đường nối dùng chung. |
| `lineWeight` | choice | Độ dày nét vẽ dùng chung. |
| `markerKind` | choice | Dấu mốc dùng chung. |
| `markerSize` | choice | Kích thước dấu mốc dùng chung. |
| `palette` | colors | Bảng màu phong cách dùng chung. |
| `shadow` | choice | Bóng đổ của thẻ dùng chung. |
| `spacing` | choice | Khoảng cách dùng chung. |
| `totals` | boolean | Cho biết có hiển thị các tổng được tính từ dữ liệu hay không. |
| `typography` | choice | Thang cỡ chữ dùng chung. |
