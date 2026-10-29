/*
 * 全局居中提示（零依赖，自带样式）
 *   Toast.success('已复制到剪贴板');
 *   Toast.error('复制失败');
 *   Toast.show('提示内容', { type: 'info', duration: 2000, detail: '副标题' });
 * 颜色取自 theme.css 的 CSS 变量，未引入时使用内置兜底值。
 */
(function (global) {
  'use strict';

  var DEFAULT_DURATION = 1800;
  var MAX_VISIBLE = 3;
  var STYLE_ID = 'toast-style';
  var LAYER_ID = 'toast-layer';

  var ICONS = {
    success: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 8.6l3.1 3.1 6.5-6.6"/></svg>',
    error: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4.4 4.4l7.2 7.2M11.6 4.4l-7.2 7.2"/></svg>',
    warning: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.8l6 10.6H2z"/><path d="M8 6.6v3"/><path d="M8 11.6v.2"/></svg>',
    info: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="5.9"/><path d="M8 7.4v4"/><path d="M8 4.7v.2"/></svg>'
  };

  var CSS = [
    '.toast-layer{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483000;',
    'display:flex;flex-direction:column;align-items:center;gap:10px;width:max-content;',
    'max-width:min(440px,calc(100vw - 40px));pointer-events:none}',
    '.toast{display:flex;align-items:center;gap:10px;max-width:100%;padding:13px 20px;',
    'border:1px solid var(--border-strong,#344052);border-radius:12px;',
    'background:var(--surface,#161b22);color:var(--text,#e6edf3);',
    'font-family:var(--font-sans,system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif);',
    'font-size:14px;font-weight:500;line-height:1.5;text-align:left;',
    'box-shadow:0 16px 40px rgba(0,0,0,.34),0 2px 10px rgba(0,0,0,.26);',
    'opacity:0;transform:translateY(8px) scale(.96);',
    'transition:opacity .18s ease,transform .2s cubic-bezier(.2,.8,.3,1);',
    'will-change:opacity,transform}',
    '.toast[data-show="true"]{opacity:1;transform:none}',
    '.toast[data-type="success"]{--toast-accent:var(--success,#46c07a)}',
    '.toast[data-type="error"]{--toast-accent:var(--danger,#f0666a)}',
    '.toast[data-type="warning"]{--toast-accent:#e3a008}',
    '.toast[data-type="info"]{--toast-accent:var(--accent,#4c8dff)}',
    '.toast-icon{display:inline-flex;flex:none;width:18px;height:18px;color:var(--toast-accent,currentColor)}',
    '.toast-icon svg{display:block;width:100%;height:100%}',
    '.toast-text{display:flex;flex-direction:column;min-width:0;word-break:break-word}',
    '.toast-detail{margin-top:2px;color:var(--text-dim,#8b98a9);font-size:12px;font-weight:400}',
    '.toast[data-pulse="true"]{animation:toast-pulse .32s ease}',
    '@keyframes toast-pulse{0%{transform:scale(1)}40%{transform:scale(1.04)}100%{transform:scale(1)}}',
    '@media (max-width:520px){.toast{padding:11px 15px;font-size:13px}}',
    '@media (prefers-reduced-motion:reduce){.toast{transition:opacity .1s linear}.toast[data-pulse="true"]{animation:none}}'
  ].join('');

  var active = [];
  var seq = 0;

  if (global.Toast) return;

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  function layer() {
    var el = document.getElementById(LAYER_ID);
    if (el) return el;

    injectStyle();
    el = document.createElement('div');
    el.id = LAYER_ID;
    el.className = 'toast-layer';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('aria-atomic', 'false');
    document.body.appendChild(el);
    return el;
  }

  function normalizeType(type) {
    var value = String(type || 'info').toLowerCase();
    if (value === 'warn') return 'warning';
    if (value === 'err' || value === 'fail' || value === 'failed') return 'error';
    if (value === 'ok' || value === 'done') return 'success';
    return ICONS[value] ? value : 'info';
  }

  function build(message, type, detail) {
    var el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('data-type', type);
    el.setAttribute('data-show', 'false');

    var icon = document.createElement('span');
    icon.className = 'toast-icon';
    icon.innerHTML = ICONS[type];
    el.appendChild(icon);

    var textBox = document.createElement('span');
    textBox.className = 'toast-text';

    var text = document.createElement('span');
    text.className = 'toast-message';
    text.textContent = message;
    textBox.appendChild(text);

    if (detail) {
      var sub = document.createElement('span');
      sub.className = 'toast-detail';
      sub.textContent = detail;
      textBox.appendChild(sub);
    }

    el.appendChild(textBox);
    return el;
  }

  function schedule(item, duration) {
    if (!(duration > 0)) return null;
    return setTimeout(function () { dismiss(item); }, duration);
  }

  function dismiss(item, immediate) {
    var index = active.indexOf(item);
    if (index < 0) return;

    active.splice(index, 1);
    if (item.timer) {
      clearTimeout(item.timer);
      item.timer = null;
    }

    var el = item.el;
    if (immediate) {
      if (el.parentNode) el.parentNode.removeChild(el);
      return;
    }

    el.setAttribute('data-show', 'false');
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 220);
  }

  function clearAll() {
    active.slice().forEach(dismiss);
  }

  function show(message, options) {
    options = options || {};
    var text = String(message == null ? '' : message);
    var type = normalizeType(options.type);
    var duration = options.duration == null ? DEFAULT_DURATION : options.duration;
    var key = type + '\u0000' + text;

    // 连点同一操作时不叠加，只重置计时并轻微放大
    var last = active[active.length - 1];
    if (last && last.key === key) {
      if (last.timer) clearTimeout(last.timer);
      last.timer = schedule(last, duration);
      last.el.setAttribute('data-pulse', 'true');
      setTimeout(function () { last.el.setAttribute('data-pulse', 'false'); }, 340);
      return last.id;
    }

    var el = build(text, type, options.detail);
    layer().appendChild(el);

    var item = { id: ++seq, key: key, el: el, timer: null };
    active.push(item);

    if (active.length > MAX_VISIBLE) dismiss(active[0], true);

    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { el.setAttribute('data-show', 'true'); });
      });
    } else {
      setTimeout(function () { el.setAttribute('data-show', 'true'); }, 16);
    }

    item.timer = schedule(item, duration);
    return item.id;
  }

  function Toast(message, options) {
    if (typeof options === 'string') options = { type: options };
    return show(message, options);
  }

  Toast.show = show;
  Toast.clear = clearAll;
  Toast.success = function (message, options) {
    return show(message, merge(options, 'success'));
  };
  Toast.error = function (message, options) {
    return show(message, merge(options, 'error', 3000));
  };
  Toast.warning = function (message, options) {
    return show(message, merge(options, 'warning', 2400));
  };
  Toast.info = function (message, options) {
    return show(message, merge(options, 'info'));
  };

  function merge(options, type, fallbackDuration) {
    var result = { type: type };
    if (fallbackDuration != null) result.duration = fallbackDuration;

    if (typeof options === 'string') {
      result.detail = options;
      return result;
    }
    if (options) {
      for (var key in options) {
        if (Object.prototype.hasOwnProperty.call(options, key)) result[key] = options[key];
      }
    }
    return result;
  }

  global.Toast = Toast;
})(window);
