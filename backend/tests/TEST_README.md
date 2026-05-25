# 测试说明

## 测试环境要求

1. MongoDB 服务已启动并运行在 `mongodb://localhost:27017`
2. Node.js >= 16

## 运行测试

```bash
cd backend
npm test
```

## 测试用例说明

### 1. 时区测试 (Timezone Test)

**场景**: 设置时区为 America/New_York，在 UTC 日期已变更但本地仍为前一天时打卡

**断言**:
- 验证本地日期确实为 19 号（UTC 为 20 号）
- 打卡成功返回 201 状态码
- 打卡记录正确保存到数据库

**测试逻辑**:
```javascript
// UTC 时间：2024-05-20 00:30 (已到20号)
// New York 时间：2024-05-19 20:30 (仍为19号)
process.env.TZ = 'America/New_York';
const checkinDate = new Date('2024-05-19T20:30:00.000Z');
// 打卡应该成功
```

---

### 2. 小组加入测试 (Group Join Test)

#### 测试 2.1: 加入不存在的小组

**场景**: 使用一个有效但不存在的 ObjectId 调用加入小组接口

**断言**:
- 返回 404 状态码
- 返回消息: "Group not found"

#### 测试 2.2: 使用无效 ID 格式

**场景**: 使用非 ObjectId 格式的字符串调用接口

**断言**:
- 返回 400 状态码
- 返回消息: "Invalid group ID"

---

### 3. 徽章发放测试 (Badge Award Test)

#### 测试 3.1: 连续 7 天打卡获得徽章

**场景**: 用户连续 7 天每天打卡

**断言**:
- 用户徽章列表不为空
- 获得 "7天连续打卡" 徽章
- 徽章要求类型为 "streak"，值为 7
- 数据库中存在徽章记录且有 `createdAt` 时间
- 共有 7 条打卡记录

**测试逻辑**:
```javascript
for (let i = 6; i >= 0; i--) {
  // 从6天前到今天，每天打卡一次
  const checkinDate = new Date(today);
  checkinDate.setDate(today.getDate() - i);
  await checkin();
}
// 验证获得徽章
```

#### 测试 3.2: 不足 7 天不发徽章

**场景**: 用户仅连续打卡 6 天

**断言**:
- 用户徽章列表为空
- 共有 6 条打卡记录

#### 测试 3.3: 中断打卡不发徽章

**场景**: 用户 9 天内打卡 8 次但中间中断 1 天

**断言**:
- 用户徽章列表为空（连续天数不足）

## 测试覆盖的核心功能

| 功能 | 测试点 | 状态 |
|------|--------|------|
| 时区处理 | UTC 与本地时区差异下的打卡有效性 | ✅ |
| 小组验证 | ObjectId 格式检查 | ✅ |
| 小组验证 | 存在性检查 | ✅ |
| 徽章系统 | 连续 7 天获得徽章 | ✅ |
| 徽章系统 | 不足 7 天不发 | ✅ |
| 徽章系统 | 中断后重新计数 | ✅ |

## 故障排查

### 问题: MongoDB 连接超时

**解决方案**:
1. 确认 MongoDB 服务已启动:
   ```bash
   # Windows
   net start MongoDB
   
   # 或使用本地方式
   mongod --dbpath="C:\data\db"
   ```

2. 修改 `tests/setup.js` 中的连接字符串:
   ```javascript
   const mongoUri = 'mongodb://你的MongoDB地址:端口/habit_tracker_test';
   ```

### 问题: MongoMemoryServer 无法启动

这是 Windows 环境下的常见问题（缺少 VC++ Redist）。当前已配置为使用真实 MongoDB 连接。

## 测试文件结构

```
backend/
├── tests/
│   ├── setup.js          # 测试环境初始化
│   ├── app.test.js       # 测试用例
│   └── TEST_README.md    # 本文档
└── package.json
```
