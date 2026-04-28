/**
 * Trang quản lý khách hàng
 * Layout: Search → DataTable → Pagination + CRUD Modals
 */

import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from '../services/customer.service.js';
import { renderDataTable } from '../components/data-table.js';
import { renderPagination } from '../components/pagination.js';
import { renderSearchInput } from '../components/search-input.js';
import { openModal, closeModal } from '../components/modal.js';
import { refreshIcons } from '../components/layout.js';
import { formatDate, escapeHtml } from '../utils/format.js';
import { $, delegate, debounce } from '../utils/dom.js';
import { showToast, confirmDelete } from '../utils/toast.js';

let state = { data: [], pagination: null, loading: true, search: '', page: 1 };
let cleanups = [];

/** Columns cho DataTable */
function getColumns() {
  return [
    { key: 'FULL_NAME', title: 'Họ tên', render: (v) => escapeHtml(v) },
    { key: 'PHONE', title: 'Số điện thoại', width: '140px' },
    { key: 'ID_NUMBER', title: 'CCCD/CMND', width: '140px' },
    { key: 'ADDRESS', title: 'Địa chỉ', render: (v) => escapeHtml(v) || '---' },
    { key: 'TOTAL_CONTRACTS', title: 'Số HĐ', align: 'center', width: '80px', render: (v) => Number(v || 0) },
    {
      key: '_actions', title: '', width: '120px', align: 'center',
      render: (_, row) => `
        <div class="flex items-center justify-center gap-1">
          <button data-action="view" data-id="${row.PR_KEY}" class="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-teal-600" title="Xem">
            <i data-lucide="eye" class="w-4 h-4"></i>
          </button>
          <button data-action="edit" data-id="${row.PR_KEY}" class="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-blue-600" title="Sửa">
            <i data-lucide="pencil" class="w-4 h-4"></i>
          </button>
          <button data-action="delete" data-id="${row.PR_KEY}" class="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-red-600" title="Xóa">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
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
    const result = await getCustomers({ search: state.search, page: state.page, pageSize: 20 });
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
    startIndex, loading: state.loading, emptyText: 'Không có khách hàng nào',
  });

  if (paginationArea && state.pagination) {
    paginationArea.innerHTML = renderPagination(state.pagination.page, state.pagination.totalPages);
  }
  refreshIcons();
}

/** Mở modal xem chi tiết */
function showDetail(row) {
  openModal(`Khách hàng: ${escapeHtml(row.FULL_NAME)}`, `
    <div class="space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <div><p class="text-xs text-gray-400">Họ tên</p><p class="font-medium">${escapeHtml(row.FULL_NAME)}</p></div>
        <div><p class="text-xs text-gray-400">Số điện thoại</p><p class="font-medium">${escapeHtml(row.PHONE) || '---'}</p></div>
        <div><p class="text-xs text-gray-400">CCCD/CMND</p><p class="font-medium">${escapeHtml(row.ID_NUMBER) || '---'}</p></div>
        <div><p class="text-xs text-gray-400">Địa chỉ</p><p class="font-medium">${escapeHtml(row.ADDRESS) || '---'}</p></div>
        <div><p class="text-xs text-gray-400">Số hợp đồng</p><p class="font-medium">${Number(row.TOTAL_CONTRACTS || 0)}</p></div>
        <div><p class="text-xs text-gray-400">Ngày tạo</p><p class="font-medium">${formatDate(row.CREATED_DATE)}</p></div>
      </div>
      ${row.NOTES ? `<div><p class="text-xs text-gray-400">Ghi chú</p><p class="text-sm">${escapeHtml(row.NOTES)}</p></div>` : ''}
      <div class="flex flex-wrap gap-2 border-t pt-4">
        <button id="btn-detail-edit" class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Sửa</button>
        <button id="btn-detail-delete" class="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">Xóa</button>
      </div>
    </div>
  `, { size: 'lg' });

  const editBtn = $('#btn-detail-edit');
  const deleteBtn = $('#btn-detail-delete');

  if (editBtn) editBtn.onclick = () => { closeModal(); showEditModal(row); };
  if (deleteBtn) deleteBtn.onclick = async () => {
    if (await confirmDelete('Xóa khách hàng?', `Xóa khách hàng ${row.FULL_NAME}?`)) {
      try { await deleteCustomer(row.PR_KEY, row.VERSION); showToast('Đã xóa khách hàng'); closeModal(); loadData(); }
      catch (e) { showToast('Lỗi: ' + e.message, 'error'); }
    }
  };
}

/** Mở modal tạo mới */
function showCreateModal() {
  openModal('Thêm khách hàng', `
    <form id="create-form" class="space-y-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Họ tên *</label>
        <input type="text" name="FULL_NAME" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Nhập họ tên..." />
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Số điện thoại *</label>
          <input type="text" name="PHONE" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Nhập SĐT..." />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">CCCD/CMND *</label>
          <input type="text" name="ID_NUMBER" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Nhập CCCD..." />
        </div>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Địa chỉ</label>
        <input type="text" name="ADDRESS" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Nhập địa chỉ..." />
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
        <textarea name="NOTES" rows="2" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Ghi chú (tuỳ chọn)"></textarea>
      </div>
      <div class="flex justify-end gap-2 border-t pt-4">
        <button type="button" id="btn-cancel-create" class="rounded-lg border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50">Hủy</button>
        <button type="submit" class="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700">Tạo khách hàng</button>
      </div>
    </form>
  `);

  $('#btn-cancel-create').onclick = closeModal;
  $('#create-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = Object.fromEntries(fd.entries());
    try {
      await createCustomer(data);
      showToast('Tạo khách hàng thành công');
      closeModal();
      loadData();
    } catch (err) {
      showToast('Lỗi: ' + err.message, 'error');
    }
  };
}

/** Mở modal chỉnh sửa */
function showEditModal(row) {
  openModal('Sửa khách hàng: ' + escapeHtml(row.FULL_NAME), `
    <form id="edit-form" class="space-y-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Họ tên *</label>
        <input type="text" name="FULL_NAME" value="${escapeHtml(row.FULL_NAME || '')}" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Số điện thoại *</label>
          <input type="text" name="PHONE" value="${escapeHtml(row.PHONE || '')}" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">CCCD/CMND *</label>
          <input type="text" name="ID_NUMBER" value="${escapeHtml(row.ID_NUMBER || '')}" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
        </div>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Địa chỉ</label>
        <input type="text" name="ADDRESS" value="${escapeHtml(row.ADDRESS || '')}" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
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
  `);

  $('#btn-cancel-edit').onclick = closeModal;
  $('#edit-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = { PR_KEY: Number(row.PR_KEY), VERSION: row.VERSION };
    for (const [k, v] of fd.entries()) { if (v !== '') data[k] = v; }
    try {
      await updateCustomer(data);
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
  state = { data: [], pagination: null, loading: true, search: '', page: 1 };
  cleanups = [];

  container.innerHTML = `
    <div class="mb-1">
      <h1 class="text-2xl font-bold text-gray-900">Khách hàng</h1>
      <p class="text-sm text-gray-500">Quản lý danh sách khách hàng</p>
    </div>
    <div class="mb-4 mt-4 flex items-center justify-between gap-4">
      <div class="max-w-sm flex-1">${renderSearchInput('', 'Tìm theo tên, SĐT, CCCD...')}</div>
      <button id="btn-create" class="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700">
        <i data-lucide="plus" class="w-4 h-4"></i> Thêm mới
      </button>
    </div>
    <div id="table-area"></div>
    <div id="pagination-area"></div>
  `;

  // Bind events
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
    if (el.dataset.action === 'delete') {
      confirmDelete('Xóa khách hàng?', `Xóa khách hàng ${row.FULL_NAME}?`).then((ok) => {
        if (ok) deleteCustomer(row.PR_KEY, row.VERSION).then(() => { showToast('Đã xóa'); loadData(); }).catch((err) => showToast('Lỗi: ' + err.message, 'error'));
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
