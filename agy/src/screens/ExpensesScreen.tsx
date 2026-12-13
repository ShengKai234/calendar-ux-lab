import React, { useMemo, useState } from 'react';
import { LockIcon, PlusIcon, ShieldIcon } from '../components/Icons';
import { DEMO_TODAY } from '../data/mockData';
import {
  formatCurrencyTwd,
  formatFullDateTw,
  formatMessage,
  strings,
} from '../i18n';
import { useApp } from '../store/AppContext';
import type { ExpenseCategory, ExpenseItem, PaymentMethod } from '../types/models';
import { summarizeExpenses } from '../utils/helpers';

const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  food: '#216863',
  transport: '#4A6FA5',
  daily: '#9A6B4C',
  medical: '#B55B67',
  leisure: '#6E5E8A',
  other: '#7E8782',
};

const ALL_CATEGORIES: ExpenseCategory[] = [
  'food',
  'transport',
  'daily',
  'medical',
  'leisure',
  'other',
];

const ALL_PAYMENTS: PaymentMethod[] = ['mobilePay', 'card', 'cash'];

export const ExpensesScreen: React.FC = () => {
  const { expenses, addExpense, updateExpense, deleteExpense } = useApp();
  const [activeMonth, setActiveMonth] = useState('2026-12');
  const [filterCategory, setFilterCategory] = useState<'all' | ExpenseCategory>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [date, setDate] = useState(DEMO_TODAY);
  const [amountStr, setAmountStr] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('food');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('mobilePay');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');

  const summary = useMemo(
    () => summarizeExpenses(expenses, activeMonth),
    [expenses, activeMonth],
  );

  const filteredItems = useMemo(() => {
    return expenses
      .filter((item) => item.date.startsWith(activeMonth))
      .filter((item) => filterCategory === 'all' || item.category === filterCategory)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [activeMonth, expenses, filterCategory]);

  const groupedByDate = useMemo(() => {
    const groups: Array<{ date: string; total: number; items: ExpenseItem[] }> = [];
    const map = new Map<string, ExpenseItem[]>();
    for (const item of filteredItems) {
      const list = map.get(item.date) ?? [];
      list.push(item);
      map.set(item.date, list);
    }
    for (const [d, items] of map.entries()) {
      groups.push({
        date: d,
        total: items.reduce((acc, it) => acc + it.amount, 0),
        items,
      });
    }
    return groups;
  }, [filteredItems]);

  const openAdd = () => {
    setEditingId(null);
    setDate(DEMO_TODAY);
    setAmountStr('');
    setCategory('food');
    setPaymentMethod('mobilePay');
    setNote('');
    setFormError('');
    setShowForm(true);
  };

  const openEdit = (item: ExpenseItem) => {
    setEditingId(item.id);
    setDate(item.date);
    setAmountStr(String(item.amount));
    setCategory(item.category);
    setPaymentMethod(item.paymentMethod ?? 'cash');
    setNote(item.note);
    setFormError('');
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amountStr);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setFormError(strings.expenses.validationAmount);
      return;
    }
    if (!note.trim()) {
      setFormError(strings.expenses.validationNote);
      return;
    }

    const payload = {
      date,
      amount: Math.round(numeric),
      category,
      paymentMethod,
      note: note.trim(),
    };

    if (editingId) {
      updateExpense({ id: editingId, ...payload });
    } else {
      addExpense(payload);
    }
    setActiveMonth(date.slice(0, 7));
    setShowForm(false);
    setEditingId(null);
  };

  const topCat = summary.byCategory[0];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{strings.expenses.title}</h1>
          <p className="page-subtitle">{strings.expenses.subtitle}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>
          <PlusIcon size={16} />
          {strings.expenses.addButton}
        </button>
      </div>

      <div className="callout callout-warning">
        <ShieldIcon className="callout-icon" />
        <div className="callout-body">
          <div className="callout-title">{strings.expenses.assumptionsTitle}</div>
          <ul className="assumptions-list">
            {strings.expenses.assumptionsList.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </div>

      {showForm && (
        <section className="card" style={{ marginBottom: 16 }}>
          <h2 className="card-title" style={{ marginBottom: 12 }}>
            {editingId ? strings.expenses.editFormTitle : strings.expenses.addFormTitle}
          </h2>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="exp-date">
                  {strings.expenses.dateLabel}
                </label>
                <input
                  id="exp-date"
                  type="date"
                  className="input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="exp-amount">
                  {strings.expenses.amountLabel}
                </label>
                <input
                  id="exp-amount"
                  type="number"
                  min={1}
                  className="input"
                  value={amountStr}
                  onChange={(e) => {
                    setAmountStr(e.target.value);
                    setFormError('');
                  }}
                  placeholder={strings.expenses.amountPlaceholder}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="exp-category">
                  {strings.expenses.categoryLabel}
                </label>
                <select
                  id="exp-category"
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                >
                  {ALL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {strings.expenses.categories[cat]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="exp-payment">
                  {strings.expenses.paymentLabel}
                </label>
                <select
                  id="exp-payment"
                  className="select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                >
                  {ALL_PAYMENTS.map((pm) => (
                    <option key={pm} value={pm}>
                      {strings.expenses.payments[pm]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field full">
                <label className="form-label" htmlFor="exp-note">
                  {strings.expenses.noteLabel}
                </label>
                <input
                  id="exp-note"
                  type="text"
                  className="input"
                  value={note}
                  onChange={(e) => {
                    setNote(e.target.value);
                    setFormError('');
                  }}
                  placeholder={strings.expenses.notePlaceholder}
                />
                {formError && <span className="form-error">{formError}</span>}
              </div>
            </div>

            <div className="modal-footer" style={{ marginTop: 14 }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowForm(false)}
              >
                {strings.common.cancel}
              </button>
              <button type="submit" className="btn btn-primary">
                <LockIcon size={14} />
                {strings.common.save}
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">{strings.expenses.totalMonthLabel}</div>
          <div className="stat-value">{formatCurrencyTwd(summary.total)}</div>
          <div className="stat-sub">{activeMonth}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">{strings.expenses.countMonthLabel}</div>
          <div className="stat-value">
            {formatMessage(strings.common.itemCount, { count: summary.count })}
          </div>
          <div className="stat-sub">
            <span className="badge badge-primary">
              <LockIcon size={10} />
              {strings.app.encryptedBadge}
            </span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">{strings.expenses.topCategoryLabel}</div>
          <div className="stat-value">
            {topCat ? strings.expenses.categories[topCat.category] : strings.expenses.noDataDash}
          </div>
          <div className="stat-sub">
            {topCat ? `${formatCurrencyTwd(topCat.amount)}（${topCat.percent}%）` : strings.expenses.noDataDash}
          </div>
        </div>
      </div>

      {summary.byCategory.length > 0 && (
        <section className="card" style={{ marginBottom: 16 }}>
          <h2 className="card-title">{strings.expenses.breakdownTitle}</h2>
          <div className="breakdown-bar" role="presentation">
            {summary.byCategory.map((seg) => (
              <div
                key={seg.category}
                style={{
                  width: `${Math.max(4, seg.percent)}%`,
                  background: CATEGORY_COLORS[seg.category],
                }}
              />
            ))}
          </div>
          <div className="breakdown-legend">
            {summary.byCategory.map((seg) => (
              <span key={seg.category} className="legend-item">
                <span
                  className="color-dot"
                  style={{ background: CATEGORY_COLORS[seg.category] }}
                />
                <span>{strings.expenses.categories[seg.category]}</span>
                <strong>{seg.percent}%</strong>
              </span>
            ))}
          </div>
        </section>
      )}

      <div className="pill-row" style={{ marginBottom: 14 }}>
        <button
          type="button"
          className={`pill-btn ${filterCategory === 'all' ? 'active' : ''}`}
          onClick={() => setFilterCategory('all')}
        >
          {strings.expenses.filterAll}
        </button>
        {ALL_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`pill-btn ${filterCategory === cat ? 'active' : ''}`}
            onClick={() => setFilterCategory(cat)}
          >
            <span className="color-dot" style={{ background: CATEGORY_COLORS[cat] }} />
            {strings.expenses.categories[cat]}
          </button>
        ))}
      </div>

      {groupedByDate.length === 0 ? (
        <div className="card">
          <p className="card-desc">{strings.expenses.emptyMonth}</p>
        </div>
      ) : (
        <div className="item-list">
          {groupedByDate.map((group) => (
            <section key={group.date} className="card">
              <div className="card-header" style={{ marginBottom: 10 }}>
                <strong style={{ fontSize: 14 }}>{formatFullDateTw(group.date)}</strong>
                <span className="badge badge-neutral">{formatCurrencyTwd(group.total)}</span>
              </div>
              <div className="item-list" style={{ gap: 8 }}>
                {group.items.map((item) => (
                  <div
                    key={item.id}
                    className="list-row-card"
                    style={{ background: 'var(--surface-subtle)', padding: '10px 12px' }}
                  >
                    <div className="list-row-main">
                      <div className="list-row-title" style={{ fontSize: 14 }}>
                        <span
                          className="color-dot"
                          style={{ background: CATEGORY_COLORS[item.category] }}
                        />
                        <span>{item.note}</span>
                        <span className="badge badge-neutral">
                          {strings.expenses.categories[item.category]}
                        </span>
                        {item.paymentMethod && (
                          <span className="badge badge-neutral">
                            {strings.expenses.payments[item.paymentMethod]}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="list-row-actions">
                      <span className="expense-amount">{formatCurrencyTwd(item.amount)}</span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEdit(item)}
                      >
                        {strings.common.edit}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => deleteExpense(item.id)}
                      >
                        {strings.common.delete}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
