"use strict";
(() => {
  // node_modules/d3-quadtree/dist/d3-quadtree.mjs
  function tree_add(d) {
    const x2 = +this._x.call(null, d), y2 = +this._y.call(null, d);
    return add(this.cover(x2, y2), x2, y2, d);
  }
  function add(tree, x2, y2, d) {
    if (isNaN(x2) || isNaN(y2)) return tree;
    var parent, node = tree._root, leaf = { data: d }, x0 = tree._x0, y0 = tree._y0, x1 = tree._x1, y1 = tree._y1, xm, ym, xp, yp, right, bottom, i, j;
    if (!node) return tree._root = leaf, tree;
    while (node.length) {
      if (right = x2 >= (xm = (x0 + x1) / 2)) x0 = xm;
      else x1 = xm;
      if (bottom = y2 >= (ym = (y0 + y1) / 2)) y0 = ym;
      else y1 = ym;
      if (parent = node, !(node = node[i = bottom << 1 | right])) return parent[i] = leaf, tree;
    }
    xp = +tree._x.call(null, node.data);
    yp = +tree._y.call(null, node.data);
    if (x2 === xp && y2 === yp) return leaf.next = node, parent ? parent[i] = leaf : tree._root = leaf, tree;
    do {
      parent = parent ? parent[i] = new Array(4) : tree._root = new Array(4);
      if (right = x2 >= (xm = (x0 + x1) / 2)) x0 = xm;
      else x1 = xm;
      if (bottom = y2 >= (ym = (y0 + y1) / 2)) y0 = ym;
      else y1 = ym;
    } while ((i = bottom << 1 | right) === (j = (yp >= ym) << 1 | xp >= xm));
    return parent[j] = node, parent[i] = leaf, tree;
  }
  function addAll(data) {
    if (!Array.isArray(data)) data = Array.from(data);
    const n = data.length;
    const xz = new Float64Array(n);
    const yz = new Float64Array(n);
    let x0 = Infinity, y0 = x0, x1 = -x0, y1 = x1;
    for (let i = 0, d, x2, y2; i < n; ++i) {
      if (isNaN(x2 = +this._x.call(null, d = data[i])) || isNaN(y2 = +this._y.call(null, d))) {
        xz[i] = NaN;
        continue;
      }
      xz[i] = x2;
      yz[i] = y2;
      if (x2 < x0) x0 = x2;
      if (x2 > x1) x1 = x2;
      if (y2 < y0) y0 = y2;
      if (y2 > y1) y1 = y2;
    }
    if (x0 > x1 || y0 > y1) return this;
    this.cover(x0, y0).cover(x1, y1);
    for (let i = 0; i < n; ++i) {
      add(this, xz[i], yz[i], data[i]);
    }
    return this;
  }
  function tree_cover(x2, y2) {
    if (isNaN(x2 = +x2) || isNaN(y2 = +y2)) return this;
    var x0 = this._x0, y0 = this._y0, x1 = this._x1, y1 = this._y1;
    if (isNaN(x0)) {
      x1 = (x0 = Math.floor(x2)) + 1;
      y1 = (y0 = Math.floor(y2)) + 1;
    } else {
      var z = x1 - x0 || 1, node = this._root, parent, i;
      while (x0 > x2 || x2 >= x1 || y0 > y2 || y2 >= y1) {
        i = (y2 < y0) << 1 | x2 < x0;
        parent = new Array(4), parent[i] = node, node = parent, z *= 2;
        switch (i) {
          case 0:
            x1 = x0 + z, y1 = y0 + z;
            break;
          case 1:
            x0 = x1 - z, y1 = y0 + z;
            break;
          case 2:
            x1 = x0 + z, y0 = y1 - z;
            break;
          case 3:
            x0 = x1 - z, y0 = y1 - z;
            break;
        }
      }
      if (this._root && this._root.length) this._root = node;
    }
    this._x0 = x0;
    this._y0 = y0;
    this._x1 = x1;
    this._y1 = y1;
    return this;
  }
  function tree_data() {
    var data = [];
    this.visit(function(node) {
      if (!node.length) do
        data.push(node.data);
      while (node = node.next);
    });
    return data;
  }
  function tree_extent(_) {
    return arguments.length ? this.cover(+_[0][0], +_[0][1]).cover(+_[1][0], +_[1][1]) : isNaN(this._x0) ? void 0 : [[this._x0, this._y0], [this._x1, this._y1]];
  }
  function Quad(node, x0, y0, x1, y1) {
    this.node = node;
    this.x0 = x0;
    this.y0 = y0;
    this.x1 = x1;
    this.y1 = y1;
  }
  function tree_find(x2, y2, radius) {
    var data, x0 = this._x0, y0 = this._y0, x1, y1, x22, y22, x3 = this._x1, y3 = this._y1, quads = [], node = this._root, q, i;
    if (node) quads.push(new Quad(node, x0, y0, x3, y3));
    if (radius == null) radius = Infinity;
    else {
      x0 = x2 - radius, y0 = y2 - radius;
      x3 = x2 + radius, y3 = y2 + radius;
      radius *= radius;
    }
    while (q = quads.pop()) {
      if (!(node = q.node) || (x1 = q.x0) > x3 || (y1 = q.y0) > y3 || (x22 = q.x1) < x0 || (y22 = q.y1) < y0) continue;
      if (node.length) {
        var xm = (x1 + x22) / 2, ym = (y1 + y22) / 2;
        quads.push(
          new Quad(node[3], xm, ym, x22, y22),
          new Quad(node[2], x1, ym, xm, y22),
          new Quad(node[1], xm, y1, x22, ym),
          new Quad(node[0], x1, y1, xm, ym)
        );
        if (i = (y2 >= ym) << 1 | x2 >= xm) {
          q = quads[quads.length - 1];
          quads[quads.length - 1] = quads[quads.length - 1 - i];
          quads[quads.length - 1 - i] = q;
        }
      } else {
        var dx = x2 - +this._x.call(null, node.data), dy = y2 - +this._y.call(null, node.data), d2 = dx * dx + dy * dy;
        if (d2 < radius) {
          var d = Math.sqrt(radius = d2);
          x0 = x2 - d, y0 = y2 - d;
          x3 = x2 + d, y3 = y2 + d;
          data = node.data;
        }
      }
    }
    return data;
  }
  function tree_remove(d) {
    if (isNaN(x2 = +this._x.call(null, d)) || isNaN(y2 = +this._y.call(null, d))) return this;
    var parent, node = this._root, retainer, previous, next, x0 = this._x0, y0 = this._y0, x1 = this._x1, y1 = this._y1, x2, y2, xm, ym, right, bottom, i, j;
    if (!node) return this;
    if (node.length) while (true) {
      if (right = x2 >= (xm = (x0 + x1) / 2)) x0 = xm;
      else x1 = xm;
      if (bottom = y2 >= (ym = (y0 + y1) / 2)) y0 = ym;
      else y1 = ym;
      if (!(parent = node, node = node[i = bottom << 1 | right])) return this;
      if (!node.length) break;
      if (parent[i + 1 & 3] || parent[i + 2 & 3] || parent[i + 3 & 3]) retainer = parent, j = i;
    }
    while (node.data !== d) if (!(previous = node, node = node.next)) return this;
    if (next = node.next) delete node.next;
    if (previous) return next ? previous.next = next : delete previous.next, this;
    if (!parent) return this._root = next, this;
    next ? parent[i] = next : delete parent[i];
    if ((node = parent[0] || parent[1] || parent[2] || parent[3]) && node === (parent[3] || parent[2] || parent[1] || parent[0]) && !node.length) {
      if (retainer) retainer[j] = node;
      else this._root = node;
    }
    return this;
  }
  function removeAll(data) {
    for (var i = 0, n = data.length; i < n; ++i) this.remove(data[i]);
    return this;
  }
  function tree_root() {
    return this._root;
  }
  function tree_size() {
    var size = 0;
    this.visit(function(node) {
      if (!node.length) do
        ++size;
      while (node = node.next);
    });
    return size;
  }
  function tree_visit(callback) {
    var quads = [], q, node = this._root, child, x0, y0, x1, y1;
    if (node) quads.push(new Quad(node, this._x0, this._y0, this._x1, this._y1));
    while (q = quads.pop()) {
      if (!callback(node = q.node, x0 = q.x0, y0 = q.y0, x1 = q.x1, y1 = q.y1) && node.length) {
        var xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
        if (child = node[3]) quads.push(new Quad(child, xm, ym, x1, y1));
        if (child = node[2]) quads.push(new Quad(child, x0, ym, xm, y1));
        if (child = node[1]) quads.push(new Quad(child, xm, y0, x1, ym));
        if (child = node[0]) quads.push(new Quad(child, x0, y0, xm, ym));
      }
    }
    return this;
  }
  function tree_visitAfter(callback) {
    var quads = [], next = [], q;
    if (this._root) quads.push(new Quad(this._root, this._x0, this._y0, this._x1, this._y1));
    while (q = quads.pop()) {
      var node = q.node;
      if (node.length) {
        var child, x0 = q.x0, y0 = q.y0, x1 = q.x1, y1 = q.y1, xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
        if (child = node[0]) quads.push(new Quad(child, x0, y0, xm, ym));
        if (child = node[1]) quads.push(new Quad(child, xm, y0, x1, ym));
        if (child = node[2]) quads.push(new Quad(child, x0, ym, xm, y1));
        if (child = node[3]) quads.push(new Quad(child, xm, ym, x1, y1));
      }
      next.push(q);
    }
    while (q = next.pop()) {
      callback(q.node, q.x0, q.y0, q.x1, q.y1);
    }
    return this;
  }
  function defaultX(d) {
    return d[0];
  }
  function tree_x(_) {
    return arguments.length ? (this._x = _, this) : this._x;
  }
  function defaultY(d) {
    return d[1];
  }
  function tree_y(_) {
    return arguments.length ? (this._y = _, this) : this._y;
  }
  function quadtree(nodes, x2, y2) {
    var tree = new Quadtree(x2 == null ? defaultX : x2, y2 == null ? defaultY : y2, NaN, NaN, NaN, NaN);
    return nodes == null ? tree : tree.addAll(nodes);
  }
  function Quadtree(x2, y2, x0, y0, x1, y1) {
    this._x = x2;
    this._y = y2;
    this._x0 = x0;
    this._y0 = y0;
    this._x1 = x1;
    this._y1 = y1;
    this._root = void 0;
  }
  function leaf_copy(leaf) {
    var copy = { data: leaf.data }, next = copy;
    while (leaf = leaf.next) next = next.next = { data: leaf.data };
    return copy;
  }
  var treeProto = quadtree.prototype = Quadtree.prototype;
  treeProto.copy = function() {
    var copy = new Quadtree(this._x, this._y, this._x0, this._y0, this._x1, this._y1), node = this._root, nodes, child;
    if (!node) return copy;
    if (!node.length) return copy._root = leaf_copy(node), copy;
    nodes = [{ source: node, target: copy._root = new Array(4) }];
    while (node = nodes.pop()) {
      for (var i = 0; i < 4; ++i) {
        if (child = node.source[i]) {
          if (child.length) nodes.push({ source: child, target: node.target[i] = new Array(4) });
          else node.target[i] = leaf_copy(child);
        }
      }
    }
    return copy;
  };
  treeProto.add = tree_add;
  treeProto.addAll = addAll;
  treeProto.cover = tree_cover;
  treeProto.data = tree_data;
  treeProto.extent = tree_extent;
  treeProto.find = tree_find;
  treeProto.remove = tree_remove;
  treeProto.removeAll = removeAll;
  treeProto.root = tree_root;
  treeProto.size = tree_size;
  treeProto.visit = tree_visit;
  treeProto.visitAfter = tree_visitAfter;
  treeProto.x = tree_x;
  treeProto.y = tree_y;

  // node_modules/d3-dispatch/dist/d3-dispatch.mjs
  var noop = { value: () => {
  } };
  function dispatch() {
    for (var i = 0, n = arguments.length, _ = {}, t; i < n; ++i) {
      if (!(t = arguments[i] + "") || t in _ || /[\s.]/.test(t)) throw new Error("illegal type: " + t);
      _[t] = [];
    }
    return new Dispatch(_);
  }
  function Dispatch(_) {
    this._ = _;
  }
  function parseTypenames(typenames, types) {
    return typenames.trim().split(/^|\s+/).map(function(t) {
      var name = "", i = t.indexOf(".");
      if (i >= 0) name = t.slice(i + 1), t = t.slice(0, i);
      if (t && !types.hasOwnProperty(t)) throw new Error("unknown type: " + t);
      return { type: t, name };
    });
  }
  Dispatch.prototype = dispatch.prototype = {
    constructor: Dispatch,
    on: function(typename, callback) {
      var _ = this._, T = parseTypenames(typename + "", _), t, i = -1, n = T.length;
      if (arguments.length < 2) {
        while (++i < n) if ((t = (typename = T[i]).type) && (t = get(_[t], typename.name))) return t;
        return;
      }
      if (callback != null && typeof callback !== "function") throw new Error("invalid callback: " + callback);
      while (++i < n) {
        if (t = (typename = T[i]).type) _[t] = set(_[t], typename.name, callback);
        else if (callback == null) for (t in _) _[t] = set(_[t], typename.name, null);
      }
      return this;
    },
    copy: function() {
      var copy = {}, _ = this._;
      for (var t in _) copy[t] = _[t].slice();
      return new Dispatch(copy);
    },
    call: function(type, that) {
      if ((n = arguments.length - 2) > 0) for (var args = new Array(n), i = 0, n, t; i < n; ++i) args[i] = arguments[i + 2];
      if (!this._.hasOwnProperty(type)) throw new Error("unknown type: " + type);
      for (t = this._[type], i = 0, n = t.length; i < n; ++i) t[i].value.apply(that, args);
    },
    apply: function(type, that, args) {
      if (!this._.hasOwnProperty(type)) throw new Error("unknown type: " + type);
      for (var t = this._[type], i = 0, n = t.length; i < n; ++i) t[i].value.apply(that, args);
    }
  };
  function get(type, name) {
    for (var i = 0, n = type.length, c2; i < n; ++i) {
      if ((c2 = type[i]).name === name) {
        return c2.value;
      }
    }
  }
  function set(type, name, callback) {
    for (var i = 0, n = type.length; i < n; ++i) {
      if (type[i].name === name) {
        type[i] = noop, type = type.slice(0, i).concat(type.slice(i + 1));
        break;
      }
    }
    if (callback != null) type.push({ name, value: callback });
    return type;
  }

  // node_modules/d3-timer/dist/d3-timer.mjs
  var frame = 0;
  var timeout$1 = 0;
  var interval$1 = 0;
  var pokeDelay = 1e3;
  var taskHead;
  var taskTail;
  var clockLast = 0;
  var clockNow = 0;
  var clockSkew = 0;
  var clock = typeof performance === "object" && performance.now ? performance : Date;
  var setFrame = typeof window === "object" && window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : function(f) {
    setTimeout(f, 17);
  };
  function now() {
    return clockNow || (setFrame(clearNow), clockNow = clock.now() + clockSkew);
  }
  function clearNow() {
    clockNow = 0;
  }
  function Timer() {
    this._call = this._time = this._next = null;
  }
  Timer.prototype = timer.prototype = {
    constructor: Timer,
    restart: function(callback, delay, time) {
      if (typeof callback !== "function") throw new TypeError("callback is not a function");
      time = (time == null ? now() : +time) + (delay == null ? 0 : +delay);
      if (!this._next && taskTail !== this) {
        if (taskTail) taskTail._next = this;
        else taskHead = this;
        taskTail = this;
      }
      this._call = callback;
      this._time = time;
      sleep();
    },
    stop: function() {
      if (this._call) {
        this._call = null;
        this._time = Infinity;
        sleep();
      }
    }
  };
  function timer(callback, delay, time) {
    var t = new Timer();
    t.restart(callback, delay, time);
    return t;
  }
  function timerFlush() {
    now();
    ++frame;
    var t = taskHead, e;
    while (t) {
      if ((e = clockNow - t._time) >= 0) t._call.call(void 0, e);
      t = t._next;
    }
    --frame;
  }
  function wake() {
    clockNow = (clockLast = clock.now()) + clockSkew;
    frame = timeout$1 = 0;
    try {
      timerFlush();
    } finally {
      frame = 0;
      nap();
      clockNow = 0;
    }
  }
  function poke() {
    var now2 = clock.now(), delay = now2 - clockLast;
    if (delay > pokeDelay) clockSkew -= delay, clockLast = now2;
  }
  function nap() {
    var t0, t1 = taskHead, t2, time = Infinity;
    while (t1) {
      if (t1._call) {
        if (time > t1._time) time = t1._time;
        t0 = t1, t1 = t1._next;
      } else {
        t2 = t1._next, t1._next = null;
        t1 = t0 ? t0._next = t2 : taskHead = t2;
      }
    }
    taskTail = t0;
    sleep(time);
  }
  function sleep(time) {
    if (frame) return;
    if (timeout$1) timeout$1 = clearTimeout(timeout$1);
    var delay = time - clockNow;
    if (delay > 24) {
      if (time < Infinity) timeout$1 = setTimeout(wake, Math.ceil(time - clock.now() - clockSkew) + 1);
      if (interval$1) interval$1 = clearInterval(interval$1);
    } else {
      if (!interval$1) clockLast = clock.now(), interval$1 = setInterval(poke, pokeDelay);
      frame = 1, setFrame(wake);
    }
  }

  // node_modules/d3-force/dist/d3-force.mjs
  function constant(x2) {
    return function() {
      return x2;
    };
  }
  function jiggle(random) {
    return (random() - 0.5) * 1e-6;
  }
  function index(d) {
    return d.index;
  }
  function find(nodeById, nodeId) {
    var node = nodeById.get(nodeId);
    if (!node) throw new Error("node not found: " + nodeId);
    return node;
  }
  function link(links) {
    var id = index, strength = defaultStrength, strengths, distance = constant(30), distances, nodes, count, bias, random, iterations = 1;
    if (links == null) links = [];
    function defaultStrength(link2) {
      return 1 / Math.min(count[link2.source.index], count[link2.target.index]);
    }
    function force(alpha) {
      for (var k = 0, n = links.length; k < iterations; ++k) {
        for (var i = 0, link2, source, target, x2, y2, l, b; i < n; ++i) {
          link2 = links[i], source = link2.source, target = link2.target;
          x2 = target.x + target.vx - source.x - source.vx || jiggle(random);
          y2 = target.y + target.vy - source.y - source.vy || jiggle(random);
          l = Math.sqrt(x2 * x2 + y2 * y2);
          l = (l - distances[i]) / l * alpha * strengths[i];
          x2 *= l, y2 *= l;
          target.vx -= x2 * (b = bias[i]);
          target.vy -= y2 * b;
          source.vx += x2 * (b = 1 - b);
          source.vy += y2 * b;
        }
      }
    }
    function initialize() {
      if (!nodes) return;
      var i, n = nodes.length, m2 = links.length, nodeById = new Map(nodes.map((d, i2) => [id(d, i2, nodes), d])), link2;
      for (i = 0, count = new Array(n); i < m2; ++i) {
        link2 = links[i], link2.index = i;
        if (typeof link2.source !== "object") link2.source = find(nodeById, link2.source);
        if (typeof link2.target !== "object") link2.target = find(nodeById, link2.target);
        count[link2.source.index] = (count[link2.source.index] || 0) + 1;
        count[link2.target.index] = (count[link2.target.index] || 0) + 1;
      }
      for (i = 0, bias = new Array(m2); i < m2; ++i) {
        link2 = links[i], bias[i] = count[link2.source.index] / (count[link2.source.index] + count[link2.target.index]);
      }
      strengths = new Array(m2), initializeStrength();
      distances = new Array(m2), initializeDistance();
    }
    function initializeStrength() {
      if (!nodes) return;
      for (var i = 0, n = links.length; i < n; ++i) {
        strengths[i] = +strength(links[i], i, links);
      }
    }
    function initializeDistance() {
      if (!nodes) return;
      for (var i = 0, n = links.length; i < n; ++i) {
        distances[i] = +distance(links[i], i, links);
      }
    }
    force.initialize = function(_nodes, _random) {
      nodes = _nodes;
      random = _random;
      initialize();
    };
    force.links = function(_) {
      return arguments.length ? (links = _, initialize(), force) : links;
    };
    force.id = function(_) {
      return arguments.length ? (id = _, force) : id;
    };
    force.iterations = function(_) {
      return arguments.length ? (iterations = +_, force) : iterations;
    };
    force.strength = function(_) {
      return arguments.length ? (strength = typeof _ === "function" ? _ : constant(+_), initializeStrength(), force) : strength;
    };
    force.distance = function(_) {
      return arguments.length ? (distance = typeof _ === "function" ? _ : constant(+_), initializeDistance(), force) : distance;
    };
    return force;
  }
  var a = 1664525;
  var c = 1013904223;
  var m = 4294967296;
  function lcg() {
    let s = 1;
    return () => (s = (a * s + c) % m) / m;
  }
  function x$1(d) {
    return d.x;
  }
  function y$1(d) {
    return d.y;
  }
  var initialRadius = 10;
  var initialAngle = Math.PI * (3 - Math.sqrt(5));
  function simulation(nodes) {
    var simulation2, alpha = 1, alphaMin = 1e-3, alphaDecay = 1 - Math.pow(alphaMin, 1 / 300), alphaTarget = 0, velocityDecay = 0.6, forces = /* @__PURE__ */ new Map(), stepper = timer(step), event = dispatch("tick", "end"), random = lcg();
    if (nodes == null) nodes = [];
    function step() {
      tick();
      event.call("tick", simulation2);
      if (alpha < alphaMin) {
        stepper.stop();
        event.call("end", simulation2);
      }
    }
    function tick(iterations) {
      var i, n = nodes.length, node;
      if (iterations === void 0) iterations = 1;
      for (var k = 0; k < iterations; ++k) {
        alpha += (alphaTarget - alpha) * alphaDecay;
        forces.forEach(function(force) {
          force(alpha);
        });
        for (i = 0; i < n; ++i) {
          node = nodes[i];
          if (node.fx == null) node.x += node.vx *= velocityDecay;
          else node.x = node.fx, node.vx = 0;
          if (node.fy == null) node.y += node.vy *= velocityDecay;
          else node.y = node.fy, node.vy = 0;
        }
      }
      return simulation2;
    }
    function initializeNodes() {
      for (var i = 0, n = nodes.length, node; i < n; ++i) {
        node = nodes[i], node.index = i;
        if (node.fx != null) node.x = node.fx;
        if (node.fy != null) node.y = node.fy;
        if (isNaN(node.x) || isNaN(node.y)) {
          var radius = initialRadius * Math.sqrt(0.5 + i), angle = i * initialAngle;
          node.x = radius * Math.cos(angle);
          node.y = radius * Math.sin(angle);
        }
        if (isNaN(node.vx) || isNaN(node.vy)) {
          node.vx = node.vy = 0;
        }
      }
    }
    function initializeForce(force) {
      if (force.initialize) force.initialize(nodes, random);
      return force;
    }
    initializeNodes();
    return simulation2 = {
      tick,
      restart: function() {
        return stepper.restart(step), simulation2;
      },
      stop: function() {
        return stepper.stop(), simulation2;
      },
      nodes: function(_) {
        return arguments.length ? (nodes = _, initializeNodes(), forces.forEach(initializeForce), simulation2) : nodes;
      },
      alpha: function(_) {
        return arguments.length ? (alpha = +_, simulation2) : alpha;
      },
      alphaMin: function(_) {
        return arguments.length ? (alphaMin = +_, simulation2) : alphaMin;
      },
      alphaDecay: function(_) {
        return arguments.length ? (alphaDecay = +_, simulation2) : +alphaDecay;
      },
      alphaTarget: function(_) {
        return arguments.length ? (alphaTarget = +_, simulation2) : alphaTarget;
      },
      velocityDecay: function(_) {
        return arguments.length ? (velocityDecay = 1 - _, simulation2) : 1 - velocityDecay;
      },
      randomSource: function(_) {
        return arguments.length ? (random = _, forces.forEach(initializeForce), simulation2) : random;
      },
      force: function(name, _) {
        return arguments.length > 1 ? (_ == null ? forces.delete(name) : forces.set(name, initializeForce(_)), simulation2) : forces.get(name);
      },
      find: function(x2, y2, radius) {
        var i = 0, n = nodes.length, dx, dy, d2, node, closest;
        if (radius == null) radius = Infinity;
        else radius *= radius;
        for (i = 0; i < n; ++i) {
          node = nodes[i];
          dx = x2 - node.x;
          dy = y2 - node.y;
          d2 = dx * dx + dy * dy;
          if (d2 < radius) closest = node, radius = d2;
        }
        return closest;
      },
      on: function(name, _) {
        return arguments.length > 1 ? (event.on(name, _), simulation2) : event.on(name);
      }
    };
  }
  function manyBody() {
    var nodes, node, random, alpha, strength = constant(-30), strengths, distanceMin2 = 1, distanceMax2 = Infinity, theta2 = 0.81;
    function force(_) {
      var i, n = nodes.length, tree = quadtree(nodes, x$1, y$1).visitAfter(accumulate);
      for (alpha = _, i = 0; i < n; ++i) node = nodes[i], tree.visit(apply);
    }
    function initialize() {
      if (!nodes) return;
      var i, n = nodes.length, node2;
      strengths = new Array(n);
      for (i = 0; i < n; ++i) node2 = nodes[i], strengths[node2.index] = +strength(node2, i, nodes);
    }
    function accumulate(quad) {
      var strength2 = 0, q, c2, weight = 0, x2, y2, i;
      if (quad.length) {
        for (x2 = y2 = i = 0; i < 4; ++i) {
          if ((q = quad[i]) && (c2 = Math.abs(q.value))) {
            strength2 += q.value, weight += c2, x2 += c2 * q.x, y2 += c2 * q.y;
          }
        }
        quad.x = x2 / weight;
        quad.y = y2 / weight;
      } else {
        q = quad;
        q.x = q.data.x;
        q.y = q.data.y;
        do
          strength2 += strengths[q.data.index];
        while (q = q.next);
      }
      quad.value = strength2;
    }
    function apply(quad, x1, _, x2) {
      if (!quad.value) return true;
      var x3 = quad.x - node.x, y2 = quad.y - node.y, w = x2 - x1, l = x3 * x3 + y2 * y2;
      if (w * w / theta2 < l) {
        if (l < distanceMax2) {
          if (x3 === 0) x3 = jiggle(random), l += x3 * x3;
          if (y2 === 0) y2 = jiggle(random), l += y2 * y2;
          if (l < distanceMin2) l = Math.sqrt(distanceMin2 * l);
          node.vx += x3 * quad.value * alpha / l;
          node.vy += y2 * quad.value * alpha / l;
        }
        return true;
      } else if (quad.length || l >= distanceMax2) return;
      if (quad.data !== node || quad.next) {
        if (x3 === 0) x3 = jiggle(random), l += x3 * x3;
        if (y2 === 0) y2 = jiggle(random), l += y2 * y2;
        if (l < distanceMin2) l = Math.sqrt(distanceMin2 * l);
      }
      do
        if (quad.data !== node) {
          w = strengths[quad.data.index] * alpha / l;
          node.vx += x3 * w;
          node.vy += y2 * w;
        }
      while (quad = quad.next);
    }
    force.initialize = function(_nodes, _random) {
      nodes = _nodes;
      random = _random;
      initialize();
    };
    force.strength = function(_) {
      return arguments.length ? (strength = typeof _ === "function" ? _ : constant(+_), initialize(), force) : strength;
    };
    force.distanceMin = function(_) {
      return arguments.length ? (distanceMin2 = _ * _, force) : Math.sqrt(distanceMin2);
    };
    force.distanceMax = function(_) {
      return arguments.length ? (distanceMax2 = _ * _, force) : Math.sqrt(distanceMax2);
    };
    force.theta = function(_) {
      return arguments.length ? (theta2 = _ * _, force) : Math.sqrt(theta2);
    };
    return force;
  }
  function x(x2) {
    var strength = constant(0.1), nodes, strengths, xz;
    if (typeof x2 !== "function") x2 = constant(x2 == null ? 0 : +x2);
    function force(alpha) {
      for (var i = 0, n = nodes.length, node; i < n; ++i) {
        node = nodes[i], node.vx += (xz[i] - node.x) * strengths[i] * alpha;
      }
    }
    function initialize() {
      if (!nodes) return;
      var i, n = nodes.length;
      strengths = new Array(n);
      xz = new Array(n);
      for (i = 0; i < n; ++i) {
        strengths[i] = isNaN(xz[i] = +x2(nodes[i], i, nodes)) ? 0 : +strength(nodes[i], i, nodes);
      }
    }
    force.initialize = function(_) {
      nodes = _;
      initialize();
    };
    force.strength = function(_) {
      return arguments.length ? (strength = typeof _ === "function" ? _ : constant(+_), initialize(), force) : strength;
    };
    force.x = function(_) {
      return arguments.length ? (x2 = typeof _ === "function" ? _ : constant(+_), initialize(), force) : x2;
    };
    return force;
  }
  function y(y2) {
    var strength = constant(0.1), nodes, strengths, yz;
    if (typeof y2 !== "function") y2 = constant(y2 == null ? 0 : +y2);
    function force(alpha) {
      for (var i = 0, n = nodes.length, node; i < n; ++i) {
        node = nodes[i], node.vy += (yz[i] - node.y) * strengths[i] * alpha;
      }
    }
    function initialize() {
      if (!nodes) return;
      var i, n = nodes.length;
      strengths = new Array(n);
      yz = new Array(n);
      for (i = 0; i < n; ++i) {
        strengths[i] = isNaN(yz[i] = +y2(nodes[i], i, nodes)) ? 0 : +strength(nodes[i], i, nodes);
      }
    }
    force.initialize = function(_) {
      nodes = _;
      initialize();
    };
    force.strength = function(_) {
      return arguments.length ? (strength = typeof _ === "function" ? _ : constant(+_), initialize(), force) : strength;
    };
    force.y = function(_) {
      return arguments.length ? (y2 = typeof _ === "function" ? _ : constant(+_), initialize(), force) : y2;
    };
    return force;
  }

  // src/map-separation.ts
  var GAP = 40;
  var STRENGTH = 0.5;
  function mapSeparation(membership, radius) {
    let nodes = [];
    const force = () => {
      const groups = /* @__PURE__ */ new Map();
      const loose = [];
      for (const node of nodes) {
        const m2 = membership(node);
        if (!m2) {
          loose.push(node);
          continue;
        }
        let g = groups.get(m2.map);
        if (!g) groups.set(m2.map, g = { hub: null, members: [] });
        g.members.push(node);
        if (m2.hub) g.hub = node;
      }
      const discs = [];
      for (const g of groups.values()) {
        const hub = g.hub;
        if (!hub) continue;
        discs.push({ hub, members: g.members, r: radius(hub), mass: hub.fx != null ? Infinity : g.members.length });
      }
      for (let i = 0; i < discs.length; i++) {
        for (let j = i + 1; j < discs.length; j++) {
          const a2 = discs[i];
          const b = discs[j];
          if (a2.mass === Infinity && b.mass === Infinity) continue;
          let dx = (b.hub.x ?? 0) - (a2.hub.x ?? 0);
          let dy = (b.hub.y ?? 0) - (a2.hub.y ?? 0);
          let d = Math.hypot(dx, dy);
          const overlap = a2.r + b.r + GAP - d;
          if (overlap <= 0) continue;
          if (d < 1e-6) {
            dx = 1;
            dy = 0;
            d = 1;
          }
          const push = overlap * STRENGTH;
          const shareA = a2.mass === Infinity ? 0 : b.mass === Infinity ? 1 : b.mass / (a2.mass + b.mass);
          nudge(a2.hub, -dx / d * push * shareA, -dy / d * push * shareA);
          nudge(b.hub, dx / d * push * (1 - shareA), dy / d * push * (1 - shareA));
        }
      }
      for (const node of loose) {
        for (const disc of discs) {
          let dx = (node.x ?? 0) - (disc.hub.x ?? 0);
          let dy = (node.y ?? 0) - (disc.hub.y ?? 0);
          let d = Math.hypot(dx, dy);
          const overlap = disc.r + GAP / 2 - d;
          if (overlap <= 0) continue;
          if (d < 1e-6) {
            dx = 1;
            dy = 0;
            d = 1;
          }
          nudge(node, dx / d * overlap * STRENGTH, dy / d * overlap * STRENGTH);
        }
      }
    };
    force.initialize = (n) => {
      nodes = n;
    };
    return force;
  }
  function nudge(node, dvx, dvy) {
    node.vx = (node.vx ?? 0) + dvx;
    node.vy = (node.vy ?? 0) + dvy;
  }

  // prototypes/graph-sync-stagger/proto.js
  var SVG_NS = "http://www.w3.org/2000/svg";
  var WAVE_AMP = 1.6;
  var R_MAP = 20;
  var R_OPEN = 9;
  var R_CLOSED = 5;
  var RING_BASE = 110;
  var RING_STEP = 85;
  var DISC_PAD = 60;
  var VARIANTS = {
    A: { name: "All at once (today)" },
    B: { name: "Metronome" },
    C: { name: "Time budget" },
    D: { name: "Map by map + spotlight" }
  };
  var KEYS = Object.keys(VARIANTS);
  var params = new URLSearchParams(location.search);
  var variant = KEYS.includes(params.get("variant")) ? params.get("variant") : "B";
  var tuning = {
    gap: 450,
    // B
    budget: 3500,
    // C
    minGap: 110,
    // C
    maxGap: 650,
    // C
    innerGap: 170,
    // D
    mapPause: 900,
    // D
    growIn: true,
    refitOnNewMap: true,
    refitOffscreen: true,
    animate: true
  };
  var TYPES = ["grilling", "research", "prototype", "task"];
  var nextNumber = 300;
  function makeBase() {
    nextNumber = 300;
    const maps = [
      { id: "m:101", number: 101 },
      { id: "m:140", number: 140 },
      { id: "m:170", number: 170 }
    ];
    const t = (number, mapId, type, blockers = [], extra = {}) => ({
      id: `t:${number}`,
      number,
      mapId,
      type,
      closed: false,
      assigned: false,
      touched: 0,
      blockers: blockers.map((n) => `t:${n}`),
      ...extra
    });
    const tickets = [
      t(102, "m:101", "grilling", [], { closed: true }),
      t(103, "m:101", "research", [], { closed: true }),
      t(104, "m:101", "task", [102]),
      t(105, "m:101", "task", [102, 103]),
      t(106, "m:101", "prototype", [103], { assigned: true }),
      t(107, "m:101", "task", [104]),
      t(108, "m:101", "task", [105]),
      t(109, "m:101", "task", [106, 107]),
      t(110, "m:101", "research", []),
      t(111, "m:101", "task", [110]),
      t(141, "m:140", "grilling", [], { closed: true }),
      t(142, "m:140", "research", [141]),
      t(143, "m:140", "task", [141]),
      t(144, "m:140", "task", [142, 143]),
      t(145, "m:140", "prototype", [141], { closed: true }),
      t(146, "m:140", "task", [145]),
      t(171, "m:170", "grilling", [], { closed: true }),
      t(172, "m:170", "task", [171], { closed: true }),
      t(173, "m:170", "task", [171]),
      t(174, "m:170", "task", [172, 173])
    ];
    return { maps, tickets };
  }
  function clone(state) {
    return structuredClone(state);
  }
  function derive(state) {
    const byId = new Map(state.tickets.map((t) => [t.id, t]));
    const layers = /* @__PURE__ */ new Map();
    const layerOf = (t, seen = /* @__PURE__ */ new Set()) => {
      if (layers.has(t.id)) return layers.get(t.id);
      if (seen.has(t.id)) return 0;
      seen.add(t.id);
      const inMap = t.blockers.map((b) => byId.get(b)).filter((b) => b && b.mapId === t.mapId);
      const layer = inMap.length ? 1 + Math.max(...inMap.map((b) => layerOf(b, seen))) : 0;
      layers.set(t.id, layer);
      return layer;
    };
    const tickets = state.tickets.map((t) => {
      const openBlockers = t.blockers.filter((b) => byId.has(b) && !byId.get(b).closed);
      return {
        ...t,
        layer: layerOf(t),
        openBlockers,
        frontier: !t.closed && openBlockers.length === 0 && !t.assigned
      };
    });
    const maps = state.maps.map((m2) => {
      const mine = tickets.filter((t) => t.mapId === m2.id);
      return { ...m2, total: mine.length, resolved: mine.filter((t) => t.closed).length, maxLayer: Math.max(0, ...mine.map((t) => t.layer)) };
    });
    const nodes = [
      ...maps.map((m2) => ({ id: m2.id, kind: "map", number: m2.number, mapId: null, map: m2, ticket: null, closed: false })),
      ...tickets.map((t) => ({ id: t.id, kind: "ticket", number: t.number, mapId: t.mapId, map: null, ticket: t, closed: t.closed }))
    ];
    const ids = new Set(nodes.map((n) => n.id));
    const links = [];
    for (const t of tickets) {
      const inMap = t.blockers.filter((b) => ids.has(b) && byId.get(b).mapId === t.mapId);
      if (inMap.length === 0 && ids.has(t.mapId)) links.push({ id: `${t.mapId}>${t.id}`, source: t.mapId, target: t.id, kind: "root" });
      for (const b of inMap) links.push({ id: `${b}>${t.id}`, source: b, target: t.id, kind: "block" });
    }
    return { nodes, links, maps, tickets };
  }
  var KIND_ORDER = ["addMap", "addTicket", "addDep", "removeDep", "claim", "unclaim", "touch", "close", "reopen", "removeTicket"];
  var KIND_LABEL = {
    addMap: "new map",
    addTicket: "new ticket",
    addDep: "new dependency",
    removeDep: "dependency removed",
    claim: "claimed",
    unclaim: "unclaimed",
    touch: "updated",
    close: "closed",
    reopen: "reopened",
    removeTicket: "removed"
  };
  function diff(prev, next) {
    const steps = [];
    const prevT = new Map(prev.tickets.map((t) => [t.id, t]));
    const nextT = new Map(next.tickets.map((t) => [t.id, t]));
    const prevM = new Set(prev.maps.map((m2) => m2.id));
    const nextLayers = new Map(derive(next).tickets.map((t) => [t.id, t.layer]));
    const prevLayers = new Map(derive(prev).tickets.map((t) => [t.id, t.layer]));
    const mapOf = (id) => (nextT.get(id) ?? prevT.get(id))?.mapId ?? id;
    for (const m2 of next.maps) {
      if (!prevM.has(m2.id)) steps.push({ kind: "addMap", id: m2.id, number: m2.number, map: m2.id, layer: -1, apply: (s) => s.maps.push({ ...m2 }) });
    }
    for (const t of next.tickets) {
      const old = prevT.get(t.id);
      const layer = nextLayers.get(t.id) ?? 0;
      const base = { id: t.id, number: t.number, map: t.mapId, layer };
      if (!old) {
        steps.push({ ...base, kind: "addTicket", apply: (s) => {
          const have = new Set(s.tickets.map((x2) => x2.id));
          s.tickets.push({ ...t, blockers: t.blockers.filter((b) => have.has(b)) });
        } });
        continue;
      }
      for (const b of t.blockers) {
        if (!old.blockers.includes(b)) steps.push({ ...base, kind: "addDep", from: b, apply: (s) => find2(s, t.id)?.blockers.push(b) });
      }
      for (const b of old.blockers) {
        if (!t.blockers.includes(b)) steps.push({ ...base, kind: "removeDep", from: b, apply: (s) => {
          const x2 = find2(s, t.id);
          if (x2) x2.blockers = x2.blockers.filter((y2) => y2 !== b);
        } });
      }
      if (!old.assigned && t.assigned) steps.push({ ...base, kind: "claim", apply: (s) => set2(s, t.id, { assigned: true }) });
      if (old.assigned && !t.assigned) steps.push({ ...base, kind: "unclaim", apply: (s) => set2(s, t.id, { assigned: false }) });
      if (old.touched !== t.touched) steps.push({ ...base, kind: "touch", apply: (s) => set2(s, t.id, { touched: t.touched }) });
      if (!old.closed && t.closed) steps.push({ ...base, kind: "close", apply: (s) => set2(s, t.id, { closed: true }) });
      if (old.closed && !t.closed) steps.push({ ...base, kind: "reopen", apply: (s) => set2(s, t.id, { closed: false }) });
    }
    for (const t of prev.tickets) {
      if (!nextT.has(t.id)) steps.push({ kind: "removeTicket", id: t.id, number: t.number, map: t.mapId, layer: prevLayers.get(t.id) ?? 0, apply: (s) => {
        s.tickets = s.tickets.filter((x2) => x2.id !== t.id);
        for (const x2 of s.tickets) x2.blockers = x2.blockers.filter((b) => b !== t.id);
      } });
    }
    steps.sort((a2, b) => KIND_ORDER.indexOf(a2.kind) - KIND_ORDER.indexOf(b.kind) || a2.layer - b.layer || a2.number - b.number);
    for (const s of steps) s.mapOf = mapOf(s.id);
    return steps;
  }
  function find2(state, id) {
    return state.tickets.find((t) => t.id === id);
  }
  function set2(state, id, patch) {
    const t = find2(state, id);
    if (t) Object.assign(t, patch);
  }
  function frontierOf(state, mapId) {
    return derive(state).tickets.filter((t) => t.frontier && (!mapId || t.mapId === mapId));
  }
  function newTicket(s, mapId, blockers = [], type) {
    const number = nextNumber++;
    const t = { id: `t:${number}`, number, mapId, type: type ?? TYPES[number % TYPES.length], closed: false, assigned: false, touched: 0, blockers };
    s.tickets.push(t);
    return t;
  }
  function openTickets(s, mapId) {
    return s.tickets.filter((t) => !t.closed && (!mapId || t.mapId === mapId));
  }
  var SCENARIOS = {
    small: {
      name: "Small batch (~4)",
      run(s) {
        const f = frontierOf(s);
        if (f[0]) set2(s, f[0].id, { closed: true });
        if (f[1]) set2(s, f[1].id, { assigned: true });
        const anchor = openTickets(s)[0];
        newTicket(s, anchor?.mapId ?? s.maps[0].id, anchor ? [anchor.id] : []);
        const any = s.tickets[Math.floor(Math.random() * s.tickets.length)];
        any.touched++;
      }
    },
    busy: {
      name: "Busy sync (~10)",
      run(s) {
        const f = frontierOf(s);
        f.slice(0, 3).forEach((t) => set2(s, t.id, { closed: true }));
        f.slice(3, 5).forEach((t) => set2(s, t.id, { assigned: true }));
        const map = s.maps[Math.floor(Math.random() * s.maps.length)].id;
        const a2 = newTicket(s, map, openTickets(s, map).slice(-1).map((t) => t.id));
        const b = newTicket(s, map, [a2.id]);
        newTicket(s, map, [b.id]);
        const o = openTickets(s);
        if (o.length > 2) o[o.length - 1].blockers.push(o[0].id);
      }
    },
    newMap: {
      name: "New map filed (1 + 7)",
      run(s) {
        const number = nextNumber++;
        const id = `m:${number}`;
        s.maps.push({ id, number });
        const g = newTicket(s, id, [], "grilling");
        const r1 = newTicket(s, id, [g.id], "research");
        const r2 = newTicket(s, id, [g.id], "research");
        const p = newTicket(s, id, [r1.id], "prototype");
        const t1 = newTicket(s, id, [p.id], "task");
        const t2 = newTicket(s, id, [r2.id], "task");
        newTicket(s, id, [t1.id, t2.id], "task");
      }
    },
    complete: {
      name: "A map completes",
      run(s) {
        const counts = s.maps.map((m2) => ({ m: m2, n: openTickets(s, m2.id).length })).filter((x2) => x2.n > 0);
        counts.sort((a2, b) => a2.n - b.n);
        const target = counts[0]?.m;
        if (!target) return;
        for (const t of openTickets(s, target.id)) t.closed = true;
      }
    },
    firehose: {
      name: "Firehose (25+)",
      run(s) {
        for (const t of frontierOf(s).slice(0, 6)) set2(s, t.id, { closed: true });
        for (const t of frontierOf(s).slice(0, 4)) set2(s, t.id, { assigned: true });
        for (const m2 of s.maps) {
          let prev = openTickets(s, m2.id).slice(-1).map((t) => t.id);
          for (let i = 0; i < 4; i++) prev = [newTicket(s, m2.id, prev).id];
        }
        for (const t of s.tickets.slice(0, 6)) t.touched++;
      }
    }
  };
  function nodeBox(node) {
    const pad = 4;
    if (node.data.kind === "map") {
      const half = `#${node.data.number}`.length * 6.6 / 2 + pad;
      return { l: -half, r: half, t: -node.r - pad, b: node.r + 22 + 6 + pad };
    }
    const width = `#${node.data.number}`.length * 6.2;
    const h = Math.max(node.r, 7) + pad;
    return { l: -node.r - pad, r: node.r + 4 + width + pad, t: -h, b: h };
  }
  function boxCollide() {
    let nodes = [];
    const force = (alpha) => {
      const boxes = nodes.map(nodeBox);
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a2 = nodes[i], b = nodes[j], ba = boxes[i], bb = boxes[j];
          const ax = a2.x ?? 0, ay = a2.y ?? 0, bx = b.x ?? 0, by = b.y ?? 0;
          const ox = Math.min(ax + ba.r, bx + bb.r) - Math.max(ax + ba.l, bx + bb.l);
          const oy = Math.min(ay + ba.b, by + bb.b) - Math.max(ay + ba.t, by + bb.t);
          if (ox <= 0 || oy <= 0) continue;
          const aFixed = a2.fx != null, bFixed = b.fx != null;
          if (aFixed && bFixed) continue;
          const share = aFixed || bFixed ? 1 : 0.5;
          const k = Math.max(0.3, alpha) * 0.9;
          if (ox < oy) {
            const dir = ax + (ba.l + ba.r) / 2 <= bx + (bb.l + bb.r) / 2 ? -1 : 1;
            if (!aFixed) a2.vx += dir * ox * share * k;
            if (!bFixed) b.vx -= dir * ox * share * k;
          } else {
            const dir = ay + (ba.t + ba.b) / 2 <= by + (bb.t + bb.b) / 2 ? -1 : 1;
            if (!aFixed) a2.vy += dir * oy * share * k;
            if (!bFixed) b.vy -= dir * oy * share * k;
          }
        }
      }
    };
    force.initialize = (n) => nodes = n;
    return force;
  }
  function radialLayers(byId) {
    let nodes = [];
    const force = (alpha) => {
      const all = byId();
      for (const node of nodes) {
        const { data } = node;
        if (data.kind !== "ticket" || !data.mapId) continue;
        const hub = all.get(data.mapId);
        if (!hub) continue;
        const dx = node.x - hub.x, dy = node.y - hub.y;
        const dist = Math.hypot(dx, dy) || 1;
        const pull = (RING_BASE + data.ticket.layer * RING_STEP - dist) * 0.12 * alpha;
        node.vx += dx / dist * pull;
        node.vy += dy / dist * pull;
      }
    };
    force.initialize = (n) => nodes = n;
    return force;
  }
  var graph = {
    simNodes: /* @__PURE__ */ new Map(),
    mapAnchors: /* @__PURE__ */ new Map(),
    /** Final-state disc radius for maps still being filled in by a staggered sync. */
    plannedRadius: /* @__PURE__ */ new Map(),
    links: [],
    nodeEls: /* @__PURE__ */ new Map(),
    nodeSigs: /* @__PURE__ */ new Map(),
    edgeEls: [],
    prevLinkIds: null,
    lastTopology: null,
    lastKey: null,
    lastMapIds: null,
    view: { x: 0, y: 0, k: 1 },
    waving: false,
    waveTime: 0,
    sim: simulation().stop()
  };
  graph.sim.on("tick", () => draw());
  var svg = document.querySelector("svg.wf-graph-svg");
  var viewport = svgEl(svg, "g", "wf-graph-viewport");
  var edgesGroup = svgEl(viewport, "g", "wf-graph-edges");
  var nodesGroup = svgEl(viewport, "g", "wf-graph-nodes");
  function svgEl(parent, tag, cls) {
    const el = document.createElementNS(SVG_NS, tag);
    el.setAttribute("class", cls);
    parent.appendChild(el);
    return el;
  }
  var jitter = (n) => (Math.random() - 0.5) * n;
  var round = (v) => Math.round((v ?? 0) * 10) / 10;
  function mount(state, changes = { pulse: /* @__PURE__ */ new Map(), entering: /* @__PURE__ */ new Set() }) {
    const g = derive(state);
    const key = g.nodes.map((n) => `${n.id}:${n.closed ? 1 : 0}`).sort().join(",") + "|" + g.links.map((l) => l.id).sort().join(",");
    const topology = g.nodes.map((n) => n.id).sort().join(",") + "|" + g.links.map((l) => l.id).sort().join(",");
    const mapIds = g.maps.map((m2) => m2.id).join(",");
    const firstLayout = graph.lastKey === null || mapIds !== graph.lastMapIds;
    const reshaped = !firstLayout && topology !== graph.lastTopology;
    const resized = !firstLayout && !reshaped && key !== graph.lastKey;
    const initial = graph.lastKey === null;
    graph.lastKey = key;
    graph.lastTopology = topology;
    graph.lastMapIds = mapIds;
    reconcile(g);
    updateDom(g, changes);
    draw();
    if (firstLayout) {
      graph.sim.alpha(1);
      for (let i = 0; i < 160; i++) graph.sim.tick();
      for (const node of graph.simNodes.values()) {
        if (node.data.kind !== "map" || graph.mapAnchors.has(node.id)) continue;
        graph.mapAnchors.set(node.id, { x: node.x, y: node.y });
        node.fx = node.x;
        node.fy = node.y;
      }
      if (initial) fit();
      else if (tuning.refitOnNewMap) smoothFit();
      graph.sim.restart();
    } else if (reshaped) {
      graph.sim.alpha(0.3).restart();
    } else if (resized) {
      graph.sim.alpha(0.08).restart();
    }
    for (const m2 of g.maps) {
      const was = graph.progress?.get(m2.id);
      if (was && was.resolved < was.total && m2.total > 0 && m2.resolved === m2.total && tuning.animate) {
        const el = graph.nodeEls.get(m2.id);
        el?.classList.remove("wf-fx-flare");
        void el?.getBBox();
        el?.classList.add("wf-fx-flare");
      }
    }
    graph.progress = new Map(g.maps.map((m2) => [m2.id, { resolved: m2.resolved, total: m2.total }]));
    return g;
  }
  function reconcile(g) {
    const previous = graph.simNodes;
    const next = /* @__PURE__ */ new Map();
    const parentOf = /* @__PURE__ */ new Map();
    for (const link2 of g.links) if (!parentOf.has(link2.target)) parentOf.set(link2.target, link2.source);
    const mapNodes = g.nodes.filter((n) => n.kind === "map");
    const spread = 150 * Math.sqrt(mapNodes.length);
    for (const data of [...mapNodes, ...g.nodes.filter((n) => n.kind !== "map")]) {
      let node = previous.get(data.id);
      if (!node) {
        node = { id: data.id, data, r: 0, vx: 0, vy: 0 };
        const anchor2 = next.get(parentOf.get(data.id) ?? "") ?? next.get(data.mapId ?? "");
        if (data.kind === "map") {
          const angle = mapNodes.indexOf(data) / mapNodes.length * Math.PI * 2;
          node.x = Math.cos(angle) * spread;
          node.y = Math.sin(angle) * spread;
        } else if (anchor2) {
          node.x = anchor2.x + jitter(40);
          node.y = anchor2.y + jitter(40);
        } else {
          node.x = jitter(spread + 200);
          node.y = jitter(spread + 200);
        }
      }
      node.data = data;
      node.r = data.kind === "map" ? R_MAP : data.closed ? R_CLOSED : R_OPEN;
      const anchor = data.kind === "map" ? graph.mapAnchors.get(data.id) : void 0;
      if (anchor) {
        node.fx = anchor.x;
        node.fy = anchor.y;
      } else {
        node.fx = null;
        node.fy = null;
      }
      next.set(data.id, node);
    }
    graph.simNodes = next;
    graph.links = g.links.map((data) => ({ data, source: data.source, target: data.target }));
    graph.sim.nodes([...next.values()]).force("link", link(graph.links).id((n) => n.id).distance((l) => l.data.kind === "root" ? 70 : 60)).force("radial", radialLayers(() => graph.simNodes)).force("charge", manyBody().strength(-340).distanceMax(450)).force("collide", boxCollide()).force(
      "separate",
      mapSeparation(
        (n) => n.data.kind === "map" ? { map: n.id, hub: true } : n.data.mapId ? { map: n.data.mapId, hub: false } : null,
        (hub) => {
          const now2 = RING_BASE + hub.data.map.maxLayer * RING_STEP + DISC_PAD;
          return Math.max(hub.data.map.total ? now2 : R_MAP + DISC_PAD, graph.plannedRadius.get(hub.id) ?? 0);
        }
      )
    ).force("x", x(0).strength((n) => n.data.kind === "map" ? 0.16 : 0)).force("y", y(0).strength((n) => n.data.kind === "map" ? 0.16 : 0));
  }
  function edgeClass(link2) {
    const source = graph.simNodes.get(link2.source)?.data;
    const target = graph.simNodes.get(link2.target)?.data;
    const c2 = ["wf-gedge"];
    if (link2.kind === "root") c2.push("wf-gedge-root");
    else if (source && !source.closed) c2.push("wf-gedge-blocking");
    if (target?.ticket?.frontier) c2.push("wf-gedge-frontier");
    else if (source?.closed && target?.closed) c2.push("wf-gedge-closed");
    else c2.push("wf-gedge-open");
    return c2.join(" ");
  }
  function updateDom(g, changes) {
    const prevLinks = graph.prevLinkIds;
    edgesGroup.replaceChildren();
    graph.edgeEls = graph.links.map((link2) => {
      const el = svgEl(edgesGroup, "line", edgeClass(link2.data));
      if (prevLinks && !prevLinks.has(link2.data.id) && tuning.animate && tuning.growIn) el.classList.add("p-edge-enter");
      return { link: link2, el };
    });
    graph.prevLinkIds = new Set(g.links.map((l) => l.id));
    const nextEls = /* @__PURE__ */ new Map(), nextSigs = /* @__PURE__ */ new Map();
    const order = [...g.nodes].sort((a2, b) => Number(a2.kind === "map") - Number(b.kind === "map") || Number(b.closed) - Number(a2.closed));
    for (const data of order) {
      const node = graph.simNodes.get(data.id);
      const fresh = buildNode(node);
      const sig = fresh.outerHTML;
      const existing = graph.nodeEls.get(data.id);
      let el;
      if (existing && graph.nodeSigs.get(data.id) === sig) el = existing;
      else {
        if (existing) existing.replaceWith(fresh);
        else if (data.kind === "map") nodesGroup.appendChild(fresh);
        else nodesGroup.insertBefore(fresh, nodesGroup.querySelector(":scope > .wf-gnode-map"));
        el = fresh;
      }
      if (changes.entering.has(data.id) && tuning.animate && tuning.growIn) el.classList.add("p-enter");
      const pulse = changes.pulse.get(data.id);
      if (pulse && tuning.animate) {
        el.querySelector(":scope > .wf-gnode-pulse")?.remove();
        const ring = document.createElementNS(SVG_NS, "circle");
        ring.setAttribute("class", pulse === "claimed" ? "wf-gnode-pulse wf-gnode-pulse-claimed" : "wf-gnode-pulse");
        ring.setAttribute("r", String(node.r + 2));
        el.insertBefore(ring, el.querySelector(":scope > .wf-gnode-dot"));
      }
      nextEls.set(data.id, el);
      nextSigs.set(data.id, sig);
    }
    for (const [id, el] of graph.nodeEls) if (!nextEls.has(id)) el.remove();
    graph.nodeEls = nextEls;
    graph.nodeSigs = nextSigs;
  }
  function buildNode(node) {
    const data = node.data, ticket = data.ticket;
    const classes = ["wf-gnode", `wf-t-${ticket ? ticket.type : "map"}`];
    if (data.kind === "map") classes.push("wf-gnode-map");
    if (data.closed) classes.push("wf-gnode-closed");
    if (ticket?.frontier) classes.push("wf-gnode-frontier");
    if (!data.closed) classes.push("wf-gnode-open");
    if (ticket && !data.closed && ticket.openBlockers.length > 0) classes.push("wf-gnode-blocked");
    const g = document.createElementNS(SVG_NS, "g");
    g.setAttribute("class", classes.join(" "));
    g.dataset.id = data.id;
    if (data.kind === "map") {
      const ringR = node.r + 5;
      svgEl(g, "circle", "wf-gnode-track").setAttribute("r", ringR);
      const progress = svgEl(g, "circle", "wf-gnode-progress");
      progress.setAttribute("r", ringR);
      const c2 = 2 * Math.PI * ringR;
      const pct = data.map.total ? data.map.resolved / data.map.total : 0;
      progress.setAttribute("stroke-dasharray", `${c2 * pct} ${c2}`);
      progress.setAttribute("transform", "rotate(-90)");
    }
    if (data.kind === "ticket") svgEl(g, "circle", "wf-gnode-halo").setAttribute("r", node.r + 3);
    svgEl(g, "circle", "wf-gnode-dot").setAttribute("r", node.r);
    if (ticket && !data.closed && ticket.assigned) {
      const s = node.r * 1.3;
      const icon = svgEl(g, "svg", "wf-gnode-claimed");
      icon.setAttribute("viewBox", "0 0 24 24");
      icon.setAttribute("x", -s / 2);
      icon.setAttribute("y", -s / 2);
      icon.setAttribute("width", s);
      icon.setAttribute("height", s);
      icon.innerHTML = '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" fill="none" stroke="currentColor"/><circle cx="12" cy="7" r="4" fill="none" stroke="currentColor"/>';
    }
    const label = svgEl(g, "text", "wf-gnode-label");
    label.textContent = `#${data.number}`;
    if (data.kind === "map") {
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("y", node.r + 22);
    } else {
      label.setAttribute("x", node.r + 4);
      label.setAttribute("dy", "0.35em");
    }
    return g;
  }
  function wobble(node) {
    if (!graph.waving) return [0, 0];
    const t = graph.waveTime;
    const a2 = node.x * 0.011 + node.y * 7e-3 - t * 0.9;
    const b = node.y * 0.013 - node.x * 6e-3 - t * 0.65;
    return [WAVE_AMP * (Math.sin(a2) + 0.5 * Math.sin(b + 1.7)), WAVE_AMP * (Math.cos(b) + 0.5 * Math.cos(a2 + 0.9))];
  }
  function draw() {
    for (const [id, el] of graph.nodeEls) {
      const node = graph.simNodes.get(id);
      if (!node) continue;
      const [ox, oy] = wobble(node);
      el.setAttribute("transform", `translate(${round(node.x + ox)},${round(node.y + oy)})`);
    }
    for (const { link: link2, el } of graph.edgeEls) {
      const s = link2.source, t = link2.target;
      if (typeof s !== "object" || typeof t !== "object") continue;
      const [sx, sy] = wobble(s), [tx, ty] = wobble(t);
      el.setAttribute("x1", round(s.x + sx));
      el.setAttribute("y1", round(s.y + sy));
      el.setAttribute("x2", round(t.x + tx));
      el.setAttribute("y2", round(t.y + ty));
    }
    checkOffscreen();
  }
  var OFFSCREEN_WATCH_MS = 2e3;
  var watch = /* @__PURE__ */ new Map();
  function checkOffscreen() {
    if (!tuning.refitOffscreen || watch.size === 0) return;
    const now2 = performance.now();
    const { width, height } = svg.getBoundingClientRect();
    const { x: x2, y: y2, k } = graph.view;
    for (const [id, w] of watch) {
      const node = graph.simNodes.get(id);
      if (now2 > w.until || !node) {
        watch.delete(id);
        continue;
      }
      if (tween) continue;
      const b = nodeBox(node);
      const off = x2 + (node.x + b.l) * k < 0 || y2 + (node.y + b.t) * k < 0 || x2 + (node.x + b.r) * k > width || y2 + (node.y + b.b) * k > height;
      if (!off) continue;
      if (w.entry) w.entry.refit = (w.entry.refit ?? 0) + 1;
      refitCount++;
      renderPanel();
      smoothFit();
      return;
    }
  }
  var refitCount = 0;
  function frame2(ms) {
    graph.waveTime = ms / 1e3;
    draw();
    if (graph.waving) requestAnimationFrame(frame2);
  }
  function setWaving(on) {
    const was = graph.waving;
    graph.waving = on;
    svg.classList.toggle("is-waving", on);
    document.body.classList.toggle("wf-graph-still", !on);
    if (on && !was) requestAnimationFrame(frame2);
    if (!on) draw();
  }
  function applyView() {
    viewport.setAttribute("transform", `translate(${round(graph.view.x)},${round(graph.view.y)}) scale(${graph.view.k})`);
  }
  function fitTarget() {
    const { width, height } = svg.getBoundingClientRect();
    const pad = 16;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const n of graph.simNodes.values()) {
      const b = nodeBox(n);
      minX = Math.min(minX, n.x + b.l - pad);
      maxX = Math.max(maxX, n.x + b.r + pad);
      minY = Math.min(minY, n.y + b.t - pad);
      maxY = Math.max(maxY, n.y + b.b + pad);
    }
    const k = Math.max(0.15, Math.min(width / (maxX - minX), height / (maxY - minY), 2));
    return { k, x: width / 2 - (minX + maxX) / 2 * k, y: height / 2 - (minY + maxY) / 2 * k };
  }
  function fit() {
    tween = null;
    graph.view = fitTarget();
    applyView();
  }
  var tween = null;
  function smoothFit() {
    if (!tuning.animate) return fit();
    tween = { from: { ...graph.view }, start: performance.now(), dur: 650 };
    requestAnimationFrame(tweenFrame);
  }
  function tweenFrame(now2) {
    if (!tween) return;
    const { width, height } = svg.getBoundingClientRect();
    const p = Math.min(1, (now2 - tween.start) / tween.dur);
    const e = 1 - Math.pow(1 - p, 3);
    const to = fitTarget(), from = tween.from;
    const center = (v) => [(width / 2 - v.x) / v.k, (height / 2 - v.y) / v.k];
    const [fx, fy] = center(from), [tx, ty] = center(to);
    const k = from.k * Math.pow(to.k / from.k, e);
    const cx = fx + (tx - fx) * e, cy = fy + (ty - fy) * e;
    graph.view = { k, x: width / 2 - cx * k, y: height / 2 - cy * k };
    applyView();
    if (p < 1) requestAnimationFrame(tweenFrame);
    else {
      tween = null;
      draw();
    }
  }
  svg.addEventListener("wheel", (e) => {
    e.preventDefault();
    tween = null;
    const r = svg.getBoundingClientRect();
    const px = e.clientX - r.left, py = e.clientY - r.top;
    const k = Math.min(4, Math.max(0.15, graph.view.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 15e-4))));
    const ratio = k / graph.view.k;
    graph.view = { k, x: px - (px - graph.view.x) * ratio, y: py - (py - graph.view.y) * ratio };
    applyView();
  }, { passive: false });
  var pan = null;
  svg.addEventListener("pointerdown", (e) => {
    tween = null;
    pan = { x: e.clientX, y: e.clientY, ox: graph.view.x, oy: graph.view.y };
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener("pointermove", (e) => {
    if (!pan) return;
    graph.view = { ...graph.view, x: pan.ox + e.clientX - pan.x, y: pan.oy + e.clientY - pan.y };
    applyView();
  });
  svg.addEventListener("pointerup", () => pan = null);
  var current = makeBase();
  var queue = [];
  var timers = [];
  var log = [];
  var syncNo = 0;
  function schedule(steps) {
    const n = steps.length;
    if (!tuning.animate || variant === "A" || n <= 1) return steps.map(() => 0);
    if (variant === "B") return steps.map((_, i) => i * tuning.gap);
    if (variant === "C") {
      const weights = steps.map((_, i) => 1 / (1 + i * 0.25));
      const sum = weights.slice(1).reduce((a2, b) => a2 + b, 0) || 1;
      let t2 = 0;
      return steps.map((_, i) => {
        if (i === 0) return 0;
        const gap = Math.min(tuning.maxGap, Math.max(tuning.minGap, tuning.budget * weights[i] / sum));
        return t2 += gap;
      });
    }
    let t = 0, lastMap = null;
    return steps.map((s, i) => {
      if (i > 0) t += s.mapOf === lastMap ? tuning.innerGap : tuning.mapPause;
      lastMap = s.mapOf;
      return t;
    });
  }
  function orderForVariant(steps) {
    if (variant !== "D") return steps;
    const firstSeen = /* @__PURE__ */ new Map();
    steps.forEach((s, i) => {
      if (!firstSeen.has(s.mapOf)) firstSeen.set(s.mapOf, i);
    });
    return [...steps].sort((a2, b) => firstSeen.get(a2.mapOf) - firstSeen.get(b.mapOf) || steps.indexOf(a2) - steps.indexOf(b));
  }
  function show(entries) {
    const changes = { pulse: /* @__PURE__ */ new Map(), entering: /* @__PURE__ */ new Set() };
    for (const entry of entries) {
      const { step } = entry;
      step.apply(current);
      entry.status = "done";
      if (step.kind === "addMap" || step.kind === "addTicket") {
        changes.entering.add(step.id);
        watch.set(step.id, { until: performance.now() + OFFSCREEN_WATCH_MS, entry });
      }
      if (step.kind === "removeTicket") continue;
      changes.pulse.set(step.id, step.kind === "claim" ? "claimed" : "changed");
    }
    mount(current, changes);
    if (variant === "D" && tuning.animate && entries.length === 1) spotlight(entries[0].step.mapOf);
    renderPanel();
  }
  function spotlight(mapId) {
    for (const [id, el] of graph.nodeEls) {
      const node = graph.simNodes.get(id);
      const owner = node.data.kind === "map" ? id : node.data.mapId;
      el.classList.toggle("p-dim", owner !== mapId);
    }
    for (const { link: link2, el } of graph.edgeEls) {
      const owner = graph.simNodes.get(link2.data.target)?.data.mapId;
      el.classList.toggle("p-dim", owner !== mapId);
    }
  }
  function clearSpotlight() {
    for (const el of document.querySelectorAll(".p-dim")) el.classList.remove("p-dim");
  }
  function flush() {
    timers.forEach(clearTimeout);
    timers = [];
    const rest = queue.filter((e) => e.status === "pending");
    queue = [];
    if (rest.length) {
      rest.forEach((e) => e.flushed = true);
      show(rest);
    }
    clearSpotlight();
  }
  function runSync(scenarioKey) {
    flush();
    const target = clone(current);
    SCENARIOS[scenarioKey].run(target);
    const steps = orderForVariant(diff(current, target));
    syncNo++;
    if (steps.length === 0) {
      log.unshift({ sync: syncNo, empty: true });
      renderPanel();
      return;
    }
    for (const m2 of derive(target).maps) {
      if (!current.maps.some((c2) => c2.id === m2.id)) graph.plannedRadius.set(m2.id, RING_BASE + m2.maxLayer * RING_STEP + DISC_PAD);
    }
    const at = schedule(steps);
    const entries = steps.map((step, i) => ({ step, at: at[i], status: "pending", sync: syncNo }));
    log = [{ sync: syncNo, header: SCENARIOS[scenarioKey].name, total: at[at.length - 1], n: steps.length }, ...entries, ...log].slice(0, 200);
    queue = entries;
    const byTime = /* @__PURE__ */ new Map();
    for (const e of entries) byTime.set(e.at, [...byTime.get(e.at) ?? [], e]);
    for (const [t, group] of byTime) {
      timers.push(setTimeout(() => {
        show(group);
        if (group.includes(entries[entries.length - 1])) {
          queue = [];
          timers.push(setTimeout(() => {
            clearSpotlight();
            graph.plannedRadius.clear();
          }, 700));
        }
      }, t));
    }
    renderPanel();
  }
  function reset() {
    timers.forEach(clearTimeout);
    timers = [];
    queue = [];
    log = [];
    syncNo = 0;
    current = makeBase();
    watch.clear();
    tween = null;
    refitCount = 0;
    Object.assign(graph, { simNodes: /* @__PURE__ */ new Map(), mapAnchors: /* @__PURE__ */ new Map(), plannedRadius: /* @__PURE__ */ new Map(), nodeEls: /* @__PURE__ */ new Map(), nodeSigs: /* @__PURE__ */ new Map(), prevLinkIds: null, lastKey: null, lastTopology: null, lastMapIds: null, progress: null });
    edgesGroup.replaceChildren();
    nodesGroup.replaceChildren();
    mount(current);
    renderPanel();
  }
  var panel = document.getElementById("panel");
  var scenarioSel = document.getElementById("scenario");
  for (const [k, s] of Object.entries(SCENARIOS)) scenarioSel.add(new Option(s.name, k));
  scenarioSel.value = "busy";
  document.getElementById("run").onclick = () => runSync(scenarioSel.value);
  document.getElementById("reset").onclick = reset;
  var animBox = document.getElementById("animate");
  animBox.onchange = () => {
    tuning.animate = animBox.checked;
    setWaving(tuning.animate);
  };
  var growBox = document.getElementById("grow");
  growBox.onchange = () => tuning.growIn = growBox.checked;
  var refitBox = document.getElementById("refit");
  refitBox.onchange = () => tuning.refitOnNewMap = refitBox.checked;
  var offscreenBox = document.getElementById("refit-offscreen");
  offscreenBox.onchange = () => tuning.refitOffscreen = offscreenBox.checked;
  document.getElementById("fit").onclick = fit;
  var TUNERS = {
    A: [],
    B: [["gap", "Gap between changes", 100, 1200, 25]],
    C: [["budget", "Whole-batch budget", 1e3, 1e4, 250], ["minGap", "Fastest gap", 40, 400, 10], ["maxGap", "Slowest gap", 200, 1500, 25]],
    D: [["innerGap", "Gap within a map", 40, 600, 10], ["mapPause", "Pause between maps", 200, 2e3, 50]]
  };
  function renderTuners() {
    const box = document.getElementById("tuners");
    box.replaceChildren();
    for (const [key, label, min, max, stepSize] of TUNERS[variant]) {
      const row = document.createElement("label");
      row.className = "tuner";
      const out = document.createElement("span");
      out.textContent = `${label}: ${tuning[key]} ms`;
      const input = document.createElement("input");
      Object.assign(input, { type: "range", min, max, step: stepSize, value: tuning[key] });
      input.oninput = () => {
        tuning[key] = Number(input.value);
        out.textContent = `${label}: ${tuning[key]} ms`;
      };
      row.append(out, input);
      box.append(row);
    }
    if (!TUNERS[variant].length) box.textContent = "No pacing: everything lands in one render.";
  }
  function renderPanel() {
    const list = document.getElementById("log");
    list.replaceChildren();
    const pending = queue.filter((e) => e.status === "pending").length;
    document.getElementById("status").textContent = pending ? `Playing: ${queue.length - pending}/${queue.length} shown` : `Idle \xB7 ${current.tickets.length} tickets, ${current.maps.length} maps`;
    document.getElementById("status").textContent += ` \xB7 ${refitCount} off-screen refit${refitCount === 1 ? "" : "s"}`;
    for (const e of log) {
      const li = document.createElement("li");
      if (e.header) {
        li.className = "hdr";
        li.textContent = `Sync ${e.sync}: ${e.header} \u2014 ${e.n} changes over ${(e.total / 1e3).toFixed(1)}s`;
      } else if (e.empty) {
        li.className = "hdr";
        li.textContent = `Sync ${e.sync}: nothing changed`;
      } else {
        li.className = e.status + (e.flushed ? " flushed" : "");
        const s = e.step;
        const extra = s.from ? ` \u2190 ${s.from.replace("t:", "#")}` : "";
        li.textContent = `${(e.at / 1e3).toFixed(2)}s  #${s.number} ${KIND_LABEL[s.kind]}${extra}${e.flushed ? " (flushed by next sync)" : ""}${e.refit ? `  \u21BB refit${e.refit > 1 ? ` \xD7${e.refit}` : ""}` : ""}`;
      }
      list.append(li);
    }
  }
  var bar = document.getElementById("switcher");
  function setVariant(v) {
    flush();
    variant = v;
    const url = new URL(location.href);
    url.searchParams.set("variant", v);
    history.replaceState(null, "", url);
    bar.querySelector(".label").textContent = `${v} (${VARIANTS[v].name})`;
    renderTuners();
  }
  var cycle = (d) => setVariant(KEYS[(KEYS.indexOf(variant) + d + KEYS.length) % KEYS.length]);
  bar.querySelector(".prev").onclick = () => cycle(-1);
  bar.querySelector(".next").onclick = () => cycle(1);
  document.addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea, select, [contenteditable]")) return;
    if (e.key === "ArrowLeft") cycle(-1);
    if (e.key === "ArrowRight") cycle(1);
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      runSync(scenarioSel.value);
    }
  });
  setVariant(variant);
  setWaving(true);
  reset();
})();
