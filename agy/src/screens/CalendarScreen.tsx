import React, { useMemo, useState } from 'react';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  LockIcon,
  ShieldIcon,
} from '../components/Icons';
import { DEMO_TODAY } from '../data/mockData';
import {
  formatCurrencyTwd,
  formatFullDateTw,
  formatMessage,
  formatShortDateTw,
  strings,
} from '../i18n';
import { useApp } from '../store/AppContext';
import type { CalendarViewMode, ImportedEvent } from '../types/models';
import {
  addDays,
  calculateCycleStats,
  getMonthGridDates,
  getWeekDates,
  isDateInRange,
} from '../utils/helpers';

interface CalendarScreenProps {
  view: CalendarViewMode;
}

const HOURS = Array.from({ length: 14 }, (_, idx) => idx + 8); // 08:00 - 21:00

export const CalendarScreen: React.FC<CalendarScreenProps> = ({ view }) => {
  const {
    navigate,
    selectedDate,
    setSelectedDate,
    subscriptions,
    events,
    expenses,
    cycleRecords,
    discreetMode,
    showExpenseLayer,
    setShowExpenseLayer,
    showCycleLayer,
    setShowCycleLayer,
    hiddenSubscriptionIds,
    toggleSubscriptionVisibility,
  } = useApp();

  const [activeEvent, setActiveEvent] = useState<ImportedEvent | null>(null);

  const subMap = useMemo(
    () => new Map(subscriptions.map((s) => [s.id, s])),
    [subscriptions],
  );

  const visibleEvents = useMemo(
    () => events.filter((e) => !hiddenSubscriptionIds.includes(e.subscriptionId)),
    [events, hiddenSubscriptionIds],
  );

  const eventsByDate = useMemo(() => {
    const map: Record<string, ImportedEvent[]> = {};
    for (const ev of visibleEvents) {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    }
    for (const key of Object.keys(map)) {
      map[key].sort((a, b) => {
        if (a.allDay && !b.allDay) return -1;
        if (!a.allDay && b.allDay) return 1;
        return (a.startTime ?? '').localeCompare(b.startTime ?? '');
      });
    }
    return map;
  }, [visibleEvents]);

  const dailyExpenseTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const ex of expenses) {
      totals[ex.date] = (totals[ex.date] ?? 0) + ex.amount;
    }
    return totals;
  }, [expenses]);

  const cycleStats = useMemo(
    () => calculateCycleStats(cycleRecords, DEMO_TODAY),
    [cycleRecords],
  );

  const getCycleDayMarker = (dateStr: string): 'recorded' | 'estimate' | null => {
    if (!showCycleLayer) return null;
    if (cycleRecords.some((r) => isDateInRange(dateStr, r.startDate, r.endDate))) {
      return 'recorded';
    }
    if (
      cycleStats.nextEstimateStart &&
      cycleStats.nextEstimateEnd &&
      isDateInRange(dateStr, cycleStats.nextEstimateStart, cycleStats.nextEstimateEnd)
    ) {
      return 'estimate';
    }
    return null;
  };

  const [selYear, selMonth] = selectedDate.split('-').map(Number);
  const monthCells = useMemo(
    () => getMonthGridDates(selYear, selMonth - 1),
    [selYear, selMonth],
  );
  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);

  const shiftPeriod = (direction: -1 | 1) => {
    if (view === 'month') {
      const nextDate = new Date(Date.UTC(selYear, selMonth - 1 + direction, 1));
      const y = nextDate.getUTCFullYear();
      const m = String(nextDate.getUTCMonth() + 1).padStart(2, '0');
      setSelectedDate(`${y}-${m}-01`);
    } else if (view === 'week') {
      setSelectedDate(addDays(selectedDate, direction * 7));
    } else {
      setSelectedDate(addDays(selectedDate, direction));
    }
  };

  const periodTitle = useMemo(() => {
    if (view === 'month') {
      return formatMessage(strings.common.monthTitle, {
        year: selYear,
        month: selMonth,
      });
    }
    if (view === 'week') {
      return formatMessage(strings.common.weekRangeLabel, {
        start: formatShortDateTw(weekDates[0]),
        end: formatShortDateTw(weekDates[6]),
      });
    }
    return formatFullDateTw(selectedDate);
  }, [selMonth, selYear, selectedDate, view, weekDates]);

  const selectedDayEvents = eventsByDate[selectedDate] ?? [];
  const selectedDayExpenses = expenses.filter((e) => e.date === selectedDate);
  const selectedDayCycleMarker = getCycleDayMarker(selectedDate);

  const cycleMarkerAria = discreetMode
    ? strings.calendar.cycleMarkerDotAriaDiscreet
    : strings.calendar.cycleMarkerDotAriaNormal;

  const renderEventRow = (ev: ImportedEvent) => {
    const sub = subMap.get(ev.subscriptionId);
    const color = sub?.color ?? 'var(--primary)';
    return (
      <button
        key={ev.id}
        type="button"
        className="event-card-row"
        style={{ borderLeftColor: color }}
        onClick={() => setActiveEvent(ev)}
      >
        <div className="event-card-time">
          {ev.allDay
            ? strings.calendar.allDayLabel
            : `${ev.startTime ?? ''}–${ev.endTime ?? ''}`}
        </div>
        <div className="event-card-body">
          <div className="event-card-title">
            <LockIcon size={13} />
            <span>{ev.title}</span>
          </div>
          <div className="event-card-meta">
            <span>
              {strings.calendar.sourcePrefix}
              {sub?.name ?? strings.common.none}
            </span>
            {ev.location ? ` · ${ev.location}` : ''}
          </div>
        </div>
      </button>
    );
  };

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 14 }}>
        <div>
          <h1 className="page-title">{strings.calendar.title}</h1>
          <p className="page-subtitle">{strings.calendar.readOnlyHint}</p>
        </div>
        <div className="segmented" role="tablist" aria-label={strings.calendar.title}>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'month'}
            className={`segmented-btn ${view === 'month' ? 'active' : ''}`}
            onClick={() => navigate('/calendar/month')}
          >
            {strings.calendar.viewMonth}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'week'}
            className={`segmented-btn ${view === 'week' ? 'active' : ''}`}
            onClick={() => navigate('/calendar/week')}
          >
            {strings.calendar.viewWeek}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'day'}
            className={`segmented-btn ${view === 'day' ? 'active' : ''}`}
            onClick={() => navigate('/calendar/day')}
          >
            {strings.calendar.viewDay}
          </button>
        </div>
      </div>

      <div className="cal-toolbar">
        <div className="cal-nav-group">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => shiftPeriod(-1)}
            aria-label={strings.common.previous}
          >
            <ChevronLeftIcon />
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setSelectedDate(DEMO_TODAY)}
          >
            {strings.common.today}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => shiftPeriod(1)}
            aria-label={strings.common.next}
          >
            <ChevronRightIcon />
          </button>
          <h2 className="cal-period-title">{periodTitle}</h2>
        </div>
      </div>

      <div className="cal-layers-bar">
        <span className="cal-layers-label">{strings.calendar.layersLabel}</span>
        {subscriptions.map((sub) => {
          const isVisible = !hiddenSubscriptionIds.includes(sub.id);
          return (
            <button
              key={sub.id}
              type="button"
              className={`pill-btn ${isVisible ? 'active' : ''}`}
              onClick={() => toggleSubscriptionVisibility(sub.id)}
            >
              <span className="color-dot" style={{ background: sub.color }} />
              <span>{sub.name}</span>
              <LockIcon size={11} />
            </button>
          );
        })}
        <button
          type="button"
          className={`pill-btn ${showExpenseLayer ? 'active' : ''}`}
          onClick={() => setShowExpenseLayer(!showExpenseLayer)}
        >
          {strings.calendar.layerExpenseToggle}
        </button>
        <button
          type="button"
          className={`pill-btn ${showCycleLayer ? 'active' : ''}`}
          onClick={() => setShowCycleLayer(!showCycleLayer)}
        >
          <span
            className={`cycle-mini-dot ${discreetMode ? 'discreet' : 'normal'}`}
          />
          {discreetMode
            ? strings.calendar.layerCycleDiscreetToggle
            : strings.calendar.layerCycleNormalToggle}
        </button>
      </div>

      {/* MONTH VIEW */}
      {view === 'month' && (
        <>
          {/* Desktop Month Grid */}
          <div className="month-grid-desktop">
            <div className="month-weekdays">
              {strings.common.weekdaysShort.map((wd) => (
                <div key={wd} className="month-weekday-cell">
                  {wd}
                </div>
              ))}
            </div>
            <div className="month-cells">
              {monthCells.map((cell) => {
                const dayEvents = eventsByDate[cell.dateStr] ?? [];
                const expenseSum = showExpenseLayer
                  ? dailyExpenseTotals[cell.dateStr] ?? 0
                  : 0;
                const cycleMarker = getCycleDayMarker(cell.dateStr);
                const isToday = cell.dateStr === DEMO_TODAY;
                const isSelected = cell.dateStr === selectedDate;

                return (
                  <div
                    key={cell.dateStr}
                    className={`month-cell ${cell.inCurrentMonth ? '' : 'muted'} ${
                      isSelected ? 'selected' : ''
                    }`}
                    onClick={() => setSelectedDate(cell.dateStr)}
                  >
                    <div className="month-cell-head">
                      <span className={`day-num ${isToday ? 'today' : ''}`}>
                        {cell.dayNumber}
                      </span>
                      {cycleMarker && (
                        <span
                          className={`cycle-mini-dot ${
                            discreetMode ? 'discreet' : 'normal'
                          } ${cycleMarker === 'estimate' ? 'estimate' : ''}`}
                          aria-label={cycleMarkerAria}
                        />
                      )}
                    </div>

                    {dayEvents.slice(0, 2).map((ev) => {
                      const sub = subMap.get(ev.subscriptionId);
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          className="event-chip"
                          style={{ borderLeftColor: sub?.color ?? 'var(--primary)' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveEvent(ev);
                          }}
                        >
                          <LockIcon size={10} />
                          <span className="event-chip-text">{ev.title}</span>
                        </button>
                      );
                    })}

                    {dayEvents.length > 2 && (
                      <span className="form-hint" style={{ fontSize: 11 }}>
                        {formatMessage(strings.calendar.moreEventsCount, {
                          count: dayEvents.length - 2,
                        })}
                      </span>
                    )}

                    {expenseSum > 0 && (
                      <span className="expense-cell-pill">
                        {formatCurrencyTwd(expenseSum)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mobile Month Mini-Grid + Selected Day Agenda */}
          <div className="month-mobile-only">
            <div className="mini-month-card">
              <div className="mini-month-weekdays">
                {strings.common.weekdaysShort.map((wd) => (
                  <div key={wd} className="mini-month-weekday">
                    {wd}
                  </div>
                ))}
              </div>
              <div className="mini-month-grid">
                {monthCells.map((cell) => {
                  const dayEvents = eventsByDate[cell.dateStr] ?? [];
                  const hasExpense =
                    showExpenseLayer && (dailyExpenseTotals[cell.dateStr] ?? 0) > 0;
                  const cycleMarker = getCycleDayMarker(cell.dateStr);
                  const isToday = cell.dateStr === DEMO_TODAY;
                  const isSelected = cell.dateStr === selectedDate;

                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      className={`mini-month-day ${cell.inCurrentMonth ? '' : 'muted'} ${
                        isToday ? 'today' : ''
                      } ${isSelected ? 'selected' : ''}`}
                      onClick={() => setSelectedDate(cell.dateStr)}
                    >
                      <span className="mini-day-num">{cell.dayNumber}</span>
                      <span className="mini-dots" aria-hidden="true">
                        {dayEvents.length > 0 && (
                          <span
                            className="mini-dot"
                            style={{ background: 'var(--primary)' }}
                          />
                        )}
                        {hasExpense && (
                          <span
                            className="mini-dot"
                            style={{ background: 'var(--warning)' }}
                          />
                        )}
                        {cycleMarker && (
                          <span
                            className="mini-dot"
                            style={{
                              background: discreetMode
                                ? 'var(--cycle-discreet)'
                                : 'var(--cycle-normal)',
                            }}
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">{formatFullDateTw(selectedDate)}</h3>
                  <div className="card-desc">{strings.calendar.selectedDaySummaryTitle}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => navigate('/calendar/day')}
                >
                  {strings.calendar.viewDay}
                </button>
              </div>

              {selectedDayEvents.length === 0 ? (
                <p className="card-desc">{strings.calendar.noEventsDay}</p>
              ) : (
                <div>{selectedDayEvents.map(renderEventRow)}</div>
              )}

              {showExpenseLayer && (dailyExpenseTotals[selectedDate] ?? 0) > 0 && (
                <div
                  style={{
                    marginTop: 12,
                    paddingTop: 10,
                    borderTop: '1px solid var(--border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <span className="form-label">{strings.calendar.dayExpensesTitle}</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => navigate('/expenses')}
                  >
                    {formatCurrencyTwd(dailyExpenseTotals[selectedDate] ?? 0)}
                  </button>
                </div>
              )}

              {selectedDayCycleMarker && (
                <div
                  style={{
                    marginTop: 10,
                    paddingTop: 10,
                    borderTop: '1px solid var(--border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <span
                    className={`badge ${
                      discreetMode ? 'badge-cycle-discreet' : 'badge-cycle-normal'
                    }`}
                  >
                    {selectedDayCycleMarker === 'recorded'
                      ? discreetMode
                        ? strings.calendar.cycleMarkerDotAriaDiscreet
                        : strings.calendar.cycleMarkerDotAriaNormal
                      : discreetMode
                        ? strings.calendar.cycleEstimateBadgeDiscreet
                        : strings.calendar.cycleEstimateBadgeNormal}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => navigate('/cycle')}
                  >
                    {strings.calendar.openCycleViewButton}
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* WEEK VIEW */}
      {view === 'week' && (
        <>
          {/* Desktop 7-column Week Grid */}
          <div className="week-desktop-grid">
            <div className="week-header-row">
              <div className="week-time-gutter" />
              {weekDates.map((dStr, idx) => {
                const dayNum = Number(dStr.split('-')[2]);
                const isToday = dStr === DEMO_TODAY;
                const isSelected = dStr === selectedDate;
                const cycleMarker = getCycleDayMarker(dStr);
                return (
                  <div
                    key={dStr}
                    className={`week-day-col-head ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedDate(dStr)}
                  >
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {strings.common.weekdaysFull[idx]}
                    </div>
                    <div
                      style={{
                        marginTop: 4,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <span className={`day-num ${isToday ? 'today' : ''}`}>{dayNum}</span>
                      {cycleMarker && (
                        <span
                          className={`cycle-mini-dot ${
                            discreetMode ? 'discreet' : 'normal'
                          } ${cycleMarker === 'estimate' ? 'estimate' : ''}`}
                          aria-label={cycleMarkerAria}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="week-allday-row">
              <div className="week-time-gutter">{strings.calendar.weekAllDayRow}</div>
              {weekDates.map((dStr) => {
                const allDayEvts = (eventsByDate[dStr] ?? []).filter((e) => e.allDay);
                const sum = showExpenseLayer ? dailyExpenseTotals[dStr] ?? 0 : 0;
                return (
                  <div key={dStr} className="week-allday-cell">
                    {allDayEvts.map((ev) => {
                      const sub = subMap.get(ev.subscriptionId);
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          className="event-chip"
                          style={{ borderLeftColor: sub?.color ?? 'var(--primary)' }}
                          onClick={() => setActiveEvent(ev)}
                        >
                          <LockIcon size={10} />
                          <span className="event-chip-text">{ev.title}</span>
                        </button>
                      );
                    })}
                    {sum > 0 && (
                      <span className="expense-cell-pill">{formatCurrencyTwd(sum)}</span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="week-body-grid">
              <div>
                {HOURS.map((h) => (
                  <div
                    key={h}
                    className="week-time-gutter"
                    style={{ height: 44, borderBottom: '1px solid #f0ede7' }}
                  >
                    {`${String(h).padStart(2, '0')}:00`}
                  </div>
                ))}
              </div>
              {weekDates.map((dStr) => {
                const timedEvents = (eventsByDate[dStr] ?? []).filter((e) => !e.allDay);
                return (
                  <div key={dStr} className="week-hour-col">
                    {HOURS.map((h) => {
                      const slotEvts = timedEvents.filter((ev) => {
                        const startHour = Number((ev.startTime ?? '00:00').split(':')[0]);
                        return startHour === h;
                      });
                      return (
                        <div key={h} className="week-slot-row">
                          {slotEvts.map((ev) => {
                            const sub = subMap.get(ev.subscriptionId);
                            return (
                              <button
                                key={ev.id}
                                type="button"
                                className="event-chip"
                                style={{ borderLeftColor: sub?.color ?? 'var(--primary)' }}
                                onClick={() => setActiveEvent(ev)}
                              >
                                <LockIcon size={10} />
                                <span className="event-chip-text">
                                  {ev.startTime} {ev.title}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mobile Week Strip + Chronological 7-Day Agenda */}
          <div className="week-mobile-only">
            <div className="week-strip-mobile">
              {weekDates.map((dStr, idx) => {
                const dayNum = Number(dStr.split('-')[2]);
                const isSelected = dStr === selectedDate;
                const hasEvents = (eventsByDate[dStr] ?? []).length > 0;
                return (
                  <button
                    key={dStr}
                    type="button"
                    className={`week-strip-btn ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedDate(dStr)}
                  >
                    <span>{strings.common.weekdaysShort[idx]}</span>
                    <span className="strip-num">{dayNum}</span>
                    {hasEvents && (
                      <span
                        className="mini-dot"
                        style={{
                          background: isSelected ? '#ffffff' : 'var(--primary)',
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <p className="form-hint" style={{ marginBottom: 10 }}>
              {strings.calendar.weekMobileTip}
            </p>

            <div className="item-list">
              {weekDates.map((dStr) => {
                const dayEvts = eventsByDate[dStr] ?? [];
                const expSum = showExpenseLayer ? dailyExpenseTotals[dStr] ?? 0 : 0;
                const cycleMarker = getCycleDayMarker(dStr);
                const isSelected = dStr === selectedDate;

                return (
                  <div
                    key={dStr}
                    className="card"
                    style={{
                      borderColor: isSelected ? 'var(--primary)' : 'var(--border)',
                    }}
                  >
                    <div className="card-header" style={{ marginBottom: 8 }}>
                      <strong style={{ fontSize: 14 }}>{formatFullDateTw(dStr)}</strong>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        {expSum > 0 && (
                          <span className="badge badge-neutral">
                            {formatCurrencyTwd(expSum)}
                          </span>
                        )}
                        {cycleMarker && (
                          <span
                            className={`cycle-mini-dot ${
                              discreetMode ? 'discreet' : 'normal'
                            } ${cycleMarker === 'estimate' ? 'estimate' : ''}`}
                            aria-label={cycleMarkerAria}
                          />
                        )}
                      </div>
                    </div>
                    {dayEvts.length === 0 ? (
                      <span className="form-hint">{strings.calendar.noEventsDay}</span>
                    ) : (
                      <div>{dayEvts.map(renderEventRow)}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* DAY VIEW */}
      {view === 'day' && (
        <div className="day-layout">
          <section className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">{strings.calendar.hourlyScheduleTitle}</h3>
                <div className="card-desc">{formatFullDateTw(selectedDate)}</div>
              </div>
              <span className="badge badge-neutral">
                <LockIcon size={11} />
                {strings.calendar.readOnlyBadge}
              </span>
            </div>

            {selectedDayEvents.length === 0 ? (
              <p className="card-desc">{strings.calendar.noEventsDay}</p>
            ) : (
              <div>{selectedDayEvents.map(renderEventRow)}</div>
            )}
          </section>

          <div className="item-list">
            <section className="card">
              <div className="card-header">
                <h3 className="card-title">{strings.calendar.dayExpensesTitle}</h3>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => navigate('/expenses')}
                >
                  {strings.calendar.dayExpenseQuickAdd}
                </button>
              </div>
              {selectedDayExpenses.length === 0 ? (
                <p className="card-desc">{strings.calendar.dayExpensesEmpty}</p>
              ) : (
                <div className="item-list">
                  {selectedDayExpenses.map((ex) => (
                    <div
                      key={ex.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 13,
                      }}
                    >
                      <span>
                        <span className="badge badge-neutral" style={{ marginRight: 6 }}>
                          {strings.expenses.categories[ex.category]}
                        </span>
                        {ex.note}
                      </span>
                      <strong>{formatCurrencyTwd(ex.amount)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="card">
              <div className="card-header">
                <h3 className="card-title">
                  {discreetMode
                    ? strings.calendar.dayCycleTitleDiscreet
                    : strings.calendar.dayCycleTitleNormal}
                </h3>
                <span
                  className={`cycle-mini-dot ${discreetMode ? 'discreet' : 'normal'}`}
                />
              </div>
              <p className="card-desc" style={{ marginBottom: 12 }}>
                {selectedDayCycleMarker === 'recorded'
                  ? discreetMode
                    ? strings.calendar.dayCycleActiveDiscreet
                    : strings.calendar.dayCycleActiveNormal
                  : selectedDayCycleMarker === 'estimate'
                    ? discreetMode
                      ? strings.calendar.dayCycleEstimateDiscreet
                      : strings.calendar.dayCycleEstimateNormal
                    : strings.calendar.dayCycleNone}
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => navigate('/cycle')}
              >
                {strings.calendar.openCycleViewButton}
              </button>
            </section>
          </div>
        </div>
      )}

      {/* READ-ONLY EVENT DETAIL MODAL */}
      {activeEvent && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={activeEvent.title}
          onClick={() => setActiveEvent(null)}
        >
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <span className="badge badge-neutral">
                    <LockIcon size={11} />
                    {strings.calendar.readOnlyBadge}
                  </span>
                  <span className="badge badge-primary">{strings.app.encryptedBadge}</span>
                </div>
                <h2 className="modal-title">{activeEvent.title}</h2>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setActiveEvent(null)}
                aria-label={strings.app.closeModalAria}
              >
                <CloseIcon />
              </button>
            </div>

            <div className="callout callout-neutral" style={{ marginBottom: 14 }}>
              <LockIcon size={15} className="callout-icon" />
              <div className="callout-body">
                {strings.calendar.eventModalReadOnlyBanner}
              </div>
            </div>

            <div className="item-list" style={{ gap: 10, fontSize: 14 }}>
              <div>
                <div className="form-label">{strings.calendar.eventModalTimeLabel}</div>
                <div>
                  {formatFullDateTw(activeEvent.date)}{' '}
                  {activeEvent.allDay
                    ? strings.calendar.allDayLabel
                    : `${activeEvent.startTime ?? ''} – ${activeEvent.endTime ?? ''}`}
                </div>
              </div>

              <div>
                <div className="form-label">{strings.calendar.eventModalSourceLabel}</div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span
                    className="color-dot"
                    style={{
                      background:
                        subMap.get(activeEvent.subscriptionId)?.color ?? 'var(--primary)',
                    }}
                  />
                  <span>
                    {subMap.get(activeEvent.subscriptionId)?.name ?? strings.common.none}
                  </span>
                </div>
              </div>

              {activeEvent.recurringLabel && (
                <div>
                  <div className="form-label">{strings.calendar.eventModalRecurringLabel}</div>
                  <div>{activeEvent.recurringLabel}</div>
                </div>
              )}

              {activeEvent.location && (
                <div>
                  <div className="form-label">{strings.calendar.eventModalLocationLabel}</div>
                  <div>{activeEvent.location}</div>
                </div>
              )}

              {activeEvent.description && (
                <div>
                  <div className="form-label">
                    {strings.calendar.eventModalDescriptionLabel}
                  </div>
                  <div style={{ whiteSpace: 'pre-wrap' }}>{activeEvent.description}</div>
                </div>
              )}
            </div>

            <div className="callout callout-info" style={{ marginTop: 14, marginBottom: 0 }}>
              <ShieldIcon size={15} className="callout-icon" />
              <div className="callout-body">{strings.calendar.eventModalEncryptedNote}</div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setActiveEvent(null);
                  navigate('/subscriptions');
                }}
              >
                {strings.calendar.eventModalManageSubButton}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setActiveEvent(null)}
              >
                {strings.common.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
