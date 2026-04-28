/**
 * DataTable - bảng dữ liệu generic
 * Hỗ trợ: STT tự động, custom render, loading, empty state, row click
 */

import { escapeHtml } from '../utils/format.js';

const ALIGN_CLASS = { left: 'text-left', center: 'text-center', right: 'text-right' };

/**
 * Render bảng dữ liệu
 * @param {Array<{ key: string, title: string, render?: Function, width?: string, align?: string }>} columns
 * @param {Array<object>} data
 * @param {{ startIndex?: number, emptyText?: string, loading?: boolean, rowIdKey?: string }} opts
 * @returns {string} HTML string
 */
export function renderDataTable(columns, data, opts = {}) {
  const { startIndex = 0, emptyText = 'Không có dữ liệu', loading = false, rowIdKey = 'PR_KEY' } = opts;

  if (loading) {
    return `
      <div class="flex items-center justify-center py-16">
        <div class="spinner"></div>
      </div>`;
  }

  if (!data || data.length === 0) {
    return `
      <div class="flex flex-col items-center justify-center py-16 text-gray-400">
        <i data-lucide="inbox" class="w-12 h-12 mb-3"></i>
        <p class="text-sm">${emptyText}</p>
      </div>`;
  }

  // Header
  let thead = `<th class="px-3 py-3 text-center w-12">STT</th>`;
  for (const col of columns) {
    const align = ALIGN_CLASS[col.align || 'left'];
    const w = col.width ? `style="width:${col.width}"` : '';
    thead += `<th class="px-3 py-3 ${align}" ${w}>${col.title}</th>`;
  }

  // Body
  let tbody = '';
  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const rowId = row[rowIdKey] ?? i;
    tbody += `<tr class="bg-white hover:bg-gray-50 cursor-pointer" data-row-id="${rowId}" data-row-index="${i}">`;
    tbody += `<td class="px-3 py-3 text-center text-gray-400">${startIndex + i + 1}</td>`;

    for (const col of columns) {
      const align = ALIGN_CLASS[col.align || 'left'];
      const value = row[col.key];
      const cell = col.render ? col.render(value, row, i) : escapeHtml(value);
      tbody += `<td class="px-3 py-3 ${align}">${cell ?? ''}</td>`;
    }

    tbody += '</tr>';
  }

  return `
    <div class="overflow-x-auto rounded-lg border border-gray-200">
      <table class="w-full text-sm">
        <thead class="bg-gray-50 text-xs uppercase text-gray-500">
          <tr>${thead}</tr>
        </thead>
        <tbody class="divide-y divide-gray-100">
          ${tbody}
        </tbody>
      </table>
    </div>`;
}
