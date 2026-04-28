/**
 * CamDoHomeOS - Tạo indexes
 * MSSQL Server 2019+
 *
 * Indexes được thiết kế dựa trên các query pattern phổ biến:
 *   - Lọc theo status, contractType, storeId
 *   - Tìm kiếm theo tên khách hàng, mã hợp đồng
 *   - Sắp xếp theo ngày tạo, ngày đáo hạn
 *   - Join giữa các bảng (FK indexes)
 */

USE [CamDoHomeOS];
GO

-- ============================================================
-- SYS_USER
-- ============================================================

-- Tìm user theo store
CREATE NONCLUSTERED INDEX [IX_SYS_USER_STORE]
    ON [SYS_USER] ([STORE_ID])
    WHERE [IS_ACTIVE] = 1;
GO

-- Tìm user theo role
CREATE NONCLUSTERED INDEX [IX_SYS_USER_ROLE]
    ON [SYS_USER] ([ROLE])
    WHERE [IS_ACTIVE] = 1;
GO

-- ============================================================
-- DM_CUSTOMER
-- ============================================================

-- Tìm khách hàng theo tên (LIKE search)
CREATE NONCLUSTERED INDEX [IX_DM_CUSTOMER_NAME]
    ON [DM_CUSTOMER] ([FULL_NAME])
    WHERE [IS_ACTIVE] = 1;
GO

-- Tìm khách hàng theo SĐT
CREATE NONCLUSTERED INDEX [IX_DM_CUSTOMER_PHONE]
    ON [DM_CUSTOMER] ([PHONE])
    WHERE [IS_ACTIVE] = 1;
GO

-- Tìm khách hàng theo CCCD
CREATE NONCLUSTERED INDEX [IX_DM_CUSTOMER_IDNUMBER]
    ON [DM_CUSTOMER] ([ID_NUMBER])
    WHERE [IS_ACTIVE] = 1 AND [ID_NUMBER] IS NOT NULL;
GO

-- Khách hàng theo cửa hàng
CREATE NONCLUSTERED INDEX [IX_DM_CUSTOMER_STORE]
    ON [DM_CUSTOMER] ([STORE_ID])
    WHERE [IS_ACTIVE] = 1;
GO

-- ============================================================
-- CD_CONTRACT — Bảng được query nhiều nhất
-- ============================================================

-- Lọc theo loại hợp đồng + trạng thái (query phổ biến nhất)
CREATE NONCLUSTERED INDEX [IX_CD_CONTRACT_TYPE_STATUS]
    ON [CD_CONTRACT] ([CONTRACT_TYPE], [STATUS])
    INCLUDE ([CONTRACT_CODE], [CUSTOMER_ID], [CUSTOMER_NAME], [LOAN_AMOUNT], [PAID_AMOUNT], [START_DATE], [DUE_DATE])
    WHERE [IS_ACTIVE] = 1;
GO

-- Tìm hợp đồng theo khách hàng
CREATE NONCLUSTERED INDEX [IX_CD_CONTRACT_CUSTOMER]
    ON [CD_CONTRACT] ([CUSTOMER_ID])
    INCLUDE ([CONTRACT_CODE], [CONTRACT_TYPE], [STATUS], [LOAN_AMOUNT])
    WHERE [IS_ACTIVE] = 1;
GO

-- Hợp đồng theo trạng thái + ngày đáo hạn (nợ phải thu, quá hạn)
CREATE NONCLUSTERED INDEX [IX_CD_CONTRACT_STATUS_DUEDATE]
    ON [CD_CONTRACT] ([STATUS], [DUE_DATE])
    INCLUDE ([CONTRACT_CODE], [CUSTOMER_NAME], [LOAN_AMOUNT], [PAID_AMOUNT])
    WHERE [IS_ACTIVE] = 1;
GO

-- Hợp đồng theo cửa hàng + ngày tạo (báo cáo)
CREATE NONCLUSTERED INDEX [IX_CD_CONTRACT_STORE_CREATED]
    ON [CD_CONTRACT] ([STORE_ID], [CREATED_DATE] DESC)
    WHERE [IS_ACTIVE] = 1;
GO

-- Tìm kiếm theo tên khách hàng (LIKE search trên denormalized field)
CREATE NONCLUSTERED INDEX [IX_CD_CONTRACT_CUSTNAME]
    ON [CD_CONTRACT] ([CUSTOMER_NAME])
    WHERE [IS_ACTIVE] = 1;
GO

-- ============================================================
-- CD_PAYMENT
-- ============================================================

-- Lịch sử thanh toán theo hợp đồng (query phổ biến khi xem chi tiết HĐ)
CREATE NONCLUSTERED INDEX [IX_CD_PAYMENT_CONTRACT]
    ON [CD_PAYMENT] ([CONTRACT_ID], [PAYMENT_DATE] DESC)
    INCLUDE ([PAYMENT_TYPE], [AMOUNT], [PRINCIPAL_AMOUNT], [INTEREST_AMOUNT])
    WHERE [IS_ACTIVE] = 1;
GO

-- Thanh toán theo khách hàng
CREATE NONCLUSTERED INDEX [IX_CD_PAYMENT_CUSTOMER]
    ON [CD_PAYMENT] ([CUSTOMER_ID])
    WHERE [IS_ACTIVE] = 1;
GO

-- Thanh toán theo ngày (báo cáo doanh thu ngày)
CREATE NONCLUSTERED INDEX [IX_CD_PAYMENT_DATE]
    ON [CD_PAYMENT] ([PAYMENT_DATE])
    INCLUDE ([AMOUNT], [PAYMENT_TYPE], [CONTRACT_ID])
    WHERE [IS_ACTIVE] = 1;
GO

-- Thanh toán theo cửa hàng + ngày
CREATE NONCLUSTERED INDEX [IX_CD_PAYMENT_STORE_DATE]
    ON [CD_PAYMENT] ([STORE_ID], [PAYMENT_DATE] DESC)
    WHERE [IS_ACTIVE] = 1;
GO

-- ============================================================
-- CD_CAPITAL
-- ============================================================

-- Huy động vốn theo trạng thái
CREATE NONCLUSTERED INDEX [IX_CD_CAPITAL_STATUS]
    ON [CD_CAPITAL] ([STATUS])
    INCLUDE ([CODE], [INVESTOR_NAME], [AMOUNT], [DUE_DATE])
    WHERE [IS_ACTIVE] = 1;
GO

-- Huy động vốn theo cửa hàng
CREATE NONCLUSTERED INDEX [IX_CD_CAPITAL_STORE]
    ON [CD_CAPITAL] ([STORE_ID])
    WHERE [IS_ACTIVE] = 1;
GO

-- ============================================================
-- CD_CAPITAL_PAYMENT
-- ============================================================

-- Lịch sử trả tiền theo capital
CREATE NONCLUSTERED INDEX [IX_CD_CAPPAY_CAPITAL]
    ON [CD_CAPITAL_PAYMENT] ([CAPITAL_ID], [PAYMENT_DATE] DESC)
    WHERE [IS_ACTIVE] = 1;
GO

-- ============================================================
-- CD_TRANSACTION
-- ============================================================

-- Thu chi theo loại + ngày (báo cáo)
CREATE NONCLUSTERED INDEX [IX_CD_TRANSACTION_TYPE_DATE]
    ON [CD_TRANSACTION] ([TYPE], [TRANSACTION_DATE])
    INCLUDE ([CATEGORY], [AMOUNT])
    WHERE [IS_ACTIVE] = 1;
GO

-- Thu chi theo cửa hàng + ngày
CREATE NONCLUSTERED INDEX [IX_CD_TRANSACTION_STORE_DATE]
    ON [CD_TRANSACTION] ([STORE_ID], [TRANSACTION_DATE] DESC)
    WHERE [IS_ACTIVE] = 1;
GO

-- Thu chi liên kết hợp đồng
CREATE NONCLUSTERED INDEX [IX_CD_TRANSACTION_CONTRACT]
    ON [CD_TRANSACTION] ([CONTRACT_ID])
    WHERE [IS_ACTIVE] = 1 AND [CONTRACT_ID] IS NOT NULL;
GO

-- ============================================================
-- CD_ASSET
-- ============================================================

-- Tài sản theo trạng thái
CREATE NONCLUSTERED INDEX [IX_CD_ASSET_STATUS]
    ON [CD_ASSET] ([STATUS])
    INCLUDE ([ASSET_CODE], [ASSET_NAME], [ESTIMATED_VALUE])
    WHERE [IS_ACTIVE] = 1;
GO

-- Tài sản theo hợp đồng
CREATE NONCLUSTERED INDEX [IX_CD_ASSET_CONTRACT]
    ON [CD_ASSET] ([CONTRACT_ID])
    WHERE [IS_ACTIVE] = 1 AND [CONTRACT_ID] IS NOT NULL;
GO

-- Tài sản theo khách hàng
CREATE NONCLUSTERED INDEX [IX_CD_ASSET_CUSTOMER]
    ON [CD_ASSET] ([CUSTOMER_ID])
    WHERE [IS_ACTIVE] = 1 AND [CUSTOMER_ID] IS NOT NULL;
GO

-- ============================================================
-- CD_TRADE
-- ============================================================

-- Giao dịch mua bán theo loại + ngày
CREATE NONCLUSTERED INDEX [IX_CD_TRADE_TYPE_DATE]
    ON [CD_TRADE] ([TRADE_TYPE], [TRADE_DATE] DESC)
    WHERE [IS_ACTIVE] = 1;
GO

-- Giao dịch mua bán theo cửa hàng
CREATE NONCLUSTERED INDEX [IX_CD_TRADE_STORE]
    ON [CD_TRADE] ([STORE_ID])
    WHERE [IS_ACTIVE] = 1;
GO

PRINT N'✓ Tất cả indexes đã được tạo thành công.';
GO
