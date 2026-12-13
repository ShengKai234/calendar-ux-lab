import React from 'react';
import { Layout } from './components/Layout';
import { CalendarScreen } from './screens/CalendarScreen';
import { CycleScreen } from './screens/CycleScreen';
import { DevicesScreen } from './screens/DevicesScreen';
import { ExpensesScreen } from './screens/ExpensesScreen';
import { LoginScreen } from './screens/LoginScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SubscriptionsScreen } from './screens/SubscriptionsScreen';
import { AppProvider, useApp } from './store/AppContext';

const RouterView: React.FC = () => {
  const { route } = useApp();

  if (route === '/login') {
    return <LoginScreen />;
  }

  let screen: React.ReactNode;
  switch (route) {
    case '/calendar/month':
      screen = <CalendarScreen view="month" />;
      break;
    case '/calendar/week':
      screen = <CalendarScreen view="week" />;
      break;
    case '/calendar/day':
      screen = <CalendarScreen view="day" />;
      break;
    case '/subscriptions':
      screen = <SubscriptionsScreen />;
      break;
    case '/expenses':
      screen = <ExpensesScreen />;
      break;
    case '/cycle':
      screen = <CycleScreen />;
      break;
    case '/devices':
      screen = <DevicesScreen />;
      break;
    case '/settings':
      screen = <SettingsScreen />;
      break;
    default:
      screen = <CalendarScreen view="month" />;
  }

  return <Layout>{screen}</Layout>;
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <RouterView />
    </AppProvider>
  );
};

export default App;
