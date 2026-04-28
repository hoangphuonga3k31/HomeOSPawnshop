/**
 * Layout chính - Sidebar + Header + Content area
 * Render shell HTML và quản lý navigation
 */

import { getSidebarMenu } from './sidebar-menu.js';
import { uiStore, workflowStore } from '../stores/state.js';
import { getCurrentUserName } from '../api/http.js';
import { $, on } from '../utils/dom.js';

/** Tạo icon HTML từ Lucide icon name */
function icon(name, cls = 'w-5 h-5') {
  return `<i data-lucide="${name}" class="${cls}"></i>`;
}

/** Render sidebar HTML */
function renderSidebar(currentPath) {
  const collapsed = uiStore.get().sidebarCollapsed;
  const badges = { receivable: workflowStore.get().receivableCount };
  const menu = getSidebarMenu(badges);
  const w = collapsed ? 'w-16' : 'w-60';

  let menuHtml = '';
  for (const group of menu) {
    if (group.label && !collapsed) {
      menuHtml += `<div class="px-3 pt-4 pb-1 text-xs font-semibold uppercase text-gray-400 tracking-wider">${group.label}</div>`;
    }
    for (const item of group.items) {
      const active = currentPath === item.path;
      const activeClass = active ? 'sidebar-item-active' : 'text-gray-600 hover:bg-gray-100';
      const badgeHtml = item.badge
        ? `<span class="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-bold text-white badge-pulse">${item.badge}</span>`
        : '';

      if (collapsed) {
        menuHtml += `
          <a href="#${item.path}" class="flex items-center justify-center rounded-lg p-3 ${activeClass}" title="${item.label}">
            ${icon(item.icon)}
            ${item.badge ? `<span class="absolute top-0 right-0 h-2 w-2 rounded-full bg-red-500"></span>` : ''}
          </a>`;
      } else {
        menuHtml += `
          <a href="#${item.path}" class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${activeClass}">
            ${icon(item.icon)}
            <span>${item.label}</span>
            ${badgeHtml}
          </a>`;
      }
    }
  }

  return `
    <aside id="sidebar" class="${w} flex-shrink-0 flex flex-col border-r border-gray-200 bg-white overflow-y-auto">
      <!-- Logo -->
      <div class="flex items-center gap-2 border-b border-gray-100 px-4 py-4">
        ${icon('landmark', 'w-7 h-7 text-teal-600')}
        ${collapsed ? '' : '<span class="text-lg font-bold text-teal-700">CamDoHomeOS</span>'}
      </div>
      <!-- Menu -->
      <nav class="flex-1 space-y-0.5 px-2 py-3">
        ${menuHtml}
      </nav>
    </aside>`;
}

/** Render header HTML */
function renderHeader() {
  const userName = getCurrentUserName();
  const receivableCount = workflowStore.get().receivableCount;

  return `
    <header class="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-3">
      <div class="flex items-center gap-3">
        <button id="btn-toggle-sidebar" class="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
          ${icon('menu')}
        </button>
      </div>
      <div class="flex items-center gap-4">
        ${receivableCount > 0
          ? `<a href="#/receivables" class="relative rounded-lg p-2 text-gray-500 hover:bg-gray-100">
              ${icon('bell')}
              <span class="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">${receivableCount}</span>
            </a>`
          : ''}
        <div class="flex items-center gap-2 text-sm text-gray-600">
          ${icon('user', 'w-4 h-4')}
          <span>${userName}</span>
        </div>
      </div>
    </header>`;
}

/** Render toàn bộ layout shell */
export function renderLayout(currentPath) {
  return `
    ${renderSidebar(currentPath)}
    <div class="flex flex-1 flex-col overflow-hidden">
      ${renderHeader()}
      <main id="page-content" class="flex-1 overflow-y-auto p-6"></main>
    </div>`;
}

/** Bind layout events (toggle sidebar) */
export function bindLayoutEvents() {
  return on('#btn-toggle-sidebar', 'click', () => {
    const collapsed = !uiStore.get().sidebarCollapsed;
    uiStore.set({ sidebarCollapsed: collapsed });
  });
}

/** Tạo Lucide icons cho tất cả [data-lucide] elements */
export function refreshIcons() {
  if (window.lucide) {
    window.lucide.createIcons();
  }
}
