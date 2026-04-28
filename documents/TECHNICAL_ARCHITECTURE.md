# Tài liệu Kiến trúc Kỹ thuật - CamDoHomeOS

## 1. Tech Stack

| Công nghệ | Phiên bản | Mục đích |
|-----------|-----------|----------|
| Vanilla JS | ES2020+ (ES Modules) | Logic + UI rendering |
| HTML5 | — | SPA entry point |
| TailwindCSS | CDN (play) | Styling |
| Chart.js | 4+ CDN | Biểu đồ dashboard |
| SweetAlert2 | CDN | Toast & confirm dialog |
| Lucide Icons | CDN | Icon SVG |
| Native fetch() | — | HTTP client |

---

## 2. Kiến trúc tổng quan

### 2.1. Frontend (SPA - Hash Routing)

```
┌─────────────────────────────────────────────────────┐
│                  Pages (Hash Routes)                 │
│  #/ | #/pawn | #/customers | #/capital | ...        │
├─────────────────────────────────────────────────────┤
│              Shared Components (HTML string)         │
│  DataTable | Modal | Tabs | Pagination | StatCard   │
├─────────────────────────────────────────────────────┤
│              Service Layer (DynamicData)             │
│  contract.service | customer.service | capital...    │
├─────────────────────────────────────────────────────┤
│              API Layer (fetch wrapper)               │
│  http.js (JWT, extractRows) | dynamic-data.js       │
├─────────────────────────────────────────────────────┤
│           State Management (Pub/Sub Store)           │
│  authStore | uiStore | workflowStore                │
├─────────────────────────────────────────────────────┤
│              Utils | Config                          │
│  dom.js | format.js | toast.js | config.js          │
└─────────────────────────────────────────────────────┘
```

### 2.2. Backend (HomeOS DynamicData API)

```
┌─────────────────────────────────────────────────────┐
│           HomeOS DynamicData Platform                │
│  https://trade.homeos.vn                            │
├─────────────────────────────────────────────────────┤
│            CRUD API (/api/data/{table})              │
│  GET (condition, top, orderBy)                      │
│  POST (operation: ADD | EDIT | DELETE)              │
├─────────────────────────────────────────────────────┤
│           SQL API (/api/database-links/query)        │
│  Truy vấn phức tạp (JOIN, aggregate)               │
├─────────────────────────────────────────────────────┤
│             Satellite Database (linkCode)            │
│  CD_CONTRACT | CD_PAYMENT | CD_CUSTOMER | ...       │
└─────────────────────────────────────────────────────┘
```

### 2.3. Luồng giao tiếp

```
Browser (SPA)
  → js/pages/*.js (render + events)
    → js/services/*.service.js (business logic)
      → js/api/dynamic-data.js (CRUD helpers)
        → js/api/http.js (fetch + JWT + extractRows)
          → HomeOS DynamicData API (HTTPS)
            → Satellite Database
```

Không có adapter pattern phức tạp — frontend gọi thẳng DynamicData API.

---

## 3. Cấu trúc thư mục chi tiết

```
CamDoHomeOS/
├── index.html                    # SPA entry (CDN: Tailwind, Chart.js, Swal, Lucide)
├── css/
│   └── app.css                   # Custom CSS (scrollbar, sidebar, modal animation)
│
├── js/
│   ├── app.js                    # Hash router, layout init, dynamic import
│   ├── config.js                 # DB_LINK, BASE_URL, TABLES, STATUS_LABELS, TYPE_LABELS
│   │
│   ├── api/                      # HTTP layer
│   │   ├── http.js               # getHeaders(), extractRows(), apiGet(), apiPost(), buildUrl()
│   │   └── dynamic-data.js       # getRows(), addRow(), editRow(), deleteRow(), sqlExec()
│   │
│   ├── utils/                    # Tiện ích thuần
│   │   ├── dom.js                # $(), $$(), on(), delegate(), debounce(), createElement()
│   │   ├── format.js             # formatCurrency(), formatDate(), formatPercent()
│   │   └── toast.js              # showToast(), confirmDelete(), confirmAction()
│   │
│   ├── stores/                   # State management
│   │   └── state.js              # createStore(), authStore, uiStore, workflowStore
│   │
│   ├── components/               # Shared UI components (trả về HTML string)
│   │   ├── layout.js             # renderLayout(), bindLayoutEvents(), refreshIcons()
│   │   ├── sidebar-menu.js       # MENU_GROUPS config (routes, icons, badges)
│   │   ├── data-table.js         # renderDataTable(columns, data, opts)
│   │   ├── pagination.js         # renderPagination(page, totalPages)
│   │   ├── modal.js              # openModal(), closeModal(), openModalWithFooter()
│   │   ├── tabs.js               # renderTabs(tabs, activeKey)
│   │   ├── search-input.js       # renderSearchInput(value, placeholder)
│   │   ├── stat-card.js          # renderStatCard({title, value, subtitle, ...})
│   │   └── status-badge.js       # renderStatusBadge(), renderTypeBadge()
│   │
│   ├── services/                 # Business logic layer
│   │   ├── contract.service.js   # getContracts, createContract, makePayment, settle, extend...
│   │   ├── customer.service.js   # getCustomers, createCustomer, searchCustomers...
│   │   ├── capital.service.js    # getCapitals, createCapital, payInterest, settle...
│   │   ├── transaction.service.js # getTransactions, getSummary, createTransaction...
│   │   └── asset.service.js      # getAssets, createAsset, updateAsset, deleteAsset
│   │
│   └── pages/                    # Page modules (render + destroy lifecycle)
│       ├── dashboard.js          # Dashboard (stats, tasks, Chart.js)
│       ├── pawn.js               # Cầm đồ CRUD + payment
│       ├── unsecured-loan.js     # Tín chấp CRUD + payment
│       ├── installment.js        # Trả góp CRUD + payment
│       ├── customers.js          # Khách hàng CRUD
│       ├── receivables.js        # Nợ phải thu
│       ├── quick-payment.js      # Đóng tiền nhanh
│       ├── capital.js            # Huy động vốn CRUD
│       ├── finance.js            # Thu chi
│       ├── assets.js             # Tài sản CRUD
│       ├── trade.js              # Mua bán (placeholder)
│       ├── employees.js          # Nhân viên (placeholder)
│       ├── reports.js            # Báo cáo (placeholder)
│       └── settings.js           # Cài đặt (placeholder)
│
└── documents/                    # Tài liệu
    ├── BUSINESS_REQUIREMENTS.md
    ├── TECHNICAL_ARCHITECTURE.md
    ├── CODING_CONVENTIONS.md
    ├── MODULE_GUIDE.md
    └── ref/
        └── dynamicdata.md        # API contract DynamicData
```

---

## 4. Luồng dữ liệu (Data Flow)

```
User Action → Page (event handler)
                ├── Service (business logic, orchestrate API calls)
                │     └── DynamicData API (CRUD / SQL)
                ├── Store (pub/sub state cho sidebar badge, etc.)
                └── DOM Update (innerHTML, classList, etc.)
```

### Nguyên tắc:
1. **Page** render HTML + bind events, gọi **service** để lấy/ghi dữ liệu
2. **Service** chứa business logic, gọi **dynamic-data.js** (không gọi fetch trực tiếp)
3. **API layer** chỉ gọi HTTP request (low-level)
4. **Store** chỉ lưu state cần chia sẻ giữa nhiều page (sidebar badge, user info)
5. **Component** chỉ render HTML string dựa trên tham số, không có state riêng

---

## 5. Quản lý State

### Local State (biến cục bộ trong page)
- Form input values
- Danh sách dữ liệu đang hiển thị
- Pagination state (page, search, filter)
- Loading state

### Pub/Sub Store (Global State)
- `authStore`: user info
- `uiStore`: sidebar collapsed/expanded
- `workflowStore`: receivable count (hiển thị badge trên sidebar)

### Không có Server State Cache
- Mỗi lần navigate vào page → fetch lại dữ liệu mới
- Không cache dữ liệu giữa các page

---

## 6. API Convention

### DynamicData CRUD
```
GET  /api/data/{tableName}?linkCode={DB_LINK}&condition={cond}&top={n}&orderBy={col}
POST /api/data/{tableName}?linkCode={DB_LINK}
     body: { operation: 'ADD', data: { COL1: 'val1', COL2: 'val2' } }
     body: { operation: 'EDIT', data: { PR_KEY: 'id', VERSION: n, COL1: 'new_val' } }
     body: { operation: 'DELETE', data: { PR_KEY: 'id', VERSION: n } }
```

### DynamicData SQL
```
POST /api/database-links/{DB_LINK}/query
     body: { query: "SELECT ...", confirmDangerous: true, maxRows: 1000 }
```

### Response Format
```js
// DynamicData trả về nhiều format, extractRows() xử lý tất cả:
// Format 1: Array trực tiếp
[{ PR_KEY: '1', ... }, ...]

// Format 2: Object có key "data"
{ data: [{ PR_KEY: '1', ... }, ...] }

// Format 3: Object có key bất kỳ chứa array
{ someKey: [{ PR_KEY: '1', ... }, ...] }
```

### Auth
```
JWT token lấy từ localStorage (key: 'jwt_token')
Tự động inject vào header: Authorization: Bearer {token}
Không có endpoint login — HomeOS platform quản lý authentication
```

---

## 7. Routing Structure

```
Hash-based SPA routing (window.location.hash)

#/                   → Dashboard
#/pawn               → Cầm đồ
#/unsecured-loan     → Tín chấp
#/installment        → Trả góp
#/customers          → Khách hàng
#/receivables        → Nợ phải thu
#/quick-payment      → Đóng tiền nhanh
#/capital            → Huy động vốn
#/finance            → Thu chi
#/assets             → Tài sản
#/trade              → Mua bán
#/employees          → Nhân viên
#/reports            → Báo cáo
#/settings           → Cài đặt
```

Router trong `app.js` lắng nghe `hashchange` event, dynamic import page module, gọi `render(container)` và `destroy()` khi chuyển trang.

---

## 8. Xử lý lỗi

```
API Call  → try/catch trong service → showToast('error', message)
Form      → Vanilla validation (required, min, max) → inline error
Auth      → JWT hết hạn → thông báo lỗi (HomeOS xử lý redirect)
```

---

## 9. Performance Considerations

- **Lazy loading**: Dynamic `import()` cho mỗi page (chỉ load khi navigate)
- **Debounce**: Search input debounce 300ms
- **Client-side pagination**: Dữ liệu fetch 1 lần, phân trang phía client
- **Event delegation**: `delegate()` helper cho dynamic DOM elements
- **No build step**: Không cần compile, load trực tiếp ES modules
