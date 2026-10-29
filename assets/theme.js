(function () {
  var KEY = 'html-tools-theme';
  var root = document.documentElement;

  function preferred() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches
      ? 'light'
      : 'dark';
  }

  var saved = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch (e) {
    saved = null;
  }
  root.setAttribute('data-theme', saved === 'light' || saved === 'dark' ? saved : preferred());

  window.toggleTheme = function () {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try {
      localStorage.setItem(KEY, next);
    } catch (e) {
      /* 隐私模式下忽略 */
    }
    document.dispatchEvent(new CustomEvent('themechange'));
  };

  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('themeBtn');
    if (!btn) return;

    function sync() {
      btn.textContent = root.getAttribute('data-theme') === 'light' ? '深色' : '浅色';
    }

    btn.addEventListener('click', window.toggleTheme);
    document.addEventListener('themechange', sync);
    sync();
  });
})();
