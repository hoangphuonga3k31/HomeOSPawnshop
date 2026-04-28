/**
 * DynamicData API - CRUD operations cho CSDL vệ tinh HomeOS
 * Tất cả requests gửi kèm linkCode
 */

import { apiGet, apiPost, extractRows, buildUrl, buildSqlUrl, getHeaders, getCurrentUserId } from './http.js';

/**
 * Lấy danh sách rows từ 1 bảng
 * @param {string} table - Tên bảng (vd: 'CD_CONTRACT')
 * @param {object} opts - { condition?, top?, orderBy? }
 * @returns {Promise<object[]>} Mảng rows
 */
export async function getRows(table, opts = {}) {
  const url = buildUrl(table, {
    condition: opts.condition || undefined,
    top: opts.top || undefined,
    orderBy: opts.orderBy || undefined,
  });
  const result = await apiGet(url);
  return extractRows(result);
}

/**
 * Thêm mới 1 row
 * @param {string} table - Tên bảng
 * @param {object} data - Dữ liệu row (UPPER_SNAKE_CASE)
 */
export async function addRow(table, data) {
  const url = buildUrl(table);
  data.CREATED_DATE = data.CREATED_DATE || new Date().toISOString();
  data.CREATED_BY = data.CREATED_BY || getCurrentUserId();
  return apiPost(url, { operation: 'ADD', data });
}

/**
 * Cập nhật 1 row (gửi kèm VERSION cho optimistic locking)
 * @param {string} table - Tên bảng
 * @param {object} data - Dữ liệu cập nhật (phải có PR_KEY + VERSION)
 */
export async function editRow(table, data) {
  const url = buildUrl(table);
  data.LAST_MODIFIED = new Date().toISOString();
  data.MODIFIED_BY = data.MODIFIED_BY || getCurrentUserId();
  return apiPost(url, { operation: 'EDIT', data });
}

/**
 * Xóa 1 row
 * @param {string} table - Tên bảng
 * @param {object} data - { PR_KEY, VERSION }
 */
export async function deleteRow(table, data) {
  const url = buildUrl(table);
  return apiPost(url, { operation: 'DELETE', data });
}

/**
 * Thực thi SQL trực tiếp (cho JOIN, aggregate, query phức tạp)
 * @param {string} query - Câu SQL
 * @param {number} maxRows - Giới hạn số dòng
 */
export async function sqlExec(query, maxRows) {
  const url = buildSqlUrl();
  const body = { query, confirmDangerous: true };
  if (maxRows) body.maxRows = maxRows;
  const result = await apiPost(url, body);
  return extractRows(result);
}

/**
 * Escape giá trị cho SQL query
 * Dùng khi cần build SQL thủ công (sqlExec)
 */
export function sqlVal(v) {
  if (v === null || v === undefined || v === '') return 'NULL';
  if (typeof v === 'number' && !isNaN(v)) return String(v);
  if (typeof v === 'boolean') return v ? '1' : '0';
  return "N'" + String(v).replace(/'/g, "''") + "'";
}
