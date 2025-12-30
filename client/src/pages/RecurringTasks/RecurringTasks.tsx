import { useState, useEffect } from 'react';
import { Layout, Card, Button, Table, Tag, Space, Modal, Form, Input, InputNumber, Select, TimePicker, Switch, message, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, PoweroffOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { recurringTemplateService, RecurringTemplate, RecurrenceRule } from '../../services/recurringTemplate.service';
import './RecurringTasks.css';

const { Header, Content } = Layout;
const { Option } = Select;

const RecurringTasks = () => {
  const [templates, setTemplates] = useState<RecurringTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<RecurringTemplate | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const data = await recurringTemplateService.getRecurringTemplates();
      setTemplates(data);
    } catch (error) {
      message.error('获取定期任务失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingTemplate(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (template: RecurringTemplate) => {
    setEditingTemplate(template);
    const rule: RecurrenceRule = JSON.parse(template.recurrenceRule);
    form.setFieldsValue({
      title: template.title,
      description: template.description,
      duration: template.duration,
      tags: template.tags,
      color: template.color,
      frequency: rule.frequency,
      preferredTime: dayjs(rule.preferredTime, 'HH:mm'),
      daysOfWeek: rule.daysOfWeek,
      daysOfMonth: rule.daysOfMonth,
      isActive: template.isActive,
    });
    setModalVisible(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await recurringTemplateService.deleteRecurringTemplate(id);
      message.success('删除成功');
      fetchTemplates();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleToggleStatus = async (template: RecurringTemplate) => {
    try {
      await recurringTemplateService.toggleRecurringTemplateStatus(template.id);
      message.success(template.isActive ? '已禁用' : '已启用');
      fetchTemplates();
    } catch (error) {
      message.error('操作失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const recurrenceRule: RecurrenceRule = {
        frequency: values.frequency,
        preferredTime: values.preferredTime.format('HH:mm'),
        ...(values.daysOfWeek && { daysOfWeek: values.daysOfWeek }),
        ...(values.daysOfMonth && { daysOfMonth: values.daysOfMonth }),
      };

      const data = {
        title: values.title,
        description: values.description,
        duration: values.duration,
        tags: values.tags,
        color: values.color,
        recurrenceRule: JSON.stringify(recurrenceRule),
        isActive: values.isActive !== undefined ? values.isActive : true,
      };

      if (editingTemplate) {
        await recurringTemplateService.updateRecurringTemplate(editingTemplate.id, data);
        message.success('更新成功');
      } else {
        await recurringTemplateService.createRecurringTemplate(data);
        message.success('创建成功');
      }

      setModalVisible(false);
      fetchTemplates();
    } catch (error) {
      message.error('操作失败');
    }
  };

  const columns = [
    {
      title: '名称',
      dataIndex: 'title',
      key: 'title',
      render: (text: string, record: RecurringTemplate) => (
        <Space>
          {record.color && (
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                background: record.color,
              }}
            />
          )}
          <span>{text}</span>
        </Space>
      ),
    },
    {
      title: '时长',
      dataIndex: 'duration',
      key: 'duration',
      render: (duration: number) => `${duration} 分钟`,
    },
    {
      title: '重复规则',
      dataIndex: 'recurrenceRule',
      key: 'recurrenceRule',
      render: (ruleJson: string) => {
        const rule: RecurrenceRule = JSON.parse(ruleJson);
        const frequencyText = {
          DAILY: '每天',
          WEEKLY: '每周',
          MONTHLY: '每月',
          CUSTOM: '自定义',
        };
        return (
          <Space direction="vertical" size={0}>
            <Tag>{frequencyText[rule.frequency]}</Tag>
            <span style={{ fontSize: 12, color: '#666' }}>{rule.preferredTime}</span>
          </Space>
        );
      },
    },
    {
      title: '标签',
      dataIndex: 'tags',
      key: 'tags',
      render: (tags?: string) =>
        tags
          ?.split(',')
          .map((tag) => tag.trim())
          .map((tag) => <Tag key={tag}>{tag}</Tag>),
    },
    {
      title: '状态',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (isActive: boolean) => (
        <Tag color={isActive ? 'green' : 'default'}>{isActive ? '启用' : '禁用'}</Tag>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: RecurringTemplate) => (
        <Space>
          <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Button
            type="link"
            icon={<PoweroffOutlined />}
            onClick={() => handleToggleStatus(record)}
          >
            {record.isActive ? '禁用' : '启用'}
          </Button>
          <Popconfirm title="确定删除吗？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const frequencyOptions = [
    { value: 'DAILY', label: '每天' },
    { value: 'WEEKLY', label: '每周' },
    { value: 'MONTHLY', label: '每月' },
    { value: 'CUSTOM', label: '自定义' },
  ];

  const weekDayOptions = [
    { value: 0, label: '周日' },
    { value: 1, label: '周一' },
    { value: 2, label: '周二' },
    { value: 3, label: '周三' },
    { value: 4, label: '周四' },
    { value: 5, label: '周五' },
    { value: 6, label: '周六' },
  ];

  const colorOptions = [
    '#1890ff',
    '#52c41a',
    '#fa8c16',
    '#eb2f96',
    '#722ed1',
    '#13c2c2',
    '#faad14',
  ];

  const frequency = Form.useWatch('frequency', form);

  return (
    <Layout className="recurring-tasks-layout">
      <Header className="recurring-tasks-header">
        <h2>定期任务管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          新建定期任务
        </Button>
      </Header>
      <Content className="recurring-tasks-content">
        <Card>
          <Table
            columns={columns}
            dataSource={templates}
            rowKey="id"
            loading={loading}
            pagination={{ pageSize: 10 }}
          />
        </Card>
      </Content>

      <Modal
        title={editingTemplate ? '编辑定期任务' : '新建定期任务'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="title"
            label="任务名称"
            rules={[{ required: true, message: '请输入任务名称' }]}
          >
            <Input placeholder="例如：晨会" />
          </Form.Item>

          <Form.Item name="description" label="描述">
            <Input.TextArea rows={3} placeholder="任务描述（可选）" />
          </Form.Item>

          <Form.Item
            name="duration"
            label="时长（分钟）"
            rules={[{ required: true, message: '请输入时长' }]}
          >
            <InputNumber min={1} max={1440} style={{ width: '100%' }} placeholder="例如：30" />
          </Form.Item>

          <Form.Item
            name="frequency"
            label="重复频率"
            rules={[{ required: true, message: '请选择重复频率' }]}
          >
            <Select options={frequencyOptions} placeholder="选择重复频率" />
          </Form.Item>

          <Form.Item
            name="preferredTime"
            label="首选时间"
            rules={[{ required: true, message: '请选择时间' }]}
          >
            <TimePicker format="HH:mm" style={{ width: '100%' }} />
          </Form.Item>

          {(frequency === 'WEEKLY' || frequency === 'CUSTOM') && (
            <Form.Item name="daysOfWeek" label="星期">
              <Select mode="multiple" options={weekDayOptions} placeholder="选择星期" />
            </Form.Item>
          )}

          {frequency === 'MONTHLY' && (
            <Form.Item name="daysOfMonth" label="日期">
              <Select
                mode="multiple"
                placeholder="选择日期（1-31）"
              >
                {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                  <Option key={day} value={day}>
                    {day}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          )}

          <Form.Item name="tags" label="标签">
            <Input placeholder="用逗号分隔，例如：工作,会议" />
          </Form.Item>

          <Form.Item name="color" label="颜色">
            <Select placeholder="选择颜色">
              {colorOptions.map((color) => (
                <Option key={color} value={color}>
                  <Space>
                    <div
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: 4,
                        background: color,
                      }}
                    />
                    {color}
                  </Space>
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item name="isActive" label="状态" valuePropName="checked">
            <Switch checkedChildren="启用" unCheckedChildren="禁用" defaultChecked />
          </Form.Item>
        </Form>
      </Modal>
    </Layout>
  );
};

export default RecurringTasks;
