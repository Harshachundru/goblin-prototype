import { createContext, useContext, useState } from 'react';

// PROTOTYPE ONLY: these accounts are checked in the browser and anyone can read
// them in the page source. Replace with real server-side auth before real use.
export const DEMO_USERS = [
  { username: 'admin', password: 'admin123', name: 'Admin User', role: 'Administrator' },
  { username: 'viewer', password: 'viewer123', name: 'Demo Viewer', role: 'Viewer' },
];

const KEY = 'goblin.session';
const AuthContext = createContext(null);

function readSession() {
  const saved = sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY);
  // Only the username is stored; the profile is looked up again on load.
  const match = DEMO_USERS.find((u) => u.username === saved);
  return match ? toProfile(match) : null;
}

const toProfile = ({ username, name, role }) => ({ username, name, role });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSession);
  // True after an explicit log out, so the next login does not reopen the old page.
  const [loggedOut, setLoggedOut] = useState(false);

  function login(username, password, remember) {
    const match = DEMO_USERS.find(
      (u) => u.username === username.trim().toLowerCase() && u.password === password,
    );
    if (!match) return false;
    (remember ? localStorage : sessionStorage).setItem(KEY, match.username);
    setUser(toProfile(match));
    setLoggedOut(false);
    return true;
  }

  function logout() {
    sessionStorage.removeItem(KEY);
    localStorage.removeItem(KEY);
    setLoggedOut(true);
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, loggedOut, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
