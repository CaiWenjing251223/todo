# URL 规则配置详解

## 疑问：这个项目的所有 URL 规则都是 proxy 规定的吗？

**答案：不是。**

Traefik（proxy 容器）只负责**外部请求进入**的路由规则，项目内部还有其他 URL 配置。

---

## 1. Traefik 规定的（外部入口）

**位置：** `compose.yaml` proxy 服务的 labels

```yaml
proxy:
  labels:
    # localhost → client 容器
    - "traefik.http.routers.client.rule=Host(`localhost`)"

    # localhost/api/* → backend 容器
    - "traefik.http.routers.backend.rule=Host(`localhost`) && PathPrefix(`/api`)"
```

**职责范围：** 浏览器请求 → 进入 Docker 网络的路由

```
浏览器访问 localhost
        ↓
    Traefik 拦截
        ↓
    匹配规则
        ↓
    转发到对应容器
```

---

## 2. 前端代码里写的（client → backend）

**位置：** `client/src/services/api.ts`（或类似 API 调用文件）

```typescript
// 方式一：相对路径（推荐，让浏览器自动处理）
fetch('/api/items')

// 方式二：绝对路径（容器内直接访问）
fetch('http://backend:3000/items')
```

**注意：**
- 这些 URL **不是 Traefik 规定**
- 是前端开发者写的 API 调用地址
- 开发时可以配置 proxy 做转发，生产环境需要对应后端服务

---

## 3. 后端代码/环境变量里写的（backend → db）

**位置：** 后端配置文件或环境变量

```javascript
// 示例：数据库连接字符串
const dbUrl = process.env.DATABASE_URL || 'mysql://db:3306/todo';
```

**也不是 Traefik 规定**，是后端服务连接数据库的配置。

---

## 4. 总结对比

| 数据流向 | 谁规定 | 配置位置 | 例子 |
|---------|--------|---------|------|
| 浏览器 → 容器 | **Traefik** | `compose.yaml` labels | `localhost` → client |
| client → backend | **代码写死** | `client/src/services/*.ts` | `fetch('/api/items')` |
| backend → db | **代码/环境变量** | 后端配置文件 | `mysql://db:3306` |

### 通俗比喻

- **Traefik** = 小区门卫，只管外人进哪个楼
- **前端代码里的 URL** = 住户自己记的快递地址
- **后端数据库配置** = 家里存的水电煤缴费账号

**Traefik 只管"大门"，不管"室内"！**

---

## 5. 关键问题：到底是谁在访问 backend？

这个问题容易混淆，因为有**两种方式**：

### 方式一：浏览器 → Traefik → backend（本项目使用）

```
浏览器地址栏: localhost/api/items
        ↓
    fetch('/api/items') 在浏览器执行
        ↓
    浏览器发出请求到 localhost:80/api/items
        ↓
    Traefik 拦截（匹配 /api 规则）→ 转发到 backend
```

**特点：**
- 请求**从浏览器发出**
- 使用**相对路径** `'/api/items'`（没有 http://）
- **必须经过 Traefik** 路由
- 浏览器 → 宿主机 → Traefik → backend

### 方式二：client 容器 → 直接 → backend（不走 Traefik）

```
client 容器内执行
        ↓
    fetch('http://backend:3000/items')
        ↓
    Docker 内部 DNS 解析 backend → IP
        ↓
    直接连接到 backend 容器（不经过 Traefik）
```

**特点：**
- 请求**从 client 容器内发出**
- 使用**绝对路径** `'http://backend:3000/items'`（带容器名）
- **不经过 Traefik**，容器间直接通信
- 只在 Docker 网络内部有效

---

### 本项目用的是哪种？

**方式一**（浏览器 → Traefik → backend）

**原因：**
1. 前端代码里写的是相对路径：`fetch('/api/items')`
2. 这个代码在**浏览器里执行**（不是容器内）
3. 浏览器地址是 `localhost:80`
4. 相对路径拼接后变成 `localhost:80/api/items`
5. 被 Traefik 拦截，匹配 `/api` 规则，转发到 backend

**通俗理解：**
- 浏览器是"外人"，必须从大门（Traefik）进出
- client 代码只是告诉浏览器"去帮我要这个 API"
- 浏览器自己去找 Traefik，Traefik 再去找 backend

---

## 6. 本项目的实际数据流

### 请求 frontend 页面（localhost → client）

```
┌─────────┐     localhost:80      ┌─────────┐
│ 浏览器   │ ───────────────────→ │ Traefik │ ← 规则: Host(`localhost`)
│ (外部)   │                      │ (proxy) │
└─────────┘                      └────┬────┘
                                      │
                                      ▼
                              ┌─────────────┐
                              │   client    │
                              │  (React)    │
                              │  Vite:5173  │
                              └─────────────┘
```

### 请求 backend API（浏览器 → backend）

```
浏览器执行 fetch('/api/items')
        ↓
浏览器发出请求到 localhost/api/items
        ↓
┌─────────┐     localhost/api/*   ┌─────────┐
│ 浏览器   │ ───────────────────→ │ Traefik │ ← 规则: PathPrefix(`/api`)
│ (外部)   │                      │ (proxy) │
└─────────┘                      └────┬────┘
                                      │
                                      ▼
                              ┌─────────────┐
                              │   backend   │
                              │  (Node.js)  │
                              │   :3000     │
                              └──────┬──────┘
                                     │
                                     ▼
                              ┌─────────────┐
                              │  MySQL DB   │
                              │   (db)      │
                              └─────────────┘
```

---

## 6. 常见问题

### Q: 为什么前端代码里的 `/api/items` 能访问到 backend？

**A:** 因为 Traefik 配置了 `PathPrefix(`/api`)` 规则，所有 `/api/*` 请求都会被转发到 backend 容器。

### Q: 容器内部直接访问 `http://backend:3000` 是怎么工作的？

**A:** Docker 网络会为每个容器创建 DNS 条目，`backend` 会被解析为 backend 容器的 IP 地址，**不需要 Traefik 参与**。

### Q: 如果不用 Traefik，前端怎么访问 backend？

**A:** 需要配置**开发服务器代理**，比如 Vite 的 `vite.config.ts`：

```typescript
export default {
  server: {
    proxy: {
      '/api': 'http://localhost:3000'  // 开发时转发到 backend
    }
  }
}
```
