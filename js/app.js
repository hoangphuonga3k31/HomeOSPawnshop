/**
 * Main App - Hash-based SPA router + layout
 * Entry point: khởi tạo app, routing, render layout
 */

import { renderLayout, bindLayoutEvents, refreshIcons } from './components/layout.js';
import { uiStore, workflowStore } from './stores/state.js';
import { $, html } from './utils/dom.js';

/** Route map: path → lazy import page module */
const routes = {
  '/': () => import('./pages/dashboard.js'),
  '/pawn': () => import('./pages/pawn.js'),
  '/unsecured-loan': () => import('./pages/unsecured-loan.js'),
  '/installment': () => import('./pages/installment.js'),
  '/customers': () => import('./pages/customers.js'),
  '/receivables': () => import('./pages/receivables.js'),
  '/quick-payment': () => import('./pages/quick-payment.js'),
  '/capital': () => import('./pages/capital.js'),
  '/finance': () => import('./pages/finance.js'),
  '/assets': () => import('./pages/assets.js'),
  '/trade': () => import('./pages/trade.js'),
  '/employees': () => import('./pages/employees.js'),
  '/reports': () => import('./pages/reports.js'),
  '/settings': () => import('./pages/settings.js'),
};

/** Module hiện tại đang active (để gọi destroy khi navigate) */
let currentModule = null;

/** Lấy path từ hash: "#/pawn" → "/pawn", "" → "/" */
function getPath() {
  const hash = window.location.hash.replace('#', '') || '/';
  return hash.split('?')[0]; // bỏ query string
}

/** Lấy query params từ hash: "#/receivables?period=overdue" → { period: 'overdue' } */
export function getHashParams() {
  const hash = window.location.hash.replace('#', '');
  const qIdx = hash.indexOf('?');
  if (qIdx === -1) return {};
  return Object.fromEntries(new URLSearchParams(hash.slice(qIdx)));
}

/** Navigate đến path */
export function navigate(path) {
  window.location.hash = path;
}

/** Render layout + load page */
async function handleRoute() {
  const path = getPath();
  const app = $('#app');

  // Destroy module cũ
  if (currentModule && currentModule.destroy) {
    currentModule.destroy();
  }
  currentModule = null;

  // Render layout shell
  html(app, renderLayout(path));
  const layoutCleanup = bindLayoutEvents();
  refreshIcons();

  // Tìm và load page module
  const loader = routes[path];
  if (!loader) {
    html('#page-content', `
      <div class="flex flex-col items-center justify-center py-20 text-gray-400">
        <i data-lucide="file-question" class="w-16 h-16 mb-4"></i>
        <h2 class="text-xl font-semibold">Trang không tồn tại</h2>
        <p class="mt-2">Đường dẫn <code class="bg-gray-100 px-2 py-1 rounded">${path}</code> không hợp lệ</p>
        <a href="#/" class="mt-4 text-teal-600 hover:underline">Về trang chủ</a>
      </div>`);
    refreshIcons();
    return;
  }

  // Loading state
  html('#page-content', `
    <div class="flex items-center justify-center py-20">
      <div class="spinner"></div>
    </div>`);

  try {
    const mod = await loader();
    currentModule = mod;
    const container = $('#page-content');
    if (container && mod.render) {
      await mod.render(container);
      refreshIcons();
    }
  } catch (err) {
    console.error('Error loading page:', err);
    html('#page-content', `
      <div class="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-600">
        <p class="font-semibold">Lỗi tải trang</p>
        <p class="mt-1 text-sm">${err.message}</p>
      </div>`);
  }
}

/** Khởi tạo app */
async function init() {
  // Lắng nghe thay đổi route
  window.addEventListener('hashchange', handleRoute);

  // Khi sidebar state thay đổi → re-render layout
  uiStore.subscribe(() => handleRoute());
  workflowStore.subscribe(() => {
    // Chỉ update badges, không re-render toàn bộ
    // (sẽ cập nhật khi navigate)
  });

  // Load receivable count ban đầu (nền)
  loadWorkflowCounts();

  // Render trang đầu tiên
  await handleRoute();

  // Refresh workflow counts mỗi 5 phút
  setInterval(loadWorkflowCounts, 5 * 60 * 1000);
}

/** Load số lượng nợ phải thu để hiển thị badge */
async function loadWorkflowCounts() {
  try {
    const { getReceivables } = await import('./services/contract.service.js');
    const result = await getReceivables({ page: 1, pageSize: 1 });
    workflowStore.set({
      receivableCount: (result.summary.overdueCount || 0) + (result.summary.dueTodayCount || 0),
    });
  } catch (e) {
    // Bỏ qua lỗi - badge sẽ không hiển thị
    console.warn('Không thể tải workflow counts:', e.message);
  }
}

// Khởi chạy
init();
