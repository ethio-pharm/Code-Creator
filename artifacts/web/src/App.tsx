import { Switch, Route, Router as WouterRouter, useLocation, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import AppLayout from "@/components/layout/AppLayout";
import LoginPage from "@/pages/LoginPage";
import DashboardPage from "@/pages/DashboardPage";
import ComingSoonPage from "@/pages/ComingSoonPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Redirect to="/login" />;
  return (
    <AppLayout>
      <Component />
    </AppLayout>
  );
}

function PublicRoute({ component: Component }: { component: React.ComponentType }) {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Redirect to="/" />;
  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={() => <PublicRoute component={LoginPage} />} />
      <Route path="/" component={() => <ProtectedRoute component={DashboardPage} />} />
      <Route path="/medicines" component={() => <ProtectedRoute component={ComingSoonPage} />} />
      <Route path="/inventory" component={() => <ProtectedRoute component={ComingSoonPage} />} />
      <Route path="/pos" component={() => <ProtectedRoute component={ComingSoonPage} />} />
      <Route path="/customers" component={() => <ProtectedRoute component={ComingSoonPage} />} />
      <Route path="/suppliers" component={() => <ProtectedRoute component={ComingSoonPage} />} />
      <Route path="/prescriptions" component={() => <ProtectedRoute component={ComingSoonPage} />} />
      <Route path="/reports" component={() => <ProtectedRoute component={ComingSoonPage} />} />
      <Route path="/settings" component={() => <ProtectedRoute component={ComingSoonPage} />} />
      <Route>
        <Redirect to="/" />
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
