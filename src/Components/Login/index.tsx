import { FormEvent, useState } from 'react';
import Swal from 'sweetalert2';
import { sendService } from '../../services';
import './loginStyle.scss';

interface LoginProps {
  onAuthenticated: () => void;
}

const Login = ({ onAuthenticated }: LoginProps) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) {
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await sendService.register(email.trim(), password, name.trim() || undefined);
      } else {
        await sendService.login(email.trim(), password);
      }
      onAuthenticated();
    } catch (error) {
      const message = error?.response?.data?.error?.message ?? error?.message ?? 'Network error';
      Swal.fire({ title: 'Error!', text: message, icon: 'error', confirmButtonText: 'ok' });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleMode = () => {
    setMode(mode === 'login' ? 'register' : 'login');
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <h2 className="login-title">{mode === 'login' ? 'Sign in' : 'Create account'}</h2>
        {mode === 'register' && (
          <input
            className="login-input"
            type="text"
            placeholder="Name (optional)"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        )}
        <input
          className="login-input"
          type="email"
          placeholder="Email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <input
          className="login-input"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={mode === 'register' ? 8 : 1}
          required
        />
        <button className="login-button" type="submit" disabled={submitting}>
          {submitting ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>
        <button className="login-switch" type="button" onClick={toggleMode}>
          {mode === 'login' ? 'Create an account' : 'I already have an account'}
        </button>
      </form>
    </div>
  );
};

export default Login;
