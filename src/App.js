import {
  useReducer,
  useCallback,
  useMemo,
  useState,
  useRef,
  useDeferredValue,
  useTransition,
  useEffect,
} from 'react';
import tasksReducer from './tasksReducer';
import AddTaskForm from './components/AddTaskForm';
import TaskList from './components/TaskList';
import ThemeToggle from './components/ThemeToggle';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { SearchBox } from './components/SearchBox';
import { useTheme } from './ThemeContext';
import './App.css';
function makeTestTasks() {
  return Array.from({ length: 2000 }, (_, i) => ({
    id: 'test-' + Date.now() + '-' + i,
    text: 'Тестовая задача ' + (i + 1),
    completed: false,
  }));
}
function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem('tasks')) ?? [];
  } catch {
    return [];
  }
}

export default function App() {
  const [tasks, dispatch] = useReducer(tasksReducer, [], loadTasks);
  const online = useOnlineStatus();
  useEffect(() => {
    localStorage.setItem('tasks', JSON.stringify(tasks));
  }, [tasks]);
  const [filter, setFilter] = useState('all');
  const { theme } = useTheme();
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [isPending, startTransition] = useTransition();
  const searchRef = useRef(null);
  const handleAdd = useCallback((task) => {
  dispatch({ type: 'add', task });
}, []);
  const handleToggle = useCallback((id) => {
    dispatch({ type: 'toggle', id });
  }, []);
  const handleRemove = useCallback((id) => {
    dispatch({ type: 'remove', id });
  }, []);
  const handleRename = useCallback((id, text) => {
    dispatch({ type: 'rename', id, text });
  }, []);
  const visibleTasks = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      const byFilter =
        filter === 'all' ||
        (filter === 'completed' ? task.completed : !task.completed);
      return byFilter && task.text.toLowerCase().includes(q);
    });
  }, [tasks, deferredQuery, filter]);
  const completedCount = useMemo(
    () => tasks.filter((task) => task.completed).length,
    [tasks]
  );
  return (
    <main
      style={{
        minHeight: '100vh',
        padding: '30px',
        background: theme === 'dark' ? '#222' : '#fff',
        color: theme === 'dark' ? '#fff' : '#222',
      }}
    >
      <ThemeToggle />
      <h1>Менеджер задач</h1>
      <p className='muted'>{online ? '🟢Онлайн' : 'Нет сети'}</p>
      <AddTaskForm onAdd={handleAdd} />
      <div className="toolbar">
        <SearchBox ref={searchRef} value={query} onChange={setQuery} />
        <button onClick={() => searchRef.current.clear()}>Сбросить</button>
      </div>
      <div style={{ margin: '20px 0' }}>
        <button onClick={() => startTransition(() => setFilter('all'))}>
          Все
        </button>{' '}
        <button onClick={() => startTransition(() => setFilter('active'))}>
          Активные
        </button>{' '}
        <button onClick={() => startTransition(() => setFilter('completed'))}>
          Готовые
        </button>
      </div>
      <p className="muted">
        Всего: {tasks.length}, выполнено: {completedCount}
        {isPending && ' · обновляем…'}
      </p>
      <TaskList
        tasks={visibleTasks}
        onToggle={handleToggle}
        onRemove={handleRemove}
        onRename={handleRename}
      />
      <div className="toolbar">
        <button onClick={() => dispatch({ type: 'clearDone' })}>
          Удалить выполненные
        </button>
        <button
          onClick={() =>
            dispatch({ type: 'addMany', tasks: makeTestTasks() })
          }
        >
          +2000 тестовых
        </button>
        <button onClick={() => dispatch({ type: 'clearAll' })}>
          Удалить все
        </button>
      </div>
    </main>
  );
}