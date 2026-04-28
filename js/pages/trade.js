/**
 * Trang Mua bán - placeholder
 */

export async function render(container) {
  container.innerHTML = `
    <div class="mb-1">
      <h1 class="text-2xl font-bold text-gray-900">Mua bán</h1>
      <p class="text-sm text-gray-500">Quản lý mua bán tài sản</p>
    </div>
    <div class="mt-8 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 py-20 text-gray-400">
      <i data-lucide="shopping-cart" class="w-16 h-16 mb-4"></i>
      <h2 class="text-lg font-semibold">Tính năng đang phát triển</h2>
      <p class="mt-1 text-sm">Module mua bán sẽ được hoàn thiện trong phiên bản tiếp theo</p>
    </div>`;
}

export function destroy() {}
