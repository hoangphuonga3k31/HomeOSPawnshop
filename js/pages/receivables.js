/**
 * Trang nợ phải thu - hợp đồng cần thu tiền
 * Layout: Summary Cards → Tabs → Search → DataTable → Pagination + Payment Modal
 */

import { getReceivables, makePayment } from '../services/contract.service.js';
import { renderDataTable } from '../components/data-table.js';
import { renderPagination } from '../components/pagination.js';
import { renderTabs } from '../components/tabs.js';
import { renderSearchInput } from '../components/search-input.js';
import { renderStatusBadge } from '../components/status-badge.js';
import { openModal, closeModal } from '../components/modal.js';
import { refreshIcons } from '../components/layout.js';
import { formatCurrency, formatDate, escapeHtml } from '../utils/format.js';
import { $, delegate, debounce } from '../utils/dom.js';
import { showToast } from '../utils/toast.js';
import { TYPE_LABELS } from '../config.js';

const PERIOD_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'overdue', label: 'Quá hạn' },
  { key: 'today', label: 'Hôm nay' },
  { key: 'this_week', label: 'Tuần này' },
];

let state = { data: [], summary: null, pagination: null, loading: true, period: 'all', search: '', page: 1 };
let cleanups = [];

/** Columns cho DataTable */
function getColumns() {
  return [
    { key: 'CONTRACT_CODE', title: 'Mã HĐ', width: '120px' },
    { key: 'CUSTOMER_NAME', title: 'Khách hàng' },
    { key: 'CONTRACT_TYPE', title: 'Loại HĐ', render: (v) => TYPE_LABELS[v] || v },
    { key: 'LOAN_AMOUNT', title: 'Số tiền vay', align: 'right', render: (v) => formatCurrency(v) },
    { key: 'PAID_AMOUNT', title: 'Đã trả', align: 'right', render: (v) => formatCurrency(v) },
    { key: 'DUE_DATE', title: 'Ngày đáo hạn', align: 'center', render: (v) => formatDate(v) },
    { key: 'STATUS', title: 'Trạng thái', align: 'center', render: (v) => renderStatusBadge(v) },
    {
      key: '_actions', title: '', width: '80px', align: 'center',
      render: (_, row) => `
        <div class="flex items-center justify-center">
          <button data-action="pay" data-id="${row.PR_KEY}" class="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-green-600" title="Thu tiền">
            <i data-lucide="banknote" class="w-4 h-4"></i>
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
      <div class="rounded-xl border border-red-200 bg-red-50 p-4">
        <p class="text-xs font-medium text-red-600 uppercase tracking-wide">Quá hạn</p>
        <p class="mt-1 text-2xl font-bold text-red-700">${s.overdueCount} <span class="text-sm font-normal">hợp đồng</span></p>
        <p class="mt-1 text-sm text-red-600">${formatCurrency(s.overdueAmount)} đ</p>
      </div>
      <div class="rounded-xl border border-amber-200 bg-amber-50 p-4">
        <p class="text-xs font-medium text-amber-600 uppercase tracking-wide">Đến hạn hôm nay</p>
        <p class="mt-1 text-2xl font-bold text-amber-700">${s.dueTodayCount} <span class="text-sm font-normal">hợp đồng</span></p>
        <p class="mt-1 text-sm text-amber-600">${formatCurrency(s.dueTodayAmount)} đ</p>
      </div>
      <div class="rounded-xl border border-blue-200 bg-blue-50 p-4">
        <p class="text-xs font-medium text-blue-600 uppercase tracking-wide">Đến hạn tuần này</p>
        <p class="mt-1 text-2xl font-bold text-blue-700">${s.dueThisWeekCount} <span class="text-sm font-normal">hợp đồng</span></p>
        <p class="mt-1 text-sm text-blue-600">${formatCurrency(s.dueThisWeekAmount)} đ</p>
      </div>
    </div>
  `;
}

/** Load data */
async function loadData() {
  state.loading = true;
  renderTable();
  try {
    const result = await getReceivables({
      period: state.period,
      search: state.search,
      page: state.page,
      pageSize: 20,
    });
    state.data = result.data;
    state.summary = result.summary;
    state.pagination = result.pagination;
  } catch (e) {
    showToast('Lỗi tải dữ liệu: ' + e.message, 'error');
    state.data = [];
    state.summary = null;
    state.pagination = null;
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
    startIndex, loading: state.loading, emptyText: 'Không có hợp đồng nào cần thu',
  });

  if (paginationArea && state.pagination) {
    paginationArea.innerHTML = renderPagination(state.pagination.page, state.pagination.totalPages);
  }
  refreshIcons();
}

/** Mở modal thu tiền */
function showPaymentModal(row) {
  const remaining = Number(row.LOAN_AMOUNT || 0) - Number(row.PAID_AMOUNT || 0);
  openModal('Thu tiền --- ' + row.CONTRACT_CODE, `
    <form id="payment-form" class="space-y-4">
      <div class="rounded-lg bg-gray-50 p-3 text-sm">
        <p>Khách hàng: <strong>${escapeHtml(row.CUSTOMER_NAME)}</strong></p>
        <p>Loại HĐ: <strong>${TYPE_LABELS[row.CONTRACT_TYPE] || row.CONTRACT_TYPE}</strong></p>
        <p>Còn lại: <strong class="text-red-600">${formatCurrency(remaining)} đ</strong></p>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Loại thanh toán</label>
        <select name="paymentType" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm">
          <option value="interest">Tiền lãi</option>
          <option value="principal">Tiền gốc</option>
          <option value="both">Cả gốc + lãi</option>
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Số tiền *</label>
        <input type="number" name="amount" min="1" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Nhập số tiền..." />
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
        <input type="text" name="note" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Ghi chú (tuỳ chọn)" />
      </div>
      <div class="flex justify-end gap-2 border-t pt-4">
        <button type="button" id="btn-cancel-pay" class="rounded-lg border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50">Hủy</button>
        <button type="submit" class="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Xác nhận</button>
      </div>
    </form>
  `);

  $('#btn-cancel-pay').onclick = closeModal;
  $('#payment-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await makePayment({
        contractId: row.PR_KEY,
        version: row.VERSION,
        amount: Number(fd.get('amount')),
        paymentType: fd.get('paymentType'),
        note: fd.get('note'),
      });
      showToast('Thanh toán thành công');
      closeModal();
      loadData();
    } catch (err) {
      showToast('Lỗi: ' + err.message, 'error');
    }
  };
}

/** Render page */
export async function render(container) {
  state = { data: [], summary: null, pagination: null, loading: true, period: 'all', search: '', page: 1 };
  cleanups = [];

  container.innerHTML = `
    <div class="mb-1">
      <h1 class="text-2xl font-bold text-gray-900">Nợ phải thu</h1>
      <p class="text-sm text-gray-500">Danh sách hợp đồng cần thu tiền</p>
    </div>
    <div id="summary-area" class="mt-4"></div>
    <div class="mb-4" id="tabs-area">${renderTabs(PERIOD_TABS, state.period)}</div>
    <div class="mb-4 flex items-center justify-between gap-4">
      <div class="max-w-sm flex-1">${renderSearchInput('', 'Tìm theo tên KH, mã HĐ...')}</div>
    </div>
    <div id="table-area"></div>
    <div id="pagination-area"></div>
  `;

  // Bind events
  cleanups.push(delegate(container, 'click', '[data-tab-key]', (e, el) => {
    state.period = el.dataset.tabKey;
    state.page = 1;
    $('#tabs-area').innerHTML = renderTabs(PERIOD_TABS, state.period);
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
    if (el.dataset.action === 'pay') showPaymentModal(row);
  }));

  await loadData();
}

export function destroy() {
  cleanups.forEach((fn) => fn());
  cleanups = [];
}
