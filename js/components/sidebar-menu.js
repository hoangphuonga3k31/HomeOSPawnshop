/**
 * Cấu hình menu sidebar
 * Icon dùng tên Lucide (string) - render bằng lucide.createElement
 */

/**
 * Tạo menu với badges động
 * @param {{ receivable?: number }} badges
 * @returns {Array<{ label?: string, items: Array<{ label: string, path: string, icon: string, badge?: number }> }>}
 */
export function getSidebarMenu(badges = {}) {
  return [
    {
      items: [
        { label: 'Trang chủ', path: '/', icon: 'home' },
        {
          label: 'Nợ phải thu',
          path: '/receivables',
          icon: 'file-text',
          badge: badges.receivable > 0 ? badges.receivable : undefined,
        },
        { label: 'Đóng tiền nhanh', path: '/quick-payment', icon: 'zap' },
      ],
    },
    {
      label: 'Hợp đồng',
      items: [
        { label: 'Cầm đồ', path: '/pawn', icon: 'landmark' },
        { label: 'Tín chấp', path: '/unsecured-loan', icon: 'shield' },
        { label: 'Trả góp', path: '/installment', icon: 'calendar-check' },
        { label: 'Huy động vốn', path: '/capital', icon: 'trending-up' },
      ],
    },
    {
      label: 'Quản lý',
      items: [
        { label: 'Mua bán', path: '/trade', icon: 'shopping-cart' },
        { label: 'Khách hàng', path: '/customers', icon: 'users' },
        { label: 'Tài sản', path: '/assets', icon: 'package' },
        { label: 'Nhân viên', path: '/employees', icon: 'user-cog' },
        { label: 'Thu chi', path: '/finance', icon: 'wallet' },
      ],
    },
    {
      label: 'Hệ thống',
      items: [
        { label: 'Báo cáo', path: '/reports', icon: 'bar-chart-3' },
        { label: 'Cài đặt', path: '/settings', icon: 'settings' },
      ],
    },
  ];
}
