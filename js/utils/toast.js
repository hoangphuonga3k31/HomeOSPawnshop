/**
 * Tiện ích thông báo - wrapper cho SweetAlert2
 */

/** Hiển thị toast notification */
export function showToast(msg, type = 'success') {
  if (!window.Swal) {
    alert(msg);
    return;
  }
  Swal.fire({
    toast: true,
    position: 'top-end',
    icon: type,
    title: msg,
    timer: 2500,
    showConfirmButton: false,
    timerProgressBar: true,
  });
}

/** Hiển thị dialog xác nhận xóa */
export async function confirmDelete(title = 'Xác nhận xóa?', text = 'Dữ liệu sẽ không thể khôi phục') {
  if (!window.Swal) return confirm(title);
  const result = await Swal.fire({
    title,
    text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#dc2626',
    cancelButtonColor: '#6b7280',
    confirmButtonText: 'Xóa',
    cancelButtonText: 'Hủy',
  });
  return result.isConfirmed;
}

/** Hiển thị dialog xác nhận chung */
export async function confirmAction(title, text, confirmText = 'Xác nhận') {
  if (!window.Swal) return confirm(title);
  const result = await Swal.fire({
    title,
    text,
    icon: 'question',
    showCancelButton: true,
    confirmButtonColor: '#0d9488',
    cancelButtonColor: '#6b7280',
    confirmButtonText: confirmText,
    cancelButtonText: 'Hủy',
  });
  return result.isConfirmed;
}
