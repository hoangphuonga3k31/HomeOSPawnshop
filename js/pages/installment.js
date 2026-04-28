/**
 * Trang danh sách hợp đồng Trả góp
 * Cùng pattern với pawn.js, khác columns + fields cho trả góp
 */

import { getContracts, createContract, updateContract, deleteContract, makePayment, settleContract } from '../services/contract.service.js';
import { searchCustomers } from '../services/customer.service.js';
import { renderDataTable } from '../components/data-table.js';
import { renderPagination } from '../components/pagination.js';
import { renderTabs } from '../components/tabs.js';
import { renderSearchInput } from '../components/search-input.js';
import { renderStatusBadge } from '../components/status-badge.js';
import { openModal, closeModal } from '../components/modal.js';
import { refreshIcons } from '../components/layout.js';
import { formatCurrency, formatDate, escapeHtml } from '../utils/format.js';
import { $, delegate, debounce } from '../utils/dom.js';
import { showToast, confirmDelete, confirmAction } from '../utils/toast.js';
import { TYPE_LABELS } from '../config.js';

const STATUS_TABS = [
  { key: 'active', label: 'Đang vay' },
  { key: 'all', label: 'Tất cả' },
  { key: 'settled', label: 'Đã tất toán' },
  { key: 'overdue', label: 'Quá hạn' },
];

const CONTRACT_TYPE = 'installment';
const PAGE_TITLE = 'Trả góp';
const PAGE_SUBTITLE = 'Quản lý hợp đồng trả góp';

/** Map giá trị kỳ hạn sang nhãn tiếng Việt */
const PERIOD_LABELS = { daily: 'Ngày', weekly: 'Tuần', monthly: 'Tháng' };

let state = { data: [], pagination: null, loading: true, statusFilter: 'active', search: '', page: 1 };
let cleanups = [];

/** Columns cho DataTable */
function getColumns() {
  return [
    { key: 'CONTRACT_CODE', title: 'Mã HĐ', width: '120px' },
    { key: 'CUSTOMER_NAME', title: 'Khách hàng' },
    { key: 'LOAN_AMOUNT', title: 'Số tiền vay', align: 'right', render: (v) => formatCurrency(v) },
    { key: 'INSTALLMENT_AMOUNT', title: 'Tiền góp/kỳ', align: 'right', render: (v) => formatCurrency(v) },
    { key: 'INSTALLMENT_PERIOD', title: 'Kỳ hạn', render: (v) => PERIOD_LABELS[v] || v || '—' },
    {
      key: 'PAID_INSTALLMENTS', title: 'Đã góp',
      render: (v, row) => `${Number(v || 0)}/${Number(row.TOTAL_INSTALLMENTS || 0)}`,
    },
    { key: 'START_DATE', title: 'Ngày vay', align: 'center', render: (v) => formatDate(v) },
    { key: 'STATUS', title: 'Trạng thái', align: 'center', render: (v) => renderStatusBadge(v) },
    {
      key: '_actions', title: '', width: '140px', align: 'center',
      render: (_, row) => `
        <div class="flex items-center justify-center gap-1">
          <button data-action="view" data-id="${row.PR_KEY}" class="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-teal-600" title="Xem">
            <i data-lucide="eye" class="w-4 h-4"></i>
          </button>
          ${row.STATUS === 'active' || row.STATUS === 'overdue' ? `
            <button data-action="pay" data-id="${row.PR_KEY}" class="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-green-600" title="Thu tiền">
              <i data-lucide="banknote" class="w-4 h-4"></i>
            </button>` : ''}
        </div>`,
    },
  ];
}

/** Load data */
async function loadData() {
  state.loading = true;
  renderTable();
  try {
    const filter = { contractType: CONTRACT_TYPE, status: state.statusFilter === 'all' ? undefined : state.statusFilter, search: state.search, page: state.page, pageSize: 20 };
    const result = await getContracts(filter);
    state.data = result.data;
    state.pagination = result.pagination;
  } catch (e) { showToast('Lỗi tải dữ liệu: ' + e.message, 'error'); state.data = []; state.pagination = null; }
  state.loading = false;
  renderTable();
  refreshIcons();
}

/** Render table + pagination */
function renderTable() {
  const tableArea = $('#table-area');
  const paginationArea = $('#pagination-area');
  if (!tableArea) return;
  const startIndex = state.pagination ? (state.pagination.page - 1) * state.pagination.pageSize : 0;
  tableArea.innerHTML = renderDataTable(getColumns(), state.data, { startIndex, loading: state.loading, emptyText: 'Không có hợp đồng trả góp nào' });
  if (paginationArea && state.pagination) paginationArea.innerHTML = renderPagination(state.pagination.page, state.pagination.totalPages);
  refreshIcons();
}

/** Mở modal xem chi tiết */
function showDetail(row) {
  const remaining = Number(row.LOAN_AMOUNT || 0) - Number(row.PAID_AMOUNT || 0);
  openModal(`Chi tiết HĐ: ${row.CONTRACT_CODE}`, `
    <div class="space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <div><p class="text-xs text-gray-400">Mã HĐ</p><p class="font-medium">${escapeHtml(row.CONTRACT_CODE)}</p></div>
        <div><p class="text-xs text-gray-400">Loại</p><p class="font-medium">${TYPE_LABELS[row.CONTRACT_TYPE] || row.CONTRACT_TYPE}</p></div>
        <div><p class="text-xs text-gray-400">Khách hàng</p><p class="font-medium">${escapeHtml(row.CUSTOMER_NAME)}</p></div>
        <div><p class="text-xs text-gray-400">Tài sản thế chấp</p><p class="font-medium">${escapeHtml(row.COLLATERAL) || '—'}</p></div>
        <div><p class="text-xs text-gray-400">Số tiền vay</p><p class="font-medium text-teal-700">${formatCurrency(row.LOAN_AMOUNT)} đ</p></div>
        <div><p class="text-xs text-gray-400">Tiền góp/kỳ</p><p class="font-medium">${formatCurrency(row.INSTALLMENT_AMOUNT)} đ</p></div>
        <div><p class="text-xs text-gray-400">Kỳ hạn</p><p class="font-medium">${PERIOD_LABELS[row.INSTALLMENT_PERIOD] || row.INSTALLMENT_PERIOD || '—'}</p></div>
        <div><p class="text-xs text-gray-400">Đã góp</p><p class="font-medium">${Number(row.PAID_INSTALLMENTS || 0)}/${Number(row.TOTAL_INSTALLMENTS || 0)} kỳ</p></div>
        <div><p class="text-xs text-gray-400">Đã trả</p><p class="font-medium text-green-600">${formatCurrency(row.PAID_AMOUNT)} đ</p></div>
        <div><p class="text-xs text-gray-400">Còn lại</p><p class="font-medium text-red-600">${formatCurrency(remaining)} đ</p></div>
        <div><p class="text-xs text-gray-400">Lãi suất/tháng</p><p class="font-medium">${Number(row.INTEREST_RATE || 0).toFixed(1)}%</p></div>
        <div><p class="text-xs text-gray-400">Ngày vay</p><p class="font-medium">${formatDate(row.START_DATE)}</p></div>
        <div><p class="text-xs text-gray-400">Ngày đáo hạn</p><p class="font-medium">${formatDate(row.DUE_DATE)}</p></div>
        <div><p class="text-xs text-gray-400">Trạng thái</p><p>${renderStatusBadge(row.STATUS)}</p></div>
      </div>
      ${row.NOTES ? `<div><p class="text-xs text-gray-400">Ghi chú</p><p class="text-sm">${escapeHtml(row.NOTES)}</p></div>` : ''}
      <div class="flex flex-wrap gap-2 border-t pt-4">
        ${row.STATUS === 'active' || row.STATUS === 'overdue' ? `
          <button id="btn-detail-pay" class="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Thu tiền</button>
          <button id="btn-detail-settle" class="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700">Tất toán</button>
          <button id="btn-detail-edit" class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Sửa</button>` : ''}
        <button id="btn-detail-delete" class="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">Xóa</button>
      </div>
    </div>
  `, { size: 'lg' });

  const payBtn = $('#btn-detail-pay');
  const settleBtn = $('#btn-detail-settle');
  const editBtn = $('#btn-detail-edit');
  const deleteBtn = $('#btn-detail-delete');

  if (payBtn) payBtn.onclick = () => { closeModal(); showPaymentModal(row); };
  if (settleBtn) settleBtn.onclick = async () => {
    if (await confirmAction('Tất toán?', `Tất toán HĐ ${row.CONTRACT_CODE}?`, 'Tất toán')) {
      try { await settleContract(row.PR_KEY, row.VERSION); showToast('Đã tất toán'); closeModal(); loadData(); }
      catch (e) { showToast('Lỗi: ' + e.message, 'error'); }
    }
  };
  if (editBtn) editBtn.onclick = () => { closeModal(); showEditModal(row); };
  if (deleteBtn) deleteBtn.onclick = async () => {
    if (await confirmDelete('Xóa hợp đồng?', `Xóa HĐ ${row.CONTRACT_CODE}?`)) {
      try { await deleteContract(row.PR_KEY, row.VERSION); showToast('Đã xóa'); closeModal(); loadData(); }
      catch (e) { showToast('Lỗi: ' + e.message, 'error'); }
    }
  };
}

/** Mở modal thu tiền */
function showPaymentModal(row) {
  const remaining = Number(row.LOAN_AMOUNT || 0) - Number(row.PAID_AMOUNT || 0);
  openModal('Thu tiền — ' + row.CONTRACT_CODE, `
    <form id="payment-form" class="space-y-4">
      <div class="rounded-lg bg-gray-50 p-3 text-sm">
        <p>Khách hàng: <strong>${escapeHtml(row.CUSTOMER_NAME)}</strong></p>
        <p>Còn lại: <strong class="text-red-600">${formatCurrency(remaining)} đ</strong></p>
        <p>Đã góp: <strong>${Number(row.PAID_INSTALLMENTS || 0)}/${Number(row.TOTAL_INSTALLMENTS || 0)}</strong> kỳ</p>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Loại thanh toán</label>
        <select name="paymentType" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm">
          <option value="interest">Tiền lãi</option><option value="principal">Tiền gốc</option><option value="both">Cả gốc + lãi</option>
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Số tiền</label>
        <input type="number" name="amount" min="1" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
        <input type="text" name="note" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
      </div>
      <div class="flex justify-end gap-2 border-t pt-4">
        <button type="button" id="btn-cancel-pay" class="rounded-lg border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50">Hủy</button>
        <button type="submit" class="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Xác nhận</button>
      </div>
    </form>`);
  $('#btn-cancel-pay').onclick = closeModal;
  $('#payment-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await makePayment({ contractId: row.PR_KEY, version: row.VERSION, amount: Number(fd.get('amount')), paymentType: fd.get('paymentType'), note: fd.get('note') });
      showToast('Thanh toán thành công'); closeModal(); loadData();
    } catch (err) { showToast('Lỗi: ' + err.message, 'error'); }
  };
}

/** Mở modal tạo mới */
function showCreateModal() {
  openModal('Thêm hợp đồng trả góp', `
    <form id="create-form" class="space-y-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Khách hàng *</label>
        <input type="text" id="customer-search" placeholder="Tìm khách hàng..." class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
        <div id="customer-results" class="mt-1 hidden rounded-lg border border-gray-200 bg-white shadow-lg max-h-40 overflow-y-auto"></div>
        <input type="hidden" name="CUSTOMER_ID" /><input type="hidden" name="CUSTOMER_NAME" />
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div><label class="block text-sm font-medium text-gray-700 mb-1">Số tiền vay *</label>
          <input type="number" name="LOAN_AMOUNT" min="1" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></div>
        <div><label class="block text-sm font-medium text-gray-700 mb-1">Lãi suất/tháng (%) *</label>
          <input type="number" name="INTEREST_RATE" min="0" step="0.1" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></div>
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div><label class="block text-sm font-medium text-gray-700 mb-1">Tiền góp/kỳ *</label>
          <input type="number" name="INSTALLMENT_AMOUNT" min="1" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></div>
        <div><label class="block text-sm font-medium text-gray-700 mb-1">Tổng số kỳ *</label>
          <input type="number" name="TOTAL_INSTALLMENTS" min="1" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></div>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Kỳ hạn góp *</label>
        <select name="INSTALLMENT_PERIOD" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm">
          <option value="daily">Ngày</option>
          <option value="weekly">Tuần</option>
          <option value="monthly" selected>Tháng</option>
        </select>
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div><label class="block text-sm font-medium text-gray-700 mb-1">Ngày vay *</label>
          <input type="date" name="START_DATE" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" value="${new Date().toISOString().split('T')[0]}" /></div>
        <div><label class="block text-sm font-medium text-gray-700 mb-1">Ngày đáo hạn</label>
          <input type="date" name="DUE_DATE" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></div>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Tài sản thế chấp</label>
        <input type="text" name="COLLATERAL" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Tài sản thế chấp (tuỳ chọn)" />
      </div>
      <div><label class="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
        <textarea name="NOTES" rows="2" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"></textarea></div>
      <div class="flex justify-end gap-2 border-t pt-4">
        <button type="button" id="btn-cancel-create" class="rounded-lg border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50">Hủy</button>
        <button type="submit" class="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700">Tạo hợp đồng</button>
      </div>
    </form>`, { size: 'lg' });

  const searchInput = $('#customer-search');
  const resultsDiv = $('#customer-results');
  const debouncedSearch = debounce(async (q) => {
    if (!q || q.length < 2) { resultsDiv.classList.add('hidden'); return; }
    const customers = await searchCustomers(q);
    if (!customers.length) { resultsDiv.classList.add('hidden'); return; }
    resultsDiv.innerHTML = customers.map((c) => `<div class="cursor-pointer px-3 py-2 text-sm hover:bg-gray-50" data-id="${c.PR_KEY}" data-name="${escapeHtml(c.FULL_NAME)}">${escapeHtml(c.FULL_NAME)} — ${escapeHtml(c.PHONE || '')}</div>`).join('');
    resultsDiv.classList.remove('hidden');
  }, 300);
  searchInput.oninput = (e) => debouncedSearch(e.target.value);
  resultsDiv.onclick = (e) => { const item = e.target.closest('[data-id]'); if (item) { searchInput.value = item.dataset.name; $('[name="CUSTOMER_ID"]').value = item.dataset.id; $('[name="CUSTOMER_NAME"]').value = item.dataset.name; resultsDiv.classList.add('hidden'); } };

  $('#btn-cancel-create').onclick = closeModal;
  $('#create-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = Object.fromEntries(fd.entries());
    if (!data.CUSTOMER_ID) { showToast('Vui lòng chọn khách hàng', 'error'); return; }
    data.CONTRACT_TYPE = CONTRACT_TYPE;
    data.LOAN_AMOUNT = Number(data.LOAN_AMOUNT);
    data.INTEREST_RATE = Number(data.INTEREST_RATE);
    data.INSTALLMENT_AMOUNT = Number(data.INSTALLMENT_AMOUNT);
    data.TOTAL_INSTALLMENTS = Number(data.TOTAL_INSTALLMENTS);
    try { await createContract(data); showToast('Tạo hợp đồng thành công'); closeModal(); loadData(); }
    catch (err) { showToast('Lỗi: ' + err.message, 'error'); }
  };
}

/** Mở modal chỉnh sửa */
function showEditModal(row) {
  openModal('Sửa HĐ: ' + row.CONTRACT_CODE, `
    <form id="edit-form" class="space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <div><label class="block text-sm font-medium text-gray-700 mb-1">Số tiền vay</label>
          <input type="number" name="LOAN_AMOUNT" value="${row.LOAN_AMOUNT || ''}" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></div>
        <div><label class="block text-sm font-medium text-gray-700 mb-1">Lãi suất/tháng (%)</label>
          <input type="number" name="INTEREST_RATE" value="${row.INTEREST_RATE || ''}" step="0.1" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></div>
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div><label class="block text-sm font-medium text-gray-700 mb-1">Tiền góp/kỳ</label>
          <input type="number" name="INSTALLMENT_AMOUNT" value="${row.INSTALLMENT_AMOUNT || ''}" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></div>
        <div><label class="block text-sm font-medium text-gray-700 mb-1">Tổng số kỳ</label>
          <input type="number" name="TOTAL_INSTALLMENTS" value="${row.TOTAL_INSTALLMENTS || ''}" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></div>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Kỳ hạn góp</label>
        <select name="INSTALLMENT_PERIOD" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm">
          <option value="daily" ${row.INSTALLMENT_PERIOD === 'daily' ? 'selected' : ''}>Ngày</option>
          <option value="weekly" ${row.INSTALLMENT_PERIOD === 'weekly' ? 'selected' : ''}>Tuần</option>
          <option value="monthly" ${row.INSTALLMENT_PERIOD === 'monthly' ? 'selected' : ''}>Tháng</option>
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Tài sản thế chấp</label>
        <input type="text" name="COLLATERAL" value="${escapeHtml(row.COLLATERAL || '')}" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
      </div>
      <div><label class="block text-sm font-medium text-gray-700 mb-1">Ngày đáo hạn</label>
        <input type="date" name="DUE_DATE" value="${(row.DUE_DATE || '').split('T')[0]}" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></div>
      <div><label class="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
        <textarea name="NOTES" rows="2" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm">${escapeHtml(row.NOTES || '')}</textarea></div>
      <div class="flex justify-end gap-2 border-t pt-4">
        <button type="button" id="btn-cancel-edit" class="rounded-lg border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50">Hủy</button>
        <button type="submit" class="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700">Lưu</button>
      </div>
    </form>`);
  $('#btn-cancel-edit').onclick = closeModal;
  $('#edit-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = { PR_KEY: Number(row.PR_KEY), VERSION: row.VERSION };
    for (const [k, v] of fd.entries()) { if (v !== '') data[k] = v; }
    if (data.LOAN_AMOUNT) data.LOAN_AMOUNT = Number(data.LOAN_AMOUNT);
    if (data.INTEREST_RATE) data.INTEREST_RATE = Number(data.INTEREST_RATE);
    if (data.INSTALLMENT_AMOUNT) data.INSTALLMENT_AMOUNT = Number(data.INSTALLMENT_AMOUNT);
    if (data.TOTAL_INSTALLMENTS) data.TOTAL_INSTALLMENTS = Number(data.TOTAL_INSTALLMENTS);
    try { await updateContract(data); showToast('Cập nhật thành công'); closeModal(); loadData(); }
    catch (err) { showToast('Lỗi: ' + err.message, 'error'); }
  };
}

/** Render page */
export async function render(container) {
  state = { data: [], pagination: null, loading: true, statusFilter: 'active', search: '', page: 1 };
  cleanups = [];
  container.innerHTML = `
    <div class="mb-1"><h1 class="text-2xl font-bold text-gray-900">${PAGE_TITLE}</h1><p class="text-sm text-gray-500">${PAGE_SUBTITLE}</p></div>
    <div class="mb-4 mt-4" id="tabs-area">${renderTabs(STATUS_TABS, state.statusFilter)}</div>
    <div class="mb-4 flex items-center justify-between gap-4">
      <div class="max-w-sm flex-1">${renderSearchInput('', 'Tìm theo tên KH, mã HĐ...')}</div>
      <button id="btn-create" class="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700">
        <i data-lucide="plus" class="w-4 h-4"></i> Thêm mới
      </button>
    </div>
    <div id="table-area"></div><div id="pagination-area"></div>`;

  cleanups.push(delegate(container, 'click', '[data-tab-key]', (e, el) => { state.statusFilter = el.dataset.tabKey; state.page = 1; $('#tabs-area').innerHTML = renderTabs(STATUS_TABS, state.statusFilter); loadData(); }));
  const searchHandler = debounce((val) => { state.search = val; state.page = 1; loadData(); }, 400);
  cleanups.push(delegate(container, 'input', '#search-input', (e) => searchHandler(e.target.value)));
  cleanups.push(delegate(container, 'click', '[data-page-action]', (e, el) => { if (el.dataset.pageAction === 'prev' && state.page > 1) { state.page--; loadData(); } if (el.dataset.pageAction === 'next' && state.pagination && state.page < state.pagination.totalPages) { state.page++; loadData(); } }));
  cleanups.push(delegate(container, 'click', '[data-action]', (e, el) => { const row = state.data.find((r) => String(r.PR_KEY) === String(el.dataset.id)); if (!row) return; if (el.dataset.action === 'view') showDetail(row); if (el.dataset.action === 'pay') showPaymentModal(row); }));
  cleanups.push(delegate(container, 'click', 'tr[data-row-id]', (e, el) => { if (e.target.closest('[data-action]')) return; const row = state.data.find((r) => String(r.PR_KEY) === String(el.dataset.rowId)); if (row) showDetail(row); }));
  $('#btn-create').onclick = showCreateModal;
  await loadData();
}

export function destroy() { cleanups.forEach((fn) => fn()); cleanups = []; }
