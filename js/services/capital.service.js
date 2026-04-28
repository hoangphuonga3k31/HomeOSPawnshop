/**
 * Capital Service - CRUD huy động vốn qua DynamicData API
 * Bảng: CD_CAPITAL (UPPER_SNAKE_CASE trực tiếp)
 */

import { getRows, addRow, editRow, deleteRow } from '../api/dynamic-data.js';
import { TABLES } from '../config.js';

const T = TABLES.CAPITAL;

/** Lấy danh sách huy động vốn */
export async function getCapitals(filter = {}) {
  let rows = await getRows(T, { condition: 'IS_ACTIVE=1', orderBy: 'CREATED_DATE DESC' });

  if (filter.status) rows = rows.filter((r) => r.STATUS === filter.status);
  if (filter.search) {
    const s = filter.search.toLowerCase();
    rows = rows.filter(
      (r) =>
        (r.INVESTOR_NAME || '').toLowerCase().includes(s) ||
        (r.CODE || '').toLowerCase().includes(s),
    );
  }

  const page = filter.page || 1;
  const pageSize = filter.pageSize || 20;
  const total = rows.length;
  const data = rows.slice((page - 1) * pageSize, page * pageSize);

  return { data, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
}

/** Lấy chi tiết 1 khoản vốn */
export async function getCapitalById(id) {
  const rows = await getRows(T, { condition: `PR_KEY=${id} AND IS_ACTIVE=1` });
  if (!rows.length) throw new Error(`Khoản vốn #${id} không tồn tại`);
  return rows[0];
}

/** Tạo khoản vốn mới */
export async function createCapital(data) {
  data.INTEREST_OWED = 0;
  data.PAID_AMOUNT = 0;
  data.STATUS = 'active';
  return addRow(T, data);
}

/** Cập nhật khoản vốn */
export async function updateCapital(data) {
  return editRow(T, data);
}

/** Xóa mềm khoản vốn */
export async function deleteCapital(id, version) {
  return deleteRow(T, { PR_KEY: Number(id), VERSION: version });
}

/** Trả lãi (cập nhật PAID_AMOUNT) */
export async function payInterest(id, version, amount) {
  const current = await getCapitalById(id);
  return editRow(T, {
    PR_KEY: Number(id),
    VERSION: version,
    PAID_AMOUNT: Number(current.PAID_AMOUNT || 0) + amount,
  });
}

/** Tất toán khoản vốn */
export async function settleCapital(id, version) {
  return editRow(T, {
    PR_KEY: Number(id),
    VERSION: version,
    STATUS: 'settled',
  });
}
