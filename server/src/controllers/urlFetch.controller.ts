import axios from 'axios';
import * as cheerio from 'cheerio';
import TurndownService from 'turndown';
import { Request, Response } from 'express';
// @ts-ignore
import { tables, strikethrough, taskListItems } from 'turndown-plugin-gfm';

export interface AuthRequest extends Request {
  userId?: number;
}

// 从URL提取内容
export const fetchUrlContent = async (req: AuthRequest, res: Response) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    // 验证URL格式
    let parsedUrl;
    try {
      parsedUrl = new URL(url);
    } catch (error) {
      return res.status(400).json({ error: 'Invalid URL format' });
    }

    // 抓取网页内容
    const response = await axios.get(url, {
      timeout: 15000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
      },
    });

    const html = response.data;
    const $ = cheerio.load(html);

    // 提取标题
    let title =
      $('meta[property="og:title"]').attr('content') ||
      $('meta[name="twitter:title"]').attr('content') ||
      $('h1').first().text() ||
      $('title').text() ||
      '无标题';

    title = title.trim();

    // 提取描述
    let description =
      $('meta[property="og:description"]').attr('content') ||
      $('meta[name="twitter:description"]').attr('content') ||
      $('meta[name="description"]').attr('content') ||
      '';

    description = description.trim();

    // 提取封面图片
    let coverImage =
      $('meta[property="og:image"]').attr('content') ||
      $('meta[name="twitter:image"]').attr('content') ||
      '';

    // 如果封面图片是相对路径，转换为绝对路径
    if (coverImage && !coverImage.startsWith('http')) {
      coverImage = new URL(coverImage, parsedUrl.origin).href;
    }

    // 移除不需要的元素
    $('script, style, nav, header, footer, aside, iframe, .ad, .advertisement, .social-share, .comments, #comments, .search, .sidebar, .navigation, .menu, .breadcrumb, form, button').remove();

    // 尝试找到主要内容区域
    let contentElement =
      $('article').first() ||
      $('[role="main"]').first() ||
      $('main').first() ||
      $('.post-content').first() ||
      $('.article-content').first() ||
      $('.content').first() ||
      $('#content').first();

    let contentHtml = '';

    if (contentElement.length > 0) {
      contentHtml = contentElement.html() || '';
    } else {
      // 如果找不到主要内容区域，尝试获取body
      contentHtml = $('body').html() || '';
    }

    // 处理图片：转换相对路径为绝对路径
    const $content = cheerio.load(contentHtml);
    $content('img').each((_, img) => {
      const src = $content(img).attr('src');
      if (src && !src.startsWith('http') && !src.startsWith('data:')) {
        try {
          const absoluteUrl = new URL(src, parsedUrl.origin).href;
          $content(img).attr('src', absoluteUrl);
        } catch (e) {
          // 如果转换失败，移除该图片
          $content(img).remove();
        }
      }
    });

    // 处理链接：转换相对路径为绝对路径
    $content('a').each((_, link) => {
      const href = $content(link).attr('href');
      if (href && !href.startsWith('http') && !href.startsWith('#') && !href.startsWith('mailto:')) {
        try {
          const absoluteUrl = new URL(href, parsedUrl.origin).href;
          $content(link).attr('href', absoluteUrl);
        } catch (e) {
          // 忽略错误
        }
      }
    });

    // 使用 Turndown 将 HTML 转换为 Markdown
    const turndownService = new TurndownService({
      headingStyle: 'atx',
      codeBlockStyle: 'fenced',
      emDelimiter: '*',
      bulletListMarker: '-',
    });

    // 使用 GFM 插件支持表格、删除线、任务列表等
    turndownService.use([tables, strikethrough, taskListItems]);

    // 自定义规则：保留图片的 alt 文本
    turndownService.addRule('images', {
      filter: 'img',
      replacement: (_content, node: any) => {
        const alt = node.getAttribute('alt') || '';
        const src = node.getAttribute('src') || '';
        const title = node.getAttribute('title') || '';

        if (!src) return '';

        if (title) {
          return `\n\n![${alt}](${src} "${title}")\n\n`;
        }
        return `\n\n![${alt}](${src})\n\n`;
      },
    });

    // 自定义规则：处理代码块
    turndownService.addRule('codeBlocks', {
      filter: ['pre'],
      replacement: (_content, node: any) => {
        const code = node.textContent || '';
        const language = node.querySelector('code')?.className?.match(/language-(\w+)/)?.[1] || '';
        return `\n\n\`\`\`${language}\n${code}\n\`\`\`\n\n`;
      },
    });

    let markdown = turndownService.turndown($content.html());

    // 清理 markdown：移除多余的空行
    markdown = markdown
      .replace(/\n{4,}/g, '\n\n\n')
      .replace(/\n\s+\n/g, '\n\n')
      .trim();

    // 移除常见的无用内容模式
    markdown = markdown
      // 移除 "No results matching" 等搜索提示
      .replace(/#{1,6}\s*No results matching.*?\n/gi, '')
      .replace(/No results matching.*?\n/gi, '')
      // 移除空的标题
      .replace(/#{1,6}\s*\n/g, '')
      // 移除多余的水平线
      .replace(/\n-{3,}\n-{3,}\n/g, '\n---\n')
      // 移除空的链接
      .replace(/\[\]\([^\)]*\)/g, '')
      .trim();

    // 限制内容长度
    if (markdown.length > 50000) {
      markdown = markdown.substring(0, 50000) + '\n\n...(内容已截断)';
    }

    // 生成最终的 Markdown 格式
    let finalMarkdown = `# ${title}\n\n`;

    if (coverImage) {
      finalMarkdown += `![封面图片](${coverImage})\n\n`;
    }

    finalMarkdown += `> **来源：** [${parsedUrl.hostname}](${url})\n\n`;

    if (description) {
      finalMarkdown += `> **摘要：** ${description}\n\n`;
    }

    finalMarkdown += `---\n\n${markdown}`;

    res.json({
      title,
      description,
      content: finalMarkdown,
      url,
    });
  } catch (error: any) {
    console.error('Fetch URL error:', error);

    if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      return res.status(400).json({ error: '无法访问该URL，请检查网址是否正确' });
    }

    if (error.code === 'ETIMEDOUT') {
      return res.status(408).json({ error: '请求超时，请稍后重试' });
    }

    if (error.response?.status === 404) {
      return res.status(404).json({ error: '页面不存在' });
    }

    if (error.response?.status === 403) {
      return res.status(403).json({ error: '该网站拒绝访问，可能有反爬虫保护' });
    }

    res.status(500).json({ error: '抓取内容失败，请稍后重试' });
  }
};
