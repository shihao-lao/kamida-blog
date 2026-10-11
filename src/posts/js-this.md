---
title: "JavaScript 中的 this：从调用方式到箭头函数"
date: "2025-06-12"
updated: "2026-10-11"
tags: ["JavaScript", "this"]
category: "JavaScript"
excerpt: "通过严格模式下的可运行示例，解释方法调用、call/apply/bind、new 与箭头函数，并排查回调中的 this 丢失。"
---

判断 `this` 时，先找到函数的调用位置。普通函数通常由调用方式决定 `this`；箭头函数没有自己的 `this`，会沿词法作用域使用外层的值。仅看函数定义在哪个对象里，往往会得出错误结论。

## 普通函数：看调用表达式

以下示例使用严格模式，避免把不同环境中的默认绑定混在一起。

```js
"use strict";

function readName() {
  return this?.name;
}

const first = { name: "first", readName };
const second = { name: "second", readName };

console.log(first.readName()); // first
console.log(second.readName()); // second

const detached = first.readName;
console.log(detached()); // undefined：此次调用的 this 是 undefined
```

`first.readName()` 的接收者是 `first`。把函数赋给 `detached` 后再单独调用，不会保留原来的接收者；函数对象相同，调用方式已经变了。

## 独立调用与顶层 this 需要分别判断

普通函数独立调用时，严格模式下的 `this` 是 `undefined`；非严格模式下，`null` 或 `undefined` 的接收者会被替换为全局对象，基本类型会被装箱。

顶层 `this` 则取决于宿主和模块形式：

| 场景 | 顶层 this |
| --- | --- |
| 浏览器经典 script | 通常为 window |
| 浏览器或 Node.js 的 ES Module | undefined |
| Node.js CommonJS 文件 | module.exports |

因此，“Node.js 中 this 总是 global”或“回调中的 this 总是 window”都不成立。参见 [MDN 的 this 说明](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/this)。

## 显式调用：call、apply 与 bind

```js
"use strict";

function describe(prefix, suffix) {
  return prefix + this.name + suffix;
}

const user = { name: "Tom" };

console.log(describe.call(user, "你好，", "！")); // 你好，Tom！
console.log(describe.apply(user, ["你好，", "！"])); // 你好，Tom！

const greet = describe.bind(user, "你好，");
console.log(greet("！")); // 你好，Tom！
console.log(greet.call({ name: "Jerry" }, "！")); // 你好，Tom！
```

`call` 和 `apply` 立即调用函数，区别是参数传递形式；`bind` 返回新函数，并可以预先固定部分参数。对绑定函数做普通调用时，后续 `call` 不能替换已经绑定的 `this`。参见 [MDN 的 bind 说明](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/bind)。

参数与手写实现的边界可继续阅读 [call、apply 与 bind 的区别](/posts/call-apply-bind)。

## 构造调用：new 创建新的接收者

```js
function Person(name) {
  this.name = name;
}

const person = new Person("Tom");
console.log(person.name); // Tom
console.log(person instanceof Person); // true

const existing = { name: "old" };
const BoundPerson = Person.bind(existing);
const another = new BoundPerson("Jerry");

console.log(another.name); // Jerry
console.log(existing.name); // old
```

对于可构造的绑定函数，`new` 调用使用新实例，忽略先前绑定的接收者；预绑定参数仍然有效。构造函数如果显式返回另一个对象，最终结果还可能是那个对象，而不是最初创建的实例。

## 箭头函数：继承外层 this

```js
const counter = {
  value: 1,
  createReader() {
    return () => this.value;
  },
};

const read = counter.createReader();
console.log(read()); // 1
console.log(read.call({ value: 99 })); // 1
counter.value = 2;
console.log(read()); // 2
```

箭头函数继承 `createReader` 本次执行中的 `this`，不是把 `value` 的值复制下来。`call`、`apply`、`bind` 不能给箭头函数设置新的 `this`，箭头函数也不能作为构造函数。

如果把对象方法直接写成箭头函数，它不会自动绑定该对象。需要“调用者作为 this”的方法应使用普通函数或方法简写；需要沿用外层接收者的回调则可以使用箭头函数。

## 回调丢失接收者：在传递时处理

```js
"use strict";

const loader = {
  data: null,
  save(value) {
    this.data = value;
  },
};

function deliver(callback) {
  callback("文章内容");
}

// deliver(loader.save); // this 是 undefined，访问 this.data 会抛出 TypeError
deliver(loader.save.bind(loader));
console.log(loader.data); // 文章内容

deliver((value) => loader.save(value));
```

异步本身不会决定 `this`。关键仍是回调最终如何被调用。Promise 回调不会自动把 `this` 设为原对象；定时器的普通函数回调还可能受浏览器或 Node.js 宿主行为影响。

## DOM 事件：优先显式读取 currentTarget

下面是浏览器示例，需要页面已有按钮。

```js
const button = document.querySelector("button");

button?.addEventListener("click", function (event) {
  console.log(this === event.currentTarget); // true
});

button?.addEventListener("click", (event) => {
  console.log(event.currentTarget); // 注册监听器的按钮
});
```

普通 DOM 事件监听函数的 `this` 通常是注册监听器的元素，箭头函数仍使用外层 `this`。`event.target` 可能是按钮里的子元素，`event.currentTarget` 才是当前监听器所在元素；若需要在异步逻辑中使用它，先保存当前元素引用。参见 [MDN 的 currentTarget 说明](https://developer.mozilla.org/en-US/docs/Web/API/Event/currentTarget)。

React 函数组件使用闭包和 Hooks，不依赖组件实例的 `this`。React 类组件传递原型方法时可用 `bind` 或箭头函数类字段；Vue Options API 与 Composition API 的使用方式也不同，不能统一概括成“框架会绑定所有方法”。

排查时依次确认：是不是箭头函数、有没有构造调用、有没有绑定函数、调用表达式的接收者是谁、当前函数是否处于严格模式。
