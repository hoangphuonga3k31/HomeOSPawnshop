# Hướng dẫn sử dụng DynamicData API — HomeOS Platform

**Dự án:** GDC DEMO HCNS  
**Ngày tạo:** 27/04/2026  
**Base URL:** `https://trade.homeos.vn`

---

## Mục lục

1. [Tổng quan kiến trúc](#1-tổng-quan-kiến-trúc)
2. [Xác thực (Authentication)](#2-xác-thực-authentication)
3. [API CSDL chính (Local)](#3-api-csdl-chính-local)
4. [API CSDL vệ tinh (Database Links)](#4-api-csdl-vệ-tinh-database-links)
5. [Truy vấn SQL trực tiếp](#5-truy-vấn-sql-trực-tiếp)
6. [CRUD Operations](#6-crud-operations)
7. [Xử lý Response](#7-xử-lý-response)
8. [Quản lý ID (PR_KEY / Custom ID)](#8-quản-lý-id)
9. [Patterns thường dùng trong dự án](#9-patterns-thường-dùng)
10. [Xử lý lỗi](#10-xử-lý-lỗi)

---

## 1. Tổng quan kiến trúc

HomeOS Platform cung cấp 2 cách truy cập dữ liệu:

| Phương thức | Endpoint | Dùng khi |
|-------------|----------|----------|
| **DynamicData API** | `/api/data/{tableName}` | CRUD đơn giản, CSDL chính hoặc vệ tinh |
| **Database Link Query** | `/api/database-links/{linkCode}/query` | SQL phức tạp, JOIN, aggregate, CSDL vệ tinh |

### Sơ đồ luồng dữ liệu

```
Browser (JS)
    │
    ├─── GET /api/data/DM_PRODUCT                    → CSDL chính (HOMEOS_CENTRAL)
    ├─── GET /api/data/DM_CANDIDATE?linkCode=GDC-HRM → CSDL vệ tinh (GDC_HRM)
    └─── POST /api/database-links/GDC-HRM/query      → SQL trực tiếp lên CSDL vệ tinh
```

---

## 2. Xác thực (Authentication)

Mọi API đều yêu cầu JWT token trong header `Authorization`:

```javascript
function getHeaders() {
    const token = localStorage.getItem('jwt_token');
    return {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };
}
```

> **Lưu ý:** Token được lưu tự động khi user đăng nhập HomeOS. Không cần xử lý login/refresh trong MiniApp.

---

## 3. API CSDL chính (Local)

Dùng cho các bảng nằm trên CSDL chính `HOMEOS_CENTRAL`.

### 3.1. Lấy danh sách (GET)

```
GET /api/data/{tableName}
GET /api/data/{tableName}?condition={điều_kiện}&top={số_dòng}&orderBy={cột_sắp_xếp}
```

**Ví dụ:**

```javascript
// Lấy tất cả sản phẩm đang hoạt động, sắp xếp mới nhất
const url = '/api/data/DM_PRODUCT?condition=IS_ACTIVE=1&top=200&orderBy=CREATED_DATE DESC';
const res = await fetch(url, { headers: getHeaders() });
const result = await res.json();

// Response format cho CSDL chính:
// { metadata: {...}, data: [...], columns: [...] }
const rows = result.data || [];
```

**Tham số query:**

| Param | Mô tả | Ví dụ |
|-------|--------|-------|
| `condition` | Điều kiện WHERE (SQL syntax) | `IS_ACTIVE=1 AND STATUS='Dang tuyen'` |
| `top` | Giới hạn số dòng trả về | `200` |
| `orderBy` | Sắp xếp | `CREATED_DATE DESC` |

### 3.2. Thêm mới (POST — operation ADD)

```javascript
await fetch('/api/data/DM_PRODUCT', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
        operation: 'ADD',
        data: {
            PRODUCT_NAME: 'Sản phẩm mới',
            PRODUCT_CODE: 'SP001',
            UNIT_PRICE: 150000,
            IS_ACTIVE: 1,
            CREATED_DATE: new Date().toISOString(),
            CREATED_BY: getCurrentUserId()
            // PR_KEY tự sinh từ SYS_KEY
        }
    })
});
```

### 3.3. Cập nhật (POST — operation EDIT)

```javascript
await fetch('/api/data/DM_PRODUCT', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
        operation: 'EDIT',
        data: {
            PR_KEY: 123,  // BẮT BUỘC: khóa chính
            PRODUCT_NAME: 'Tên mới',
            LAST_MODIFIED: new Date().toISOString(),
            MODIFIED_BY: getCurrentUserId()
        }
    })
});
```

### 3.4. Xóa mềm (Soft Delete)

```javascript
// KHÔNG dùng operation DELETE — dùng EDIT để set IS_ACTIVE = 0
await fetch('/api/data/DM_PRODUCT', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
        operation: 'EDIT',
        data: { PR_KEY: 123, IS_ACTIVE: 0 }
    })
});
```

---

## 4. API CSDL vệ tinh (Database Links)

Dùng cho các bảng nằm trên CSDL khác, được liên kết qua Database Link.

### 4.1. Xem danh sách Database Links

```
GET /api/database-links/my    → Các link mà user có quyền truy cập
```

### 4.2. DynamicData API với linkCode

Thêm `?linkCode=` vào mọi request:

```javascript
const DB_LINK = 'GDC-HRM';

// GET — lấy danh sách
const url = `/api/data/DM_CANDIDATE?linkCode=${DB_LINK}&condition=IS_ACTIVE=1&top=500&orderBy=CREATED_DATE DESC`;
const res = await fetch(url, { headers: getHeaders() });
const result = await res.json();

// Response có thể là:
// - Array trực tiếp: [row1, row2, ...]
// - Object có data: { data: [row1, row2, ...] }
// - Object có key bất kỳ chứa array
```

**Trích xuất rows an toàn:**

```javascript
function extractRows(result) {
    if (Array.isArray(result)) return result;
    if (result.data && Array.isArray(result.data)) return result.data;
    // Fallback: tìm array đầu tiên trong response
    for (const key of Object.keys(result)) {
        if (Array.isArray(result[key]) && result[key].length > 0) {
            return result[key];
        }
    }
    return [];
}
```

### 4.3. POST với linkCode

```javascript
await fetch(`/api/data/DM_CANDIDATE?linkCode=GDC-HRM`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
        operation: 'ADD',
        data: { CANDIDATE_ID: 100, FULL_NAME: 'Nguyễn Văn A', ... }
    })
});
```

---

## 5. Truy vấn SQL trực tiếp

Khi cần JOIN, aggregate, hoặc SQL phức tạp, dùng Database Link Query API:

```
POST /api/database-links/{linkCode}/query
Body: { "query": "SELECT ...", "maxRows": 1000 }
```

### 5.1. Cấu hình trong JavaScript

```javascript
const DB_LINK = 'GDC-HRM';
const SQL_API = '/api/database-links/' + DB_LINK + '/query';
```

### 5.2. Hàm sqlExec (dùng trong dự án)

```javascript
async function sqlExec(query, maxRows) {
    const body = { query, confirmDangerous: true };
    if (maxRows) body.maxRows = maxRows;

    const res = await fetch(SQL_API, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + (localStorage.getItem('jwt_token') || '')
        },
        body: JSON.stringify(body)
    });

    if (!res.ok) {
        const txt = await res.text().catch(() => '');
        throw new Error(txt || 'HTTP ' + res.status);
    }

    const result = await res.json();

    // Kiểm tra lỗi SQL trong response body
    if (result && result.success === false) {
        throw new Error(result.error || result.message || 'SQL execution failed');
    }
    if (result && typeof result.error === 'string' && result.error) {
        throw new Error(result.error);
    }

    return result;
}
```

### 5.3. Ví dụ truy vấn SQL

```javascript
// SELECT đơn giản
const result = await sqlExec("SELECT TOP 10 * FROM DM_CANDIDATE ORDER BY CREATED_DATE DESC");

// SELECT có điều kiện
const result = await sqlExec("SELECT * FROM DM_JOB_DESCRIPTION WHERE STATUS = N'Đang tuyển'");

// JOIN nhiều bảng
const result = await sqlExec(`
    SELECT c.FULL_NAME, j.POSITION, s.SHORTLIST_STATUS
    FROM DM_CANDIDATE c
    JOIN TR_CV_SCREENING s ON c.CANDIDATE_ID = s.CANDIDATE_ID
    JOIN DM_JOB_DESCRIPTION j ON s.JOB_ID = j.JOB_ID
    WHERE s.SHORTLIST_STATUS = N'Chờ duyệt'
`);

// INSERT
await sqlExec("INSERT INTO DM_CANDIDATE ([CANDIDATE_ID], [FULL_NAME]) VALUES (100, N'Nguyễn Văn A')");

// UPDATE
await sqlExec("UPDATE DM_CANDIDATE SET [FULL_NAME] = N'Nguyễn Văn B' WHERE [CANDIDATE_ID] = 100");

// DELETE (hard delete — cẩn thận)
await sqlExec("DELETE FROM DM_CANDIDATE WHERE [CANDIDATE_ID] = 100");
```

> **Quan trọng:** Luôn dùng `N'...'` cho chuỗi Unicode tiếng Việt.

---

## 6. CRUD Operations (Pattern dự án GDC-HCNS)

Dự án này dùng `sqlExec` (SQL trực tiếp) thay vì DynamicData API cho CRUD, vì CSDL vệ tinh không có SYS_OBJECTBASE metadata.

### 6.1. Cấu hình ID Map

```javascript
const ID_MAP = {
    'DM_JOB_DESCRIPTION': 'JOB_ID',
    'DM_CANDIDATE': 'CANDIDATE_ID',
    'TR_CV_SCREENING': 'SCREENING_ID',
    'TR_INTERVIEW': 'INTERVIEW_ID',
    'DM_RECRUITMENT_BATCH': 'BATCH_ID',
    // ... thêm bảng khác
};
```

### 6.2. Auto-generate ID

```javascript
async function getNextId(table, idCol) {
    const result = await sqlExec(
        `SELECT ISNULL(MAX([${idCol}]), 0) + 1 AS NEXT_ID FROM [${table}]`
    );
    const rows = Array.isArray(result) ? result : (result.data || []);
    return rows.length > 0 ? (rows[0].NEXT_ID || 1) : 1;
}
```

### 6.3. Hàm apiPost (ADD / EDIT / DELETE)

```javascript
async function apiPost(table, operation, data) {
    const idCol = ID_MAP[table] || 'ID';

    if (operation === 'ADD') {
        if (!data[idCol]) data[idCol] = await getNextId(table, idCol);
        if (!data.CREATED_DATE) data.CREATED_DATE = new Date().toISOString();
        const cols = Object.keys(data).map(k => `[${k}]`).join(', ');
        const vals = Object.values(data).map(v => sqlVal(v)).join(', ');
        return await sqlExec(`INSERT INTO [${table}] (${cols}) VALUES (${vals})`);
    }

    if (operation === 'EDIT') {
        const id = data[idCol];
        if (!id) throw new Error('Missing ID for EDIT: ' + idCol);
        const updates = {};
        Object.keys(data).forEach(k => { if (k !== idCol) updates[k] = data[k]; });
        updates.LAST_MODIFIED = new Date().toISOString();
        const sets = Object.entries(updates).map(([k, v]) => `[${k}]=${sqlVal(v)}`).join(', ');
        return await sqlExec(`UPDATE [${table}] SET ${sets} WHERE [${idCol}]=${sqlVal(id)}`);
    }

    if (operation === 'DELETE') {
        const id = data[idCol];
        return await sqlExec(`DELETE FROM [${table}] WHERE [${idCol}]=${sqlVal(id)}`);
    }
}
```

### 6.4. Hàm sqlVal (escape giá trị SQL)

```javascript
function sqlVal(v) {
    if (v === null || v === undefined || v === '') return 'NULL';
    if (typeof v === 'number' && !isNaN(v)) return String(v);
    if (typeof v === 'boolean') return v ? '1' : '0';
    return "N'" + String(v).replace(/'/g, "''") + "'";
}
```

---

## 7. Xử lý Response

### 7.1. Response từ CSDL chính (không có linkCode)

```json
{
    "metadata": {
        "tableName": "DM_PRODUCT",
        "totalRows": 150
    },
    "data": [
        { "PR_KEY": 1, "PRODUCT_NAME": "Sản phẩm A", ... },
        { "PR_KEY": 2, "PRODUCT_NAME": "Sản phẩm B", ... }
    ],
    "columns": [
        { "name": "PR_KEY", "type": "money" },
        { "name": "PRODUCT_NAME", "type": "nvarchar" }
    ]
}
```

### 7.2. Response từ CSDL vệ tinh (có linkCode)

Response có thể ở nhiều format khác nhau:

```javascript
// Format 1: Array trực tiếp
[{ "JOB_ID": 1, "POSITION": "Developer" }, ...]

// Format 2: Object có data
{ "success": true, "data": [{ "JOB_ID": 1, ... }] }

// Format 3: Object có key tùy ý
{ "rows": [{ "JOB_ID": 1, ... }] }
```

**Luôn dùng hàm extractRows để xử lý an toàn** (xem mục 4.2).

### 7.3. Response từ SQL Query

```json
{
    "data": [
        { "COLUMN_1": "value1", "COLUMN_2": 123 }
    ],
    "rowCount": 1
}
```

---

## 8. Quản lý ID

### 8.1. CSDL chính — PR_KEY qua SYS_KEY

- PR_KEY kiểu `MONEY` (DECIMAL(19,4))
- Tự động cấp phát qua SYS_KEY khi dùng DynamicData API
- Không cần set trong code

### 8.2. CSDL vệ tinh — Custom ID

- Tự quản lý ID bằng cách: `MAX(ID_COL) + 1`
- Khai báo cột ID cho mỗi bảng trong `ID_MAP`
- Hàm `getNextId()` tự động lấy ID tiếp theo

---

## 9. Patterns thường dùng trong dự án

### 9.1. Load dữ liệu và render bảng

```javascript
async function loadCandidates() {
    const rows = await apiGet('DM_CANDIDATE');
    State.candidates = rows;
    renderCandidateTable(rows);
}
```

### 9.2. Lưu form (thêm mới / cập nhật)

```javascript
async function saveCandidate(formData) {
    const isEdit = !!formData.CANDIDATE_ID;
    await apiPost('DM_CANDIDATE', isEdit ? 'EDIT' : 'ADD', formData);
    showToast(isEdit ? 'Cập nhật thành công' : 'Thêm mới thành công');
    await loadCandidates(); // Refresh danh sách
}
```

### 9.3. Xóa với xác nhận

```javascript
async function deleteCandidate(id) {
    const confirm = await Swal.fire({
        title: 'Xác nhận xóa?',
        text: 'Dữ liệu sẽ bị xóa vĩnh viễn',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Xóa',
        cancelButtonText: 'Hủy'
    });
    if (!confirm.isConfirmed) return;
    await apiPost('DM_CANDIDATE', 'DELETE', { CANDIDATE_ID: id });
    showToast('Đã xóa');
    await loadCandidates();
}
```

### 9.4. Lấy thông tin user hiện tại

```javascript
function getCurrentUserId() {
    try {
        const token = localStorage.getItem('jwt_token');
        if (!token) return 'SYSTEM';
        const payload = JSON.parse(atob(token.split('.')[1]));
        return payload.userId || payload.username || 'SYSTEM';
    } catch { return 'SYSTEM'; }
}
```

---

## 10. Xử lý lỗi

### 10.1. Lỗi HTTP

```javascript
if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(txt || 'HTTP ' + res.status);
}
```

### 10.2. Lỗi SQL trong response body

API có thể trả HTTP 200 nhưng body chứa lỗi SQL:

```javascript
const result = await res.json();

// Check 1: success === false
if (result.success === false) {
    throw new Error(result.error || result.message || 'SQL execution failed');
}

// Check 2: error field là string
if (typeof result.error === 'string' && result.error) {
    throw new Error(result.error);
}
```

### 10.3. Toast notification

```javascript
function showToast(msg, type = 'success') {
    // type: 'success', 'error', 'info'
    if (window.Swal) {
        Swal.fire({
            toast: true, position: 'top-end',
            icon: type, title: msg,
            timer: 2000, showConfirmButton: false
        });
    }
}
```


---

## So sánh: Khi nào dùng gì?

| Tình huống | Dùng | Ví dụ |
|------------|------|-------|
| CRUD đơn giản, CSDL chính | DynamicData API (`/api/data/`) | Thêm/sửa/xóa sản phẩm |
| CRUD đơn giản, CSDL vệ tinh | DynamicData API + `?linkCode=` | Lấy danh sách ứng viên |
| SQL phức tạp (JOIN, GROUP BY) | Database Link Query | Báo cáo, thống kê |
| Cần metadata bảng (cấu trúc form) | DynamicData API (CSDL chính) | Form tự sinh từ SYS_OBJECTBASE |
| Truy vấn cấu trúc bảng | Database Link Query + `sys.columns` | Khám phá schema |

---

## Lưu ý quan trọng

1. **Unicode:** Luôn dùng `N'...'` khi truyền chuỗi tiếng Việt trong SQL
2. **Escape:** Dùng `sqlVal()` để tránh SQL injection — replace `'` thành `''`
3. **ID tự sinh:** CSDL vệ tinh không có SYS_KEY, dùng `MAX(ID) + 1`
4. **Soft delete:** CSDL chính dùng `IS_ACTIVE = 0`, CSDL vệ tinh có thể dùng hard delete
5. **Token:** Luôn gửi JWT token, API sẽ trả 401 nếu thiếu
6. **CORS:** MiniApp chạy cùng domain `trade.homeos.vn`, không có vấn đề CORS
7. **Tên cột:** Luôn dùng `[TEN_COT]` (bracket) trong SQL để tránh lỗi reserved keyword
