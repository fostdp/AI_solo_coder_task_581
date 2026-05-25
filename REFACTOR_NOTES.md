# 重构说明：时区处理 + Zustand状态管理

## 🔧 后端重构

### 1. 数据模型更新

**User 模型** (`backend/models/User.js`)
- 新增 `timezone` 字段，默认值 `'UTC'`
- 存储用户偏好时区

**Checkin 模型** (`backend/models/Checkin.js`)
- 新增 `timezone` 字段，默认值 `'UTC'`
- 记录打卡时使用的时区

### 2. 时区中间件 (`backend/middleware/timezone.js`)

**优先级顺序**（由高到低）：
1. ✅ 用户文档中存储的时区（最高优先级）
2. 请求头 `Accept-Timezone` 中的时区
3. UTC（默认值）

**核心功能**：
- 自动验证时区有效性
- 提供 `getDateInTimezone`, `startOfDayInTimezone` 等工具函数
- 将时区信息挂载到 `req.timezone` 和 `req.timezoneSource`

**服务器挂载** (`server.js`)：
```javascript
app.use(timezoneMiddleware);  // 在路由之前加载
```

### 3. API更新

**用户注册** (`POST /api/users/register`)
- 支持注册时传入 `timezone` 参数

**时区设置** (`PUT /api/users/timezone`) - 新增
```javascript
// 请求体
{ "timezone": "Asia/Shanghai" }

// 响应
{ "message": "Timezone updated successfully", "timezone": "Asia/Shanghai" }
```

**打卡接口更新**：
- 使用 `req.timezone` 进行日期计算
- 返回打卡时使用的时区信息
- 徽章发放逻辑基于用户时区计算连续天数

## 🎨 前端重构

### 1. Zustand状态管理 (`frontend/src/store/useAuthStore.js`)

**状态**：
- `user`: 用户信息（包含timezone）
- `token`: JWT令牌
- `loading`: 加载状态
- `error`: 错误信息

**Actions**：
- `initialize()`: 初始化用户状态
- `login(email, password)`: 登录
- `register(username, email, password, timezone)`: 注册（自动检测本地时区）
- `logout()`: 登出
- `updateTimezone(timezone)`: 更新时区
- `clearError()`: 清除错误

**使用示例**：
```jsx
import useAuthStore from './store/useAuthStore'

const { user, updateTimezone } = useAuthStore()

// 更新时区
await updateTimezone('America/New_York')
```

### 2. 组件迁移

已从 `useAuth` (Context API) 迁移到 `useAuthStore` (Zustand)：
- ✅ `App.jsx`
- ✅ `Login.jsx`
- ✅ `Register.jsx`
- ✅ `Navbar.jsx`
- ✅ `Profile.jsx`

### 3. 时区设置UI (`Profile.jsx`)

**功能**：
- 下拉选择时区（支持常见时区）
- 实时显示当前时区时间
- 保存状态反馈

## 🔍 时区优先级说明

### 原问题
中间件优先读取请求头 `Accept-Timezone`，导致用户手动设置的时区不生效。

### 解决方案
调整优先级顺序（最高 → 最低）：
1. **用户文档时区**（用户在个人中心设置）
2. **请求头时区**（仅当前请求有效）
3. **UTC默认值**

### 关键代码
```javascript
// backend/middleware/timezone.js
if (req.user && req.user.timezone && isTimezoneValid(req.user.timezone)) {
  timezone = req.user.timezone;  // 用户设置优先
  timezoneSource = 'user_profile';
}
```

## 📦 依赖变更

### 前端新增依赖
```json
{
  "zustand": "^4.4.0"
}
```

## 🎯 使用场景

### 场景1：用户跨时区旅行
- 用户在美国设置时区为 `America/New_York`
- 打卡计算基于美国本地时间
- 连续打卡计数正确

### 场景2：临时切换时区测试
- 开发者通过请求头 `Accept-Timezone: Asia/Tokyo`
- 临时使用东京时区进行API测试
- 不影响用户持久化设置

## ✅ 重构检查清单

- [x] User模型添加timezone字段
- [x] Checkin模型添加timezone字段
- [x] 创建时区中间件（正确优先级）
- [x] 用户时区设置API
- [x] 打卡逻辑使用req.timezone
- [x] 徽章发放逻辑适配时区
- [x] 安装zustand依赖
- [x] 创建auth store
- [x] 迁移所有页面到Zustand
- [x] Profile页面添加时区设置UI
- [x] 移除旧的AuthContext（可选）
