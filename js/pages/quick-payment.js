/**
 * Trang đóng tiền nhanh - tìm HĐ theo mã/khách hàng, rồi thu tiền
 * Layout: 2 panels - trái: tìm kiếm, phải: thanh toán
 */

import { getContracts, makePayment } from '../services/contract.service.js';
import { renderStatusBadge } from '../components/status-badge.js';
import { openModal, closeModal } from '../components/modal.js';
import { refreshIcons } from '../components/layout.js';
import { formatCurrency, formatDate, escapeHtml } from '../utils/format.js';
import { $, delegate, debounce } from '../utils/dom.js';
import { showToast } from '../utils/toast.js';
import { TYPE_LABELS } from '../config.js';

let state = { searchResults: [], selectedContract: null, searching: false, searchQuery: '' };
let cleanups = [];

/** Tìm kiếm hợp đồng */
async function doSearch() {
  const query = state.searchQuery.trim();
  if (!query) { state.searchResults = []; renderResults(); return; }

  state.searching = true;
  renderResults();
  try {
    const result = await getContracts({ search: query, pageSize: 20 });
    // Chỉ hiện hợp đồng đang hoạt động
    state.searchResults = result.data.filter((r) => r.STATUS === 'active' || r.STATUS === 'overdue');
  } catch (e) {
    showToast('Lỗi tìm kiếm: ' + e.message, 'error');
    state.searchResults = [];
  }
  state.searching = false;
  renderResults();
  refreshIcons();
}

/** Render danh sách kết quả tìm kiếm */
function renderResults() {
  const area = $('#search-results');
  if (!area) return;

  if (state.searching) {
    area.innerHTML = `<div class="py-8 text-center text-sm text-gray-400"><i data-lucide="loader-2" class="mx-auto mb-2 w-6 h-6 animate-spin"></i>Đang tìm kiếm...</div>`;
    refreshIcons();
    return;
  }

  if (!state.searchQuery.trim()) {
    area.innerHTML = `<div class="py-8 text-center text-sm text-gray-400">Nhập mã HĐ hoặc tên khách hàng để tìm kiếm</div>`;
    return;
  }

  if (state.searchResults.length === 0) {
    area.innerHTML = `<div class="py-8 text-center text-sm text-gray-400">Không tìm thấy hợp đồng nào</div>`;
    return;
  }

  area.innerHTML = `
    <div class="divide-y divide-gray-100">
      ${state.searchResults.map((row) => `
        <div class="cursor-pointer px-4 py-3 hover:bg-gray-50 transition-colors ${state.selectedContract && String(state.selectedContract.PR_KEY) === String(row.PR_KEY) ? 'bg-teal-50 border-l-4 border-teal-500' : ''}" data-select-id="${row.PR_KEY}">
          <div class="flex items-center justify-between">
            <div>
              <p class="font-medium text-sm">${escapeHtml(row.CONTRACT_CODE)}</p>
              <p class="text-xs text-gray-500">${escapeHtml(row.CUSTOMER_NAME)} - ${TYPE_LABELS[row.CONTRACT_TYPE] || row.CONTRACT_TYPE}</p>
            </div>
            <div class="text-right">
              <p class="text-sm font-medium text-teal-700">${formatCurrency(row.LOAN_AMOUNT)} đ</p>
              ${renderStatusBadge(row.STATUS)}
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

/** Render panel thanh toán bên phải */
function renderPaymentPanel() {
  const area = $('#payment-panel');
  if (!area) return;

  if (!state.selectedContract) {
    area.innerHTML = `
      <div class="flex h-full items-center justify-center rounded-xl border-2 border-dashed border-gray-200 p-8">
        <div class="text-center text-gray-400">
          <i data-lucide="hand-coins" class="mx-auto mb-3 w-12 h-12"></i>
          <p class="text-sm">Chọn hợp đồng từ danh sách bên trái để thanh toán</p>
        </div>
      </div>
    `;
    refreshIcons();
    return;
  }

  const row = state.selectedContract;
  const remaining = Number(row.LOAN_AMOUNT || 0) - Number(row.PAID_AMOUNT || 0);
  const paidPercent = row.LOAN_AMOUNT ? Math.round((Number(row.PAID_AMOUNT || 0) / Number(row.LOAN_AMOUNT)) * 100) : 0;

  area.innerHTML = `
    <div class="rounded-xl border border-gray-200 bg-white">
      <div class="border-b border-gray-100 px-6 py-4">
        <h3 class="text-lg font-bold text-gray-900">${escapeHtml(row.CONTRACT_CODE)}</h3>
        <p class="text-sm text-gray-500">${escapeHtml(row.CUSTOMER_NAME)} - ${TYPE_LABELS[row.CONTRACT_TYPE] || row.CONTRACT_TYPE}</p>
      </div>
      <div class="px-6 py-4 space-y-4">
        <div class="grid grid-cols-2 gap-4 text-sm">
          <div><p class="text-xs text-gray-400">Số tiền vay</p><p class="font-medium text-teal-700">${formatCurrency(row.LOAN_AMOUNT)} đ</p></div>
          <div><p class="text-xs text-gray-400">Đã trả</p><p class="font-medium text-green-600">${formatCurrency(row.PAID_AMOUNT)} đ</p></div>
          <div><p class="text-xs text-gray-400">Còn lại</p><p class="font-medium text-red-600">${formatCurrency(remaining)} đ</p></div>
          <div><p class="text-xs text-gray-400">Lãi suất/tháng</p><p class="font-medium">${Number(row.INTEREST_RATE || 0).toFixed(1)}%</p></div>
          <div><p class="text-xs text-gray-400">Ngày vay</p><p class="font-medium">${formatDate(row.START_DATE)}</p></div>
          <div><p class="text-xs text-gray-400">Ngày đáo hạn</p><p class="font-medium">${formatDate(row.DUE_DATE)}</p></div>
        </div>
        <div>
          <div class="flex items-center justify-between text-xs text-gray-500 mb-1">
            <span>Tiến độ trả</span><span>${paidPercent}%</span>
          </div>
          <div class="h-2 w-full rounded-full bg-gray-100">
            <div class="h-2 rounded-full bg-teal-500 transition-all" style="width: ${Math.min(paidPercent, 100)}%"></div>
          </div>
        </div>
        <form id="quick-payment-form" class="space-y-4 border-t pt-4">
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
          <button type="submit" class="w-full rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700">
            <i data-lucide="check-circle" class="inline w-4 h-4 mr-1"></i> Xác nhận thanh toán
          </button>
        </form>
      </div>
    </div>
  `;

  refreshIcons();

  // Bind form submit
  $('#quick-payment-form').onsubmit = async (e) => {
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
      // Refresh contract data
      state.selectedContract = null;
      state.searchResults = [];
      state.searchQuery = '';
      const searchInput = $('#qp-search-input');
      if (searchInput) searchInput.value = '';
      renderResults();
      renderPaymentPanel();
    } catch (err) {
      showToast('Lỗi: ' + err.message, 'error');
    }
  };
}

/** Render page */
export async function render(container) {
  state = { searchResults: [], selectedContract: null, searching: false, searchQuery: '' };
  cleanups = [];

  container.innerHTML = `
    <div class="mb-1">
      <h1 class="text-2xl font-bold text-gray-900">Đóng tiền nhanh</h1>
      <p class="text-sm text-gray-500">Tìm hợp đồng và thu tiền nhanh</p>
    </div>
    <div class="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div>
        <div class="mb-4 flex items-center gap-2">
          <input type="text" id="qp-search-input" placeholder="Nhập mã HĐ hoặc tên khách hàng..." class="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500" />
          <button id="btn-search" class="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700">
            <i data-lucide="search" class="w-4 h-4"></i> Tìm
          </button>
        </div>
        <div id="search-results" class="max-h-[calc(100vh-280px)] overflow-y-auto rounded-xl border border-gray-200 bg-white">
          <div class="py-8 text-center text-sm text-gray-400">Nhập mã HĐ hoặc tên khách hàng để tìm kiếm</div>
        </div>
      </div>
      <div id="payment-panel"></div>
    </div>
  `;

  refreshIcons();
  renderPaymentPanel();

  // Bind search
  const searchInput = $('#qp-search-input');
  const debouncedSearch = debounce(() => doSearch(), 400);

  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    debouncedSearch();
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); state.searchQuery = searchInput.value; doSearch(); }
  });

  $('#btn-search').onclick = () => { state.searchQuery = searchInput.value; doSearch(); };

  // Bind select contract
  cleanups.push(delegate(container, 'click', '[data-select-id]', (e, el) => {
    const id = el.dataset.selectId;
    const row = state.searchResults.find((r) => String(r.PR_KEY) === String(id));
    if (row) {
      state.selectedContract = row;
      renderResults();
      renderPaymentPanel();
    }
  }));
}

export function destroy() {
  cleanups.forEach((fn) => fn());
  cleanups = [];
}
