import { useState, useEffect, useMemo } from 'react';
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
import { createUniqueId, getTodayDateString, toPaise } from './utils/currency';
import {
  calculateSummary,
  calculateMemberBalances,
  getExpenseContributions,
} from './utils/calculations';
import { buildSettlementLedger, validateSettlementPayment } from './utils/settlement';
import { loadAppState, saveAppState, clearAppState } from './utils/storage';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [setupPrompt, setSetupPrompt] = useState('');
  const [groupFocusCounter, setGroupFocusCounter] = useState(0);

  // Initialize state safely from localStorage on first render
  const [initialState] = useState(() => loadAppState());
  const [groupName, setGroupName] = useState(initialState.groupName);
  const [members, setMembers] = useState(initialState.members);
  const [expenses, setExpenses] = useState(initialState.expenses);
  const [settlementPayments, setSettlementPayments] = useState(initialState.settlementPayments);

  // Persist state automatically to localStorage whenever data changes
  useEffect(() => {
    saveAppState({
      groupName,
      members,
      expenses,
      settlementPayments,
    });
  }, [groupName, members, expenses, settlementPayments]);

  const hasGroup = groupName.trim().length > 0;
  const isGroupReadyForExpenses = hasGroup && members.length >= MIN_GROUP_MEMBERS;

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

  // Group handlers
  const handleCreateGroup = (name) => {
    setGroupName(name);
    setSetupPrompt('');
  };

  const handleRenameGroup = (name) => {
    setGroupName(name);
  };

  const handleAddMember = (name) => {
    const newMember = {
      id: createUniqueId('mem'),
      name,
    };
    setMembers((prev) => [...prev, newMember]);
  };

  const handleRemoveMember = (memberId) => {
    const isReferencedInExpense = expenses.some((expense) => {
      const contribs = getExpenseContributions(expense);
      const isContributor = contribs.some((c) => c.memberId === memberId);
      const isParticipant =
        Array.isArray(expense.participants) && expense.participants.includes(memberId);
      return isContributor || isParticipant;
    });

    const isReferencedInSettlement = settlementPayments.some(
      (payment) => payment.fromId === memberId || payment.toId === memberId
    );

    if (isReferencedInExpense || isReferencedInSettlement) return;

    setMembers((prev) => prev.filter((member) => member.id !== memberId));
  };

  // Optional demo group loader (Aman, Riya, Karan)
  const handleLoadDemoGroup = () => {
    setGroupName('My Flat');
    setMembers([
      { id: createUniqueId('mem'), name: 'Aman' },
      { id: createUniqueId('mem'), name: 'Riya' },
      { id: createUniqueId('mem'), name: 'Karan' },
    ]);
    setExpenses([]);
    setSettlementPayments([]);
    setSetupPrompt('');
  };

  // Optional sample flat data loader with realistic expenses (from Settings)
  const handleLoadDemoWithExpenses = () => {
    const amanId = createUniqueId('mem');
    const riyaId = createUniqueId('mem');
    const karanId = createUniqueId('mem');
    const today = getTodayDateString();

    setGroupName('My Flat');
    setMembers([
      { id: amanId, name: 'Aman' },
      { id: riyaId, name: 'Riya' },
      { id: karanId, name: 'Karan' },
    ]);
    setExpenses([
      {
        id: createUniqueId('exp'),
        description: 'Monthly Flat Rent',
        amountPaise: toPaise(9000),
        contributions: [{ memberId: amanId, amountPaise: toPaise(9000) }],
        category: 'Rent',
        date: today,
        splitType: 'equal',
        participants: [amanId, riyaId, karanId],
        createdAt: Date.now() - 3000,
      },
      {
        id: createUniqueId('exp'),
        description: 'Weekly Groceries',
        amountPaise: toPaise(2000),
        contributions: [{ memberId: riyaId, amountPaise: toPaise(2000) }],
        category: 'Groceries',
        date: today,
        splitType: 'custom',
        participants: [amanId, riyaId],
        createdAt: Date.now() - 2000,
      },
      {
        id: createUniqueId('exp'),
        description: 'Electricity Bill',
        amountPaise: toPaise(3000),
        contributions: [{ memberId: karanId, amountPaise: toPaise(3000) }],
        category: 'Electricity',
        date: today,
        splitType: 'equal',
        participants: [amanId, riyaId, karanId],
        createdAt: Date.now() - 1000,
      },
    ]);
    setSettlementPayments([]);
    setSetupPrompt('');
  };

  // Expense handlers
  const handleAddExpense = (expenseInput) => {
    const newExpense = {
      id: createUniqueId('exp'),
      ...expenseInput,
      createdAt: Date.now(),
    };
    setExpenses((prev) => [newExpense, ...prev]);
  };

  const handleDeleteExpense = (expenseId) => {
    setExpenses((prev) => prev.filter((expense) => expense.id !== expenseId));
  };

  // Settlement payment recorder (synchronized with Balances & Dashboard)
  const handleRecordSettlement = (fromId, toId, amountPaise) => {
    const validation = validateSettlementPayment(memberBalances, fromId, toId, amountPaise);
    if (!validation.valid) {
      return { ok: false, error: validation.error };
    }

    const newPayment = {
      id: createUniqueId('set'),
      fromId,
      toId,
      amountPaise: Math.round(amountPaise),
      date: getTodayDateString(),
      createdAt: Date.now(),
    };

    setSettlementPayments((prev) => [...prev, newPayment]);
    return { ok: true, error: '' };
  };

  // Settings handlers
  const handleClearExpenses = () => {
    setExpenses([]);
    setSettlementPayments([]);
  };

  const handleResetAll = () => {
    clearAppState();
    setGroupName('');
    setMembers([]);
    setExpenses([]);
    setSettlementPayments([]);
    setSetupPrompt('');
  };

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab}
        onSelectTab={navigateTo}
        onAddExpenseClick={handleAddExpenseClick}
      />

      <main className="main-content">
        {activeTab === 'dashboard' && (
          <>
            <DashboardHeader
              groupName={groupName}
              memberCount={members.length}
              expenseCount={expenses.length}
              onAddExpenseClick={handleAddExpenseClick}
            />

            {/* Prioritize Group Setup at top when no ready group exists */}
            {!isGroupReadyForExpenses ? (
              <>
                <GroupSection
                  groupName={groupName}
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
                    groupName={groupName}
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
              groupName={groupName}
              members={members}
              onAddExpense={handleAddExpense}
              onGoToGroup={() => navigateToGroupSetup()}
            />

            {isGroupReadyForExpenses && (
              <ExpenseList
                members={members}
                expenses={expenses}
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
              groupName={groupName}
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
              groupName={groupName}
              memberCount={members.length}
              expenseCount={expenses.length}
              onLoadDemoWithExpenses={handleLoadDemoWithExpenses}
              onClearExpenses={handleClearExpenses}
              onResetAll={handleResetAll}
            />
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default App;
