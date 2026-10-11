---
title: "call、apply 与 bind：参数、返回值和手写实现的边界"
date: "2025-05-18"
updated: "2026-10-11"
tags: ["JavaScript", "this"]
category: "JavaScript"
excerpt: "用同一组示例比较 call、apply、bind，解释参数预置、严格模式与构造调用，并给出明确标注限制的教学实现。"
---

这三个方法都与函数调用有关。`call` 和 `apply` 立即执行目标函数；`bind` 创建一个新函数，等后续调用时再执行。它们对普通函数有效，但不能改变箭头函数从外层继承的 `this`。

## 用一张表区分

| 方法 | 参数形式 | 是否立即执行 | 返回值 |
| --- | --- | --- | --- |
| fn.call(receiver, a, b) | 逐个传入 | 是 | 目标函数的返回值 |
| fn.apply(receiver, args) | 数组或类数组对象 | 是 | 目标函数的返回值 |
| fn.bind(receiver, a, b) | 逐个传入，可预置 | 否 | 新的绑定函数 |

```js
"use strict";

function total(price, quantity) {
  return this.name + "：" + price * quantity + " 元";
}

const customer = { name: "Tom" };

console.log(total.call(customer, 20, 3)); // Tom：60 元
console.log(total.apply(customer, [20, 3])); // Tom：60 元

const buyAtTwenty = total.bind(customer, 20);
console.log(buyAtTwenty(3)); // Tom：60 元
```

`bind(customer, 20)` 中的 `20` 是第一个预置参数，不需要包装成数组。后续调用的参数会接在预置参数之后。参见 [MDN 的 bind 说明](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/bind)。

## apply 的类数组与展开语法不同

```js
function add(a, b) {
  return a + b;
}

const arrayLike = { 0: 2, 1: 3, length: 2 };
console.log(add.apply(null, arrayLike)); // 5

const iterable = new Set([2, 3]);
console.log(add.call(null, ...iterable)); // 5
```

`apply` 接受有 `length` 和索引属性的类数组对象；函数调用中的展开语法要求可迭代对象。普通 `Set` 没有适合 `apply` 读取的索引和 `length`，不能直接当作参数数组。大量参数还可能触及引擎的参数数量限制，因此计算大数组的最大值时，不应默认使用 `Math.max(...largeArray)`。参见 [MDN 的 apply 说明](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/apply)。

## thisArg 不总会变成对象

```js
function strictReceiver() {
  "use strict";
  return this;
}

console.log(strictReceiver.call(null)); // null
console.log(strictReceiver.call(0)); // 0
console.log(strictReceiver.call(false)); // false
```

严格模式函数保留传入的值。非严格模式函数才会把 `null`、`undefined` 替换成全局对象，并对基本类型装箱。判断规则取决于目标函数，不能用 `thisArg ? Object(thisArg) : window` 模拟所有情况：这个写法还会错误处理 `0`、`false`、空字符串，并且依赖浏览器。参见 [MDN 的 call 说明](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/call)。

## 教学实现一：借助临时属性模拟方法调用

下面仅演示“通过对象属性调用函数”的机制，不是原生 `call` 的完整 polyfill。它不修改 `Function.prototype`，可直接在 Node.js 或浏览器中运行。

```js
function callByProperty(fn, receiver, ...args) {
  if (typeof fn !== "function") {
    throw new TypeError("fn 必须是函数");
  }

  const target = receiver == null ? globalThis : Object(receiver);
  const key = Symbol("temporaryFunction");

  Object.defineProperty(target, key, {
    value: fn,
    configurable: true,
  });

  try {
    return target[key](...args);
  } finally {
    delete target[key];
  }
}

function readName(prefix) {
  return prefix + this.name;
}

const user = { name: "Tom" };
console.log(callByProperty(readName, user, "Hello, ")); // Hello, Tom
console.log(Object.getOwnPropertySymbols(user).length); // 0
```

使用 `Symbol` 可以避免覆盖已有的同名属性，`finally` 确保目标函数抛出异常时也会清理临时属性。但冻结或不可扩展对象无法添加属性，Proxy 可能拦截操作，严格模式函数的基本类型接收者也会被错误装箱。工程代码应直接使用原生方法。

## 教学实现二：保留参数预置和普通调用

如果目标是理解 `bind` 的闭包与参数拼接，可以写一个只支持普通调用的版本。这里使用 `Reflect.apply` 处理实际调用，避免把临时属性方案的限制带进来。

```js
function bindForCall(fn, receiver, ...presetArgs) {
  if (typeof fn !== "function") {
    throw new TypeError("fn 必须是函数");
  }

  return (...laterArgs) => {
    return Reflect.apply(fn, receiver, [...presetArgs, ...laterArgs]);
  };
}

function sum(a, b, c) {
  return this.offset + a + b + c;
}

const add = bindForCall(sum, { offset: 10 }, 1, 2);
console.log(add(3)); // 16
```

返回箭头函数是为了明确限制构造调用。它没有模拟原生绑定函数的 `name`、`length`、构造能力和 `instanceof` 行为，不能称作完整的手写 `bind`。

## 原生 bind 还有构造语义

```js
function Person(name) {
  this.name = name;
}

const receiver = { name: "old" };
const BoundPerson = Person.bind(receiver, "Tom");
const person = new BoundPerson();

console.log(person.name); // Tom
console.log(receiver.name); // old
console.log(person instanceof Person); // true
```

目标函数可构造时，绑定函数也可以通过 `new` 调用；此时使用新对象作为 `this`，预置参数仍然有效。目标若是箭头函数，则不会因为 `bind` 而获得构造能力。

## 剩余参数与展开语法

```js
function collect(...args) { // 收集参数：得到数组
  return args;
}

const values = [1, 2, 3];
console.log(collect(...values)); // 展开参数：[1, 2, 3]
```

同样的 `...` 写在参数定义中是剩余参数，写在调用表达式中是展开语法。理解这个区别，就能看懂 `bind` 为什么要把预置参数和后续参数拼成同一个参数列表。

相关基础可继续阅读 [JavaScript 中的 this](/posts/js-this)。
