# CamDoHomeOS - Pawnshop Management System

## Project Overview
Phần mềm quản lý cầm đồ (Pawnshop Management System).
Tham khảo từ phần mềm MorMan - ảnh trong folder `documents/`.

## Tech Stack

### Frontend (Vanilla JS - SPA)
- **Vanilla HTML + CSS + JavaScript** (ES Modules, không framework)
- **TailwindCSS CDN** (play.tailwindcss.com CDN)
- **Chart.js 4** CDN — biểu đồ dashboard
- **SweetAlert2** CDN — toast & confirm dialog
- **Lucide Icons** CDN — icon SVG
- **Hash-based SPA routing** (`#/pawn`, `#/customers`, ...)
- **Pub/sub state management** (thay Zustand)

### Backend (HomeOS DynamicData)
- **Không có backend riêng** — gọi thẳng DynamicData API từ frontend
- API contract: xem `documents/ref/dynamicdata.md`
- CRUD qua `/api/data/{tableName}?linkCode={DB_LINK}` với `operation: ADD|EDIT|DELETE`
- SQL qua `/api/database-links/{DB_LINK}/query`
- JWT token từ HomeOS localStorage (không có trang login riêng)

## Architecture Principles
- **SOLID S**: Mỗi file/module chỉ phục vụ 1 mục đích duy nhất
- **SOLID O**: Mở rộng qua composition, không sửa code hiện có
- **File ngắn**: Nếu file > 150 dòng, xem xét tách. Code lặp > 2 lần → extract
- **Comments**: Mỗi file có comment tối thiểu mô tả mục đích
- **Tiếng Việt**: Comment bằng tiếng Việt. Code (biến, hàm) bằng tiếng Anh
- **UPPER_SNAKE_CASE**: Frontend dùng trực tiếp tên cột DB (PR_KEY, CUSTOMER_NAME, LOAN_AMOUNT...)

## Chạy Project
```bash
# Dùng HTTP server bất kỳ (không cần build)
npx serve .
# hoặc
python -m http.server 3000

# Mở http://localhost:3000
# JWT token được HomeOS cung cấp tự động qua localStorage
```

## API Endpoints

### DynamicData CRUD
```
GET  /api/data/{tableName}?linkCode={DB_LINK}&condition=...&top=...&orderBy=...
POST /api/data/{tableName}?linkCode={DB_LINK}
     body: { operation: 'ADD'|'EDIT'|'DELETE', data: {...} }
```

### DynamicData SQL
```
POST /api/database-links/{DB_LINK}/query
     body: { query: 'SELECT ...', confirmDangerous: true }
```

### Auth
```
JWT token từ localStorage — tự động inject bởi HomeOS platform
Không có endpoint login riêng
```

## Bảng dữ liệu
| Bảng | Mô tả | Cột khoá |
|------|--------|----------|
| CD_CUSTOMER | Khách hàng | PR_KEY |
| CD_CONTRACT | Hợp đồng (cầm đồ, tín chấp, trả góp) | PR_KEY |
| CD_PAYMENT | Lịch sử thanh toán | PR_KEY |
| CD_CAPITAL | Huy động vốn | PR_KEY |
| CD_TRANSACTION | Thu chi | PR_KEY |
| CD_ASSET | Tài sản | PR_KEY |

## Field Naming Convention
- Frontend dùng **UPPER_SNAKE_CASE** trực tiếp từ DB (không có mapper layer)
- Ví dụ: `row.PR_KEY`, `row.CUSTOMER_NAME`, `row.LOAN_AMOUNT`, `row.STATUS`
- Optimistic locking: gửi kèm `VERSION` trong mỗi EDIT/DELETE

## Documentation
- `documents/BUSINESS_REQUIREMENTS.md` - Yêu cầu nghiệp vụ
- `documents/TECHNICAL_ARCHITECTURE.md` - Kiến trúc kỹ thuật
- `documents/CODING_CONVENTIONS.md` - Quy tắc viết code
- `documents/MODULE_GUIDE.md` - Phân chia module & cấu trúc file
- `documents/ref/dynamicdata.md` - API contract DynamicData (HomeOS)

## Key Folder Structure
```
CamDoHomeOS/
├── index.html                # SPA entry point (CDN scripts)
├── css/
│   └── app.css               # Custom CSS (scrollbar, animations)
├── js/
│   ├── app.js                # Router + layout khởi tạo
│   ├── config.js             # DB_LINK, BASE_URL, TABLES, STATUS_LABELS
│   ├── api/
│   │   ├── http.js           # fetch wrapper + JWT header + extractRows
│   │   └── dynamic-data.js   # getRows, addRow, editRow, deleteRow, sqlExec
│   ├── utils/
│   │   ├── dom.js            # $, $$, on, delegate, debounce, createElement
│   │   ├── format.js         # formatCurrency, formatDate, formatPercent
│   │   └── toast.js          # Swal wrapper: showToast, confirmDelete
│   ├── stores/
│   │   └── state.js          # createStore (pub/sub), authStore, uiStore
│   ├── components/
│   │   ├── layout.js         # Sidebar + Header shell
│   │   ├── sidebar-menu.js   # Menu config (routes, icons, badges)
│   │   ├── data-table.js     # renderDataTable(columns, data, opts)
│   │   ├── pagination.js     # renderPagination(page, totalPages)
│   │   ├── modal.js          # openModal, closeModal
│   │   ├── tabs.js           # renderTabs(tabs, activeKey)
│   │   ├── search-input.js   # renderSearchInput(value, placeholder)
│   │   ├── stat-card.js      # renderStatCard({title, value, ...})
│   │   └── status-badge.js   # renderStatusBadge, renderTypeBadge
│   ├── services/
│   │   ├── contract.service.js    # Contract CRUD + payment + settlement
│   │   ├── customer.service.js    # Customer CRUD
│   │   ├── capital.service.js     # Capital CRUD + interest + settle
│   │   ├── transaction.service.js # Transaction CRUD + summary
│   │   └── asset.service.js       # Asset CRUD
│   └── pages/
│       ├── dashboard.js      # Dashboard (stats, tasks, charts)
│       ├── pawn.js           # Cầm đồ CRUD
│       ├── unsecured-loan.js # Tín chấp CRUD
│       ├── installment.js    # Trả góp CRUD
│       ├── customers.js      # Khách hàng CRUD
│       ├── receivables.js    # Nợ phải thu
│       ├── quick-payment.js  # Đóng tiền nhanh
│       ├── capital.js        # Huy động vốn CRUD
│       ├── finance.js        # Thu chi
│       ├── assets.js         # Tài sản CRUD
│       ├── trade.js          # Mua bán (placeholder)
│       ├── employees.js      # Nhân viên (placeholder)
│       ├── reports.js        # Báo cáo (placeholder)
│       └── settings.js       # Cài đặt (placeholder)
└── documents/                # Tài liệu + ảnh tham khảo
```

## Page Lifecycle Pattern
```js
// Mỗi page module export render() và destroy()
let cleanup = [];

export async function render(container) {
  // 1. Render HTML skeleton
  container.innerHTML = `<div>...</div>`;
  // 2. Load data từ DynamicData API
  const data = await contractService.getContracts(filter);
  // 3. Update DOM
  document.getElementById('table-area').innerHTML = renderDataTable(columns, data);
  // 4. Bind events
  const handler = (e) => { ... };
  document.getElementById('btn').addEventListener('click', handler);
  cleanup.push(() => document.getElementById('btn')?.removeEventListener('click', handler));
}

export function destroy() {
  cleanup.forEach(fn => fn());
  cleanup = [];
}
```

## Working Conventions
- Mỗi session chỉ làm việc trên 1 module tại 1 thời điểm
- Không sửa file `components/` chung nếu không cần thiết - chỉ extend
- EDIT API luôn gửi kèm VERSION để optimistic locking
- Commit format: `feat(module): mô tả` hoặc `fix(module): mô tả`
- Dùng `delegate()` cho event binding trên dynamic DOM
- `destroy()` phải cleanup tất cả event listeners
