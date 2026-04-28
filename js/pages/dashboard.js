/**
 * Dashboard - Trang chủ tổng quan
 * Hiển thị: tóm tắt nợ phải thu, thẻ thống kê, danh sách việc hôm nay,
 * bảng tổng hợp theo loại HĐ, biểu đồ Chart.js
 */

import { getDashboardSummary } from '../services/contract.service.js';
import { renderStatCard } from '../components/stat-card.js';
import { renderStatusBadge } from '../components/status-badge.js';
import { refreshIcons } from '../components/layout.js';
import { formatCurrency, formatCurrencyShort, formatDate, todayVietnamese, escapeHtml } from '../utils/format.js';
import { $, delegate } from '../utils/dom.js';
import { showToast } from '../utils/toast.js';
import { TYPE_LABELS } from '../config.js';

/** Lưu instance Chart.js để destroy khi rời trang */
let chartInstances = [];
let cleanups = [];

// ─── Helpers ────────────────────────────────────────────────

/** Tính số tiền còn lại của 1 hợp đồng */
function remaining(r) {
  return Number(r.LOAN_AMOUNT || 0) - Number(r.PAID_AMOUNT || 0);
}

/** Tính lãi dự kiến/ngày của 1 hợp đồng */
function dailyInterest(r) {
  return (remaining(r) * Number(r.INTEREST_RATE || 0) / 100) / 30;
}

// ─── Section renderers ─────────────────────────────────────

/** 1. Thanh tóm tắt nợ phải thu */
function renderReceivablesBar(data) {
  if (data.totalReceivableCount <= 0) return '';

  const total = data.totalLoanAmount || 1;
  const paidPercent = Math.min(100, Math.round((data.totalPaidAmount / total) * 100));

  return `
    <div class="mb-6 rounded-xl bg-teal-600 p-4 text-white shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <i data-lucide="info" class="h-5 w-5"></i>
          <span class="text-sm font-medium">
            ${data.totalReceivableCount} hợp đồng cần thu &mdash; ${formatCurrency(data.totalReceivableAmount)} đ
          </span>
        </div>
        <a href="#/receivables" class="rounded-lg bg-white/20 px-3 py-1 text-xs font-medium hover:bg-white/30">
          Xem chi tiết
        </a>
      </div>
      <div class="mt-3">
        <div class="flex items-center justify-between text-xs">
          <span>Đã thu: ${formatCurrencyShort(data.totalPaidAmount)}</span>
          <span>${paidPercent}%</span>
        </div>
        <div class="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/30">
          <div class="h-full rounded-full bg-white transition-all" style="width:${paidPercent}%"></div>
        </div>
      </div>
    </div>`;
}

/** 2. Bốn thẻ thống kê */
function renderStatCards(data) {
  const cards = [
    {
      title: 'Quá hạn',
      value: data.overdueCount + ' HĐ',
      icon: 'alert-triangle',
      accent: 'red',
      link: '#/receivables?period=overdue',
    },
    {
      title: 'Đến hạn hôm nay',
      value: data.dueTodayCount + ' HĐ',
      icon: 'clock',
      accent: 'amber',
      link: '#/receivables?period=today',
    },
    {
      title: 'Lãi dự kiến/ngày',
      value: formatCurrency(data.dailyExpectedInterest) + ' đ',
      icon: 'wallet',
      accent: 'teal',
      link: '#/receivables',
    },
    {
      title: 'Chờ duyệt',
      value: data.pendingCount + ' HĐ',
      icon: 'file-text',
      accent: 'blue',
      link: '#/pawn?status=pending',
    },
  ];

  return `
    <div class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      ${cards.map((c) => renderStatCard(c)).join('')}
    </div>`;
}

/** 3. Danh sách công việc hôm nay */
function renderTaskList(data) {
  const overdueList = (data.overdueContracts || []).slice(0, 5);
  const dueTodayList = data.dueTodayContracts || [];
  const hasItems = overdueList.length > 0 || dueTodayList.length > 0;

  /** Render 1 dòng hợp đồng */
  function renderRow(r) {
    return `
      <a href="#/receivables" class="flex items-center justify-between rounded-lg px-3 py-2.5 hover:bg-gray-50 transition-colors">
        <div class="flex items-center gap-3 min-w-0">
          <div class="min-w-0">
            <p class="truncate text-sm font-medium text-gray-900">${escapeHtml(r.CONTRACT_CODE)}</p>
            <p class="truncate text-xs text-gray-500">${escapeHtml(r.CUSTOMER_NAME)}</p>
          </div>
        </div>
        <div class="flex items-center gap-3 flex-shrink-0">
          <span class="text-sm font-semibold text-red-600">${formatCurrencyShort(remaining(r))} d</span>
          ${renderStatusBadge(r.STATUS)}
        </div>
      </a>`;
  }

  return `
    <div class="rounded-xl border border-gray-200 bg-white shadow-sm">
      <div class="border-b border-gray-100 px-5 py-4">
        <h3 class="text-sm font-semibold text-gray-900">Công việc hôm nay</h3>
      </div>
      <div class="divide-y divide-gray-50 p-2">
        ${!hasItems
          ? `<div class="px-3 py-8 text-center text-sm text-gray-400">
               <i data-lucide="check-circle" class="mx-auto mb-2 h-8 w-8 text-green-400"></i>
               <p>Không có việc cần xử lý hôm nay</p>
             </div>`
          : ''}
        ${overdueList.length > 0
          ? `<div class="px-3 pt-2 pb-1">
               <p class="text-xs font-semibold uppercase tracking-wider text-red-500">Quá hạn (${data.overdueCount})</p>
             </div>
             ${overdueList.map(renderRow).join('')}
             ${data.overdueCount > 5
               ? `<a href="#/receivables?period=overdue" class="block px-3 py-2 text-center text-xs text-teal-600 hover:underline">
                    Xem tất cả ${data.overdueCount} hợp đồng quá hạn
                  </a>`
               : ''}`
          : ''}
        ${dueTodayList.length > 0
          ? `<div class="px-3 pt-3 pb-1">
               <p class="text-xs font-semibold uppercase tracking-wider text-amber-500">Đến hạn hôm nay (${dueTodayList.length})</p>
             </div>
             ${dueTodayList.map(renderRow).join('')}`
          : ''}
      </div>
    </div>`;
}

/** 4. Bảng tổng hợp theo loại hợp đồng */
function renderSummaryTable(data) {
  const contracts = data.allContracts || [];
  const types = ['pawn', 'unsecured_loan', 'installment'];

  /** Tính thống kê cho 1 loại HĐ */
  function calcStats(type) {
    const list = contracts.filter((r) => r.CONTRACT_TYPE === type && r.IS_ACTIVE !== 0);
    const active = list.filter((r) => r.STATUS === 'active' || r.STATUS === 'overdue');
    return {
      count: active.length,
      totalLoan: active.reduce((s, r) => s + Number(r.LOAN_AMOUNT || 0), 0),
      totalPaid: active.reduce((s, r) => s + Number(r.PAID_AMOUNT || 0), 0),
      totalRemaining: active.reduce((s, r) => s + remaining(r), 0),
      dailyInterest: Math.round(active.reduce((s, r) => s + dailyInterest(r), 0)),
    };
  }

  const rows = types.map((t) => ({ type: t, label: TYPE_LABELS[t] || t, ...calcStats(t) }));
  const totals = {
    count: rows.reduce((s, r) => s + r.count, 0),
    totalLoan: rows.reduce((s, r) => s + r.totalLoan, 0),
    totalPaid: rows.reduce((s, r) => s + r.totalPaid, 0),
    totalRemaining: rows.reduce((s, r) => s + r.totalRemaining, 0),
    dailyInterest: rows.reduce((s, r) => s + r.dailyInterest, 0),
  };

  return `
    <div class="mb-6 rounded-xl border border-gray-200 bg-white shadow-sm">
      <div class="border-b border-gray-100 px-5 py-4">
        <h3 class="text-sm font-semibold text-gray-900">Tổng hợp theo loại hợp đồng</h3>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-gray-100 bg-gray-50/50 text-left">
              <th class="px-5 py-3 font-medium text-gray-500">Loại HĐ</th>
              <th class="px-5 py-3 text-right font-medium text-gray-500">Số HĐ</th>
              <th class="px-5 py-3 text-right font-medium text-gray-500">Tổng cho vay</th>
              <th class="px-5 py-3 text-right font-medium text-gray-500">Đã thu</th>
              <th class="px-5 py-3 text-right font-medium text-gray-500">Còn lại</th>
              <th class="px-5 py-3 text-right font-medium text-gray-500">Lãi/ngày</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-50">
            ${rows.map((r) => `
              <tr class="hover:bg-gray-50">
                <td class="px-5 py-3 font-medium text-gray-900">${r.label}</td>
                <td class="px-5 py-3 text-right text-gray-700">${r.count}</td>
                <td class="px-5 py-3 text-right text-gray-700">${formatCurrencyShort(r.totalLoan)}</td>
                <td class="px-5 py-3 text-right text-green-600">${formatCurrencyShort(r.totalPaid)}</td>
                <td class="px-5 py-3 text-right text-red-600">${formatCurrencyShort(r.totalRemaining)}</td>
                <td class="px-5 py-3 text-right text-teal-600">${formatCurrency(r.dailyInterest)}</td>
              </tr>`).join('')}
          </tbody>
          <tfoot>
            <tr class="border-t border-gray-200 bg-gray-50/80 font-semibold">
              <td class="px-5 py-3 text-gray-900">Tổng cộng</td>
              <td class="px-5 py-3 text-right text-gray-900">${totals.count}</td>
              <td class="px-5 py-3 text-right text-gray-900">${formatCurrencyShort(totals.totalLoan)}</td>
              <td class="px-5 py-3 text-right text-green-600">${formatCurrencyShort(totals.totalPaid)}</td>
              <td class="px-5 py-3 text-right text-red-600">${formatCurrencyShort(totals.totalRemaining)}</td>
              <td class="px-5 py-3 text-right text-teal-600">${formatCurrency(totals.dailyInterest)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>`;
}

/** 5. Biểu đồ Chart.js + card chờ duyệt */
function renderChartsSection(data) {
  return `
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <!-- Cột biểu đồ (2/3) -->
      <div class="space-y-6 lg:col-span-2">
        <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
          <!-- Biểu đồ 1: Tình hình thu lãi -->
          <div class="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h3 class="mb-4 text-sm font-semibold text-gray-900">Tình hình thu lãi</h3>
            <div class="flex items-center justify-center" style="height:220px">
              <canvas id="chart-interest"></canvas>
            </div>
          </div>
          <!-- Biểu đồ 2: Tỷ lệ cho vay -->
          <div class="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h3 class="mb-4 text-sm font-semibold text-gray-900">Tỷ lệ cho vay</h3>
            <div class="flex items-center justify-center" style="height:220px">
              <canvas id="chart-loan-type"></canvas>
            </div>
          </div>
        </div>
      </div>

      <!-- Cột phải: Chờ duyệt (1/3) -->
      <div>
        ${renderPendingCard(data)}
      </div>
    </div>`;
}

/** Card chờ duyệt bên phải biểu đồ */
function renderPendingCard(data) {
  const pending = (data.allContracts || []).filter((r) => r.STATUS === 'pending');

  return `
    <div class="rounded-xl border border-gray-200 bg-white shadow-sm">
      <div class="flex items-center justify-between border-b border-gray-100 px-5 py-4">
        <h3 class="text-sm font-semibold text-gray-900">Chờ duyệt</h3>
        <span class="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-blue-100 px-2 text-xs font-bold text-blue-700">
          ${pending.length}
        </span>
      </div>
      <div class="divide-y divide-gray-50 p-2">
        ${pending.length === 0
          ? `<div class="px-3 py-6 text-center text-sm text-gray-400">Không có hợp đồng chờ duyệt</div>`
          : pending.slice(0, 5).map((r) => `
              <a href="#/pawn?status=pending" class="flex items-center justify-between rounded-lg px-3 py-2.5 hover:bg-gray-50 transition-colors">
                <div class="min-w-0">
                  <p class="truncate text-sm font-medium text-gray-900">${escapeHtml(r.CONTRACT_CODE)}</p>
                  <p class="truncate text-xs text-gray-500">${escapeHtml(r.CUSTOMER_NAME)}</p>
                </div>
                <span class="flex-shrink-0 text-sm font-semibold text-blue-600">${formatCurrencyShort(r.LOAN_AMOUNT)}</span>
              </a>`).join('')}
        ${pending.length > 5
          ? `<a href="#/pawn?status=pending" class="block px-3 py-2 text-center text-xs text-teal-600 hover:underline">
               Xem tất cả ${pending.length} hợp đồng
             </a>`
          : ''}
      </div>
    </div>`;
}

// ─── Chart.js rendering ────────────────────────────────────

/** Khởi tạo biểu đồ Chart.js sau khi DOM đã render */
function initCharts(data) {
  const Chart = window.Chart;
  if (!Chart) return;

  // Biểu đồ 1: Tình hình thu lãi (Đã thu vs Chưa thu)
  const paidAmount = data.totalPaidAmount || 0;
  const unpaidAmount = Math.max(0, (data.totalLoanAmount || 0) - paidAmount);

  const interestEl = document.getElementById('chart-interest');
  if (interestEl) {
    const ctx = interestEl.getContext('2d');
    const chart1 = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Đã thu', 'Chưa thu'],
        datasets: [{
          data: [paidAmount, unpaidAmount],
          backgroundColor: ['#10b981', '#ef4444'],
          borderWidth: 0,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.label}: ${formatCurrencyShort(ctx.raw)}`,
            },
          },
        },
      },
    });
    chartInstances.push(chart1);
  }

  // Biểu đồ 2: Tỷ lệ cho vay theo loại HĐ
  const contracts = data.allContracts || [];
  const activeContracts = contracts.filter((r) => r.STATUS === 'active' || r.STATUS === 'overdue');
  const types = ['pawn', 'unsecured_loan', 'installment'];
  const loanByType = types.map((t) =>
    activeContracts
      .filter((r) => r.CONTRACT_TYPE === t)
      .reduce((s, r) => s + Number(r.LOAN_AMOUNT || 0), 0),
  );

  const loanTypeEl = document.getElementById('chart-loan-type');
  if (loanTypeEl) {
    const ctx2 = loanTypeEl.getContext('2d');
    const chart2 = new Chart(ctx2, {
      type: 'doughnut',
      data: {
        labels: types.map((t) => TYPE_LABELS[t] || t),
        datasets: [{
          data: loanByType,
          backgroundColor: ['#14b8a6', '#3b82f6', '#f59e0b'],
          borderWidth: 0,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.label}: ${formatCurrencyShort(ctx.raw)}`,
            },
          },
        },
      },
    });
    chartInstances.push(chart2);
  }
}

// ─── Loading spinner ───────────────────────────────────────

function renderLoading() {
  return `
    <div class="flex items-center justify-center py-20">
      <div class="flex flex-col items-center gap-3">
        <div class="h-8 w-8 animate-spin rounded-full border-4 border-teal-200 border-t-teal-600"></div>
        <p class="text-sm text-gray-500">Đang tải dữ liệu...</p>
      </div>
    </div>`;
}

// ─── Main render / destroy ─────────────────────────────────

/** Render trang Dashboard vào container */
export async function render(container) {
  cleanups = [];
  chartInstances = [];

  // 1. Hiển thị loading
  container.innerHTML = `
    <div class="mb-1">
      <h1 class="text-2xl font-bold text-gray-900">Trang chủ</h1>
      <p class="text-sm text-gray-500">${todayVietnamese()}</p>
    </div>
    ${renderLoading()}`;
  refreshIcons();

  // 2. Gọi API lấy dữ liệu
  let data;
  try {
    data = await getDashboardSummary();
  } catch (err) {
    showToast('Lỗi tải dữ liệu dashboard: ' + err.message, 'error');
    container.innerHTML = `
      <div class="mb-1">
        <h1 class="text-2xl font-bold text-gray-900">Trang chủ</h1>
        <p class="text-sm text-gray-500">${todayVietnamese()}</p>
      </div>
      <div class="mt-8 text-center text-sm text-gray-400">Không thể tải dữ liệu. Vui lòng thử lại.</div>`;
    return;
  }

  // 3. Render toàn bộ nội dung
  container.innerHTML = `
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-gray-900">Trang chủ</h1>
      <p class="text-sm text-gray-500">${todayVietnamese()}</p>
    </div>
    ${renderReceivablesBar(data)}
    ${renderStatCards(data)}
    <div class="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div>${renderTaskList(data)}</div>
      <div class="hidden lg:block"></div>
    </div>
    ${renderSummaryTable(data)}
    ${renderChartsSection(data)}
  `;

  refreshIcons();

  // 4. Khởi tạo biểu đồ (sau khi DOM đã sẵn sàng)
  requestAnimationFrame(() => initCharts(data));
}

/** Dọn dẹp khi rời trang: hủy Chart.js instances + event listeners */
export function destroy() {
  chartInstances.forEach((c) => {
    try { c.destroy(); } catch (_) { /* ignore */ }
  });
  chartInstances = [];
  cleanups.forEach((fn) => fn());
  cleanups = [];
}
