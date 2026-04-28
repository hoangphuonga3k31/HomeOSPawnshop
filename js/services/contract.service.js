/**
 * Contract Service - CRUD hợp đồng qua DynamicData API
 * Bảng: CD_CONTRACT + CD_PAYMENT
 * Dùng UPPER_SNAKE_CASE trực tiếp, không mapping
 */

import { getRows, addRow, editRow, deleteRow } from '../api/dynamic-data.js';
import { TABLES } from '../config.js';

const T = TABLES.CONTRACT;
const T_PAY = TABLES.PAYMENT;

/**
 * Lấy danh sách hợp đồng (client-side search + pagination)
 * @param {{ status?, contractType?, search?, page?, pageSize?, sortBy?, sortOrder? }} filter
 */
export async function getContracts(filter = {}) {
  const conditions = ['IS_ACTIVE=1'];
  if (filter.status) conditions.push(`STATUS='${filter.status}'`);
  if (filter.contractType) conditions.push(`CONTRACT_TYPE='${filter.contractType}'`);
  if (filter.customerId) conditions.push(`CUSTOMER_ID=${filter.customerId}`);

  const condition = conditions.join(' AND ');
  const orderBy = filter.sortBy
    ? `${filter.sortBy} ${(filter.sortOrder || 'DESC').toUpperCase()}`
    : 'CREATED_DATE DESC';

  let rows = await getRows(T, { condition, orderBy });

  // Client-side search
  if (filter.search) {
    const s = filter.search.toLowerCase();
    rows = rows.filter(
      (r) =>
        (r.CUSTOMER_NAME || '').toLowerCase().includes(s) ||
        (r.CONTRACT_CODE || '').toLowerCase().includes(s),
    );
  }

  // Client-side pagination
  const page = filter.page || 1;
  const pageSize = filter.pageSize || 20;
  const total = rows.length;
  const data = rows.slice((page - 1) * pageSize, page * pageSize);

  return { data, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
}

/** Lấy chi tiết 1 hợp đồng */
export async function getContractById(id) {
  const rows = await getRows(T, { condition: `PR_KEY=${id} AND IS_ACTIVE=1` });
  if (!rows.length) throw new Error(`Hợp đồng #${id} không tồn tại`);
  return rows[0];
}

/** Tạo hợp đồng mới */
export async function createContract(data) {
  data.PAID_AMOUNT = 0;
  data.STATUS = 'active';
  return addRow(T, data);
}

/** Cập nhật hợp đồng (gửi kèm VERSION) */
export async function updateContract(data) {
  return editRow(T, data);
}

/** Xóa mềm hợp đồng */
export async function deleteContract(id, version) {
  return deleteRow(T, { PR_KEY: Number(id), VERSION: version });
}

/** Thanh toán (2 API calls: update contract + add payment) */
export async function makePayment({ contractId, version, amount, paymentType, note }) {
  // 1. Lấy PAID_AMOUNT hiện tại
  const rows = await getRows(T, { condition: `PR_KEY=${contractId}` });
  if (!rows.length) throw new Error('Hợp đồng không tồn tại');
  const currentPaid = Number(rows[0].PAID_AMOUNT || 0);

  // 2. EDIT CD_CONTRACT
  await editRow(T, {
    PR_KEY: Number(contractId),
    VERSION: version,
    PAID_AMOUNT: currentPaid + amount,
  });

  // 3. ADD CD_PAYMENT
  await addRow(T_PAY, {
    CONTRACT_ID: Number(contractId),
    AMOUNT: amount,
    PAYMENT_TYPE: paymentType,
    NOTE: note || '',
  });
}

/** Tất toán hợp đồng */
export async function settleContract(id, version) {
  const rows = await getRows(T, { condition: `PR_KEY=${id}` });
  if (!rows.length) throw new Error('Hợp đồng không tồn tại');

  return editRow(T, {
    PR_KEY: Number(id),
    VERSION: version,
    STATUS: 'settled',
    PAID_AMOUNT: rows[0].LOAN_AMOUNT,
  });
}

/** Gia hạn hợp đồng */
export async function extendContract(id, version, newDueDate) {
  return editRow(T, {
    PR_KEY: Number(id),
    VERSION: version,
    DUE_DATE: newDueDate,
    STATUS: 'active',
  });
}

/** Thanh lý hợp đồng (chỉ cho cầm đồ) */
export async function liquidateContract(id, version) {
  return editRow(T, {
    PR_KEY: Number(id),
    VERSION: version,
    STATUS: 'liquidated',
  });
}

/** Lấy danh sách nợ phải thu (overdue, due today, due this week) */
export async function getReceivables(filter = {}) {
  const rows = await getRows(T, {
    condition: "IS_ACTIVE=1 AND (STATUS='active' OR STATUS='overdue')",
    orderBy: 'DUE_DATE ASC',
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekLater = new Date(today);
  weekLater.setDate(weekLater.getDate() + 7);

  function categorize(row) {
    const d = row.DUE_DATE ? new Date(row.DUE_DATE) : null;
    if (d) d.setHours(0, 0, 0, 0);
    if (!d) return 'active';
    if (row.STATUS === 'overdue' || d < today) return 'overdue';
    if (d.getTime() === today.getTime()) return 'today';
    if (d <= weekLater) return 'this_week';
    return 'active';
  }

  const remaining = (r) => Number(r.LOAN_AMOUNT || 0) - Number(r.PAID_AMOUNT || 0);
  const overdueList = rows.filter((r) => categorize(r) === 'overdue');
  const todayList = rows.filter((r) => categorize(r) === 'today');
  const weekList = rows.filter((r) => categorize(r) === 'this_week');

  const summary = {
    overdueCount: overdueList.length,
    overdueAmount: overdueList.reduce((s, r) => s + remaining(r), 0),
    dueTodayCount: todayList.length,
    dueTodayAmount: todayList.reduce((s, r) => s + remaining(r), 0),
    dueThisWeekCount: weekList.length,
    dueThisWeekAmount: weekList.reduce((s, r) => s + remaining(r), 0),
    totalReceivableInterest: 0,
  };

  // Filter
  let filtered = rows.filter((r) => ['overdue', 'today', 'this_week'].includes(categorize(r)));
  if (filter.period && filter.period !== 'all') {
    filtered = filtered.filter((r) => categorize(r) === filter.period);
  }
  if (filter.contractType) {
    filtered = filtered.filter((r) => r.CONTRACT_TYPE === filter.contractType);
  }
  if (filter.search) {
    const s = filter.search.toLowerCase();
    filtered = filtered.filter(
      (r) =>
        (r.CUSTOMER_NAME || '').toLowerCase().includes(s) ||
        (r.CONTRACT_CODE || '').toLowerCase().includes(s),
    );
  }

  const page = filter.page || 1;
  const pageSize = filter.pageSize || 20;
  const total = filtered.length;

  return {
    summary,
    data: filtered.slice((page - 1) * pageSize, page * pageSize),
    pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
  };
}

/** Lấy dữ liệu tổng hợp cho Dashboard */
export async function getDashboardSummary() {
  const rows = await getRows(T, { condition: 'IS_ACTIVE=1' });

  const active = rows.filter((r) => r.STATUS === 'active' || r.STATUS === 'overdue');
  const settled = rows.filter((r) => r.STATUS === 'settled');
  const pending = rows.filter((r) => r.STATUS === 'pending');

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekLater = new Date(today);
  weekLater.setDate(weekLater.getDate() + 7);

  const overdue = active.filter((r) => {
    const d = r.DUE_DATE ? new Date(r.DUE_DATE) : null;
    if (d) d.setHours(0, 0, 0, 0);
    return r.STATUS === 'overdue' || (d && d < today);
  });

  const dueToday = active.filter((r) => {
    if (!r.DUE_DATE) return false;
    const d = new Date(r.DUE_DATE);
    d.setHours(0, 0, 0, 0);
    return d.getTime() === today.getTime();
  });

  const remaining = (r) => Number(r.LOAN_AMOUNT || 0) - Number(r.PAID_AMOUNT || 0);

  return {
    totalActiveContracts: active.length,
    totalSettledContracts: settled.length,
    totalLoanAmount: active.reduce((s, r) => s + Number(r.LOAN_AMOUNT || 0), 0),
    totalPaidAmount: active.reduce((s, r) => s + Number(r.PAID_AMOUNT || 0), 0),
    dailyExpectedInterest: Math.round(
      active.reduce((s, r) => s + (remaining(r) * Number(r.INTEREST_RATE || 0) / 100) / 30, 0),
    ),
    pendingCount: pending.length,
    overdueContracts: overdue.slice(0, 5),
    dueTodayContracts: dueToday,
    overdueCount: overdue.length,
    dueTodayCount: dueToday.length,
    dueThisWeekCount: 0,
    totalReceivableCount: overdue.length + dueToday.length,
    totalReceivableAmount: [...overdue, ...dueToday].reduce((s, r) => s + remaining(r), 0),
    allContracts: rows,
  };
}
