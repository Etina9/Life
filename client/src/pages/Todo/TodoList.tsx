import React, { useState, useEffect } from 'react';
import { List, Button, Modal, Form, Input, Select, DatePicker, Tag, Space, message } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { todoService } from '../../services/todo.service';
import { Todo } from '../../types';
import dayjs from 'dayjs';

const TodoList: React.FC = () => {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchTodos();
  }, []);

  const fetchTodos = async () => {
    setLoading(true);
    try {
      const data = await todoService.getTodos();
      setTodos(data);
    } catch (error) {
      message.error('获取待办事项失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    form.resetFields();
    setEditingTodo(null);
    setModalVisible(true);
  };

  const handleEdit = (todo: Todo) => {
    setEditingTodo(todo);
    form.setFieldsValue({
      ...todo,
      dueDate: todo.dueDate ? dayjs(todo.dueDate) : null,
    });
    setModalVisible(true);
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

  const handleSubmit = async (values: any) => {
    try {
      const todoData = {
        ...values,
        dueDate: values.dueDate ? values.dueDate.toISOString() : null,
      };

      if (editingTodo) {
        await todoService.updateTodo(editingTodo.id, todoData);
        message.success('更新成功');
      } else {
        await todoService.createTodo(todoData);
        message.success('创建成功');
      }

      setModalVisible(false);
      fetchTodos();
    } catch (error) {
      message.error(editingTodo ? '更新失败' : '创建失败');
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'red';
      case 'MEDIUM': return 'orange';
      case 'LOW': return 'green';
      default: return 'default';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'success';
      case 'IN_PROGRESS': return 'processing';
      case 'PENDING': return 'default';
      default: return 'default';
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <h1>待办事项</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新建待办
        </Button>
      </div>

      <List
        loading={loading}
        dataSource={todos}
        renderItem={(todo) => (
          <List.Item
            actions={[
              <Button
                type="link"
                icon={<EditOutlined />}
                onClick={() => handleEdit(todo)}
              >
                编辑
              </Button>,
              <Button
                type="link"
                danger
                icon={<DeleteOutlined />}
                onClick={() => handleDelete(todo.id)}
              >
                删除
              </Button>,
            ]}
          >
            <List.Item.Meta
              title={
                <Space>
                  <span>{todo.title}</span>
                  <Tag color={getPriorityColor(todo.priority)}>{todo.priority}</Tag>
                  <Tag color={getStatusColor(todo.status)}>{todo.status}</Tag>
                </Space>
              }
              description={
                <div>
                  <p>{todo.description}</p>
                  {todo.dueDate && <p>截止日期: {dayjs(todo.dueDate).format('YYYY-MM-DD')}</p>}
                </div>
              }
            />
          </List.Item>
        )}
      />

      <Modal
        title={editingTodo ? '编辑待办' : '新建待办'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={() => form.submit()}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item
            name="title"
            label="标题"
            rules={[{ required: true, message: '请输入标题' }]}
          >
            <Input placeholder="输入待办标题" />
          </Form.Item>

          <Form.Item name="description" label="描述">
            <Input.TextArea rows={4} placeholder="输入详细描述" />
          </Form.Item>

          <Form.Item
            name="priority"
            label="优先级"
            initialValue="MEDIUM"
          >
            <Select>
              <Select.Option value="LOW">低</Select.Option>
              <Select.Option value="MEDIUM">中</Select.Option>
              <Select.Option value="HIGH">高</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="status"
            label="状态"
            initialValue="PENDING"
          >
            <Select>
              <Select.Option value="PENDING">待办</Select.Option>
              <Select.Option value="IN_PROGRESS">进行中</Select.Option>
              <Select.Option value="COMPLETED">已完成</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item name="dueDate" label="截止日期">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default TodoList;
