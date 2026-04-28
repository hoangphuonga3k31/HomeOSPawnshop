/**
 * Cấu hình chung cho ứng dụng
 * DB_LINK: thay bằng linkCode thật khi deploy lên HomeOS
 */

export const DB_LINK = 'YOUR_LINK_CODE';
export const BASE_URL = 'https://trade.homeos.vn';

/** Tên bảng trong CSDL */
export const TABLES = {
  CONTRACT: 'CD_CONTRACT',
  PAYMENT: 'CD_PAYMENT',
  CUSTOMER: 'CD_CUSTOMER',
  CAPITAL: 'CD_CAPITAL',
  CAPITAL_PAYMENT: 'CD_CAPITAL_PAYMENT',
  TRANSACTION: 'CD_TRANSACTION',
  ASSET: 'CD_ASSET',
  USER: 'SYS_USER',
  STORE: 'SYS_STORE',
  SETTING: 'SYS_SETTING',
};

/** Cột khóa chính của từng bảng */
export const ID_MAP = {
  CD_CONTRACT: 'PR_KEY',
  CD_PAYMENT: 'PR_KEY',
  CD_CUSTOMER: 'PR_KEY',
  CD_CAPITAL: 'PR_KEY',
  CD_CAPITAL_PAYMENT: 'PR_KEY',
  CD_TRANSACTION: 'PR_KEY',
  CD_ASSET: 'PR_KEY',
  SYS_USER: 'PR_KEY',
};

/** Trạng thái hợp đồng */
export const CONTRACT_STATUS = {
  PENDING: 'pending',
  ACTIVE: 'active',
  OVERDUE: 'overdue',
  SETTLED: 'settled',
  LIQUIDATED: 'liquidated',
};

/** Loại hợp đồng */
export const CONTRACT_TYPE = {
  PAWN: 'pawn',
  UNSECURED_LOAN: 'unsecured_loan',
  INSTALLMENT: 'installment',
};

/** Label tiếng Việt cho trạng thái */
export const STATUS_LABELS = {
  pending: 'Chờ duyệt',
  active: 'Đang vay',
  overdue: 'Quá hạn',
  settled: 'Đã tất toán',
  liquidated: 'Đã thanh lý',
};

/** Label tiếng Việt cho loại HĐ */
export const TYPE_LABELS = {
  pawn: 'Cầm đồ',
  unsecured_loan: 'Tín chấp',
  installment: 'Trả góp',
};
