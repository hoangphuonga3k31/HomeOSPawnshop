/**
 * Trang quản lý thu chi
 * Layout: Summary Cards → Tabs → Search → DataTable → Pagination + Create Modal
 */

import { getTransactions, getSummary, createTransaction, deleteTransaction } from '../services/transaction.service.js';
import { renderDataTable } from '../components/data-table.js';
import { renderPagination } from '../components/pagination.js';
import { renderTabs } from '../components/tabs.js';
import { renderSearchInput } from '../components/search-input.js';
import { openModal, closeModal } from '../components/modal.js';
import { refreshIcons } from '../components/layout.js';
import { formatCurrency, formatDate, escapeHtml } from '../utils/format.js';
import { $, delegate, debounce } from '../utils/dom.js';
import { showToast, confirmDelete } from '../utils/toast.js';

const TYPE_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'income', label: 'Thu' },
  { key: 'expense', label: 'Chi' },
];

const CATEGORIES = {
  income: ['Thu lãi', 'Thu gốc', 'Thu phí', 'Thu khác'],
  expense: ['Chi vốn', 'Chi lương', 'Chi thuê', 'Chi vận hành', 'Chi khác'],
};

let state = { data: [], summary: null, pagination: null, loading: true, typeFilter: 'all', search: '', page: 1 };
let cleanups = [];

/** Render badge loại giao dịch */
function renderTypeBadge(type) {
  if (type === 'income') return '<span class="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700">Thu</span>';
  if (type === 'expense') return '<span class="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-700">Chi</span>';
  return '<span class="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">---</span>';
}

/** Columns cho DataTable */
function getColumns() {
  return [
    { key: 'TRANSACTION_CODE', title: 'Mã GD', width: '120px' },
    { key: 'TYPE', title: 'Loại', width: '80px', align: 'center', render: (v) => renderTypeBadge(v) },
    { key: 'CATEGORY', title: 'Danh mục', render: (v) => escapeHtml(v) || '---' },
    { key: 'AMOUNT', title: 'Số tiền', align: 'right', render: (v, row) => {
      const color = row.TYPE === 'income' ? 'text-green-600' : 'text-red-600';
      const prefix = row.TYPE === 'income' ? '+' : '-';
      return `<span class="${color} font-medium">${prefix}${formatCurrency(v)}</span>`;
    }},
    { key: 'DESCRIPTION', title: 'Mô tả', render: (v) => escapeHtml(v) || '---' },
    { key: 'DATE', title: 'Ngày', align: 'center', width: '110px', render: (v) => formatDate(v) },
    {
      key: '_actions', title: '', width: '80px', align: 'center',
      render: (_, row) => `
        <div class="flex items-center justify-center gap-1">
          <button data-action="view" data-id="${row.PR_KEY}" class="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-teal-600" title="Xem">
            <i data-lucide="eye" class="w-4 h-4"></i>
          </button>
          <button data-action="delete" data-id="${row.PR_KEY}" class="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-red-600" title="Xóa">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>`,
    },
  ];
}

/** Render summary cards */
function renderSummaryCards() {
  const area = $('#summary-area');
  if (!area || !state.summary) return;
  const s = state.summary;
  area.innerHTML = `
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-6">
      <div class="rounded-xl border border-green-200 bg-green-50 p-4">
        <p class="text-xs font-medium text-green-600 uppercase tracking-wide">Tổng thu</p>
        <p class="mt-1 text-2xl font-bold text-green-700">${formatCurrency(s.totalIncome)} <span class="text-sm font-normal">đ</span></p>
      </div>
      <div class="rounded-xl border border-red-200 bg-red-50 p-4">
        <p class="text-xs font-medium text-red-600 uppercase tracking-wide">Tổng chi</p>
        <p class="mt-1 text-2xl font-bold text-red-700">${formatCurrency(s.totalExpense)} <span class="text-sm font-normal">đ</span></p>
      </div>
      <div class="rounded-xl border border-teal-200 bg-teal-50 p-4">
        <p class="text-xs font-medium text-teal-600 uppercase tracking-wide">Chênh lệch</p>
        <p class="mt-1 text-2xl font-bold ${s.balance >= 0 ? 'text-teal-700' : 'text-red-700'}">${s.balance >= 0 ? '+' : ''}${formatCurrency(s.balance)} <span class="text-sm font-normal">đ</span></p>
      </div>
    </div>
  `;
}

/** Load data */
async function loadData() {
  state.loading = true;
  renderTable();
  try {
    const [result, summary] = await Promise.all([
      getTransactions({
        type: state.typeFilter === 'all' ? undefined : state.typeFilter,
        search: state.search,
        page: state.page,
        pageSize: 20,
      }),
      getSummary(),
    ]);
    state.data = result.data;
    state.pagination = result.pagination;
    state.summary = summary;
  } catch (e) {
    showToast('Lỗi tải dữ liệu: ' + e.message, 'error');
    state.data = [];
    state.pagination = null;
    state.summary = null;
  }
  state.loading = false;
  renderSummaryCards();
  renderTable();
  refreshIcons();
}

/** Render table + pagination */
function renderTable() {
  const tableArea = $('#table-area');
  const paginationArea = $('#pagination-area');
  if (!tableArea) return;

  const startIndex = state.pagination ? (state.pagination.page - 1) * state.pagination.pageSize : 0;
  tableArea.innerHTML = renderDataTable(getColumns(), state.data, {
    startIndex, loading: state.loading, emptyText: 'Không có giao dịch nào',
  });

  if (paginationArea && state.pagination) {
    paginationArea.innerHTML = renderPagination(state.pagination.page, state.pagination.totalPages);
  }
  refreshIcons();
}

/** Mở modal xem chi tiết */
function showDetail(row) {
  openModal(`Giao dịch: ${escapeHtml(row.TRANSACTION_CODE || '')}`, `
    <div class="space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <div><p class="text-xs text-gray-400">Mã GD</p><p class="font-medium">${escapeHtml(row.TRANSACTION_CODE || '')}</p></div>
        <div><p class="text-xs text-gray-400">Loại</p><p>${renderTypeBadge(row.TYPE)}</p></div>
        <div><p class="text-xs text-gray-400">Danh mục</p><p class="font-medium">${escapeHtml(row.CATEGORY) || '---'}</p></div>
        <div><p class="text-xs text-gray-400">Số tiền</p><p class="font-medium ${row.TYPE === 'income' ? 'text-green-600' : 'text-red-600'}">${row.TYPE === 'income' ? '+' : '-'}${formatCurrency(row.AMOUNT)} đ</p></div>
        <div><p class="text-xs text-gray-400">Ngày</p><p class="font-medium">${formatDate(row.DATE)}</p></div>
        <div><p class="text-xs text-gray-400">Ngày tạo</p><p class="font-medium">${formatDate(row.CREATED_DATE)}</p></div>
      </div>
      ${row.DESCRIPTION ? `<div><p class="text-xs text-gray-400">Mô tả</p><p class="text-sm">${escapeHtml(row.DESCRIPTION)}</p></div>` : ''}
      ${row.CONTRACT_CODE ? `<div><p class="text-xs text-gray-400">Mã HĐ liên quan</p><p class="text-sm font-medium">${escapeHtml(row.CONTRACT_CODE)}</p></div>` : ''}
    </div>
  `, { size: 'lg' });
}

/** Mở modal tạo mới */
function showCreateModal() {
  openModal('Thêm giao dịch thu chi', `
    <form id="create-form" class="space-y-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Loại giao dịch *</label>
        <select name="TYPE" id="transaction-type" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm">
          <option value="income">Thu</option>
          <option value="expense">Chi</option>
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Danh mục</label>
        <select name="CATEGORY" id="transaction-category" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm">
          ${CATEGORIES.income.map((c) => `<option value="${c}">${c}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Số tiền *</label>
        <input type="number" name="AMOUNT" min="1" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Nhập số tiền..." />
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Mô tả *</label>
        <textarea name="DESCRIPTION" rows="2" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Mô tả giao dịch..."></textarea>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Ngày</label>
        <input type="date" name="DATE" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" value="${new Date().toISOString().split('T')[0]}" />
      </div>
      <div class="flex justify-end gap-2 border-t pt-4">
        <button type="button" id="btn-cancel-create" class="rounded-lg border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50">Hủy</button>
        <button type="submit" class="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700">Tạo giao dịch</button>
      </div>
    </form>
  `);

  // Cập nhật danh mục theo loại giao dịch
  const typeSelect = $('#transaction-type');
  const categorySelect = $('#transaction-category');
  typeSelect.onchange = () => {
    const cats = CATEGORIES[typeSelect.value] || [];
    categorySelect.innerHTML = cats.map((c) => `<option value="${c}">${c}</option>`).join('');
  };

  $('#btn-cancel-create').onclick = closeModal;
  $('#create-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = Object.fromEntries(fd.entries());
    data.AMOUNT = Number(data.AMOUNT);
    try {
      await createTransaction(data);
      showToast('Tạo giao dịch thành công');
      closeModal();
      loadData();
    } catch (err) {
      showToast('Lỗi: ' + err.message, 'error');
    }
  };
}

/** Render page */
export async function render(container) {
  state = { data: [], summary: null, pagination: null, loading: true, typeFilter: 'all', search: '', page: 1 };
  cleanups = [];

  container.innerHTML = `
    <div class="mb-1">
      <h1 class="text-2xl font-bold text-gray-900">Thu chi</h1>
      <p class="text-sm text-gray-500">Quản lý giao dịch thu chi</p>
    </div>
    <div id="summary-area" class="mt-4"></div>
    <div class="mb-4" id="tabs-area">${renderTabs(TYPE_TABS, state.typeFilter)}</div>
    <div class="mb-4 flex items-center justify-between gap-4">
      <div class="max-w-sm flex-1">${renderSearchInput('', 'Tìm theo mã GD, mô tả...')}</div>
      <button id="btn-create" class="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700">
        <i data-lucide="plus" class="w-4 h-4"></i> Thêm mới
      </button>
    </div>
    <div id="table-area"></div>
    <div id="pagination-area"></div>
  `;

  // Bind events
  cleanups.push(delegate(container, 'click', '[data-tab-key]', (e, el) => {
    state.typeFilter = el.dataset.tabKey;
    state.page = 1;
    $('#tabs-area').innerHTML = renderTabs(TYPE_TABS, state.typeFilter);
    loadData();
  }));

  const searchHandler = debounce((val) => { state.search = val; state.page = 1; loadData(); }, 400);
  cleanups.push(delegate(container, 'input', '#search-input', (e) => searchHandler(e.target.value)));

  cleanups.push(delegate(container, 'click', '[data-page-action]', (e, el) => {
    if (el.dataset.pageAction === 'prev' && state.page > 1) { state.page--; loadData(); }
    if (el.dataset.pageAction === 'next' && state.pagination && state.page < state.pagination.totalPages) { state.page++; loadData(); }
  }));

  cleanups.push(delegate(container, 'click', '[data-action]', (e, el) => {
    const id = el.dataset.id;
    const row = state.data.find((r) => String(r.PR_KEY) === String(id));
    if (!row) return;
    if (el.dataset.action === 'view') showDetail(row);
    if (el.dataset.action === 'delete') {
      confirmDelete('Xóa giao dịch?', `Xóa giao dịch ${row.TRANSACTION_CODE || ''}?`).then((ok) => {
        if (ok) deleteTransaction(row.PR_KEY, row.VERSION).then(() => { showToast('Đã xóa'); loadData(); }).catch((err) => showToast('Lỗi: ' + err.message, 'error'));
      });
    }
  }));

  cleanups.push(delegate(container, 'click', 'tr[data-row-id]', (e, el) => {
    if (e.target.closest('[data-action]')) return;
    const id = el.dataset.rowId;
    const row = state.data.find((r) => String(r.PR_KEY) === String(id));
    if (row) showDetail(row);
  }));

  $('#btn-create').onclick = showCreateModal;

  await loadData();
}

export function destroy() {
  cleanups.forEach((fn) => fn());
  cleanups = [];
}
