/**
 * Tiện ích DOM - helpers cho thao tác DOM thường dùng
 */

/** Shortcut querySelector */
export const $ = (sel, root = document) => root.querySelector(sel);

/** Shortcut querySelectorAll → Array */
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Set innerHTML */
export function html(el, str) {
  if (typeof el === 'string') el = $(el);
  if (el) el.innerHTML = str;
}

/** Thêm event listener và trả về hàm cleanup */
export function on(el, event, handler, opts) {
  if (typeof el === 'string') el = $(el);
  if (!el) return () => {};
  el.addEventListener(event, handler, opts);
  return () => el.removeEventListener(event, handler, opts);
}

/** Event delegation: lắng nghe event trên parent, filter theo selector */
export function delegate(parent, event, selector, handler) {
  if (typeof parent === 'string') parent = $(parent);
  if (!parent) return () => {};
  const listener = (e) => {
    const target = e.target.closest(selector);
    if (target && parent.contains(target)) {
      handler(e, target);
    }
  };
  parent.addEventListener(event, listener);
  return () => parent.removeEventListener(event, listener);
}

/** Debounce: trì hoãn gọi hàm */
export function debounce(fn, ms = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

/** Tạo element từ HTML string */
export function createElement(htmlStr) {
  const tpl = document.createElement('template');
  tpl.innerHTML = htmlStr.trim();
  return tpl.content.firstChild;
}

/** Ẩn element */
export function hide(el) {
  if (typeof el === 'string') el = $(el);
  if (el) el.classList.add('hidden');
}

/** Hiện element */
export function show(el) {
  if (typeof el === 'string') el = $(el);
  if (el) el.classList.remove('hidden');
}
