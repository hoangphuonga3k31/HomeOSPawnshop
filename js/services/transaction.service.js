/**
 * Transaction Service - CRUD giao dịch thu chi qua DynamicData API
 * Bảng: CD_TRANSACTION (UPPER_SNAKE_CASE trực tiếp)
 */

import { getRows, addRow, deleteRow } from '../api/dynamic-data.js';
import { TABLES } from '../config.js';

const T = TABLES.TRANSACTION;

/** Lấy danh sách giao dịch */
export async function getTransactions(filter = {}) {
  let rows = await getRows(T, { condition: 'IS_ACTIVE=1', orderBy: 'CREATED_DATE DESC' });

  if (filter.type) rows = rows.filter((r) => r.TYPE === filter.type);
  if (filter.category) rows = rows.filter((r) => r.CATEGORY === filter.category);
  if (filter.startDate) rows = rows.filter((r) => (r.DATE || r.CREATED_DATE) >= filter.startDate);
  if (filter.endDate) rows = rows.filter((r) => (r.DATE || r.CREATED_DATE) <= filter.endDate);
  if (filter.search) {
    const s = filter.search.toLowerCase();
    rows = rows.filter(
      (r) =>
        (r.DESCRIPTION || '').toLowerCase().includes(s) ||
        (r.TRANSACTION_CODE || '').toLowerCase().includes(s) ||
        (r.CONTRACT_CODE || '').toLowerCase().includes(s),
    );
  }

  const page = filter.page || 1;
  const pageSize = filter.pageSize || 20;
  const total = rows.length;
  const data = rows.slice((page - 1) * pageSize, page * pageSize);

  return { data, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
}

/** Lấy tổng thu/chi */
export async function getSummary(startDate, endDate) {
  let rows = await getRows(T, { condition: 'IS_ACTIVE=1' });

  if (startDate) rows = rows.filter((r) => (r.DATE || r.CREATED_DATE) >= startDate);
  if (endDate) rows = rows.filter((r) => (r.DATE || r.CREATED_DATE) <= endDate);

  let totalIncome = 0;
  let totalExpense = 0;
  for (const r of rows) {
    if (r.TYPE === 'income') totalIncome += Number(r.AMOUNT || 0);
    else totalExpense += Number(r.AMOUNT || 0);
  }

  return { totalIncome, totalExpense, balance: totalIncome - totalExpense };
}

/** Tạo giao dịch mới */
export async function createTransaction(data) {
  return addRow(T, data);
}

/** Xóa mềm giao dịch */
export async function deleteTransaction(id, version) {
  return deleteRow(T, { PR_KEY: Number(id), VERSION: version });
}
