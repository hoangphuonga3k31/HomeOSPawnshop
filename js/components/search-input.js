/**
 * SearchInput - ô tìm kiếm với icon
 */

/**
 * Render search input HTML
 * @param {string} value - Giá trị hiện tại
 * @param {string} placeholder - Placeholder text
 * @returns {string} HTML string
 */
export function renderSearchInput(value = '', placeholder = 'Tìm kiếm...') {
  return `
    <div class="relative">
      <i data-lucide="search" class="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-gray-400"></i>
      <input
        type="text"
        id="search-input"
        value="${value}"
        placeholder="${placeholder}"
        class="w-full rounded-lg border border-gray-200 bg-white py-2 pl-10 pr-4 text-sm text-gray-900 placeholder-gray-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
      />
    </div>`;
}
