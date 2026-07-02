import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/api';

export default function TaskDetail() {
  const { id } = useParams();
  const [task, setTask] = useState(null);

  useEffect(() => {
    const load = async () => {
      const { data } = await api.get(`/tasks/${id}`);
      setTask(data);
    };
    load();
    const interval = setInterval(load, 3000);
    return () => clearInterval(interval);
  }, [id]);

  if (!task) return <p>Loading...</p>;

  return (
    <div style={{ maxWidth: 700, margin: '40px auto', fontFamily: 'sans-serif' }}>
      <Link to="/dashboard">&larr; Back</Link>
      <h2>{task.title}</h2>
      <p><strong>Operation:</strong> {task.operation}</p>
      <p><strong>Status:</strong> {task.status}</p>
      <p><strong>Input:</strong> {task.inputText}</p>
      <p><strong>Result:</strong> {JSON.stringify(task.result)}</p>
      <h4>Execution Logs</h4>
      <ul>
        {task.logs?.map((log, i) => (
          <li key={i}>{new Date(log.timestamp).toLocaleString()} — {log.message}</li>
        ))}
      </ul>
    </div>
  );
}
