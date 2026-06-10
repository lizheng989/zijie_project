# 实时竞拍大师 —— 抖音电商直播竞拍全栈系统

## 项目简介

一个支持高并发、实时同步的直播竞拍全栈系统。商家在PC后台发布商品并配置竞拍规则，用户在手机H5端进入直播间实时出价，系统通过 WebSocket 实现毫秒级价格同步和倒计时同步。

**核心能力：**
- 三大竞拍规则引擎：加价幅度校验、封顶价自动成交、最后20秒自动延时15秒
- Redis Lua 脚本原子出价，解决高并发竞态条件
- requestAnimationFrame 毫秒级倒计时（`02:35.500` 格式），多客户端完全一致
- Socket.IO 房间隔离 + 断线重连状态恢复 + 在线人数统计
- 三层高并发防护：前端防抖 + Redis SETNX 分布式锁 + Redis Lua 原子脚本
- 极致竞拍氛围：排行榜、领先/被超越动画、延时动画、结束弹窗、音效

## 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 后端框架 | Node.js + Express | RESTful API + WebSocket 双通道 |
| 实时通信 | Socket.IO | 房间级隔离、心跳保活、断线重连 |
| 数据库 | MySQL 8.0（Docker） | 持久化存储：users/products/bids/orders |
| 缓存/锁 | Redis 7.0（Docker） | Lua 原子脚本 + SETNX 分布式锁 + 缓存预热 |
| 前端-后台 | React 18 + TypeScript + Vite + Ant Design | PC 管理端，4个页面 |
| 前端-用户 | React 18 + TypeScript + Vite + CSS-in-JS | H5 手机端，4个页面 |

## 依赖环境

| 软件 | 版本 | 安装方式 |
|------|------|----------|
| Node.js | >= 18 | https://nodejs.org |
| Docker Desktop | 最新版 | https://www.docker.com/products/docker-desktop/ |

MySQL 和 Redis 通过 Docker 容器运行，无需单独安装。

## 快速启动

### 1. 启动 Docker 容器

```powershell
docker run -d --name auction-mysql -p 3306:3306 -e MYSQL_ROOT_PASSWORD=123456 -e MYSQL_DATABASE=auction_db mysql:8.0

docker run -d --name auction-redis -p 6379:6379 redis:7-alpine
```

### 2. 初始化数据库表

```powershell
Get-Content backend\sql\init.sql | docker exec -i auction-mysql mysql -uroot -p123456 auction_db
```

验证建表成功：

```powershell
docker exec -i auction-mysql mysql -uroot -p123456 auction_db -e "SHOW TABLES;"
```

应看到 `bids`、`orders`、`products`、`users` 四张表。

### 3. 启动后端服务（端口 3001）

```powershell
cd backend
npm install
node src/app.js
```

看到以下输出即启动成功：
```
Socket.IO 已启动
后端服务已启动: http://localhost:3001
```

### 4. 启动商家管理后台（端口 5173）

```powershell
cd frontend-admin
npm install
npm run dev
```

### 5. 启动用户H5端（端口 5174）

```powershell
cd frontend-h5
npm install
npm run dev
```

### 访问地址

| 端 | 地址 | 设备建议 |
|------|------|----------|
| 商家后台 | http://localhost:5173 | PC 浏览器（1920×1080） |
| 用户H5端 | http://localhost:5174 | Chrome Device Mode（iPhone 14 Pro / 390×844） |

## 架构设计

### 出价数据流

```
用户点击出价
  → 前端按钮防抖（2秒禁用）
  → POST /api/products/:id/bid
  → Redis SETNX 分布式锁（bid_lock:{productId}:{userId}，窗口2秒）
  → Redis Lua 脚本原子执行：
      ├── 状态检查（是否为 ongoing）
      ├── 时间校验（是否超时）
      ├── 加价幅度校验（amount ≥ currentPrice + increment）
      ├── 封顶价检测（amount ≥ ceiling → 立即结束）
      ├── 延时计算（remaining < 20s → endTime + 15s）
      └── 价格更新
  → HTTP 响应立即返回（微秒级，不等待 MySQL）
  → WebSocket 广播新价格给房间内所有用户
  → setImmediate 异步持久化 MySQL（出价记录 + 商品状态更新）
```

### 倒计时光钟同步

```
开始竞拍 → 服务器写 end_time 时间戳 → Redis 缓存预热
   ↓
客户端加载 → 拿到 endTime → 存入 useRef
   ↓
requestAnimationFrame 每 16.67ms 实时计算：
  remaining = endTime - Date.now()
  显示格式：02:35（秒级大字）+ 02:35.500（毫秒小字）
   ↓
仅两种情况下更新 endTimeRef：
  1. WebSocket 推送延时触发（delayed=true + newEndTime）
  2. WebSocket 推送竞拍结束（ended=true）
```

### Redis 缓存 Key 设计

| Key | 类型 | 示例 | 说明 |
|-----|------|------|------|
| `auction:{id}:price` | String | `"150"` | 当前最高价 |
| `auction:{id}:endTime` | String | `"1717000000000"` | 结束时间戳(ms) |
| `auction:{id}:status` | String | `"ongoing"` | 竞拍状态 |
| `bid_lock:{id}:{uid}` | String | `"1"` | 分布式锁，2秒过期 |

### 房间隔离

每个竞拍商品对应一个独立的 WebSocket 房间 `product_{商品ID}`，商品A的出价广播不会推送到商品B的直播间。

## 目录结构

```
zijie_project/
├── backend/
│   ├── src/
│   │   ├── app.js                  # Express 入口，注册路由和 Socket.IO
│   │   ├── db.js                   # MySQL 连接池（mysql2/promise）
│   │   ├── redis.js                # Redis 连接 + Lua 原子出价脚本 + SETNX 锁 + 缓存预热
│   │   ├── routes/
│   │   │   ├── products.js         # 商品 API（创建/列表/详情/开始/出价/结束/取消/编辑/排行榜）
│   │   │   ├── orders.js           # 订单 API（列表/模拟支付）
│   │   │   └── history.js          # 竞拍记录 API
│   │   └── socket/
│   │       └── index.js            # Socket.IO 房间隔离 + 广播 + 在线人数 + 心跳保活
│   ├── sql/
│   │   └── init.sql                # 建表脚本（users/products/bids/orders + 测试数据）
│   ├── package.json
│   └── .env                        # 数据库连接配置
│
├── frontend-admin/                  # 商家管理后台（PC 端，端口 5173）
│   ├── src/
│   │   ├── App.tsx                  # 侧边栏布局 + 4 个页面路由
│   │   ├── api.ts                   # axios 封装 + TypeScript 接口
│   │   └── pages/
│   │       ├── ProductList.tsx      # 商品管理（开始竞拍/编辑/取消）
│   │       ├── ProductCreate.tsx    # 发布商品表单（含延时规则说明）
│   │       ├── ProductEdit.tsx      # 编辑未开始竞拍规则
│   │       └── OrderList.tsx        # 订单管理（得主/价格/状态）
│   ├── package.json
│   └── vite.config.ts
│
├── frontend-h5/                     # 用户H5端（手机端，端口 5174）
│   ├── src/
│   │   ├── App.tsx                  # 4 个页面路由
│   │   ├── api.ts                   # axios + Socket.IO-client 封装
│   │   └── pages/
│   │       ├── Home.tsx             # 竞拍大厅（3秒自动刷新卡片列表）
│   │       ├── Room.tsx             # 直播间（rAF 毫秒倒计时 + 排行榜 + 动画 + 音效）
│   │       ├── MyOrders.tsx         # 我的订单（模拟支付）
│   │       └── MyHistory.tsx        # 竞拍出价记录
│   ├── package.json
│   └── vite.config.ts
│
├── README.md                        # 本文件
├── 结项报告.md                       # 14项验收材料汇总
├── 项目开发记录.md                   # 分阶段开发过程
├── 完整测试清单与项目亮点.md          # 46项测试清单
└── 抖音电商AI全栈课题-直播竞拍全栈系统.md  # 原始课题说明
```

## 配置说明

文件 `backend/.env`：

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=123456
DB_NAME=auction_db
PORT=3001
```

## 测试账号

| 角色 | 账号 | 密码 | 用户ID | 用途 |
|------|------|------|--------|------|
| 商家 | merchant1 | 123456 | 1 | 登录商家后台 |
| 用户张三 | zhangsan | 123456 | 2 | H5端默认出价用户 |
| 用户李四 | lisi | 123456 | 3 | 多用户测试 |

当前 H5 端固定使用用户张三（ID=2）进行出价测试。

## 竞拍规则说明

| 规则 | 参数 | 说明 |
|------|------|------|
| 0元起拍 | `start_price` 默认 0 | 商品创建时可不填起拍价 |
| 加价幅度 | `increment`（必填） | 每次出价必须 ≥ 当前价 + 加价幅度 |
| 封顶价 | `ceiling_price`（选填） | 出价达到此值立即成交结束 |
| 竞拍时长 | `duration`（默认300秒） | 从开始到自然结束的时长 |
| 自动延时 | 最后20秒出价 → +15秒 | 可在延时时段多次触发 |

**状态机流转：**

```
pending（未开始）
  ├── 商家点击开始 → ongoing（进行中）
  │     ├── 倒计时归零 → ended（已结束）
  │     ├── 达到封顶价 → ended（已结束）
  │     └── 商家取消 → cancelled（已取消）
  └── 商家编辑规则 → pending（保持）
```

## 全部 API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/health` | 健康检查 |
| POST | `/api/products` | 创建竞拍商品 |
| GET | `/api/products` | 商品列表 |
| GET | `/api/products/:id` | 商品详情 |
| PUT | `/api/products/:id` | 编辑未开始商品 |
| PUT | `/api/products/:id/start` | 开始竞拍 |
| POST | `/api/products/:id/bid` | 用户出价（Redis Lua 原子） |
| PUT | `/api/products/:id/end` | 结束竞拍 |
| PUT | `/api/products/:id/cancel` | 取消竞拍 |
| GET | `/api/products/:id/leaderboard` | 排行榜查询 |
| GET | `/api/orders` | 订单列表 |
| PUT | `/api/orders/:id/pay` | 模拟支付 |
| GET | `/api/history/:userId` | 竞拍记录查询 |

## WebSocket 事件

| 事件名 | 方向 | 说明 |
|--------|------|------|
| `joinRoom` | 客户端→服务器 | 加入商品直播间 |
| `leaveRoom` | 客户端→服务器 | 离开商品直播间 |
| `newBid` | 服务器→客户端 | 价格更新/延时/结束/取消广播 |
| `userCount` | 服务器→客户端 | 房间在线人数变化 |

## Docker 容器管理

| 操作 | 命令 |
|------|------|
| 查看状态 | `docker ps` |
| 停止 | `docker stop auction-mysql auction-redis` |
| 再次启动 | `docker start auction-mysql auction-redis` |
| 删除容器 | `docker rm -f auction-mysql auction-redis` |
