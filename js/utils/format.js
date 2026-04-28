/**
 * Tiện ích format - hiển thị tiền, ngày, phần trăm
 */

/** Format số tiền VND: 1500000 → "1.500.000" */
export function formatCurrency(n) {
  if (n == null || isNaN(n)) return '0';
  return Math.round(Number(n)).toLocaleString('vi-VN');
}

/** Format tiền rút gọn: 1500000 → "1.5tr" */
export function formatCurrencyShort(n) {
  if (n == null || isNaN(n)) return '0';
  n = Number(n);
  if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(1).replace('.0', '') + ' tỷ';
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1).replace('.0', '') + ' tr';
  if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(0) + 'k';
  return String(n);
}

/** Format ngày: ISO string → "dd/MM/yyyy" */
export function formatDate(str) {
  if (!str) return '—';
  const d = new Date(str);
  if (isNaN(d.getTime())) return str;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/** Format phần trăm: 0.15 hoặc 15 → "15%" */
export function formatPercent(n) {
  if (n == null) return '—';
  return Number(n).toFixed(2).replace(/\.?0+$/, '') + '%';
}

/** Ngày hôm nay dạng tiếng Việt: "Thứ Hai, 28/04/2026" */
export function todayVietnamese() {
  return new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/** Escape HTML để tránh XSS khi render user input */
export function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
