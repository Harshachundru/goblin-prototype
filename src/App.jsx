import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './lib/auth.jsx';
import { DatabaseProvider } from './lib/databases.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Home from './pages/Home.jsx';
import VersionPage from './pages/VersionPage.jsx';
import TablePage from './pages/TablePage.jsx';

// Sends signed-out visitors to the login page, remembering where they were
// heading so that shared links still work after signing in.
function RequireAuth({ children }) {
  const { user, loggedOut } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={loggedOut ? null : { from: location }} />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <RequireAuth>
            <DatabaseProvider>
              <Layout />
            </DatabaseProvider>
          </RequireAuth>
        }
      >
        <Route index element={<Home />} />
        <Route path="v/:versionId" element={<VersionPage />} />
        <Route path="v/:versionId/t/:tableName" element={<TablePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
