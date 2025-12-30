# Time Management System

一个基于 React + Node.js + MySQL 的个人时间管理系统

## 功能模块

- **待办事项管理**: 创建、编辑、删除待办任务，支持优先级和状态管理
- **日程安排**: 日历视图，事件管理
- **时间追踪**: 记录任务耗时，统计分析
- **数据可视化**: 任务完成情况统计，时间分配分析

## 技术栈

### 后端
- Node.js + Express
- TypeScript
- Prisma ORM
- MySQL
- JWT 认证
- bcryptjs 密码加密

### 前端
- React 18
- TypeScript
- Ant Design
- React Router
- Axios
- Day.js

## 项目结构

```
time-management-system/
├── server/                 # 后端项目
│   ├── src/
│   │   ├── controllers/   # 控制器
│   │   ├── routes/        # 路由
│   │   ├── middlewares/   # 中间件
│   │   ├── services/      # 业务逻辑
│   │   ├── config/        # 配置文件
│   │   └── index.ts       # 入口文件
│   ├── prisma/
│   │   └── schema.prisma  # 数据库 Schema
│   └── package.json
│
└── client/                # 前端项目
    ├── src/
    │   ├── components/    # 组件
    │   ├── pages/         # 页面
    │   ├── services/      # API 服务
    │   ├── types/         # TypeScript 类型
    │   └── App.tsx
    └── package.json
```

## 快速开始

### 前置要求

- Node.js >= 16
- MySQL >= 5.7
- npm 或 yarn

### 1. 克隆项目

```bash
git clone <repository-url>
cd time-management-system
```

### 2. 配置数据库

创建 MySQL 数据库：

```sql
CREATE DATABASE time_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. 后端设置

```bash
cd server

# 安装依赖
npm install

# 配置环境变量
# 编辑 .env 文件，设置数据库连接和 JWT 密钥
DATABASE_URL="mysql://root:password@localhost:3306/time_management"
JWT_SECRET="your-secret-key"
PORT=3001

# 生成 Prisma Client
npm run prisma:generate

# 运行数据库迁移
npm run prisma:migrate

# 启动开发服务器
npm run dev
```

### 4. 前端设置

```bash
cd client

# 安装依赖
npm install

# 启动开发服务器
npm start
```

前端将在 http://localhost:3000 运行
后端将在 http://localhost:3001 运行

## API 接口

### 认证
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录

### 待办事项
- `GET /api/todos` - 获取所有待办
- `POST /api/todos` - 创建待办
- `PUT /api/todos/:id` - 更新待办
- `DELETE /api/todos/:id` - 删除待办

### 日程事件
- `GET /api/events` - 获取所有事件
- `POST /api/events` - 创建事件
- `PUT /api/events/:id` - 更新事件
- `DELETE /api/events/:id` - 删除事件

### 时间记录
- `GET /api/time-logs` - 获取时间记录
- `POST /api/time-logs` - 创建时间记录
- `PATCH /api/time-logs/:id/stop` - 停止计时

## 数据库表结构

- **users**: 用户表
- **todos**: 待办事项表
- **events**: 日程事件表
- **time_logs**: 时间追踪表
- **categories**: 分类标签表

## 开发计划

- [x] 项目架构搭建
- [x] 数据库设计
- [x] 后端 API 开发
- [x] 前端基础架构
- [ ] 用户认证页面
- [ ] 待办事项页面
- [ ] 日历视图页面
- [ ] 时间追踪页面
- [ ] 数据统计仪表盘
- [ ] 响应式设计优化
- [ ] 单元测试
- [ ] 部署上线

## 贡献

欢迎提交 Issue 和 Pull Request

## 许可证

MIT
