---
title: "let、const 与 var：作用域、暂时性死区和重新赋值"
date: "2025-06-24"
updated: "2026-10-11"
tags: ["JavaScript", "作用域"]
category: "JavaScript"
excerpt: "区分重新声明与重新赋值，理解暂时性死区、const 对象修改和循环闭包，用可运行示例比较三种变量声明。"
---

选择变量声明方式时，先看两个问题：变量需要在哪个范围内访问，后续是否需要重新赋值。`const` 和 `let` 都具有块级作用域；`const` 限制的是变量绑定，不能让对象自动变成不可修改的数据。

## 先看区别

| 特性 | var | let | const |
| --- | --- | --- | --- |
| 作用域 | 函数作用域或全局作用域 | 块级作用域 | 块级作用域 |
| 声明前读取 | 通常为 undefined | ReferenceError | ReferenceError |
| 同一作用域重复声明 | 通常允许 | 不允许 | 不允许 |
| 重新赋值 | 允许 | 允许 | 不允许 |
| 声明时初始化 | 可以省略 | 可以省略 | 普通声明必须初始化 |

表格描述的是常见声明场景。`var` 也不能与同一作用域中的 `let`、`const` 重名；`for...of`、`for...in` 中的 `const` 由循环为每次迭代提供值，不需要手写初始化表达式。

## 作用域：大括号不一定能限制 var

```js
function inspectScope() {
  if (true) {
    var outside = 10;
    let inside = 20;
    const fixed = 30;
    console.log(inside, fixed); // 20 30
  }

  console.log(outside); // 10
  // console.log(inside); // ReferenceError
  // console.log(fixed);  // ReferenceError
}

inspectScope();
```

`var` 的边界是当前函数，`if` 代码块不会为它创建独立作用域。`let` 和 `const` 的边界则包含这个代码块。嵌套块可以声明同名变量，但内层变量会遮蔽外层变量。

```js
const label = "外层";
{
  const label = "内层";
  console.log(label); // 内层
}
console.log(label); // 外层
```

## 声明前读取：理解暂时性死区

`var` 的绑定在执行赋值语句前已经建立，并初始化为 `undefined`。常说的“提升”描述的是这个可观察行为，代码本身不会被移动。

```js
function inspectVar() {
  console.log(value); // undefined
  var value = 10;
  console.log(value); // 10
}

inspectVar();
```

`let` 和 `const` 在进入作用域时也会建立绑定，但在执行到声明并完成初始化前不能访问。这段区间叫暂时性死区（TDZ）。因此，“let 完全没有提升”不足以解释下面的行为。

```js
const value = "外层";

try {
  {
    console.log(value); // 访问内层绑定，抛出 ReferenceError
    let value = "内层";
  }
} catch (error) {
  console.log(error.name); // ReferenceError
}
```

即使外层已经有 `value`，内层声明也会从作用域开始就遮蔽它。在 TDZ 中使用 `typeof value` 同样会报错，这与对未声明标识符执行 `typeof` 得到 `"undefined"` 不同。参见 [MDN 的 let 与 TDZ 说明](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/let)。

## 重新声明和重新赋值是两回事

```js
let count = 1;
count = 2; // 重新赋值，合法
// let count = 3; // 同一作用域重复声明，SyntaxError

const limit = 10;
// limit = 20; // 重新赋值，TypeError
```

重复声明是语法层面的问题，通常在代码执行前就被发现；给 `const` 重新赋值则是在执行对应语句时抛出错误。不能把它们都写成“不可重定义”。

## const 对象为什么还能修改？

```js
const user = { name: "Tom" };
user.name = "Jerry"; // 修改对象属性，合法

const items = [];
items.push("文章"); // 修改数组内容，合法

// user = { name: "Alice" }; // 替换绑定，TypeError
```

`const` 保证变量始终引用同一个对象，不保证对象内部不变。若需要不可变更新，可以创建新对象；`Object.freeze()` 可以冻结对象自身的属性，但默认是浅冻结，嵌套对象仍需另行处理。参见 [MDN 的 const 说明](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/const)和 [Object.freeze 说明](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/freeze)。

## 循环闭包：为什么结果都是 3？

下面用函数数组演示，不依赖计时器或浏览器环境。

```js
const shared = [];
for (var i = 0; i < 3; i++) {
  shared.push(() => i);
}
console.log(shared.map((read) => read())); // [3, 3, 3]

const separate = [];
for (let j = 0; j < 3; j++) {
  separate.push(() => j);
}
console.log(separate.map((read) => read())); // [0, 1, 2]
```

第一组函数共享同一个 `i`，调用时循环已经结束；第二个循环为每次迭代提供独立的 `j` 绑定。这是作用域与闭包共同作用的结果。`const` 也适合 `for...of` 中每次迭代不重新赋值的变量。

## 顶层声明还要区分运行环境

浏览器经典脚本中的顶层 `var` 通常会成为全局对象属性，顶层 `let` 和 `const` 不会。ES Module 中的顶层变量属于模块作用域，不能把它们当成 `window` 的属性；Node.js CommonJS 文件又有自己的模块包装。参见 [MDN 的 var 作用域说明](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/var)。

日常开发可以默认使用 `const`；确实需要重新赋值时使用 `let`。阅读旧代码时，重点检查 `var` 是否跨越了预期的块边界，以及闭包是否共享了同一个变量。
