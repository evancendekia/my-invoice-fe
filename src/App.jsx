// Router, auth guard, AppShell. ServerStatusGate wraps everything (see main.jsx order below).
import { Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AppShell, Burger, Button, Group, Stack, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { IconLogout } from '@tabler/icons-react';
import ServerStatusGate from './components/ServerStatusGate.jsx';
import { clearToken, isLoggedIn } from './auth.js';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Invoices from './pages/Invoices.jsx';
import InvoiceDetail from './pages/InvoiceDetail.jsx';
import InvoicePrint from './pages/InvoicePrint.jsx';
import Clients from './pages/Clients.jsx';
import Settings from './pages/Settings.jsx';

const NAV = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/invoices', label: 'Invoices' },
  { to: '/clients', label: 'Clients' },
  { to: '/settings', label: 'Settings' },
];

function RequireAuth({ children }) {
  const location = useLocation();
  if (!isLoggedIn()) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

function NavLinks({ onNavigate }) {
  const navigate = useNavigate();
  function logout() {
    clearToken();
    navigate('/login', { replace: true });
  }
  return (
    <>
      {NAV.map((item) => (
        <NavLink key={item.to} to={item.to} end={item.end} className="nav-link" onClick={onNavigate}>
          {item.label}
        </NavLink>
      ))}
      <Button
        variant="subtle"
        color="gray.0"
        size="compact-sm"
        leftSection={<IconLogout size={16} />}
        onClick={logout}
      >
        Keluar
      </Button>
    </>
  );
}

function AppLayout() {
  const [opened, { toggle, close }] = useDisclosure(false);
  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 220, breakpoint: 'sm', collapsed: { desktop: true, mobile: !opened } }}
      padding="md"
    >
      <AppShell.Header bg="navy.8" withBorder={false}>
        <Group h="100%" px="md" justify="space-between">
          <Group gap="xs">
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" color="white" />
            <Text fw={700} c="white" size="lg">Invoice</Text>
          </Group>
          <Group gap={4} visibleFrom="sm">
            <NavLinks />
          </Group>
        </Group>
      </AppShell.Header>
      <AppShell.Navbar p="sm" bg="navy.8">
        <Stack gap={4}>
          <NavLinks onNavigate={close} />
        </Stack>
      </AppShell.Navbar>
      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}

export default function App() {
  return (
    <ServerStatusGate>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/invoices/:id/print"
          element={<RequireAuth><InvoicePrint /></RequireAuth>}
        />
        <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
          <Route index element={<Dashboard />} />
          <Route path="invoices" element={<Invoices />} />
          <Route path="invoices/:id" element={<InvoiceDetail />} />
          <Route path="clients" element={<Clients />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ServerStatusGate>
  );
}
