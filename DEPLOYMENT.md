# 时间管理系统部署指南

## 方案1：使用云服务器部署（推荐）

### 1. 准备工作

#### 1.1 购买云服务器
- 选择Linux系统（推荐Ubuntu 20.04 或 CentOS 7+）
- 最低配置：2核2G内存，40GB硬盘
- 获取服务器公网IP地址

#### 1.2 购买域名（可选）
- 在阿里云/腾讯云/Godaddy购买域名
- 将域名解析到服务器IP

### 2. 服务器环境配置

连接到服务器后，执行以下命令：

```bash
# 更新系统
sudo apt update && sudo apt upgrade -y  # Ubuntu/Debian
# 或
sudo yum update -y  # CentOS

# 安装Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs  # Ubuntu
# 或
sudo yum install -y nodejs  # CentOS

# 安装MySQL
sudo apt install -y mysql-server  # Ubuntu
# 或
sudo yum install -y mysql-server  # CentOS

# 启动MySQL
sudo systemctl start mysql
sudo systemctl enable mysql

# 安装Nginx
sudo apt install -y nginx  # Ubuntu
# 或
sudo yum install -y nginx  # CentOS

# 安装PM2（进程管理器）
sudo npm install -g pm2

# 安装Git
sudo apt install -y git  # Ubuntu
```

### 3. 配置MySQL数据库

```bash
# 登录MySQL
sudo mysql

# 在MySQL中执行：
CREATE DATABASE time_management;
CREATE USER 'timeuser'@'localhost' IDENTIFIED BY '你的强密码';
GRANT ALL PRIVILEGES ON time_management.* TO 'timeuser'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### 4. 部署后端

```bash
# 创建项目目录
sudo mkdir -p /var/www/time-management
sudo chown -R $USER:$USER /var/www/time-management

# 上传代码（方式1：使用Git）
cd /var/www/time-management
git clone <你的Git仓库地址>
cd time-management-system

# 或者（方式2：使用scp从本地上传）
# 在本地执行：
# scp -r /Users/jiangyiting/time-management-system root@你的服务器IP:/var/www/

# 配置后端
cd /var/www/time-management/time-management-system/server

# 修改.env文件
cat > .env << EOF
DATABASE_URL="mysql://timeuser:你的强密码@localhost:3306/time_management"
JWT_SECRET="生产环境的随机密钥-至少32位"
JWT_EXPIRES_IN="7d"
PORT=3001
NODE_ENV="production"
EOF

# 安装依赖
npm install

# 运行数据库迁移
npx prisma migrate deploy

# 使用PM2启动后端
pm2 start npm --name "time-backend" -- start
pm2 save
pm2 startup  # 设置开机自启
```

### 5. 部署前端

```bash
cd /var/www/time-management/time-management-system/client

# 修改API地址
# 编辑 src/services/api.ts
# 将 baseURL 改为：'http://你的域名或IP/api' 或 'https://你的域名/api'

# 安装依赖并构建
npm install
npm run build

# 构建完成后，静态文件在 build/ 目录
```

### 6. 配置Nginx

```bash
# 创建Nginx配置
sudo nano /etc/nginx/sites-available/time-management

# 粘贴以下配置：
```

```nginx
server {
    listen 80;
    server_name 你的域名或IP;

    # 前端静态文件
    location / {
        root /var/www/time-management/time-management-system/client/build;
        try_files $uri $uri/ /index.html;
    }

    # 后端API代理
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# 启用配置
sudo ln -s /etc/nginx/sites-available/time-management /etc/nginx/sites-enabled/
sudo nginx -t  # 测试配置
sudo systemctl restart nginx
sudo systemctl enable nginx
```

### 7. 配置防火墙

```bash
# Ubuntu (UFW)
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 22/tcp
sudo ufw enable

# CentOS (Firewalld)
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --permanent --add-service=ssh
sudo firewall-cmd --reload
```

### 8. 配置HTTPS（推荐）

```bash
# 安装Certbot
sudo apt install -y certbot python3-certbot-nginx  # Ubuntu

# 获取SSL证书
sudo certbot --nginx -d 你的域名

# 自动续期
sudo certbot renew --dry-run
```

---

## 方案2：使用Vercel + Railway（免费方案）

### 2.1 后端部署到Railway

1. 访问 https://railway.app
2. 使用GitHub登录
3. 创建新项目 -> Deploy from GitHub
4. 选择你的仓库
5. 添加MySQL数据库
6. 配置环境变量：
   - `DATABASE_URL`: Railway自动生成
   - `JWT_SECRET`: 随机生成
   - `PORT`: 3001
7. 部署完成后获取后端URL

### 2.2 前端部署到Vercel

1. 访问 https://vercel.com
2. 使用GitHub登录
3. Import项目
4. 配置：
   - Framework: Create React App
   - Root Directory: client
   - Environment Variables:
     - `REACT_APP_API_URL`: Railway的后端URL
5. 部署

---

## 方案3：使用Docker部署

创建Docker配置文件：

### docker-compose.yml

```yaml
version: '3.8'

services:
  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: rootpassword
      MYSQL_DATABASE: time_management
    volumes:
      - mysql_data:/var/lib/mysql
    ports:
      - "3306:3306"

  backend:
    build:
      context: ./server
    environment:
      DATABASE_URL: mysql://root:rootpassword@mysql:3306/time_management
      JWT_SECRET: your-secret-key
      PORT: 3001
    ports:
      - "3001:3001"
    depends_on:
      - mysql

  frontend:
    build:
      context: ./client
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  mysql_data:
```

部署命令：
```bash
docker-compose up -d
```

---

## 部署后检查清单

- [ ] 后端服务正常运行（访问 http://你的域名/api）
- [ ] 前端页面可访问（访问 http://你的域名）
- [ ] 数据库连接正常
- [ ] 可以注册和登录
- [ ] HTTPS证书配置成功（如果配置了）
- [ ] 防火墙规则正确
- [ ] PM2进程自动重启已配置
- [ ] 定期备份数据库已设置

## 维护命令

```bash
# 查看后端日志
pm2 logs time-backend

# 重启后端
pm2 restart time-backend

# 查看进程状态
pm2 status

# 查看Nginx日志
sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log

# 备份数据库
mysqldump -u timeuser -p time_management > backup_$(date +%Y%m%d).sql

# 更新代码
cd /var/www/time-management/time-management-system
git pull
cd server && npm install && pm2 restart time-backend
cd ../client && npm install && npm run build
```

## 安全建议

1. **修改默认端口**: SSH端口改为非22端口
2. **使用强密码**: 数据库和系统账户使用复杂密码
3. **定期更新**: 定期更新系统和依赖包
4. **配置HTTPS**: 生产环境必须使用HTTPS
5. **数据库备份**: 每天自动备份数据库
6. **限制访问**: 配置防火墙，只开放必要端口
7. **监控日志**: 定期检查系统和应用日志

## 性能优化

1. **启用Gzip**: Nginx配置gzip压缩
2. **配置缓存**: 静态资源设置长期缓存
3. **CDN加速**: 使用CDN加速静态资源
4. **数据库优化**: 添加适当的索引
5. **PM2集群模式**: 使用多进程提高性能

```bash
# 启用PM2集群模式
pm2 start npm --name "time-backend" -i max -- start
```
