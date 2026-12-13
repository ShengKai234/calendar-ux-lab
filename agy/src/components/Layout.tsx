import React, { useState } from 'react';
import { strings } from '../i18n';
import { useApp } from '../store/AppContext';
import type { RoutePath } from '../types/models';
import {
  BookmarkNeutralIcon,
  CalendarIcon,
  CloseIcon,
  CycleIcon,
  DevicesIcon,
  EyeOffIcon,
  MenuIcon,
  RssIcon,
  SettingsIcon,
  WalletIcon,
} from './Icons';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const {
    route,
    navigate,
    user,
    discreetMode,
    setDiscreetMode,
    logoutCurrent,
    toasts,
    dismissToast,
  } = useApp();

  const [moreOpen, setMoreOpen] = useState(false);

  const cycleLabel = discreetMode ? strings.nav.cycleDiscreet : strings.nav.cycleNormal;
  const isCalendarActive = route.startsWith('/calendar/');

  const navItems: Array<{
    key: string;
    to: RoutePath;
    label: string;
    active: boolean;
    icon: React.ReactNode;
  }> = [
    {
      key: 'calendar',
      to: '/calendar/month',
      label: strings.nav.calendar,
      active: isCalendarActive,
      icon: <CalendarIcon />,
    },
    {
      key: 'subscriptions',
      to: '/subscriptions',
      label: strings.nav.subscriptions,
      active: route === '/subscriptions',
      icon: <RssIcon />,
    },
    {
      key: 'expenses',
      to: '/expenses',
      label: strings.nav.expenses,
      active: route === '/expenses',
      icon: <WalletIcon />,
    },
    {
      key: 'cycle',
      to: '/cycle',
      label: cycleLabel,
      active: route === '/cycle',
      icon: discreetMode ? <BookmarkNeutralIcon /> : <CycleIcon />,
    },
    {
      key: 'devices',
      to: '/devices',
      label: strings.nav.devices,
      active: route === '/devices',
      icon: <DevicesIcon />,
    },
    {
      key: 'settings',
      to: '/settings',
      label: strings.nav.settings,
      active: route === '/settings',
      icon: <SettingsIcon />,
    },
  ];

  const handleNav = (to: RoutePath) => {
    setMoreOpen(false);
    navigate(to);
  };

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label={strings.app.brandName}>
        <div className="brand-block">
          <div className="brand-logo" aria-hidden="true">
            <CalendarIcon size={18} />
          </div>
          <div>
            <div className="brand-title">{strings.app.brandName}</div>
            <div className="brand-tag">{strings.app.brandTag}</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`nav-item ${item.active ? 'active' : ''}`}
              onClick={() => handleNav(item.to)}
              aria-current={item.active ? 'page' : undefined}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className={`discreet-pill-btn ${discreetMode ? 'on' : ''}`}
            onClick={() => setDiscreetMode(!discreetMode)}
            aria-label={strings.app.discreetToggleAria}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <EyeOffIcon size={14} />
              {discreetMode
                ? strings.app.discreetModeActive
                : strings.app.discreetModeInactive}
            </span>
          </button>

          <div className="user-chip">
            <div className="user-avatar" aria-hidden="true">
              {user.displayName.slice(0, 1)}
            </div>
            <div className="user-meta">
              <div className="user-name">{user.displayName}</div>
              <div className="user-role">
                {user.role === 'admin'
                  ? strings.app.demoUserRoleAdmin
                  : strings.app.demoUserRoleUser}
              </div>
            </div>
          </div>

          <div className="sidebar-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => handleNav('/login')}
            >
              {strings.app.loginPreviewLink}
            </button>
            <button type="button" className="btn btn-ghost" onClick={logoutCurrent}>
              {strings.app.logoutButton}
            </button>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="mobile-topbar">
          <div className="mobile-topbar-left">
            <div className="brand-logo" style={{ width: 28, height: 28, borderRadius: 8 }}>
              <CalendarIcon size={15} />
            </div>
            <span className="mobile-topbar-title">{strings.app.brandName}</span>
          </div>
          <div className="mobile-topbar-actions">
            <button
              type="button"
              className={`btn btn-sm ${discreetMode ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setDiscreetMode(!discreetMode)}
              aria-label={strings.app.discreetToggleAria}
            >
              <EyeOffIcon size={14} />
            </button>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => setMoreOpen(true)}
              aria-label={strings.app.openMenuAria}
            >
              <MenuIcon size={16} />
            </button>
          </div>
        </header>

        <div className="proto-ribbon">
          <span>{strings.app.prototypeNotice}</span>
          <span className="badge badge-neutral">{strings.app.httpsBadge}</span>
        </div>

        <main className="main-content">{children}</main>

        <nav className="mobile-bottombar" aria-label={strings.app.brandName}>
          <button
            type="button"
            className={`bottom-tab ${isCalendarActive ? 'active' : ''}`}
            onClick={() => handleNav('/calendar/month')}
          >
            <CalendarIcon size={18} />
            <span>{strings.nav.calendar}</span>
          </button>
          <button
            type="button"
            className={`bottom-tab ${route === '/subscriptions' ? 'active' : ''}`}
            onClick={() => handleNav('/subscriptions')}
          >
            <RssIcon size={18} />
            <span>{strings.nav.subscriptions}</span>
          </button>
          <button
            type="button"
            className={`bottom-tab ${route === '/expenses' ? 'active' : ''}`}
            onClick={() => handleNav('/expenses')}
          >
            <WalletIcon size={18} />
            <span>{strings.nav.expenses}</span>
          </button>
          <button
            type="button"
            className={`bottom-tab ${route === '/cycle' ? 'active' : ''}`}
            onClick={() => handleNav('/cycle')}
          >
            {discreetMode ? <BookmarkNeutralIcon size={18} /> : <CycleIcon size={18} />}
            <span>{cycleLabel}</span>
          </button>
          <button
            type="button"
            className={`bottom-tab ${route === '/devices' || route === '/settings' ? 'active' : ''}`}
            onClick={() => setMoreOpen(true)}
          >
            <MenuIcon size={18} />
            <span>{strings.nav.more}</span>
          </button>
        </nav>
      </div>

      {moreOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={strings.app.moreMenuTitle}
          onClick={() => setMoreOpen(false)}
        >
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{strings.app.moreMenuTitle}</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setMoreOpen(false)}
                aria-label={strings.app.closeModalAria}
              >
                <CloseIcon />
              </button>
            </div>
            <div className="item-list">
              <button
                type="button"
                className={`nav-item ${route === '/devices' ? 'active' : ''}`}
                onClick={() => handleNav('/devices')}
              >
                <DevicesIcon />
                <span>{strings.nav.devices}</span>
              </button>
              <button
                type="button"
                className={`nav-item ${route === '/settings' ? 'active' : ''}`}
                onClick={() => handleNav('/settings')}
              >
                <SettingsIcon />
                <span>{strings.nav.settings}</span>
              </button>
              <button
                type="button"
                className="nav-item"
                onClick={() => handleNav('/login')}
              >
                <span>{strings.app.loginPreviewLink}</span>
              </button>
              <button
                type="button"
                className="btn btn-danger-outline"
                onClick={() => {
                  setMoreOpen(false);
                  logoutCurrent();
                }}
              >
                {strings.app.logoutButton}
              </button>
            </div>
          </div>
        </div>
      )}

      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((toast) => (
            <div key={toast.id} className="toast">
              <span>{toast.text}</span>
              <button
                type="button"
                className="toast-close"
                onClick={() => dismissToast(toast.id)}
                aria-label={strings.common.close}
              >
                <CloseIcon size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
