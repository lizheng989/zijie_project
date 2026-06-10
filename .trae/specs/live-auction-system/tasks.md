# 实时竞拍大师 - 抖音电商直播竞拍全栈系统 - 实现计划

## [x] Task 1: 项目环境准备与初始化
- **Priority**: P0
- **Depends On**: None
- **Description**: 
  - 检查并安装所有必需软件（Node.js 18+, MySQL 8.0, Redis 7.0）
  - 创建项目根目录结构，分为 frontend-admin（商家后台）、frontend-h5（用户H5端）、backend（后端）三个子目录
  - 初始化Git仓库，创建基础.gitignore文件
- **Acceptance Criteria Addressed**: 项目基础准备
- **Test Requirements**:
  - `programmatic` TR-1.1: node -v 显示版本 >= 18.0.0
  - `programmatic` TR-1.2: 项目目录结构完整，三个子目录都存在
  - `human-judgement` TR-1.3: .gitignore配置正确，排除node_modules、日志文件等
- **Notes**: 这是第一步，确保环境没问题再继续

## [ ] Task 2: 数据库设计与初始化
- **Priority**: P0
- **Depends On**: Task 1
- **Description**: 
  - 设计数据库表结构：用户表、商品表、出价记录表、订单表
  - 编写SQL初始化脚本，一键创建所有表
  - 创建数据库连接配置文件
- **Acceptance Criteria Addressed**: AC-1
- **Test Requirements**:
  - `programmatic` TR-2.1: 执行SQL脚本后，4张表全部创建成功
  - `programmatic` TR-2.2: 可通过配置文件成功连接MySQL数据库
- **Notes**: 表结构设计要简单清晰，小白能看懂

## [ ] Task 3: 后端项目初始化与基础框架搭建
- **Priority**: P0
- **Depends On**: Task 2
- **Description**: 
  - 在backend目录下初始化Node.js + Express项目
  - 安装基础依赖：express, mysql2, redis, socket.io, cors, dotenv等
  - 搭建基础Express服务器，配置CORS和环境变量
  - 实现健康检查接口 /api/health
- **Acceptance Criteria Addressed**: 后端基础
- **Test Requirements**:
  - `programmatic` TR-3.1: npm install 成功安装所有依赖
  - `programmatic` TR-3.2: 启动服务器后访问 /api/health 返回200状态码
- **Notes**: 每一步都有详细注释，小白能理解每个依赖的作用

## [ ] Task 4: 后端RESTful API开发 - 商品管理模块
- **Priority**: P0
- **Depends On**: Task 3
- **Description**: 
  - 实现商品列表查询接口
  - 实现商品创建接口（商家发布竞拍）
  - 实现商品详情查询接口
  - 实现商品状态更新接口
- **Acceptance Criteria Addressed**: AC-1
- **Test Requirements**:
  - `programmatic` TR-4.1: POST /api/products 可以成功创建商品
  - `programmatic` TR-4.2: GET /api/products 返回商品列表
  - `programmatic` TR-4.3: GET /api/products/:id 返回正确的商品详情
- **Notes**: 使用Postman或Apifox测试每个接口

## [ ] Task 5: 后端WebSocket实时通信模块开发
- **Priority**: P0
- **Depends On**: Task 4
- **Description**: 
  - 集成Socket.IO实现WebSocket服务器
  - 实现房间机制，每个竞拍商品对应一个独立房间
  - 实现用户加入/离开房间的逻辑
  - 实现心跳保活和自动重连支持
- **Acceptance Criteria Addressed**: AC-3
- **Test Requirements**:
  - `programmatic` TR-5.1: 客户端可以成功连接WebSocket
  - `programmatic` TR-5.2: 多个客户端加入同一个房间可以互相收到消息
- **Notes**: Socket.IO对小白非常友好，自动处理重连

## [ ] Task 6: 后端竞拍规则引擎核心实现
- **Priority**: P0
- **Depends On**: Task 5
- **Description**: 
  - 实现出价校验逻辑（必须按加价幅度递增）
  - 实现实时价格更新和广播
  - 实现毫秒级倒计时，支持自动延时（最后20秒内有人出价则延长15秒）
  - 实现封顶价检测，达到上限自动成交
  - 使用Redis缓存当前竞拍状态，保证高性能
- **Acceptance Criteria Addressed**: AC-3, AC-4, AC-6
- **Test Requirements**:
  - `programmatic` TR-6.1: 用户出价后，所有客户端实时收到新价格
  - `programmatic` TR-6.2: 倒计时最后20秒出价，时间自动延长15秒
  - `programmatic` TR-6.3: 价格达到封顶价，竞拍自动结束
- **Notes**: 这是项目最核心的部分，代码注释要非常详细

## [ ] Task 7: 商家管理后台前端初始化
- **Priority**: P1
- **Depends On**: Task 1
- **Description**: 
  - 在frontend-admin目录下用Vite初始化React + TypeScript项目
  - 安装依赖：antd（组件库）, axios, react-router-dom等
  - 搭建基础路由框架和布局（侧边栏+主内容区）
- **Acceptance Criteria Addressed**: AC-1
- **Test Requirements**:
  - `programmatic` TR-7.1: npm install 成功，npm run dev 可以启动开发服务器
  - `human-judgement` TR-7.2: 可以看到基础的后台布局页面
- **Notes**: 使用Ant Design组件库，小白不用自己写复杂样式

## [ ] Task 8: 商家后台商品管理页面开发
- **Priority**: P1
- **Depends On**: Task 7, Task 4
- **Description**: 
  - 实现商品列表页面，展示所有商品状态
  - 实现商品发布表单页面，包含所有竞拍规则配置项
  - 实现商品编辑和取消竞拍功能
  - 对接后端RESTful API
- **Acceptance Criteria Addressed**: AC-1
- **Test Requirements**:
  - `human-judgement` TR-8.1: 可以在页面上填写表单并成功创建商品
  - `human-judgement` TR-8.2: 商品列表可以正确显示所有商品的状态
- **Notes**: 表单验证用Ant Design自带的功能

## [ ] Task 9: 用户H5端前端初始化
- **Priority**: P1
- **Depends On**: Task 1
- **Description**: 
  - 在frontend-h5目录下用Vite初始化React + TypeScript项目
  - 安装依赖：vant（移动端组件库）, axios, socket.io-client, react-router-dom等
  - 搭建移动端适配框架
- **Acceptance Criteria Addressed**: AC-2
- **Test Requirements**:
  - `programmatic` TR-9.1: npm install 成功，npm run dev 启动H5开发服务器
  - `human-judgement` TR-9.2: 页面在手机模拟器中显示正常
- **Notes**: 使用Vant组件库，专为移动端设计

## [ ] Task 10: 用户H5端直播间核心页面开发
- **Priority**: P0
- **Depends On**: Task 9, Task 6
- **Description**: 
  - 实现商品列表页，展示正在进行的竞拍
  - 实现直播间主页面：模拟视频区域、商品信息卡片、实时价格大字体展示
  - 实现毫秒级倒计时动画组件
  - 实现出价按钮，点击后发送出价请求
  - 集成Socket.IO客户端，实时接收价格更新
  - 实现实时排行榜展示
- **Acceptance Criteria Addressed**: AC-2, AC-3
- **Test Requirements**:
  - `human-judgement` TR-10.1: 进入直播间可以看到实时跳动的价格和倒计时
  - `human-judgement` TR-10.2: 点击出价按钮，价格上涨，所有客户端同步更新
- **Notes**: 这是用户体验的核心，动画效果要流畅

## [ ] Task 11: AI智能竞拍助手特色功能开发
- **Priority**: P1
- **Depends On**: Task 6, Task 10
- **Description**: 
  - 后端集成火山方舟Doubao-Seed-2.0-lite API
  - 实现AI助手接口，传入当前竞拍状态（当前价格、剩余时间、参与人数等）
  - 生成智能竞拍策略建议Prompt
  - 前端在直播间添加AI助手悬浮按钮，打开对话面板
  - 展示AI返回的竞拍建议
- **Acceptance Criteria Addressed**: AC-5
- **Test Requirements**:
  - `programmatic` TR-11.1: 后端调用大模型API成功返回结果
  - `human-judgement` TR-11.2: 前端点击AI助手可以看到个性化的竞拍策略建议
- **Notes**: 这是您的特色亮点，一定要做好！

## [ ] Task 12: 订单管理与历史记录功能
- **Priority**: P2
- **Depends On**: Task 6
- **Description**: 
  - 后端实现订单自动生成逻辑，竞拍结束时自动创建订单
  - 实现订单查询接口
  - 商家后台添加订单管理页面
  - 用户H5端添加我的竞拍记录和订单页面
- **Acceptance Criteria Addressed**: AC-6
- **Test Requirements**:
  - `programmatic` TR-12.1: 竞拍结束后数据库自动生成对应订单
  - `human-judgement` TR-12.2: 用户可以在H5端看到自己的历史竞拍记录
- **Notes**: 模拟支付流程，点击"模拟支付"按钮即可标记订单为已支付

## [ ] Task 13: 验收材料准备与项目文档完善
- **Priority**: P0
- **Depends On**: Task 12
- **Description**: 
  - 编写完整的README文档，包含项目简介、依赖环境、启动步骤、目录结构
  - 绘制系统架构图
  - 准备所有14项验收要求的材料
  - 录制3分钟演示视频
  - 整理AI能力使用说明文档
- **Acceptance Criteria Addressed**: 所有验收要求
- **Test Requirements**:
  - `human-judgement` TR-13.1: README文档完整清晰，小白照着步骤能成功运行项目
  - `human-judgement` TR-13.2: 所有14项验收材料都准备齐全
- **Notes**: 这一步直接关系到最终得分，一定要认真完成
