# Traefik 配置命令详解

## 疑问一：这两行配置是什么意思？

```yaml
traefik.http.routers.backend.rule: Host(`localhost`) && PathPrefix(`/api`)
traefik.http.services.backend.loadbalancer.server.port: 3000
```

### 第一行：路由规则

```yaml
traefik.http.routers.backend.rule: Host(`localhost`) && PathPrefix(`/api`)
```

| 部分 | 含义 |
|------|------|
| `traefik.http` | 使用 HTTP 协议 |
| `routers` | **类型：路由器**（负责匹配规则） |
| `backend` | **名字：backend**（自定义标识） |
| `rule` | **功能：匹配规则** |
| `Host(`localhost`)` | 域名必须是 localhost |
| `PathPrefix(`/api`)` | 路径必须以 /api 开头 |
| `&&` | 逻辑与（两个条件同时满足） |

**作用：** 当请求是 `localhost/api/xxx` 时，匹配这个路由。

---

### 第二行：服务转发

```yaml
traefik.http.services.backend.loadbalancer.server.port: 3000
```

| 部分 | 含义 |
|------|------|
| `traefik.http` | 使用 HTTP 协议 |
| `services` | **类型：服务**（负责转发配置） |
| `backend` | **名字：backend**（与路由对应） |
| `loadbalancer.server.port` | **功能：负载均衡服务器的端口** |
| `3000` | 转发到容器的 3000 端口 |

**作用：** 将匹配到的请求转发到 backend 容器的 3000 端口。

---

## 疑问二：记忆口诀是什么？

### 口诀

> **"路由用 routers，服务用 services，中间名字要一致"**

### 拆解公式

```
traefik.http.[类型].[名字].[功能]
```

| 位置 | 可选值 | 说明 |
|------|--------|------|
| `traefik.http` | http / tcp / udp | 协议类型 |
| `[类型]` | routers / services / middlewares | 配置组件类型 |
| `[名字]` | 自定义（如 backend、client） | 标识名称，前后要对应 |
| `[功能]` | rule / port / auth 等 | 具体配置项 |

---

## 疑问三：三大类型是什么？

### 类型对比

| 类型 | 全称 | 作用 | 本项目例子 |
|------|------|------|-----------|
| **`routers`** | 路由器 | 负责匹配请求规则（Host、Path、Header 等） | `.rule: Host(...) && PathPrefix(...)` |
| **`services`** | 服务 | 负责负载均衡和后端转发（指定端口、协议等） | `.port: 3000` |
| **`middlewares`** | 中间件 | 负责额外处理（鉴权、限流、重试等） | 本项目未使用 |

### 关系图

```
浏览器请求
    ↓
Traefik 接收
    ↓
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   routers   │ →  │ middlewares │ →  │   services  │
│  (匹配规则)  │    │  (额外处理)  │    │  (转发后端)  │
└─────────────┘    └─────────────┘    └─────────────┘
                                           ↓
                                    backend:3000
```

---

## 疑问四：Header 是什么？

### Header 定义

**Header（请求头）是 HTTP 请求中附带的一些额外信息**，类似寄快递时写在包裹上的备注。

### HTTP 请求结构

```
POST /api/items HTTP/1.1          ← 请求行（方法 + 路径 + 版本）
Host: localhost                   ← Header（请求头）
Content-Type: application/json    ← Header（请求头）
Authorization: Bearer xxx         ← Header（请求头）
                                  ← 空行
{"name": "买牛奶"}                ← Body（请求体）
```

### 常见 Header

| Header | 作用 | 例子 |
|--------|------|------|
| **Host** | 告诉服务器你访问的域名 | `Host: localhost` |
| **Content-Type** | 告诉服务器发送的数据格式 | `Content-Type: application/json` |
| **Authorization** | 身份验证信息（Token） | `Authorization: Bearer xxx` |
| **User-Agent** | 告诉服务器你用什么浏览器 | `User-Agent: Mozilla/5.0...` |
| **Cookie** | 发送之前存储的 Cookie | `Cookie: sessionId=abc123` |

### Traefik 怎么用 Header 路由

**例子：** 根据是否有登录 Token 路由到不同服务

```yaml
# 如果请求头里有 Authorization，转发到安全服务
traefik.http.routers.secure.rule: Host(`localhost`) && Headers(`Authorization`, `Bearer`)

# 如果没有（普通请求），转发到公开服务
traefik.http.routers.public.rule: Host(`localhost`) && !Headers(`Authorization`, `Bearer`)
```

---

## 疑问五：routers 和 services 的关系

### 它们是如何对应的

```yaml
# 路由规则（名字是 backend）
traefik.http.routers.backend.rule: Host(`localhost`) && PathPrefix(`/api`)

# 转发配置（名字也是 backend）← 必须一致！
traefik.http.services.backend.loadbalancer.server.port: 3000
```

**关键点：** `routers` 和 `services` 中间的名字（`backend`）必须一致，这样 Traefik 才知道"匹配到的请求该转发给谁"。

### 完整请求流程

```
浏览器访问 localhost/api/items
              ↓
        Traefik 接收
              ↓
    ┌─────────────────────┐
    │   routers.backend   │  ← 检查规则
    │  Host=localhost?    │     ✅ 是
    │  Path=/api?         │     ✅ 是
    │  → 匹配成功！       │
    └─────────────────────┘
              ↓
    查找同名 services.backend
              ↓
    ┌─────────────────────┐
    │  services.backend   │  ← 执行转发
    │  port=3000          │     → backend容器:3000
    └─────────────────────┘
```

---

## 疑问六：client 和 backend 的路由对比

### 本项目中的两组配置

```yaml
# ========== client 前端服务 ==========
traefik.http.routers.client.rule: Host(`localhost`)
traefik.http.services.client.loadbalancer.server.port: 5173

# ========== backend 后端服务 ==========
traefik.http.routers.backend.rule: Host(`localhost`) && PathPrefix(`/api`)
traefik.http.services.backend.loadbalancer.server.port: 3000
```

### 对比表格

| 对比项 | client | backend |
|--------|--------|---------|
| **名字** | client | backend |
| **路由规则** | 只匹配 Host | 匹配 Host + Path |
| **具体规则** | `Host(`localhost`)` | `Host(`localhost`) && PathPrefix(`/api`)` |
| **转发端口** | 5173（Vite） | 3000（Node.js） |
| **匹配示例** | `localhost/` | `localhost/api/items` |

---

## 疑问七：PathPrefix 是什么意思？

### 匹配规则对比

| 规则 | 写法 | 匹配示例 |
|------|------|---------|
| **Path** | `Path(`/api`)` | 只匹配 `/api`（精确匹配） |
| **PathPrefix** | `PathPrefix(`/api`)` | 匹配 `/api` 开头的所有路径 |
| **PathStrip** | `PathStrip(`/api`)` | 匹配并移除 `/api` 前缀 |

### 实际匹配效果

```yaml
# 规则：PathPrefix(`/api`)
```

| 请求路径 | 是否匹配 |
|---------|---------|
| `/api` | ✅ 匹配 |
| `/api/items` | ✅ 匹配 |
| `/api/items/123` | ✅ 匹配 |
| `/api/users?name=xxx` | ✅ 匹配 |
| `/` | ❌ 不匹配 |
| `/about` | ❌ 不匹配 |

---

## 一句话总结

> **routers 决定"要不要"，services 决定"去哪里"，中间名字要对应，请求才能转得对。**

---

## 速记卡片

```
┌─────────────────────────────────────────┐
│  Traefik 配置速记                        │
├─────────────────────────────────────────┤
│  口诀：路由 routers，服务 services       │
│        中间名字要一致                     │
├─────────────────────────────────────────┤
│  公式：traefik.http.[类型].[名字].[功能] │
├─────────────────────────────────────────┤
│  三大类型：                              │
│    - routers（匹配规则）                 │
│    - services（转发配置）                │
│    - middlewares（额外处理）             │
├─────────────────────────────────────────┤
│  常用规则：                              │
│    - Host(`域名`)                        │
│    - PathPrefix(`/路径`)                 │
│    - Headers(`头名`, `头值`)             │
└─────────────────────────────────────────┘
```
