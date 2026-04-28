/**
 * StatCard - thẻ thống kê với icon, giá trị, subtitle
 */

const ACCENT_MAP = {
  red: { bg: 'bg-red-50', icon: 'text-red-600', border: 'border-red-200' },
  amber: { bg: 'bg-amber-50', icon: 'text-amber-600', border: 'border-amber-200' },
  teal: { bg: 'bg-teal-50', icon: 'text-teal-600', border: 'border-teal-200' },
  blue: { bg: 'bg-blue-50', icon: 'text-blue-600', border: 'border-blue-200' },
  green: { bg: 'bg-green-50', icon: 'text-green-600', border: 'border-green-200' },
};

/**
 * Render stat card HTML
 * @param {{ title: string, value: string, subtitle?: string, icon: string, accent?: string, link?: string }} opts
 */
export function renderStatCard({ title, value, subtitle, icon, accent = 'teal', link }) {
  const colors = ACCENT_MAP[accent] || ACCENT_MAP.teal;
  const tag = link ? 'a' : 'div';
  const href = link ? `href="${link}"` : '';

  return `
    <${tag} ${href} class="rounded-xl border ${colors.border} ${colors.bg} p-5 ${link ? 'hover:shadow-md transition-shadow cursor-pointer' : ''}">
      <div class="flex items-start justify-between">
        <div>
          <p class="text-sm font-medium text-gray-500">${title}</p>
          <p class="mt-1 text-2xl font-bold text-gray-900">${value}</p>
          ${subtitle ? `<p class="mt-0.5 text-xs text-gray-400">${subtitle}</p>` : ''}
        </div>
        <div class="rounded-lg ${colors.bg} p-2 ${colors.icon}">
          <i data-lucide="${icon}" class="w-5 h-5"></i>
        </div>
      </div>
    </${tag}>`;
}
