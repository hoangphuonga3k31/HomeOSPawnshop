/**
 * Trang quản lý tài sản
 * Layout: Search → DataTable → Pagination + CRUD Modals
 */

import { getAssets, createAsset, updateAsset, deleteAsset } from '../services/asset.service.js';
import { renderDataTable } from '../components/data-table.js';
import { renderPagination } from '../components/pagination.js';
import { renderSearchInput } from '../components/search-input.js';
import { openModal, closeModal } from '../components/modal.js';
import { refreshIcons } from '../components/layout.js';
import { formatCurrency, formatDate, escapeHtml } from '../utils/format.js';
import { $, delegate, debounce } from '../utils/dom.js';
import { showToast, confirmDelete } from '../utils/toast.js';

/** Các loại tài sản */
const ASSET_TYPES = [
  { value: 'electronics', label: 'Điện tử' },
  { value: 'jewelry', label: 'Trang sức' },
  { value: 'vehicle', label: 'Xe cộ' },
  { value: 'real_estate', label: 'Bất động sản' },
  { value: 'document', label: 'Giấy tờ' },
  { value: 'other', label: 'Khác' },
];

/** Trạng thái tài sản */
const ASSET_STATUS = {
  in_storage: { label: 'Đang lưu kho', color: 'blue' },
  pledged: { label: 'Đang cầm', color: 'amber' },
  returned: { label: 'Đã trả', color: 'green' },
  liquidated: { label: 'Đã thanh lý', color: 'red' },
};

let state = { data: [], pagination: null, loading: true, search: '', page: 1 };
let cleanups = [];

/** Render badge trạng thái tài sản */
function renderAssetStatusBadge(status) {
  const cfg = ASSET_STATUS[status] || { label: status || '---', color: 'gray' };
  return `<span class="inline-flex items-center rounded-full bg-${cfg.color}-100 px-2.5 py-0.5 text-xs font-medium text-${cfg.color}-700">${cfg.label}</span>`;
}

/** Render label loại tài sản */
function renderAssetType(type) {
  const found = ASSET_TYPES.find((t) => t.value === type);
  return found ? found.label : (type || '---');
}

/** Columns cho DataTable */
function getColumns() {
  return [
    { key: 'ASSET_CODE', title: 'Mã TS', width: '110px' },
    { key: 'NAME', title: 'Tên tài sản', render: (v) => escapeHtml(v) },
    { key: 'TYPE', title: 'Loại', width: '100px', render: (v) => renderAssetType(v) },
    { key: 'ESTIMATED_VALUE', title: 'Giá trị ước tính', align: 'right', render: (v) => formatCurrency(v) },
    { key: 'STATUS', title: 'Trạng thái', align: 'center', render: (v) => renderAssetStatusBadge(v) },
    { key: 'CONTRACT_CODE', title: 'Mã HĐ', width: '110px', render: (v) => v ? escapeHtml(v) : '---' },
    { key: 'CUSTOMER_NAME', title: 'Khách hàng', render: (v) => v ? escapeHtml(v) : '---' },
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
    const result = await getAssets({ search: state.search, page: state.page, pageSize: 20 });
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
    startIndex, loading: state.loading, emptyText: 'Không có tài sản nào',
  });

  if (paginationArea && state.pagination) {
    paginationArea.innerHTML = renderPagination(state.pagination.page, state.pagination.totalPages);
  }
  refreshIcons();
}

/** Mở modal xem chi tiết */
function showDetail(row) {
  openModal(`Tài sản: ${escapeHtml(row.NAME || '')}`, `
    <div class="space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <div><p class="text-xs text-gray-400">Mã tài sản</p><p class="font-medium">${escapeHtml(row.ASSET_CODE || '')}</p></div>
        <div><p class="text-xs text-gray-400">Tên</p><p class="font-medium">${escapeHtml(row.NAME)}</p></div>
        <div><p class="text-xs text-gray-400">Loại</p><p class="font-medium">${renderAssetType(row.TYPE)}</p></div>
        <div><p class="text-xs text-gray-400">Giá trị ước tính</p><p class="font-medium text-teal-700">${formatCurrency(row.ESTIMATED_VALUE)} đ</p></div>
        <div><p class="text-xs text-gray-400">Trạng thái</p><p>${renderAssetStatusBadge(row.STATUS)}</p></div>
        <div><p class="text-xs text-gray-400">Mã HĐ liên quan</p><p class="font-medium">${escapeHtml(row.CONTRACT_CODE) || '---'}</p></div>
        <div><p class="text-xs text-gray-400">Khách hàng</p><p class="font-medium">${escapeHtml(row.CUSTOMER_NAME) || '---'}</p></div>
        <div><p class="text-xs text-gray-400">Vị trí lưu kho</p><p class="font-medium">${escapeHtml(row.STORAGE_LOCATION) || '---'}</p></div>
        <div><p class="text-xs text-gray-400">Ngày tạo</p><p class="font-medium">${formatDate(row.CREATED_DATE)}</p></div>
      </div>
      ${row.DESCRIPTION ? `<div><p class="text-xs text-gray-400">Mô tả</p><p class="text-sm">${escapeHtml(row.DESCRIPTION)}</p></div>` : ''}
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
    if (await confirmDelete('Xóa tài sản?', `Xóa tài sản ${row.NAME}?`)) {
      try { await deleteAsset(row.PR_KEY, row.VERSION); showToast('Đã xóa tài sản'); closeModal(); loadData(); }
      catch (e) { showToast('Lỗi: ' + e.message, 'error'); }
    }
  };
}

/** Mở modal tạo mới */
function showCreateModal() {
  openModal('Thêm tài sản', `
    <form id="create-form" class="space-y-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Tên tài sản *</label>
        <input type="text" name="NAME" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Tên tài sản..." />
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Loại tài sản</label>
          <select name="TYPE" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm">
            ${ASSET_TYPES.map((t) => `<option value="${t.value}">${t.label}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Giá trị ước tính *</label>
          <input type="number" name="ESTIMATED_VALUE" min="0" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
        </div>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
        <textarea name="DESCRIPTION" rows="2" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Mô tả tài sản..."></textarea>
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Mã HĐ liên quan</label>
          <input type="text" name="CONTRACT_ID" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="ID hợp đồng (tuỳ chọn)" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Vị trí lưu kho</label>
          <input type="text" name="STORAGE_LOCATION" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="VD: Kệ A1, Tủ B2..." />
        </div>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
        <textarea name="NOTES" rows="2" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" placeholder="Ghi chú (tuỳ chọn)"></textarea>
      </div>
      <div class="flex justify-end gap-2 border-t pt-4">
        <button type="button" id="btn-cancel-create" class="rounded-lg border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50">Hủy</button>
        <button type="submit" class="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700">Tạo tài sản</button>
      </div>
    </form>
  `, { size: 'lg' });

  $('#btn-cancel-create').onclick = closeModal;
  $('#create-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = Object.fromEntries(fd.entries());
    data.ESTIMATED_VALUE = Number(data.ESTIMATED_VALUE);
    if (data.CONTRACT_ID) data.CONTRACT_ID = Number(data.CONTRACT_ID);
    try {
      await createAsset(data);
      showToast('Tạo tài sản thành công');
      closeModal();
      loadData();
    } catch (err) {
      showToast('Lỗi: ' + err.message, 'error');
    }
  };
}

/** Mở modal chỉnh sửa */
function showEditModal(row) {
  openModal('Sửa tài sản: ' + escapeHtml(row.NAME || ''), `
    <form id="edit-form" class="space-y-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Tên tài sản *</label>
        <input type="text" name="NAME" value="${escapeHtml(row.NAME || '')}" required class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Loại tài sản</label>
          <select name="TYPE" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm">
            ${ASSET_TYPES.map((t) => `<option value="${t.value}" ${row.TYPE === t.value ? 'selected' : ''}>${t.label}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Giá trị ước tính</label>
          <input type="number" name="ESTIMATED_VALUE" value="${row.ESTIMATED_VALUE || ''}" min="0" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
        </div>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
        <textarea name="DESCRIPTION" rows="2" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm">${escapeHtml(row.DESCRIPTION || '')}</textarea>
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Mã HĐ liên quan</label>
          <input type="text" name="CONTRACT_ID" value="${escapeHtml(row.CONTRACT_ID || '')}" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Vị trí lưu kho</label>
          <input type="text" name="STORAGE_LOCATION" value="${escapeHtml(row.STORAGE_LOCATION || '')}" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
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
    if (data.ESTIMATED_VALUE) data.ESTIMATED_VALUE = Number(data.ESTIMATED_VALUE);
    if (data.CONTRACT_ID) data.CONTRACT_ID = Number(data.CONTRACT_ID);
    try {
      await updateAsset(data);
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
      <h1 class="text-2xl font-bold text-gray-900">Tài sản</h1>
      <p class="text-sm text-gray-500">Quản lý danh sách tài sản</p>
    </div>
    <div class="mb-4 mt-4 flex items-center justify-between gap-4">
      <div class="max-w-sm flex-1">${renderSearchInput('', 'Tìm theo mã TS, tên, mã HĐ...')}</div>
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
      confirmDelete('Xóa tài sản?', `Xóa tài sản ${row.NAME}?`).then((ok) => {
        if (ok) deleteAsset(row.PR_KEY, row.VERSION).then(() => { showToast('Đã xóa'); loadData(); }).catch((err) => showToast('Lỗi: ' + err.message, 'error'));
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
