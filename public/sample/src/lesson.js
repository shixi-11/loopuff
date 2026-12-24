// src/language-error.js
var LessonError = class extends Error {
  constructor(code, position = 0) {
    super(code);
    this.code = code;
    this.position = position;
  }
};

// src/language-parser.js
var reserved = /* @__PURE__ */ new Set(["let", "log", "if", "then", "else", "for", "in", "while", "loop", "continue", "break", "sync", "fn", "return", "true", "false", "and", "or", "not"]);
var precedence = /* @__PURE__ */ new Map([["or", 1], ["and", 2], ["==", 3], ["!=", 3], ["<", 4], ["<=", 4], [">", 4], [">=", 4], ["+", 5], ["-", 5], ["*", 6], ["/", 6], ["%", 6]]);
var arithmetic = { "+": "add", "-": "subtract", "*": "multiply", "/": "divide", "%": "remainder" };
function compile(source) {
  const program = parse(source);
  validate(program, /* @__PURE__ */ new Set(), {});
  return program;
}
function parse(source) {
  if (typeof source !== "string" || source.length > 4096) throw new LessonError("limit");
  const tokens = [];
  let offset = 0;
  while (offset < source.length) {
    if (/\s/.test(source[offset])) {
      offset++;
      continue;
    }
    if (source.startsWith("//", offset)) {
      offset = source.indexOf("\n", offset);
      if (offset < 0) break;
      continue;
    }
    const match = /^(\d+|[A-Za-z_][A-Za-z_0-9]*|\.\.=|\.\.|<-|==|!=|<=|>=|[+\-*/%().=;,{}\[\]<>!?&|])/.exec(source.slice(offset));
    if (!match) throw new LessonError("subset", offset);
    tokens.push({ value: match[0], position: offset, end: offset + match[0].length });
    offset += match[0].length;
    if (tokens.length > 2048) throw new LessonError("limit", offset);
  }
  let cursor = 0, depth = 0, count = 0;
  const peek = (ahead = 0) => tokens[cursor + ahead]?.value;
  const position = () => tokens[cursor]?.position ?? source.length;
  const fail = (code) => {
    throw new LessonError(code, position());
  };
  const take = (value3) => {
    if (peek() !== value3) fail("syntax");
    return tokens[cursor++];
  };
  const optional = (value3) => peek() === value3 ? (cursor++, true) : false;
  const name = () => {
    const value3 = peek();
    if (!/^[A-Za-z_]\w*$/.test(value3 || "") || reserved.has(value3)) fail("syntax");
    cursor++;
    return value3;
  };
  const mark = (start, node) => Object.assign(node, { span: { start, end: tokens[cursor - 1]?.end ?? start } });
  function nested(fn) {
    if (++depth > 64) fail("limit");
    try {
      return fn();
    } finally {
      depth--;
    }
  }
  const lineBreak = () => cursor > 0 && cursor < tokens.length && source.slice(tokens[cursor - 1].end, tokens[cursor].position).includes("\n");
  function block() {
    return nested(() => {
      take("{");
      const body2 = sequence("}");
      take("}");
      return body2;
    });
  }
  function body(node, key) {
    if (peek() === "{") {
      node[key] = block();
      return;
    }
    if (peek() === "while" || peek() === "for" || /^[A-Za-z_]\w*$/.test(peek() || "") && peek(1) === "=") fail("syntax");
    node[key] = nested(() => [statement(true)]);
    node.bare = [...node.bare || [], key];
  }
  function argumentsList() {
    take("(");
    const values = [];
    if (peek() !== ")") do {
      values.push(expression());
    } while (optional(","));
    take(")");
    return values;
  }
  function value2() {
    return nested(() => {
      const start = position();
      let node;
      if (optional("(")) {
        node = expression();
        take(")");
        node = { ...node, grouped: true };
      } else if (optional("[")) {
        const values = [];
        if (peek() !== "]") do {
          values.push(expression());
        } while (optional(","));
        take("]");
        node = { type: "list", values };
      } else if (peek() === "loop") {
        take("loop");
        take("(");
        const names = [], values = [];
        if (peek() !== ")") do {
          names.push(name());
          take("=");
          values.push(expression());
        } while (optional(","));
        take(")");
        node = { type: "loop", names, values, body: block() };
      } else if (peek() === "-" || peek() === "not") {
        const op = peek();
        cursor++;
        node = { type: "unary", op, expr: value2() };
      } else if (/^\d+$/.test(peek() || "")) {
        const number2 = Number(tokens[cursor++].value);
        if (!Number.isSafeInteger(number2) || number2 > 1e6) fail("limit");
        node = { type: "number", value: number2 };
      } else if (peek() === "true" || peek() === "false") {
        node = { type: "boolean", value: peek() === "true" };
        cursor++;
      } else node = { type: "name", name: name() };
      node = mark(start, node);
      while (peek() === "(" && !lineBreak()) node = mark(start, { type: "call", callee: node, args: argumentsList() });
      return node;
    });
  }
  function expression(min = 0) {
    let left = value2();
    while (precedence.has(peek()) && precedence.get(peek()) >= min) {
      const op = peek(), rank = precedence.get(op);
      cursor++;
      const right = expression(rank + 1);
      left = mark(left.span.start, { type: arithmetic[op] || (rank <= 2 ? "logical" : "compare"), op, left, right });
    }
    return left;
  }
  function statement(alone = false) {
    if (++count > 256) fail("limit");
    const start = position(), close = () => {
      if (!alone) optional(";");
    };
    let node;
    if (optional("let")) {
      const names = [name()], commas = [];
      while (peek() === ",") {
        commas.push(position());
        cursor++;
        names.push(name());
      }
      node = names.length === 1 && optional("=") ? { type: "bind", name: names[0], expr: expression() } : { type: "channel", names, commas };
      if (!alone && !optional(";") && !["}", "|", void 0].includes(peek()) && !lineBreak()) take(";");
    } else if (peek() === "fn" || peek() === "sync") {
      const sync = optional("sync");
      take("fn");
      const id = name();
      take("(");
      const params = [];
      if (peek() !== ")") do {
        params.push(name());
      } while (optional(","));
      take(")");
      if (new Set(params).size !== params.length) fail("syntax");
      node = { type: "function", name: id, params, sync, body: block() };
      close();
    } else if (optional("if")) {
      const condition = expression();
      take("then");
      node = { type: "if", condition, yes: [], no: [] };
      body(node, "yes");
      if (optional("else")) {
        if (peek() === "if") node.no = nested(() => [statement(true)]);
        else body(node, "no");
      }
      close();
    } else if (optional("while")) {
      const condition = expression();
      node = { type: "while", condition, body: block() };
      close();
    } else if (optional("for")) {
      const id = name();
      take("in");
      let iterable = expression();
      if (peek() === ".." || peek() === "..=") {
        const inclusive = peek() === "..=";
        cursor++;
        iterable = { type: "range", start: iterable, end: expression(), inclusive };
      }
      node = { type: "for", name: id, iterable, body: block() };
      close();
    } else if (optional("return")) {
      const reply = optional("!");
      node = { type: "return", reply, expr: expression() };
      close();
    } else if (optional("break")) {
      node = { type: "break", expr: [";", "}", "|", "else", void 0].includes(peek()) || lineBreak() ? null : expression() };
      close();
    } else if (optional("continue")) {
      node = { type: "continue", values: argumentsList() };
      close();
    } else if (peek() === "{") {
      node = { type: "block", body: block() };
      close();
    } else if (optional("?")) {
      take("(");
      const bindings = [];
      do {
        const id = name();
        take("<-");
        bindings.push({ name: id, channel: expression() });
      } while (optional("&"));
      take(")");
      if (new Set(bindings.map((x) => x.name)).size !== bindings.length) fail("syntax");
      node = { type: "receive", bindings, body: [] };
      body(node, "body");
      close();
    } else if (/^[A-Za-z_]\w*$/.test(peek() || "") && peek(1) === "=") {
      const id = name();
      take("=");
      node = { type: "assign", name: id, expr: expression() };
      close();
    } else {
      const expr = expression();
      if (optional(".")) {
        if ((expr.left || expr.type === "unary") && !expr.grouped) fail("subset");
        take("log");
        take("(");
        take(")");
        node = { type: "log", expr };
      } else if (optional("!")) node = { type: "send", channel: expr, expr: expression() };
      else node = { type: "expression", expr };
      close();
    }
    return mark(start, node);
  }
  function sequence(end) {
    const branches = [[]];
    while (cursor < tokens.length && peek() !== end) {
      if (optional("|")) {
        if (!branches.at(-1).length) fail("syntax");
        branches.push([]);
      } else {
        const node = statement();
        branches.at(-1).push(node);
        if (tokens[cursor - 1].value !== ";" && cursor < tokens.length && peek() !== end && peek() !== "|") node.open = true;
      }
    }
    if (branches.length > 1) {
      if (!branches.at(-1).length) fail("syntax");
      return [{ type: "parallel", branches, span: { start: branches[0][0].span.start, end: branches.at(-1).at(-1).span.end } }];
    }
    return branches[0];
  }
  const program = sequence(void 0);
  if (!program.length) fail("syntax");
  const stack = [[program, 0]];
  while (stack.length) {
    const [item, level] = stack.pop();
    if (level > 100) fail("limit");
    if (item && typeof item === "object") {
      for (const child of Object.values(item)) if (child && typeof child === "object") stack.push([child, level + 1]);
    }
  }
  return program;
}
function validate(nodes, names, context) {
  const error = (code, node) => {
    throw new LessonError(code, node.span?.start || 0);
  };
  const returnsAll = (body) => {
    const last = body.at(-1);
    if (!last) return false;
    return last.type === "return" && !last.reply || last.type === "block" && returnsAll(last.body) || last.type === "if" && returnsAll(last.yes) && returnsAll(last.no);
  };
  function check(node, known = names) {
    if (!node) return;
    if (node.type === "name") {
      if (!known.has(node.name)) error("name", node);
      return;
    }
    if (node.type === "loop") {
      node.values.forEach((value2) => check(value2, known));
      if (new Set(node.names).size !== node.names.length) error("syntax", node);
      validate(node.body, /* @__PURE__ */ new Set([...known, ...node.names]), { ...context, loop: true, loopTailEligible: true, state: node.names, arm: false, tailCarry: null });
      return;
    }
    if (node.type === "range") {
      check(node.start, known);
      check(node.end, known);
      return;
    }
    for (const key of ["expr", "left", "right", "callee"]) if (node[key]) check(node[key], known);
    for (const key of ["values", "args"]) if (node[key]) node[key].forEach((value2) => check(value2, known));
  }
  for (const [index, node] of nodes.entries()) {
    const loopTail = context.loopTailEligible && index === nodes.length - 1;
    switch (node.type) {
      case "bind":
        check(node.expr);
        names.add(node.name);
        break;
      case "channel":
        node.names.forEach((name) => names.add(name));
        break;
      case "assign":
        if (!names.has(node.name)) error("name", node);
        if (context.forBindings?.some((binding) => binding.name === node.name && binding.collides)) error("bindingScope", node);
        if (context.arm && !context.tailCarry?.has(node.name)) error("bindingScope", node);
        check(node.expr);
        break;
      case "block":
        validate(node.body, names, { ...context, loopTailEligible: loopTail });
        break;
      case "parallel":
        if (context.sync || context.reply || context.loop) error("subset", node);
        node.branches.forEach((branch) => validate(branch, new Set(names), { ...context, arm: false, tailCarry: null }));
        break;
      case "if":
        check(node.condition);
        for (const branch of [node.yes, node.no]) validate(branch, new Set(names), { ...context, arm: true, loopTailEligible: loopTail, tailCarry: loopTail ? new Set(names) : null });
        break;
      case "while":
        check(node.condition);
        validate(node.body, new Set(names), { ...context, loop: true, loopTailEligible: true, arm: false, state: null, tailCarry: null });
        break;
      case "for":
        check(node.iterable);
        validate(node.body, /* @__PURE__ */ new Set([...names, node.name]), { ...context, loop: true, loopTailEligible: true, arm: false, state: null, tailCarry: null, forBindings: [...context.forBindings || [], { name: node.name, collides: names.has(node.name) }] });
        break;
      case "function": {
        names.add(node.name);
        const returns = [];
        const scan = (value2) => {
          if (!value2 || typeof value2 !== "object") return;
          if (value2.type === "function") return;
          if (value2.type === "return") returns.push(value2.reply);
          for (const child of Object.values(value2)) if (child && typeof child === "object") scan(child);
        };
        scan(node.body);
        if (returns.includes(true) && returns.includes(false)) error("type", node);
        node.async = returns.includes(true) || !returns.length;
        if (node.sync && node.async) error("type", node);
        if (!node.async && !returnsAll(node.body)) error("type", node);
        validate(node.body, /* @__PURE__ */ new Set([...names, ...node.params]), { fn: true, sync: !node.async, reply: node.async, loop: false, arm: false });
        break;
      }
      case "return":
        if (!context.fn) error("syntax", node);
        check(node.expr);
        break;
      case "break":
        if (!context.loop || !context.state && node.expr) error("syntax", node);
        check(node.expr);
        break;
      case "continue":
        if (!context.state || node.values.length !== context.state.length) error("syntax", node);
        node.values.forEach((value2) => check(value2));
        break;
      case "send":
        if (context.sync) error("subset", node);
        check(node.channel);
        check(node.expr);
        break;
      case "receive":
        if (context.sync) error("subset", node);
        node.bindings.forEach((binding) => check(binding.channel));
        validate(node.body, /* @__PURE__ */ new Set([...names, ...node.bindings.map((binding) => binding.name)]), { ...context, loop: false, state: null, forBindings: null, arm: false, tailCarry: null });
        break;
      default:
        check(node.expr);
    }
  }
}

// src/language-runtime.js
var union = (...items) => new Set(items.flatMap((item) => [...item || []]));
var value = (data, concepts = []) => ({ data, concepts: new Set(concepts), dataConcepts: new Set(concepts), inputs: /* @__PURE__ */ new Set() });
var derive = (v, extra = []) => ({ ...v, concepts: union(v.concepts, extra), dataConcepts: union(v.dataConcepts, extra), ...v.shapeConcepts ? { shapeConcepts: union(v.shapeConcepts, extra), shapeDataConcepts: union(v.shapeDataConcepts, extra) } : {} });
var controlled = (v, extra) => ({ ...v, concepts: union(v.concepts, extra), ...v.shapeConcepts ? { shapeConcepts: union(v.shapeConcepts, extra) } : {} });
var computed = (data, concepts, operands) => ({ ...value(data), concepts: union(concepts, ...operands.map((v) => v.concepts)), dataConcepts: union(concepts, ...operands.map((v) => v.dataConcepts)), inputs: union(...operands.map((v) => v.inputs)), ...operands.some((v) => v.invocations) ? { invocations: union(...operands.map((v) => v.invocations)) } : {} });
var control = (flow, ...extra) => ({ ...flow, concepts: union(flow.concepts, ...extra) });
function run(source, { trace = false, provenance = false } = {}) {
  const program = compile(source), logs = [], outputs = [], calls = [], queue = [], waiting = [];
  let steps = 0, callCount = 0, channelCount = 0, messageCount = 0, printedSize = 0, bindingId = 0, receiveId = 0, functionCount = 0;
  const jointInputs = [], events = [], messageTokens = /* @__PURE__ */ new Map();
  let truncated = false, messageSerial = 0, requestSerial = 0;
  const snapshot = (data) => {
    let remaining = 192;
    const visit = (item, depth = 0) => {
      if (remaining < 4) return "\u2026";
      if (Array.isArray(item)) {
        if (depth >= 4) {
          remaining -= 3;
          return "[\u2026]";
        }
        remaining -= 2;
        const parts = [];
        for (let index = 0; index < item.length; index++) {
          if (index >= 16 || remaining < 4) {
            parts.push("\u2026");
            break;
          }
          if (index) remaining -= 2;
          parts.push(visit(item[index], depth + 1));
        }
        return "[" + parts.join(", ") + "]";
      }
      const printed = item?.kind === "channel" ? "@" + item.id : item?.kind === "function" ? item.node.name + "(\u2026)" : String(item);
      const result = printed.length > remaining ? printed.slice(0, remaining - 1) + "\u2026" : printed;
      remaining -= result.length;
      return result;
    };
    return visit(data);
  };
  const record = (type, node, fields = {}, env, flow) => {
    if (!trace) return;
    if (events.length >= 512) {
      truncated = true;
      return;
    }
    const event = { type, sequence: events.length + 1, context: flow?.callId || fields.context || 0, start: node?.span?.start ?? 0, end: node?.span?.end ?? 0, ...fields };
    for (const key of ["value", "left", "right"]) if (Object.hasOwn(event, key)) event[key] = type === "log" && key === "value" ? event[key] : snapshot(event[key]);
    for (const key of ["values", "args"]) if (event[key]) event[key] = event[key].map((value2) => snapshot(value2));
    if (env) {
      event.references = channelBindings(env);
      event.names = scalarNames(env);
      event.bindingIds = Object.fromEntries(Object.keys(event.names).map((name) => [name, env.get(name).bindingId]));
    }
    events.push(event);
  };
  const bind = (v, id = ++bindingId) => ({ ...v, bindingId: id });
  const argumentKeys = /* @__PURE__ */ new Map(), argumentObjects = /* @__PURE__ */ new WeakMap();
  function argumentIdentity(data) {
    if (data && typeof data === "object" && argumentObjects.has(data)) return argumentObjects.get(data);
    const parts = Array.isArray(data) ? ["list", ...data.map(argumentIdentity)] : data?.kind === "channel" ? ["channel", data.id] : data?.kind === "function" ? ["function", data.identity, ...data.bound.map((v) => argumentIdentity(v.data))] : [typeof data, data];
    const key = JSON.stringify(parts);
    if (!argumentKeys.has(key)) argumentKeys.set(key, argumentKeys.size + 1);
    const id = argumentKeys.get(key);
    if (data && typeof data === "object") argumentObjects.set(data, id);
    return id;
  }
  const fromInvocation = (v, id) => ({ ...v, invocations: union(v.invocations, [id]), ...v.elements ? { elementInvocations: union(v.elementInvocations, [id]) } : {} });
  const spend = (node) => {
    if (++steps > 2e4) throw new LessonError("limit", node?.span?.start || 0);
  };
  const fail = (code, node) => {
    throw new LessonError(code, node?.span?.start || 0);
  };
  const integer = (n, node) => {
    if (!Number.isSafeInteger(n) || Math.abs(n) > 1e6) fail("limit", node);
    return n;
  };
  const numeric = (v, node) => {
    if (typeof v.data !== "number") fail("type", node);
    return v.data;
  };
  const boolean = (v, node) => {
    if (typeof v.data !== "boolean") fail("type", node);
    return v.data;
  };
  const channel = (v, node) => {
    if (v.data?.kind !== "channel") fail("type", node);
    return v.data;
  };
  const fresh = (single = false) => ({ kind: "channel", id: ++channelCount, messages: [], single, spent: false });
  const scalarNames = (env) => Object.fromEntries([...env].filter(([, v]) => typeof v.data === "number" || typeof v.data === "boolean").map(([name, v]) => [name, v.data]));
  const channelBindings = (env) => [...env].filter(([, v]) => v.data?.kind === "channel").map(([name, v]) => ({ name, channel: v.data.id, bindingId: v.bindingId }));
  const carry = (outer, inner, keys) => {
    for (const key of keys) if (inner.has(key) && inner.get(key).bindingId === outer.get(key)?.bindingId) outer.set(key, inner.get(key));
  };
  function display(data, node) {
    let size = 0;
    const add = (part) => {
      size += part.length;
      if (size > 4096 || printedSize + size > 16e3) fail("limit", node);
      return part;
    };
    const format = (item) => {
      if (Array.isArray(item)) return add("[ ") + item.map((child) => format(child) + add(" ")).join("") + add("]");
      if (typeof item !== "number" && typeof item !== "boolean") fail("subset", node);
      return add(String(item));
    };
    const printed = format(data);
    printedSize += size;
    return printed;
  }
  function* expression(node, env, flow) {
    spend(node);
    if (node.type === "number" || node.type === "boolean") return value(node.value, [node.type]);
    if (node.type === "name") {
      const bound = env.get(node.name);
      if (!bound) fail("name", node);
      return derive(bound, ["name", "bind"]);
    }
    if (node.type === "list") {
      if (node.values.length > 256) fail("limit", node);
      const values = [];
      for (const item of node.values) values.push(yield* expression(item, env, flow));
      return { ...computed(values.map((v) => v.data), ["list"], values), elements: values, shapeConcepts: /* @__PURE__ */ new Set(["list"]), shapeDataConcepts: /* @__PURE__ */ new Set(["list"]), shapeInputs: /* @__PURE__ */ new Set() };
    }
    if (node.type === "unary") {
      const v = yield* expression(node.expr, env, flow);
      return computed(node.op === "-" ? integer(-numeric(v, node), node) : !boolean(v, node), ["unary"], [v]);
    }
    if (node.type === "call") {
      const callee = yield* expression(node.callee, env, flow), fn = callee.data;
      if (fn?.kind !== "function") fail("type", node);
      const args = [...fn.bound];
      for (const arg of node.args) args.push(yield* expression(arg, env, flow));
      if (args.length > fn.node.params.length) fail("arity", node);
      if (args.length < fn.node.params.length) return { ...callee, data: { ...fn, bound: args } };
      if (flow.depth >= 32 || ++callCount > 1024) fail("limit", node);
      const callEnv = new Map(fn.closure);
      fn.node.params.forEach((name, index) => callEnv.set(name, bind(args[index])));
      const invocation = callCount, callArgs = provenance ? args.map((v) => argumentIdentity(v.data)) : void 0;
      const next = control({ ...flow, depth: flow.depth + 1, callId: invocation }, callee.concepts, ["call"]);
      if (fn.node.async) {
        if (flow.sync) fail("subset", node);
        const reply = fresh(true);
        record("call", node, { name: fn.node.name, kind: "reply", invocation, args: args.map((v) => v.data), replyChannel: reply.id }, env, flow);
        yield { kind: "fork", tasks: [execute(fn.node.body, callEnv, { ...next, reply, sync: false })] };
        const [answer] = yield { kind: "receive", channels: [reply], span: node.span, names: [], reply: true, context: flow.callId || 0, request: trace ? ++requestSerial : 0, references: trace ? channelBindings(env) : [], scalarNames: trace ? scalarNames(env) : {}, scalarBindings: trace ? Object.fromEntries([...env].filter(([, v]) => typeof v.data === "number" || typeof v.data === "boolean").map(([name, v]) => [name, v.bindingId])) : {} };
        calls.push({ ...node.span, kind: "reply", ...provenance ? { invocation, definition: fn.identity, args: callArgs } : {} });
        record("call-result", node, { name: fn.node.name, kind: "reply", invocation, value: answer.data }, env, flow);
        const returned2 = controlled(derive(answer, union(callee.dataConcepts, ["call"])), callee.concepts);
        return provenance ? fromInvocation(returned2, invocation) : returned2;
      }
      record("call", node, { name: fn.node.name, kind: "sync", invocation, args: args.map((v) => v.data) }, env, flow);
      const result2 = yield* execute(fn.node.body, callEnv, { ...next, reply: null, sync: true });
      if (result2?.kind !== "return") fail("type", node);
      calls.push({ ...node.span, kind: "sync", ...provenance ? { invocation, definition: fn.identity, args: callArgs } : {} });
      record("call-result", node, { name: fn.node.name, kind: "sync", invocation, value: result2.value.data }, env, flow);
      const returned = controlled(derive(result2.value, union(callee.dataConcepts, ["call"])), callee.concepts);
      return provenance ? fromInvocation(returned, invocation) : returned;
    }
    if (node.type === "loop") {
      const state = new Map(env), keys = [...env.keys()].filter((name) => !node.names.includes(name));
      for (let i = 0; i < node.names.length; i++) state.set(node.names[i], bind(yield* expression(node.values[i], env, flow)));
      for (; ; ) {
        spend(node);
        const inner = new Map(state), result2 = yield* execute(node.body, inner, control(flow, ["loop"]));
        if (result2?.kind === "return") fail("subset", node);
        if (result2?.kind === "break") {
          carry(env, inner, keys);
          return derive(result2.value, ["loop"]);
        }
        if (result2?.kind !== "continue") fail("subset", node);
        node.names.forEach((name, index) => state.set(name, bind(result2.values[index], state.get(name).bindingId)));
        carry(state, inner, keys);
      }
    }
    const left = yield* expression(node.left, env, flow), right = yield* expression(node.right, env, flow);
    const concepts = union(left.concepts, right.concepts, [node.type]);
    let result;
    if (node.type === "logical") {
      const a = boolean(left, node), b = boolean(right, node);
      result = node.op === "and" ? a && b : a || b;
    } else if (node.type === "compare") {
      if (node.op === "==" || node.op === "!=") {
        if ([left.data, right.data].some((v) => v && typeof v === "object")) fail("subset", node);
        const same = JSON.stringify(left.data) === JSON.stringify(right.data);
        result = node.op === "==" ? same : !same;
      } else {
        const a = numeric(left, node), b = numeric(right, node);
        result = node.op === "<" ? a < b : node.op === "<=" ? a <= b : node.op === ">" ? a > b : a >= b;
      }
    } else {
      const a = numeric(left, node), b = numeric(right, node);
      if ((node.op === "/" || node.op === "%") && b === 0) fail("zeroDivision", node);
      result = integer(node.op === "+" ? a + b : node.op === "-" ? a - b : node.op === "*" ? a * b : node.op === "/" ? Math.trunc(a / b) : a % b, node);
    }
    record("calculate", node, { operator: node.op, left: left.data, right: right.data, value: result }, env, flow);
    return { ...computed(result, [node.type], [left, right]), concepts };
  }
  function* execute(nodes, env, flow) {
    for (const node of nodes) {
      spend(node);
      switch (node.type) {
        case "bind":
        case "assign": {
          const v = yield* expression(node.expr, env, flow);
          env.set(node.name, bind(controlled(derive(v, union(["bind"], node.type === "assign" ? ["assign"] : [])), flow.concepts), node.type === "assign" ? env.get(node.name).bindingId : void 0));
          record(node.type, node, { name: node.name, bindingId: env.get(node.name).bindingId, value: v.data, ...v.data?.kind === "channel" ? { channel: v.data.id } : {} }, env, flow);
          break;
        }
        case "channel":
          for (const name of node.names) {
            env.set(name, bind(value(fresh(), union(flow.concepts, ["channel", "bind"]))));
            record("channel", node, { name, bindingId: env.get(name).bindingId, channel: env.get(name).data.id }, env, flow);
          }
          break;
        case "function": {
          const closure = new Map(env), fn = bind(value({ kind: "function", node, closure, bound: [], ...provenance ? { identity: ++functionCount } : {} }, ["function"]));
          closure.set(node.name, fn);
          env.set(node.name, fn);
          record("function", node, { name: node.name, params: node.params, kind: node.async ? "reply" : "sync" }, env, flow);
          break;
        }
        case "expression":
          yield* expression(node.expr, env, flow);
          break;
        case "log": {
          const v = yield* expression(node.expr, env, flow);
          if (v.data && typeof v.data === "object" && !Array.isArray(v.data)) fail("subset", node);
          if (logs.length >= 256) fail("limit", node);
          const printed = display(v.data, node);
          logs.push(printed);
          const dataConcepts = union(v.dataConcepts);
          if (jointInputs.some((group) => group.every((input) => v.inputs.has(input)))) dataConcepts.add("join");
          outputs.push({ ...node.span, value: printed, names: scalarNames(env), concepts: [...union(v.concepts, flow.concepts)].sort(), dataConcepts: [...dataConcepts].sort(), ...provenance ? { invocations: [...v.invocations || []] } : {} });
          record("log", node, { value: printed, index: logs.length - 1 }, env, flow);
          break;
        }
        case "block": {
          const result = yield* execute(node.body, env, flow);
          if (result) return result;
          break;
        }
        case "parallel": {
          const next = control(flow, ["parallel"]);
          yield { kind: "fork", tasks: node.branches.map((branch) => execute(branch, new Map(env), next)) };
          break;
        }
        case "if": {
          const condition = yield* expression(node.condition, env, flow), branch = boolean(condition, node) ? node.yes : node.no;
          record("branch", node.condition, { value: condition.data }, env, flow);
          const branchFlow = control(flow, condition.concepts, ["if"]);
          const inner = new Map(env), result = yield* execute(branch, inner, branchFlow);
          carry(env, inner, [...env.keys()]);
          if (result) return result;
          const exits = (body) => body.some((item) => ["return", "break", "continue"].includes(item.type) || item.type === "block" && exits(item.body) || item.type === "if" && (exits(item.yes) || exits(item.no)));
          if (exits(node.yes) || exits(node.no)) flow.concepts = union(flow.concepts, branchFlow.concepts);
          break;
        }
        case "while": {
          const keys = [...env.keys()];
          for (; ; ) {
            spend(node);
            const condition = yield* expression(node.condition, env, flow);
            const active = boolean(condition, node);
            record("while", node.condition, { value: active }, env, flow);
            if (!active) break;
            const inner = new Map(env), result = yield* execute(node.body, inner, control(flow, condition.concepts, ["while"]));
            carry(env, inner, keys);
            if (result?.kind === "return") return result;
            if (result?.kind === "break") break;
            if (result?.kind === "continue") fail("subset", node);
          }
          break;
        }
        case "for": {
          let iterable;
          if (node.iterable.type === "range") {
            const a = yield* expression(node.iterable.start, env, flow), b = yield* expression(node.iterable.end, env, flow);
            const start = numeric(a, node), end = numeric(b, node) + (node.iterable.inclusive ? 1 : 0), length = Math.max(0, end - start);
            if (length > 256) fail("limit", node);
            const elements = Array.from({ length }, (_, index) => computed(start + index, ["range"], [a, b]));
            const range = computed(elements.map((v) => v.data), ["range"], [a, b]);
            iterable = { ...range, elements, shapeConcepts: range.concepts, shapeDataConcepts: range.dataConcepts, shapeInputs: range.inputs };
          } else iterable = yield* expression(node.iterable, env, flow);
          if (!Array.isArray(iterable.data)) fail("type", node);
          if (iterable.data.length > 256) fail("limit", node);
          record("list", node, { name: node.name, value: iterable.data }, env, flow);
          const keys = [...env.keys()].filter((name) => name !== node.name);
          for (const [index, item] of iterable.data.entries()) {
            const shape = iterable.shapeConcepts || /* @__PURE__ */ new Set();
            spend(node);
            const inner = new Map(env), next = control(flow, shape, ["for"]);
            const element = derive(iterable.elements?.[index] || value(item), ["for"]);
            inner.set(node.name, bind({ ...controlled(element, shape), dataConcepts: union(element.dataConcepts, iterable.shapeDataConcepts), inputs: union(element.inputs, iterable.shapeInputs), ...provenance ? { invocations: union(element.invocations, iterable.elementInvocations), ...element.elements ? { elementInvocations: union(element.elementInvocations, iterable.elementInvocations) } : {} } : {} }));
            record("iteration", node, { name: node.name, value: item, index }, inner, flow);
            const result = yield* execute(node.body, inner, next);
            carry(env, inner, keys);
            if (result?.kind === "return") return result;
            if (result?.kind === "break") break;
            if (result?.kind === "continue") fail("subset", node);
          }
          break;
        }
        case "return": {
          const v = yield* expression(node.expr, env, flow), answer = controlled(v, flow.concepts);
          if (node.reply) {
            if (!flow.reply) fail("type", node);
            send(flow.reply, derive(answer, ["reply"]), node, flow, env);
            yield { kind: "tick" };
            break;
          }
          record("return", node, { value: answer.data }, env, flow);
          return { kind: "return", value: answer };
        }
        case "break": {
          const v = node.expr ? yield* expression(node.expr, env, flow) : value(null);
          return { kind: "break", value: controlled(v, flow.concepts) };
        }
        case "continue": {
          const values = [];
          for (const item of node.values) {
            const v = yield* expression(item, env, flow);
            values.push(controlled(v, flow.concepts));
          }
          return { kind: "continue", values };
        }
        case "send": {
          const target = yield* expression(node.channel, env, flow), v = yield* expression(node.expr, env, flow);
          const delivery = union(target.concepts, flow.concepts, ["send"]);
          send(channel(target, node), { ...controlled(derive(v, ["send"]), delivery), delivery }, node, flow, env);
          yield { kind: "tick" };
          break;
        }
        case "receive": {
          const targets = [];
          for (const binding of node.bindings) {
            const target = yield* expression(binding.channel, env, flow);
            channel(target, node);
            targets.push(target);
          }
          yield { kind: "defer", task: receiver(node, targets, new Map(env), { ...flow }) };
          break;
        }
        default:
          fail("subset", node);
      }
    }
    return null;
  }
  function* receiver(node, targets, env, flow) {
    const messages = yield { kind: "receive", channels: targets.map((v) => v.data), span: node.span, names: node.bindings.map((binding) => binding.name), context: flow.callId || 0, request: trace ? ++requestSerial : 0, references: trace ? channelBindings(env) : [], scalarNames: trace ? scalarNames(env) : {}, scalarBindings: trace ? Object.fromEntries([...env].filter(([, v]) => typeof v.data === "number" || typeof v.data === "boolean").map(([name, v]) => [name, v.bindingId])) : {} };
    const next = control(flow, ...messages.map((v) => v.delivery || []), ...targets.map((v) => v.concepts), ["receive"], node.bindings.length > 1 ? ["join"] : []);
    const group = node.bindings.map((_, index) => `${++receiveId}:${index}`);
    if (group.length > 1) jointInputs.push(group);
    node.bindings.forEach((binding, index) => {
      const received = derive(messages[index], ["receive"]);
      env.set(binding.name, bind({ ...received, inputs: union(received.inputs, [group[index]]), ...received.shapeInputs ? { shapeInputs: union(received.shapeInputs, [group[index]]) } : {} }));
    });
    record("received-names", node, { bindings: node.bindings.map((binding) => binding.name), values: messages.map((message) => message.data) }, env, flow);
    yield* execute(node.body, env, next);
  }
  function send(target, message, node, flow, env) {
    if (target.single && target.spent) fail("replyUsed", node);
    if (++messageCount > 256) fail("limit", node);
    target.spent = true;
    target.messages.push(message);
    if (trace) {
      if (!messageTokens.has(target.id)) messageTokens.set(target.id, []);
      messageTokens.get(target.id).push(++messageSerial);
      record("send", node, { channel: target.id, message: messageSerial, value: message.data, reply: target.single, context: flow.callId || 0 }, env, flow);
    }
  }
  function consume(channels, origin) {
    const counts = /* @__PURE__ */ new Map();
    for (const target of channels) counts.set(target, (counts.get(target) || 0) + 1);
    for (const [target, count] of counts) if (target.messages.length < count) return null;
    const messages = channels.map((target) => target.messages.shift());
    messageCount -= messages.length;
    if (trace) record("receive", origin, { channels: channels.map((target) => target.id), messages: channels.map((target) => messageTokens.get(target.id).shift()), bindings: origin.names, values: messages.map((message) => message.data), reply: !!origin.reply, request: origin.request, context: origin.context, references: origin.references, names: origin.scalarNames, bindingIds: origin.scalarBindings });
    return messages;
  }
  queue.push({ task: execute(program, /* @__PURE__ */ new Map(), { concepts: /* @__PURE__ */ new Set(), depth: 0, sync: false, reply: null }), resume: void 0 });
  try {
    while (queue.length) {
      spend();
      if (queue.length + waiting.length > 128) fail("limit");
      const job = queue.shift(), next = job.task.next(job.resume), event = next.value;
      job.resume = void 0;
      if (!next.done && event.kind === "defer") {
        (job.deferred ??= []).push(event.task);
        queue.unshift(job);
        continue;
      }
      if (next.done || event.kind === "receive") for (const task of job.deferred?.splice(0) || []) queue.push({ task, resume: void 0 });
      if (!next.done) {
        if (event.kind === "fork") {
          for (const task of event.tasks) queue.push({ task, resume: void 0 });
          queue.push(job);
        } else if (event.kind === "receive") {
          const messages = consume(event.channels, event);
          if (messages) {
            job.resume = messages;
            queue.push(job);
          } else {
            record("wait", event, { channels: event.channels.map((target) => target.id), bindings: event.names, reply: !!event.reply, request: event.request, context: event.context, references: event.references, names: event.scalarNames, bindingIds: event.scalarBindings });
            waiting.push({ ...job, channels: event.channels, origin: event });
          }
        } else queue.push(job);
      }
      for (let i = 0; i < waiting.length; ) {
        const job2 = waiting[i], messages = consume(job2.channels, job2.origin);
        if (messages) {
          waiting.splice(i, 1);
          job2.resume = messages;
          queue.push(job2);
        } else i++;
      }
    }
  } catch (error) {
    if (trace && error instanceof LessonError) error.recording = { events, truncated, logs: [...logs], outputs: [...outputs] };
    throw error;
  }
  return { logs, outputs, calls, steps, statementCount: program.length, waiting: waiting.length, ...trace ? { recording: { events, truncated } } : {} };
}

// src/assessment.js
function assessTask(source, goal, options) {
  return assessProgram(source, goal, options, true);
}
function assessProgram(source, goal, options, requireCompletion) {
  const result = run(source, options);
  const outputConcepts = new Set(result.outputs.flatMap((output) => output.concepts));
  const dataConcepts = new Set(result.outputs.flatMap((output) => output.dataConcepts));
  const requirements = goal.require.map((concept) => ({ concept, passed: goal.eachOutputRequire?.includes(concept) ? result.outputs.length > 0 && result.outputs.every((output) => (goal.dataRequire?.includes(concept) ? output.dataConcepts : output.concepts).includes(concept)) : (goal.dataRequire?.includes(concept) ? dataConcepts : outputConcepts).has(concept) }));
  const outputCorrect = JSON.stringify(result.logs) === JSON.stringify(goal.logs), finished = !requireCompletion || result.waiting === 0;
  const conceptsCorrect = requirements.every((item) => item.passed);
  const outputMax = requirements.length ? 50 : 80;
  const matched = goal.logs.filter((value2, index) => value2 === result.logs[index]).length;
  const checks = [
    { id: "execution", points: finished ? 20 : 0, max: 20, status: finished ? "pass" : "fail" },
    {
      id: "output",
      points: outputCorrect ? outputMax : Math.floor(outputMax * matched / Math.max(goal.logs.length, result.logs.length, 1)),
      max: outputMax,
      status: outputCorrect ? "pass" : "fail",
      expected: goal.logs,
      actual: result.logs
    }
  ];
  if (requirements.length) checks.push({
    id: "concepts",
    points: Math.floor(30 * requirements.filter((item) => item.passed).length / requirements.length),
    max: 30,
    status: conceptsCorrect ? "pass" : "fail",
    requirements
  });
  const score = checks.reduce((sum, item) => sum + item.points, 0);
  return {
    ok: finished && outputCorrect && conceptsCorrect,
    code: !finished ? "waiting" : !outputCorrect ? "goalMismatch" : !conceptsCorrect ? "conceptMissing" : null,
    result,
    score,
    checks
  };
}
function gradeTask(source, goal, options) {
  return gradeWith(assessTask, source, goal, options);
}
function gradeWith(check, source, goal, options) {
  try {
    return check(source, goal, options);
  } catch (error) {
    if (!(error instanceof LessonError)) throw error;
    const checks = [
      { id: "execution", points: 0, max: 20, status: "fail" },
      { id: "output", points: 0, max: goal.require.length ? 50 : 80, status: "blocked", expected: goal.logs, actual: null }
    ];
    if (goal.require.length) checks.push({
      id: "concepts",
      points: 0,
      max: 30,
      status: "blocked",
      requirements: goal.require.map((concept) => ({ concept, passed: false }))
    });
    return { ok: false, score: 0, result: null, code: error.code || "limit", position: error.position || 0, checks };
  }
}

// src/program-scene.js
function observeProgram(source) {
  try {
    const result = run(source, { trace: true });
    return { source, ok: true, result, ...result.recording };
  } catch (error) {
    if (!(error instanceof LessonError)) throw error;
    return { source, ok: false, code: error.code, position: error.position, events: error.recording?.events || [], truncated: !!error.recording?.truncated, result: { logs: error.recording?.logs || [], outputs: error.recording?.outputs || [], waiting: 0 } };
  }
}

// src/message-run.js
function messageBeats(report, goal) {
  const beats = [], state = { box: [], held: null, shown: [], waiting: false };
  const push = (kind, event, value2) => beats.push({ kind, value: value2, start: event.start, end: event.end, after: structuredClone(state) });
  for (const event of report?.events || []) {
    if (event.reply) continue;
    if (event.type === "send") {
      state.box.push(event.value);
      push("send", event, event.value);
    }
    if (event.type === "wait") {
      state.waiting = true;
      push("wait", event);
    }
    if (event.type === "receive") {
      for (const value2 of event.values) state.box.splice(state.box.indexOf(value2), 1);
      state.held = event.values.at(-1);
      state.waiting = false;
      push("receive", event, state.held);
    }
    if (event.type === "log") {
      state.shown.push(event.value);
      push("log", event, event.value);
    }
  }
  return { beats, outcome: messageOutcome(report, state, goal), state };
}
function messageOutcome(report, state, goal) {
  if (!report) return "idle";
  if (!report.ok) return "error";
  const got = state.shown.join("\n") === goal.join("\n");
  if (state.held === null) return state.waiting ? got ? "shortcut" : "waiting" : state.box.length ? "unread" : got ? "shortcut" : "nothing";
  return got ? "passed" : state.shown.length ? "wrong" : "silent";
}

// src/message-learning.js
var messageSteps = [
  {
    id: "send",
    logs: ["7"],
    require: ["send", "receive"],
    dataRequire: ["send", "receive"],
    starter: "let box\n?(mail <- box) mail.log()\n",
    solution: "let box\n?(mail <- box) mail.log()\nbox ! 7",
    example: "let box\nbox ! 3\n?(mail <- box) mail.log()",
    parts: ["let box", "box ! 3", "?(mail <- box)", "mail.log()"]
  }
];
var messageStepIds = messageSteps.map((step) => step.id);
function inspectMessage(id, source) {
  const step = messageSteps.find((item) => item.id === id);
  if (!step) throw new RangeError("Unknown message step");
  const report = observeProgram(source), run2 = messageBeats(report, step.logs), grade = gradeTask(source, { logs: step.logs, require: step.require, dataRequire: step.dataRequire });
  if (run2.outcome === "passed" && !grade.ok) run2.outcome = run2.state.held === step.logs[0] ? "shortcut" : "wrong";
  return { ok: run2.outcome === "passed", outcome: run2.outcome, code: report.ok ? null : report.code, position: report.position ?? null, run: run2, logs: report.result.logs };
}

// src/lamp-art.js
var stage = { width: 320, height: 160, ground: 132 };
var box = { x: 216, slot: [207, 82], window: [210, 105] };
var CELL = { w: 128, h: 104, x: 50, y: 92 };
var PUT_X = 159;
var SIT_X = 148;
var HOME_X = 62;
var walkTime = (from) => Math.round(Math.abs(PUT_X - from) * 10.5);
var frames = { walk: 8, put: 8, "walk-dark": 8, "sit-dark": 16, "sit-lit": 16, "sit-ring": 16, refuse: 10 };
var tips = {
  "walk": [[31.5, -47.8], [33, -47.8], [33.7, -47.8], [33, -47.8], [31.5, -47.8], [30, -47.8], [29.3, -47.8], [30, -47.8]],
  "put": [[31.5, -47.8], [32.4, -48.1], [34.7, -48.9], [37.9, -50], [41.3, -51.2], [44.5, -52.4], [46.8, -53.2], [47.7, -53.5]],
  "walk-dark": [[31.5, -47.8], [33, -47.8], [33.7, -47.8], [33, -47.8], [31.5, -47.8], [30, -47.8], [29.3, -47.8], [30, -47.8]],
  "sit-dark": [[27, -51.3], [28.1, -51.3], [29, -51.3], [29.7, -51.3], [29.9, -51.3], [29.7, -51.3], [29, -51.3], [28.1, -51.3], [27, -51.3], [25.9, -51.3], [25, -51.3], [24.3, -51.3], [24.1, -51.3], [24.3, -51.3], [25, -51.3], [25.9, -51.3]],
  "sit-lit": [[27, -51.3], [28.1, -51.3], [29, -51.3], [29.7, -51.3], [29.9, -51.3], [29.7, -51.3], [29, -51.3], [28.1, -51.3], [27, -51.3], [25.9, -51.3], [25, -51.3], [24.3, -51.3], [24.1, -51.3], [24.3, -51.3], [25, -51.3], [25.9, -51.3]],
  "sit-ring": [[27, -51.3], [28.1, -51.3], [29, -51.3], [29.7, -51.3], [29.9, -51.3], [29.7, -51.3], [29, -51.3], [28.1, -51.3], [27, -51.3], [25.9, -51.3], [25, -51.3], [24.3, -51.3], [24.1, -51.3], [24.3, -51.3], [25, -51.3], [25.9, -51.3]],
  "refuse": [[27, -51.3], [27.6, -50], [29.1, -46.4], [31.3, -41.2], [34, -35], [36.8, -28.6], [39.4, -22.4], [41.6, -17.2], [43.2, -13.6], [43.7, -12.3]]
};
var files = ["back", "ground-light", "ring", "box-empty", "box-lit", "box-slot", ...Object.keys(frames).map((name) => `beast-${name}`)];
var lasts = { put: 1900, waiting: null, nothing: null, take: 1500, taken: null, wrong: 1300 };
var clamp = (value2) => Math.max(0, Math.min(1, value2));
function draw(state, ms, { value: value2 = "", from = -70, inside = "" } = {}) {
  const list = [{ file: "back", x: 0, y: 0 }], text2 = [];
  const at = (file, x, y, extra) => list.push({ file, x: Math.round(x), y: Math.round(y), ...extra });
  const boxAt = (kind, alpha = 1) => at(`box-${kind}`, box.x - 32, stage.ground - 86, { alpha });
  const light = (x, alpha = 1, y = stage.ground) => at("ground-light", x - 58, y - 11, { alpha });
  const beast = (name, frame, x, alpha = 1) => at(`beast-${name}`, x - CELL.x, stage.ground - CELL.y, { sx: frame * CELL.w, sw: CELL.w, alpha });
  const ring = (cx, cy, frame = 0, show = true) => {
    at("ring", cx - 24, cy - 24, { sx: frame * 48, sw: 48 });
    if (show && value2 !== "") text2.push({ value: String(value2), x: Math.round(cx), y: Math.round(cy), on: "ring" });
  };
  const held = (name, frame, x, look = 0) => {
    const [tx, ty] = tips[name][frame];
    return () => ring(x + tx, stage.ground + ty, look);
  };
  const loop = (name, step) => Math.floor(ms / step) % frames[name];
  const inWindow = () => {
    const seen = inside !== "" ? inside : value2;
    if (seen !== "") text2.push({ value: String(seen), x: box.window[0], y: box.window[1], on: "window" });
  };
  const other = () => {
    if (inside !== "") {
      boxAt("lit");
      text2.push({ value: String(inside), x: box.window[0], y: box.window[1], on: "window" });
    }
  };
  if (state === "home") {
    const frame = loop("sit-ring", 210);
    light(HOME_X + tips["sit-ring"][frame][0]);
    boxAt("empty");
    beast("sit-ring", frame, HOME_X);
    held("sit-ring", frame, HOME_X)();
  } else if (state === "arrive") {
    const x = from + (PUT_X - from) * clamp(ms / walkTime(from)), frame = loop("walk", 95);
    light(x + 30);
    boxAt("empty");
    other();
    beast("walk", frame, x);
    held("walk", frame, x)();
  } else if (state === "come") {
    const x = from + (SIT_X - from) * clamp(ms / walkTime(from)), frame = loop("walk-dark", 95);
    boxAt("empty");
    other();
    beast("walk-dark", frame, x);
  } else if (state === "put") {
    const reach = Math.min(7, Math.floor(ms / 90)), slip = Math.floor((ms - 760) / 65), back = Math.floor((ms - 1220) / 60);
    if (slip < 0) {
      light(PUT_X + tips.put[reach][0]);
      boxAt("empty");
      other();
      if (reach > 4) boxAt("slot", (reach - 4) / 3);
      beast("put", reach, PUT_X);
      held("put", reach, PUT_X)();
    } else if (slip < 6) {
      light(box.slot[0], 1 - slip / 8);
      boxAt("slot");
      beast("put", 7, PUT_X);
      const [tx, ty] = tips.put[7];
      ring(PUT_X + tx + slip * 0.7, stage.ground + ty, 2 + slip, false);
    } else {
      const lit = clamp((ms - 1150) / 260), sit = clamp((ms - 1560) / 240);
      light(box.window[0], lit);
      boxAt("empty");
      boxAt("lit", lit);
      if (sit < 1) beast(back < 7 ? "put" : "walk-dark", back < 7 ? 7 - Math.max(0, back) : 0, PUT_X, 1);
      if (sit === 1) beast("sit-lit", 0, SIT_X);
      if (lit > 0.6) inWindow();
    }
  } else if (state === "waiting") {
    const glow = 0.92 + 0.08 * Math.sin(ms / 900);
    light(box.window[0], glow);
    boxAt("lit");
    beast("sit-lit", loop("sit-lit", 210), SIT_X);
    inWindow();
  } else if (state === "nothing") {
    boxAt("empty");
    beast("sit-dark", loop("sit-dark", 230), SIT_X);
  } else if (state === "take") {
    const slip = 5 - Math.floor(ms / 65), reach = 7 - Math.floor((ms - 430) / 90);
    if (ms < 390) {
      light(box.slot[0], 1 - Math.max(0, slip) / 8);
      boxAt("slot");
      beast("put", 7, PUT_X);
      const [tx, ty] = tips.put[7];
      ring(PUT_X + tx + slip * 0.7, stage.ground + ty, 2 + slip, false);
    } else {
      const f = Math.max(0, Math.min(7, reach));
      light(PUT_X + tips.put[f][0]);
      boxAt("empty");
      beast("put", f, PUT_X);
      held("put", f, PUT_X)();
    }
  } else if (state === "taken") {
    const frame = loop("sit-ring", 210);
    light(SIT_X + tips["sit-ring"][frame][0]);
    boxAt("empty");
    beast("sit-ring", frame, SIT_X);
    held("sit-ring", frame, SIT_X)();
  } else if (state === "wrong") {
    const frame = Math.min(9, Math.floor(Math.max(0, ms - 250) / 90)), [tx] = tips.refuse[frame];
    light(SIT_X + tx, 1 - frame * 0.055);
    boxAt("empty");
    beast("refuse", frame, SIT_X);
    held("refuse", frame, SIT_X, frame > 6 ? 1 : 0)();
  }
  return { list, text: text2 };
}
function paint(ctx, images, state, ms, options) {
  const { list, text: text2 } = draw(state, ms, options);
  ctx.imageSmoothingEnabled = false;
  for (const { file, x, y, sx = 0, sw, alpha = 1 } of list) {
    const image = images[file], width = sw || image.width;
    ctx.globalAlpha = alpha;
    ctx.drawImage(image, sx, 0, width, image.height, x, y, width, image.height);
  }
  ctx.globalAlpha = 1;
  return text2;
}

// src/lamp-scene.js
var sceneSize = { width: stage.width, height: stage.height, scale: 4 };
function loadScene(ready) {
  const images = {};
  let left = files.length;
  for (const file of files) {
    const image = images[file] = new Image();
    image.onload = () => {
      if (--left === 0) ready();
    };
    image.src = new URL(`../assets/lamp/${file}.webp?v=1`, import.meta.url).href;
  }
  return images;
}
function sceneShots(run2) {
  const shots = [], add = (state, length, beat, options = {}) => shots.push({ state, length, beat, ...options });
  let near = false, inside = [], held = "";
  for (const beat of run2.beats) {
    if (beat.kind === "send") {
      const from = near ? -70 : HOME_X, options = { value: beat.value, from, inside: inside[0] ?? "" };
      add("arrive", walkTime(from), beat, options);
      add("put", lasts.put, beat, options);
      inside = beat.after.box;
      near = true;
    }
    if (beat.kind === "wait") {
      if (!near) add("come", walkTime(HOME_X), beat, { from: HOME_X });
      add("nothing", 900, beat);
      near = true;
    }
    if (beat.kind === "receive") {
      if (!near) add("come", walkTime(HOME_X), beat, { from: HOME_X });
      add("take", lasts.take, beat, { value: beat.value });
      inside = beat.after.box;
      held = beat.value;
      near = true;
    }
    if (beat.kind === "log") add(held !== "" ? "taken" : inside.length ? "waiting" : near ? "nothing" : "home", 1100, beat, { value: held !== "" ? held : inside[0] ?? "" });
  }
  if (run2.outcome !== "error" && !near) add("come", walkTime(HOME_X), null, { from: HOME_X });
  const last = run2.outcome === "error" && !near ? { state: "home" } : run2.outcome === "wrong" && held !== "" ? { state: "wrong", value: held, hold: lasts.wrong } : held !== "" ? { state: "taken", value: held } : inside.length ? { state: "waiting", value: inside[0] } : { state: "nothing" };
  return { shots, last, length: shots.reduce((sum, shot) => sum + shot.length, 0) };
}
var glyphs = { 0: "0e11191513110e", 1: "040c040404040e", 2: "0e11010204081f", 3: "1f02040201110e", 4: "02060a121f0202", 5: "1f101e0101110e", 6: "0608101e11110e", 7: "1f010204080808", 8: "0e11110e11110e", 9: "0e11110f01020c", "-": "0000001f000000", "\u2026": "00000000000015" };
var ink = { ring: "#fff0c8", window: "#40220a" };
function number(ctx, { value: value2, x, y, on }) {
  const text2 = /^-?\d{1,3}$/.test(value2) && value2.length < 4 ? value2 : "\u2026", size = [1.5, 1.25, 0.75][text2.length - 1];
  ctx.fillStyle = ink[on];
  let left = x - (text2.length * 6 - 1) * size / 2;
  const top = y - 3.5 * size;
  for (const char of text2) {
    for (let row = 0; row < 7; row++) {
      const bits = parseInt(glyphs[char].slice(row * 2, row * 2 + 2), 16);
      for (let col = 0; col < 5; col++) if (bits & 16 >> col) ctx.fillRect(left + col * size, top + row * size, size, size);
    }
    left += 6 * size;
  }
}
function playScene(ctx, images, run2, at, clock = 0, goal = [], still = false) {
  const { scale } = sceneSize;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const show = (state, ms, options) => paint(ctx, images, state, ms, options).forEach((item) => number(ctx, item));
  if (at === null || !run2) {
    show("home", still ? 0 : clock, { value: goal[0] });
    return { beat: null, done: false, shown: [] };
  }
  const { shots, last } = run2.scene ??= sceneShots(run2);
  let left = at, index = 0;
  while (index < shots.length && left >= shots[index].length) left -= shots[index++].length;
  const shot = shots[index];
  if (!shot) {
    show(last.state, last.hold ? Math.min(last.hold, still ? last.hold : left) : still ? 0 : left, { value: last.value ?? "" });
    return { beat: null, done: true, shown: run2.state.shown };
  }
  show(shot.state, left, shot);
  const before = run2.beats[run2.beats.indexOf(shot.beat) - 1]?.after.shown || [];
  return { beat: shot.beat, done: false, shown: shot.beat ? shot.beat.kind === "log" ? shot.beat.after.shown : before : [] };
}

// src/pixel-icons.js
var bitmaps = {
  run: [".##.....", ".####...", ".######.", ".#######", ".#######", ".######.", ".####...", ".##....."],
  next: ["........", "....##..", ".....##.", "#######.", "########", ".....##.", "....##..", "........"],
  previous: ["........", "..##....", ".##.....", ".#######", "########", ".##.....", "..##....", "........"],
  done: ["........", ".......#", "......##", "#....##.", "##..##..", ".####...", "..##....", "........"],
  retry: ["........", "##...##.", ".##.##..", "..###...", "..###...", ".##.##..", "##...##.", "........"],
  hint: ["..####..", ".#....#.", ".#.##.#.", ".#....#.", "..#..#..", "..####..", "........", "..####.."],
  reset: ["..#.....", ".##.....", "######..", ".##...#.", "..#...#.", "......#.", "..####..", "........"],
  code: [".....##.", "....####", "...####.", "..####..", ".####...", "####....", "##......", "........"],
  screen: ["########", "#......#", "#......#", "#......#", "########", "...##...", ".######.", "........"],
  waiting: ["########", ".#....#.", "..####..", "...##...", "...##...", "..#..#..", ".######.", "########"],
  goal: [".#......", ".######.", ".#######", ".######.", ".#......", ".#......", ".#......", ".#......"],
  brackets: ["........", "..#..#..", ".##..##.", "##....##", "##....##", ".##..##.", "..#..#..", "........"],
  branch: ["...##...", "...##...", ".######.", ".######.", ".#....#.", ".#....#.", "###..###", "###..###"],
  gamepad: ["........", ".######.", "##.###.#", "#...####", "##.##.##", "########", "##....##", "........"],
  book: ["###..###", "#..##..#", "#..##..#", "#..##..#", "#..##..#", "###..###", "...##...", "........"],
  globe: ["..####..", ".##..##.", "#.#..#.#", "########", "#.#..#.#", "#.#..#.#", ".##..##.", "..####.."],
  down: ["........", "........", ".#....#.", ".##..##.", "..####..", "...##...", "........", "........"]
};
var directional = /* @__PURE__ */ new Set(["run", "next", "previous"]);
var path = (rows) => rows.flatMap((row, y) => [...row.matchAll(/#+/g)].map((run2) => `M${run2.index} ${y}h${run2[0].length}v1h-${run2[0].length}z`)).join("");
var paths = Object.fromEntries(Object.entries(bitmaps).map(([name, rows]) => [name, path(rows)]));
var pixelIconNames = Object.freeze(Object.keys(bitmaps));
function pixelIcon(name) {
  if (!Object.hasOwn(paths, name)) throw new RangeError("Unknown icon");
  return `<svg class="pixel-icon"${directional.has(name) ? " data-directional" : ""} viewBox="0 0 8 8" width="16" height="16" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><path fill="currentColor" d="${paths[name]}"/></svg>`;
}

// src/message-learning-ui.js
var esc = (value2) => String(value2 ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var prose = (text2, values = {}) => esc(String(text2 ?? "").replace(/\{(\w+)\}/g, (match, key) => Object.hasOwn(values, key) ? values[key] : match)).replace(/`([^`]+)`/g, '<code dir="ltr">$1</code>');
function mountMessageLearning(root, { text: t, common: c, pathText, errors, model, initialStep, urls, onChange = () => true, reduced = { matches: false } }) {
  const id = messageStepIds.includes(initialStep) ? initialStep : messageStepIds[0], step = messageSteps.find((item) => item.id === id), copy = t.steps[id], key = `message:${id}`, goal = step.logs, values = { goal: goal[0], run: c.run };
  let report = null, began = null, hint = false, armed = false, disposed = false, raf = 0, drawn = -1, settled = false, said = "";
  const el = (selector) => root.querySelector(selector), source = () => typeof model.drafts[key] === "string" ? model.drafts[key] : step.starter;
  let loaded = false;
  const images = loadScene(() => {
    loaded = true;
    drawn = -1;
    frame(performance.now());
  });
  const rows = () => Math.max(4, Math.min(14, source().split("\n").length + 1));
  function describe(moment) {
    if (!report) return prose(source().trim() === step.starter.trim() ? copy.predict : t.ready, values);
    if (!moment.done) return moment.beat ? prose(t.beats[moment.beat.kind], { value: moment.beat.value }) : "";
    return report.ok ? prose(copy.reflect, values) : "";
  }
  function frame(now) {
    if (disposed || !loaded) return;
    const canvas = el("canvas");
    if (!canvas) return;
    const still = reduced.matches, at = began === null ? null : still ? Infinity : now - began;
    const moment = playScene(canvas.getContext("2d"), images, report?.run, at, now, goal, still);
    const line = moment.beat ? source().slice(0, moment.beat.start).split("\n").length - 1 : -1, editor = el(".message-editor");
    editor.style.setProperty("--line", line);
    editor.toggleAttribute("data-marked", line >= 0);
    const output = el("[data-message-output]");
    output.hidden = !moment.shown.length;
    output.lastElementChild.textContent = moment.shown.slice(-3).join("  ");
    const words = describe(moment);
    if (words !== said) {
      said = words;
      const caption = el("[data-message-caption]");
      caption.innerHTML = words;
      caption.hidden = !words;
    }
    if (moment.done && !settled) {
      settled = true;
      verdict();
    }
  }
  function tick(now) {
    if (disposed) return;
    raf = requestAnimationFrame(tick);
    const beat = Math.floor(now / 80);
    if (beat === drawn || document.hidden) return;
    drawn = beat;
    frame(now);
  }
  function verdict() {
    const status = el("[data-message-status]"), outcome = report?.outcome;
    const words = !report || !settled ? "" : outcome === "passed" ? copy.passed || t.outcomes.passed : outcome === "error" ? report.code === "syntax" ? prose(c.syntaxAt, { n: (report.position ?? 0) + 1 }) : esc(errors[report.code === "name" ? "nameError" : report.code] || errors.limit) : prose(t.outcomes[outcome], { ...values, value: report.run.state.held ?? report.run.state.box[0] });
    status.hidden = !words;
    status.dataset.passed = String(!!report?.ok);
    status.innerHTML = words ? `${pixelIcon(report.ok ? "done" : outcome === "waiting" ? "waiting" : "retry")}<span>${words}</span>` : "";
    const at = report && settled && report.code ? Math.min(source().length, Math.max(0, report.position ?? 0)) : null, mark = el("[data-message-error]");
    mark.hidden = at === null;
    if (at !== null) {
      const all = source(), from = all.lastIndexOf("\n", at - 1) + 1, to = (all + "\n").indexOf("\n", at);
      mark.innerHTML = esc(all.slice(from, at)) + `<mark>${esc(all.slice(at, Math.min(to, at + 1)) || " ")}</mark>` + esc(all.slice(at + 1, to));
    }
    el("[data-message=replay]").hidden = !report || !settled || !report.run.beats.length || reduced.matches;
    el("[data-message=run]").className = report?.ok && settled ? "start-secondary" : "primary";
    const next = el("[data-message-next]");
    if (next) next.hidden = !(report?.ok && settled);
    el("canvas").setAttribute("aria-label", (!report ? t.scene.idle : t.scene[outcome] || t.scene.idle).replaceAll("{goal}", goal[0]).replaceAll("{value}", report?.run.state.held ?? report?.run.state.box[0] ?? ""));
  }
  function start() {
    began = performance.now();
    settled = false;
    said = "";
    verdict();
    frame(began);
  }
  function reset() {
    el("[data-message=reset]").innerHTML = pixelIcon("reset") + esc(armed ? c.confirmReset : c.reset);
    el("[data-message=cancel]").hidden = !armed;
  }
  const place = pathText ? `<nav class="page-trail"><a data-action="open-guide" href="${esc(urls.guide)}">${esc(pathText.backGuide)}</a><span aria-hidden="true">/</span><span>${esc(t.title)}</span></nav>` : "";
  root.innerHTML = `<section class="start-lesson message-lesson">${place}<header class="start-goal"><h1 id="learning-title" tabindex="-1">${esc(copy.title)}</h1><p class="start-task">${pixelIcon("goal")}<span>${prose(copy.goal, values)}</span></p></header><div class="message-workbench"><section class="message-picture" aria-label="${esc(t.picture)}"><div class="message-stage"><canvas width="${sceneSize.width * sceneSize.scale}" height="${sceneSize.height * sceneSize.scale}" role="img"></canvas><p class="message-output" data-message-output aria-hidden="true" hidden><span>${esc(c.output)}</span><output dir="ltr"></output></p></div><div class="message-words"><p data-message-status data-arcade-lesson-status role="status" aria-live="polite" hidden></p><p class="message-caption" data-message-caption></p><pre data-message-error data-arcade-lesson-error dir="ltr" hidden></pre></div><div class="start-actions">${urls.next ? `<a class="primary" data-message-next href="${esc(urls.next)}" hidden>${esc(c.next)}${pixelIcon("next")}</a>` : ""}<button type="button" class="start-quiet" data-message="replay" hidden>${pixelIcon("run")}${esc(c.replay)}</button></div></section><form class="start-panel" id="message-form"><label class="start-panel-title" for="message-source">${pixelIcon("code")}${esc(c.editor)}</label><div class="message-editor"><textarea id="message-source" rows="${rows()}" maxlength="4096" dir="ltr" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off">${esc(source())}</textarea></div><div class="start-actions"><button class="primary" type="submit" data-message="run">${pixelIcon("run")}${esc(c.run)}</button><button class="start-quiet" type="button" data-message="hint" aria-expanded="false" aria-controls="message-hint">${pixelIcon("hint")}${esc(c.hint)}</button><button type="button" class="start-quiet" data-message="reset"></button><button type="button" class="start-quiet" data-message="cancel" hidden>${esc(c.cancel)}</button></div><p id="message-hint" data-arcade-lesson-hint hidden>${prose(copy.hint, values)}</p></form></div><section class="start-explain" aria-labelledby="message-example"><h2 id="message-example">${pixelIcon("book")}${esc(c.exampleTitle)}</h2><div class="start-example"><pre dir="ltr">${esc(step.example)}</pre><dl class="start-parts">${step.parts.map((code, i) => `<div><dt><code dir="ltr">${esc(code)}</code></dt><dd>${prose(copy.parts[i])}</dd></div>`).join("")}</dl></div><p class="message-runner">${esc(t.runner)}</p></section></section>`;
  reset();
  verdict();
  if (reduced.matches) frame(performance.now());
  else raf = requestAnimationFrame(tick);
  const input = (event) => {
    if (event.target.id !== "message-source") return;
    model.drafts[key] = event.target.value;
    event.target.rows = rows();
    report = null;
    began = null;
    settled = false;
    armed = false;
    reset();
    verdict();
    void onChange();
    if (reduced.matches) frame(performance.now());
  };
  const submit = (event) => {
    if (event.target.id !== "message-form") return;
    event.preventDefault();
    report = inspectMessage(id, source());
    start();
    el("canvas").scrollIntoView({ block: "nearest", behavior: reduced.matches ? "instant" : "smooth" });
  };
  const click = (event) => {
    const action = event.target.closest("[data-message]")?.dataset.message;
    if (action === "hint") {
      hint = !hint;
      el("#message-hint").hidden = !hint;
      el("[data-message=hint]").setAttribute("aria-expanded", String(hint));
    }
    if (action === "replay") {
      start();
      el("#learning-title").focus({ preventScroll: true });
    }
    if (action === "cancel") {
      armed = false;
      reset();
    }
    if (action === "reset") {
      if (source() !== step.starter && !armed) {
        armed = true;
        reset();
        return;
      }
      delete model.drafts[key];
      el("#message-source").value = step.starter;
      el("#message-source").rows = rows();
      report = null;
      began = null;
      settled = false;
      armed = false;
      reset();
      verdict();
      void onChange();
      if (reduced.matches) frame(performance.now());
    }
  };
  root.addEventListener("input", input);
  root.addEventListener("submit", submit);
  root.addEventListener("click", click);
  return { dispose() {
    disposed = true;
    cancelAnimationFrame(raf);
    root.removeEventListener("input", input);
    root.removeEventListener("submit", submit);
    root.removeEventListener("click", click);
  } };
}

// ../render/sample-entry.js
var text = { "messageLearning": { "title": "\u4FE1\u7BB1\u548C\u6D88\u606F", "picture": "\u5BC4\u4FE1\u7684\u753B\u9762", "ready": "\u6539\u597D\u4E86\u5C31\u8FD0\u884C\uFF0C\u770B\u770B\u4FE1\u4F1A\u600E\u4E48\u8D70\u3002", "runner": "\u8FD9\u91CC\u7684\u4EE3\u7801\u7531\u73AF\u7075\u7684\u7EC3\u4E60\u89E3\u91CA\u5668\u8FD0\u884C\uFF0C\u4E0D\u662F Tolang \u7684\u5B98\u65B9\u865A\u62DF\u673A\u3002", "beats": { "send": "\u5C0F\u73AF\u628A {value} \u653E\u8FDB\u4FE1\u7BB1\u3002", "receive": "\u4FE1\u5230\u4E86\uFF0C\u5B83\u628A {value} \u53D6\u51FA\u6765\u3002", "log": "\u4FE1\u91CC\u7684\u6570\u663E\u793A\u51FA\u6765\u4E86\uFF1A{value}\u3002", "wait": "\u4FE1\u7BB1\u91CC\u6CA1\u6709\u4FE1\uFF0C\u5B83\u5728\u65C1\u8FB9\u7B49\u3002" }, "outcomes": { "passed": "\u6536\u5230\u4E86\uFF01", "waiting": "\u4FE1\u7BB1\u91CC\u6CA1\u6709\u4FE1\uFF0C\u5B83\u4F1A\u4E00\u76F4\u7B49\u3002\u8FD9\u4E0D\u7B97\u51FA\u9519\uFF0C\u5BC4\u4E00\u5C01\u5C31\u597D\u3002", "wrong": "\u53D6\u51FA\u6765\u7684\u662F {value}\uFF0C\u8981\u7684\u662F {goal}\u3002\u6539\u4E00\u6539\u4FE1\u91CC\u7684\u6570\u3002", "silent": "\u4FE1\u53D6\u51FA\u6765\u4E86\uFF0C\u53EF\u662F\u6CA1\u6709\u663E\u793A\u91CC\u9762\u7684\u6570\u3002\u770B\u770B `mail.log()` \u8FD8\u5728\u4E0D\u5728\u3002", "unread": "\u4FE1\u8FD8\u5728\u4FE1\u7BB1\u91CC\uFF0C\u6CA1\u6709\u4EBA\u53D6\u3002\u628A\u7B49\u4FE1\u7684\u90A3\u4E00\u884C\u52A0\u56DE\u6765\u3002", "shortcut": "{goal} \u663E\u793A\u51FA\u6765\u4E86\uFF0C\u53EF\u5B83\u4E0D\u662F\u4ECE\u4FE1\u91CC\u53D6\u7684\u3002\u8BD5\u7740\u628A\u5B83\u5BC4\u8FC7\u53BB\u3002", "nothing": "\u4EC0\u4E48\u4E5F\u6CA1\u6709\u53D1\u751F\u3002\u5148\u653E\u4E00\u4E2A\u4FE1\u7BB1\uFF0C\u518D\u5BC4\u4E00\u5C01\u4FE1\u3002" }, "scene": { "idle": "\u591C\u91CC\uFF0C\u5C0F\u73AF\u5750\u5728\u8FDC\u5904\uFF0C\u5C3E\u5DF4\u63D0\u7740\u4E00\u76CF\u706F\uFF0C\u706F\u91CC\u5199\u7740 {goal}\u3002\u4FE1\u7BB1\u662F\u9ED1\u7684\u3002", "passed": "\u5C0F\u73AF\u5750\u5728\u4FE1\u7BB1\u65C1\uFF0C\u5C3E\u5DF4\u4E0A\u7684\u706F\u4EAE\u7740\uFF0C\u91CC\u9762\u5199\u7740 {goal}\u3002", "waiting": "\u4FE1\u7BB1\u662F\u9ED1\u7684\uFF0C\u5C0F\u73AF\u5750\u5728\u65C1\u8FB9\u7B49\u3002", "wrong": "\u5C0F\u73AF\u628A\u5199\u7740 {value} \u7684\u706F\u653E\u5230\u5730\u4E0A\uFF0C\u8EAB\u5B50\u5F80\u540E\u8BA9\u3002", "silent": "\u5C0F\u73AF\u63D0\u7740\u5199\u7740 {value} \u7684\u706F\u5750\u5728\u4FE1\u7BB1\u65C1\u3002", "unread": "\u4FE1\u7BB1\u7684\u7A97\u53E3\u4EAE\u7740\uFF0C\u91CC\u9762\u662F {value}\u3002\u5C0F\u73AF\u5750\u5728\u65C1\u8FB9\u3002", "shortcut": "\u4FE1\u7BB1\u662F\u9ED1\u7684\uFF0C\u5C0F\u73AF\u5750\u5728\u65C1\u8FB9\uFF0C\u6CA1\u6709\u63D0\u706F\u3002", "nothing": "\u4FE1\u7BB1\u662F\u9ED1\u7684\uFF0C\u5C0F\u73AF\u5750\u5728\u65C1\u8FB9\u3002" }, "steps": { "send": { "title": "\u8BA9\u5C0F\u73AF\u5BC4\u4E00\u5C01\u4FE1", "goal": "\u5C0F\u73AF\u5C3E\u5DF4\u4E0A\u7684\u706F\u5C31\u662F\u4FE1\uFF0C\u91CC\u9762\u5199\u7740\u6570\u3002\u52A0\u4E00\u884C\u4EE3\u7801\uFF0C\u628A {goal} \u5BC4\u8FDB\u4FE1\u7BB1\u3002", "hint": "\u5728\u6700\u540E\u52A0\u4E00\u884C `box ! 7`\u3002\u611F\u53F9\u53F7\u5DE6\u8FB9\u662F\u4FE1\u7BB1\uFF0C\u53F3\u8FB9\u662F\u8981\u5BC4\u7684\u6570\u3002", "predict": "\u5148\u731C\u4E00\u731C\uFF1A\u4E0D\u52A0\u8FD9\u4E00\u884C\u5C31\u8FD0\u884C\uFF0C\u5B83\u4F1A\u600E\u4E48\u6837\uFF1F", "passed": "\u6536\u5230\u4E86\uFF01", "reflect": "`!` \u628A\u4FE1\u653E\u8FDB\u4FE1\u7BB1\uFF0C`?` \u5728\u4FE1\u7BB1\u8FB9\u7B49\uFF0C\u4FE1\u5230\u4E86\u5C31\u53D6\u51FA\u6765\u3002\u5148\u5199\u7B49\u3001\u540E\u5199\u5BC4\u4E5F\u53EF\u4EE5\u3002", "parts": ["\u653E\u4E00\u4E2A\u65B0\u4FE1\u7BB1\uFF0C\u53EB\u5B83 box\u3002", "\u628A 3 \u5BC4\u8FDB\u4FE1\u7BB1\u3002", "\u5728\u4FE1\u7BB1\u8FB9\u7B49\u3002\u4FE1\u6765\u4E86\u5C31\u53D6\u51FA\u6765\uFF0C\u53EB\u5B83 mail\u3002", "\u628A\u4FE1\u91CC\u7684\u6570\u663E\u793A\u51FA\u6765\u3002"] } } }, "arcadeLearning": { "editor": "\u4F60\u7684 Tolang \u4EE3\u7801", "run": "\u8FD0\u884C\u5E76\u68C0\u67E5", "hint": "\u770B\u63D0\u793A", "reset": "\u6062\u590D\u539F\u6765\u7684\u4EE3\u7801", "confirmReset": "\u786E\u5B9A\u6062\u590D", "cancel": "\u4FDD\u7559\u6211\u5199\u7684", "next": "\u4E0B\u4E00\u6B65", "replay": "\u91CD\u770B\u4E00\u904D", "output": "\u8FD0\u884C\u7ED3\u679C", "syntaxAt": "\u7B2C {n} \u4E2A\u5B57\u9644\u8FD1\u5199\u5F97\u4E0D\u5BF9\uFF0C\u7535\u8111\u8BFB\u4E0D\u61C2\u3002\u770B\u4E0B\u9762\u6807\u51FA\u6765\u7684\u5730\u65B9\u3002", "exampleTitle": "\u770B\u4E00\u4E2A\u4F8B\u5B50" }, "ui": { "syntax": "\u68C0\u67E5\u8FD9\u4E2A\u5B57\u7B26\u9644\u8FD1\u7684\u8BED\u6CD5\uFF1A", "nameError": "\u4F7F\u7528\u540D\u5B57\u4E4B\u524D\uFF0C\u5148\u7528 let \u58F0\u660E\u5B83\u3002", "type": "\u6570\u503C\u7C7B\u578B\u4E0D\u9002\u5408\u8FD9\u9879\u64CD\u4F5C\u3002\u6761\u4EF6\u9700\u8981true\u6216false\uFF0C\u7B97\u672F\u9700\u8981\u6574\u6570\u3002", "limit": "\u7A0B\u5E8F\u8D85\u51FA\u4E86\u5165\u95E8\u89E3\u91CA\u5668\u7684\u8FD0\u884C\u9650\u5236\u3002", "subset": "\u8FD9\u79CD\u5199\u6CD5\u5C1A\u672A\u5728\u7EC3\u4E60\u8FD0\u884C\u5668\u4E2D\u5F00\u653E\uFF0C\u8BF7\u4F7F\u7528\u8BFE\u7A0B\u5C55\u793A\u7684\u5199\u6CD5\u3002", "arity": "\u8FD9\u6B21\u8C03\u7528\u4F20\u5165\u7684\u6570\u503C\u591A\u4E8E\u51FD\u6570\u63A5\u53D7\u7684\u53C2\u6570\u3002", "zeroDivision": "\u9664\u6CD5\u548C\u6C42\u4F59\u7684\u9664\u6570\u4E0D\u80FD\u4E3A0\u3002", "replyUsed": "\u8FD9\u4E2A\u51FD\u6570\u5DF2\u7ECF\u53D1\u56DE\u56DE\u590D\uFF0C\u4E0D\u80FD\u518D\u6B21\u4F7F\u7528\u540C\u4E00\u6B21\u8C03\u7528\u7684\u56DE\u590D\u901A\u9053\u3002", "bindingScope": "\u8FD9\u91CC\u4E0D\u80FD\u8FD9\u6837\u91CD\u65B0\u7ED1\u5B9A\u540D\u5B57\uFF0C\u8BF7\u68C0\u67E5\u6761\u4EF6\u5206\u652F\u6216\u5FAA\u73AF\u5143\u7D20\u7684\u4F5C\u7528\u57DF\u3002", "noOutput": "\u6CA1\u6709\u8F93\u51FA" } };
mountMessageLearning(document.getElementById("guide-studio"), { text: text.messageLearning, common: text.arcadeLearning, errors: text.ui, model: { drafts: {} }, urls: {}, reduced: matchMedia("(prefers-reduced-motion: reduce)") });
