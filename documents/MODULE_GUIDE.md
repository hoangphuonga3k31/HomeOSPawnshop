# Hướng dẫn Phân chia Module - CamDoHomeOS

## 1. Mục đích

Tài liệu này mô tả cấu trúc module và cách tổ chức file trong dự án vanilla JS.
Giúp các session làm việc hiệu quả và tránh xung đột.

---

## 2. Nguyên tắc làm việc

### 2.1. Phân vùng làm việc
- Mỗi session chỉ nên làm **1 module** tại 1 thời điểm
- **KHÔNG** sửa file trong `js/components/` trừ khi đang làm task "shared components"
- **KHÔNG** sửa `js/app.js` trừ khi cần thêm route mới
- **KHÔNG** sửa `js/config.js` trừ khi cần thêm config mới

### 2.2. Vùng an toàn (tự do thao tác)
```
js/pages/{module}.js          ← Page module
js/services/{module}.service.js ← Service cho module
```

### 2.3. Vùng chia sẻ (cần cẩn thận)
```
js/components/       ← Chỉ THÊM function mới, KHÔNG sửa function cũ
js/utils/            ← Chỉ THÊM helper mới
js/api/              ← Chỉ sửa khi cần thêm hàm API chung
js/stores/state.js   ← Chỉ thêm store mới, KHÔNG sửa store cũ
js/config.js         ← Thêm config, không sửa config cũ
```

### 2.4. Vùng cấm
```
index.html           ← Không sửa trừ khi cần thêm CDN mới
js/app.js            ← Chỉ thêm route mới vào route map
css/app.css          ← Chỉ thêm style mới cuối file
```

---

## 3. Cấu trúc Module

Mỗi module bao gồm **1 page file** và **1 service file** (nếu cần API):

```
js/pages/{module}.js              ← UI + events + local state
js/services/{module}.service.js   ← CRUD + business logic
```

### Page file pattern
```js
/**
 * Trang {Tên module}
 */
import { ... } from '../services/{module}.service.js';
import { renderDataTable } from '../components/data-table.js';
// ...

let state = { data: [], page: 1, search: '', loading: true };
let cleanup = [];

export async function render(container) {
  // 1. Render skeleton HTML
  // 2. Load data
  // 3. Update DOM
  // 4. Bind events
}

export function destroy() {
  cleanup.forEach(fn => fn());
  cleanup = [];
}
```

### Service file pattern
```js
/**
 * Service {Tên module} — CRUD + nghiệp vụ
 */
import { getRows, addRow, editRow, deleteRow } from '../api/dynamic-data.js';
import { TABLES } from '../config.js';

export async function getItems(filter) { ... }
export async function createItem(data) { ... }
export async function updateItem(data) { ... }
export async function deleteItem(id, version) { ... }
```

---

## 4. Danh sách Module

### Module: Dashboard
- **Page**: `js/pages/dashboard.js`
- **Service**: Dùng `contract.service.js` (getDashboardSummary, getReceivables)
- **Chức năng**: Thống kê tổng quan, công việc hôm nay, biểu đồ Chart.js

### Module: Cầm đồ (Pawn)
- **Page**: `js/pages/pawn.js`
- **Service**: `js/services/contract.service.js`
- **Chức năng**: CRUD hợp đồng cầm đồ, thanh toán, tất toán, gia hạn, thanh lý

### Module: Tín chấp (Unsecured Loan)
- **Page**: `js/pages/unsecured-loan.js`
- **Service**: `js/services/contract.service.js`
- **Chức năng**: CRUD hợp đồng tín chấp, thanh toán, tất toán, gia hạn

### Module: Trả góp (Installment)
- **Page**: `js/pages/installment.js`
- **Service**: `js/services/contract.service.js`
- **Chức năng**: CRUD hợp đồng trả góp, thanh toán kỳ, tất toán

### Module: Khách hàng (Customers)
- **Page**: `js/pages/customers.js`
- **Service**: `js/services/customer.service.js`
- **Chức năng**: CRUD khách hàng, tìm kiếm

### Module: Nợ phải thu (Receivables)
- **Page**: `js/pages/receivables.js`
- **Service**: `js/services/contract.service.js` (getReceivables)
- **Chức năng**: Xem nợ quá hạn / đến hạn hôm nay / đến hạn tuần này, thu tiền

### Module: Đóng tiền nhanh (Quick Payment)
- **Page**: `js/pages/quick-payment.js`
- **Service**: `js/services/contract.service.js`, `customer.service.js`
- **Chức năng**: Tìm hợp đồng theo khách hàng, thu tiền nhanh

### Module: Huy động vốn (Capital)
- **Page**: `js/pages/capital.js`
- **Service**: `js/services/capital.service.js`
- **Chức năng**: CRUD huy động vốn, trả lãi, tất toán

### Module: Thu chi (Finance)
- **Page**: `js/pages/finance.js`
- **Service**: `js/services/transaction.service.js`
- **Chức năng**: Ghi thu/chi, xem tổng thu/chi/số dư

### Module: Tài sản (Assets)
- **Page**: `js/pages/assets.js`
- **Service**: `js/services/asset.service.js`
- **Chức năng**: CRUD tài sản

### Module: Mua bán (Trade) — placeholder
- **Page**: `js/pages/trade.js`
- **Chức năng**: Chưa phát triển

### Module: Nhân viên (Employees) — placeholder
- **Page**: `js/pages/employees.js`
- **Chức năng**: Chưa phát triển

### Module: Báo cáo (Reports) — placeholder
- **Page**: `js/pages/reports.js`
- **Chức năng**: Chưa phát triển

### Module: Cài đặt (Settings) — placeholder
- **Page**: `js/pages/settings.js`
- **Chức năng**: Chưa phát triển

---

## 5. Dependency Graph

```
config.js + api/ + utils/ + stores/
    ↓
components/ (shared UI)
    ↓
services/ (business logic)
    ↓
pages/ (UI + events)
```

Tất cả modules đều phụ thuộc vào: `config.js`, `api/`, `utils/`, `components/`.
3 loại hợp đồng (pawn, unsecured-loan, installment) cùng dùng `contract.service.js`.

---

## 6. Checklist khi bắt đầu session mới

1. Đọc `CLAUDE.md` để nắm context
2. Đọc `BUSINESS_REQUIREMENTS.md` để hiểu nghiệp vụ
3. Đọc `CODING_CONVENTIONS.md` để tuân thủ quy tắc
4. Xác định module sẽ làm trong session này
5. Chỉ tạo/sửa file trong phạm vi module mình phụ trách
6. Nếu cần shared component mới → thêm function vào file component hiện có hoặc tạo file mới trong `js/components/`

---

## 7. Quy ước khi thêm route mới

Thêm route vào `routes` object trong `js/app.js`:

```js
const routes = {
  '/': () => import('./pages/dashboard.js'),
  '/pawn': () => import('./pages/pawn.js'),
  // ...
  // === Thêm route mới ở đây ===
  '/new-module': () => import('./pages/new-module.js'),
};
```

Và thêm menu item vào `js/components/sidebar-menu.js`.
