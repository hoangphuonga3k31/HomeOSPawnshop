/**
 * Modal - hộp thoại overlay
 * Dùng global container #modal-root
 */

import { $ } from '../utils/dom.js';
import { refreshIcons } from './layout.js';

/**
 * Mở modal
 * @param {string} title - Tiêu đề
 * @param {string} bodyHtml - Nội dung HTML
 * @param {{ size?: 'sm'|'md'|'lg'|'xl', onClose?: Function }} opts
 */
export function openModal(title, bodyHtml, opts = {}) {
  const { size = 'md', onClose } = opts;
  const sizeClass = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }[size] || 'max-w-lg';

  const root = $('#modal-root');
  root.innerHTML = `
    <div class="modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" id="modal-overlay">
      <div class="modal-content w-full ${sizeClass} rounded-xl bg-white shadow-xl max-h-[90vh] flex flex-col" id="modal-box">
        <!-- Header -->
        <div class="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <h2 class="text-lg font-semibold text-gray-900">${title}</h2>
          <button id="modal-close-btn" class="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
        </div>
        <!-- Body -->
        <div class="flex-1 overflow-y-auto px-6 py-4">
          ${bodyHtml}
        </div>
      </div>
    </div>`;

  refreshIcons();

  // Bind close events
  const close = () => {
    root.innerHTML = '';
    if (onClose) onClose();
  };

  $('#modal-close-btn').addEventListener('click', close);
  $('#modal-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) close();
  });

  // ESC key
  const escHandler = (e) => {
    if (e.key === 'Escape') { close(); document.removeEventListener('keydown', escHandler); }
  };
  document.addEventListener('keydown', escHandler);
}

/** Đóng modal hiện tại */
export function closeModal() {
  const root = $('#modal-root');
  if (root) root.innerHTML = '';
}

/**
 * Mở modal với footer buttons
 * @param {string} title
 * @param {string} bodyHtml
 * @param {string} footerHtml - HTML cho footer (buttons)
 * @param {{ size?: string, onClose?: Function }} opts
 */
export function openModalWithFooter(title, bodyHtml, footerHtml, opts = {}) {
  const fullBody = `
    ${bodyHtml}
    <div class="border-t border-gray-200 mt-4 pt-4 flex items-center justify-end gap-3">
      ${footerHtml}
    </div>`;
  openModal(title, fullBody, opts);
}
