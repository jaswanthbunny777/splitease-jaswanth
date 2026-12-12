import { useState, useEffect, useMemo, useCallback } from 'react';
import { Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import Navbar from './components/Navbar';
import DashboardHeader from './components/DashboardHeader';
import SummaryCards from './components/SummaryCards';
import GroupSection from './components/GroupSection';
import ExpenseForm from './components/ExpenseForm';
import ExpenseList from './components/ExpenseList';
import RecentActivity from './components/RecentActivity';
import BalanceSection from './components/BalanceSection';
import SettlementSection from './components/SettlementSection';
import SettingsSection from './components/SettingsSection';
import Footer from './components/Footer';
import { MIN_GROUP_MEMBERS } from './utils/constants';
import { getTodayDateString, toPaise } from './utils/currency';
import {
  calculateSummary,
  calculateMemberBalances,
} from './utils/calculations';
import { buildSettlementLedger, validateSettlementPayment } from './utils/settlement';
import {
  fetchPeople,
  addPersonApi,
  deletePersonApi,
  fetchExpenses,
  createExpenseApi,
  updateExpenseApi,
  deleteExpenseApi,
  fetchGroupState,
  updateGroupNameApi,
  recordSettlementApi,
  clearExpensesApi,
  resetAllDataApi,
} from './utils/api';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [setupPrompt, setSetupPrompt] = useState('');
  const [groupFocusCounter, setGroupFocusCounter] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [groupName, setGroupName] = useState('');
  const [members, setMembers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [settlementPayments, setSettlementPayments] = useState([]);

  const fetchAndApplyData = useCallback(async () => {
    try {
      const [peopleData, expensesData, groupStateData] = await Promise.all([
        fetchPeople(),
        fetchExpenses(),
        fetchGroupState(),
      ]);

      setMembers(peopleData);
      setExpenses(expensesData);
      setGroupName(groupStateData.groupName);
      setSettlementPayments(groupStateData.settlementPayments);
      setLoadError('');
    } catch (error) {
      setLoadError(
        error.message || 'Unable to load SplitEasy data from the backend server.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadAllData = useCallback(() => {
    setIsLoading(true);
    setLoadError('');
    fetchAndApplyData();
  }, [fetchAndApplyData]);

  useEffect(() => {
    let active = true;

    Promise.all([fetchPeople(), fetchExpenses(), fetchGroupState()])
      .then(([peopleData, expensesData, groupStateData]) => {
        if (!active) return;
        setMembers(peopleData);
        setExpenses(expensesData);
        setGroupName(groupStateData.groupName);
        setSettlementPayments(groupStateData.settlementPayments);
        setLoadError('');
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(
          error.message || 'Unable to load SplitEasy data from the backend server.'
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Treat a group as active if a name is stored OR people/expenses already exist in MongoDB
  const effectiveGroupName =
    groupName.trim() || (members.length > 0 || expenses.length > 0 ? 'My Group' : '');
  const isGroupReadyForExpenses = members.length >= MIN_GROUP_MEMBERS;

  // Single source of truth for balances, settlement ledger, and dashboard summary
  const memberBalances = useMemo(
    () => calculateMemberBalances(members, expenses, settlementPayments),
    [members, expenses, settlementPayments]
  );

  const settlementLedger = useMemo(
    () => buildSettlementLedger(memberBalances, settlementPayments),
    [memberBalances, settlementPayments]
  );

  const summary = useMemo(
    () =>
      calculateSummary(
        members,
        expenses,
        memberBalances,
        settlementLedger.obligationRows,
        settlementPayments
      ),
    [members, expenses, memberBalances, settlementLedger.obligationRows, settlementPayments]
  );

  // Navigation helpers
  const navigateTo = (tabId) => {
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToGroupSetup = (
    message = 'Create an active group and add at least 2 members before recording expenses.'
  ) => {
    setSetupPrompt(message);
    setActiveTab('dashboard');
    setGroupFocusCounter((prev) => prev + 1);
  };

  const handleAddExpenseClick = () => {
    if (!isGroupReadyForExpenses) {
      navigateToGroupSetup();
      return;
    }
    setSetupPrompt('');
    navigateTo('expenses');
  };

  // Group handlers (persisted via MongoDB)
  const handleCreateGroup = async (name) => {
    try {
      const updated = await updateGroupNameApi(name);
      setGroupName(updated.groupName);
      setSetupPrompt('');
      return { ok: true, error: '' };
    } catch (error) {
      return { ok: false, error: error.message || 'Failed to save group name.' };
    }
  };

  const handleRenameGroup = async (name) => {
    try {
      const updated = await updateGroupNameApi(name);
      setGroupName(updated.groupName);
      return { ok: true, error: '' };
    } catch (error) {
      return { ok: false, error: error.message || 'Failed to rename group.' };
    }
  };

  const handleAddMember = async (name) => {
    try {
      const created = await addPersonApi(name);
      setMembers((prev) => [...prev, created]);
      return { ok: true, error: '' };
    } catch (error) {
      return { ok: false, error: error.message || 'Failed to add person.' };
    }
  };

  const handleRemoveMember = async (memberId) => {
    try {
      await deletePersonApi(memberId);
      // Re-fetch expenses and group state so cascaded deletions remain 100% in sync with MongoDB
      const [peopleData, expensesData, groupStateData] = await Promise.all([
        fetchPeople(),
        fetchExpenses(),
        fetchGroupState(),
      ]);
      setMembers(peopleData);
      setExpenses(expensesData);
      setGroupName(groupStateData.groupName);
      setSettlementPayments(groupStateData.settlementPayments);
      return { ok: true, error: '' };
    } catch (error) {
      return { ok: false, error: error.message || 'Failed to delete person.' };
    }
  };

  // Optional demo group loader persisted in MongoDB
  const handleLoadDemoGroup = async () => {
    try {
      await resetAllDataApi();
      const groupState = await updateGroupNameApi('My Flat');
      const aman = await addPersonApi('Aman');
      const riya = await addPersonApi('Riya');
      const karan = await addPersonApi('Karan');

      setGroupName(groupState.groupName);
      setMembers([aman, riya, karan]);
      setExpenses([]);
      setSettlementPayments([]);
      setSetupPrompt('');
      return { ok: true, error: '' };
    } catch (error) {
      return { ok: false, error: error.message || 'Failed to load demo group.' };
    }
  };

  // Optional sample flat data loader persisted in MongoDB (from Settings)
  const handleLoadDemoWithExpenses = async () => {
    try {
      await resetAllDataApi();
      const groupState = await updateGroupNameApi('My Flat');
      const aman = await addPersonApi('Aman');
      const riya = await addPersonApi('Riya');
      const karan = await addPersonApi('Karan');
      const today = getTodayDateString();

      await createExpenseApi({
        description: 'Monthly Flat Rent',
        amountPaise: toPaise(9000),
        paidBy: aman.id,
        contributions: [{ memberId: aman.id, amountPaise: toPaise(9000) }],
        category: 'Rent',
        date: today,
        splitType: 'equal',
        participants: [aman.id, riya.id, karan.id],
      });
      await createExpenseApi({
        description: 'Weekly Groceries',
        amountPaise: toPaise(2000),
        paidBy: riya.id,
        contributions: [{ memberId: riya.id, amountPaise: toPaise(2000) }],
        category: 'Groceries',
        date: today,
        splitType: 'custom',
        participants: [aman.id, riya.id],
      });
      await createExpenseApi({
        description: 'Electricity Bill',
        amountPaise: toPaise(3000),
        paidBy: karan.id,
        contributions: [{ memberId: karan.id, amountPaise: toPaise(3000) }],
        category: 'Electricity',
        date: today,
        splitType: 'equal',
        participants: [aman.id, riya.id, karan.id],
      });

      const refreshedExpenses = await fetchExpenses();
      setGroupName(groupState.groupName);
      setMembers([aman, riya, karan]);
      setExpenses(refreshedExpenses);
      setSettlementPayments([]);
      setSetupPrompt('');
      return { ok: true, error: '' };
    } catch (error) {
      return { ok: false, error: error.message || 'Failed to load sample flat data.' };
    }
  };

  // Expense handlers (persisted via MongoDB)
  const handleAddExpense = async (expenseInput) => {
    try {
      const created = await createExpenseApi(expenseInput);
      setExpenses((prev) => [created, ...prev]);
      return { ok: true, error: '' };
    } catch (error) {
      return { ok: false, error: error.message || 'Failed to add expense.' };
    }
  };

  const handleUpdateExpense = async (expenseId, expenseInput) => {
    try {
      const updated = await updateExpenseApi(expenseId, expenseInput);
      setExpenses((prev) =>
        prev.map((expense) => (expense.id === expenseId ? updated : expense))
      );
      return { ok: true, error: '' };
    } catch (error) {
      return { ok: false, error: error.message || 'Failed to update expense.' };
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    try {
      await deleteExpenseApi(expenseId);
      setExpenses((prev) => prev.filter((expense) => expense.id !== expenseId));
      return { ok: true, error: '' };
    } catch (error) {
      return { ok: false, error: error.message || 'Failed to delete expense.' };
    }
  };

  // Settlement payment recorder (persisted via MongoDB & synchronized with Balances & Dashboard)
  const handleRecordSettlement = async (fromId, toId, amountPaise) => {
    const validation = validateSettlementPayment(memberBalances, fromId, toId, amountPaise);
    if (!validation.valid) {
      return { ok: false, error: validation.error };
    }

    try {
      const createdPayment = await recordSettlementApi({
        fromId,
        toId,
        amountPaise: Math.round(amountPaise),
        date: getTodayDateString(),
      });
      setSettlementPayments((prev) => [...prev, createdPayment]);
      return { ok: true, error: '' };
    } catch (error) {
      return { ok: false, error: error.message || 'Failed to record settlement.' };
    }
  };

  // Settings handlers
  const handleClearExpenses = async () => {
    try {
      await clearExpensesApi();
      setExpenses([]);
      setSettlementPayments([]);
      return { ok: true, error: '' };
    } catch (error) {
      return { ok: false, error: error.message || 'Failed to clear expenses.' };
    }
  };

  const handleResetAll = async () => {
    try {
      await resetAllDataApi();
      setGroupName('');
      setMembers([]);
      setExpenses([]);
      setSettlementPayments([]);
      setSetupPrompt('');
      return { ok: true, error: '' };
    } catch (error) {
      return { ok: false, error: error.message || 'Failed to reset SplitEasy data.' };
    }
  };

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab}
        onSelectTab={navigateTo}
        onAddExpenseClick={handleAddExpenseClick}
      />

      <main className="main-content">
        {isLoading ? (
          <section className="card status-screen-card" aria-live="polite" aria-busy="true">
            <div className="status-screen-content">
              <Loader2 size={28} className="spin-icon text-blue" />
              <div>
                <h2 className="card-title">Loading SplitEasy Data...</h2>
                <p className="card-subtitle">
                  Connecting to the Express backend and MongoDB database.
                </p>
              </div>
            </div>
          </section>
        ) : loadError ? (
          <section className="card status-screen-card" role="alert">
            <div className="status-screen-content">
              <AlertCircle size={28} className="text-red" />
              <div>
                <h2 className="card-title">Backend Connection Error</h2>
                <p className="card-subtitle" style={{ marginTop: '4px' }}>
                  {loadError}
                </p>
              </div>
            </div>
            <div style={{ marginTop: '16px' }}>
              <button type="button" className="btn btn-primary" onClick={loadAllData}>
                <RefreshCw size={16} />
                <span>Retry Connection</span>
              </button>
            </div>
          </section>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <>
                <DashboardHeader
                  groupName={effectiveGroupName}
                  memberCount={members.length}
                  expenseCount={expenses.length}
                  onAddExpenseClick={handleAddExpenseClick}
                />

                {/* Prioritize Group Setup at top when no ready group exists */}
                {!isGroupReadyForExpenses ? (
                  <>
                    <GroupSection
                      groupName={effectiveGroupName}
                      members={members}
                      expenses={expenses}
                      settlementPayments={settlementPayments}
                      setupPrompt={setupPrompt}
                      focusCounter={groupFocusCounter}
                      onCreateGroup={handleCreateGroup}
                      onRenameGroup={handleRenameGroup}
                      onAddMember={handleAddMember}
                      onRemoveMember={handleRemoveMember}
                      onLoadDemoGroup={handleLoadDemoGroup}
                      onGoToExpenses={() => navigateTo('expenses')}
                      onDismissSetupPrompt={() => setSetupPrompt('')}
                    />

                    <SummaryCards summary={summary} />
                  </>
                ) : (
                  <>
                    <SummaryCards summary={summary} />

                    <div className="grid-2">
                      <GroupSection
                        groupName={effectiveGroupName}
                        members={members}
                        expenses={expenses}
                        settlementPayments={settlementPayments}
                        setupPrompt={setupPrompt}
                        focusCounter={groupFocusCounter}
                        onCreateGroup={handleCreateGroup}
                        onRenameGroup={handleRenameGroup}
                        onAddMember={handleAddMember}
                        onRemoveMember={handleRemoveMember}
                        onLoadDemoGroup={handleLoadDemoGroup}
                        onGoToExpenses={() => navigateTo('expenses')}
                        onDismissSetupPrompt={() => setSetupPrompt('')}
                      />

                      <RecentActivity
                        members={members}
                        expenses={expenses}
                        onViewAll={() => navigateTo('expenses')}
                      />
                    </div>

                    <BalanceSection
                      memberBalances={memberBalances}
                      obligationRows={settlementLedger.obligationRows}
                      expenseCount={expenses.length}
                    />

                    <SettlementSection
                      members={members}
                      obligationRows={settlementLedger.obligationRows}
                      settlementPayments={settlementPayments}
                      memberCount={members.length}
                      expenseCount={expenses.length}
                      onRecordSettlement={handleRecordSettlement}
                    />
                  </>
                )}
              </>
            )}

            {activeTab === 'expenses' && (
              <>
                <ExpenseForm
                  groupName={effectiveGroupName}
                  members={members}
                  onAddExpense={handleAddExpense}
                  onGoToGroup={() => navigateToGroupSetup()}
                />

                {isGroupReadyForExpenses && (
                  <ExpenseList
                    members={members}
                    expenses={expenses}
                    onUpdateExpense={handleUpdateExpense}
                    onDeleteExpense={handleDeleteExpense}
                  />
                )}
              </>
            )}

            {activeTab === 'balances' && (
              <>
                <SummaryCards summary={summary} />
                <BalanceSection
                  memberBalances={memberBalances}
                  obligationRows={settlementLedger.obligationRows}
                  expenseCount={expenses.length}
                />
              </>
            )}

            {activeTab === 'settlement' && (
              <>
                <SettlementSection
                  members={members}
                  obligationRows={settlementLedger.obligationRows}
                  settlementPayments={settlementPayments}
                  memberCount={members.length}
                  expenseCount={expenses.length}
                  onRecordSettlement={handleRecordSettlement}
                />
                <BalanceSection
                  memberBalances={memberBalances}
                  obligationRows={settlementLedger.obligationRows}
                  expenseCount={expenses.length}
                />
              </>
            )}

            {activeTab === 'settings' && (
              <>
                <GroupSection
                  groupName={effectiveGroupName}
                  members={members}
                  expenses={expenses}
                  settlementPayments={settlementPayments}
                  onCreateGroup={handleCreateGroup}
                  onRenameGroup={handleRenameGroup}
                  onAddMember={handleAddMember}
                  onRemoveMember={handleRemoveMember}
                  onLoadDemoGroup={handleLoadDemoGroup}
                  onGoToExpenses={() => navigateTo('expenses')}
                />

                <SettingsSection
                  groupName={effectiveGroupName}
                  memberCount={members.length}
                  expenseCount={expenses.length}
                  onLoadDemoWithExpenses={handleLoadDemoWithExpenses}
                  onClearExpenses={handleClearExpenses}
                  onResetAll={handleResetAll}
                />
              </>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default App;
