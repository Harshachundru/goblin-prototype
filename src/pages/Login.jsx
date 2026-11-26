import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { DEMO_USERS, useAuth } from '../lib/auth.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');

  if (user) {
    const from = location.state?.from;
    return <Navigate to={from ? `${from.pathname}${from.search}` : '/'} replace />;
  }

  function submit(event) {
    event.preventDefault();
    if (!login(username, password, remember)) setError('Incorrect username or password.');
  }

  return (
    <div className="login">
      <form className="card login-card" onSubmit={submit}>
        <h1>GOBLIN DB Explorer</h1>
        <p className="muted">Sign in to browse database versions.</p>
        <label className="field">
          Username
          <input autoFocus required autoComplete="username" value={username}
            onChange={(e) => { setUsername(e.target.value); setError(''); }} />
        </label>
        <label className="field">
          Password
          <input required type={showPassword ? 'text' : 'password'} autoComplete="current-password"
            value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }} />
        </label>
        <label className="check">
          <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} />
          Show password
        </label>
        <label className="check">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          Keep me signed in
        </label>
        {error && <p className="notice error" role="alert">{error}</p>}
        <button className="btn primary block" type="submit">Sign in</button>
        <div className="demo">
          <p className="small muted">Prototype demo accounts (click to fill):</p>
          {DEMO_USERS.map((u) => (
            <button type="button" key={u.username} className="btn small"
              onClick={() => { setUsername(u.username); setPassword(u.password); setError(''); }}>
              {u.username} / {u.password}
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}
