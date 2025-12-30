import { useState, useEffect, useMemo, useRef } from 'react';
import { Layout, Card, Button, DatePicker, Space, Tag, Modal, Tooltip, message, Statistic, Row, Col, Form, Input, Select, InputNumber } from 'antd';
import { SyncOutlined, PlusOutlined, CheckCircleOutlined, ClockCircleOutlined, CameraOutlined } from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import html2canvas from 'html2canvas';
import { plannedScheduleService, PlannedSchedule } from '../../services/plannedSchedule.service';
import { planGenerationService } from '../../services/planGeneration.service';
import { timeLogService } from '../../services/timelog.service';
import { todoService } from '../../services/todo.service';
import './PlannedVsActual.css';

const { Option } = Select;

const { Header, Content } = Layout;

interface TimeLog {
  id: number;
  title: string;
  startTime: string;
  endTime?: string;
  duration?: number;
  tags?: string;
  plannedScheduleId?: number;
}

const PlannedVsActual = () => {
  const [selectedDate, setSelectedDate] = useState<Dayjs>(dayjs());
  const [plannedSchedules, setPlannedSchedules] = useState<PlannedSchedule[]>([]);
  const [timeLogs, setTimeLogs] = useState<TimeLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [todos, setTodos] = useState<any[]>([]);

  // Drag state
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartTime, setDragStartTime] = useState<Dayjs | null>(null);
  const [dragEndTime, setDragEndTime] = useState<Dayjs | null>(null);
  const [dragColumn, setDragColumn] = useState<'planned' | 'actual' | null>(null);
  const timelineBodyRef = useRef<HTMLDivElement>(null);

  // Create schedule modal
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<PlannedSchedule | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchData();
    fetchTodos();
  }, [selectedDate]);

  const fetchTodos = async () => {
    try {
      const data = await todoService.getTodos();
      // Filter active todos
      setTodos(data.filter((todo: any) => todo.status !== 'COMPLETED'));
    } catch (error) {
      console.error('Failed to fetch todos:', error);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const dateStr = selectedDate.format('YYYY-MM-DD');
      const startOfDay = selectedDate.startOf('day').toISOString();
      const endOfDay = selectedDate.endOf('day').toISOString();

      // Also fetch previous day to check for schedules that extend into current day
      const prevDayStart = selectedDate.clone().subtract(1, 'day').startOf('day').toISOString();
      const prevDayEnd = selectedDate.clone().subtract(1, 'day').endOf('day').toISOString();

      const [planned, prevDayPlanned, actual] = await Promise.all([
        plannedScheduleService.getPlannedSchedules({
          startDate: startOfDay,
          endDate: endOfDay,
        }),
        plannedScheduleService.getPlannedSchedules({
          startDate: prevDayStart,
          endDate: prevDayEnd,
        }),
        timeLogService.getTimeLogs(dateStr),
      ]);

      // Filter previous day schedules that extend into current day
      const extendingSchedules = prevDayPlanned.filter(schedule => {
        const endTime = dayjs(schedule.endTime);
        const prevDayEnd = selectedDate.clone().subtract(1, 'day').endOf('day');
        return endTime.isAfter(prevDayEnd);
      });

      // Combine current day schedules with extending schedules from previous day
      setPlannedSchedules([...planned, ...extendingSchedules]);
      setTimeLogs(actual);
    } catch (error) {
      message.error('获取数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePlan = async (clearExisting: boolean) => {
    setLoading(true);
    try {
      const dateStr = selectedDate.format('YYYY-MM-DD');
      await planGenerationService.generateDailyPlan(dateStr, clearExisting);
      message.success('规划生成成功');
      fetchData();
    } catch (error) {
      message.error('生成规划失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyToActual = async (id: number) => {
    try {
      await planGenerationService.copyPlanToActual(id);
      message.success('已复制到实际执行');
      fetchData();
    } catch (error) {
      message.error('操作失败');
    }
  };

  // Drag handlers
  const handleMouseDown = (e: React.MouseEvent, timestamp: Dayjs, column: 'planned' | 'actual') => {
    // Prevent dragging on existing items
    if ((e.target as HTMLElement).closest('.timeline-block-item')) {
      return;
    }

    setIsDragging(true);
    setDragStartTime(timestamp);
    setDragEndTime(timestamp);
    setDragColumn(column);
    e.preventDefault();
  };

  const handleMouseMove = (e: React.MouseEvent, timestamp: Dayjs) => {
    if (isDragging && dragStartTime && dragColumn) {
      setDragEndTime(timestamp);
    }
  };

  const handleMouseUp = () => {
    if (isDragging && dragStartTime && dragEndTime && dragColumn) {
      const start = dragStartTime.isBefore(dragEndTime) ? dragStartTime : dragEndTime;
      const end = dragStartTime.isBefore(dragEndTime) ? dragEndTime : dragStartTime;

      // Minimum 15 minutes
      if (end.diff(start, 'minute') >= 15) {
        openCreateModal(start, end.add(15, 'minute'), dragColumn);
      }
    }

    setIsDragging(false);
    setDragStartTime(null);
    setDragEndTime(null);
    setDragColumn(null);
  };

  const openCreateModal = (start: Dayjs, end: Dayjs, _column: 'planned' | 'actual') => {
    const duration = end.diff(start, 'minute');

    setEditingSchedule(null);
    form.setFieldsValue({
      title: '',
      startTime: start.format('HH:mm'),
      endTime: end.format('HH:mm'),
      duration,
      todoId: undefined,
      tags: '',
      color: '#1890ff',
    });

    setCreateModalVisible(true);
  };

  const handleEditSchedule = (schedule: PlannedSchedule) => {
    const startTime = dayjs(schedule.startTime);
    const endTime = dayjs(schedule.endTime);

    setEditingSchedule(schedule);
    form.setFieldsValue({
      title: schedule.title,
      description: schedule.description,
      startTime: startTime.format('HH:mm'),
      endTime: endTime.format('HH:mm'),
      duration: schedule.duration,
      todoId: schedule.todoId,
      tags: schedule.tags,
      color: schedule.color || '#1890ff',
    });

    setCreateModalVisible(true);
  };

  const handleDeleteSchedule = async (id: number) => {
    try {
      await plannedScheduleService.deletePlannedSchedule(id);
      message.success('日程删除成功');
      fetchData();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleCreateSchedule = async () => {
    try {
      const values = await form.validateFields();
      const startTime = selectedDate
        .clone()
        .hour(parseInt(values.startTime.split(':')[0]))
        .minute(parseInt(values.startTime.split(':')[1]))
        .second(0);
      const endTime = selectedDate
        .clone()
        .hour(parseInt(values.endTime.split(':')[0]))
        .minute(parseInt(values.endTime.split(':')[1]))
        .second(0);

      if (editingSchedule) {
        // Update existing schedule
        await plannedScheduleService.updatePlannedSchedule(editingSchedule.id, {
          title: values.title,
          description: values.description,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
          duration: values.duration,
          tags: values.tags,
          color: values.color,
        });
        message.success('日程更新成功');
      } else {
        // Create new schedule
        await plannedScheduleService.createPlannedSchedule({
          title: values.title,
          description: values.description,
          startTime: startTime.toISOString(),
          endTime: endTime.toISOString(),
          duration: values.duration,
          tags: values.tags,
          color: values.color,
          todoId: values.todoId,
          source: 'MANUAL',
        });
        message.success('日程创建成功');
      }

      setCreateModalVisible(false);
      setEditingSchedule(null);
      form.resetFields();
      fetchData();
    } catch (error) {
      message.error(editingSchedule ? '更新失败' : '创建失败');
    }
  };

  // Export as wallpaper
  const exportAsWallpaper = async () => {
    const hideLoading = message.loading('正在生成壁纸...', 0);

    try {
      // Create a temporary container for the wallpaper
      const container = document.createElement('div');
      container.style.position = 'fixed';
      container.style.left = '-9999px';
      container.style.top = '0';
      container.style.width = '1080px';
      container.style.height = '1920px';
      container.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
      container.style.padding = '40px';
      container.style.boxSizing = 'border-box';
      container.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial';

      // Header section
      const header = document.createElement('div');
      header.style.color = 'white';
      header.style.marginBottom = '30px';
      header.innerHTML = `
        <div style="font-size: 48px; font-weight: bold; margin-bottom: 10px;">${selectedDate.format('MM月DD日')}</div>
        <div style="font-size: 28px; opacity: 0.9;">${selectedDate.format('YYYY年')} · ${['周日', '周一', '周二', '周三', '周四', '周五', '周六'][selectedDate.day()]}</div>
        <div style="font-size: 24px; opacity: 0.8; margin-top: 20px;">今日规划</div>
      `;
      container.appendChild(header);

      // Timeline section
      const timeline = document.createElement('div');
      timeline.style.background = 'rgba(255, 255, 255, 0.95)';
      timeline.style.borderRadius = '20px';
      timeline.style.padding = '30px';
      timeline.style.height = '1600px';
      timeline.style.overflow = 'hidden';

      // Only show schedules with time slots
      const scheduledBlocks = timelineBlocks.filter(block => block.planned.length > 0);

      if (scheduledBlocks.length === 0) {
        timeline.innerHTML = '<div style="text-align: center; color: #999; font-size: 24px; padding-top: 100px;">暂无规划日程</div>';
      } else {
        let timelineHTML = '';
        scheduledBlocks.forEach(block => {
          block.planned.forEach(schedule => {
            const startTime = dayjs(schedule.startTime);
            const endTime = dayjs(schedule.endTime);
            const effectiveStart = startTime.isBefore(selectedDate.startOf('day')) ? selectedDate.startOf('day') : startTime;
            const effectiveEnd = endTime.isAfter(selectedDate.endOf('day')) ? selectedDate.endOf('day') : endTime;

            timelineHTML += `
              <div style="display: flex; align-items: center; margin-bottom: 20px; padding: 15px; background: ${schedule.color || '#1890ff'}15; border-radius: 12px; border-left: 4px solid ${schedule.color || '#1890ff'};">
                <div style="min-width: 120px; font-size: 20px; color: #666; font-weight: 500;">
                  ${effectiveStart.format('HH:mm')} - ${effectiveEnd.format('HH:mm')}
                </div>
                <div style="flex: 1; padding-left: 20px;">
                  <div style="font-size: 24px; font-weight: 600; color: #333; margin-bottom: 5px;">${schedule.title}</div>
                  ${schedule.description ? `<div style="font-size: 18px; color: #999;">${schedule.description}</div>` : ''}
                </div>
                <div style="min-width: 80px; text-align: right; font-size: 18px; color: #999;">
                  ${schedule.duration}分钟
                </div>
              </div>
            `;
          });
        });
        timeline.innerHTML = timelineHTML;
      }

      container.appendChild(timeline);
      document.body.appendChild(container);

      // Generate image
      const canvas = await html2canvas(container, {
        scale: 2,
        backgroundColor: null,
        logging: false,
        width: 1080,
        height: 1920,
      });

      // Remove temporary container
      document.body.removeChild(container);

      // Download image
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `日程壁纸-${selectedDate.format('YYYY-MM-DD')}.png`;
          link.click();
          URL.revokeObjectURL(url);
          hideLoading();
          message.success('壁纸已生成并下载');
        }
      });
    } catch (error) {
      hideLoading();
      message.error('生成壁纸失败');
      console.error('Export error:', error);
    }
  };

  // Statistics
  const stats = useMemo(() => {
    const totalPlanned = plannedSchedules.reduce((sum, s) => sum + s.duration, 0);
    const totalActual = timeLogs
      .filter((log) => log.duration)
      .reduce((sum, log) => sum + (log.duration || 0) / 60, 0);
    const completed = plannedSchedules.filter((s) => s.isCompleted).length;
    const completionRate =
      plannedSchedules.length > 0 ? Math.round((completed / plannedSchedules.length) * 100) : 0;

    return {
      totalPlanned,
      totalActual,
      completed,
      total: plannedSchedules.length,
      completionRate,
      variance: totalActual - totalPlanned,
    };
  }, [plannedSchedules, timeLogs]);

  // Generate timeline blocks (15-minute intervals)
  const timelineBlocks = useMemo(() => {
    const blocks: Array<{
      hour: number;
      minute: number;
      timestamp: Dayjs;
      planned: Array<PlannedSchedule & { blockHeight: number }>;
      actual: Array<TimeLog & { blockHeight: number }>;
    }> = [];

    // Day boundaries
    const startOfDay = selectedDate.clone().startOf('day');
    const endOfDay = selectedDate.clone().endOf('day');

    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += 15) {
        const blockStart = selectedDate.clone().hour(hour).minute(minute).second(0);

        // Only include schedules that START in this block
        const plannedInBlock = plannedSchedules
          .filter((schedule) => {
            const scheduleStart = dayjs(schedule.startTime);
            const scheduleEnd = dayjs(schedule.endTime);

            // For schedules from previous day that extend into current day
            if (scheduleStart.isBefore(startOfDay) && scheduleEnd.isAfter(startOfDay)) {
              // Only show at 00:00 block
              return hour === 0 && minute === 0;
            }

            // For schedules starting on current day
            return (
              scheduleStart.hour() === hour &&
              Math.floor(scheduleStart.minute() / 15) * 15 === minute
            );
          })
          .map((schedule) => {
            const scheduleStart = dayjs(schedule.startTime);
            const scheduleEnd = dayjs(schedule.endTime);

            // Determine effective start and end times for current day
            const effectiveStart = scheduleStart.isBefore(startOfDay) ? startOfDay : scheduleStart;
            const effectiveEnd = scheduleEnd.isAfter(endOfDay) ? endOfDay : scheduleEnd;

            const durationInMinutes = effectiveEnd.diff(effectiveStart, 'minute');
            const blockHeight = Math.ceil(durationInMinutes / 15); // Number of 15-min blocks
            return { ...schedule, blockHeight };
          });

        const actualInBlock = timeLogs
          .filter((log) => {
            if (!log.endTime) return false;
            const logStart = dayjs(log.startTime);
            const logEnd = dayjs(log.endTime);

            // For logs from previous day that extend into current day
            if (logStart.isBefore(startOfDay) && logEnd.isAfter(startOfDay)) {
              // Only show at 00:00 block
              return hour === 0 && minute === 0;
            }

            // For logs starting on current day
            return (
              logStart.hour() === hour &&
              Math.floor(logStart.minute() / 15) * 15 === minute
            );
          })
          .map((log) => {
            const logStart = dayjs(log.startTime);
            const logEnd = dayjs(log.endTime!);

            // Determine effective start and end times for current day
            const effectiveStart = logStart.isBefore(startOfDay) ? startOfDay : logStart;
            const effectiveEnd = logEnd.isAfter(endOfDay) ? endOfDay : logEnd;

            const durationInMinutes = effectiveEnd.diff(effectiveStart, 'minute');
            const blockHeight = Math.ceil(durationInMinutes / 15);
            return { ...log, blockHeight };
          });

        blocks.push({
          hour,
          minute,
          timestamp: blockStart,
          planned: plannedInBlock,
          actual: actualInBlock,
        });
      }
    }

    return blocks;
  }, [plannedSchedules, timeLogs, selectedDate]);

  const renderScheduleBlock = (
    item: (PlannedSchedule | TimeLog) & { blockHeight: number },
    type: 'planned' | 'actual'
  ) => {
    const isPlanned = type === 'planned';
    const schedule = item as PlannedSchedule & { blockHeight: number };
    const log = item as TimeLog & { blockHeight: number };

    const startTime = dayjs(item.startTime);
    const endTime = dayjs(isPlanned ? schedule.endTime : log.endTime);
    const duration = isPlanned ? schedule.duration : (log.duration || 0) / 60;
    const blockHeight = item.blockHeight;

    const handleClick = (e: React.MouseEvent) => {
      e.stopPropagation();

      if (isPlanned) {
        // Show menu for planned schedules
        Modal.confirm({
          title: schedule.title,
          content: (
            <div>
              <div>时间：{startTime.format('HH:mm')} - {endTime.format('HH:mm')}</div>
              <div>时长：{duration} 分钟</div>
              <div>来源：{schedule.source}</div>
              {schedule.description && <div>描述：{schedule.description}</div>}
            </div>
          ),
          okText: '编辑',
          cancelText: '取消',
          onOk: () => handleEditSchedule(schedule),
          okButtonProps: { type: 'primary' },
          footer: (_, { OkBtn, CancelBtn }) => (
            <>
              <Button
                danger
                onClick={() => {
                  Modal.destroyAll();
                  Modal.confirm({
                    title: '确认删除',
                    content: `确定要删除「${schedule.title}」吗？`,
                    okText: '删除',
                    okType: 'danger',
                    cancelText: '取消',
                    onOk: () => handleDeleteSchedule(schedule.id),
                  });
                }}
              >
                删除
              </Button>
              {!schedule.isCompleted && (
                <Button
                  type="default"
                  onClick={() => {
                    Modal.destroyAll();
                    handleCopyToActual(schedule.id);
                  }}
                >
                  复制到实际
                </Button>
              )}
              <CancelBtn />
              <OkBtn />
            </>
          ),
        });
      }
    };

    return (
      <Tooltip
        key={item.id}
        title={
          <div>
            <div>
              <strong>{item.title}</strong>
            </div>
            <div>
              {startTime.format('HH:mm')} - {endTime.format('HH:mm')}
            </div>
            <div>{duration} 分钟</div>
            {isPlanned && schedule.source && <div>来源: {schedule.source}</div>}
            {isPlanned && schedule.isCompleted && <div>✓ 已完成</div>}
          </div>
        }
      >
        <div
          className={`timeline-block-item ${type} ${isPlanned && schedule.isCompleted ? 'completed' : ''}`}
          style={{
            background: isPlanned ? schedule.color || '#1890ff' : '#52c41a',
            height: `${blockHeight * 15}px`, // 15px per block
            minHeight: '15px',
          }}
          onClick={handleClick}
        >
          <span className="block-title">{item.title}</span>
        </div>
      </Tooltip>
    );
  };

  return (
    <Layout className="planned-vs-actual-layout">
      <Header className="planned-vs-actual-header">
        <Space>
          <h2>规划 vs 实际</h2>
          <DatePicker value={selectedDate} onChange={(date) => date && setSelectedDate(date)} />
        </Space>
        <Space>
          <Button
            type="default"
            icon={<SyncOutlined />}
            onClick={() => handleGeneratePlan(false)}
            loading={loading}
          >
            生成规划
          </Button>
          <Button
            type="primary"
            icon={<SyncOutlined />}
            onClick={() => handleGeneratePlan(true)}
            loading={loading}
          >
            重新生成
          </Button>
          <Button
            type="default"
            icon={<CameraOutlined />}
            onClick={exportAsWallpaper}
            disabled={plannedSchedules.length === 0}
          >
            生成壁纸
          </Button>
        </Space>
      </Header>

      <Content className="planned-vs-actual-content">
        {/* Statistics */}
        <Card style={{ marginBottom: 16 }}>
          <Row gutter={16}>
            <Col span={4}>
              <Statistic title="规划时长" value={stats.totalPlanned} suffix="分钟" />
            </Col>
            <Col span={4}>
              <Statistic
                title="实际时长"
                value={stats.totalActual.toFixed(0)}
                suffix="分钟"
              />
            </Col>
            <Col span={4}>
              <Statistic
                title="完成率"
                value={stats.completionRate}
                suffix="%"
                prefix={<CheckCircleOutlined />}
              />
            </Col>
            <Col span={4}>
              <Statistic
                title="已完成"
                value={`${stats.completed}/${stats.total}`}
              />
            </Col>
            <Col span={4}>
              <Statistic
                title="时间差异"
                value={Math.abs(stats.variance).toFixed(0)}
                suffix="分钟"
                prefix={stats.variance >= 0 ? '+' : '-'}
                valueStyle={{ color: stats.variance >= 0 ? '#cf1322' : '#3f8600' }}
              />
            </Col>
          </Row>
        </Card>

        {/* Dual Timeline View */}
        <Card>
          <div className="timeline-container">
            <div className="timeline-header">
              <div className="timeline-time-column">时间</div>
              <div className="timeline-planned-column">
                <Tag color="blue">规划日程</Tag>
              </div>
              <div className="timeline-actual-column">
                <Tag color="green">实际执行</Tag>
              </div>
            </div>

            <div
              className="timeline-body"
              ref={timelineBodyRef}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            >
              {timelineBlocks.map((block, index) => {
                const isInDragRange =
                  isDragging &&
                  dragStartTime &&
                  dragEndTime &&
                  ((block.timestamp.valueOf() >= dragStartTime.valueOf() &&
                    block.timestamp.valueOf() < dragEndTime.add(15, 'minute').valueOf()) ||
                    (block.timestamp.valueOf() >= dragEndTime.valueOf() &&
                      block.timestamp.valueOf() < dragStartTime.add(15, 'minute').valueOf()));

                return (
                  <div key={index} className="timeline-row">
                    <div className="timeline-time-column">
                      {block.minute === 0 && (
                        <span className="time-label">
                          {String(block.hour).padStart(2, '0')}:00
                        </span>
                      )}
                    </div>
                    <div
                      className={`timeline-planned-column ${
                        isInDragRange && dragColumn === 'planned' ? 'drag-highlight' : ''
                      }`}
                      onMouseDown={(e) => handleMouseDown(e, block.timestamp, 'planned')}
                      onMouseMove={(e) => handleMouseMove(e, block.timestamp)}
                    >
                      {block.planned.map((item) => renderScheduleBlock(item, 'planned'))}
                    </div>
                    <div
                      className={`timeline-actual-column ${
                        isInDragRange && dragColumn === 'actual' ? 'drag-highlight' : ''
                      }`}
                      onMouseDown={(e) => handleMouseDown(e, block.timestamp, 'actual')}
                      onMouseMove={(e) => handleMouseMove(e, block.timestamp)}
                    >
                      {block.actual.map((item) => renderScheduleBlock(item, 'actual'))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      </Content>

      {/* Create Schedule Modal */}
      <Modal
        title="创建日程"
        open={createModalVisible}
        onOk={handleCreateSchedule}
        onCancel={() => {
          setCreateModalVisible(false);
          form.resetFields();
        }}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="title"
            label="日程名称"
            rules={[{ required: true, message: '请输入日程名称' }]}
          >
            <Input placeholder="例如：团队会议" />
          </Form.Item>

          <Form.Item name="todoId" label="关联待办">
            <Select placeholder="选择待办事项（可选）" allowClear>
              {todos.map((todo) => (
                <Option key={todo.id} value={todo.id}>
                  {todo.title}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                name="startTime"
                label="开始时间"
                rules={[{ required: true, message: '请输入开始时间' }]}
              >
                <Input placeholder="HH:mm" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="endTime"
                label="结束时间"
                rules={[{ required: true, message: '请输入结束时间' }]}
              >
                <Input placeholder="HH:mm" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="duration"
                label="时长（分钟）"
                rules={[{ required: true, message: '请输入时长' }]}
              >
                <InputNumber min={15} max={1440} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="description" label="描述">
            <Input.TextArea rows={3} placeholder="日程描述（可选）" />
          </Form.Item>

          <Form.Item name="tags" label="标签">
            <Input placeholder="用逗号分隔，例如：会议,重要" />
          </Form.Item>

          <Form.Item name="color" label="颜色">
            <Select placeholder="选择颜色">
              {[
                { value: '#1890ff', label: '蓝色' },
                { value: '#52c41a', label: '绿色' },
                { value: '#fa8c16', label: '橙色' },
                { value: '#eb2f96', label: '粉色' },
                { value: '#722ed1', label: '紫色' },
                { value: '#13c2c2', label: '青色' },
                { value: '#faad14', label: '黄色' },
              ].map((color) => (
                <Option key={color.value} value={color.value}>
                  <Space>
                    <div
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: 4,
                        background: color.value,
                      }}
                    />
                    {color.label}
                  </Space>
                </Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </Layout>
  );
};

export default PlannedVsActual;
