import assert from 'node:assert/strict';

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const EXPENSE_CATEGORIES = new Set([
  'Alimentación',
  'Transporte',
  'Guías de Turismo',
  'Compras personales',
  'Ingreso a Eventos',
]);

interface MockAuth {
  uid: string;
  signInProvider: string;
}

interface MockContext {
  auth: MockAuth | null;
  parentProfileExists: boolean;
  parentOwnerId?: string;
}

function validateUserProfileCreate(
  ctx: MockContext,
  userId: string,
  payload: Record<string, unknown>
): boolean {
  if (!ctx.auth || ctx.auth.signInProvider === 'anonymous') return false;
  if (!ID_PATTERN.test(userId) || userId.length > 128) return false;
  if (ctx.auth.uid !== userId) return false;

  const allowed = [
    'ownerId',
    'displayName',
    'monthlyBudget',
    'budgetConfigured',
    'createdAt',
    'updatedAt',
  ];
  const keys = Object.keys(payload);
  if (!allowed.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => allowed.includes(k))) return false;

  return (
    typeof payload.ownerId === 'string' &&
    payload.ownerId === userId &&
    typeof payload.displayName === 'string' &&
    payload.displayName.length >= 1 &&
    payload.displayName.length <= 60 &&
    typeof payload.monthlyBudget === 'number' &&
    payload.monthlyBudget >= 0 &&
    payload.monthlyBudget <= 500000000 &&
    typeof payload.budgetConfigured === 'boolean' &&
    payload.createdAt === 'SERVER_TIME' &&
    payload.updatedAt === 'SERVER_TIME'
  );
}

function validateExpenseCreate(
  ctx: MockContext,
  userId: string,
  expenseId: string,
  payload: Record<string, unknown>
): boolean {
  if (!ctx.auth || ctx.auth.signInProvider === 'anonymous') return false;
  if (!ID_PATTERN.test(userId) || userId.length > 128) return false;
  if (!ID_PATTERN.test(expenseId) || expenseId.length > 128) return false;
  if (ctx.auth.uid !== userId) return false;
  if (!ctx.parentProfileExists || ctx.parentOwnerId !== ctx.auth.uid) return false;

  const allowed = [
    'ownerId',
    'amount',
    'category',
    'description',
    'isoDate',
    'createdAt',
    'updatedAt',
  ];
  const keys = Object.keys(payload);
  if (!allowed.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => allowed.includes(k))) return false;

  return (
    typeof payload.ownerId === 'string' &&
    payload.ownerId === userId &&
    typeof payload.amount === 'number' &&
    payload.amount > 0 &&
    payload.amount <= 50000000 &&
    typeof payload.category === 'string' &&
    EXPENSE_CATEGORIES.has(payload.category) &&
    typeof payload.description === 'string' &&
    payload.description.length >= 1 &&
    payload.description.length <= 120 &&
    typeof payload.isoDate === 'string' &&
    ISO_DATE_PATTERN.test(payload.isoDate) &&
    payload.createdAt === 'SERVER_TIME' &&
    payload.updatedAt === 'SERVER_TIME'
  );
}

const validCtx: MockContext = {
  auth: { uid: 'user_123', signInProvider: 'password' },
  parentProfileExists: true,
  parentOwnerId: 'user_123',
};

const validExpense = {
  ownerId: 'user_123',
  amount: 45000,
  category: 'Alimentación',
  description: 'Almuerzo típico',
  isoDate: '2026-12-04',
  createdAt: 'SERVER_TIME',
  updatedAt: 'SERVER_TIME',
};

// Dirty Dozen assertions (must all evaluate false -> PERMISSION_DENIED)
assert.equal(validateExpenseCreate({ ...validCtx, auth: null }, 'user_123', 'exp_1', validExpense), false);
assert.equal(validateExpenseCreate({ ...validCtx, auth: { uid: 'user_123', signInProvider: 'anonymous' } }, 'user_123', 'exp_1', validExpense), false);
assert.equal(validateExpenseCreate(validCtx, 'other_user', 'exp_1', { ...validExpense, ownerId: 'other_user' }), false);
assert.equal(validateExpenseCreate(validCtx, 'user_123', 'exp_1', { ...validExpense, ownerId: 'other_user' }), false);
assert.equal(validateExpenseCreate(validCtx, 'user_123', 'exp_1', { ...validExpense, isAdmin: true }), false);
assert.equal(validateExpenseCreate({ ...validCtx, parentProfileExists: false }, 'user_123', 'exp_1', validExpense), false);
assert.equal(validateExpenseCreate(validCtx, 'user_123', 'exp_1', { ...validExpense, createdAt: '2026-01-01' }), false);
assert.equal(validateExpenseCreate(validCtx, 'user_123', 'bad$id!', validExpense), false);
assert.equal(validateExpenseCreate(validCtx, 'user_123', 'exp_1', { ...validExpense, amount: -500 }), false);
assert.equal(validateExpenseCreate(validCtx, 'user_123', 'exp_1', { ...validExpense, description: 'x'.repeat(121) }), false);
assert.equal(validateExpenseCreate(validCtx, 'user_123', 'exp_1', { ...validExpense, category: 'Casino' }), false);
assert.equal(validateExpenseCreate(validCtx, 'user_123', 'exp_1', { ...validExpense, isoDate: '04/12/2026' }), false);
assert.equal(
  validateUserProfileCreate(validCtx, 'user_123', {
    ownerId: 'user_123',
    displayName: 'Ana',
    monthlyBudget: 3500000,
    budgetConfigured: true,
    createdAt: 'SERVER_TIME',
    updatedAt: 'SERVER_TIME',
  }),
  true
);
assert.equal(validateExpenseCreate(validCtx, 'user_123', 'exp_1', validExpense), true);
