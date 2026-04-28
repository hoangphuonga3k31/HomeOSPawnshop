/**
 * CamDoHomeOS - Stored Procedures
 * MSSQL Server 2019+
 *
 * Các stored procedure cho nghiệp vụ chính:
 *   - Tạo mã tự sinh (contract code, payment code...)
 *   - Cập nhật hợp đồng với optimistic locking
 *   - Thu tiền (payment) với transaction
 *   - Tất toán, gia hạn, thanh lý
 *   - Dashboard summary
 */

USE [CamDoHomeOS];
GO

-- ============================================================
-- SP: Sinh mã tự động
-- Prefix + 2 số năm + 4 số tuần tự (VD: CD260001)
-- ============================================================
CREATE OR ALTER PROCEDURE [dbo].[SP_GENERATE_CODE]
    @Prefix     VARCHAR(5),
    @TableName  VARCHAR(50),
    @ColumnName VARCHAR(50),
    @Result     VARCHAR(20) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Year    VARCHAR(2) = RIGHT(YEAR(GETDATE()), 2);
    DECLARE @Pattern VARCHAR(10) = @Prefix + @Year + '%';
    DECLARE @MaxCode VARCHAR(20);
    DECLARE @NextSeq INT;
    DECLARE @SQL     NVARCHAR(500);

    SET @SQL = N'SELECT @MaxCodeOut = MAX([' + @ColumnName + N']) FROM [' + @TableName + N'] WHERE [' + @ColumnName + N'] LIKE @PatternIn';

    EXEC sp_executesql @SQL,
        N'@PatternIn VARCHAR(10), @MaxCodeOut VARCHAR(20) OUTPUT',
        @PatternIn = @Pattern,
        @MaxCodeOut = @MaxCode OUTPUT;

    IF @MaxCode IS NULL
        SET @NextSeq = 1;
    ELSE
        SET @NextSeq = CAST(RIGHT(@MaxCode, 4) AS INT) + 1;

    SET @Result = @Prefix + @Year + RIGHT('0000' + CAST(@NextSeq AS VARCHAR), 4);
END
GO

-- ============================================================
-- SP: Thu tiền hợp đồng (Payment)
-- Bao gồm: kiểm tra version, tạo payment, cập nhật contract, ghi transaction
-- ============================================================
CREATE OR ALTER PROCEDURE [dbo].[SP_MAKE_PAYMENT]
    @ContractId      BIGINT,
    @ExpectedVersion INT,             -- Optimistic locking
    @Amount          DECIMAL(18,0),
    @PaymentType     VARCHAR(20),     -- interest | principal | both
    @PaymentMethod   VARCHAR(20) = 'cash',
    @Note            NVARCHAR(1000) = NULL,
    @CreatedBy       NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRANSACTION;

    -- 1. Kiểm tra hợp đồng tồn tại + version (optimistic lock)
    DECLARE @CurrentVersion INT, @Status VARCHAR(20), @LoanAmount DECIMAL(18,0),
            @PaidAmount DECIMAL(18,0), @ContractCode VARCHAR(20),
            @CustomerId BIGINT, @CustomerName NVARCHAR(200), @StoreId BIGINT;

    SELECT
        @CurrentVersion = [VERSION],
        @Status = [STATUS],
        @LoanAmount = [LOAN_AMOUNT],
        @PaidAmount = [PAID_AMOUNT],
        @ContractCode = [CONTRACT_CODE],
        @CustomerId = [CUSTOMER_ID],
        @CustomerName = [CUSTOMER_NAME],
        @StoreId = [STORE_ID]
    FROM [CD_CONTRACT] WITH (UPDLOCK, ROWLOCK)  -- Pessimistic lock cho bảng tài chính
    WHERE [PR_KEY] = @ContractId AND [IS_ACTIVE] = 1;

    IF @CurrentVersion IS NULL
    BEGIN
        ROLLBACK;
        THROW 50001, N'Hợp đồng không tồn tại hoặc đã bị xóa.', 1;
    END

    IF @CurrentVersion <> @ExpectedVersion
    BEGIN
        ROLLBACK;
        THROW 50002, N'Dữ liệu đã bị thay đổi bởi người khác. Vui lòng tải lại.', 1;
    END

    IF @Status NOT IN ('active', 'overdue')
    BEGIN
        ROLLBACK;
        THROW 50003, N'Hợp đồng không ở trạng thái cho phép thu tiền.', 1;
    END

    -- 2. Sinh mã thanh toán
    DECLARE @PaymentCode VARCHAR(20);
    EXEC [dbo].[SP_GENERATE_CODE] 'PT', 'CD_PAYMENT', 'PAYMENT_CODE', @PaymentCode OUTPUT;

    -- 3. Tính phần gốc và lãi
    DECLARE @PrincipalPart DECIMAL(18,0) = 0, @InterestPart DECIMAL(18,0) = 0;
    IF @PaymentType = 'principal'
        SET @PrincipalPart = @Amount;
    ELSE IF @PaymentType = 'interest'
        SET @InterestPart = @Amount;
    ELSE -- both
    BEGIN
        SET @InterestPart = @Amount / 2;  -- Đơn giản: chia đều, có thể tùy chỉnh
        SET @PrincipalPart = @Amount - @InterestPart;
    END

    -- 4. Tạo bản ghi thanh toán
    INSERT INTO [CD_PAYMENT]
        ([PAYMENT_CODE], [CONTRACT_ID], [CONTRACT_CODE], [CUSTOMER_ID], [CUSTOMER_NAME],
         [PAYMENT_TYPE], [AMOUNT], [PRINCIPAL_AMOUNT], [INTEREST_AMOUNT],
         [PAYMENT_METHOD], [REMAINING_PRINCIPAL], [REMAINING_INTEREST],
         [NOTES], [RECEIVED_BY], [STORE_ID], [CREATED_BY])
    VALUES
        (@PaymentCode, @ContractId, @ContractCode, @CustomerId, @CustomerName,
         @PaymentType, @Amount, @PrincipalPart, @InterestPart,
         @PaymentMethod, @LoanAmount - @PaidAmount - @PrincipalPart, NULL,
         @Note, @CreatedBy, @StoreId, @CreatedBy);

    -- 5. Cập nhật hợp đồng
    UPDATE [CD_CONTRACT]
    SET [PAID_AMOUNT] = [PAID_AMOUNT] + @Amount,
        [VERSION] = [VERSION] + 1,
        [LAST_MODIFIED] = SYSDATETIME(),
        [MODIFIED_BY] = @CreatedBy
    WHERE [PR_KEY] = @ContractId;

    -- 6. Ghi giao dịch thu chi
    DECLARE @TransCode VARCHAR(20);
    EXEC [dbo].[SP_GENERATE_CODE] 'GD', 'CD_TRANSACTION', 'TRANSACTION_CODE', @TransCode OUTPUT;

    INSERT INTO [CD_TRANSACTION]
        ([TRANSACTION_CODE], [TYPE], [CATEGORY], [AMOUNT], [TRANSACTION_DATE],
         [DESCRIPTION], [PAYMENT_METHOD], [CONTRACT_ID], [CUSTOMER_ID],
         [STORE_ID], [CREATED_BY])
    VALUES
        (@TransCode, 'income', @PaymentType, @Amount, CAST(SYSDATETIME() AS DATE),
         N'Thu tiền HĐ ' + @ContractCode + N' - ' + @CustomerName,
         @PaymentMethod, @ContractId, @CustomerId,
         @StoreId, @CreatedBy);

    COMMIT;

    -- 7. Trả kết quả
    SELECT
        @PaymentCode AS PaymentCode,
        @Amount AS Amount,
        @PaidAmount + @Amount AS TotalPaid,
        @LoanAmount - @PaidAmount - @Amount AS RemainingPrincipal,
        @CurrentVersion + 1 AS NewVersion;
END
GO

-- ============================================================
-- SP: Tất toán hợp đồng
-- ============================================================
CREATE OR ALTER PROCEDURE [dbo].[SP_SETTLE_CONTRACT]
    @ContractId      BIGINT,
    @ExpectedVersion INT,
    @SettleAmount    DECIMAL(18,0) = NULL,  -- NULL = tự tính (gốc - đã trả)
    @CreatedBy       NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRANSACTION;

    DECLARE @CurrentVersion INT, @Status VARCHAR(20), @LoanAmount DECIMAL(18,0),
            @PaidAmount DECIMAL(18,0), @ContractCode VARCHAR(20),
            @CustomerId BIGINT, @CustomerName NVARCHAR(200), @StoreId BIGINT;

    SELECT
        @CurrentVersion = [VERSION], @Status = [STATUS],
        @LoanAmount = [LOAN_AMOUNT], @PaidAmount = [PAID_AMOUNT],
        @ContractCode = [CONTRACT_CODE], @CustomerId = [CUSTOMER_ID],
        @CustomerName = [CUSTOMER_NAME], @StoreId = [STORE_ID]
    FROM [CD_CONTRACT] WITH (UPDLOCK, ROWLOCK)
    WHERE [PR_KEY] = @ContractId AND [IS_ACTIVE] = 1;

    IF @CurrentVersion IS NULL
    BEGIN ROLLBACK; THROW 50001, N'Hợp đồng không tồn tại.', 1; END

    IF @CurrentVersion <> @ExpectedVersion
    BEGIN ROLLBACK; THROW 50002, N'Dữ liệu đã bị thay đổi bởi người khác.', 1; END

    IF @Status NOT IN ('active', 'overdue')
    BEGIN ROLLBACK; THROW 50003, N'Hợp đồng không ở trạng thái cho phép tất toán.', 1; END

    -- Tính số tiền cần trả
    IF @SettleAmount IS NULL
        SET @SettleAmount = @LoanAmount - @PaidAmount;

    -- Tạo payment
    DECLARE @PaymentCode VARCHAR(20);
    EXEC [dbo].[SP_GENERATE_CODE] 'PT', 'CD_PAYMENT', 'PAYMENT_CODE', @PaymentCode OUTPUT;

    INSERT INTO [CD_PAYMENT]
        ([PAYMENT_CODE], [CONTRACT_ID], [CONTRACT_CODE], [CUSTOMER_ID], [CUSTOMER_NAME],
         [PAYMENT_TYPE], [AMOUNT], [PRINCIPAL_AMOUNT], [INTEREST_AMOUNT],
         [REMAINING_PRINCIPAL], [NOTES], [RECEIVED_BY], [STORE_ID], [CREATED_BY])
    VALUES
        (@PaymentCode, @ContractId, @ContractCode, @CustomerId, @CustomerName,
         'settle', @SettleAmount, @SettleAmount, 0,
         0, N'Tất toán hợp đồng', @CreatedBy, @StoreId, @CreatedBy);

    -- Cập nhật trạng thái hợp đồng
    UPDATE [CD_CONTRACT]
    SET [STATUS] = 'settled',
        [PAID_AMOUNT] = [PAID_AMOUNT] + @SettleAmount,
        [SETTLED_DATE] = CAST(SYSDATETIME() AS DATE),
        [VERSION] = [VERSION] + 1,
        [LAST_MODIFIED] = SYSDATETIME(),
        [MODIFIED_BY] = @CreatedBy
    WHERE [PR_KEY] = @ContractId;

    -- Ghi giao dịch
    DECLARE @TransCode VARCHAR(20);
    EXEC [dbo].[SP_GENERATE_CODE] 'GD', 'CD_TRANSACTION', 'TRANSACTION_CODE', @TransCode OUTPUT;

    INSERT INTO [CD_TRANSACTION]
        ([TRANSACTION_CODE], [TYPE], [CATEGORY], [AMOUNT], [TRANSACTION_DATE],
         [DESCRIPTION], [CONTRACT_ID], [CUSTOMER_ID], [STORE_ID], [CREATED_BY])
    VALUES
        (@TransCode, 'income', 'settle', @SettleAmount, CAST(SYSDATETIME() AS DATE),
         N'Tất toán HĐ ' + @ContractCode, @ContractId, @CustomerId, @StoreId, @CreatedBy);

    -- Trả về tài sản cho khách (nếu có)
    UPDATE [CD_ASSET]
    SET [STATUS] = 'returned',
        [LAST_MODIFIED] = SYSDATETIME(),
        [MODIFIED_BY] = @CreatedBy
    WHERE [CONTRACT_ID] = @ContractId AND [IS_ACTIVE] = 1 AND [STATUS] = 'pledged';

    COMMIT;

    SELECT 'settled' AS NewStatus, @CurrentVersion + 1 AS NewVersion;
END
GO

-- ============================================================
-- SP: Gia hạn hợp đồng
-- ============================================================
CREATE OR ALTER PROCEDURE [dbo].[SP_EXTEND_CONTRACT]
    @ContractId      BIGINT,
    @ExpectedVersion INT,
    @NewDueDate      DATE,
    @ExtensionFee    DECIMAL(18,0) = 0,  -- Phí gia hạn (nếu có)
    @CreatedBy       NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRANSACTION;

    DECLARE @CurrentVersion INT, @Status VARCHAR(20), @OldDueDate DATE,
            @ContractCode VARCHAR(20), @CustomerId BIGINT, @StoreId BIGINT;

    SELECT
        @CurrentVersion = [VERSION], @Status = [STATUS], @OldDueDate = [DUE_DATE],
        @ContractCode = [CONTRACT_CODE], @CustomerId = [CUSTOMER_ID], @StoreId = [STORE_ID]
    FROM [CD_CONTRACT] WITH (UPDLOCK, ROWLOCK)
    WHERE [PR_KEY] = @ContractId AND [IS_ACTIVE] = 1;

    IF @CurrentVersion IS NULL
    BEGIN ROLLBACK; THROW 50001, N'Hợp đồng không tồn tại.', 1; END

    IF @CurrentVersion <> @ExpectedVersion
    BEGIN ROLLBACK; THROW 50002, N'Dữ liệu đã bị thay đổi bởi người khác.', 1; END

    IF @Status NOT IN ('active', 'overdue')
    BEGIN ROLLBACK; THROW 50003, N'Hợp đồng không ở trạng thái cho phép gia hạn.', 1; END

    -- Cập nhật ngày đáo hạn + trạng thái active (nếu đang overdue)
    UPDATE [CD_CONTRACT]
    SET [DUE_DATE] = @NewDueDate,
        [STATUS] = 'active',
        [VERSION] = [VERSION] + 1,
        [LAST_MODIFIED] = SYSDATETIME(),
        [MODIFIED_BY] = @CreatedBy
    WHERE [PR_KEY] = @ContractId;

    -- Ghi payment nếu có phí gia hạn
    IF @ExtensionFee > 0
    BEGIN
        DECLARE @PaymentCode VARCHAR(20);
        EXEC [dbo].[SP_GENERATE_CODE] 'PT', 'CD_PAYMENT', 'PAYMENT_CODE', @PaymentCode OUTPUT;

        INSERT INTO [CD_PAYMENT]
            ([PAYMENT_CODE], [CONTRACT_ID], [CONTRACT_CODE], [CUSTOMER_ID], [CUSTOMER_NAME],
             [PAYMENT_TYPE], [AMOUNT], [INTEREST_AMOUNT],
             [NOTES], [RECEIVED_BY], [STORE_ID], [CREATED_BY])
        SELECT
            @PaymentCode, @ContractId, [CONTRACT_CODE], [CUSTOMER_ID], [CUSTOMER_NAME],
            'extend', @ExtensionFee, @ExtensionFee,
            N'Phí gia hạn - Hạn cũ: ' + CONVERT(VARCHAR, @OldDueDate, 23) + N' → Hạn mới: ' + CONVERT(VARCHAR, @NewDueDate, 23),
            @CreatedBy, [STORE_ID], @CreatedBy
        FROM [CD_CONTRACT] WHERE [PR_KEY] = @ContractId;
    END

    COMMIT;

    SELECT 'active' AS NewStatus, @NewDueDate AS NewDueDate, @CurrentVersion + 1 AS NewVersion;
END
GO

-- ============================================================
-- SP: Thanh lý tài sản (Liquidate) — chỉ áp dụng cho cầm đồ
-- ============================================================
CREATE OR ALTER PROCEDURE [dbo].[SP_LIQUIDATE_CONTRACT]
    @ContractId      BIGINT,
    @ExpectedVersion INT,
    @SoldPrice       DECIMAL(18,0) = NULL,
    @BuyerName       NVARCHAR(200) = NULL,
    @CreatedBy       NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    BEGIN TRANSACTION;

    DECLARE @CurrentVersion INT, @Status VARCHAR(20), @ContractType VARCHAR(20),
            @ContractCode VARCHAR(20), @CustomerId BIGINT, @StoreId BIGINT;

    SELECT
        @CurrentVersion = [VERSION], @Status = [STATUS], @ContractType = [CONTRACT_TYPE],
        @ContractCode = [CONTRACT_CODE], @CustomerId = [CUSTOMER_ID], @StoreId = [STORE_ID]
    FROM [CD_CONTRACT] WITH (UPDLOCK, ROWLOCK)
    WHERE [PR_KEY] = @ContractId AND [IS_ACTIVE] = 1;

    IF @CurrentVersion IS NULL
    BEGIN ROLLBACK; THROW 50001, N'Hợp đồng không tồn tại.', 1; END

    IF @CurrentVersion <> @ExpectedVersion
    BEGIN ROLLBACK; THROW 50002, N'Dữ liệu đã bị thay đổi.', 1; END

    IF @ContractType <> 'pawn'
    BEGIN ROLLBACK; THROW 50004, N'Chỉ hợp đồng cầm đồ mới được thanh lý.', 1; END

    IF @Status NOT IN ('active', 'overdue')
    BEGIN ROLLBACK; THROW 50003, N'Hợp đồng không ở trạng thái cho phép thanh lý.', 1; END

    -- Cập nhật trạng thái hợp đồng
    UPDATE [CD_CONTRACT]
    SET [STATUS] = 'liquidated',
        [LIQUIDATED_DATE] = CAST(SYSDATETIME() AS DATE),
        [VERSION] = [VERSION] + 1,
        [LAST_MODIFIED] = SYSDATETIME(),
        [MODIFIED_BY] = @CreatedBy
    WHERE [PR_KEY] = @ContractId;

    -- Cập nhật tài sản (nếu có) sang trạng thái bán
    IF @SoldPrice IS NOT NULL
    BEGIN
        UPDATE [CD_ASSET]
        SET [STATUS] = 'sold',
            [SOLD_PRICE] = @SoldPrice,
            [SOLD_DATE] = CAST(SYSDATETIME() AS DATE),
            [BUYER_NAME] = @BuyerName,
            [LAST_MODIFIED] = SYSDATETIME(),
            [MODIFIED_BY] = @CreatedBy
        WHERE [CONTRACT_ID] = @ContractId AND [IS_ACTIVE] = 1 AND [STATUS] = 'pledged';
    END

    COMMIT;

    SELECT 'liquidated' AS NewStatus, @CurrentVersion + 1 AS NewVersion;
END
GO

-- ============================================================
-- SP: Dashboard Summary
-- ============================================================
CREATE OR ALTER PROCEDURE [dbo].[SP_DASHBOARD_SUMMARY]
    @StoreId BIGINT = NULL,   -- NULL = tất cả cửa hàng
    @Date    DATE   = NULL    -- NULL = hôm nay
AS
BEGIN
    SET NOCOUNT ON;

    IF @Date IS NULL SET @Date = CAST(SYSDATETIME() AS DATE);

    -- 1. Tổng hợp hợp đồng theo loại
    SELECT
        [CONTRACT_TYPE],
        COUNT(*) AS TotalContracts,
        SUM([LOAN_AMOUNT]) AS TotalLoanAmount,
        SUM([PAID_AMOUNT]) AS TotalPaidAmount,
        SUM(CASE WHEN [STATUS] IN ('active', 'overdue') THEN [LOAN_AMOUNT] - [PAID_AMOUNT] ELSE 0 END) AS OutstandingAmount
    FROM [CD_CONTRACT]
    WHERE [IS_ACTIVE] = 1
        AND [STATUS] IN ('active', 'overdue')
        AND (@StoreId IS NULL OR [STORE_ID] = @StoreId)
    GROUP BY [CONTRACT_TYPE];

    -- 2. Giao dịch trong ngày
    SELECT
        COUNT(*) AS TodayTransactions,
        ISNULL(SUM([AMOUNT]), 0) AS TodayIncome
    FROM [CD_PAYMENT]
    WHERE [IS_ACTIVE] = 1
        AND CAST([PAYMENT_DATE] AS DATE) = @Date
        AND (@StoreId IS NULL OR [STORE_ID] = @StoreId);

    -- 3. Hợp đồng quá hạn
    SELECT COUNT(*) AS OverdueContracts
    FROM [CD_CONTRACT]
    WHERE [IS_ACTIVE] = 1
        AND [STATUS] = 'overdue'
        AND (@StoreId IS NULL OR [STORE_ID] = @StoreId);

    -- 4. Hợp đồng chờ duyệt
    SELECT COUNT(*) AS PendingContracts
    FROM [CD_CONTRACT]
    WHERE [IS_ACTIVE] = 1
        AND [STATUS] = 'pending'
        AND (@StoreId IS NULL OR [STORE_ID] = @StoreId);

    -- 5. Hợp đồng sắp đáo hạn (trong 7 ngày tới)
    SELECT
        COUNT(*) AS DueSoonContracts,
        ISNULL(SUM([LOAN_AMOUNT] - [PAID_AMOUNT]), 0) AS DueSoonAmount
    FROM [CD_CONTRACT]
    WHERE [IS_ACTIVE] = 1
        AND [STATUS] = 'active'
        AND [DUE_DATE] BETWEEN @Date AND DATEADD(DAY, 7, @Date)
        AND (@StoreId IS NULL OR [STORE_ID] = @StoreId);
END
GO

-- ============================================================
-- SP: Cập nhật hợp đồng quá hạn (chạy hàng ngày qua SQL Agent Job)
-- ============================================================
CREATE OR ALTER PROCEDURE [dbo].[SP_UPDATE_OVERDUE_CONTRACTS]
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE [CD_CONTRACT]
    SET [STATUS] = 'overdue',
        [LAST_MODIFIED] = SYSDATETIME(),
        [MODIFIED_BY] = 'SYSTEM'
    WHERE [IS_ACTIVE] = 1
        AND [STATUS] = 'active'
        AND [DUE_DATE] < CAST(SYSDATETIME() AS DATE);

    SELECT @@ROWCOUNT AS UpdatedCount;
END
GO

PRINT N'✓ Tất cả stored procedures đã được tạo thành công.';
GO
