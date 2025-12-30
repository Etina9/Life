import React, { useState, useEffect, useCallback } from 'react';
import MDEditor from '@uiw/react-md-editor';
import {
  Layout,
  Input,
  Button,
  message,
  Space,
  Select,
  Tag,
  Popconfirm,
  Modal,
  Upload,
} from 'antd';
import {
  SaveOutlined,
  ArrowLeftOutlined,
  StarOutlined,
  StarFilled,
  LinkOutlined,
  UploadOutlined,
  DownloadOutlined,
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { noteService, Note } from '../../services/note.service';
import './NoteEditor.css';

const { Content } = Layout;
const { Option } = Select;

const NoteEditor: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [isFavorite, setIsFavorite] = useState(false);
  const [inputTag, setInputTag] = useState('');
  const [allTags, setAllTags] = useState<string[]>([]);
  const [allCategories, setAllCategories] = useState<string[]>([]);
  const [urlModalVisible, setUrlModalVisible] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [fetchingUrl, setFetchingUrl] = useState(false);

  // 加载笔记数据
  const loadNote = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const note = await noteService.getNoteById(parseInt(id));
      setTitle(note.title);
      setContent(note.content);
      setTags(note.tags ? note.tags.split(',').map((t) => t.trim()) : []);
      setCategory(note.category || undefined);
      setIsFavorite(note.isFavorite);
    } catch (error) {
      message.error('加载笔记失败');
      navigate('/notes');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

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
    loadNote();
    loadTagsAndCategories();
  }, [loadNote, loadTagsAndCategories]);

  // 保存笔记
  const handleSave = async () => {
    if (!title.trim()) {
      message.warning('请输入笔记标题');
      return;
    }

    try {
      setLoading(true);
      const data = {
        title,
        content,
        tags: tags.length > 0 ? tags.join(', ') : undefined,
        category: category || undefined,
        isFavorite,
      };

      if (id) {
        await noteService.updateNote(parseInt(id), data);
        message.success('笔记已更新');
      } else {
        const newNote = await noteService.createNote(data);
        message.success('笔记已创建');
        navigate(`/notes/${newNote.id}`);
      }
    } catch (error) {
      message.error('保存失败');
    } finally {
      setLoading(false);
    }
  };

  // 添加标签
  const handleAddTag = () => {
    if (inputTag && !tags.includes(inputTag)) {
      setTags([...tags, inputTag]);
      setInputTag('');
    }
  };

  // 移除标签
  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  // 从URL抓取内容
  const handleFetchUrl = async () => {
    if (!urlInput.trim()) {
      message.warning('请输入URL');
      return;
    }

    try {
      setFetchingUrl(true);
      const result = await noteService.fetchUrlContent(urlInput);
      setTitle(result.title);
      setContent(result.content);
      message.success('内容已导入');
      setUrlModalVisible(false);
      setUrlInput('');
    } catch (error: any) {
      message.error(error.response?.data?.error || '抓取失败');
    } finally {
      setFetchingUrl(false);
    }
  };

  // 导入Markdown文件
  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setContent(text);

      // 尝试从文件名获取标题
      const fileName = file.name.replace('.md', '');
      if (!title || title === '无标题') {
        setTitle(fileName);
      }

      message.success('文件已导入');
    };
    reader.readAsText(file);
    return false; // 阻止上传
  };

  // 导出为Markdown
  const handleExport = () => {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title || '笔记'}.md`;
    link.click();
    URL.revokeObjectURL(url);
    message.success('已导出');
  };

  // 处理粘贴事件，检测URL
  const handlePaste = async (e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData('text');
    const urlPattern = /^(https?:\/\/[^\s]+)$/;

    if (urlPattern.test(text.trim())) {
      e.preventDefault();
      const shouldFetch = await new Promise<boolean>((resolve) => {
        Modal.confirm({
          title: '检测到URL',
          content: '是否要导入该URL的内容？',
          okText: '导入',
          cancelText: '取消',
          onOk: () => resolve(true),
          onCancel: () => resolve(false),
        });
      });

      if (shouldFetch) {
        try {
          setFetchingUrl(true);
          const result = await noteService.fetchUrlContent(text.trim());
          setTitle(result.title);
          setContent(result.content);
          message.success('内容已导入');
        } catch (error: any) {
          message.error(error.response?.data?.error || '抓取失败');
        } finally {
          setFetchingUrl(false);
        }
      }
    }
  };

  return (
    <Layout className="note-editor-layout">
      <Content className="note-editor-content">
        <div className="editor-header">
          <Space>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/notes')}
            >
              返回
            </Button>
            <Button
              icon={isFavorite ? <StarFilled /> : <StarOutlined />}
              onClick={() => setIsFavorite(!isFavorite)}
              type={isFavorite ? 'primary' : 'default'}
            >
              {isFavorite ? '已收藏' : '收藏'}
            </Button>
          </Space>

          <Space>
            <Button
              icon={<LinkOutlined />}
              onClick={() => setUrlModalVisible(true)}
            >
              从URL导入
            </Button>
            <Upload
              accept=".md,.markdown"
              beforeUpload={handleImportFile}
              showUploadList={false}
            >
              <Button icon={<UploadOutlined />}>导入文件</Button>
            </Upload>
            <Button icon={<DownloadOutlined />} onClick={handleExport}>
              导出
            </Button>
            <Button
              type="primary"
              icon={<SaveOutlined />}
              onClick={handleSave}
              loading={loading}
            >
              保存
            </Button>
          </Space>
        </div>

        <div className="editor-metadata">
          <Input
            placeholder="笔记标题"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="title-input"
            size="large"
            onPaste={handlePaste}
          />

          <Space className="metadata-row" wrap>
            <Select
              placeholder="选择分类"
              value={category}
              onChange={setCategory}
              style={{ width: 200 }}
              allowClear
              showSearch
            >
              {allCategories.map((cat) => (
                <Option key={cat} value={cat}>
                  {cat}
                </Option>
              ))}
            </Select>

            <Space>
              {tags.map((tag) => (
                <Tag
                  key={tag}
                  closable
                  onClose={() => handleRemoveTag(tag)}
                  color="blue"
                >
                  {tag}
                </Tag>
              ))}
            </Space>

            <Input
              placeholder="添加标签"
              value={inputTag}
              onChange={(e) => setInputTag(e.target.value)}
              onPressEnter={handleAddTag}
              style={{ width: 150 }}
              size="small"
            />
            <Button size="small" onClick={handleAddTag}>
              添加
            </Button>
          </Space>
        </div>

        <div
          className="editor-container"
          data-color-mode="light"
          onPaste={handlePaste}
        >
          <MDEditor
            value={content}
            onChange={(val) => setContent(val || '')}
            preview="live"
          />
        </div>

        {/* URL导入对话框 */}
        <Modal
          title="从URL导入内容"
          open={urlModalVisible}
          onOk={handleFetchUrl}
          onCancel={() => setUrlModalVisible(false)}
          confirmLoading={fetchingUrl}
          okText="导入"
          cancelText="取消"
        >
          <Input
            placeholder="请输入URL"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onPressEnter={handleFetchUrl}
          />
        </Modal>
      </Content>
    </Layout>
  );
};

export default NoteEditor;
