# CamDoHomeOS - Database Design (MSSQL)

## Tổng quan

Database cho hệ thống quản lý cầm đồ CamDoHomeOS, thiết kế trên MSSQL Server 2019+.

## Sơ đồ quan hệ (ER Diagram)

```
┌──────────────┐
│  SYS_STORE   │ ←─── Cửa hàng / Chi nhánh
│──────────────│
│ PR_KEY (PK)  │
│ STORE_CODE   │
│ STORE_NAME   │
└──────┬───────┘
       │ 1
       │
       │ N
┌──────┴───────┐       ┌───────────────┐
│  SYS_USER    │       │  SYS_SETTING  │
│──────────────│       │───────────────│
│ PR_KEY (PK)  │       │ PR_KEY (PK)   │
│ USERNAME     │       │ STORE_ID (FK) │→ SYS_STORE
│ ROLE         │       │ SETTING_KEY   │
│ STORE_ID(FK) │→      │ SETTING_VALUE │
└──────────────┘       └───────────────┘


┌────────────────┐
│  DM_CUSTOMER   │ ←─── Khách hàng
│────────────────│
│ PR_KEY (PK)    │
│ FULL_NAME      │
│ PHONE          │
│ ID_NUMBER      │
│ STORE_ID (FK)  │→ SYS_STORE
└───────┬────────┘
        │ 1
        │
        │ N
┌───────┴────────┐        ┌────────────────┐       ┌──────────────────┐
│  CD_CONTRACT   │───1:N──│  CD_PAYMENT    │       │  CD_TRANSACTION  │
│────────────────│        │────────────────│       │──────────────────│
│ PR_KEY (PK)    │        │ PR_KEY (PK)    │       │ PR_KEY (PK)      │
│ CONTRACT_CODE  │        │ PAYMENT_CODE   │       │ TRANSACTION_CODE │
│ CONTRACT_TYPE  │        │ CONTRACT_ID(FK)│→      │ TYPE             │
│ CUSTOMER_ID(FK)│→       │ CUSTOMER_ID(FK)│→      │ CONTRACT_ID(FK)  │→ CD_CONTRACT
│ LOAN_AMOUNT    │        │ AMOUNT         │       │ CAPITAL_ID(FK)   │→ CD_CAPITAL
│ PAID_AMOUNT    │        │ PAYMENT_TYPE   │       │ CUSTOMER_ID(FK)  │→ DM_CUSTOMER
│ STATUS         │        │ PAYMENT_DATE   │       │ AMOUNT           │
│ VERSION        │        │ VERSION        │       │ TRANSACTION_DATE │
└───────┬────────┘        └────────────────┘       └──────────────────┘
        │ 1
        │
        │ N
┌───────┴────────┐
│   CD_ASSET     │───────→ CD_TRADE (qua ASSET_ID FK)
│────────────────│
│ PR_KEY (PK)    │
│ ASSET_CODE     │
│ CONTRACT_ID(FK)│→ CD_CONTRACT
│ CUSTOMER_ID(FK)│→ DM_CUSTOMER
│ STATUS         │
│ SOLD_PRICE     │
└────────────────┘


┌────────────────┐       ┌─────────────────────┐
│  CD_CAPITAL    │──1:N──│  CD_CAPITAL_PAYMENT  │
│────────────────│       │─────────────────────│
│ PR_KEY (PK)    │       │ PR_KEY (PK)          │
│ CODE           │       │ CAPITAL_ID (FK)      │→ CD_CAPITAL
│ INVESTOR_NAME  │       │ AMOUNT               │
│ AMOUNT         │       │ PAYMENT_TYPE         │
│ STATUS         │       │ PAYMENT_DATE         │
│ VERSION        │       └─────────────────────┘
└────────────────┘


┌────────────────┐
│   CD_TRADE     │ ←─── Mua bán
│────────────────│
│ PR_KEY (PK)    │
│ TRADE_CODE     │
│ TRADE_TYPE     │  buy | sell
│ ASSET_ID (FK)  │→ CD_ASSET
│ CONTRACT_ID(FK)│→ CD_CONTRACT
│ TOTAL_AMOUNT   │
└────────────────┘
```

## Danh sách bảng

| # | Bảng | Mô tả | Pessimistic Lock |
|---|------|--------|:---:|
| 1 | SYS_STORE | Cửa hàng / Chi nhánh | |
| 2 | SYS_USER | Người dùng / Nhân viên | |
| 3 | SYS_SETTING | Cấu hình hệ thống | |
| 4 | DM_CUSTOMER | Khách hàng | |
| 5 | CD_CONTRACT | Hợp đồng (cầm đồ, tín chấp, trả góp) | ✓ |
| 6 | CD_PAYMENT | Lịch sử thanh toán | ✓ |
| 7 | CD_CAPITAL | Huy động vốn | ✓ |
| 8 | CD_CAPITAL_PAYMENT | Lịch sử trả tiền cho chủ vốn | ✓ |
| 9 | CD_TRANSACTION | Thu chi | |
| 10 | CD_ASSET | Tài sản | |
| 11 | CD_TRADE | Mua bán | |

## Thứ tự chạy scripts

```bash
1. 001_create_database.sql    # Tạo database
2. 002_create_tables.sql      # Tạo bảng + constraints
3. 003_create_indexes.sql     # Tạo indexes
4. 004_seed_data.sql          # Dữ liệu mẫu (dev/test only)
5. 005_stored_procedures.sql  # Stored procedures
```

## Quy ước chung

| Quy ước | Mô tả |
|---------|--------|
| Tên bảng/cột | UPPER_SNAKE_CASE |
| Primary key | PR_KEY (BIGINT IDENTITY) |
| Soft delete | IS_ACTIVE (BIT, 1=active, 0=deleted) |
| Optimistic locking | VERSION (INT, tăng 1 mỗi lần update) |
| Audit columns | CREATED_DATE, CREATED_BY, LAST_MODIFIED, MODIFIED_BY |
| Timestamp | DATETIME2(3) — millisecond precision |
| Tiền VND | DECIMAL(18,0) — không có phần thập phân |
| Lãi suất | DECIMAL(8,4) — 4 chữ số thập phân |
| Chuỗi tiếng Việt | NVARCHAR |
| Code tự sinh | Prefix + 2 số năm + 4 số tuần tự (VD: CD260001) |

## Stored Procedures

| SP | Mô tả |
|----|--------|
| SP_GENERATE_CODE | Sinh mã tự động (contract, payment, transaction...) |
| SP_MAKE_PAYMENT | Thu tiền hợp đồng (pessimistic + optimistic lock) |
| SP_SETTLE_CONTRACT | Tất toán hợp đồng |
| SP_EXTEND_CONTRACT | Gia hạn hợp đồng |
| SP_LIQUIDATE_CONTRACT | Thanh lý tài sản (chỉ cầm đồ) |
| SP_DASHBOARD_SUMMARY | Tổng hợp dashboard |
| SP_UPDATE_OVERDUE_CONTRACTS | Cập nhật HĐ quá hạn (chạy daily) |

## Locking Strategy

- **Optimistic locking**: Mọi bảng đều có cột VERSION. Client gửi version hiện tại khi UPDATE, server kiểm tra trước khi ghi.
- **Pessimistic locking**: Các bảng tài chính (CD_CONTRACT, CD_PAYMENT, CD_CAPITAL) sử dụng `WITH (UPDLOCK, ROWLOCK)` trong stored procedures để tránh race condition.

## Tương thích HomeOS DynamicData

Nếu triển khai trên HomeOS Platform:
- PR_KEY sẽ do SYS_KEY quản lý (kiểu MONEY)
- Sử dụng DynamicData API thay vì gọi SQL trực tiếp
- Frontend chuyển `VITE_BACKEND_MODE=dynamicdata`
