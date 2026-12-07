import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  CATEGORIES,
  ExpenseCategory,
  INCOME_CATEGORIES,
  IncomeCategory,
  PAYMENT_METHODS,
  PaymentMethod,
  TravelExpense,
  TravelIncome,
  formatIsoDateSpanish,
} from '../data/travelBudget';
import { OperationType, db, handleFirestoreError } from '../firebase';

export interface UserBudgetProfile {
  ownerId: string;
  displayName: string;
  monthlyBudget: number;
  budgetConfigured: boolean;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function sanitizeId(rawId: string, prefix: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (cleaned && VALID_ID_REGEX.test(cleaned) && cleaned.length <= 128) {
    return cleaned;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function clampString(value: string, maxLength: number, fallback = ''): string {
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLength);
}

function safeIsoDate(raw: string): string {
  return ISO_DATE_REGEX.test(raw) ? raw : new Date().toISOString().slice(0, 10);
}

function safeExpenseCategory(cat: string): ExpenseCategory {
  return CATEGORIES.includes(cat as ExpenseCategory)
    ? (cat as ExpenseCategory)
    : 'Alimentación';
}

function safeIncomeCategory(cat: string): IncomeCategory {
  return INCOME_CATEGORIES.includes(cat as IncomeCategory)
    ? (cat as IncomeCategory)
    : 'Otro';
}

function safePaymentMethod(method: string): PaymentMethod {
  return PAYMENT_METHODS.includes(method as PaymentMethod)
    ? (method as PaymentMethod)
    : 'Efectivo';
}

export function subscribeUserProfile(
  uid: string,
  onProfile: (profile: UserBudgetProfile | null) => void,
  onError: (err: unknown) => void
): () => void {
  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);

  return onSnapshot(
    docRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onProfile(null);
        return;
      }
      const data = snapshot.data();
      onProfile({
        ownerId: String(data.ownerId ?? uid),
        displayName: clampString(String(data.displayName ?? 'Viajero'), 60, 'Viajero'),
        monthlyBudget: Math.max(0, Number(data.monthlyBudget ?? 0)),
        budgetConfigured: Boolean(data.budgetConfigured),
      });
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function ensureAndConfigureUserBudget(
  uid: string,
  displayName: string,
  monthlyBudget: number
): Promise<void> {
  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);
  const safeName = clampString(displayName, 60, 'Viajero');
  const safeBudget = Math.max(0, Math.min(500000000, Math.round(monthlyBudget)));

  try {
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      await setDoc(docRef, {
        ownerId: uid,
        displayName: safeName,
        monthlyBudget: safeBudget,
        budgetConfigured: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        displayName: safeName,
        monthlyBudget: safeBudget,
        budgetConfigured: true,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserMonthlyBudget(
  uid: string,
  monthlyBudget: number
): Promise<void> {
  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);
  const safeBudget = Math.max(0, Math.min(500000000, Math.round(monthlyBudget)));

  try {
    await updateDoc(docRef, {
      monthlyBudget: safeBudget,
      budgetConfigured: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserDisplayName(
  uid: string,
  displayName: string
): Promise<void> {
  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);
  const safeName = clampString(displayName, 60, 'Viajero');

  try {
    await updateDoc(docRef, {
      displayName: safeName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserExpenses(
  uid: string,
  onExpenses: (expenses: TravelExpense[]) => void,
  onError: (err: unknown) => void
): () => void {
  const path = `users/${uid}/expenses`;
  const q = query(
    collection(db, 'users', uid, 'expenses'),
    where('ownerId', '==', uid),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: TravelExpense[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const isoDate = safeIsoDate(String(data.isoDate ?? ''));
        const { day, dateLabel, fullDate } = formatIsoDateSpanish(isoDate);
        return {
          id: docSnap.id,
          type: 'expense',
          day,
          dateLabel,
          fullDate,
          isoDate,
          category: safeExpenseCategory(String(data.category ?? '')),
          description: clampString(String(data.description ?? 'Gasto'), 120, 'Gasto'),
          amount: Math.max(1, Math.round(Number(data.amount ?? 0))),
        };
      });
      onExpenses(items);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeUserIncomes(
  uid: string,
  onIncomes: (incomes: TravelIncome[]) => void,
  onError: (err: unknown) => void
): () => void {
  const path = `users/${uid}/incomes`;
  const q = query(
    collection(db, 'users', uid, 'incomes'),
    where('ownerId', '==', uid),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: TravelIncome[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const isoDate = safeIsoDate(String(data.isoDate ?? ''));
        const { day, dateLabel, fullDate } = formatIsoDateSpanish(isoDate);
        const notes =
          typeof data.notes === 'string' && data.notes.trim()
            ? data.notes.trim().slice(0, 300)
            : undefined;
        return {
          id: docSnap.id,
          type: 'income',
          day,
          dateLabel,
          fullDate,
          isoDate,
          category: safeIncomeCategory(String(data.category ?? '')),
          description: clampString(String(data.description ?? 'Ingreso'), 120, 'Ingreso'),
          paymentMethod: safePaymentMethod(String(data.paymentMethod ?? '')),
          notes,
          amount: Math.max(1, Math.round(Number(data.amount ?? 0))),
        };
      });
      onIncomes(items);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createUserExpense(
  uid: string,
  expense: TravelExpense
): Promise<void> {
  const safeId = sanitizeId(expense.id, 'exp');
  const path = `users/${uid}/expenses/${safeId}`;
  const docRef = doc(db, 'users', uid, 'expenses', safeId);

  try {
    await setDoc(docRef, {
      ownerId: uid,
      amount: Math.max(1, Math.min(50000000, Math.round(expense.amount))),
      category: safeExpenseCategory(expense.category),
      description: clampString(expense.description, 120, 'Gasto'),
      isoDate: safeIsoDate(expense.isoDate),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserExpense(
  uid: string,
  expense: TravelExpense
): Promise<void> {
  const safeId = sanitizeId(expense.id, 'exp');
  const path = `users/${uid}/expenses/${safeId}`;
  const docRef = doc(db, 'users', uid, 'expenses', safeId);

  try {
    await updateDoc(docRef, {
      amount: Math.max(1, Math.min(50000000, Math.round(expense.amount))),
      category: safeExpenseCategory(expense.category),
      description: clampString(expense.description, 120, 'Gasto'),
      isoDate: safeIsoDate(expense.isoDate),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserExpense(
  uid: string,
  expenseId: string
): Promise<void> {
  const safeId = sanitizeId(expenseId, 'exp');
  const path = `users/${uid}/expenses/${safeId}`;
  const docRef = doc(db, 'users', uid, 'expenses', safeId);

  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createUserIncome(
  uid: string,
  income: TravelIncome
): Promise<void> {
  const safeId = sanitizeId(income.id, 'inc');
  const path = `users/${uid}/incomes/${safeId}`;
  const docRef = doc(db, 'users', uid, 'incomes', safeId);

  const payload: Record<string, unknown> = {
    ownerId: uid,
    amount: Math.max(1, Math.min(500000000, Math.round(income.amount))),
    category: safeIncomeCategory(income.category),
    description: clampString(income.description, 120, 'Ingreso'),
    paymentMethod: safePaymentMethod(income.paymentMethod),
    isoDate: safeIsoDate(income.isoDate),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (income.notes && income.notes.trim()) {
    payload.notes = income.notes.trim().slice(0, 300);
  }

  try {
    await setDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
