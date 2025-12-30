import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, Row, Col, Button, Input, Tag, DatePicker, TimePicker, Space, message, Empty, Popconfirm } from 'antd';
import { PlayCircleOutlined, PauseCircleOutlined, PlusOutlined, TagOutlined, DownloadOutlined, DeleteOutlined } from '@ant-design/icons';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { timeLogService } from '../../services/timelog.service';
import dayjs from 'dayjs';
import './TimeTracking.css';

const { TextArea } = Input;
const { RangePicker } = TimePicker;

interface TimeLog {
  id: number;
  title: string;
  startTime: string;
  endTime: string | null;
  duration: number | null;
  note: string | null;
  tags?: string;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658', '#FF6B9D'];

const TimeTracking: React.FC = () => {
  const [isTracking, setIsTracking] = useState(false);
  const [currentTitle, setCurrentTitle] = useState('');
  const [currentTags, setCurrentTags] = useState('');
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [currentLogId, setCurrentLogId] = useState<number | null>(null);
  const [timeLogs, setTimeLogs] = useState<TimeLog[]>([]);
  const [selectedDate, setSelectedDate] = useState<any>(dayjs());
  const [loading, setLoading] = useState(false);

  // Manual entry states
  const [manualTitle, setManualTitle] = useState('');
  const [manualDate, setManualDate] = useState<any>(dayjs());
  const [manualTimeRange, setManualTimeRange] = useState<any>(null);
  const [manualTags, setManualTags] = useState('');
  const [manualNote, setManualNote] = useState('');

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTracking && startTime) {
      interval = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - startTime.getTime()) / 1000));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTracking, startTime]);

  // Fetch time logs when date changes
  const fetchTimeLogs = useCallback(async () => {
    setLoading(true);
    try {
      const dateStr = selectedDate.format('YYYY-MM-DD');
      const logs = await timeLogService.getTimeLogs(dateStr);
      setTimeLogs(logs);
    } catch (error) {
      message.error('获取记录失败');
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchTimeLogs();
  }, [fetchTimeLogs]);

  // Format elapsed time to HH:MM:SS
  const formatElapsedTime = (seconds: number): string => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleStartTracking = async () => {
    try {
      const now = new Date();
      const log = await timeLogService.createTimeLog({
        title: currentTitle.trim() || '',
        startTime: now.toISOString(),
        note: currentTags || null,
      });

      setCurrentLogId(log.id);
      setIsTracking(true);
      setStartTime(now);
      setElapsedTime(0);
      message.success('开始记录时间');
    } catch (error) {
      message.error('开始记录失败');
    }
  };

  const handleStopTracking = async () => {
    if (!startTime || !currentLogId) return;

    // 验证：必须填写标题
    if (!currentTitle.trim()) {
      // 未填写：删除记录
      try {
        await timeLogService.deleteTimeLog(currentLogId);
        setIsTracking(false);
        setStartTime(null);
        setElapsedTime(0);
        setCurrentLogId(null);
        message.warning('未填写活动名称，记录已取消');
        fetchTimeLogs();
      } catch (error) {
        message.error('操作失败');
      }
      return;
    }

    // 已填写：更新并停止
    try {
      // 1. 先更新 title 和 tags
      await timeLogService.updateTimeLog(currentLogId, {
        title: currentTitle.trim(),
        tags: currentTags || undefined,
      });

      // 2. 再停止计时
      await timeLogService.stopTimeLog(currentLogId);

      // 3. 清空状态
      setIsTracking(false);
      setStartTime(null);
      setElapsedTime(0);
      setCurrentTitle('');
      setCurrentTags('');
      setCurrentLogId(null);
      message.success('时间记录已保存');
      fetchTimeLogs();
    } catch (error) {
      message.error('保存失败');
    }
  };

  const handleManualEntry = async () => {
    if (!manualTitle.trim()) {
      message.warning('请输入活动名称');
      return;
    }
    if (!manualTimeRange || !manualTimeRange[0] || !manualTimeRange[1]) {
      message.warning('请选择时间范围');
      return;
    }

    try {
      const startDateTime = manualDate.clone()
        .hour(manualTimeRange[0].hour())
        .minute(manualTimeRange[0].minute())
        .second(0);

      const endDateTime = manualDate.clone()
        .hour(manualTimeRange[1].hour())
        .minute(manualTimeRange[1].minute())
        .second(0);

      const duration = endDateTime.diff(startDateTime, 'second');

      await timeLogService.createTimeLog({
        title: manualTitle,
        startTime: startDateTime.toISOString(),
        endTime: endDateTime.toISOString(),
        duration,
        note: `${manualTags ? `标签: ${manualTags}\n` : ''}${manualNote || ''}`.trim() || null,
      });

      setManualTitle('');
      setManualDate(dayjs());
      setManualTimeRange(null);
      setManualTags('');
      setManualNote('');
      message.success('时间记录已添加');
      fetchTimeLogs();
    } catch (error) {
      message.error('添加失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await timeLogService.deleteTimeLog(id);
      message.success('删除成功');
      fetchTimeLogs();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleExportCSV = () => {
    if (timeLogs.length === 0) {
      message.warning('暂无数据导出');
      return;
    }

    const headers = ['标题', '开始时间', '结束时间', '时长(分钟)', '备注'];
    const rows = timeLogs.map((log) => [
      log.title,
      dayjs(log.startTime).format('YYYY-MM-DD HH:mm:ss'),
      log.endTime ? dayjs(log.endTime).format('YYYY-MM-DD HH:mm:ss') : '进行中',
      log.duration ? Math.floor(log.duration / 60).toString() : '0',
      log.note || '',
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
    ].join('\n');

    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `时间记录_${selectedDate.format('YYYY-MM-DD')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    message.success('导出成功');
  };

  const formatDuration = (seconds: number | null): string => {
    if (!seconds) return '0分钟';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}小时${minutes}分钟`;
    }
    return `${minutes}分钟`;
  };

  // Calculate pie chart data based on tags
  const pieChartData = useMemo(() => {
    const tagDurations: { [key: string]: number } = {};

    timeLogs.forEach((log) => {
      if (log.tags && log.duration) {
        const tags = log.tags.split(' ').filter(Boolean);
        const durationPerTag = log.duration / tags.length;

        tags.forEach((tag: string) => {
          tagDurations[tag] = (tagDurations[tag] || 0) + durationPerTag;
        });
      } else if (log.duration) {
        tagDurations['未分类'] = (tagDurations['未分类'] || 0) + log.duration;
      }
    });

    return Object.entries(tagDurations).map(([name, value]) => ({
      name,
      value: Math.floor(value / 60), // Convert to minutes
      hours: (value / 3600).toFixed(1),
    }));
  }, [timeLogs]);

  // Generate minute-level timeline blocks (0:00 - 23:59)
  const timelineBlocks = useMemo(() => {
    const blocks: Array<{
      hour: number;
      minute: number;
      timestamp: dayjs.Dayjs;
      logs: Array<TimeLog & { position: number; width: number }>;
    }> = [];

    // Create a block for every 15 minutes (96 blocks per day)
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += 15) {
        const blockStart = selectedDate.clone().hour(hour).minute(minute).second(0);
        const blockEnd = blockStart.clone().add(15, 'minute');

        const logsInBlock = timeLogs
          .filter((log) => {
            if (!log.endTime) return false;
            const logStart = dayjs(log.startTime);
            const logEnd = dayjs(log.endTime);
            // Check if log overlaps with this time block
            return logStart.isBefore(blockEnd) && logEnd.isAfter(blockStart);
          })
          .map((log) => {
            const logStart = dayjs(log.startTime);
            const logEnd = dayjs(log.endTime);

            // Calculate position and width within the 15-minute block
            const blockDuration = 15 * 60 * 1000; // 15 minutes in ms
            const actualStart = logStart.isBefore(blockStart) ? blockStart : logStart;
            const actualEnd = logEnd.isAfter(blockEnd) ? blockEnd : logEnd;

            const position = ((actualStart.valueOf() - blockStart.valueOf()) / blockDuration) * 100;
            const width = ((actualEnd.valueOf() - actualStart.valueOf()) / blockDuration) * 100;

            return { ...log, position, width };
          });

        blocks.push({ hour, minute, timestamp: blockStart, logs: logsInBlock });
      }
    }

    return blocks;
  }, [timeLogs, selectedDate]);

  return (
    <div style={{ padding: '24px' }}>
      <Row justify="space-between" align="middle" style={{ marginBottom: '24px' }}>
        <Col>
          <h1 style={{ margin: 0 }}>时间追踪</h1>
        </Col>
        <Col>
          <Space>
            <DatePicker
              value={selectedDate}
              onChange={(date) => date && setSelectedDate(date)}
              placeholder="选择日期"
              allowClear={false}
            />
            <Button
              icon={<DownloadOutlined />}
              onClick={handleExportCSV}
              disabled={timeLogs.length === 0}
            >
              导出CSV
            </Button>
          </Space>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginTop: '24px' }}>
        {/* Current Tracking Timer */}
        <Col span={12}>
          <Card title="当前追踪" className="timer-card">
            <div className="timer-display">
              <div className="timer-time">{formatElapsedTime(elapsedTime)}</div>
              {isTracking && <Tag color="green">进行中</Tag>}
            </div>

            <Space direction="vertical" style={{ width: '100%', marginTop: 16 }}>
              <Input
                placeholder={isTracking ? "停止后请填写活动名称" : "活动名称"}
                value={currentTitle}
                onChange={(e) => setCurrentTitle(e.target.value)}
                disabled={false}
              />
              <Input
                placeholder="标签 (用空格分隔)"
                value={currentTags}
                onChange={(e) => setCurrentTags(e.target.value)}
                prefix={<TagOutlined />}
                disabled={false}
              />
              {!isTracking ? (
                <Button
                  type="primary"
                  icon={<PlayCircleOutlined />}
                  onClick={handleStartTracking}
                  size="large"
                  block
                >
                  开始
                </Button>
              ) : (
                <Button
                  danger
                  icon={<PauseCircleOutlined />}
                  onClick={handleStopTracking}
                  size="large"
                  block
                >
                  停止
                </Button>
              )}
            </Space>
          </Card>
        </Col>

        {/* Manual Time Entry */}
        <Col span={12}>
          <Card title="手动添加" className="manual-entry-card">
            <Space direction="vertical" style={{ width: '100%' }}>
              <Input
                placeholder="活动名称"
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
              />
              <DatePicker
                value={manualDate}
                onChange={setManualDate}
                placeholder="选择日期"
                style={{ width: '100%' }}
              />
              <RangePicker
                value={manualTimeRange}
                onChange={setManualTimeRange}
                format="HH:mm"
                placeholder={['开始时间', '结束时间']}
                style={{ width: '100%' }}
              />
              <Input
                placeholder="标签 (用空格分隔)"
                value={manualTags}
                onChange={(e) => setManualTags(e.target.value)}
                prefix={<TagOutlined />}
              />
              <TextArea
                placeholder="备注"
                value={manualNote}
                onChange={(e) => setManualNote(e.target.value)}
                rows={2}
              />
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleManualEntry}
                block
              >
                添加记录
              </Button>
            </Space>
          </Card>
        </Col>
      </Row>

      {/* Time Logs List */}
      <Row gutter={16} style={{ marginTop: '24px' }}>
        <Col span={24}>
          <Card title={`${selectedDate.format('YYYY年MM月DD日')} 记录`}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>加载中...</div>
            ) : timeLogs.length === 0 ? (
              <Empty description="暂无记录" />
            ) : (
              <div className="time-logs-list">
                {timeLogs.map((log) => (
                  <div key={log.id} className="time-log-item">
                    <div className="time-log-header">
                      <span className="time-log-title">{log.title}</span>
                      <Space>
                        <span className="time-log-duration">{formatDuration(log.duration)}</span>
                        <Popconfirm
                          title="确定删除这条记录吗？"
                          onConfirm={() => handleDelete(log.id)}
                          okText="确定"
                          cancelText="取消"
                        >
                          <Button
                            type="text"
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                          />
                        </Popconfirm>
                      </Space>
                    </div>
                    <div className="time-log-meta">
                      <span className="time-log-time">
                        {dayjs(log.startTime).format('HH:mm')} - {log.endTime ? dayjs(log.endTime).format('HH:mm') : '进行中'}
                      </span>
                    </div>
                    {log.note && <div className="time-log-note">{log.note}</div>}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* Visualizations */}
      {timeLogs.length > 0 && (
        <>
          {/* Vertical Minute-Level Timeline */}
          <Row gutter={16} style={{ marginTop: '24px' }}>
            <Col span={24}>
              <Card title="24小时时间轴（分钟级）">
                <div className="timeline-vertical-container">
                  <div className="timeline-vertical-time-labels">
                    {Array.from({ length: 24 }, (_, hour) => (
                      <div key={hour} className="timeline-vertical-hour-label">
                        {hour.toString().padStart(2, '0')}:00
                      </div>
                    ))}
                  </div>
                  <div className="timeline-vertical-content">
                    {timelineBlocks.map((block) => (
                      <div
                        key={`${block.hour}-${block.minute}`}
                        className={`timeline-vertical-block ${block.minute === 0 ? 'hour-mark' : ''}`}
                      >
                        <div className="timeline-vertical-time">
                          {block.minute === 0 && (
                            <span className="hour-indicator">
                              {block.hour.toString().padStart(2, '0')}:00
                            </span>
                          )}
                        </div>
                        <div className="timeline-vertical-bar-container">
                          <div className={`timeline-vertical-bar ${block.logs.length > 0 ? 'active' : ''}`}>
                            {block.logs.map((log, idx) => (
                              <div
                                key={idx}
                                className="timeline-vertical-log"
                                style={{
                                  left: `${log.position}%`,
                                  width: `${log.width}%`,
                                }}
                                title={`${log.title} (${dayjs(log.startTime).format('HH:mm')} - ${dayjs(log.endTime).format('HH:mm')})`}
                              >
                                <span className="timeline-vertical-log-title">{log.title}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            </Col>
          </Row>

          {/* Pie Chart */}
          <Row gutter={16} style={{ marginTop: '24px' }}>
            <Col span={24}>
              <Card title="标签时间分布">
                {pieChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={400}>
                    <PieChart>
                      <Pie
                        data={pieChartData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={(entry: any) => `${entry.name}: ${entry.hours}h`}
                        outerRadius={120}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {pieChartData.map((_entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number | undefined) => value ? `${value}分钟` : '0分钟'} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <Empty description="暂无标签数据" />
                )}
              </Card>
            </Col>
          </Row>
        </>
      )}
    </div>
  );
};

export default TimeTracking;
