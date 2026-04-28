/**
 * CamDoHomeOS - Tạo bảng dữ liệu
 * MSSQL Server 2019+
 *
 * Quy ước:
 *   - Tên bảng/cột: UPPER_SNAKE_CASE
 *   - PR_KEY: Primary key (BIGINT IDENTITY)
 *   - VERSION: Optimistic locking
 *   - IS_ACTIVE: Soft delete (1 = active, 0 = deleted)
 *   - CREATED_DATE, CREATED_BY, LAST_MODIFIED, MODIFIED_BY: Audit columns
 *   - Chuỗi tiếng Việt: NVARCHAR
 *   - Tiền tệ (VND): DECIMAL(18,0) — đồng Việt Nam không có phần thập phân
 *   - Lãi suất: DECIMAL(8,4) — hỗ trợ đến 4 chữ số thập phân (VD: 3.5000%)
 */

USE [CamDoHomeOS];
GO

-- ============================================================
-- BẢNG 1: SYS_STORE — Thông tin cửa hàng (hỗ trợ đa chi nhánh)
-- ============================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'SYS_STORE')
BEGIN
    CREATE TABLE [SYS_STORE] (
        [PR_KEY]          BIGINT IDENTITY(1,1) NOT NULL,
        [STORE_CODE]      VARCHAR(20)    NOT NULL,               -- Mã cửa hàng (VD: CH01)
        [STORE_NAME]      NVARCHAR(200)  NOT NULL,               -- Tên cửa hàng
        [ADDRESS]         NVARCHAR(500)  NULL,                   -- Địa chỉ
        [PHONE]           VARCHAR(20)    NULL,                   -- Số điện thoại
        [EMAIL]           VARCHAR(100)   NULL,                   -- Email
        [TAX_CODE]        VARCHAR(20)    NULL,                   -- Mã số thuế
        [OWNER_NAME]      NVARCHAR(200)  NULL,                   -- Tên chủ cửa hàng
        [IS_ACTIVE]       BIT            NOT NULL DEFAULT 1,
        [VERSION]         INT            NOT NULL DEFAULT 1,
        [CREATED_DATE]    DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [CREATED_BY]      NVARCHAR(50)   NULL,
        [LAST_MODIFIED]   DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [MODIFIED_BY]     NVARCHAR(50)   NULL,

        CONSTRAINT [PK_SYS_STORE] PRIMARY KEY CLUSTERED ([PR_KEY]),
        CONSTRAINT [UQ_SYS_STORE_CODE] UNIQUE ([STORE_CODE])
    );
END
GO

-- ============================================================
-- BẢNG 2: SYS_USER — Người dùng / Nhân viên
-- ============================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'SYS_USER')
BEGIN
    CREATE TABLE [SYS_USER] (
        [PR_KEY]          BIGINT IDENTITY(1,1) NOT NULL,
        [USERNAME]        VARCHAR(50)    NOT NULL,               -- Tên đăng nhập
        [PASSWORD_HASH]   VARCHAR(255)   NOT NULL,               -- Mật khẩu (hashed, BCrypt/Argon2)
        [FULL_NAME]       NVARCHAR(200)  NOT NULL,               -- Họ tên
        [EMAIL]           VARCHAR(100)   NULL,                   -- Email
        [PHONE]           VARCHAR(20)    NULL,                   -- Số điện thoại
        [ROLE]            VARCHAR(20)    NOT NULL DEFAULT 'staff', -- admin | manager | staff
        [AVATAR]          NVARCHAR(500)  NULL,                   -- Đường dẫn avatar
        [STORE_ID]        BIGINT         NULL,                   -- FK → SYS_STORE (chi nhánh)
        [IS_ACTIVE]       BIT            NOT NULL DEFAULT 1,
        [VERSION]         INT            NOT NULL DEFAULT 1,
        [CREATED_DATE]    DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [CREATED_BY]      NVARCHAR(50)   NULL,
        [LAST_MODIFIED]   DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [MODIFIED_BY]     NVARCHAR(50)   NULL,

        CONSTRAINT [PK_SYS_USER] PRIMARY KEY CLUSTERED ([PR_KEY]),
        CONSTRAINT [UQ_SYS_USER_USERNAME] UNIQUE ([USERNAME]),
        CONSTRAINT [CK_SYS_USER_ROLE] CHECK ([ROLE] IN ('admin', 'manager', 'staff')),
        CONSTRAINT [FK_SYS_USER_STORE] FOREIGN KEY ([STORE_ID]) REFERENCES [SYS_STORE]([PR_KEY])
    );
END
GO

-- ============================================================
-- BẢNG 3: SYS_SETTING — Cấu hình hệ thống
-- ============================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'SYS_SETTING')
BEGIN
    CREATE TABLE [SYS_SETTING] (
        [PR_KEY]          BIGINT IDENTITY(1,1) NOT NULL,
        [STORE_ID]        BIGINT         NULL,                   -- NULL = cấu hình chung, có giá trị = cấu hình chi nhánh
        [SETTING_KEY]     VARCHAR(100)   NOT NULL,               -- VD: DEFAULT_PAWN_INTEREST_RATE
        [SETTING_VALUE]   NVARCHAR(500)  NOT NULL,               -- Giá trị
        [SETTING_TYPE]    VARCHAR(20)    NOT NULL DEFAULT 'string', -- string | number | boolean | json
        [DESCRIPTION]     NVARCHAR(500)  NULL,                   -- Mô tả
        [IS_ACTIVE]       BIT            NOT NULL DEFAULT 1,
        [VERSION]         INT            NOT NULL DEFAULT 1,
        [CREATED_DATE]    DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [CREATED_BY]      NVARCHAR(50)   NULL,
        [LAST_MODIFIED]   DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [MODIFIED_BY]     NVARCHAR(50)   NULL,

        CONSTRAINT [PK_SYS_SETTING] PRIMARY KEY CLUSTERED ([PR_KEY]),
        CONSTRAINT [FK_SYS_SETTING_STORE] FOREIGN KEY ([STORE_ID]) REFERENCES [SYS_STORE]([PR_KEY])
    );
END
GO

-- ============================================================
-- BẢNG 4: DM_CUSTOMER — Khách hàng
-- ============================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'DM_CUSTOMER')
BEGIN
    CREATE TABLE [DM_CUSTOMER] (
        [PR_KEY]          BIGINT IDENTITY(1,1) NOT NULL,
        [FULL_NAME]       NVARCHAR(200)  NOT NULL,               -- Họ tên
        [PHONE]           VARCHAR(20)    NOT NULL,               -- Số điện thoại
        [ID_NUMBER]       VARCHAR(20)    NULL,                   -- CCCD / CMND / Hộ chiếu
        [ADDRESS]         NVARCHAR(500)  NULL,                   -- Địa chỉ
        [DATE_OF_BIRTH]   DATE           NULL,                   -- Ngày sinh
        [GENDER]          VARCHAR(10)    NULL,                   -- male | female | other
        [ID_CARD_FRONT]   NVARCHAR(500)  NULL,                   -- Ảnh CCCD mặt trước (URL/path)
        [ID_CARD_BACK]    NVARCHAR(500)  NULL,                   -- Ảnh CCCD mặt sau (URL/path)
        [TOTAL_CONTRACTS] INT            NOT NULL DEFAULT 0,     -- Số hợp đồng (denormalized)
        [CREDIT_SCORE]    INT            NULL,                   -- Đánh giá uy tín (1-5)
        [NOTES]           NVARCHAR(1000) NULL,                   -- Ghi chú
        [STORE_ID]        BIGINT         NULL,                   -- FK → SYS_STORE
        [IS_ACTIVE]       BIT            NOT NULL DEFAULT 1,
        [VERSION]         INT            NOT NULL DEFAULT 1,
        [CREATED_DATE]    DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [CREATED_BY]      NVARCHAR(50)   NULL,
        [LAST_MODIFIED]   DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [MODIFIED_BY]     NVARCHAR(50)   NULL,

        CONSTRAINT [PK_DM_CUSTOMER] PRIMARY KEY CLUSTERED ([PR_KEY]),
        CONSTRAINT [CK_DM_CUSTOMER_GENDER] CHECK ([GENDER] IN ('male', 'female', 'other')),
        CONSTRAINT [CK_DM_CUSTOMER_CREDIT] CHECK ([CREDIT_SCORE] IS NULL OR ([CREDIT_SCORE] >= 1 AND [CREDIT_SCORE] <= 5)),
        CONSTRAINT [FK_DM_CUSTOMER_STORE] FOREIGN KEY ([STORE_ID]) REFERENCES [SYS_STORE]([PR_KEY])
    );
END
GO

-- ============================================================
-- BẢNG 5: CD_CONTRACT — Hợp đồng (cầm đồ / tín chấp / trả góp)
-- ============================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CD_CONTRACT')
BEGIN
    CREATE TABLE [CD_CONTRACT] (
        [PR_KEY]              BIGINT IDENTITY(1,1) NOT NULL,
        [CONTRACT_CODE]       VARCHAR(20)    NOT NULL,           -- Mã hợp đồng tự sinh (CD240001, TC240001, TG240001)
        [CONTRACT_TYPE]       VARCHAR(20)    NOT NULL,           -- pawn | unsecured_loan | installment
        [CUSTOMER_ID]         BIGINT         NOT NULL,           -- FK → DM_CUSTOMER
        [CUSTOMER_NAME]       NVARCHAR(200)  NOT NULL,           -- Tên KH (denormalized, hiển thị nhanh)
        [STATUS]              VARCHAR(20)    NOT NULL DEFAULT 'pending', -- pending | active | overdue | settled | liquidated

        -- Thông tin tài chính
        [LOAN_AMOUNT]         DECIMAL(18,0)  NOT NULL,           -- Số tiền cho vay (VND)
        [PAID_AMOUNT]         DECIMAL(18,0)  NOT NULL DEFAULT 0, -- Tổng tiền đã trả
        [INTEREST_RATE]       DECIMAL(8,4)   NOT NULL,           -- Lãi suất (% / ngày hoặc kỳ)
        [INTEREST_TO_DATE]    DECIMAL(18,0)  NOT NULL DEFAULT 0, -- Lãi tích lũy đến hiện tại

        -- Thời gian
        [START_DATE]          DATE           NOT NULL,           -- Ngày bắt đầu hợp đồng
        [DUE_DATE]            DATE           NULL,               -- Ngày đáo hạn
        [SETTLED_DATE]        DATE           NULL,               -- Ngày tất toán thực tế
        [LIQUIDATED_DATE]     DATE           NULL,               -- Ngày thanh lý

        -- Cầm đồ (pawn)
        [COLLATERAL]          NVARCHAR(500)  NULL,               -- Mô tả tài sản thế chấp
        [COLLATERAL_DESC]     NVARCHAR(2000) NULL,               -- Mô tả chi tiết tài sản

        -- Tín chấp (unsecured_loan)
        [GUARANTEE_TYPE]      NVARCHAR(200)  NULL,               -- Hình thức bảo đảm

        -- Trả góp (installment)
        [INSTALLMENT_AMOUNT]  DECIMAL(18,0)  NULL,               -- Số tiền mỗi kỳ
        [INSTALLMENT_PERIOD]  VARCHAR(10)    NULL,               -- daily | weekly | monthly
        [TOTAL_INSTALLMENTS]  INT            NULL,               -- Tổng số kỳ
        [PAID_INSTALLMENTS]   INT            NULL DEFAULT 0,     -- Số kỳ đã trả

        -- Ghi chú & Audit
        [NOTES]               NVARCHAR(2000) NULL,               -- Ghi chú
        [STORE_ID]            BIGINT         NULL,               -- FK → SYS_STORE
        [IS_ACTIVE]           BIT            NOT NULL DEFAULT 1,
        [VERSION]             INT            NOT NULL DEFAULT 1,
        [CREATED_DATE]        DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [CREATED_BY]          NVARCHAR(50)   NULL,
        [LAST_MODIFIED]       DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [MODIFIED_BY]         NVARCHAR(50)   NULL,

        CONSTRAINT [PK_CD_CONTRACT] PRIMARY KEY CLUSTERED ([PR_KEY]),
        CONSTRAINT [UQ_CD_CONTRACT_CODE] UNIQUE ([CONTRACT_CODE]),
        CONSTRAINT [CK_CD_CONTRACT_TYPE] CHECK ([CONTRACT_TYPE] IN ('pawn', 'unsecured_loan', 'installment')),
        CONSTRAINT [CK_CD_CONTRACT_STATUS] CHECK ([STATUS] IN ('pending', 'active', 'overdue', 'settled', 'liquidated')),
        CONSTRAINT [CK_CD_CONTRACT_LOAN] CHECK ([LOAN_AMOUNT] >= 0),
        CONSTRAINT [CK_CD_CONTRACT_PAID] CHECK ([PAID_AMOUNT] >= 0),
        CONSTRAINT [CK_CD_CONTRACT_RATE] CHECK ([INTEREST_RATE] >= 0),
        CONSTRAINT [CK_CD_CONTRACT_PERIOD] CHECK ([INSTALLMENT_PERIOD] IS NULL OR [INSTALLMENT_PERIOD] IN ('daily', 'weekly', 'monthly')),
        CONSTRAINT [CK_CD_CONTRACT_INST_CNT] CHECK ([TOTAL_INSTALLMENTS] IS NULL OR [TOTAL_INSTALLMENTS] >= 1),
        CONSTRAINT [FK_CD_CONTRACT_CUSTOMER] FOREIGN KEY ([CUSTOMER_ID]) REFERENCES [DM_CUSTOMER]([PR_KEY]),
        CONSTRAINT [FK_CD_CONTRACT_STORE] FOREIGN KEY ([STORE_ID]) REFERENCES [SYS_STORE]([PR_KEY])
    );
END
GO

-- ============================================================
-- BẢNG 6: CD_PAYMENT — Lịch sử thanh toán
-- ============================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CD_PAYMENT')
BEGIN
    CREATE TABLE [CD_PAYMENT] (
        [PR_KEY]           BIGINT IDENTITY(1,1) NOT NULL,
        [PAYMENT_CODE]     VARCHAR(20)    NOT NULL,              -- Mã thanh toán tự sinh (PT240001)
        [CONTRACT_ID]      BIGINT         NOT NULL,              -- FK → CD_CONTRACT
        [CONTRACT_CODE]    VARCHAR(20)    NOT NULL,              -- Mã hợp đồng (denormalized)
        [CUSTOMER_ID]      BIGINT         NOT NULL,              -- FK → DM_CUSTOMER
        [CUSTOMER_NAME]    NVARCHAR(200)  NOT NULL,              -- Tên KH (denormalized)

        -- Thông tin thanh toán
        [PAYMENT_TYPE]     VARCHAR(20)    NOT NULL,              -- interest | principal | both | settle | extend
        [AMOUNT]           DECIMAL(18,0)  NOT NULL,              -- Số tiền thanh toán
        [PRINCIPAL_AMOUNT] DECIMAL(18,0)  NOT NULL DEFAULT 0,    -- Phần gốc trong lần thanh toán
        [INTEREST_AMOUNT]  DECIMAL(18,0)  NOT NULL DEFAULT 0,    -- Phần lãi trong lần thanh toán
        [PAYMENT_DATE]     DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(), -- Thời điểm thanh toán
        [PAYMENT_METHOD]   VARCHAR(20)    NOT NULL DEFAULT 'cash', -- cash | transfer | other

        -- Số dư sau thanh toán (snapshot)
        [REMAINING_PRINCIPAL] DECIMAL(18,0) NULL,                -- Dư nợ gốc sau thanh toán
        [REMAINING_INTEREST]  DECIMAL(18,0) NULL,                -- Lãi còn lại sau thanh toán

        -- Ghi chú & Audit
        [NOTES]            NVARCHAR(1000) NULL,
        [RECEIVED_BY]      NVARCHAR(50)   NULL,                  -- Người thu tiền
        [STORE_ID]         BIGINT         NULL,
        [IS_ACTIVE]        BIT            NOT NULL DEFAULT 1,
        [VERSION]          INT            NOT NULL DEFAULT 1,
        [CREATED_DATE]     DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [CREATED_BY]       NVARCHAR(50)   NULL,
        [LAST_MODIFIED]    DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [MODIFIED_BY]      NVARCHAR(50)   NULL,

        CONSTRAINT [PK_CD_PAYMENT] PRIMARY KEY CLUSTERED ([PR_KEY]),
        CONSTRAINT [UQ_CD_PAYMENT_CODE] UNIQUE ([PAYMENT_CODE]),
        CONSTRAINT [CK_CD_PAYMENT_TYPE] CHECK ([PAYMENT_TYPE] IN ('interest', 'principal', 'both', 'settle', 'extend')),
        CONSTRAINT [CK_CD_PAYMENT_AMOUNT] CHECK ([AMOUNT] >= 0),
        CONSTRAINT [CK_CD_PAYMENT_METHOD] CHECK ([PAYMENT_METHOD] IN ('cash', 'transfer', 'other')),
        CONSTRAINT [FK_CD_PAYMENT_CONTRACT] FOREIGN KEY ([CONTRACT_ID]) REFERENCES [CD_CONTRACT]([PR_KEY]),
        CONSTRAINT [FK_CD_PAYMENT_CUSTOMER] FOREIGN KEY ([CUSTOMER_ID]) REFERENCES [DM_CUSTOMER]([PR_KEY]),
        CONSTRAINT [FK_CD_PAYMENT_STORE] FOREIGN KEY ([STORE_ID]) REFERENCES [SYS_STORE]([PR_KEY])
    );
END
GO

-- ============================================================
-- BẢNG 7: CD_CAPITAL — Huy động vốn
-- ============================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CD_CAPITAL')
BEGIN
    CREATE TABLE [CD_CAPITAL] (
        [PR_KEY]           BIGINT IDENTITY(1,1) NOT NULL,
        [CODE]             VARCHAR(20)    NOT NULL,              -- Mã huy động vốn (HDV240001)
        [INVESTOR_NAME]    NVARCHAR(200)  NOT NULL,              -- Tên chủ vốn / nhà đầu tư
        [INVESTOR_PHONE]   VARCHAR(20)    NULL,                  -- SĐT chủ vốn
        [INVESTOR_ID_NUMBER] VARCHAR(20)  NULL,                  -- CCCD chủ vốn

        -- Thông tin tài chính
        [AMOUNT]           DECIMAL(18,0)  NOT NULL,              -- Số tiền huy động
        [INTEREST_RATE]    DECIMAL(8,4)   NOT NULL,              -- Lãi suất (% / kỳ)
        [INTEREST_OWED]    DECIMAL(18,0)  NOT NULL DEFAULT 0,    -- Lãi phải trả tích lũy
        [PAID_AMOUNT]      DECIMAL(18,0)  NOT NULL DEFAULT 0,    -- Tổng đã trả (gốc + lãi)
        [STATUS]           VARCHAR(20)    NOT NULL DEFAULT 'active', -- active | settled

        -- Thời gian
        [BORROW_DATE]      DATE           NOT NULL,              -- Ngày vay
        [DUE_DATE]         DATE           NULL,                  -- Ngày đáo hạn

        -- Ghi chú & Audit
        [NOTES]            NVARCHAR(1000) NULL,
        [STORE_ID]         BIGINT         NULL,
        [IS_ACTIVE]        BIT            NOT NULL DEFAULT 1,
        [VERSION]          INT            NOT NULL DEFAULT 1,
        [CREATED_DATE]     DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [CREATED_BY]       NVARCHAR(50)   NULL,
        [LAST_MODIFIED]    DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [MODIFIED_BY]      NVARCHAR(50)   NULL,

        CONSTRAINT [PK_CD_CAPITAL] PRIMARY KEY CLUSTERED ([PR_KEY]),
        CONSTRAINT [UQ_CD_CAPITAL_CODE] UNIQUE ([CODE]),
        CONSTRAINT [CK_CD_CAPITAL_AMOUNT] CHECK ([AMOUNT] > 0),
        CONSTRAINT [CK_CD_CAPITAL_RATE] CHECK ([INTEREST_RATE] >= 0),
        CONSTRAINT [CK_CD_CAPITAL_STATUS] CHECK ([STATUS] IN ('active', 'settled')),
        CONSTRAINT [FK_CD_CAPITAL_STORE] FOREIGN KEY ([STORE_ID]) REFERENCES [SYS_STORE]([PR_KEY])
    );
END
GO

-- ============================================================
-- BẢNG 8: CD_CAPITAL_PAYMENT — Lịch sử trả tiền cho chủ vốn
-- ============================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CD_CAPITAL_PAYMENT')
BEGIN
    CREATE TABLE [CD_CAPITAL_PAYMENT] (
        [PR_KEY]           BIGINT IDENTITY(1,1) NOT NULL,
        [CAPITAL_ID]       BIGINT         NOT NULL,              -- FK → CD_CAPITAL
        [PAYMENT_TYPE]     VARCHAR(20)    NOT NULL,              -- interest | principal | both | settle
        [AMOUNT]           DECIMAL(18,0)  NOT NULL,              -- Số tiền trả
        [PRINCIPAL_AMOUNT] DECIMAL(18,0)  NOT NULL DEFAULT 0,    -- Phần gốc
        [INTEREST_AMOUNT]  DECIMAL(18,0)  NOT NULL DEFAULT 0,    -- Phần lãi
        [PAYMENT_DATE]     DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [PAYMENT_METHOD]   VARCHAR(20)    NOT NULL DEFAULT 'cash',
        [NOTES]            NVARCHAR(1000) NULL,
        [IS_ACTIVE]        BIT            NOT NULL DEFAULT 1,
        [VERSION]          INT            NOT NULL DEFAULT 1,
        [CREATED_DATE]     DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [CREATED_BY]       NVARCHAR(50)   NULL,
        [LAST_MODIFIED]    DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [MODIFIED_BY]      NVARCHAR(50)   NULL,

        CONSTRAINT [PK_CD_CAPITAL_PAYMENT] PRIMARY KEY CLUSTERED ([PR_KEY]),
        CONSTRAINT [CK_CD_CAPPAY_TYPE] CHECK ([PAYMENT_TYPE] IN ('interest', 'principal', 'both', 'settle')),
        CONSTRAINT [CK_CD_CAPPAY_AMOUNT] CHECK ([AMOUNT] >= 0),
        CONSTRAINT [FK_CD_CAPPAY_CAPITAL] FOREIGN KEY ([CAPITAL_ID]) REFERENCES [CD_CAPITAL]([PR_KEY])
    );
END
GO

-- ============================================================
-- BẢNG 9: CD_TRANSACTION — Thu chi
-- ============================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CD_TRANSACTION')
BEGIN
    CREATE TABLE [CD_TRANSACTION] (
        [PR_KEY]           BIGINT IDENTITY(1,1) NOT NULL,
        [TRANSACTION_CODE] VARCHAR(20)    NOT NULL,              -- Mã giao dịch tự sinh
        [TYPE]             VARCHAR(10)    NOT NULL,              -- income | expense
        [CATEGORY]         NVARCHAR(100)  NOT NULL,              -- Phân loại (lãi thu, tiền gốc, chi phí...)
        [AMOUNT]           DECIMAL(18,0)  NOT NULL,              -- Số tiền
        [TRANSACTION_DATE] DATE           NOT NULL,              -- Ngày giao dịch
        [DESCRIPTION]      NVARCHAR(500)  NULL,                  -- Mô tả chi tiết
        [PAYMENT_METHOD]   VARCHAR(20)    NOT NULL DEFAULT 'cash',

        -- Liên kết (nullable - không bắt buộc liên kết đến hợp đồng)
        [CONTRACT_ID]      BIGINT         NULL,                  -- FK → CD_CONTRACT (nếu liên quan)
        [CAPITAL_ID]       BIGINT         NULL,                  -- FK → CD_CAPITAL (nếu liên quan)
        [CUSTOMER_ID]      BIGINT         NULL,                  -- FK → DM_CUSTOMER

        -- Audit
        [NOTES]            NVARCHAR(1000) NULL,
        [STORE_ID]         BIGINT         NULL,
        [IS_ACTIVE]        BIT            NOT NULL DEFAULT 1,
        [VERSION]          INT            NOT NULL DEFAULT 1,
        [CREATED_DATE]     DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [CREATED_BY]       NVARCHAR(50)   NULL,
        [LAST_MODIFIED]    DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [MODIFIED_BY]      NVARCHAR(50)   NULL,

        CONSTRAINT [PK_CD_TRANSACTION] PRIMARY KEY CLUSTERED ([PR_KEY]),
        CONSTRAINT [UQ_CD_TRANSACTION_CODE] UNIQUE ([TRANSACTION_CODE]),
        CONSTRAINT [CK_CD_TRANSACTION_TYPE] CHECK ([TYPE] IN ('income', 'expense')),
        CONSTRAINT [CK_CD_TRANSACTION_AMOUNT] CHECK ([AMOUNT] >= 0),
        CONSTRAINT [FK_CD_TRANSACTION_CONTRACT] FOREIGN KEY ([CONTRACT_ID]) REFERENCES [CD_CONTRACT]([PR_KEY]),
        CONSTRAINT [FK_CD_TRANSACTION_CAPITAL] FOREIGN KEY ([CAPITAL_ID]) REFERENCES [CD_CAPITAL]([PR_KEY]),
        CONSTRAINT [FK_CD_TRANSACTION_CUSTOMER] FOREIGN KEY ([CUSTOMER_ID]) REFERENCES [DM_CUSTOMER]([PR_KEY]),
        CONSTRAINT [FK_CD_TRANSACTION_STORE] FOREIGN KEY ([STORE_ID]) REFERENCES [SYS_STORE]([PR_KEY])
    );
END
GO

-- ============================================================
-- BẢNG 10: CD_ASSET — Quản lý tài sản (thế chấp, thanh lý)
-- ============================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CD_ASSET')
BEGIN
    CREATE TABLE [CD_ASSET] (
        [PR_KEY]           BIGINT IDENTITY(1,1) NOT NULL,
        [ASSET_CODE]       VARCHAR(20)    NOT NULL,              -- Mã tài sản tự sinh
        [ASSET_NAME]       NVARCHAR(200)  NOT NULL,              -- Tên tài sản
        [ASSET_TYPE]       NVARCHAR(100)  NULL,                  -- Loại: điện thoại, xe máy, laptop...
        [DESCRIPTION]      NVARCHAR(2000) NULL,                  -- Mô tả chi tiết
        [SERIAL_NUMBER]    NVARCHAR(100)  NULL,                  -- Số serial / IMEI
        [ESTIMATED_VALUE]  DECIMAL(18,0)  NULL,                  -- Giá trị ước tính
        [STATUS]           VARCHAR(20)    NOT NULL DEFAULT 'pledged', -- pledged | in_store | sold | returned
        [IMAGE_URLS]       NVARCHAR(MAX)  NULL,                  -- JSON array đường dẫn ảnh

        -- Liên kết
        [CONTRACT_ID]      BIGINT         NULL,                  -- FK → CD_CONTRACT (hợp đồng thế chấp)
        [CUSTOMER_ID]      BIGINT         NULL,                  -- FK → DM_CUSTOMER (chủ sở hữu)

        -- Thanh lý
        [SOLD_PRICE]       DECIMAL(18,0)  NULL,                  -- Giá bán (nếu thanh lý)
        [SOLD_DATE]        DATE           NULL,                  -- Ngày bán
        [BUYER_NAME]       NVARCHAR(200)  NULL,                  -- Tên người mua
        [BUYER_PHONE]      VARCHAR(20)    NULL,                  -- SĐT người mua

        -- Audit
        [NOTES]            NVARCHAR(1000) NULL,
        [STORE_ID]         BIGINT         NULL,
        [IS_ACTIVE]        BIT            NOT NULL DEFAULT 1,
        [VERSION]          INT            NOT NULL DEFAULT 1,
        [CREATED_DATE]     DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [CREATED_BY]       NVARCHAR(50)   NULL,
        [LAST_MODIFIED]    DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [MODIFIED_BY]      NVARCHAR(50)   NULL,

        CONSTRAINT [PK_CD_ASSET] PRIMARY KEY CLUSTERED ([PR_KEY]),
        CONSTRAINT [UQ_CD_ASSET_CODE] UNIQUE ([ASSET_CODE]),
        CONSTRAINT [CK_CD_ASSET_STATUS] CHECK ([STATUS] IN ('pledged', 'in_store', 'sold', 'returned')),
        CONSTRAINT [FK_CD_ASSET_CONTRACT] FOREIGN KEY ([CONTRACT_ID]) REFERENCES [CD_CONTRACT]([PR_KEY]),
        CONSTRAINT [FK_CD_ASSET_CUSTOMER] FOREIGN KEY ([CUSTOMER_ID]) REFERENCES [DM_CUSTOMER]([PR_KEY]),
        CONSTRAINT [FK_CD_ASSET_STORE] FOREIGN KEY ([STORE_ID]) REFERENCES [SYS_STORE]([PR_KEY])
    );
END
GO

-- ============================================================
-- BẢNG 11: CD_TRADE — Mua bán (tài sản thanh lý / hàng hóa)
-- ============================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CD_TRADE')
BEGIN
    CREATE TABLE [CD_TRADE] (
        [PR_KEY]           BIGINT IDENTITY(1,1) NOT NULL,
        [TRADE_CODE]       VARCHAR(20)    NOT NULL,              -- Mã giao dịch mua bán
        [TRADE_TYPE]       VARCHAR(10)    NOT NULL,              -- buy | sell
        [ITEM_NAME]        NVARCHAR(200)  NOT NULL,              -- Tên hàng hóa / tài sản
        [ITEM_DESC]        NVARCHAR(2000) NULL,                  -- Mô tả
        [QUANTITY]         INT            NOT NULL DEFAULT 1,    -- Số lượng
        [UNIT_PRICE]       DECIMAL(18,0)  NOT NULL,              -- Đơn giá
        [TOTAL_AMOUNT]     DECIMAL(18,0)  NOT NULL,              -- Tổng tiền
        [TRADE_DATE]       DATE           NOT NULL,              -- Ngày giao dịch
        [COUNTERPARTY]     NVARCHAR(200)  NULL,                  -- Tên bên mua/bán
        [COUNTERPARTY_PHONE] VARCHAR(20)  NULL,                  -- SĐT bên mua/bán

        -- Liên kết
        [ASSET_ID]         BIGINT         NULL,                  -- FK → CD_ASSET (nếu bán tài sản thế chấp)
        [CONTRACT_ID]      BIGINT         NULL,                  -- FK → CD_CONTRACT (nếu liên quan)

        -- Audit
        [NOTES]            NVARCHAR(1000) NULL,
        [STORE_ID]         BIGINT         NULL,
        [IS_ACTIVE]        BIT            NOT NULL DEFAULT 1,
        [VERSION]          INT            NOT NULL DEFAULT 1,
        [CREATED_DATE]     DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [CREATED_BY]       NVARCHAR(50)   NULL,
        [LAST_MODIFIED]    DATETIME2(3)   NOT NULL DEFAULT SYSDATETIME(),
        [MODIFIED_BY]      NVARCHAR(50)   NULL,

        CONSTRAINT [PK_CD_TRADE] PRIMARY KEY CLUSTERED ([PR_KEY]),
        CONSTRAINT [UQ_CD_TRADE_CODE] UNIQUE ([TRADE_CODE]),
        CONSTRAINT [CK_CD_TRADE_TYPE] CHECK ([TRADE_TYPE] IN ('buy', 'sell')),
        CONSTRAINT [CK_CD_TRADE_QTY] CHECK ([QUANTITY] >= 1),
        CONSTRAINT [CK_CD_TRADE_AMOUNT] CHECK ([TOTAL_AMOUNT] >= 0),
        CONSTRAINT [FK_CD_TRADE_ASSET] FOREIGN KEY ([ASSET_ID]) REFERENCES [CD_ASSET]([PR_KEY]),
        CONSTRAINT [FK_CD_TRADE_CONTRACT] FOREIGN KEY ([CONTRACT_ID]) REFERENCES [CD_CONTRACT]([PR_KEY]),
        CONSTRAINT [FK_CD_TRADE_STORE] FOREIGN KEY ([STORE_ID]) REFERENCES [SYS_STORE]([PR_KEY])
    );
END
GO

PRINT N'✓ Tất cả bảng đã được tạo thành công.';
GO
