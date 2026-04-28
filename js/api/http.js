/**
 * HTTP layer - fetch wrapper với JWT authentication
 * Dùng cho tất cả API calls tới HomeOS DynamicData
 */

import { BASE_URL, DB_LINK } from '../config.js';

/** Lấy headers với JWT token */
export function getHeaders() {
  const token = localStorage.getItem('jwt_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

/** Lấy thông tin user hiện tại từ JWT token */
export function getCurrentUserId() {
  try {
    const token = localStorage.getItem('jwt_token');
    if (!token) return 'SYSTEM';
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.userId || payload.username || 'SYSTEM';
  } catch {
    return 'SYSTEM';
  }
}

/** Lấy tên user hiện tại từ JWT token */
export function getCurrentUserName() {
  try {
    const token = localStorage.getItem('jwt_token');
    if (!token) return 'Người dùng';
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.fullName || payload.username || 'Người dùng';
  } catch {
    return 'Người dùng';
  }
}

/**
 * Trích xuất rows từ response DynamicData (nhiều format khác nhau)
 * - Array trực tiếp: [row1, row2, ...]
 * - Object có data: { data: [...] }
 * - Object có key bất kỳ chứa array
 */
export function extractRows(result) {
  if (Array.isArray(result)) return result;
  if (result && result.data && Array.isArray(result.data)) return result.data;
  if (result && typeof result === 'object') {
    for (const key of Object.keys(result)) {
      if (Array.isArray(result[key]) && result[key].length > 0) {
        return result[key];
      }
    }
  }
  return [];
}

/** GET request */
export async function apiGet(url) {
  const res = await fetch(url, { headers: getHeaders() });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(txt || `HTTP ${res.status}`);
  }
  return res.json();
}

/** POST request */
export async function apiPost(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(txt || `HTTP ${res.status}`);
  }
  const result = await res.json();

  // Kiểm tra lỗi trong response body
  if (result && result.success === false) {
    throw new Error(result.error || result.message || 'Thao tác thất bại');
  }
  if (result && typeof result.error === 'string' && result.error) {
    throw new Error(result.error);
  }

  return result;
}

/** Build URL cho DynamicData API với linkCode */
export function buildUrl(tableName, queryParams = {}) {
  const params = new URLSearchParams();
  params.set('linkCode', DB_LINK);
  for (const [key, value] of Object.entries(queryParams)) {
    if (value != null && value !== '') {
      params.set(key, String(value));
    }
  }
  return `${BASE_URL}/api/data/${tableName}?${params.toString()}`;
}

/** Build URL cho SQL query */
export function buildSqlUrl() {
  return `${BASE_URL}/api/database-links/${DB_LINK}/query`;
}
