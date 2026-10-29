/*
 * 纯 JS 二维码编码器（字节模式，版本 1-40，纠错 L/M/Q/H）。
 * 浏览器：window.QRCode；Node：module.exports（供测试）。
 * 输出为模块矩阵（1 为深色），绘制交给页面用 canvas 完成。
 */
(function (root) {
  'use strict';

  var ECL = { L: 0, M: 1, Q: 2, H: 3 };
  var FORMAT_BITS = [1, 0, 3, 2];

  // 每块纠错码字数，下标 [纠错级别][版本]，版本 1-40
  var ECC_PER_BLOCK = [
    [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    [13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]
  ];

  // 纠错块数
  var NUM_BLOCKS = [
    [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    [1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]
  ];

  var EXP = new Array(512);
  var LOG = new Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function utf8Bytes(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var c2 = str.charCodeAt(i + 1);
        if (c2 >= 0xdc00 && c2 <= 0xdfff) {
          var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
          out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
          i++;
        } else {
          out.push(0xef, 0xbf, 0xbd);
        }
      } else if (c >= 0xd800 && c <= 0xdfff) {
        out.push(0xef, 0xbf, 0xbd);
      } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return out;
  }

  function rawDataModules(ver) {
    var result = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      var numAlign = Math.floor(ver / 7) + 2;
      result -= (25 * numAlign - 10) * numAlign - 55;
      if (ver >= 7) result -= 36;
    }
    return result;
  }

  function totalCodewords(ver) {
    return Math.floor(rawDataModules(ver) / 8);
  }

  function dataCodewords(ver, ecl) {
    return totalCodewords(ver) - ECC_PER_BLOCK[ecl][ver - 1] * NUM_BLOCKS[ecl][ver - 1];
  }

  function aligns(ver) {
    if (ver === 1) return [];
    var numAlign = Math.floor(ver / 7) + 2;
    var step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (numAlign * 2 - 2)) * 2;
    var result = [6];
    for (var pos = ver * 4 + 10; result.length < numAlign; pos -= step) result.splice(1, 0, pos);
    return result;
  }

  // 生成多项式（去掉首项 1），系数按高次到低次
  function generatorPoly(degree) {
    var g = [1];
    for (var i = 0; i < degree; i++) {
      var next = new Array(g.length + 1);
      for (var k = 0; k < next.length; k++) next[k] = 0;
      for (var j = 0; j < g.length; j++) {
        next[j] ^= g[j];
        next[j + 1] ^= gfMul(g[j], EXP[i]);
      }
      g = next;
    }
    return g.slice(1);
  }

  function rsEncode(block, ecLen) {
    var gen = generatorPoly(ecLen);
    var res = new Array(ecLen);
    for (var i = 0; i < ecLen; i++) res[i] = 0;
    for (var b = 0; b < block.length; b++) {
      var factor = block[b] ^ res[0];
      res.shift();
      res.push(0);
      if (factor !== 0) {
        for (var j = 0; j < ecLen; j++) res[j] ^= gfMul(gen[j], factor);
      }
    }
    return res;
  }

  function encode(text, eclName, forcedMask, forcedVersion) {
    var ecl = ECL[eclName];
    if (ecl === undefined) ecl = ECL.M;
    var data = utf8Bytes(String(text));

    var ver = 0;
    for (var v = 1; v <= 40; v++) {
      var bitsNeed = 4 + (v <= 9 ? 8 : 16) + data.length * 8;
      if (bitsNeed <= dataCodewords(v, ecl) * 8) { ver = v; break; }
    }
    if (forcedVersion) {
      var needBits = 4 + (forcedVersion <= 9 ? 8 : 16) + data.length * 8;
      if (needBits > dataCodewords(forcedVersion, ecl) * 8) throw new Error('内容超出指定版本容量');
      ver = forcedVersion;
    }
    if (!ver) throw new Error('内容过长，最多约 2953 字节');

    var capBits = dataCodewords(ver, ecl) * 8;
    var bits = [];
    function push(val, len) {
      for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    }
    push(0x4, 4);
    push(data.length, ver <= 9 ? 8 : 16);
    for (var i = 0; i < data.length; i++) push(data[i], 8);
    push(0, Math.min(4, capBits - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);
    var padBytes = [0xec, 0x11], pi = 0;
    while (bits.length < capBits) { push(padBytes[pi], 8); pi ^= 1; }

    var codewords = [];
    for (var k = 0; k < bits.length; k += 8) {
      var byteVal = 0;
      for (var m = 0; m < 8; m++) byteVal = (byteVal << 1) | bits[k + m];
      codewords.push(byteVal);
    }

    var numBlocks = NUM_BLOCKS[ecl][ver - 1];
    var ecLen = ECC_PER_BLOCK[ecl][ver - 1];
    var rawCodewords = totalCodewords(ver);
    var numShort = numBlocks - rawCodewords % numBlocks;
    var shortLen = Math.floor(rawCodewords / numBlocks);

    var blocks = [];
    for (var b = 0, off = 0; b < numBlocks; b++) {
      var datLen = shortLen - ecLen + (b < numShort ? 0 : 1);
      var dat = codewords.slice(off, off + datLen);
      off += datLen;
      blocks.push({ dat: dat, ec: rsEncode(dat, ecLen) });
    }

    var all = [];
    var maxDat = shortLen - ecLen + 1;
    for (var c = 0; c < maxDat; c++) {
      for (var bi = 0; bi < blocks.length; bi++) {
        if (c < blocks[bi].dat.length) all.push(blocks[bi].dat[c]);
      }
    }
    for (var e = 0; e < ecLen; e++) {
      for (var bj = 0; bj < blocks.length; bj++) all.push(blocks[bj].ec[e]);
    }

    var size = ver * 4 + 17;
    var modules = new Uint8Array(size * size);
    for (var q = 0; q < modules.length; q++) modules[q] = 0;
    var isFunc = new Uint8Array(size * size);

    function setFunc(x, y, dark) {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      modules[y * size + x] = dark ? 1 : 0;
      isFunc[y * size + x] = 1;
    }

    // 定时图形（先画，定位图形后画以覆盖交界处）
    for (var t = 0; t < size; t++) {
      setFunc(6, t, t % 2 === 0);
      setFunc(t, 6, t % 2 === 0);
    }

    // 定位图形 + 分隔符
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) {
        for (var dx = -4; dx <= 4; dx++) {
          var dist = Math.max(Math.abs(dx), Math.abs(dy));
          setFunc(cx + dx, cy + dy, dist !== 2 && dist !== 4);
        }
      }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);

    // 校正图形
    var al = aligns(ver);
    for (var ai = 0; ai < al.length; ai++) {
      for (var aj = 0; aj < al.length; aj++) {
        if ((ai === 0 && aj === 0) || (ai === 0 && aj === al.length - 1) || (ai === al.length - 1 && aj === 0)) continue;
        for (var dy2 = -2; dy2 <= 2; dy2++) {
          for (var dx2 = -2; dx2 <= 2; dx2++) {
            setFunc(al[ai] + dx2, al[aj] + dy2, Math.max(Math.abs(dx2), Math.abs(dy2)) !== 1);
          }
        }
      }
    }

    function formatBits(mask) {
      var data = (FORMAT_BITS[ecl] << 3) | mask;
      var rem = data;
      for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      return ((data << 10) | rem) ^ 0x5412;
    }

    function drawFormat(mask) {
      var bitsF = formatBits(mask);
      function bit(i) { return (bitsF >>> i) & 1; }
      for (var i = 0; i <= 5; i++) setFunc(8, i, bit(i));
      setFunc(8, 7, bit(6));
      setFunc(8, 8, bit(7));
      setFunc(7, 8, bit(8));
      for (var j = 9; j < 15; j++) setFunc(14 - j, 8, bit(j));
      for (var k = 0; k < 8; k++) setFunc(size - 1 - k, 8, bit(k));
      for (var m = 8; m < 15; m++) setFunc(8, size - 15 + m, bit(m));
      setFunc(8, size - 8, 1);
    }
    drawFormat(0);

    if (ver >= 7) {
      var remV = ver;
      for (var i = 0; i < 12; i++) remV = (remV << 1) ^ ((remV >>> 11) * 0x1f25);
      var vBits = (ver << 12) | remV;
      for (var n = 0; n < 18; n++) {
        var bitV = (vBits >>> n) & 1;
        var a1 = size - 11 + n % 3, b1 = Math.floor(n / 3);
        setFunc(a1, b1, bitV);
        setFunc(b1, a1, bitV);
      }
    }

    // 放置数据位
    var di = 0;
    var totalBits = all.length * 8;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var jj = 0; jj < 2; jj++) {
          var x = right - jj;
          var upward = ((right + 1) & 2) === 0;
          var y = upward ? size - 1 - vert : vert;
          var idx = y * size + x;
          if (!isFunc[idx] && di < totalBits) {
            var cv = all[di >>> 3];
            modules[idx] = (cv >>> (7 - (di & 7))) & 1;
            di++;
          }
        }
      }
    }

    var MASKS = [
      function (x, y) { return (x + y) % 2 === 0; },
      function (x, y) { return y % 2 === 0; },
      function (x, y) { return x % 3 === 0; },
      function (x, y) { return (x + y) % 3 === 0; },
      function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; },
      function (x, y) { return (x * y) % 2 + (x * y) % 3 === 0; },
      function (x, y) { return ((x * y) % 2 + (x * y) % 3) % 2 === 0; },
      function (x, y) { return ((x + y) % 2 + (x * y) % 3) % 2 === 0; }
    ];

    function penalty() {
      var score = 0;
      var line = '';
      var x, y;
      for (y = 0; y < size; y++) {
        line = '';
        for (x = 0; x < size; x++) line += modules[y * size + x];
        score += runPenalty(line);
        score += patternPenalty(line);
      }
      for (x = 0; x < size; x++) {
        line = '';
        for (y = 0; y < size; y++) line += modules[y * size + x];
        score += runPenalty(line);
        score += patternPenalty(line);
      }
      for (y = 0; y < size - 1; y++) {
        for (x = 0; x < size - 1; x++) {
          var c0 = modules[y * size + x];
          if (c0 === modules[y * size + x + 1] && c0 === modules[(y + 1) * size + x] && c0 === modules[(y + 1) * size + x + 1]) score += 3;
        }
      }
      var darkCount = 0;
      for (var i = 0; i < modules.length; i++) darkCount += modules[i];
      var total = size * size;
      var k = Math.ceil(Math.abs(darkCount * 20 - total * 10) / total) - 1;
      score += k * 10;
      return score;
    }

    function runPenalty(line) {
      var score = 0, run = 1;
      for (var i = 1; i < line.length; i++) {
        if (line[i] === line[i - 1]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else run = 1;
      }
      return score;
    }

    function patternPenalty(line) {
      var score = 0;
      var patterns = ['10111010000', '00001011101'];
      for (var p = 0; p < patterns.length; p++) {
        var pat = patterns[p], from = 0, pos;
        while ((pos = line.indexOf(pat, from)) !== -1) { score += 40; from = pos + 1; }
      }
      return score;
    }

    var bestMask = 0, bestScore = Infinity;
    var base = modules.slice();
    if (typeof forcedMask === 'number' && forcedMask >= 0 && forcedMask < 8) {
      bestMask = forcedMask;
    } else {
      for (var mk = 0; mk < 8; mk++) {
        modules.set(base);
        for (var y2 = 0; y2 < size; y2++) {
          for (var x2 = 0; x2 < size; x2++) {
            if (!isFunc[y2 * size + x2] && MASKS[mk](x2, y2)) modules[y2 * size + x2] ^= 1;
          }
        }
        drawFormat(mk);
        var sc = penalty();
        if (sc < bestScore) { bestScore = sc; bestMask = mk; }
      }
    }
    modules.set(base);
    for (var y3 = 0; y3 < size; y3++) {
      for (var x3 = 0; x3 < size; x3++) {
        if (!isFunc[y3 * size + x3] && MASKS[bestMask](x3, y3)) modules[y3 * size + x3] ^= 1;
      }
    }
    drawFormat(bestMask);

    return {
      size: size,
      version: ver,
      ecl: ['L', 'M', 'Q', 'H'][ecl],
      mask: bestMask,
      modules: modules,
      bytes: data.length
    };
  }

  var api = { encode: encode, utf8Bytes: utf8Bytes };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.QRCode = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
