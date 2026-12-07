import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { User as FirebaseUser, onAuthStateChanged, signOut } from 'firebase/auth';
import { Bot, CheckCircle2, Compass, LogOut, UserCheck } from 'lucide-react';
import {
  AssistantDrawer,
  AssistantMessage,
  RegisteredExpensePayload,
} from './components/AssistantDrawer';
import { AuthScreen } from './components/AuthScreen';
import { ChartMode, DailyExpensesChart } from './components/DailyExpensesChart';
import { ExpenseDetailCard } from './components/ExpenseDetailCard';
import { ExpenseDetailModal } from './components/ExpenseDetailModal';
import { ExpenseFormModal } from './components/ExpenseFormModal';
import { FinancialSummary } from './components/FinancialSummary';
import { IncomeFormScreen } from './components/IncomeFormScreen';
import { MonthlyBudgetOnboardingModal } from './components/MonthlyBudgetOnboardingModal';
import { MovementsHistoryModal } from './components/MovementsHistoryModal';
import { RecentMovements } from './components/RecentMovements';
import {
  ExpenseCategory,
  TRIP_CONTEXT_LABEL,
  TRIP_MONTH_LABEL,
  TravelExpense,
  TravelIncome,
  TravelMovement,
  formatCOP,
  formatIsoDateSpanish,
  getTodayIsoDate,
} from './data/travelBudget';
import { auth } from './firebase';
import {
  UserBudgetProfile,
  createUserExpense,
  createUserIncome,
  deleteUserExpense,
  ensureAndConfigureUserBudget,
  subscribeUserExpenses,
  subscribeUserIncomes,
  subscribeUserProfile,
  updateUserDisplayName,
  updateUserExpense,
  updateUserMonthlyBudget,
} from './services/budgetPersistence';

type ActiveScreen = 'dashboard' | 'new-income';

const INITIAL_ASSISTANT_MESSAGE: AssistantMessage = {
  id: 'ast-welcome',
  role: 'assistant',
  text: '¡Hola! Soy tu asistente de presupuesto. Puedes escribirme, subir la foto de un recibo o grabar una nota de voz para registrar gastos al instante.',
};

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [userProfile, setUserProfile] = useState<UserBudgetProfile | null>(null);
  const pendingAuthNameRef = useRef<string | null>(null);

  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('dashboard');
  const [baseBudget, setBaseBudget] = useState<number>(0);
  const [expenses, setExpenses] = useState<TravelExpense[]>([]);
  const [incomes, setIncomes] = useState<TravelIncome[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<
    ExpenseCategory | 'Todas'
  >('Todas');
  const [chartMode, setChartMode] = useState<ChartMode>('barras');

  const [isExpenseFormOpen, setIsExpenseFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<TravelExpense | null>(
    null
  );
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [selectedInlineMovement, setSelectedInlineMovement] =
    useState<TravelMovement | null>(null);
  const [modalDetailMovement, setModalDetailMovement] =
    useState<TravelMovement | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [userName, setUserName] = useState('Viajero');
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [assistantMessages, setAssistantMessages] = useState<AssistantMessage[]>([
    INITIAL_ASSISTANT_MESSAGE,
  ]);
  const [, setFatalError] = useState<unknown>(null);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);

      // Reset account-scoped state immediately when switching/signing out
      setActiveScreen('dashboard');
      setBaseBudget(0);
      setExpenses([]);
      setIncomes([]);
      setUserProfile(null);
      setProfileLoaded(false);
      setSelectedInlineMovement(null);
      setModalDetailMovement(null);
      setEditingExpense(null);
      setIsExpenseFormOpen(false);
      setIsHistoryOpen(false);
      setIsAssistantOpen(false);
      setSavedNotice(null);
      setAssistantMessages([INITIAL_ASSISTANT_MESSAGE]);

      if (user) {
        const resolvedName =
          pendingAuthNameRef.current ||
          user.displayName ||
          user.email?.split('@')[0] ||
          'Viajero';
        pendingAuthNameRef.current = null;
        setUserName(resolvedName.slice(0, 60));
      } else {
        setUserName('Viajero');
      }
    });

    return unsubscribe;
  }, []);

  // Subscribe to private Firestore data ONLY when authenticated
  useEffect(() => {
    if (!authReady || !currentUser?.uid) return;
    const uid = currentUser.uid;

    const surfaceFatalError = (err: unknown) => {
      setFatalError(() => {
        throw err;
      });
    };

    const unsubProfile = subscribeUserProfile(
      uid,
      (profile) => {
        setUserProfile(profile);
        setProfileLoaded(true);
        if (profile) {
          setBaseBudget(profile.monthlyBudget);
          setUserName(profile.displayName);
        } else {
          setBaseBudget(0);
        }
      },
      surfaceFatalError
    );

    const unsubExpenses = subscribeUserExpenses(
      uid,
      (loadedExpenses) => {
        setExpenses(loadedExpenses);
      },
      surfaceFatalError
    );

    const unsubIncomes = subscribeUserIncomes(
      uid,
      (loadedIncomes) => {
        setIncomes(loadedIncomes);
      },
      surfaceFatalError
    );

    return () => {
      unsubProfile();
      unsubExpenses();
      unsubIncomes();
    };
  }, [authReady, currentUser?.uid]);

  const allMovements = useMemo<TravelMovement[]>(
    () => [...expenses, ...incomes],
    [expenses, incomes]
  );

  // Keep selected movement detail synchronized with live Firestore updates
  useEffect(() => {
    if (selectedInlineMovement) {
      const updated = allMovements.find(
        (m) => m.id === selectedInlineMovement.id
      );
      if (!updated) {
        setSelectedInlineMovement(null);
      } else if (updated !== selectedInlineMovement) {
        setSelectedInlineMovement(updated);
      }
    }
    if (modalDetailMovement) {
      const updatedModal = allMovements.find(
        (m) => m.id === modalDetailMovement.id
      );
      if (!updatedModal) {
        setModalDetailMovement(null);
      } else if (updatedModal !== modalDetailMovement) {
        setModalDetailMovement(updatedModal);
      }
    }
  }, [allMovements, modalDetailMovement, selectedInlineMovement]);

  const totalIncomes = useMemo(
    () => incomes.reduce((sum, item) => sum + item.amount, 0),
    [incomes]
  );

  const totalSpent = useMemo(
    () => expenses.reduce((sum, item) => sum + item.amount, 0),
    [expenses]
  );

  const effectiveBudget = baseBudget + totalIncomes;
  const availableBalance = effectiveBudget - totalSpent;

  useEffect(() => {
    if (!savedNotice) return;
    const timer = window.setTimeout(() => setSavedNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [savedNotice]);

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleConfirmOnboardingBudget = async (monthlyBudget: number) => {
    if (!currentUser) return;
    await ensureAndConfigureUserBudget(
      currentUser.uid,
      userName,
      monthlyBudget
    );
    setBaseBudget(monthlyBudget);
    setSavedNotice(
      `¡Bienvenido, ${userName}! Presupuesto inicial definido en ${formatCOP(monthlyBudget)}.`
    );
  };

  const handleUpdateBudget = (nextBudget: number) => {
    setBaseBudget(nextBudget);
    if (currentUser && userProfile?.budgetConfigured) {
      void updateUserMonthlyBudget(currentUser.uid, nextBudget);
    }
  };

  const handleUserNameChange = (nextName: string) => {
    const clean = nextName.trim() || 'Viajero';
    setUserName(clean);
    if (currentUser && userProfile?.budgetConfigured) {
      void updateUserDisplayName(currentUser.uid, clean);
    }
  };

  const handleSaveExpense = async (savedExpense: TravelExpense) => {
    if (!currentUser) return;
    const isUpdate = expenses.some((item) => item.id === savedExpense.id);
    const expenseToPersist: TravelExpense = isUpdate
      ? savedExpense
      : {
          ...savedExpense,
          id: `exp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        };

    setIsExpenseFormOpen(false);
    setEditingExpense(null);

    if (isUpdate) {
      await updateUserExpense(currentUser.uid, expenseToPersist);
    } else {
      await createUserExpense(currentUser.uid, expenseToPersist);
    }

    setSavedNotice(
      isUpdate
        ? `Gasto actualizado: ${formatCOP(expenseToPersist.amount)} en ${expenseToPersist.category}`
        : `Gasto registrado: ${formatCOP(expenseToPersist.amount)} en ${expenseToPersist.category}`
    );
  };

  const handleOpenEditExpense = (expense: TravelExpense) => {
    setEditingExpense(expense);
    setIsExpenseFormOpen(true);
  };

  const handleDeleteExpense = async (expenseId: string) => {
    if (!currentUser) return;
    const target = expenses.find((item) => item.id === expenseId);
    if (selectedInlineMovement?.id === expenseId) {
      setSelectedInlineMovement(null);
    }
    if (modalDetailMovement?.id === expenseId) {
      setModalDetailMovement(null);
    }
    await deleteUserExpense(currentUser.uid, expenseId);
    if (target) {
      setSavedNotice(
        `Gasto eliminado: ${formatCOP(target.amount)} (${target.description})`
      );
    }
  };

  const handleAssistantRegisterExpense = async (
    payload: RegisteredExpensePayload
  ) => {
    if (!currentUser) return;
    const { day, dateLabel, fullDate } = formatIsoDateSpanish(payload.date);
    const newExpense: TravelExpense = {
      id: `ai_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'expense',
      day,
      dateLabel,
      fullDate,
      isoDate: payload.date,
      category: payload.category,
      description: payload.description,
      amount: payload.amount,
    };
    await createUserExpense(currentUser.uid, newExpense);
    setSavedNotice(
      `¡Listo, ${userName}! Gasto registrado por asistente: ${formatCOP(newExpense.amount)} en ${newExpense.category}`
    );
  };

  const handleSaveIncome = async (newIncome: TravelIncome) => {
    if (!currentUser) return;
    const incomeToPersist: TravelIncome = {
      ...newIncome,
      id: `inc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    };
    setActiveScreen('dashboard');
    await createUserIncome(currentUser.uid, incomeToPersist);
    setSavedNotice(
      `✅ Ingreso registrado correctamente (+${formatCOP(incomeToPersist.amount)}).`
    );
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0F1A] text-slate-300">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#5B3DF5] text-white shadow-[0_8px_24px_rgba(91,61,245,0.4)]">
            <Compass className="h-5 w-5 animate-pulse" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-slate-400">
            Verificando sesión...
          </p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <AuthScreen
        onPendingDisplayName={(pendingName) => {
          pendingAuthNameRef.current = pendingName;
        }}
      />
    );
  }

  if (!profileLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0F1A] text-slate-300">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#5B3DF5] text-white shadow-[0_8px_24px_rgba(91,61,245,0.4)]">
            <Compass className="h-5 w-5 animate-pulse" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-slate-400">
            Cargando los datos de tu cuenta...
          </p>
        </div>
      </div>
    );
  }

  const needsBudgetOnboarding = !userProfile || !userProfile.budgetConfigured;

  return (
    <div className="min-h-screen bg-[#0B0F1A] text-slate-100">
      {/* Top Bar */}
      <header className="border-b border-white/10 bg-[#101626]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1220px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setActiveScreen('dashboard')}
            className="flex min-w-0 items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3DF5]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#5B3DF5] text-white shadow-[0_6px_18px_rgba(91,61,245,0.4)]">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="font-display truncate text-base font-bold tracking-tight text-white sm:text-lg">
              Mi Presupuesto de Viajes y Turismo
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-[#161F35] px-3 py-1.5 text-xs text-slate-300 sm:inline-flex">
              <UserCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span className="max-w-[160px] truncate font-medium text-white">
                {userName}
              </span>
              {currentUser.email && (
                <span className="hidden max-w-[160px] truncate text-slate-400 md:inline">
                  · {currentUser.email}
                </span>
              )}
            </div>

            {activeScreen === 'dashboard' && !needsBudgetOnboarding && (
              <button
                type="button"
                onClick={() => setIsAssistantOpen(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#5B3DF5]/45 bg-[#5B3DF5]/15 px-3 py-1.5 text-xs font-semibold text-[#C4B5FD] transition-all hover:bg-[#5B3DF5] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3DF5]"
              >
                <Bot className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Asistente</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleSignOut()}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/10 bg-[#161F35] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-rose-500/45 hover:bg-rose-500/15 hover:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </header>

      {/* Screen Transitions */}
      <AnimatePresence mode="wait">
        {activeScreen === 'new-income' ? (
          <IncomeFormScreen
            key="income-screen"
            currentAvailableBalance={availableBalance}
            onCancel={() => setActiveScreen('dashboard')}
            onSaveIncome={(income) => void handleSaveIncome(income)}
          />
        ) : (
          <motion.main
            key="dashboard-screen"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto max-w-[1220px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
          >
            {/* Hero Context Header */}
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1
                  className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl"
                  style={{ textWrap: 'balance' }}
                >
                  Resumen del viaje · {TRIP_MONTH_LABEL}
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  {TRIP_CONTEXT_LABEL} · Pesos colombianos (COP)
                </p>
              </div>

              {savedNotice && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  role="status"
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-300"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{savedNotice}</span>
                </motion.div>
              )}
            </div>

            {/* Dashboard Content */}
            <div className="space-y-4">
              <FinancialSummary
                baseBudget={baseBudget}
                onUpdateBudget={handleUpdateBudget}
                expenses={expenses}
                incomes={incomes}
                onOpenNewIncome={() => setActiveScreen('new-income')}
                onOpenNewExpense={() => {
                  setEditingExpense(null);
                  setIsExpenseFormOpen(true);
                }}
              />

              <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <DailyExpensesChart
                    expenses={expenses}
                    chartMode={chartMode}
                    onChartModeChange={setChartMode}
                    selectedCategory={selectedCategory}
                    onSelectCategory={setSelectedCategory}
                    onOpenNewExpense={() => {
                      setEditingExpense(null);
                      setIsExpenseFormOpen(true);
                    }}
                  />
                </div>

                <div className="flex flex-col gap-4 lg:col-span-5">
                  <RecentMovements
                    movements={allMovements}
                    hasExpenses={expenses.length > 0}
                    selectedMovementId={selectedInlineMovement?.id ?? null}
                    onOpenAllHistory={() => setIsHistoryOpen(true)}
                    onSelectMovement={(movement) =>
                      setSelectedInlineMovement(movement)
                    }
                    onOpenNewExpense={() => {
                      setEditingExpense(null);
                      setIsExpenseFormOpen(true);
                    }}
                    onEditExpense={handleOpenEditExpense}
                    onDeleteExpense={(id) => void handleDeleteExpense(id)}
                  />

                  <ExpenseDetailCard
                    movement={selectedInlineMovement}
                    effectiveBudget={effectiveBudget}
                    onClearSelection={() => setSelectedInlineMovement(null)}
                    onEditExpense={handleOpenEditExpense}
                    onDeleteExpense={(id) => void handleDeleteExpense(id)}
                  />
                </div>
              </div>
            </div>
          </motion.main>
        )}
      </AnimatePresence>

      {/* First-Time Account Monthly Budget Prompt */}
      {needsBudgetOnboarding && (
        <MonthlyBudgetOnboardingModal
          userName={userName}
          userEmail={currentUser.email}
          onConfirmBudget={handleConfirmOnboardingBudget}
          onSignOut={handleSignOut}
        />
      )}

      {/* Modal: Registrar o editar gasto */}
      {isExpenseFormOpen && (
        <ExpenseFormModal
          initialExpense={editingExpense}
          onClose={() => {
            setIsExpenseFormOpen(false);
            setEditingExpense(null);
          }}
          onSaveExpense={(savedExpense) => void handleSaveExpense(savedExpense)}
        />
      )}

      {/* Modal: Historial de movimientos */}
      {isHistoryOpen && !modalDetailMovement && (
        <MovementsHistoryModal
          movements={allMovements}
          onClose={() => setIsHistoryOpen(false)}
          onSelectMovement={(movement) => {
            setSelectedInlineMovement(movement);
            setModalDetailMovement(movement);
          }}
          onOpenNewExpense={() => {
            setEditingExpense(null);
            setIsExpenseFormOpen(true);
          }}
          onEditExpense={handleOpenEditExpense}
          onDeleteExpense={(id) => void handleDeleteExpense(id)}
        />
      )}

      {/* Modal: Detalle del movimiento desde historial */}
      {modalDetailMovement && (
        <ExpenseDetailModal
          movement={modalDetailMovement}
          effectiveBudget={effectiveBudget}
          onBack={() => {
            setModalDetailMovement(null);
            setIsHistoryOpen(true);
          }}
          onCloseAll={() => {
            setModalDetailMovement(null);
            setIsHistoryOpen(false);
          }}
          onEditExpense={(expense) => {
            setModalDetailMovement(null);
            setIsHistoryOpen(false);
            handleOpenEditExpense(expense);
          }}
          onDeleteExpense={(id) => void handleDeleteExpense(id)}
        />
      )}

      {/* Drawer: Asistente inteligente integrado */}
      <AssistantDrawer
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        messages={assistantMessages}
        onAddMessage={(msg) => setAssistantMessages((prev) => [...prev, msg])}
        onRegisterExpense={(payload) =>
          void handleAssistantRegisterExpense(payload)
        }
        userName={userName}
        onUserNameChange={handleUserNameChange}
        budgetContext={{
          userName,
          baseBudget,
          totalIncomes,
          effectiveBudget,
          totalSpent,
          availableBalance,
          expensesCount: expenses.length,
          todayIso: getTodayIsoDate(),
        }}
      />
    </div>
  );
}
