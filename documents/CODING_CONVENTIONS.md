# Quy tắc Viết Code - CamDoHomeOS

## 1. Nguyên tắc SOLID (S & O)

### Single Responsibility (S)
> Mỗi file/module/function chỉ làm MỘT việc duy nhất.

**Ví dụ ĐÚNG**:
```
utils/format.js           → chỉ format (currency, date, percent)
components/data-table.js  → chỉ render bảng dữ liệu
services/contract.service.js → chỉ xử lý CRUD hợp đồng
```

**Ví dụ SAI**:
```
utils/helpers.js          → trộn nhiều logic khác nhau
pages/pawn.js             → chứa cả logic API lẫn render (nên tách ra service)
```

### Open/Closed (O)
> Mở rộng qua cấu hình (columns, options), KHÔNG sửa code hiện có.

**Ví dụ ĐÚNG**:
```js
// Mở rộng DataTable bằng column config
renderDataTable(pawnColumns, contracts);
renderDataTable(capitalColumns, capitals);
```

**Ví dụ SAI**:
```js
// KHÔNG thêm if/else theo module vào shared component
if (module === 'pawn') { ... }
else if (module === 'loan') { ... }
```

---

## 2. Quy tắc File

### 2.1. Độ dài file
- **Tối đa**: 300 dòng code (page files có thể dài hơn do HTML template)
- **Khuyến nghị**: 100-200 dòng
- Nếu vượt → tách helper functions hoặc extract service logic

### 2.2. Đặt tên file
```
# Pages: kebab-case
dashboard.js, pawn.js, unsecured-loan.js, quick-payment.js

# Components: kebab-case
data-table.js, stat-card.js, status-badge.js, sidebar-menu.js

# Services: kebab-case + .service suffix
contract.service.js, customer.service.js, capital.service.js

# Utils: kebab-case
dom.js, format.js, toast.js

# API: kebab-case
http.js, dynamic-data.js

# Stores: kebab-case
state.js

# Config: kebab-case
config.js
```

### 2.3. Cấu trúc 1 page file
```js
/**
 * Mô tả ngắn về trang này
 */

// 1. Imports
import { getContracts } from '../services/contract.service.js';
import { renderDataTable } from '../components/data-table.js';

// 2. Biến cục bộ (state)
let state = { data: [], page: 1, search: '' };
let cleanup = [];

// 3. Hàm render chính
export async function render(container) {
  container.innerHTML = `<div>...</div>`;
  await loadData();
  bindEvents();
}

// 4. Hàm destroy (cleanup)
export function destroy() {
  cleanup.forEach(fn => fn());
  cleanup = [];
}

// 5. Hàm nội bộ (loadData, bindEvents, renderTable, ...)
```

### 2.4. Cấu trúc 1 service file
```js
/**
 * Service xử lý CRUD cho module X
 */

import { getRows, addRow, editRow, deleteRow } from '../api/dynamic-data.js';
import { TABLES } from '../config.js';

export async function getItems(filter) {
  const condition = buildCondition(filter);
  return getRows(TABLES.ITEM, { condition, orderBy: 'CREATED_DATE DESC' });
}

export async function createItem(data) {
  return addRow(TABLES.ITEM, data);
}
// ...
```

### 2.5. Cấu trúc 1 component file
```js
/**
 * Component render X — trả về HTML string
 */

export function renderComponent(params) {
  return `<div class="...">...</div>`;
}
```

---

## 3. Quy tắc Đặt tên

### 3.1. Biến và hàm: camelCase (tiếng Anh)
```js
const contractList = [];
const totalAmount = 0;
function calculateInterest() { }
function handleSubmit() { }
```

### 3.2. Hằng số export: UPPER_SNAKE_CASE
```js
export const DB_LINK = 'YOUR_LINK_CODE';
export const BASE_URL = 'https://trade.homeos.vn';
export const TABLES = { CONTRACT: 'CD_CONTRACT' };
```

### 3.3. Tên cột DB: UPPER_SNAKE_CASE
```js
// Dùng trực tiếp tên cột DB, KHÔNG map sang camelCase
row.PR_KEY
row.CUSTOMER_NAME
row.LOAN_AMOUNT
row.INTEREST_RATE
row.STATUS
row.VERSION
```

### 3.4. CSS class: Tailwind utility classes
```html
<div class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
```

---

## 4. Quy tắc Comment

### 4.1. Comment bắt buộc
- **Đầu mỗi file**: 1-2 dòng mô tả mục đích file
- **Hàm phức tạp**: Mô tả input/output nếu không tự giải thích
- **Logic nghiệp vụ**: Giải thích TẠI SAO, không giải thích CÁI GÌ

### 4.2. Ngôn ngữ comment
- **Tiếng Việt**: Cho comment nghiệp vụ, mô tả file
- **Tiếng Anh**: Cho comment kỹ thuật, TODO, FIXME

```js
/**
 * Tính lãi hợp đồng cầm đồ
 * Lãi tính theo ngày thực tế (không tính ngày tạo)
 */
function calculateInterest(amount, rate, days) {
  // TODO: Add compound interest option
  return amount * rate * (days - 1) / 30;
}
```

### 4.3. Không comment
- Code tự giải thích (biến tên rõ ràng)
- Comment thừa: `// Tăng i lên 1` cho `i++`
- Code bị comment out (xóa đi, dùng git nếu cần xem lại)

---

## 5. Quy tắc Import

### Thứ tự import
```js
// 1. API layer
import { getRows, addRow } from '../api/dynamic-data.js';

// 2. Config
import { TABLES, STATUS_LABELS } from '../config.js';

// 3. Components
import { renderDataTable } from '../components/data-table.js';
import { openModal, closeModal } from '../components/modal.js';

// 4. Utils
import { formatCurrency, formatDate } from '../utils/format.js';
import { delegate, debounce } from '../utils/dom.js';

// 5. Services (nếu page import service)
import { getContracts } from '../services/contract.service.js';
```

### Luôn dùng đuôi `.js` trong import
```js
// ĐÚNG
import { getRows } from '../api/dynamic-data.js';

// SAI (browser không resolve được)
import { getRows } from '../api/dynamic-data';
```

---

## 6. Quy tắc Component

### 6.1. Component = hàm trả về HTML string
```js
// ĐÚNG — trả về HTML string, không có side effect
export function renderStatCard({ title, value, icon }) {
  return `<div class="bg-white rounded-xl p-4">
    <span>${title}</span>
    <strong>${value}</strong>
  </div>`;
}
```

### 6.2. Event binding tách riêng
```js
// Render HTML trước, bind events sau
container.innerHTML = renderDataTable(columns, data);
// Bind events bằng delegate hoặc addEventListener
delegate(container, 'click', '.btn-edit', handleEdit);
```

### 6.3. Dùng delegate cho dynamic DOM
```js
import { delegate } from '../utils/dom.js';

// Thay vì addEventListener cho từng button (sẽ mất khi re-render)
delegate(document.getElementById('table-area'), 'click', '[data-action="edit"]', (e) => {
  const id = e.target.closest('[data-id]').dataset.id;
  openEditModal(id);
});
```

---

## 7. Quy tắc Styling (TailwindCSS CDN)

### 7.1. Dùng Tailwind classes trực tiếp trong template literal
```js
return `<button class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
  Lưu
</button>`;
```

### 7.2. Conditional classes dùng ternary
```js
const activeClass = isActive ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700';
return `<button class="px-3 py-1 rounded ${activeClass}">${label}</button>`;
```

### 7.3. Màu sắc chính (theo MorMan theme)
```
Primary:   teal/green (#0d6e6e / teal-700)
Secondary: gray
Danger:    red
Warning:   amber/yellow
Success:   green
```

---

## 8. Quy tắc Git

### Commit message format
```
<type>(<scope>): <description>

type: feat | fix | refactor | style | docs | chore
scope: dashboard | pawn | loan | installment | capital | common | ...
```

### Ví dụ
```
feat(pawn): thêm chức năng tạo hợp đồng cầm đồ
fix(dashboard): sửa lỗi tính tổng lãi dự kiến
refactor(common): tối ưu renderDataTable
```

---

## 9. Anti-patterns (KHÔNG được làm)

1. **KHÔNG** tạo file `utils/helpers.js` chứa nhiều function không liên quan
2. **KHÔNG** gọi fetch() trực tiếp trong page → gọi qua service
3. **KHÔNG** sửa shared component để phục vụ 1 module → thêm option/param
4. **KHÔNG** dùng `var` → dùng `let` hoặc `const`
5. **KHÔNG** map UPPER_SNAKE_CASE sang camelCase → dùng trực tiếp tên cột DB
6. **KHÔNG** hardcode URL → dùng config.js
7. **KHÔNG** quên cleanup event listeners trong `destroy()`
8. **KHÔNG** dùng `innerHTML +=` → gán `innerHTML` toàn bộ hoặc dùng `insertAdjacentHTML`
9. **KHÔNG** quên gửi VERSION khi gọi EDIT/DELETE API
10. **KHÔNG** bỏ đuôi `.js` trong import path (browser cần đuôi file)
