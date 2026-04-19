# async/await 与 Promise 完全指南

## 目录
1. [核心概念](#核心概念)
2. [Promise 详解](#promise-详解)
3. [async/await 详解](#asyncawait-详解)
4. [回调 vs Promise vs async/await](#回调-vs-promise-vs-asyncawait)
5. [new Promise 工作原理](#new-promise-工作原理)
6. [常见误区与解答](#常见误区与解答)
7. [实际应用案例](#实际应用案例)

---

## 核心概念

### 什么是 Promise？

**Promise** 是 JavaScript 的异步编程解决方案，代表一个"将来会完成的操作"。

```
┌─────────────────────────────────────────┐
│           Promise 的三种状态              │
├─────────────────────────────────────────┤
│                                         │
│   [pending] ──► [fulfilled]对应resolve (成功)      │
│      │                              │
│      └────────► [rejected]对应reject  (失败)      │
│                                         │
│   一开始是 pending，完成后变成 fulfilled  │
│   或 rejected，且状态不可再变             │
│                                         │
└─────────────────────────────────────────┘
```

### Promise 的泛型参数

```typescript
Promise<void>     // 成功时不返回数据
Promise<string>   // 成功时返回 string
Promise<number[]> // 成功时返回 number 数组
Promise<User>     // 成功时返回 User 对象
```

---

## Promise 详解

### 创建 Promise

```typescript
const p = new Promise<string>((resolve, reject) => {
    // 这个函数会立即同步执行！
    
    if (成功) {
        resolve('数据');  // 状态变为 fulfilled
    } else {
        reject(new Error('失败'));  // 状态变为 rejected
    }
});
```

### resolve 和 reject

| 函数 | 作用 | 状态变化 |
|------|------|---------|
| `resolve(value)` | 标记成功 | pending → fulfilled |
| `reject(error)` | 标记失败 | pending → rejected |

**关键点**：
- 它们是"改变 Promise 状态的函数"
- 一旦调用，Promise 状态就确定了
- 重复调用无效

```typescript
new Promise((resolve, reject) => {
    resolve('A');  // 成功
    resolve('B');  // 无效，状态已确定
    reject('C');   // 无效
});
```

### 使用 Promise

```typescript
// 【Q: p 是什么？是函数吗？】
// 【A: p 是 Promise 对象，不是函数！不能写成 p()】
// 【A: p 是通过 new Promise(...) 创建的对象】

// 方式1：.then().catch()
p.then(data => {  // 【.then() 是 Promise 的方法，注册成功回调】
    console.log('成功：', data);
}).catch(err => {  // 【.catch() 是 Promise 的方法，注册失败回调】
    console.error('失败：', err);
});

// 方式2：async/await（推荐）
async function main() {
    try {
        const data = await p;  // 【await p 等待 Promise 完成，返回数据】
        console.log('成功：', data);
    } catch (err) {
        console.error('失败：', err);
    }
}
```

---

## async/await 详解

### async 函数

**定义**：用 `async` 关键字修饰的函数，**自动返回 Promise**。

```typescript
// 普通函数
function normal() {
    return 123;  // 返回 123
}

// async 函数
async function asyncFunc() {
    return 123;  // 实际返回 Promise.resolve(123)
}

// 等价于
async function asyncFunc() {
    return Promise.resolve(123);
}
```

### await 关键字

**作用**：等待 Promise 完成，暂停当前 async 函数的执行。

```typescript
async function main() {
    console.log('A');
    
    const result = await Promise.resolve('B');
    // 函数在这里暂停，等 Promise 完成
    
    console.log(result);  // 'B'
    console.log('C');
}

main();
// 输出：A → B → C
```

### await 的阻塞范围

**重要**：`await` 只阻塞当前 async 函数，不阻塞 JavaScript 主线程！

```typescript
async function test() {
    console.log('1');
    await new Promise(r => setTimeout(r, 2000));
    console.log('2');  // 2秒后执行
}

test();
console.log('3');  // 立即执行，不会等 test()

// 输出：1 → 3 → (等2秒) → 2
```

---

## 回调 vs Promise vs async/await

### 回调风格（传统写法）

```typescript
pool.query('SELECT * FROM users', (err, results) => {
    if (err) {
        console.error(err);
        return;
    }
    console.log(results);
});
// 这行立即执行，不会等查询完成
```

**缺点**：
- 多层嵌套（回调地狱）
- 错误处理分散
- 难以用 return 返回值

### Promise 风格

```typescript
pool.query('SELECT * FROM users')
    .then(results => {
        console.log(results);
        return pool.query('SELECT * FROM orders');
    })
    .then(orders => {
        console.log(orders);
    })
    .catch(err => {
        console.error(err);
    });
```

**优点**：链式调用，错误集中处理

### async/await 风格（推荐）

```typescript
async function getData() {
    try {
        const users = await pool.query('SELECT * FROM users');
        const orders = await pool.query('SELECT * FROM orders');
        return { users, orders };
    } catch (err) {
        console.error(err);
    }
}
```

**优点**：
- 代码像同步一样顺序书写
- 错误处理用 try/catch
- 可以用 return 返回值
- 调试方便

---

## new Promise 工作原理

### 为什么需要 new Promise？

**场景**：把回调风格的 API 包装成 Promise。

```typescript
// mysql2 默认是回调风格
pool.end((err) => {
    // 回调函数
});

// 不能直接 await！
await pool.end(callback);  // ❌ 不会等待回调执行
```

### 包装过程

```typescript
// 包装成 Promise
function teardown() {
    return new Promise<void>((resolve, reject) => {
        // 这个函数立即同步执行
        
        pool.end((err) => {
            // 这是异步回调，稍后执行
            if (err) reject(err);   // 告诉 Promise 失败了
            else resolve();          // 告诉 Promise 成功了
        });
        
        // 这里同步代码立即执行完，Promise 返回（状态 pending）
    });
}

// 现在可以 await 了！
await teardown();  // ✅ 真的会等 pool.end 完成
```

### 执行时间线

```
调用 new Promise(executor)
    │
    ▼
executor 函数【同步执行】
    │
    ├── 启动异步操作（如 pool.end）
    │
    └── executor 返回
            │
            ▼
    Promise 对象返回（状态：pending）
            │
            ▼
    await 开始等待...
            │
            ▼
    异步操作完成（如 pool.end 关闭连接）
            │
            ▼
    回调函数执行
    resolve() / reject() 被调用
            │
            ▼
    Promise 状态变化
    pending → fulfilled / rejected
            │
            ▼
    await 解除，继续执行
```

---

## 常见误区与解答

### 误区1：await 会阻塞整个程序

**错误理解**：`await` 会让整个 JavaScript 停止运行。

**正确理解**：`await` 只暂停**当前 async 函数**，主线程继续运行其他代码。

```typescript
async function test() {
    await new Promise(r => setTimeout(r, 1000));
    console.log('A');
}

test();
console.log('B');  // 这行不会等 test()，立即执行！

// 输出：B → (等1秒) → A
```

### 误区2：async 函数里一定能用 await

**错误理解**：只要在 async 函数里，随便什么都能 await。

**正确理解**：`await` 后面需要是 **Promise** 或 thenable 对象。

```typescript
async function main() {
    await 123;           // ✅ 可以，但立即完成（不是 Promise 也能 await）
    await undefined;     // ✅ 可以
    await pool.end(cb);  // ❌ pool.end 返回 undefined，不会等待回调！
}
```

### 误区3：new Promise 是异步的

**错误理解**：`new Promise(...)` 会等里面的代码执行完。

**正确理解**：`new Promise` 的 **executor 函数是同步执行的**！

```typescript
console.log('1');

new Promise((resolve) => {
    console.log('2');  // 同步执行！
    setTimeout(() => {
        console.log('3');
        resolve();
    }, 1000);
});

console.log('4');

// 输出：1 → 2 → 4 → (等1秒) → 3
```

### 误区4：回调函数被"阻塞"了

**错误理解**：异步回调是被"阻塞"了，所以没执行。

**正确理解**：回调不是被阻塞，而是"排队等待"异步操作完成后执行。

```typescript
// 回调不是被阻塞
readFileAsync((data) => {
    console.log('读好了');  // 还没执行，因为文件没读完
});

// 而是：文件在后台读取，读完后回调被放入队列，事件循环调度执行
```

### 误区5：await 会等回调执行

**错误理解**：`await pool.end(callback)` 会等回调执行完。

**正确理解**：`await` 等的是函数**返回值**，不是回调。

```typescript
// ❌ 错误
await pool.end((err) => {  // pool.end 返回 undefined
    console.log('关闭完成');
});
console.log('继续');  // 这行会在"关闭完成"之前打印！

// ✅ 正确
await new Promise<void>((resolve) => {
    pool.end((err) => {
        console.log('关闭完成');
        resolve();
    });
});
console.log('继续');  // 这行一定在"关闭完成"之后
```

---

## 实际应用案例

### 案例1：把 mysql2 回调包装成 Promise

```typescript
import mysql from 'mysql2';

// 回调风格
export async function teardown(): Promise<void> {
    return new Promise<void>((resolve, reject) => {
        pool.end((err) => {
            if (err) reject(err);
            else resolve();
        });
    });
}

// 使用
await teardown();
console.log('连接已关闭');
```

### 案例2：使用 mysql2/promise（更简洁）

```typescript
import mysql from 'mysql2/promise';

// 直接返回 Promise
const pool = mysql.createPool({...});
await pool.end();  // 直接 await！
```

### 案例3：并行执行多个异步操作

```typescript
// 串行（一个接一个）
const user = await getUser();
const orders = await getOrders();
const products = await getProducts();
// 总时间 = 三者之和

// 并行（同时发起）
const [user, orders, products] = await Promise.all([
    getUser(),
    getOrders(),
    getProducts()
]);
// 总时间 = 最慢的那个
```

### 案例4：带超时的异步操作

```typescript
function fetchWithTimeout(url: string, timeout: number): Promise<any> {
    return Promise.race([
        fetch(url),
        new Promise((_, reject) => 
            setTimeout(() => reject(new Error('超时')), timeout)
        )
    ]);
}

try {
    const data = await fetchWithTimeout('https://api.example.com', 5000);
} catch (err) {
    console.error('请求失败或超时', err);
}
```

---

## 总结

| 概念 | 核心要点 |
|------|---------|
| **Promise** | 代表将来完成的操作，有三种状态 |
| **resolve/reject** | 改变 Promise 状态的函数 |
| **async 函数** | 自动返回 Promise 的函数 |
| **await** | 暂停当前 async 函数，等待 Promise |
| **new Promise** | 把回调式代码包装成 Promise |
| **异步回调** | 在后台操作完成后，通过事件循环执行 |

### 黄金法则

> 1. `await` 后面必须是 Promise（或 thenable）
> 2. `await` 只暂停当前 async 函数，不阻塞主线程
> 3. 回调风格的 API 需要用 `new Promise` 包装才能 await
> 4. `async` 函数自动返回 Promise

---

## 参考资料

- [MDN - Promise](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Promise)
- [MDN - async function](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Statements/async_function)
- [JavaScript 事件循环](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/EventLoop)