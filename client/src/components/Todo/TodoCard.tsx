import React, { useState, useEffect } from 'react';
import { Card, Checkbox, Input, Button, Tag, DatePicker, Space, message, Popconfirm, Select } from 'antd';
import { PlusOutlined, DeleteOutlined, TagOutlined, ClockCircleOutlined, ReloadOutlined } from '@ant-design/icons';
import { todoService } from '../../services/todo.service';
import { Todo } from '../../types';
import dayjs from 'dayjs';
import isBetween from 'dayjs/plugin/isBetween';
import './TodoCard.css';

dayjs.extend(isBetween);

const { Option } = Select;

const TodoCard: React.FC = () => {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(false);
  const [newTodo, setNewTodo] = useState('');
  const [newTodoDate, setNewTodoDate] = useState<any>(dayjs());
  const [newTodoTags, setNewTodoTags] = useState('');
  const [newTodoRecurrence, setNewTodoRecurrence] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY' | null>(null);
  const [selectedFilters, setSelectedFilters] = useState<string[]>([]);

  useEffect(() => {
    fetchTodos();
  }, []);

  const fetchTodos = async () => {
    setLoading(true);
    try {
      const data = await todoService.getTodos();
      setTodos(data.sort((a, b) => {
        if (a.status === 'COMPLETED' && b.status !== 'COMPLETED') return 1;
        if (a.status !== 'COMPLETED' && b.status === 'COMPLETED') return -1;
        return 0;
      }));
    } catch (error) {
      message.error('获取待办事项失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTodo = async () => {
    if (!newTodo.trim()) {
      message.warning('请输入待办内容');
      return;
    }

    try {
      await todoService.createTodo({
        title: newTodo,
        dueDate: newTodoDate ? newTodoDate.toISOString() : null,
        tags: newTodoTags,
        status: 'PENDING',
        priority: 'MEDIUM',
        recurrenceType: newTodoRecurrence,
      });
      message.success('添加成功');
      setNewTodo('');
      setNewTodoDate(dayjs());
      setNewTodoTags('');
      setNewTodoRecurrence(null);
      fetchTodos();
    } catch (error) {
      message.error('添加失败');
    }
  };

  const handleToggle = async (todo: Todo) => {
    try {
      await todoService.updateTodo(todo.id, {
        status: todo.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED',
      });
      fetchTodos();
    } catch (error) {
      message.error('更新失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await todoService.deleteTodo(id);
      message.success('删除成功');
      fetchTodos();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const isOverdue = (dueDate: string | null) => {
    if (!dueDate) return false;
    return dayjs(dueDate).isBefore(dayjs(), 'day');
  };

  const formatDate = (dueDate: string | null) => {
    if (!dueDate) return null;
    const date = dayjs(dueDate);
    const today = dayjs();
    const tomorrow = dayjs().add(1, 'day');

    if (date.isSame(today, 'day')) return '今天';
    if (date.isSame(tomorrow, 'day')) return '明天';
    return date.format('MM-DD');
  };

  const getTimeCategory = (todo: Todo): string[] => {
    const categories: string[] = [];
    if (!todo.dueDate) return categories;

    const dueDate = dayjs(todo.dueDate);
    const today = dayjs();
    const startOfWeek = today.startOf('week');
    const endOfWeek = today.endOf('week');
    const startOfMonth = today.startOf('month');
    const endOfMonth = today.endOf('month');

    if (dueDate.isBefore(today, 'day') && todo.status !== 'COMPLETED') {
      categories.push('已过期');
    }
    if (dueDate.isSame(today, 'day')) {
      categories.push('今日');
    }
    if (dueDate.isBetween(startOfWeek, endOfWeek, 'day', '[]')) {
      categories.push('本周');
    }
    if (dueDate.isBetween(startOfMonth, endOfMonth, 'day', '[]')) {
      categories.push('本月');
    }

    return categories;
  };

  const getAllTags = () => {
    const tagSet = new Set<string>();
    todos.forEach((todo) => {
      if (todo.tags) {
        todo.tags.split(' ').filter(Boolean).forEach((tag: string) => tagSet.add(tag));
      }
    });
    return Array.from(tagSet);
  };

  const getTimeTags = () => {
    return ['今日', '本周', '本月', '已过期'];
  };

  const handleFilterToggle = (filter: string) => {
    setSelectedFilters((prev) => {
      if (prev.includes(filter)) {
        return prev.filter((f) => f !== filter);
      } else {
        return [...prev, filter];
      }
    });
  };

  const filteredTodos = selectedFilters.length === 0
    ? todos
    : todos.filter((todo) => {
        const todoTags = todo.tags ? todo.tags.split(' ').filter(Boolean) : [];
        const timeCategories = getTimeCategory(todo);
        const allTodoFilters = [...todoTags, ...timeCategories];

        return selectedFilters.some((filter) => allTodoFilters.includes(filter));
      });

  return (
    <Card
      title="待办事项"
      className="todo-card"
      extra={<span style={{ color: '#999', fontSize: '14px' }}>共 {todos.length} 项</span>}
    >
      <div className="todo-input-container">
        <Input
          placeholder="添加新的待办事项..."
          value={newTodo}
          onChange={(e) => setNewTodo(e.target.value)}
          onPressEnter={handleAddTodo}
          prefix={<PlusOutlined />}
          style={{ marginBottom: 8 }}
        />
        <Space style={{ marginBottom: 16, flexWrap: 'wrap' }}>
          <DatePicker
            placeholder="截止日期"
            value={newTodoDate}
            onChange={setNewTodoDate}
            size="small"
            style={{ width: 120 }}
          />
          <Input
            placeholder="标签 (用空格分隔)"
            value={newTodoTags}
            onChange={(e) => setNewTodoTags(e.target.value)}
            prefix={<TagOutlined />}
            size="small"
            style={{ width: 160 }}
          />
          <Select
            placeholder="重复"
            value={newTodoRecurrence}
            onChange={setNewTodoRecurrence}
            size="small"
            style={{ width: 100 }}
            allowClear
          >
            <Option value="DAILY">每天</Option>
            <Option value="WEEKLY">每周</Option>
            <Option value="MONTHLY">每月</Option>
            <Option value="YEARLY">每年</Option>
          </Select>
          <Button type="primary" size="small" onClick={handleAddTodo}>
            添加
          </Button>
        </Space>
      </div>

      {/* Filter Chips */}
      <div style={{ marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        <span style={{ color: '#999', fontSize: '14px', lineHeight: '24px' }}>筛选：</span>
        {getTimeTags().map((timeTag) => (
          <Tag
            key={timeTag}
            color={selectedFilters.includes(timeTag) ? 'blue' : 'default'}
            style={{ cursor: 'pointer' }}
            onClick={() => handleFilterToggle(timeTag)}
          >
            {timeTag}
          </Tag>
        ))}
        {getAllTags().map((tag) => (
          <Tag
            key={tag}
            color={selectedFilters.includes(tag) ? 'cyan' : 'default'}
            style={{ cursor: 'pointer' }}
            onClick={() => handleFilterToggle(tag)}
          >
            {tag}
          </Tag>
        ))}
        {selectedFilters.length > 0 && (
          <Button
            type="link"
            size="small"
            onClick={() => setSelectedFilters([])}
            style={{ padding: 0, height: 'auto' }}
          >
            清除筛选
          </Button>
        )}
      </div>

      <div className="todo-list">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '20px', color: '#999' }}>加载中...</div>
        ) : filteredTodos.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
            {selectedFilters.length > 0 ? '没有符合条件的待办事项' : '暂无待办事项'}
          </div>
        ) : (
          filteredTodos.map((todo) => (
            <div
              key={todo.id}
              className={`todo-item ${todo.status === 'COMPLETED' ? 'completed' : ''} ${
                isOverdue(todo.dueDate || null) && todo.status !== 'COMPLETED' ? 'overdue' : ''
              }`}
            >
              <Checkbox
                checked={todo.status === 'COMPLETED'}
                onChange={() => handleToggle(todo)}
              >
                <span className="todo-title">{todo.title}</span>
              </Checkbox>

              <div className="todo-meta">
                {todo.recurrenceType && (
                  <Tag icon={<ReloadOutlined />} color="purple">
                    {todo.recurrenceType === 'DAILY' && '每天'}
                    {todo.recurrenceType === 'WEEKLY' && '每周'}
                    {todo.recurrenceType === 'MONTHLY' && '每月'}
                    {todo.recurrenceType === 'YEARLY' && '每年'}
                  </Tag>
                )}
                {todo.dueDate && (
                  <Tag
                    icon={<ClockCircleOutlined />}
                    color={
                      isOverdue(todo.dueDate) && todo.status !== 'COMPLETED'
                        ? 'red'
                        : 'blue'
                    }
                  >
                    {formatDate(todo.dueDate)}
                  </Tag>
                )}
                {todo.tags && todo.tags.split(' ').filter(Boolean).map((tag: string, index: number) => (
                  <Tag key={index} color="cyan">
                    {tag}
                  </Tag>
                ))}
                <Popconfirm
                  title="确定删除这个待办吗？"
                  onConfirm={() => handleDelete(todo.id)}
                  okText="确定"
                  cancelText="取消"
                >
                  <Button
                    type="text"
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    className="delete-btn"
                  />
                </Popconfirm>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
};

export default TodoCard;
