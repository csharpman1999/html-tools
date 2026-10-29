/*
 * 纯 JS 实现的哈希算法：MD5 / SHA-1 / SHA-256。
 * 不依赖 Web Crypto，因此在 file:// 直接打开时也能运行。
 * 浏览器：window.Hashes；Node：module.exports（供测试）。
 * 输入为 Uint8Array，输出为小写十六进制字符串。
 */
(function (root) {
  'use strict';

  function rotl(x, c) { return (x << c) | (x >>> (32 - c)); }
  function rotr(x, c) { return (x >>> c) | (x << (32 - c)); }

  function toHexBE(n) {
    n = n >>> 0;
    return ('00000000' + n.toString(16)).slice(-8);
  }

  function toHexLE(n) {
    n = n >>> 0;
    var s = '';
    for (var i = 0; i < 4; i++) s += ('0' + ((n >>> (i * 8)) & 0xff).toString(16)).slice(-2);
    return s;
  }

  // bigEndian=true 时长度按大端写入（SHA-1/SHA-256）；false 为小端（MD5）。
  function paddedBuffer(bytes, bigEndian) {
    var l = bytes.length;
    var bitLen = l * 8;
    var withOne = l + 1;
    var padZeros = (56 - (withOne % 64) + 64) % 64;
    var total = withOne + padZeros + 8;
    var buf = new Uint8Array(total);
    buf.set(bytes);
    buf[l] = 0x80;
    var lo = bitLen >>> 0;
    var hi = Math.floor(bitLen / 0x100000000);
    if (bigEndian) {
      buf[total - 8] = (hi >>> 24) & 0xff; buf[total - 7] = (hi >>> 16) & 0xff; buf[total - 6] = (hi >>> 8) & 0xff; buf[total - 5] = hi & 0xff;
      buf[total - 4] = (lo >>> 24) & 0xff; buf[total - 3] = (lo >>> 16) & 0xff; buf[total - 2] = (lo >>> 8) & 0xff; buf[total - 1] = lo & 0xff;
    } else {
      buf[total - 8] = lo & 0xff; buf[total - 7] = (lo >>> 8) & 0xff; buf[total - 6] = (lo >>> 16) & 0xff; buf[total - 5] = (lo >>> 24) & 0xff;
      buf[total - 4] = hi & 0xff; buf[total - 3] = (hi >>> 8) & 0xff; buf[total - 2] = (hi >>> 16) & 0xff; buf[total - 1] = (hi >>> 24) & 0xff;
    }
    return buf;
  }

  var MD5_S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
  var MD5_K = [0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613, 0xfd469501,
    0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e, 0x49b40821,
    0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681, 0xe7d3fbc8,
    0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9, 0x8d2a4c8a,
    0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60, 0xbebfbc70,
    0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8, 0xc4ac5665,
    0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d, 0x85845dd1,
    0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391];

  function md5(bytes) {
    var buf = paddedBuffer(bytes, false);
    var total = buf.length;
    var a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    var M = new Array(16);
    for (var off = 0; off < total; off += 64) {
      for (var i = 0; i < 16; i++) {
        var j = off + i * 4;
        M[i] = (buf[j] | (buf[j + 1] << 8) | (buf[j + 2] << 16) | (buf[j + 3] << 24)) >>> 0;
      }
      var A = a0, B = b0, C = c0, D = d0;
      for (var i = 0; i < 64; i++) {
        // 每轮 4 次调用按 a,d,c,b 轮转选取参数
        var pa, pb, pc, pd, r = i & 3;
        if (r === 0) { pa = A; pb = B; pc = C; pd = D; }
        else if (r === 1) { pa = D; pb = A; pc = B; pd = C; }
        else if (r === 2) { pa = C; pb = D; pc = A; pd = B; }
        else { pa = B; pb = C; pc = D; pd = A; }

        var f;
        if (i < 16) f = (pb & pc) | ((~pb) & pd);
        else if (i < 32) f = (pd & pb) | ((~pd) & pc);
        else if (i < 48) f = pb ^ pc ^ pd;
        else f = pc ^ (pb | (~pd));

        var g;
        if (i < 16) g = i;
        else if (i < 32) g = (5 * i + 1) % 16;
        else if (i < 48) g = (3 * i + 5) % 16;
        else g = (7 * i) % 16;

        var na = (pb + rotl((pa + f + MD5_K[i] + M[g]) >>> 0, MD5_S[i])) >>> 0;
        if (r === 0) A = na; else if (r === 1) D = na; else if (r === 2) C = na; else B = na;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    return toHexLE(a0) + toHexLE(b0) + toHexLE(c0) + toHexLE(d0);
  }

  var SHA1_K = [0x5a827999, 0x6ed9eba1, 0x8f1bbcdc, 0xca62c1d6];

  function sha1(bytes) {
    var buf = paddedBuffer(bytes, true);
    var total = buf.length;
    var H = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0];
    var w = new Array(80);
    for (var off = 0; off < total; off += 64) {
      for (var i = 0; i < 16; i++) {
        var j = off + i * 4;
        w[i] = (buf[j] << 24 | buf[j + 1] << 16 | buf[j + 2] << 8 | buf[j + 3]) >>> 0;
      }
      for (var i = 16; i < 80; i++) {
        w[i] = rotl(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1) >>> 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4];
      for (var i = 0; i < 80; i++) {
        var f, k;
        if (i < 20) { f = (b & c) | ((~b) & d); k = SHA1_K[0]; }
        else if (i < 40) { f = b ^ c ^ d; k = SHA1_K[1]; }
        else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = SHA1_K[2]; }
        else { f = b ^ c ^ d; k = SHA1_K[3]; }
        var temp = (rotl(a, 5) + f + e + k + w[i]) >>> 0;
        e = d; d = c; c = rotl(b, 30); b = a; a = temp;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0; H[4] = (H[4] + e) >>> 0;
    }
    return H.map(toHexBE).join('');
  }

  var SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];

  function sha256(bytes) {
    var buf = paddedBuffer(bytes, true);
    var total = buf.length;
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var w = new Array(64);
    for (var off = 0; off < total; off += 64) {
      for (var i = 0; i < 16; i++) {
        var j = off + i * 4;
        w[i] = (buf[j] << 24 | buf[j + 1] << 16 | buf[j + 2] << 8 | buf[j + 3]) >>> 0;
      }
      for (var i = 16; i < 64; i++) {
        var s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        var s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (var i = 0; i < 64; i++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ ((~e) & g);
        var t1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    return H.map(toHexBE).join('');
  }

  var api = { md5: md5, sha1: sha1, sha256: sha256 };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Hashes = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
