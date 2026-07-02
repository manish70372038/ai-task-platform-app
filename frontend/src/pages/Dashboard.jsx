import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';

const OPERATIONS = ['UPPERCASE', 'LOWERCASE', 'REVERSE', 'WORD_COUNT'];

export default function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState({ title: '', inputText: '', operation: OPERATIONS[0] });
  const [error, setError] = useState('');
  const { user, logout } = useAuth();

  const loadTasks = async () => {
    const { data } = await api.get('/tasks');
    setTasks(data);
  };

  useEffect(() => {
    loadTasks();
    const interval = setInterval(loadTasks, 3000); // poll every 3s for status updates
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/tasks', form);
      setForm({ title: '', inputText: '', operation: OPERATIONS[0] });
      loadTasks();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create task');
    }
  };

  return (
    <div style={{ maxWidth: 700, margin: '40px auto', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h2>Welcome, {user?.name}</h2>
        <button onClick={logout}>Logout</button>
      </div>

      <h3>Create AI Task</h3>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <form onSubmit={handleSubmit} style={{ marginBottom: 30 }}>
        <input placeholder="Task Title" value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })} required
          style={{ display: 'block', width: '100%', marginBottom: 10, padding: 8 }} />
        <textarea placeholder="Input Text" value={form.inputText}
          onChange={(e) => setForm({ ...form, inputText: e.target.value })} required
          style={{ display: 'block', width: '100%', marginBottom: 10, padding: 8 }} />
        <select value={form.operation}
          onChange={(e) => setForm({ ...form, operation: e.target.value })}
          style={{ display: 'block', width: '100%', marginBottom: 10, padding: 8 }}>
          {OPERATIONS.map((op) => <option key={op} value={op}>{op}</option>)}
        </select>
        <button type="submit" style={{ padding: '8px 16px' }}>Run Task</button>
      </form>

      <h3>Your Tasks</h3>
      {tasks.length === 0 && <p>No tasks yet.</p>}
      {tasks.map((t) => (
        <div key={t._id} style={{ border: '1px solid #ccc', padding: 10, marginBottom: 10 }}>
          <strong>{t.title}</strong> — {t.operation} — <em>{t.status}</em>
          <br />
          <Link to={`/tasks/${t._id}`}>View Details</Link>
        </div>
      ))}
    </div>
  );
}
