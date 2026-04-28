/**
 * Trang quản lý huy động vốn
 * Layout: Tabs → Search → DataTable → Pagination + CRUD Modals + Pay Interest / Settle
 */

import { getCapitals, createCapital, updateCapital, deleteCapital, payInterest, settleCapital } from '../services/capital.service.js';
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

const STATUS_TABS = [
  { key: 'active', label: 'Đang vay' },
  { key: 'all', label: 'Tất cả' },
  { key: 'settled', label: 'Đã tất toán' },
];

let state = { data: [], pagination: null, loading: true, statusFilter: 'active', search: '', page: 1 };
let cleanups = [];

/** Columns cho DataTable */
function getColumns() {
  return [
    { key: 'CODE', title: 'Mã', width: '100px' },
    { key: 'INVESTOR_NAME', title: 'Nhà đầu tư' },
    { key: 'AMOUNT', title: 'Số tiền', align: 'right', render: (v) => formatCurrency(v) },
    { key: 'INTEREST_RATE', title: 'Lãi/tháng', align: 'right', render: (v) => `${Number(v || 0).toFixed(1)}%` },
    { key: 'BORROW_DATE', title: 'Ngày vay', align: 'center', render: (v) => formatDate(v) },
    { key: 'DUE_DATE', title: 'Ngày đáo hạn', align: 'center', render: (v) => formatDate(v) },
    { key: 'PAID_AMOUNT', title: 'Đã trả lãi', align: 'right', render: (v) => formatCurrency(v) },
    { key: 'STATUS', title: 'Trạng thái', align: 'center', render: (v) => renderStatusBadge(v) },
    {
      key: '_actions', title: '', width: '140px', align: 'center',
      render: (_, row) => `
        <div class="flex items-center justify-center gap-1">
          <button data-action="view" data-id="${row.PR_KEY}" class="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-teal-600" title="Xem">
            <i data-lucide="eye" class="w-4 h-4"></i>
          </button>
          ${row.STATUS === 'active' ? `
            <button data-action="pay-interest" data-id="${row.PR_KEY}" class="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-green-600" title="Trả lãi">
              <i data-lucide="banknote" class="w-4 h-4"></i>
            </button>` : ''}
          <button data-action="edit" data-id="${row.PR_KEY}" class="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-blue-600" title="Sửa">
            <i data-lucide="pencil" class="w-4 h-4"></i>
          </button>
        </div>`,
    },
  ];
}

/** Load data */
async function loadData() {
  state.loading = true;
  renderTable();
  try {
    const filter = {
      status: state.statusFilter === 'all' ? undefined : state.statusFilter,
      search: state.search,
      page: state.page,
      pageSize: 20,
    };
    const result = await getCapitals(filter);
    state.data = result.data;
    state.pagination = result.pagination;
  } catch (e) {
    showToast('Lỗi tải dữ liệu: ' + e.message, 'error');
    state.data = [];
    state.pagination = null;
  }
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
  tableArea.innerHTML = renderDataTable(getColumns(), state.data, {
    startIndex, loading: state.loading, emptyText: 'Không có khoản huy động vốn nào',
  });

  if (paginationArea && state.pagination) {
    paginationArea.innerHTML = renderPagination(state.pagination.page, state.pagination.totalPages);
  }
  refreshIcons();
}

/** Mở modal xem chi tiết */
function showDetail(row) {
  const interestOwed = Number(row.INTEREST_OWED || 0);
  openModal(`Chi tiết: ${escapeHtml(row.CODE || '')}`, `
    <div class="space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <div><p class="text-xs text-gray-400">Mã</p><p class="font-medium">${escapeHtml(row.CODE || '')}</p></div>
        <div><p class="text-xs text-gray-400">Nhà đầu tư</p><p class="font-medium">${escapeHtml(row.INVESTOR_NAME)}</p></div>
        <div><p class="text-xs text-gray-400">Số tiền</p><p class="font-medium text-teal-700">${formatCurrency(row.AMOUNT)} đ</p></div>
        <div><p class="text-xs text-gray-400">Lãi suất/tháng</p><p class="font-medium">${Number(row.INTEREST_RATE || 0).toFixed(1)}%</p></div>
        <div><p class="text-xs text-gray-400">Ngày vay</p><p class="font-medium">${formatDate(row.BORROW_DATE)}</p></div>
        <div><p class="text-xs text-gray-400">Ngày đáo hạn</p><p class="font-medium">${formatDate(row.DUE_DATE)}</p></div>
        <div><p class="text-xs text-gray-400">Đã trả lãi</p><p class="font-medium text-green-600">${formatCurrency(row.PAID_AMOUNT)} đ</p></div>
        <div><p class="text-xs text-gray-400">Lãi phải trả</p><p class="font-medium text-red-600">${formatCurrency(interestOwed)} đ</p></div>
        <div><p class="text-xs text-gray-400">Trạng thái</p><p>${renderStatusBadge(row.STATUS)}</p></div>
        <div><p class="text-xs text-gray-400">Ngày tạo</p><p class="font-medium">${formatDate(row.CREATED_DATE)}</p></div>
      </div>
      ${row.NOTES ? `<div><p class="text-xs text-gray-400">Ghi chú</p><p class="text-sm">${escapeHtml(row.NOTES)}</p></div>` : ''}
      <div class="flex flex-wrap gap-2 border-t pt-4">
        ${row.STATUS === 'active' ? `
          <button id="btn-detail-pay" class="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Trả lãi</button>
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

  if (payBtn) payBtn.onclick = () => { closeModal(); showPayInterestModal(row); };
  if (settleBtn) settleBtn.onclick = async () => {
    if (await confirmAction('Tất toán?', `Tất toán khoản vốn ${row.CODE || row.INVESTOR_NAME}?`, 'Tất toán')) {
      try { await settleCapital(row.PR_KEY, row.VERSION); showToast('Đã tất toán'); closeModal(); loadData(); }
      catch (e) { showToast('Lỗi: ' + e.message, 'error'); }
    }
  };
  if (editBtn) editBtn.onclick = () => { closeModal(); showEditModal(row); };
  if (deleteBtn) deleteBtn.onclick = async () => {
    if (await confirmDelete('Xóa khoản vốn?', `Xóa khoản vốn ${row.CODE || row.INVESTOR_NAME}?`)) {
      try { await deleteCapital(row.PR_KEY, row.VERSION); showToast('Đã xóa'); closeModal(); loadData(); }
      catch (e) { showToast('Lỗi: ' + e.message, 'error'); }
    }
  };
}

/** Mở modal trả lãi */
function showPayInterestModal(row) {
  openModal('Trả lãi --- ' + (row.CODE || row.INVESTOR_NAME), `
    <form id="pay-interest-form" class="space-y-4">
      <div class="rounded-lg bg-gray-50 p-3 text-sm">
        <p>Nhà đầu tư: <strong>${escapeHtml(row.INVESTOR_NAME)}</strong></p>
        <p>Số tiền vốn: <strong class="text-teal-700">${formatCurrency(row.AMOUNT)} đ</strong></p>
        <p>Đã trả lãi: <strong class="text-green-600">${formatCurrency(row.PAID_AMOUNT)} đ</strong></p>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Số tiền trả lãi *</label>
        <input type="number" name="amount" min="1" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Nhập số tiền..." />
      </div>
      <div class="flex justify-end gap-2 border-t pt-4">
        <button type="button" id="btn-cancel-pay" class="rounded-lg border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50">Hủy</button>
        <button type="submit" class="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Xác nhận</button>
      </div>
    </form>
  `);

  $('#btn-cancel-pay').onclick = closeModal;
  $('#pay-interest-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await payInterest(row.PR_KEY, row.VERSION, Number(fd.get('amount')));
      showToast('Trả lãi thành công');
      closeModal();
      loadData();
    } catch (err) {
      showToast('Lỗi: ' + err.message, 'error');
    }
  };
}

/** Mở modal tạo mới */
function showCreateModal() {
  openModal('Thêm khoản huy động vốn', `
    <form id="create-form" class="space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Mã</label>
          <input type="text" name="CODE" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Mã khoản vốn (tuỳ chọn)" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Nhà đầu tư *</label>
          <input type="text" name="INVESTOR_NAME" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Tên nhà đầu tư..." />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Số tiền *</label>
          <input type="number" name="AMOUNT" min="1" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Lãi suất/tháng (%) *</label>
          <input type="number" name="INTEREST_RATE" min="0" step="0.1" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Ngày vay *</label>
          <input type="date" name="BORROW_DATE" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" value="${new Date().toISOString().split('T')[0]}" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Ngày đáo hạn</label>
          <input type="date" name="DUE_DATE" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
        </div>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
        <textarea name="NOTES" rows="2" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Ghi chú (tuỳ chọn)"></textarea>
      </div>
      <div class="flex justify-end gap-2 border-t pt-4">
        <button type="button" id="btn-cancel-create" class="rounded-lg border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50">Hủy</button>
        <button type="submit" class="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700">Tạo khoản vốn</button>
      </div>
    </form>
  `, { size: 'lg' });

  $('#btn-cancel-create').onclick = closeModal;
  $('#create-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = Object.fromEntries(fd.entries());
    data.AMOUNT = Number(data.AMOUNT);
    data.INTEREST_RATE = Number(data.INTEREST_RATE);
    try {
      await createCapital(data);
      showToast('Tạo khoản vốn thành công');
      closeModal();
      loadData();
    } catch (err) {
      showToast('Lỗi: ' + err.message, 'error');
    }
  };
}

/** Mở modal chỉnh sửa */
function showEditModal(row) {
  openModal('Sửa khoản vốn: ' + (row.CODE || row.INVESTOR_NAME), `
    <form id="edit-form" class="space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Mã</label>
          <input type="text" name="CODE" value="${escapeHtml(row.CODE || '')}" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Nhà đầu tư</label>
          <input type="text" name="INVESTOR_NAME" value="${escapeHtml(row.INVESTOR_NAME || '')}" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Số tiền</label>
          <input type="number" name="AMOUNT" value="${row.AMOUNT || ''}" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Lãi suất/tháng (%)</label>
          <input type="number" name="INTEREST_RATE" value="${row.INTEREST_RATE || ''}" step="0.1" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Ngày vay</label>
          <input type="date" name="BORROW_DATE" value="${(row.BORROW_DATE || '').split('T')[0]}" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Ngày đáo hạn</label>
          <input type="date" name="DUE_DATE" value="${(row.DUE_DATE || '').split('T')[0]}" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
        </div>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
        <textarea name="NOTES" rows="2" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm">${escapeHtml(row.NOTES || '')}</textarea>
      </div>
      <div class="flex justify-end gap-2 border-t pt-4">
        <button type="button" id="btn-cancel-edit" class="rounded-lg border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50">Hủy</button>
        <button type="submit" class="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700">Lưu</button>
      </div>
    </form>
  `, { size: 'lg' });

  $('#btn-cancel-edit').onclick = closeModal;
  $('#edit-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = { PR_KEY: Number(row.PR_KEY), VERSION: row.VERSION };
    for (const [k, v] of fd.entries()) { if (v !== '') data[k] = v; }
    if (data.AMOUNT) data.AMOUNT = Number(data.AMOUNT);
    if (data.INTEREST_RATE) data.INTEREST_RATE = Number(data.INTEREST_RATE);
    try {
      await updateCapital(data);
      showToast('Cập nhật thành công');
      closeModal();
      loadData();
    } catch (err) {
      showToast('Lỗi: ' + err.message, 'error');
    }
  };
}

/** Render page */
export async function render(container) {
  state = { data: [], pagination: null, loading: true, statusFilter: 'active', search: '', page: 1 };
  cleanups = [];

  container.innerHTML = `
    <div class="mb-1">
      <h1 class="text-2xl font-bold text-gray-900">Huy động vốn</h1>
      <p class="text-sm text-gray-500">Quản lý các khoản huy động vốn</p>
    </div>
    <div class="mb-4 mt-4" id="tabs-area">${renderTabs(STATUS_TABS, state.statusFilter)}</div>
    <div class="mb-4 flex items-center justify-between gap-4">
      <div class="max-w-sm flex-1">${renderSearchInput('', 'Tìm theo mã, tên nhà đầu tư...')}</div>
      <button id="btn-create" class="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700">
        <i data-lucide="plus" class="w-4 h-4"></i> Thêm mới
      </button>
    </div>
    <div id="table-area"></div>
    <div id="pagination-area"></div>
  `;

  // Bind events
  cleanups.push(delegate(container, 'click', '[data-tab-key]', (e, el) => {
    state.statusFilter = el.dataset.tabKey;
    state.page = 1;
    $('#tabs-area').innerHTML = renderTabs(STATUS_TABS, state.statusFilter);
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
    if (el.dataset.action === 'edit') showEditModal(row);
    if (el.dataset.action === 'pay-interest') showPayInterestModal(row);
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
