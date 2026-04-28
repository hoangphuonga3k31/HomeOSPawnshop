/**
 * State management đơn giản - pub/sub pattern thay thế Zustand
 */

/** Tạo reactive store với pub/sub */
export function createStore(initial) {
  let state = { ...initial };
  const listeners = new Set();

  return {
    /** Lấy state hiện tại */
    get() {
      return state;
    },

    /** Cập nhật state (merge partial) */
    set(partial) {
      state = { ...state, ...partial };
      listeners.forEach((fn) => fn(state));
    },

    /** Đăng ký lắng nghe thay đổi, trả về hàm unsubscribe */
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

/** Store xác thực - lưu thông tin user */
export const authStore = createStore({
  user: null,
});

/** Store UI - trạng thái sidebar */
export const uiStore = createStore({
  sidebarCollapsed: false,
});

/** Store workflow - số lượng nợ phải thu, chờ duyệt */
export const workflowStore = createStore({
  receivableCount: 0,
  pendingCount: 0,
});
