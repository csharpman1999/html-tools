/* Android 签名密钥库生成核心：ASN.1/DER + X.509 自签证书 + Sun JKS 容器
 * 只用 Web Crypto（crypto.subtle），不依赖任何第三方库与网络 */
(function (root, factory) {
  var X509 = root.X509 || (typeof module === 'object' && module.exports ? require('./x509.js') : null);
  if (typeof module === 'object' && module.exports) module.exports = factory(X509);
  else root.Keystore = factory(X509);
})(typeof self !== 'undefined' ? self : this, function (X509) {
  'use strict';

  /* ============ 字节与 DER 基础 ============ */

  function u8(v) { return v instanceof Uint8Array ? v : new Uint8Array(v); }

  function cat(parts) {
    var n = 0, i;
    for (i = 0; i < parts.length; i++) n += parts[i].length;
    var out = new Uint8Array(n), off = 0;
    for (i = 0; i < parts.length; i++) { out.set(parts[i], off); off += parts[i].length; }
    return out;
  }

  function ascii(s) {
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 255;
    return out;
  }

  function be32(n) {
    return u8([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
  }

  function be64(n) {
    var out = new Uint8Array(8);
    for (var i = 7; i >= 0; i--) { out[i] = n % 256; n = Math.floor(n / 256); }
    return out;
  }

  function derLen(n) {
    if (n < 128) return u8([n]);
    var a = [];
    while (n > 0) { a.unshift(n & 255); n = Math.floor(n / 256); }
    return u8([128 | a.length].concat(a));
  }

  function tlv(tag, body) { return cat([u8([tag]), derLen(body.length), body]); }

  function seq() { return tlv(0x30, cat(Array.prototype.slice.call(arguments))); }
  function setOf() { return tlv(0x31, cat(Array.prototype.slice.call(arguments))); }
  function octets(b) { return tlv(0x04, u8(b)); }
  function bits(b, unused) { return tlv(0x03, cat([u8([unused || 0]), u8(b)])); }
  function nullDer() { return u8([0x05, 0x00]); }

  function integer(n) {
    var a = [], v = n;
    if (v === 0) return tlv(0x02, u8([0]));
    while (v > 0) { a.unshift(v & 255); v = Math.floor(v / 256); }
    if (a[0] & 0x80) a.unshift(0);
    return tlv(0x02, u8(a));
  }

  // 大整数（证书序列号 / ECDSA 的 r,s）：去前导零，必要时补 0 保证正数
  function intFrom(b) {
    b = u8(b);
    var i = 0;
    while (i < b.length - 1 && b[i] === 0) i++;
    b = b.slice(i);
    if (b[0] & 0x80) b = cat([u8([0]), b]);
    return tlv(0x02, b);
  }

  function oid(s) {
    var p = s.split('.').map(Number);
    var out = [p[0] * 40 + p[1]];
    for (var i = 2; i < p.length; i++) {
      var v = p[i], enc = [v & 0x7f];
      while ((v = Math.floor(v / 128)) > 0) enc.unshift((v & 0x7f) | 0x80);
      out.push.apply(out, enc);
    }
    return tlv(0x06, u8(out));
  }

  // 可打印字符用 PrintableString，其余用 UTF8String（与 keytool 一致）
  var PRINTABLE = /^[A-Za-z0-9 '()+,\-.\/:?=]*$/;
  function dirStr(s) {
    if (s && PRINTABLE.test(s)) return tlv(0x13, ascii(s));
    return tlv(0x0c, new TextEncoder().encode(s));
  }

  function timeDer(d) {
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    var y = d.getUTCFullYear();
    var rest = p2(d.getUTCMonth() + 1) + p2(d.getUTCDate()) +
      p2(d.getUTCHours()) + p2(d.getUTCMinutes()) + p2(d.getUTCSeconds()) + 'Z';
    if (y >= 1950 && y < 2050) return tlv(0x17, ascii(String(y).slice(2) + rest));
    return tlv(0x18, ascii(String(y) + rest));
  }

  function readTlv(b, o) {
    var tag = b[o], p = o + 1, l = b[p++];
    if (l & 0x80) {
      var n = l & 0x7f;
      l = 0;
      for (var i = 0; i < n; i++) l = l * 256 + b[p++];
    }
    return { tag: tag, start: p, len: l, end: p + l };
  }

  function hex(b, sep) {
    var out = [], i;
    for (i = 0; i < b.length; i++) out.push((b[i] < 16 ? '0' : '') + b[i].toString(16).toUpperCase());
    return out.join(sep || '');
  }

  function randomBytes(n) {
    var b = new Uint8Array(n);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(b);
    else for (var i = 0; i < n; i++) b[i] = Math.floor(Math.random() * 256);
    return b;
  }

  /* ============ 2. OID 表 ============ */

  var OID = {
    sha256RSA: '1.2.840.113549.1.1.11',
    ecdsaSHA256: '1.2.840.10045.4.3.2',
    ecdsaSHA384: '1.2.840.10045.4.3.3',
    basicConstraints: '2.5.29.19',
    keyUsage: '2.5.29.15',
    subjectKeyId: '2.5.29.14',
    authorityKeyId: '2.5.29.35',
    CN: '2.5.4.3', OU: '2.5.4.11', O: '2.5.4.10',
    L: '2.5.4.7', ST: '2.5.4.8', C: '2.5.4.6'
  };

  var DN_ORDER = ['CN', 'OU', 'O', 'L', 'ST', 'C'];

  /* ============ 3. 证书主体（X.500 Name）============ */

  function dnSequence(dn) {
    var parts = [];
    for (var i = 0; i < DN_ORDER.length; i++) {
      var k = DN_ORDER[i], v = dn[k];
      if (v === undefined || v === null || String(v).trim() === '') continue;
      parts.push(setOf(seq(oid(OID[k]), dirStr(String(v).trim()))));
    }
    if (!parts.length) throw new Error('证书主体不能为空');
    return seq.apply(null, parts);
  }

  function dnText(dn) {
    var out = [];
    for (var i = 0; i < DN_ORDER.length; i++) {
      var v = dn[DN_ORDER[i]];
      if (v !== undefined && v !== null && String(v).trim() !== '') out.push(DN_ORDER[i] + '=' + String(v).trim());
    }
    return out.join(', ');
  }

  /* ============ 4. 自签证书 ============ */

  // 从 SPKI 中取出 subjectPublicKey 的 BIT STRING 内容（算 SKI 用）
  function pubKeyBits(spki) {
    var outer = readTlv(spki, 0);
    var alg = readTlv(spki, outer.start);
    var b = readTlv(spki, alg.end);
    if (b.tag !== 0x03) throw new Error('SPKI 结构异常');
    return u8(spki.slice(b.start + 1, b.end));
  }

  function extEnt(id, critical, value) {
    return critical
      ? seq(oid(id), tlv(0x01, u8([0xff])), octets(value))
      : seq(oid(id), octets(value));
  }

  function ecdsaSigToDer(raw) {
    var half = raw.length >> 1;
    return seq(intFrom(raw.slice(0, half)), intFrom(raw.slice(half)));
  }

  async function buildCert(o) {
    var subtle = o.subtle;
    var algId = o.sigAlg.rsa
      ? seq(oid(o.sigAlg.oid), nullDer())
      : seq(oid(o.sigAlg.oid));

    var ski = u8(await subtle.digest('SHA-1', pubKeyBits(o.spki)));
    var extensions = [
      extEnt(OID.basicConstraints, true, seq(tlv(0x01, u8([0xff])))),
      extEnt(OID.keyUsage, true, bits(u8([0x86]), 1)),
      extEnt(OID.subjectKeyId, false, octets(ski)),
      extEnt(OID.authorityKeyId, false, seq(tlv(0x80, ski)))
    ];

    var tbs = seq(
      tlv(0xa0, integer(2)),
      intFrom(o.serial),
      algId,
      dnSequence(o.subject),
      seq(timeDer(o.notBefore), timeDer(o.notAfter)),
      dnSequence(o.subject),
      u8(o.spki),
      tlv(0xa3, seq.apply(null, extensions))
    );

    var sig;
    if (o.sigAlg.rsa) {
      sig = u8(await subtle.sign({ name: 'RSASSA-PKCS1-v1_5' }, o.privateKey, tbs));
    } else {
      var raw = u8(await subtle.sign({ name: 'ECDSA', hash: o.sigAlg.hash }, o.privateKey, tbs));
      sig = ecdsaSigToDer(raw);
    }

    return seq(tbs, algId, bits(sig, 0));
  }

  /* ============ 5. Sun JKS 容器 ============ */

  // Java 的 writeUTF：先 2 字节长度，再 modified UTF-8（代理对按两个 3 字节编码）
  function javaUtf(s) {
    var b = [];
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 1 && c <= 0x7f) b.push(c);
      else if (c <= 0x7ff) b.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else b.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return cat([u8([(b.length >> 8) & 255, b.length & 255]), u8(b)]);
  }

  // 口令按 UTF-16BE 编码（Java KeyProtector 的做法）
  function utf16be(s) {
    var out = new Uint8Array(s.length * 2);
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      out[i * 2] = (c >> 8) & 255;
      out[i * 2 + 1] = c & 255;
    }
    return out;
  }

  // Sun KeyProtector：SHA-1 派生的密钥流异或 + SHA-1 校验和
  async function protectKey(subtle, pw, key, salt) {
    var enc = new Uint8Array(key.length);
    var d = u8(await subtle.digest('SHA-1', cat([pw, salt])));
    var i = 0, j;
    while (i < key.length) {
      for (j = 0; j < 20 && i < key.length; j++, i++) enc[i] = key[i] ^ d[j];
      if (i < key.length) d = u8(await subtle.digest('SHA-1', cat([pw, d])));
    }
    var chk = u8(await subtle.digest('SHA-1', cat([pw, key])));
    return cat([salt, enc, chk]);
  }

  async function buildJKS(o) {
    var subtle = o.subtle;
    var pw = utf16be(o.password);
    var protectedKey = await protectKey(subtle, pw, o.pkcs8, o.salt || randomBytes(20));
    var epki = seq(
      seq(oid('1.3.6.1.4.1.42.2.17.1.1'), nullDer()),
      octets(protectedKey)
    );

    var body = cat([
      be32(0xfeedfeed), be32(2), be32(1),
      be32(1), javaUtf(o.alias), be64(o.timestamp || Date.now()),
      be32(epki.length), epki,
      be32(1), javaUtf('X.509'), be32(o.cert.length), o.cert
    ]);

    var digest = u8(await subtle.digest('SHA-1', cat([pw, ascii('Mighty Aphrodite'), body])));
    return cat([body, digest]);
  }

  /* ============ 6. 口令 ============ */

  var PW_CHARS = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#%^&*-_=+?';

  function randomPassword(len) {
    var n = Math.max(6, Math.min(128, len || 16));
    var out = '';
    var buf = new Uint8Array(n * 2);
    var limit = 256 - (256 % PW_CHARS.length);
    while (out.length < n) {
      crypto.getRandomValues(buf);
      for (var i = 0; i < buf.length && out.length < n; i++) {
        if (buf[i] < limit) out += PW_CHARS.charAt(buf[i] % PW_CHARS.length);
      }
    }
    return out;
  }

  /* ============ 7. 生成入口 ============ */

  async function generate(opts) {
    var o = opts || {};
    var subtle = o.subtle || (typeof crypto !== 'undefined' ? crypto.subtle : null);
    if (!subtle) throw new Error('当前浏览器不支持 Web Crypto（crypto.subtle）');

    var algo = String(o.algo || 'RSA').toUpperCase();
    var alias = String(o.alias || 'release').trim();
    var password = String(o.password || '');
    if (!alias) throw new Error('别名不能为空');
    if (password.length < 6) throw new Error('密码至少 6 位');

    var dn = {};
    var src = o.dn || {};
    for (var i = 0; i < DN_ORDER.length; i++) {
      var k = DN_ORDER[i], v = src[k] !== undefined ? src[k] : src[k.toLowerCase()];
      if (v !== undefined) dn[k] = String(v).trim();
    }
    if (!dn.CN) throw new Error('证书名字与姓氏（CN）不能为空');

    var keyPair, sigAlg, spec;
    if (algo === 'EC') {
      var curve = o.curve === 'P-384' ? 'P-384' : 'P-256';
      spec = { name: 'ECDSA', namedCurve: curve };
      sigAlg = curve === 'P-384'
        ? { oid: OID.ecdsaSHA384, hash: 'SHA-384' }
        : { oid: OID.ecdsaSHA256, hash: 'SHA-256' };
      keyPair = await subtle.generateKey(spec, true, ['sign', 'verify']);
    } else {
      spec = {
        name: 'RSASSA-PKCS1-v1_5',
        modulusLength: o.size || 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: 'SHA-256'
      };
      sigAlg = { oid: OID.sha256RSA, hash: 'SHA-256', rsa: true };
      keyPair = await subtle.generateKey(spec, true, ['sign', 'verify']);
    }

    var pkcs8 = u8(await subtle.exportKey('pkcs8', keyPair.privateKey));
    var spki = u8(await subtle.exportKey('spki', keyPair.publicKey));

    var now = o.now ? new Date(o.now) : new Date();
    var years = Math.max(1, Math.min(100, Number(o.years) || 30));
    var notBefore = new Date(now.getTime() - 864e5);
    var notAfter = new Date(now.getTime() + Math.round(years * 365.2425 * 864e5));
    var serial = o.serial ? u8(o.serial) : randomBytes(16);

    var cert = await buildCert({
      subtle: subtle, spki: spki, privateKey: keyPair.privateKey, sigAlg: sigAlg,
      subject: dn, serial: serial, notBefore: notBefore, notAfter: notAfter
    });

    var jks = await buildJKS({
      subtle: subtle, alias: alias, password: password, pkcs8: pkcs8,
      cert: cert, salt: o.salt, timestamp: o.timestamp !== undefined ? o.timestamp : now.getTime()
    });

    function fp(hash) {
      return subtle.digest(hash, cert).then(function (d) { return hex(u8(d), ':'); });
    }

    return {
      jks: jks,
      cert: cert,
      pkcs8: pkcs8,
      spki: spki,
      alias: alias,
      password: password,
      algorithm: algo === 'EC' ? ('EC ' + spec.namedCurve) : ('RSA ' + spec.modulusLength),
      sigAlg: algo === 'EC' ? (spec.namedCurve === 'P-384' ? 'SHA384withECDSA' : 'SHA256withECDSA') : 'SHA256withRSA',
      version: 'JKS v2',
      serial: hex(serial, ':'),
      subject: dnText(dn),
      notBefore: notBefore,
      notAfter: notAfter,
      sha256: await fp('SHA-256'),
      sha1: await fp('SHA-1'),
      size: jks.length
    };
  }

  /* ============ 8. JKS 读取（证书为明文，无需密码）============ */

  function decodeJavaUtf(raw) {
    var out = '', i = 0;
    while (i < raw.length) {
      var c = raw[i++];
      if (c < 0x80) out += String.fromCharCode(c);
      else if ((c & 0xe0) === 0xc0) out += String.fromCharCode(((c & 0x1f) << 6) | (raw[i++] & 0x3f));
      else if ((c & 0xf0) === 0xe0) {
        var d = raw[i++], e = raw[i++];
        var cp = ((c & 0x0f) << 12) | ((d & 0x3f) << 6) | (e & 0x3f);
        if (cp >= 0xd800 && cp <= 0xdbff && i + 2 < raw.length &&
            (raw[i] & 0xf0) === 0xe0 && (raw[i + 1] & 0xc0) === 0x80 && (raw[i + 2] & 0xc0) === 0x80) {
          var lo = ((raw[i] & 0x0f) << 12) | ((raw[i + 1] & 0x3f) << 6) | (raw[i + 2] & 0x3f);
          if (lo >= 0xdc00 && lo <= 0xdfff) {
            cp = 0x10000 + ((cp - 0xd800) << 10) + (lo - 0xdc00);
            i += 3;
          }
        }
        out += String.fromCodePoint(cp);
      }
    }
    return out;
  }

  async function readJks(buffer, password) {
    if (!X509) throw new Error('X509 解析模块不可用');
    var subtle = typeof crypto !== 'undefined' ? crypto.subtle : null;
    if (!subtle) throw new Error('当前浏览器不支持 Web Crypto（crypto.subtle）');
    var b = u8(buffer), pos = 0;
    function u32() {
      if (pos + 4 > b.length) throw new Error('JKS 数据截断');
      var v = ((b[pos] << 24) | (b[pos + 1] << 16) | (b[pos + 2] << 8) | b[pos + 3]) >>> 0;
      pos += 4; return v;
    }
    function u64() {
      if (pos + 8 > b.length) throw new Error('JKS 数据截断');
      var v = 0;
      for (var i = 0; i < 8; i++) v = v * 256 + b[pos++];
      return v;
    }
    function take(n) {
      if (n < 0 || pos + n > b.length) throw new Error('JKS 数据截断');
      var s = b.subarray(pos, pos + n); pos += n; return s;
    }
    function jutf() {
      if (pos + 2 > b.length) throw new Error('JKS 数据截断');
      var len = (b[pos] << 8) | b[pos + 1]; pos += 2;
      return decodeJavaUtf(take(len));
    }

    var magic = u32(), fmt;
    if (magic === 0xfeedfeed) fmt = 'JKS';
    else if (magic === 0xcececece) fmt = 'JCEKS';
    else throw new Error('不是有效的密钥库文件（magic=0x' + magic.toString(16).toUpperCase() + '）');
    var version = u32(), count = u32();
    if (count > 100000) throw new Error('条目数量异常');

    var entries = [];
    for (var e = 0; e < count; e++) {
      var tag = u32();
      var alias = jutf();
      var dateMs = u64();
      if (tag === 1) {
        var keyLen = u32();
        take(keyLen);
      } else if (tag !== 2) {
        throw new Error('不支持的条目类型 tag=' + tag);
      }
      var chainLen = u32();
      if (chainLen > 1000) throw new Error('证书链长度异常');
      var chain = [];
      for (var j = 0; j < chainLen; j++) {
        var certType = jutf();
        var certLen = u32();
        var der = take(certLen);
        var info = X509.parseCertificate(der);
        chain.push({
          type: certType, der: der, pem: X509.bytesToPem(der), info: info, size: der.length,
          sha1: hex(u8(await subtle.digest('SHA-1', der)), ':'),
          sha256: hex(u8(await subtle.digest('SHA-256', der)), ':')
        });
      }
      entries.push({
        tag: tag,
        type: tag === 1 ? 'PrivateKeyEntry' : 'TrustedCertificateEntry',
        alias: alias, date: new Date(dateMs), chain: chain
      });
    }

    var integrity = null;
    if (password && b.length >= 20) {
      var bodyEnd = b.length - 20;
      var msg = cat([utf16be(String(password)), ascii('Mighty Aphrodite'), b.subarray(0, bodyEnd)]);
      var calc = u8(await subtle.digest('SHA-1', msg));
      integrity = hex(calc) === hex(b.subarray(bodyEnd));
    }
    return {
      format: fmt, version: version, count: count, entries: entries,
      integrity: integrity, size: b.length
    };
  }

  return {
    generate: generate,
    readJks: readJks,
    buildJKS: buildJKS,
    buildCert: buildCert,
    dnText: dnText,
    randomPassword: randomPassword,
    randomBytes: randomBytes,
    hex: hex,
    der: {
      tlv: tlv, seq: seq, oid: oid, integer: integer, intFrom: intFrom,
      bits: bits, octets: octets, readTlv: readTlv, timeDer: timeDer, dirStr: dirStr
    }
  };
});
