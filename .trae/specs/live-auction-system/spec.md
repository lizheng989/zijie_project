# 实时竞拍大师 - 抖音电商直播竞拍全栈系统 - 产品需求文档

## Overview
- **Summary**: 为全栈小白设计的、可一步步实现的抖音电商直播竞拍全栈系统，包含商家管理后台和用户H5端，支持完整的竞拍流程，打造独特的"AI智能竞拍助手"特色功能。
- **Purpose**: 帮助零基础小白通过项目实践掌握React+TypeScript前端、Node.js后端、WebSocket实时通信、Redis缓存等核心全栈技能，同时满足项目验收要求并做出差异化特色。
- **Target Users**: 全栈开发初学者、抖音电商直播场景下的商家和竞拍用户。

## Goals
- 完成前后端分离的完整直播竞拍系统
- 实现所有核心竞拍规则（0元起拍、加价幅度、封顶价、自动延时）
- 打造"AI智能竞拍助手"特色亮点功能
- 满足所有验收要求的14项材料清单
- 代码结构清晰，注释详细，小白可理解和运行

## Non-Goals (Out of Scope)
- 不实现真实的支付系统（用模拟支付替代）
- 不实现真实的抖音直播推流（用视频模拟）
- 不实现复杂的权限系统（简化为商家/用户两种角色）
- 不追求百万级并发（专注于1000+并发的稳定实现）

## Background & Context
- 项目基于提供的《抖音电商AI全栈课题-直播竞拍全栈系统.md》和《验收要求.txt》两份文档
- 技术栈选择对小白友好：React + TypeScript + Vite（前端），Node.js + Express（后端），MySQL + Redis（数据层）
- 特色亮点：集成Doubao-Seed-2.0-lite大模型作为AI智能竞拍助手，提供竞拍策略建议、实时情绪分析等功能

## Functional Requirements
- **FR-1**: 商家端PC管理后台 - 商品竞拍发布与管理
- **FR-2**: 用户端H5页面 - 直播间浏览与竞拍参与
- **FR-3**: WebSocket实时通信 - 毫秒级出价同步与倒计时
- **FR-4**: 完整竞拍规则引擎 - 0元起拍、加价幅度、封顶价、自动延时
- **FR-5**: AI智能竞拍助手 - 大模型集成，提供竞拍策略建议
- **FR-6**: 订单与历史记录管理

## Non-Functional Requirements
- **NFR-1**: WebSocket支持至少100个并发连接，延迟<500ms
- **NFR-2**: 前端页面加载时间<2s
- **NFR-3**: 断网后自动重连机制，3秒内恢复连接
- **NFR-4**: 代码注释覆盖率>30%，小白可读懂每一步

## Constraints
- **Technical**: 前端使用React 18 + TypeScript + Vite，后端使用Node.js + Express，数据库MySQL 8.0 + Redis 7.0
- **Business**: 项目需在合理时间内完成，适合小白学习节奏
- **Dependencies**: 火山方舟Doubao-Seed-2.0-lite API，项目提供的APIKEY

## Assumptions
- 用户本地已安装Node.js 18+、MySQL 8.0、Redis 7.0
- 火山方舟API可正常访问
- 小白具备基础的JavaScript/TypeScript语法知识

## Acceptance Criteria

### AC-1: 商家后台可发布竞拍商品
- **Given**: 商家登录管理后台
- **When**: 填写商品信息（名称、图片、介绍）和竞拍规则（起拍价、加价幅度、时长、封顶价）并提交
- **Then**: 商品成功创建，状态为"未开始"，可在商品列表中看到
- **Verification**: programmatic

### AC-2: 用户端可浏览竞拍直播间
- **Given**: 用户打开H5页面
- **When**: 进入正在进行的竞拍直播间
- **Then**: 看到模拟直播画面、商品信息、当前价格、倒计时
- **Verification**: human-judgment

### AC-3: 用户可正常出价
- **Given**: 竞拍正在进行中
- **When**: 用户点击出价按钮
- **Then**: 价格按加价幅度上涨，所有在线用户实时看到新价格，自己出现在排行榜首位
- **Verification**: programmatic

### AC-4: 自动延时功能生效
- **Given**: 竞拍倒计时剩余20秒以内
- **When**: 有用户出价
- **Then**: 倒计时自动延长15秒
- **Verification**: programmatic

### AC-5: AI智能竞拍助手可用
- **Given**: 用户在竞拍直播间内
- **When**: 点击AI助手按钮，询问竞拍策略
- **Then**: 大模型返回个性化的竞拍建议，结合当前竞拍情况
- **Verification**: human-judgment

### AC-6: 竞拍结束自动生成订单
- **Given**: 竞拍倒计时归0或达到封顶价
- **When**: 系统判定竞拍结束
- **Then**: 最高价用户成为得主，自动生成订单，所有人看到竞拍结果
- **Verification**: programmatic

## Open Questions
- 无（所有需求已明确）
