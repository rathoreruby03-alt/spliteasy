
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Wallet,
  Users,
  ReceiptText,
  IndianRupee,
  Plus,
  Menu,
  Bell,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  Sparkles,
  CalendarDays,
  LogOut,
  ChevronDown,
  FolderPlus,
} from "lucide-react";

import Sidebar from "./components/Sidebar";
import StatCard from "./components/StatCard";
import ExpenseForm from "./components/ExpenseForm";
import ExpenseList from "./components/ExpenseList";
import MembersPanel from "./components/MembersPanel";
import Auth from "./components/Auth";

import { calculateSummary, formatCurrency } from "./utils/calculations";
import { api, authStorage } from "./api";

function greeting() {
  const h = new Date().getHours();
  return h < 12
    ? "HEY!"
    : h < 18
      ? "HELLO!"
      : "HII!";
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);

  const [members, setMembers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [settlements, setSettlements] = useState(null);
  const [settlementsLoading, setSettlementsLoading] = useState(false);
  const [settlementsError, setSettlementsError] = useState("");

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  const [active, setActive] = useState("Overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [memberNames, setMemberNames] = useState(["", ""]);
  const [creatingGroup, setCreatingGroup] = useState(false);

  // Notifications
  const notify = useCallback((message, type = "success") => {
    setToast({ message, type });

    window.clearTimeout(notify.timer);
    notify.timer = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Logout and clear the current session.
  const logout = useCallback(() => {
    authStorage.clearToken();
    setUser(null);
    setGroups([]);
    setSelectedGroup(null);
    setMembers([]);
    setExpenses([]);
    setActive("Overview");
  }, []);

  // Restore the session when the application opens or refreshes.
  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      const token = authStorage.getToken();

      if (!token) {
        setAuthChecking(false);
        return;
      }

      try {
        const result = await api.getMe();

        if (!cancelled) {
          setUser(result.user || result);
        }
      } catch {
        authStorage.clearToken();
      } finally {
        if (!cancelled) setAuthChecking(false);
      }
    }

    restoreSession();

    function handleUnauthorized() {
      logout();
      notify("Your session has expired. Please log in again.", "error");
    }

    window.addEventListener("auth:unauthorized", handleUnauthorized);

    return () => {
      cancelled = true;
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
    };
  }, [logout, notify]);

  // Called after successful login or registration.
  function handleAuth(authenticatedUser) {
    setUser(authenticatedUser);
  }

  // Load all groups belonging to the current user.
  const loadGroups = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const result = await api.getGroups();

      setGroups(result);

      setSelectedGroup((current) => {
        if (current) {
          return result.find((group) => group._id === current._id) || null;
        }

        return null;
      });
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) loadGroups();
  }, [user, loadGroups]);

  // Load members and expenses for the selected group.
  const loadGroupData = useCallback(async () => {
    if (!selectedGroup) {
      setMembers([]);
      setExpenses([]);
      return;
    }

    setLoading(true);
    setLoadError("");

    try {
      const [expenseList] = await Promise.all([
        api.getExpenses(selectedGroup._id),
      ]);

      // Week 3 stores group members as strings.
      const formattedMembers = selectedGroup.members.map((name) => ({
        _id: name,
        name,
      }));

      setMembers(formattedMembers);
      setExpenses(expenseList);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedGroup]);
  const loadSettlements = useCallback(async () => {
  if (!selectedGroup) {
    setSettlements(null);
    return;
  }

  setSettlementsLoading(true);
  setSettlementsError("");

  try {
    const data = await api.getSettlements(selectedGroup._id);
    setSettlements(data);
  } catch (error) {
    setSettlementsError(
      error.message || "Failed to load settlement details."
    );
  } finally {
    setSettlementsLoading(false);
  }
}, [selectedGroup]);

  useEffect(() => {
    if (user && selectedGroup) {
      loadGroupData();
    } else {
      setMembers([]);
      setExpenses([]);
    }
  }, [user, selectedGroup, loadGroupData]);

  // Fetch payment suggestions when the Settle Up page is opened.
  useEffect(() => {
    if (user && selectedGroup && active === "Settle Up") {
      loadSettlements();
    }
  }, [user, selectedGroup, active, loadSettlements]);

  // Create a new group.
  async function createGroup(event) {
    event.preventDefault();

    const cleanName = groupName.trim();
    const cleanMembers = memberNames
      .map((name) => name.trim())
      .filter(Boolean);

    const uniqueMembers = [...new Set(
      cleanMembers.map((name) => name.toLowerCase())
    )];

    if (!cleanName) {
      notify("Enter a group name.", "error");
      return;
    }

    if (uniqueMembers.length < 2 || uniqueMembers.length > 6) {
      notify("A group must have 2–6 unique members.", "error");
      return;
    }

    // Preserve the entered capitalization.
    const finalMembers = uniqueMembers.map((name) =>
      cleanMembers.find((member) => member.toLowerCase() === name)
    );

    setCreatingGroup(true);

    try {
      const created = await api.createGroup({
        name: cleanName,
        members: finalMembers,
      });

      setGroups((current) => [created, ...current]);
      setSelectedGroup(created);
      setGroupName("");
      setMemberNames(["", ""]);
      setShowCreateGroup(false);
      setActive("Overview");

      notify("Group created successfully.");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setCreatingGroup(false);
    }
  }

  function updateMemberName(index, value) {
    setMemberNames((current) =>
      current.map((name, i) => (i === index ? value : name))
    );
  }

  // Expense actions always use the selected group ID.
  async function addExpense(data) {
    if (!selectedGroup) return false;

    try {
      const created = await api.addExpense(selectedGroup._id, data);
      setExpenses((current) => [created, ...current]);
      if (active === "Settle Up") await loadSettlements();
      notify("Expense added successfully.");
      return true;
    } catch (err) {
      notify(err.message, "error");
      return false;
    }
  }

  async function updateExpense(id, data) {
    if (!selectedGroup) return false;

    try {
      const updated = await api.updateExpense(
        selectedGroup._id,
        id,
        data
      );

      setExpenses((current) =>
        current.map((expense) =>
          expense._id === id ? updated : expense
        )
      );

      if (active === "Settle Up") await loadSettlements();
      notify("Expense updated.");
      return true;
    } catch (err) {
      notify(err.message, "error");
      return false;
    }
  }

  async function deleteExpense(id) {
    if (!selectedGroup) return;

    try {
      await api.deleteExpense(selectedGroup._id, id);

      setExpenses((current) =>
        current.filter((expense) => expense._id !== id)
      );

      if (active === "Settle Up") await loadSettlements();
      notify("Expense deleted.");
    } catch (err) {
      notify(err.message, "error");
    }
  }

  async function deleteGroup() {
    if (!selectedGroup) return;

    const confirmed = window.confirm(
      `Delete "${selectedGroup.name}" and all its expenses? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await api.deleteGroup(selectedGroup._id);

      setGroups((current) =>
        current.filter((group) => group._id !== selectedGroup._id)
      );

      setSelectedGroup(null);
      setMembers([]);
      setExpenses([]);
      setActive("Overview");

      notify("Group deleted successfully.");
    } catch (err) {
      notify(err.message, "error");
    }
  }

  // Calculate balances for the selected group only.
  const { total, share, balances } = useMemo(
    () => calculateSummary(members, expenses),
    [members, expenses]
  );

  const expenseCount = expenses.length;

  // Loading session.
  if (authChecking) {
    return (
      <div className="status-box">
        <div className="spinner" />
        <strong>Checking your session…</strong>
      </div>
    );
  }

  // Login and registration.
  if (!user) {
    return <Auth onAuth={handleAuth} />;
  }

  // Group selection and creation.
  if (!selectedGroup) {
    return (
      <div className="app-shell">
        <main className="main-content">
          <header className="topbar">
            <div className="breadcrumb">
              SplitEasy <span>/</span> <strong>My groups</strong>
            </div>

            <div className="topbar-actions">
              <span className="today-label">
                {user.name || user.email}
              </span>

              <button
                className="icon-button"
                onClick={logout}
                title="Logout"
                aria-label="Logout"
              >
                <LogOut size={18} />
              </button>
            </div>
          </header>

          <div className="page-wrap">
            <section className="welcome-row">
              <div>
                <div className="eyebrow">
                  <Sparkles size={14} /> YOUR WORKSPACE
                </div>
                <h1>{greeting()}</h1>
                <p>Create a group or open one to manage shared expenses.</p>
              </div>

              <button
                className="primary-button"
                onClick={() => setShowCreateGroup(true)}
              >
                <Plus size={17} /> Create group
              </button>
            </section>

            {loadError && (
              <div className="status-box status-error">
                <strong>Couldn't load your groups</strong>
                <p>{loadError}</p>
                <button className="primary-button" onClick={loadGroups}>
                  Try again
                </button>
              </div>
            )}

            {loading ? (
              <div className="status-box">
                <div className="spinner" />
                <strong>Loading your groups…</strong>
              </div>
            ) : (
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Your groups</h2>
                    <p>Only you can access the groups in your account.</p>
                  </div>
                  <span className="count-pill">
                    {groups.length} groups
                  </span>
                </div>

                {groups.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">
                      <Users size={23} />
                    </div>
                    <strong>No groups created yet</strong>
                    <p>Create your first group to start splitting expenses.</p>
                    <button
                      className="primary-button"
                      onClick={() => setShowCreateGroup(true)}
                    >
                      <FolderPlus size={17} /> Create your first group
                    </button>
                  </div>
                ) : (
                  <div className="group-grid">
                    {groups.map((group) => (
                      <div className="panel group-card" key={group._id}>
                        <div className="heading-icon">
                          <Users size={19} />
                        </div>

                        <h3>{group.name}</h3>
                        <p>
                          {group.members.length} members
                        </p>

                        <div className="group-members-preview">
                          {group.members.join(", ")}
                        </div>

                        <button
                          className="primary-button"
                          onClick={() => {
                            setSelectedGroup(group);
                            setActive("Overview");
                          }}
                        >
                          Open group <ArrowUpRight size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {showCreateGroup && (
              <div className="modal-backdrop">
                <form className="panel group-create-modal" onSubmit={createGroup}>
                  <div className="panel-heading">
                    <div>
                      <h2>Create a group</h2>
                      <p>Add a name and 2–6 members.</p>
                    </div>

                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => setShowCreateGroup(false)}
                      aria-label="Close"
                    >
                      ×
                    </button>
                  </div>

                  <label className="field">
                    <span>Group name</span>
                    <input
                      value={groupName}
                      onChange={(event) => setGroupName(event.target.value)}
                      placeholder="e.g. Goa Trip"
                      maxLength={60}
                      required
                    />
                  </label>

                  <div className="group-member-fields">
                    <strong>Member names</strong>

                    {memberNames.map((name, index) => (
                      <input
                        key={index}
                        value={name}
                        onChange={(event) =>
                          updateMemberName(index, event.target.value)
                        }
                        placeholder={`Member ${index + 1}`}
                        maxLength={30}
                      />
                    ))}
                  </div>

                  <div className="group-form-actions">
                    {memberNames.length < 6 && (
                      <button
                        type="button"
                        className="outline-button"
                        onClick={() =>
                          setMemberNames((current) => [...current, ""])
                        }
                      >
                        <Plus size={15} /> Add member
                      </button>
                    )}

                    <button
                      type="submit"
                      className="primary-button"
                      disabled={creatingGroup}
                    >
                      {creatingGroup ? "Creating…" : "Create group"}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </main>

        {toast && (
          <div
            className={`toast ${toast.type === "error" ? "toast-error" : ""}`}
            role="status"
          >
            <span className="toast-check">
              {toast.type === "error" ? "!" : "✓"}
            </span>
            {toast.message}
          </div>
        )}
      </div>
    );
  }

  // Main dashboard for the selected group.
  return (
    <div className="app-shell">
      <Sidebar
        active={active}
        onChange={setActive}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      <main className="main-content">
        <header className="topbar">
          <button
            className="icon-button menu-trigger"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={21} />
          </button>

          <div className="breadcrumb">
            Workspace <span>/</span> <strong>{active}</strong>
          </div>

          <div className="topbar-actions">
            <button
              className="today-label"
              onClick={() => setSelectedGroup(null)}
              title="Back to your groups"
            >
              <CalendarDays size={15} /> {selectedGroup.name}
              <ChevronDown size={14} />
            </button>

            <button
              className="icon-button"
              onClick={logout}
              title="Logout"
              aria-label="Logout"
            >
              <LogOut size={18} />
            </button>

            <div className="avatar avatar-purple top-avatar">
              {(user.name || user.email || "U").slice(0, 2).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="page-wrap">
          <section className="welcome-row">
            <div>
              <div className="eyebrow">
                <Sparkles size={14} /> YOUR GROUP AT A GLANCE
              </div>
              <h1>
                {active === "Overview" ? greeting() : active}
              </h1>
              <p>
                {selectedGroup.name} · Track shared spending and balances.
              </p>
            </div>

            <button
              className="outline-button"
              onClick={loadGroupData}
              disabled={loading}
            >
              <span className="reset-symbol">↻</span> Refresh
            </button>
          </section>

          {loading ? (
            <div className="status-box" role="status">
              <div className="spinner" />
              <strong>Loading your group…</strong>
              <p>Fetching members and expenses.</p>
            </div>
          ) : loadError ? (
            <div className="status-box status-error" role="alert">
              <strong>Couldn't load your data</strong>
              <p>{loadError}</p>
              <button className="primary-button" onClick={loadGroupData}>
                Try again
              </button>
            </div>
          ) : active === "Settle Up" ? (
            <section className="settlements-page">
              {settlementsLoading ? (
                <div className="status-box" role="status">
                  <div className="spinner" />
                  <strong>Calculating settlements…</strong>
                </div>
              ) : settlementsError ? (
                <div className="status-box status-error" role="alert">
                  <strong>Couldn't load settlement details</strong>
                  <p>{settlementsError}</p>
                  <button className="primary-button" onClick={loadSettlements}>
                    Try again
                  </button>
                </div>
              ) : (
                <>
                  <section className="stats-grid">
                    <StatCard
                      icon={Wallet}
                      label="Total group spending"
                      value={formatCurrency(settlements?.totalSpent ?? 0)}
                      note="Combined expenses so far"
                      tone="green"
                    />
                    <StatCard
                      icon={Users}
                      label="Group members"
                      value={settlements?.balances?.length ?? members.length}
                      note="Sharing this group"
                      tone="violet"
                    />
                    <StatCard
                      icon={IndianRupee}
                      label="Equal share per person"
                      value={formatCurrency(settlements?.sharePerPerson ?? 0)}
                      note="Total divided equally"
                      tone="blue"
                    />
                    <StatCard
                      icon={ReceiptText}
                      label="Total transactions"
                      value={expenseCount}
                      note="Recorded expenses"
                      tone="orange"
                    />
                  </section>

                  <section className="content-grid">
                    <div className="left-column">
                      <section className="panel">
                        <div className="panel-heading">
                          <div>
                            <h2>Suggested payments</h2>
                            <p>Settle the group balance with these transfers.</p>
                          </div>
                          <span className="count-pill">
                            {settlements?.payments?.length ?? 0} payments
                          </span>
                        </div>

                        {!settlements?.payments?.length ? (
                          <div className="empty-state">
                            <div className="empty-icon">
                              <Sparkles size={23} />
                            </div>
                            <strong>All settled</strong>
                            <p>There are no outstanding payments for this group.</p>
                          </div>
                        ) : (
                          <div className="settlement-payment-list">
                            {settlements.payments.map((payment, index) => (
                              <div className="settlement-payment-row" key={`${payment.from}-${payment.to}-${index}`}>
                                <div className="settlement-payment-people">
                                  <strong>{payment.from}</strong>
                                  <ArrowRight size={17} aria-hidden="true" />
                                  <strong>{payment.to}</strong>
                                </div>
                                <div className="settlement-payment-amount">
                                  {formatCurrency(payment.amount)}
                                </div>
                                <p>
                                  {payment.from} pays {payment.to}{" "}
                                  {formatCurrency(payment.amount)}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    </div>

                    <div className="right-column">
                      <section className="panel balance-panel">
                        <div className="panel-heading">
                          <div>
                            <h2>Balance summary</h2>
                            <p>Paid amount minus equal share.</p>
                          </div>
                        </div>

                        <div className="balance-list">
                          {(settlements?.balances ?? []).map((person) => {
                            const positive = person.balance >= 0.005;
                            const settled = Math.abs(person.balance) < 0.005;

                            return (
                              <div className="balance-row" key={person.member}>
                                <div className={`balance-avatar ${positive || settled ? "balance-avatar-green" : "balance-avatar-red"}`}>
                                  {person.member.slice(0, 1).toUpperCase()}
                                </div>
                                <div className="balance-person">
                                  <strong>{person.member}</strong>
                                  <small>
                                    Paid {formatCurrency(person.paid)} ·{" "}
                                    {settled ? "Settled" : positive ? "Gets back" : "Owes"}
                                  </small>
                                </div>
                                <div className={`balance-value ${positive || settled ? "positive" : "negative"}`}>
                                  {positive ? (
                                    <ArrowUpRight size={15} />
                                  ) : !settled ? (
                                    <ArrowDownRight size={15} />
                                  ) : null}
                                  {formatCurrency(Math.abs(person.balance))}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="balance-note">
                          <span className="note-dot" />
                          Balances are calculated using an equal split across all members.
                        </div>
                      </section>
                    </div>
                  </section>
                </>
              )}
            </section>
          ) : active === "Members" ? (
            <div className="single-panel">
              <MembersPanel
                members={members}
                balances={balances}
                expenses={expenses}
                onAdd={() => ({
                  ok: false,
                  message: "Member editing is not available in this version.",
                })}
                onRemove={() => { }}
              />
            </div>
          ) : active === "Expenses" ? (
            <section className="panel expenses-page-panel">
              <div className="panel-heading">
                <div>
                  <h2>All expenses</h2>
                  <p>Manage this group's shared spending.</p>
                </div>
                <span className="count-pill">
                  {expenseCount} transactions
                </span>
              </div>

              {members.length >= 2 && (
                <ExpenseForm members={members} onAdd={addExpense} />
              )}

              <ExpenseList
                expenses={expenses}
                members={members}
                onDelete={deleteExpense}
                onUpdate={updateExpense}
              />
            </section>
          ) : (
            <>
              <section className="stats-grid">
                <StatCard
                  icon={Wallet}
                  label="Total group spending"
                  value={formatCurrency(total)}
                  note="Combined expenses so far"
                  tone="green"
                />
                <StatCard
                  icon={Users}
                  label="Group members"
                  value={members.length}
                  note="Sharing this group"
                  tone="violet"
                />
                <StatCard
                  icon={IndianRupee}
                  label="Equal share per person"
                  value={formatCurrency(share)}
                  note="Total divided equally"
                  tone="blue"
                />
                <StatCard
                  icon={ReceiptText}
                  label="Total transactions"
                  value={expenseCount}
                  note="Recorded expenses"
                  tone="orange"
                />
              </section>

              <section className="content-grid">
                <div className="left-column">
                  <section className="panel">
                    <div className="panel-heading">
                      <div>
                        <h2>Add an expense</h2>
                        <p>Record something the group paid for.</p>
                      </div>
                      <span className="heading-icon">
                        <Plus size={18} />
                      </span>
                    </div>

                    {members.length >= 2 ? (
                      <ExpenseForm members={members} onAdd={addExpense} />
                    ) : (
                      <p className="inline-error">
                        This group needs at least two members.
                      </p>
                    )}
                  </section>

                  <section className="panel">
                    <div className="panel-heading">
                      <div>
                        <h2>Recent expenses</h2>
                        <p>Your latest group transactions.</p>
                      </div>
                      <button
                        className="text-button"
                        onClick={() => setActive("Expenses")}
                      >
                        View all <ArrowUpRight size={14} />
                      </button>
                    </div>

                    <ExpenseList
                      expenses={expenses.slice(0, 5)}
                      members={members}
                      onDelete={deleteExpense}
                      onUpdate={updateExpense}
                    />
                  </section>
                </div>

                <div className="right-column">
                  <MembersPanel
                    members={members}
                    balances={balances}
                    expenses={expenses}
                    onAdd={() => ({
                      ok: false,
                      message: "Member editing is not available in this version.",
                    })}
                    onRemove={() => { }}
                  />

                  <section className="panel balance-panel">
                    <div className="panel-heading">
                      <div>
                        <h2>Balance summary</h2>
                        <p>Paid amount minus equal share.</p>
                      </div>
                    </div>

                    <div className="balance-list">
                      {balances.map((person) => {
                        const positive = person.balance >= -0.005;

                        return (
                          <div className="balance-row" key={person._id}>
                            <div
                              className={`balance-avatar ${positive
                                  ? "balance-avatar-green"
                                  : "balance-avatar-red"
                                }`}
                            >
                              {person.name.slice(0, 1).toUpperCase()}
                            </div>

                            <div className="balance-person">
                              <strong>{person.name}</strong>
                              <small>
                                Paid {formatCurrency(person.paid)} ·{" "}
                                {positive ? "Gets back" : "Owes"}
                              </small>
                            </div>

                            <div
                              className={`balance-value ${positive ? "positive" : "negative"
                                }`}
                            >
                              {positive ? (
                                <ArrowUpRight size={15} />
                              ) : (
                                <ArrowDownRight size={15} />
                              )}
                              {formatCurrency(Math.abs(person.balance))}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="balance-note">
                      <span className="note-dot" />
                      Balances are calculated using an equal split across all
                      members.
                    </div>
                  </section>
                </div>
              </section>
            </>
          )}

          <footer className="footer">
            <span>© 2026 SplitEasy</span>
            <span>
              Made for simpler shared spending{" "}
              <span className="footer-heart">♥</span>
            </span>
          </footer>
        </div>
      </main>

      {toast && (
        <div
          className={`toast ${toast.type === "error" ? "toast-error" : ""}`}
          role="status"
        >
          <span className="toast-check">
            {toast.type === "error" ? "!" : "✓"}
          </span>
          {toast.message}
        </div>
      )}
    </div>
  );
}
