import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import Login from './pages/Auth/Login';
import MainLayout from './components/Layout/MainLayout';
import Dashboard from './pages/Dashboard/Dashboard';
import TodoList from './pages/Todo/TodoList';
import TimeTracking from './pages/TimeTracking/TimeTracking';
import NoteList from './pages/NoteList/NoteList';
import NoteEditor from './pages/NoteEditor/NoteEditor';
import RecurringTasks from './pages/RecurringTasks/RecurringTasks';
import PlannedVsActual from './pages/PlannedVsActual/PlannedVsActual';
import { authService } from './services/auth.service';

// 私有路由组件
const PrivateRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const isAuthenticated = authService.isAuthenticated();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

function App() {
  return (
    <ConfigProvider locale={zhCN}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <PrivateRoute>
                <MainLayout />
              </PrivateRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="todos" element={<TodoList />} />
            <Route path="calendar" element={<div>日历页面（开发中）</div>} />
            <Route path="time-tracking" element={<TimeTracking />} />
            <Route path="notes" element={<NoteList />} />
            <Route path="notes/new" element={<NoteEditor />} />
            <Route path="notes/:id" element={<NoteEditor />} />
            <Route path="recurring-tasks" element={<RecurringTasks />} />
            <Route path="planned-vs-actual" element={<PlannedVsActual />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  );
}

export default App;
