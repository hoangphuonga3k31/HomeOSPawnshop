/**
 * CamDoHomeOS - Dữ liệu mẫu (Seed Data)
 * Chỉ dùng cho môi trường development / testing
 */

USE [CamDoHomeOS];
GO

-- ============================================================
-- SYS_STORE — Cửa hàng mặc định
-- ============================================================
SET IDENTITY_INSERT [SYS_STORE] ON;
INSERT INTO [SYS_STORE] ([PR_KEY], [STORE_CODE], [STORE_NAME], [ADDRESS], [PHONE], [OWNER_NAME], [CREATED_BY])
VALUES
    (1, 'CH01', N'Tiệm Cầm Đồ Trung Tâm', N'123 Nguyễn Huệ, Quận 1, TP.HCM', '0901234567', N'Nguyễn Văn Admin', 'SYSTEM');
SET IDENTITY_INSERT [SYS_STORE] OFF;
GO

-- ============================================================
-- SYS_USER — Tài khoản test
-- Mật khẩu: 'admin', 'manager', 'staff' (hash giả lập, thay bằng BCrypt khi production)
-- ============================================================
SET IDENTITY_INSERT [SYS_USER] ON;
INSERT INTO [SYS_USER] ([PR_KEY], [USERNAME], [PASSWORD_HASH], [FULL_NAME], [EMAIL], [PHONE], [ROLE], [STORE_ID], [CREATED_BY])
VALUES
    (1, 'admin',   'admin',   N'Nguyễn Văn Admin',   'admin@camdo.vn',   '0901234567', 'admin',   1, 'SYSTEM'),
    (2, 'manager', 'manager', N'Trần Thị Manager',    'manager@camdo.vn', '0912345678', 'manager', 1, 'SYSTEM'),
    (3, 'staff',   'staff',   N'Lê Văn Staff',        'staff@camdo.vn',   '0923456789', 'staff',   1, 'SYSTEM');
SET IDENTITY_INSERT [SYS_USER] OFF;
GO

-- ============================================================
-- SYS_SETTING — Cấu hình mặc định
-- ============================================================
INSERT INTO [SYS_SETTING] ([STORE_ID], [SETTING_KEY], [SETTING_VALUE], [SETTING_TYPE], [DESCRIPTION], [CREATED_BY])
VALUES
    (NULL, 'DEFAULT_PAWN_INTEREST_RATE',           '3',     'number',  N'Lãi suất cầm đồ mặc định (% / tháng)',          'SYSTEM'),
    (NULL, 'DEFAULT_UNSECURED_INTEREST_RATE',      '5',     'number',  N'Lãi suất tín chấp mặc định (% / tháng)',         'SYSTEM'),
    (NULL, 'DEFAULT_INSTALLMENT_INTEREST_RATE',     '4',     'number',  N'Lãi suất trả góp mặc định (% / tháng)',          'SYSTEM'),
    (NULL, 'DEFAULT_PAGE_SIZE',                     '20',    'number',  N'Số dòng mặc định mỗi trang',                     'SYSTEM'),
    (NULL, 'CURRENCY',                              'VND',   'string',  N'Đơn vị tiền tệ',                                 'SYSTEM'),
    (NULL, 'OVERDUE_DAYS_THRESHOLD',                '7',     'number',  N'Số ngày trước hạn để cảnh báo sắp quá hạn',      'SYSTEM');
GO

-- ============================================================
-- DM_CUSTOMER — Khách hàng mẫu
-- ============================================================
SET IDENTITY_INSERT [DM_CUSTOMER] ON;
INSERT INTO [DM_CUSTOMER] ([PR_KEY], [FULL_NAME], [PHONE], [ID_NUMBER], [ADDRESS], [TOTAL_CONTRACTS], [STORE_ID], [CREATED_BY])
VALUES
    (1, N'Trần Văn An',      '0912345678', '079123456789', N'123 Nguyễn Huệ, Q1, TP.HCM',    3, 1, 'admin'),
    (2, N'Nguyễn Thị Bình',  '0923456789', '079234567890', N'456 Lê Lợi, Q3, TP.HCM',        1, 1, 'admin'),
    (3, N'Phạm Văn Cường',   '0934567890', '079345678901', N'789 Hai Bà Trưng, Q1, TP.HCM',  1, 1, 'admin'),
    (4, N'Lê Thị Dung',      '0945678901', '079456789012', N'321 Trần Hưng Đạo, Q5, TP.HCM', 0, 1, 'admin');
SET IDENTITY_INSERT [DM_CUSTOMER] OFF;
GO

-- ============================================================
-- CD_CONTRACT — Hợp đồng mẫu
-- ============================================================
SET IDENTITY_INSERT [CD_CONTRACT] ON;
INSERT INTO [CD_CONTRACT]
    ([PR_KEY], [CONTRACT_CODE], [CONTRACT_TYPE], [CUSTOMER_ID], [CUSTOMER_NAME],
     [STATUS], [LOAN_AMOUNT], [PAID_AMOUNT], [INTEREST_RATE], [INTEREST_TO_DATE],
     [START_DATE], [DUE_DATE], [COLLATERAL], [GUARANTEE_TYPE],
     [INSTALLMENT_AMOUNT], [INSTALLMENT_PERIOD], [TOTAL_INSTALLMENTS], [PAID_INSTALLMENTS],
     [NOTES], [STORE_ID], [CREATED_BY])
VALUES
    -- Cầm đồ - đang vay
    (1, 'CD240001', 'pawn', 1, N'Trần Văn An',
     'active', 5000000, 0, 3, 0,
     '2024-06-01', '2024-09-01', N'iPhone 15 Pro Max', NULL,
     NULL, NULL, NULL, NULL,
     N'', 1, 'admin'),

    -- Cầm đồ - quá hạn
    (2, 'CD240002', 'pawn', 2, N'Nguyễn Thị Bình',
     'overdue', 10000000, 1000000, 4, 0,
     '2024-04-15', '2024-07-15', N'Xe máy Honda SH 150i', NULL,
     NULL, NULL, NULL, NULL,
     N'Khách hẹn trả cuối tháng', 1, 'admin'),

    -- Cầm đồ - đã tất toán
    (3, 'CD240003', 'pawn', 1, N'Trần Văn An',
     'settled', 3000000, 3000000, 3, 0,
     '2024-03-01', '2024-06-01', N'Laptop Dell XPS 15', NULL,
     NULL, NULL, NULL, NULL,
     N'', 1, 'admin'),

    -- Tín chấp - đang vay
    (4, 'TC240001', 'unsecured_loan', 1, N'Trần Văn An',
     'active', 20000000, 5000000, 5, 0,
     '2024-05-01', '2024-08-01', NULL, N'Bảo lãnh người thân',
     NULL, NULL, NULL, NULL,
     N'', 1, 'admin'),

    -- Trả góp - đang vay
    (5, 'TG240001', 'installment', 3, N'Phạm Văn Cường',
     'active', 30000000, 5000000, 4, 0,
     '2024-06-01', '2025-06-01', NULL, NULL,
     5000000, 'monthly', 12, 2,
     N'', 1, 'admin');
SET IDENTITY_INSERT [CD_CONTRACT] OFF;
GO

-- ============================================================
-- CD_CAPITAL — Huy động vốn mẫu
-- ============================================================
SET IDENTITY_INSERT [CD_CAPITAL] ON;
INSERT INTO [CD_CAPITAL]
    ([PR_KEY], [CODE], [INVESTOR_NAME], [INVESTOR_PHONE],
     [AMOUNT], [INTEREST_RATE], [INTEREST_OWED], [PAID_AMOUNT],
     [STATUS], [BORROW_DATE], [DUE_DATE], [STORE_ID], [CREATED_BY])
VALUES
    (1, 'HDV240001', N'Nguyễn Văn Tài', '0956789012',
     500000000, 1.5, 0, 45000000,
     'active', '2024-03-01', '2025-03-01', 1, 'admin');
SET IDENTITY_INSERT [CD_CAPITAL] OFF;
GO

PRINT N'✓ Dữ liệu mẫu đã được thêm thành công.';
GO
