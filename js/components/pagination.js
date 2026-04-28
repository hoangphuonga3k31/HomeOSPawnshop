/**
 * Pagination - phân trang
 */

/**
 * Render pagination HTML
 * @param {number} page - Trang hiện tại (1-based)
 * @param {number} totalPages - Tổng số trang
 * @returns {string} HTML string
 */
export function renderPagination(page, totalPages) {
  if (!totalPages || totalPages <= 1) return '';

  const prevDisabled = page <= 1 ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100 cursor-pointer';
  const nextDisabled = page >= totalPages ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100 cursor-pointer';

  return `
    <div class="mt-4 flex items-center justify-between">
      <p class="text-sm text-gray-500">Trang ${page} / ${totalPages}</p>
      <div class="flex items-center gap-2">
        <button data-page-action="prev" class="rounded-lg border border-gray-200 px-3 py-1.5 text-sm ${prevDisabled}" ${page <= 1 ? 'disabled' : ''}>
          <i data-lucide="chevron-left" class="w-4 h-4 inline"></i> Trước
        </button>
        <button data-page-action="next" class="rounded-lg border border-gray-200 px-3 py-1.5 text-sm ${nextDisabled}" ${page >= totalPages ? 'disabled' : ''}>
          Sau <i data-lucide="chevron-right" class="w-4 h-4 inline"></i>
        </button>
      </div>
    </div>`;
}
