# Tài liệu Yêu cầu Nghiệp vụ - CamDoHomeOS

## 1. Tổng quan hệ thống

CamDoHomeOS là phần mềm quản lý cầm đồ, hỗ trợ các nghiệp vụ chính:
- Quản lý hợp đồng cầm đồ
- Quản lý hợp đồng cho vay tín chấp
- Quản lý hợp đồng vay trả góp
- Huy động vốn
- Quản lý khách hàng, tài sản, nhân viên
- Báo cáo và thống kê

Tham khảo: Phần mềm MorMan (ảnh trong folder `documents/`)

---

## 2. Danh sách Module

### 2.1. Dashboard (Trang chủ)
**Mục đích**: Hiển thị tổng quan hoạt động kinh doanh trong ngày.

**Thông tin hiển thị**:
- Số giao dịch trong ngày
- Số hợp đồng cho vay đang hoạt động
- Số hợp đồng đã thu trong ngày
- Quỹ tiền còn lại (số dư quỹ)
- Dự kiến thu hôm nay (số hợp đồng + tổng tiền)
- Bảng tổng hợp hợp đồng đang vay theo loại:
  - Cầm đồ: số lượng, tổng đang cho vay, tổng lãi đã thu, tỉ lệ %
  - Tín chấp: tương tự
  - Trả góp: tương tự
- Biểu đồ tròn: Lãi thu dự kiến (Đã thu / Chưa thu)
- Biểu đồ tròn: Tỉ lệ lợi nhuận theo loại hợp đồng
- Số hợp đồng chờ duyệt

### 2.2. Nợ phải thu
**Mục đích**: Danh sách tất cả hợp đồng đang có nợ phải thu.

**Chức năng**:
- Hiển thị danh sách hợp đồng quá hạn hoặc đến hạn
- Lọc theo ngày, trạng thái, loại hợp đồng
- Badge hiển thị tổng số hợp đồng nợ

### 2.3. Đóng tiền nhanh
**Mục đích**: Cho phép thu tiền nhanh mà không cần vào chi tiết hợp đồng.

**Chức năng**:
- Tìm kiếm hợp đồng theo mã hoặc tên khách hàng
- Nhập số tiền thu
- Xác nhận và ghi nhận thanh toán

### 2.4. Cầm đồ (Pawn)
**Mục đích**: Quản lý hợp đồng cầm đồ - khách hàng mang tài sản đến thế chấp để vay tiền.

**Thông tin hợp đồng**:
| Trường | Mô tả |
|--------|--------|
| Mã hợp đồng | Tự sinh, unique |
| Ngày tạo | Ngày lập hợp đồng |
| Tên khách hàng | Liên kết đến module khách hàng |
| Tài sản thế chấp | Mô tả tài sản (VD: iPhone 11, Laptop dell...) |
| Số tiền vay | Số tiền cho vay |
| Số tiền đã trả | Tổng số tiền khách đã trả |
| Lãi đến hôm nay | Tính tự động dựa trên lãi suất và thời gian |
| Trạng thái | Đang vay / Quá hạn / Đã tất toán / Thanh lý |

**Chức năng**:
- Tạo mới hợp đồng cầm đồ
- Xem danh sách hợp đồng (bảng, có phân trang)
- Lọc: theo dạng vay, tất cả, thời gian, tìm kiếm khách hàng
- Xem chi tiết hợp đồng
- Thu tiền lãi / gốc
- Tất toán hợp đồng
- Gia hạn hợp đồng
- Thanh lý tài sản (khi quá hạn)
- Tổng hợp: tổng tiền vay, tổng tiền đã trả, tổng lãi

### 2.5. Tín chấp (Unsecured Loan)
**Mục đích**: Quản lý hợp đồng cho vay không cần tài sản thế chấp.

**Thông tin hợp đồng**:
| Trường | Mô tả |
|--------|--------|
| Mã hợp đồng | Tự sinh, unique |
| Ngày tạo | Ngày lập hợp đồng |
| Tên khách hàng | Liên kết khách hàng |
| Tín chấp | Hình thức bảo đảm (nếu có) |
| Số tiền vay | Số tiền cho vay |
| Số tiền đã trả | Tổng đã trả |
| Lãi đến hôm nay | Tính tự động |
| Trạng thái | Đang vay / Quá hạn / Đã tất toán |

**Chức năng**: Tương tự module Cầm đồ, nhưng không có tài sản thế chấp.

### 2.6. Trả góp (Installment)
**Mục đích**: Quản lý hợp đồng vay trả góp - khách trả theo kỳ cố định.

**Thông tin hợp đồng**:
| Trường | Mô tả |
|--------|--------|
| Mã hợp đồng | Tự sinh, unique |
| Ngày tạo | Ngày lập hợp đồng |
| Tên khách hàng | Liên kết khách hàng |
| TS thế chấp | Tài sản thế chấp (nếu có) |
| Số tiền vay | Số tiền cho vay |
| Số tiền đã trả | Tổng đã trả |
| Gốc phải đóng | Số tiền gốc mỗi kỳ |
| Trạng thái | Đang vay / Quá hạn / Đã tất toán |

**Chức năng**:
- Tương tự Cầm đồ
- Thêm: lịch trả góp theo kỳ (ngày/tuần/tháng)
- Tính gốc + lãi mỗi kỳ
- Cảnh báo kỳ quá hạn

### 2.7. Huy động vốn (Capital Mobilization)
**Mục đích**: Quản lý nguồn vốn vay từ bên ngoài (nhà đầu tư, người cho vay).

**Thông tin**:
| Trường | Mô tả |
|--------|--------|
| Mã huy động vốn | Tự sinh |
| Tên chủ vốn | Người/tổ chức cho vay |
| Thời gian vay | Thời hạn vay |
| Số tiền vay | Số vốn huy động |
| Lãi phải trả | Tổng lãi phải trả cho chủ vốn |
| Tiền đã trả | Tổng đã trả |
| Trạng thái | Đang vay / Đã tất toán |

**Chức năng**:
- CRUD huy động vốn
- Theo dõi lịch trả lãi/gốc cho chủ vốn
- Cảnh báo đến hạn trả

### 2.8. Quản lý mua bán
**Mục đích**: Quản lý việc mua bán tài sản thanh lý hoặc hàng hóa.

### 2.9. Quản lý khách hàng
**Mục đích**: Lưu trữ và quản lý thông tin khách hàng.

**Thông tin**:
- Họ tên, CCCD/CMND, số điện thoại, địa chỉ
- Ảnh CCCD (mặt trước/sau)
- Lịch sử giao dịch (các hợp đồng đã tạo)
- Đánh giá uy tín khách hàng

### 2.10. Quản lý đa cửa hàng
**Mục đích**: Hỗ trợ quản lý nhiều chi nhánh cầm đồ.

### 2.11. Quản lý tài sản
**Mục đích**: Quản lý tài sản đang thế chấp, tài sản thanh lý.

### 2.12. Quản lý nhân viên
**Mục đích**: Quản lý thông tin nhân viên, phân quyền.

**Chức năng**:
- CRUD nhân viên
- Phân quyền theo vai trò (Admin, Manager, Staff)
- Theo dõi lịch sử thao tác

### 2.13. Quản lý thu chi
**Mục đích**: Ghi nhận các khoản thu chi hàng ngày.

### 2.14. Quản lý nguồn vốn
**Mục đích**: Theo dõi tổng nguồn vốn, dòng tiền.

### 2.15. Thống kê & Báo cáo
**Mục đích**: Báo cáo tổng hợp hoạt động kinh doanh.

**Chức năng**:
- Báo cáo doanh thu theo ngày/tuần/tháng/năm
- Báo cáo lợi nhuận
- Báo cáo nợ xấu
- Xuất báo cáo (PDF, Excel)

### 2.16. Quản trị hệ thống
**Mục đích**: Cấu hình hệ thống.

**Chức năng**:
- Cấu hình lãi suất mặc định
- Cấu hình thông tin cửa hàng
- Quản lý vai trò và phân quyền
- Backup dữ liệu

---

## 3. Thuật ngữ nghiệp vụ

| Thuật ngữ | Tiếng Anh | Mô tả |
|-----------|-----------|--------|
| Cầm đồ | Pawn | Vay tiền bằng cách thế chấp tài sản |
| Tín chấp | Unsecured Loan | Vay tiền không cần tài sản thế chấp |
| Trả góp | Installment | Vay tiền và trả theo kỳ hạn cố định |
| Huy động vốn | Capital Mobilization | Vay vốn từ nhà đầu tư bên ngoài |
| Tất toán | Settlement | Trả hết nợ, đóng hợp đồng |
| Thanh lý | Liquidation | Bán tài sản thế chấp khi khách không trả |
| Gia hạn | Extension | Kéo dài thời hạn hợp đồng |
| Lãi suất | Interest Rate | Tỉ lệ lãi tính trên số tiền vay |
| Gốc | Principal | Số tiền vay ban đầu |
| Lãi | Interest | Tiền lãi phát sinh |
| Kỳ hạn | Term | Chu kỳ thanh toán (ngày/tuần/tháng) |
| Quỹ | Fund | Tổng tiền mặt hiện có |
| Chủ vốn | Investor | Người/tổ chức cho tiệm cầm đồ vay vốn |

---

## 4. Quy tắc nghiệp vụ chính

### 4.1. Tính lãi
- Lãi tính theo ngày: `lãi = tiền vay × lãi suất ngày × số ngày`
- Lãi suất có thể cấu hình theo loại hợp đồng
- Lãi suất có thể khác nhau giữa các hợp đồng

### 4.2. Trạng thái hợp đồng
```
Tạo mới → [Chờ duyệt] → Đang vay → Đã tất toán
                              ↓
                          Quá hạn → Thanh lý (chỉ cầm đồ)
```

### 4.3. Phân quyền
- **Admin**: Toàn quyền hệ thống
- **Manager**: Quản lý hợp đồng, duyệt hợp đồng, xem báo cáo
- **Staff**: Tạo hợp đồng, thu tiền, xem danh sách

---

## 5. Ưu tiên phát triển (Phase)

### Phase 1 - MVP
1. Dashboard (trang chủ)
2. Cầm đồ (CRUD + thu tiền + tất toán)
3. Quản lý khách hàng (CRUD)
4. Quản trị hệ thống (cấu hình cơ bản)

### Phase 2
5. Tín chấp
6. Trả góp
7. Nợ phải thu
8. Đóng tiền nhanh

### Phase 3
9. Huy động vốn
10. Quản lý tài sản
11. Quản lý nhân viên
12. Quản lý thu chi

### Phase 4
13. Thống kê & Báo cáo
14. Quản lý đa cửa hàng
15. Quản lý mua bán
16. Quản lý nguồn vốn
