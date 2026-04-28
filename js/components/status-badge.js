/**
 * Badge trạng thái hợp đồng - hiển thị màu sắc theo status
 */

import { STATUS_LABELS } from '../config.js';

const BADGE_STYLES = {
  pending: 'bg-amber-100 text-amber-700',
  active: 'bg-blue-100 text-blue-700',
  overdue: 'bg-red-100 text-red-700',
  settled: 'bg-green-100 text-green-700',
  liquidated: 'bg-gray-100 text-gray-600',
};

/** Render badge HTML cho trạng thái */
export function renderStatusBadge(status) {
  const label = STATUS_LABELS[status] || status;
  const style = BADGE_STYLES[status] || 'bg-gray-100 text-gray-600';
  return `<span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${style}">${label}</span>`;
}

/** Render badge cho loại giao dịch */
export function renderTypeBadge(type) {
  const map = {
    income: { label: 'Thu', style: 'bg-green-100 text-green-700' },
    expense: { label: 'Chi', style: 'bg-red-100 text-red-700' },
  };
  const item = map[type] || { label: type, style: 'bg-gray-100 text-gray-600' };
  return `<span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${item.style}">${item.label}</span>`;
}

/** Render badge cho trạng thái tài sản */
export function renderAssetStatusBadge(status) {
  const map = {
    in_storage: { label: 'Đang giữ', style: 'bg-blue-100 text-blue-700' },
    returned: { label: 'Đã trả', style: 'bg-green-100 text-green-700' },
    liquidated: { label: 'Đã thanh lý', style: 'bg-gray-100 text-gray-600' },
  };
  const item = map[status] || { label: status, style: 'bg-gray-100 text-gray-600' };
  return `<span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${item.style}">${item.label}</span>`;
}
