/**
 * Asset Service - CRUD tài sản qua DynamicData API
 * Bảng: CD_ASSET (UPPER_SNAKE_CASE trực tiếp)
 */

import { getRows, addRow, editRow, deleteRow } from '../api/dynamic-data.js';
import { TABLES } from '../config.js';

const T = TABLES.ASSET;

/** Lấy danh sách tài sản */
export async function getAssets(filter = {}) {
  let rows = await getRows(T, { condition: 'IS_ACTIVE=1', orderBy: 'CREATED_DATE DESC' });

  if (filter.type) rows = rows.filter((r) => r.TYPE === filter.type);
  if (filter.status) rows = rows.filter((r) => r.STATUS === filter.status);
  if (filter.search) {
    const s = filter.search.toLowerCase();
    rows = rows.filter(
      (r) =>
        (r.NAME || '').toLowerCase().includes(s) ||
        (r.ASSET_CODE || '').toLowerCase().includes(s) ||
        (r.CONTRACT_CODE || '').toLowerCase().includes(s) ||
        (r.CUSTOMER_NAME || '').toLowerCase().includes(s),
    );
  }

  const page = filter.page || 1;
  const pageSize = filter.pageSize || 20;
  const total = rows.length;
  const data = rows.slice((page - 1) * pageSize, page * pageSize);

  return { data, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
}

/** Lấy chi tiết 1 tài sản */
export async function getAssetById(id) {
  const rows = await getRows(T, { condition: `PR_KEY=${id} AND IS_ACTIVE=1` });
  if (!rows.length) throw new Error(`Tài sản #${id} không tồn tại`);
  return rows[0];
}

/** Tạo tài sản mới */
export async function createAsset(data) {
  data.STATUS = data.STATUS || 'in_storage';
  return addRow(T, data);
}

/** Cập nhật tài sản */
export async function updateAsset(data) {
  return editRow(T, data);
}

/** Xóa mềm tài sản */
export async function deleteAsset(id, version) {
  return deleteRow(T, { PR_KEY: Number(id), VERSION: version });
}
