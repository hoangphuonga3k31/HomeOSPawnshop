/**
 * Tabs - thanh tab chuyển trạng thái
 */

/**
 * Render tabs HTML
 * @param {Array<{ key: string, label: string }>} tabs
 * @param {string} activeKey
 * @returns {string} HTML string
 */
export function renderTabs(tabs, activeKey) {
  let html = '<div class="flex gap-1 rounded-lg bg-gray-100 p-1">';
  for (const tab of tabs) {
    const active = tab.key === activeKey;
    const cls = active
      ? 'bg-white text-teal-700 shadow-sm font-medium'
      : 'text-gray-500 hover:text-gray-700';
    html += `<button data-tab-key="${tab.key}" class="rounded-md px-4 py-2 text-sm transition-all ${cls}">${tab.label}</button>`;
  }
  html += '</div>';
  return html;
}
