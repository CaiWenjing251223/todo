# SQL 注入（SQL Injection）详解

## 目录
1. [什么是 SQL 注入](#什么是-sql-注入)
2. [攻击原理](#攻击原理)
3. [常见攻击方式](#常见攻击方式)
4. [为什么字符串拼接很危险](#为什么字符串拼接很危险)
5. [参数化查询如何防御](#参数化查询如何防御)
6. [最佳实践](#最佳实践)

---

## 什么是 SQL 注入

SQL 注入是一种**代码注入攻击**，攻击者通过在输入中插入恶意 SQL 代码，让数据库执行非预期的操作。

> **核心问题**：用户输入被当作 SQL 命令的一部分执行，而不是纯数据处理。

---

## 攻击原理

### 正常流程
```typescript
const userId = '123';
const sql = `SELECT * FROM users WHERE id = ${userId}`;
// 结果: SELECT * FROM users WHERE id = 123
```

### 攻击流程
```typescript
const userId = '1 OR 1=1';  // 黑客输入
const sql = `SELECT * FROM users WHERE id = ${userId}`;
// 结果: SELECT * FROM users WHERE id = 1 OR 1=1
```

**关键问题**：`1 OR 1=1` 被解析为 SQL 表达式，而不是字符串值。

---

## 常见攻击方式

### 1. 万能钥匙攻击（返回所有数据）

```typescript
// 黑客输入
const userId = '1 OR 1=1';

// 生成的 SQL
SELECT * FROM users WHERE id = 1 OR 1=1
//                        ↑__↑  ↑___↑
//                        条件1  条件2（永远为真）
```

**解析逻辑**：
- `id = 1` → 可能为真（id为1的用户）
- `1 = 1` → 永远为真
- `OR` → 只要一个为真，整体为真
- **结果**：返回表中所有用户数据

---

### 2. 注释攻击（绕过密码验证）

```typescript
// 黑客输入用户名
const username = "admin' --";
const password = "随便输";

const sql = `SELECT * FROM users WHERE username = '${username}' AND password = '${password}'`;
// 结果: SELECT * FROM users WHERE username = 'admin' --' AND password = '随便输'
//                                   ↑_________↑ ↑__↑
//                                    有效部分   注释掉后面
```

**解析结果**：
```sql
SELECT * FROM users WHERE username = 'admin'
-- 密码验证被注释掉了！
```

---

### 3. 破坏性攻击（删库）

```typescript
// 黑客输入
const userId = "1; DROP TABLE users; --";

const sql = `SELECT * FROM users WHERE id = ${userId}`;
// 结果: SELECT * FROM users WHERE id = 1; DROP TABLE users; --
//       ↑______________________________↑  ↑_______________↑
//                 查询语句                     删除表语句
```

**后果**：`users` 表被直接删除！

---

### 4. UNION 攻击（获取其他表数据）

```typescript
// 黑客输入
const userId = "1 UNION SELECT * FROM passwords";

// 生成的 SQL
SELECT * FROM users WHERE id = 1 UNION SELECT * FROM passwords
```

**后果**：返回 `users` 和 `passwords` 两张表的数据。

---

## 为什么字符串拼接很危险

### 误解：字符串在 JavaScript 中有引号

```typescript
const userId = '123';
console.log(`${userId}`);  // 输出: 123（没有引号！）
```

> `console.log` 显示的是**值的内容**，不是代码中的语法标记。

### 关键区别：生成的 SQL 语句

| 代码 | 生成的 SQL | 问题 |
|------|-----------|------|
| `` `id = ${userId}` `` | `id = 123` | 数字，无引号 |
| `` `id = ${'1 OR 1=1'}` `` | `id = 1 OR 1=1` | **表达式！** |
| `` `id = '${userId}'` `` | `id = '123'` | 字符串，有引号 |

### 即使手动加引号也不安全

```typescript
const userId = "' OR '1'='1";
const sql = `SELECT * FROM users WHERE id = '${userId}'`;
// 结果: SELECT * FROM users WHERE id = '' OR '1'='1'
//                              ↑_↑   ↑_______↑
//                              空    永远为真
```

黑客通过输入中的 `'` 闭合了你添加的引号！

---

## 参数化查询如何防御

### 正确的写法

```typescript
// 使用 ? 占位符
await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);

// 或使用命名参数
await pool.execute('SELECT * FROM users WHERE id = :id', { id: userId });
```

### 防御原理

```
┌─────────────────────────────────────────────────────────────┐
│  步骤 1: 发送 SQL 结构（不含实际值）                          │
│  SQL: SELECT * FROM users WHERE id = ?                        │
│                                                              │
│  步骤 2: 发送参数值                                           │
│  参数: ['1 OR 1=1']                                          │
│                                                              │
│  数据库处理:                                                  │
│  - ? 的位置永远被当作**纯数据**                               │
│  - 不会解析其中的 SQL 关键字（OR、DROP 等）                    │
│  - 自动转义特殊字符（'、"、\ 等）                              │
│                                                              │
│  实际执行:                                                   │
│  SELECT * FROM users WHERE id = '1 OR 1=1'                   │
│                               ↑_________↑                    │
│                            整个作为字符串值                    │
└─────────────────────────────────────────────────────────────┘
```

### 核心区别

| 方式 | 数据和命令的关系 | 安全性 |
|------|----------------|--------|
| 字符串拼接 | 混在一起 | ❌ 危险 |
| 参数化查询 | 完全分离 | ✅ 安全 |

---

## 常见误区

### 误区 1："我只是内部系统，不需要防护"

**错误！** 安全习惯比判断场景更可靠。一旦养成拼接习惯，在高风险场景也容易犯错。

### 误区 2："我对输入做了验证，可以防注入"

```typescript
// 不靠谱的验证
if (userId.includes('OR')) {  // 黑客可以用 or、Or、oR...
    throw new Error('非法输入');
}
```

**问题**：黑名单永远不完备，绕过方式太多。

### 误区 3："我用了模板字符串的转义"

```typescript
// 没用的做法
const sql = `SELECT * FROM users WHERE id = '${userId.replace(/'/g, "\\'")}'`;
```

**问题**：转义规则复杂，不同数据库有差异，容易遗漏。

---

## 最佳实践

### ✅ 必须做的

1. **永远使用参数化查询**
   ```typescript
   // ✅ 正确
   await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);
   ```

2. **使用 ORM**
   ```typescript
   // ✅ ORM 会自动处理
   await User.findByPk(userId);
   ```

3. **最小权限原则**
   - 应用数据库账号只给必要的权限
   - 不要给 `DROP`、`TRUNCATE` 等危险权限

### ❌ 禁止做的

1. **永远不要拼接用户输入**
   ```typescript
   // ❌ 危险！
   const sql = `SELECT * FROM users WHERE id = ${req.body.id}`;
   ```

2. **不要相信任何输入来源**
   - URL 参数
   - 请求体
   - 请求头
   - Cookie
   - 甚至数据库里读出的数据（二次注入）

---

## 快速检测清单

你的代码有 SQL 注入风险吗？检查以下信号：

- [ ] 代码中有 `${}` 或 `+` 拼接 SQL
- [ ] 使用了 `query()` 但没有参数化
- [ ] 对用户输入做了替换/过滤（黑名单思维）
- [ ] 动态生成表名或列名（`ORDER BY ${column}`）

---

## 总结

| 要点 | 说明 |
|------|------|
| **本质** | 用户输入被当作 SQL 命令执行 |
| **危害** | 数据泄露、数据篡改、删库 |
| **防御** | 参数化查询（`?` 占位符）|
| **原则** | 数据和命令彻底分离 |

> **黄金法则**：永远不要信任用户输入，永远使用参数化查询。

---

## 参考资料

- [OWASP SQL Injection](https://owasp.org/www-community/attacks/SQL_Injection)
- [mysql2 文档 - Using Prepared Statements](https://github.com/sidorares/node-mysql2#using-prepared-statements)