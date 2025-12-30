import React, { useState, useEffect, useCallback } from 'react';
import {
  Layout,
  List,
  Card,
  Button,
  Input,
  Space,
  Tag,
  message,
  Empty,
  Select,
  Popconfirm,
  Row,
  Col,
} from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  StarFilled,
  StarOutlined,
  DeleteOutlined,
  EditOutlined,
  FileMarkdownOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { noteService, Note } from '../../services/note.service';
import dayjs from 'dayjs';
import './NoteList.css';

const { Content, Sider } = Layout;
const { Option } = Select;

const NoteList: React.FC = () => {
  const navigate = useNavigate();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(
    undefined
  );
  const [selectedTag, setSelectedTag] = useState<string | undefined>(undefined);
  const [allTags, setAllTags] = useState<string[]>([]);
  const [allCategories, setAllCategories] = useState<string[]>([]);

  // 加载笔记
  const loadNotes = useCallback(async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (searchText) params.search = searchText;
      if (selectedCategory) params.category = selectedCategory;
      if (selectedTag) params.tag = selectedTag;

      const data = await noteService.getNotes(params);
      setNotes(data);
    } catch (error) {
      message.error('加载笔记失败');
    } finally {
      setLoading(false);
    }
  }, [searchText, selectedCategory, selectedTag]);

  // 加载标签和分类
  const loadTagsAndCategories = useCallback(async () => {
    try {
      const [tagsData, categoriesData] = await Promise.all([
        noteService.getTags(),
        noteService.getCategories(),
      ]);
      setAllTags(tagsData);
      setAllCategories(categoriesData);
    } catch (error) {
      console.error('加载标签和分类失败', error);
    }
  }, []);

  useEffect(() => {
    loadNotes();
    loadTagsAndCategories();
  }, [loadNotes, loadTagsAndCategories]);

  // 删除笔记
  const handleDelete = async (id: number) => {
    try {
      await noteService.deleteNote(id);
      message.success('笔记已删除');
      loadNotes();
    } catch (error) {
      message.error('删除失败');
    }
  };

  // 切换收藏状态
  const handleToggleFavorite = async (note: Note) => {
    try {
      await noteService.updateNote(note.id, {
        isFavorite: !note.isFavorite,
      });
      loadNotes();
    } catch (error) {
      message.error('操作失败');
    }
  };

  // 创建新笔记
  const handleCreateNote = () => {
    navigate('/notes/new');
  };

  // 清除筛选
  const handleClearFilters = () => {
    setSearchText('');
    setSelectedCategory(undefined);
    setSelectedTag(undefined);
  };

  return (
    <Layout className="note-list-layout">
      <Sider width={250} theme="light" className="note-list-sider">
        <div className="sider-content">
          <Button
            type="primary"
            icon={<PlusOutlined />}
            size="large"
            block
            onClick={handleCreateNote}
            className="create-button"
          >
            新建笔记
          </Button>

          <div className="filter-section">
            <h3>分类</h3>
            <Select
              placeholder="所有分类"
              value={selectedCategory}
              onChange={setSelectedCategory}
              allowClear
              style={{ width: '100%' }}
            >
              {allCategories.map((cat) => (
                <Option key={cat} value={cat}>
                  {cat}
                </Option>
              ))}
            </Select>
          </div>

          <div className="filter-section">
            <h3>标签</h3>
            <div className="tag-list">
              {allTags.map((tag) => (
                <Tag
                  key={tag}
                  color={selectedTag === tag ? 'blue' : 'default'}
                  className="filter-tag"
                  onClick={() =>
                    setSelectedTag(selectedTag === tag ? undefined : tag)
                  }
                >
                  {tag}
                </Tag>
              ))}
            </div>
          </div>

          {(searchText || selectedCategory || selectedTag) && (
            <Button
              type="link"
              onClick={handleClearFilters}
              className="clear-filters"
            >
              清除筛选
            </Button>
          )}
        </div>
      </Sider>

      <Content className="note-list-content">
        <div className="search-bar">
          <Input
            placeholder="搜索笔记标题和内容..."
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            size="large"
            allowClear
          />
        </div>

        <List
          grid={{ gutter: 16, xs: 1, sm: 2, md: 2, lg: 3, xl: 3, xxl: 4 }}
          dataSource={notes}
          loading={loading}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="暂无笔记"
              >
                <Button type="primary" onClick={handleCreateNote}>
                  创建第一篇笔记
                </Button>
              </Empty>
            ),
          }}
          renderItem={(note) => (
            <List.Item>
              <Card
                hoverable
                className="note-card"
                onClick={() => navigate(`/notes/${note.id}`)}
                actions={[
                  <Button
                    type="text"
                    icon={
                      note.isFavorite ? (
                        <StarFilled style={{ color: '#faad14' }} />
                      ) : (
                        <StarOutlined />
                      )
                    }
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleFavorite(note);
                    }}
                  />,
                  <Button
                    type="text"
                    icon={<EditOutlined />}
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/notes/${note.id}`);
                    }}
                  />,
                  <Popconfirm
                    title="确定要删除这篇笔记吗？"
                    onConfirm={(e) => {
                      e?.stopPropagation();
                      handleDelete(note.id);
                    }}
                    onCancel={(e) => e?.stopPropagation()}
                    okText="删除"
                    cancelText="取消"
                  >
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </Popconfirm>,
                ]}
              >
                <div className="note-card-header">
                  <FileMarkdownOutlined className="note-icon" />
                  {note.isFavorite && (
                    <StarFilled
                      className="favorite-badge"
                      style={{ color: '#faad14' }}
                    />
                  )}
                </div>
                <h3 className="note-title">{note.title}</h3>
                <p className="note-preview">
                  {note.content.substring(0, 100)}
                  {note.content.length > 100 ? '...' : ''}
                </p>
                <div className="note-meta">
                  {note.category && (
                    <Tag color="purple">{note.category}</Tag>
                  )}
                  {note.tags &&
                    note.tags
                      .split(',')
                      .slice(0, 2)
                      .map((tag) => (
                        <Tag key={tag} color="blue">
                          {tag.trim()}
                        </Tag>
                      ))}
                </div>
                <div className="note-date">
                  {dayjs(note.updatedAt).format('YYYY-MM-DD HH:mm')}
                </div>
              </Card>
            </List.Item>
          )}
        />
      </Content>
    </Layout>
  );
};

export default NoteList;
