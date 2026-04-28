/**
 * Customer Service - CRUD khách hàng qua DynamicData API
 * Bảng: CD_CUSTOMER (UPPER_SNAKE_CASE trực tiếp)
 */

import { getRows, addRow, editRow, deleteRow } from '../api/dynamic-data.js';
import { TABLES } from '../config.js';

const T = TABLES.CUSTOMER;

/** Lấy danh sách khách hàng (client-side search + pagination) */
export async function getCustomers(filter = {}) {
  let rows = await getRows(T, { condition: 'IS_ACTIVE=1', orderBy: 'CREATED_DATE DESC' });

  if (filter.search) {
    const s = filter.search.toLowerCase();
    rows = rows.filter(
      (r) =>
        (r.FULL_NAME || '').toLowerCase().includes(s) ||
        (r.PHONE || '').toLowerCase().includes(s) ||
        (r.ID_NUMBER || '').toLowerCase().includes(s),
    );
  }

  const page = filter.page || 1;
  const pageSize = filter.pageSize || 20;
  const total = rows.length;
  const data = rows.slice((page - 1) * pageSize, page * pageSize);

  return { data, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
}

/** Lấy chi tiết 1 khách hàng */
export async function getCustomerById(id) {
  const rows = await getRows(T, { condition: `PR_KEY=${id} AND IS_ACTIVE=1` });
  if (!rows.length) throw new Error(`Khách hàng #${id} không tồn tại`);
  return rows[0];
}

/** Tạo khách hàng mới */
export async function createCustomer(data) {
  data.TOTAL_CONTRACTS = 0;
  return addRow(T, data);
}

/** Cập nhật khách hàng */
export async function updateCustomer(data) {
  return editRow(T, data);
}

/** Xóa mềm khách hàng */
export async function deleteCustomer(id, version) {
  return deleteRow(T, { PR_KEY: Number(id), VERSION: version });
}

/** Tìm khách hàng nhanh (autocomplete - top 10) */
export async function searchCustomers(query) {
  let rows = await getRows(T, { condition: 'IS_ACTIVE=1' });

  if (query) {
    const s = query.toLowerCase();
    rows = rows.filter(
      (r) =>
        (r.FULL_NAME || '').toLowerCase().includes(s) ||
        (r.PHONE || '').toLowerCase().includes(s) ||
        (r.ID_NUMBER || '').toLowerCase().includes(s),
    );
  }

  return rows.slice(0, 10);
}
