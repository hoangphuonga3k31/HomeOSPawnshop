/**
 * CamDoHomeOS - Tạo database
 * MSSQL Server 2019+
 *
 * Chạy script này trước tiên để tạo database.
 * Sau đó chạy 002_create_tables.sql trong context database CamDoHomeOS.
 */

USE [master];
GO

-- Tạo database nếu chưa tồn tại
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'CamDoHomeOS')
BEGIN
    CREATE DATABASE [CamDoHomeOS]
    COLLATE Vietnamese_CI_AS;
END
GO

USE [CamDoHomeOS];
GO

-- Collation mặc định hỗ trợ tiếng Việt, case-insensitive
-- Vietnamese_CI_AS: Vietnamese, Case-Insensitive, Accent-Sensitive
