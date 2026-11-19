/* X.509 / DER 证书解析（纯函数，无 DOM 依赖）：由 cert.html 抽取，供多个工具共用 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.X509 = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function bytesToHex(u8) {
    var s = '';
    for (var i = 0; i < u8.length; i++) s += ('0' + u8[i].toString(16)).slice(-2);
    return s;
  }
  function colonHex(u8) {
    var h = bytesToHex(u8).toUpperCase(), out = [];
    for (var i = 0; i < h.length; i += 2) out.push(h.substr(i, 2));
    return out.join(':');
  }
  function ascii(u8) {
    var s = '';
    for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
    return s;
  }
  function bytesToBase64(u8) {
    var bin = '', chunk = 0x8000;
    for (var i = 0; i < u8.length; i += chunk) bin += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
    return btoa(bin);
  }
  function base64ToBytes(s) {
    s = String(s).replace(/[^A-Za-z0-9+\/=]/g, '');
    if (!s) throw new Error('base64 内容为空');
    while (s.length % 4 !== 0) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function utf8Decode(u8) {
    try { return new TextDecoder('utf-8').decode(u8); } catch (e) { return ascii(u8); }
  }

  function readNode(bytes, st) {
    if (st.pos >= bytes.length) throw new Error('DER 数据意外结束');
    var tag = bytes[st.pos++];
    if (st.pos >= bytes.length) throw new Error('DER 长度字段缺失');
    var b = bytes[st.pos++], len;
    if (b & 0x80) {
      var n = b & 0x7f;
      if (n === 0 || n > 4) throw new Error('DER 长度格式不支持');
      len = 0;
      for (var i = 0; i < n; i++) {
        if (st.pos >= bytes.length) throw new Error('DER 长度字段截断');
        len = len * 256 + bytes[st.pos++];
      }
    } else {
      len = b;
    }
    var start = st.pos, end = start + len;
    if (end > bytes.length) throw new Error('DER 元素长度越界');
    st.pos = end;
    return { tag: tag, start: start, end: end };
  }
  function makeReader(bytes, start, end) {
    var st = { pos: start };
    return {
      has: function () { return st.pos < end; },
      next: function () { if (st.pos >= end) throw new Error('DER 子元素缺失'); return readNode(bytes, st); }
    };
  }
  function childrenOf(bytes, node) {
    var r = makeReader(bytes, node.start, node.end), out = [];
    while (r.has()) out.push(r.next());
    return out;
  }
  function slice(bytes, node) { return bytes.subarray(node.start, node.end); }

  function decodeOID(u8) {
    if (!u8.length) return '';
    var f = u8[0];
    var a0 = f < 40 ? 0 : (f < 80 ? 1 : 2);
    var parts = [a0, f - 40 * a0], val = 0;
    for (var i = 1; i < u8.length; i++) {
      val = val * 128 + (u8[i] & 0x7f);
      if ((u8[i] & 0x80) === 0) { parts.push(val); val = 0; }
    }
    return parts.join('.');
  }

  var DN_OIDS = {
    '2.5.4.3': 'CN', '2.5.4.10': 'O', '2.5.4.11': 'OU', '2.5.4.6': 'C',
    '2.5.4.7': 'L', '2.5.4.8': 'ST', '2.5.4.5': '序列号', '2.5.4.12': '标题',
    '2.5.4.42': '名', '2.5.4.4': '姓', '2.5.4.9': '街道', '2.5.4.17': '邮编',
    '1.2.840.113549.1.9.1': '邮箱'
  };
  var SIG_OIDS = {
    '1.2.840.113549.1.1.5': 'sha1WithRSAEncryption',
    '1.2.840.113549.1.1.11': 'sha256WithRSAEncryption',
    '1.2.840.113549.1.1.12': 'sha384WithRSAEncryption',
    '1.2.840.113549.1.1.13': 'sha512WithRSAEncryption',
    '1.2.840.113549.1.1.14': 'sha224WithRSAEncryption',
    '1.2.840.113549.1.1.10': 'RSASSA-PSS',
    '1.2.840.10045.4.1': 'ecdsa-with-SHA1',
    '1.2.840.10045.4.3.2': 'ecdsa-with-SHA256',
    '1.2.840.10045.4.3.3': 'ecdsa-with-SHA384',
    '1.2.840.10045.4.3.4': 'ecdsa-with-SHA512',
    '1.3.101.112': 'Ed25519', '1.3.101.113': 'Ed448',
    '1.2.840.113549.1.1.7': 'RSA (SHA-1)'
  };
  var PUB_OIDS = {
    '1.2.840.113549.1.1.1': 'RSA', '1.2.840.113549.1.1.10': 'RSASSA-PSS',
    '1.2.840.10045.2.1': 'EC', '1.3.101.112': 'Ed25519', '1.3.101.113': 'Ed448',
    '1.2.840.113549.1.1.7': 'RSA'
  };
  var EC_CURVES = {
    '1.2.840.10045.3.1.7': ['prime256v1 (P-256)', 256],
    '1.3.132.0.34': ['secp384r1 (P-384)', 384],
    '1.3.132.0.35': ['secp521r1 (P-521)', 521],
    '1.3.132.0.10': ['secp256k1', 256],
    '1.2.840.10045.3.1.1': ['secp192r1 (P-192)', 192]
  };
  var KU_NAMES = ['数字签名', '不可否认', '密钥加密', '数据加密', '密钥协商', '证书签名', 'CRL 签名', '仅加密', '仅解密'];

  function decodeString(bytes, node) {
    var raw = slice(bytes, node), t = node.tag;
    if (t === 0x0c) return utf8Decode(raw);
    if (t === 0x1e) {
      var s = '';
      for (var i = 0; i + 1 < raw.length; i += 2) s += String.fromCharCode((raw[i] << 8) | raw[i + 1]);
      return s;
    }
    if (t === 0x13 || t === 0x16 || t === 0x14 || t === 0x12 || t === 0x15) return ascii(raw);
    return bytesToHex(raw);
  }
  function parseName(bytes, node) {
    var sets = childrenOf(bytes, node), out = [];
    sets.forEach(function (set) {
      if (set.tag !== 0x31) return;
      childrenOf(bytes, set).forEach(function (attr) {
        var kv = childrenOf(bytes, attr);
        if (kv.length < 2) return;
        var oid = decodeOID(slice(bytes, kv[0]));
        out.push({ name: DN_OIDS[oid] || oid, oid: oid, value: decodeString(bytes, kv[1]) });
      });
    });
    return out;
  }
  function nameToString(parts) {
    return parts.length ? parts.map(function (p) { return p.name + '=' + p.value; }).join(', ') : '（空）';
  }
  function parseTime(bytes, node) {
    var s = ascii(slice(bytes, node)), y, mo, d, h, mi, se;
    if (node.tag === 0x17) {
      y = parseInt(s.substr(0, 2), 10); y = y >= 50 ? 1900 + y : 2000 + y;
      mo = s.substr(2, 2); d = s.substr(4, 2); h = s.substr(6, 2); mi = s.substr(8, 2); se = s.substr(10, 2);
    } else {
      y = s.substr(0, 4); mo = s.substr(4, 2); d = s.substr(6, 2); h = s.substr(8, 2); mi = s.substr(10, 2); se = s.substr(12, 2);
    }
    return y + '-' + mo + '-' + d + ' ' + h + ':' + mi + ':' + se + ' UTC';
  }
  function algName(bytes, node) {
    var ch = childrenOf(bytes, node);
    if (!ch.length) return '未知';
    var oid = decodeOID(slice(bytes, ch[0]));
    return SIG_OIDS[oid] || PUB_OIDS[oid] || oid;
  }
  function formatIP(raw) {
    if (raw.length === 4) return raw[0] + '.' + raw[1] + '.' + raw[2] + '.' + raw[3];
    if (raw.length === 16) {
      var g = [];
      for (var i = 0; i < 16; i += 2) g.push(((raw[i] << 8) | raw[i + 1]).toString(16));
      return g.join(':');
    }
    return bytesToHex(raw);
  }
  function parseSAN(bytes, node) {
    var r0 = makeReader(bytes, node.start, node.end);
    var first = r0.has() ? r0.next() : null;
    var content = first && first.tag === 0x30 ? first : node;
    var r = makeReader(bytes, content.start, content.end), out = [];
    while (r.has()) {
      var gn = r.next(), raw = slice(bytes, gn), t = gn.tag;
      if (t === 0x82) out.push({ type: 'DNS', value: ascii(raw) });
      else if (t === 0x81) out.push({ type: '邮箱', value: ascii(raw) });
      else if (t === 0x86) out.push({ type: 'URI', value: ascii(raw) });
      else if (t === 0x87) out.push({ type: 'IP', value: formatIP(raw) });
      else if (t === 0x88) out.push({ type: 'OID', value: decodeOID(raw) });
      else if (t === 0x84) {
        var seqs = childrenOf(bytes, gn);
        out.push({ type: '目录名', value: nameToString(parseName(bytes, seqs[0] || gn)) });
      } else out.push({ type: '其他', value: bytesToHex(raw) });
    }
    return out;
  }
  function parseExtensions(bytes, container) {
    var info = { san: [], isCA: null, pathLen: null, keyUsage: [], other: [] };
    if (!container) return info;
    var seqs = childrenOf(bytes, container);
    var list = seqs[0] ? childrenOf(bytes, seqs[0]) : [];
    list.forEach(function (ext) {
      var parts = childrenOf(bytes, ext);
      if (parts.length < 2) return;
      var oid = decodeOID(slice(bytes, parts[0]));
      var val = parts[parts.length - 1];
      if (oid === '2.5.29.17') {
        info.san = parseSAN(bytes, val);
      } else if (oid === '2.5.29.19') {
        var r1 = makeReader(bytes, val.start, val.end);
        var ch = childrenOf(bytes, r1.next());
        if (ch[0] && ch[0].tag === 0x01) info.isCA = slice(bytes, ch[0])[0] !== 0;
        var pi = ch[0] && ch[0].tag === 0x01 ? 1 : 0;
        if (ch[pi] && ch[pi].tag === 0x02) info.pathLen = parseInt(bytesToHex(slice(bytes, ch[pi])), 16);
      } else if (oid === '2.5.29.15') {
        var r2 = makeReader(bytes, val.start, val.end);
        var bs = slice(bytes, r2.next());
        if (!bs.length) return;
        var bits = bs.length * 8 - bs[0];
        for (var i = 0; i < Math.min(bits, KU_NAMES.length); i++) {
          if (bs[1 + Math.floor(i / 8)] & (0x80 >> (i % 8))) info.keyUsage.push(KU_NAMES[i]);
        }
      } else {
        info.other.push(oid);
      }
    });
    return info;
  }
  function publicKeyInfo(bytes, node) {
    var parts = childrenOf(bytes, node);
    var alg = childrenOf(bytes, parts[0]);
    var oid = decodeOID(slice(bytes, alg[0]));
    var name = PUB_OIDS[oid] || oid, bits = '—', detail = '';
    if (oid === '1.2.840.113549.1.1.1' || oid === '1.2.840.113549.1.1.10' || oid === '1.2.840.113549.1.1.7') {
      var r = makeReader(bytes, parts[1].start + 1, parts[1].end);
      var seq = r.next();
      var ints = childrenOf(bytes, seq);
      var mod = slice(bytes, ints[0]), z = 0;
      while (z < mod.length && mod[z] === 0) z++;
      bits = (mod.length - z) * 8;
    } else if (oid === '1.2.840.10045.2.1') {
      var curve = alg[1] ? decodeOID(slice(bytes, alg[1])) : '';
      var c = EC_CURVES[curve];
      if (c) { name = 'EC · ' + c[0]; bits = c[1]; }
      else detail = curve;
    } else if (oid === '1.3.101.112') bits = 256;
    else if (oid === '1.3.101.113') bits = 448;
    return { name: name, bits: bits, detail: detail };
  }
  function parseCertificate(der) {
    var st = { pos: 0 };
    var cert = readNode(der, st);
    if (cert.tag !== 0x30) throw new Error('顶层标签是 0x' + cert.tag.toString(16) + '，不是 SEQUENCE(0x30)，请确认输入的是 PEM 证书而非其他格式');
    var top = childrenOf(der, cert);
    if (top.length < 3) throw new Error('证书结构不完整');
    var tbsNodes = childrenOf(der, top[0]);
    var idx = 0, version = 'v1';
    if (tbsNodes[idx] && tbsNodes[idx].tag === 0xa0) {
      var vn = childrenOf(der, tbsNodes[idx])[0];
      var v = slice(der, vn)[0];
      version = v === 2 ? 'v3' : (v === 1 ? 'v2' : 'v1');
      idx++;
    }
    var serialNode = tbsNodes[idx++], sigNode = tbsNodes[idx++];
    var issuerNode = tbsNodes[idx++], validityNode = tbsNodes[idx++];
    var subjectNode = tbsNodes[idx++], spkiNode = tbsNodes[idx++];
    if (!serialNode || !issuerNode || !validityNode || !subjectNode || !spkiNode) throw new Error('证书字段缺失');
    var extContainer = null;
    for (var i = idx; i < tbsNodes.length; i++) {
      if (tbsNodes[i].tag === 0xa3) extContainer = tbsNodes[i];
    }
    var serialBytes = slice(der, serialNode), z = 0;
    while (z < serialBytes.length - 1 && serialBytes[z] === 0) z++;
    var times = childrenOf(der, validityNode);
    return {
      version: version,
      serial: bytesToHex(serialBytes.subarray(z)).toUpperCase() || '0',
      signature: algName(der, top[1]),
      tbsSignature: algName(der, sigNode),
      issuer: parseName(der, issuerNode),
      subject: parseName(der, subjectNode),
      notBefore: parseTime(der, times[0]),
      notAfter: parseTime(der, times[1]),
      pubkey: publicKeyInfo(der, spkiNode),
      exts: parseExtensions(der, extContainer)
    };
  }

  function pemToBytes(text) {
    var cur = String(text);
    for (var depth = 0; depth < 4; depth++) {
      var m = cur.match(/-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/);
      if (!m) {
        var other = cur.match(/-----BEGIN ([A-Z0-9 ]+)-----/);
        if (other) throw new Error('这是 ' + other[1] + '，不是 X.509 证书；证书应以 -----BEGIN CERTIFICATE----- 开头');
        throw new Error('未找到 -----BEGIN CERTIFICATE----- 区块');
      }
      var b64 = m[1].replace(/[^A-Za-z0-9+\/=]/g, '');
      if (!b64) throw new Error('PEM 证书内容为空或全为无效字符');
      var bytes = base64ToBytes(b64);
      var head = ascii(bytes.subarray(0, Math.min(bytes.length, 64)));
      if (head.indexOf('-----BEGIN') !== -1) { cur = ascii(bytes); continue; }
      return bytes;
    }
    throw new Error('PEM 嵌套层数过多，无法解析');
  }
  function bytesToPem(u8) {
    var b64 = bytesToBase64(u8), lines = b64.match(/.{1,64}/g) || [];
    return '-----BEGIN CERTIFICATE-----\n' + lines.join('\n') + '\n-----END CERTIFICATE-----';
  }

  return {
    bytesToHex: bytesToHex, colonHex: colonHex, ascii: ascii,
    bytesToBase64: bytesToBase64, base64ToBytes: base64ToBytes, utf8Decode: utf8Decode,
    readNode: readNode, makeReader: makeReader, childrenOf: childrenOf, slice: slice,
    decodeOID: decodeOID, decodeString: decodeString, parseName: parseName, nameToString: nameToString,
    parseTime: parseTime, algName: algName, formatIP: formatIP, parseSAN: parseSAN,
    parseExtensions: parseExtensions, publicKeyInfo: publicKeyInfo, parseCertificate: parseCertificate,
    pemToBytes: pemToBytes, bytesToPem: bytesToPem,
    DN_OIDS: DN_OIDS, SIG_OIDS: SIG_OIDS, PUB_OIDS: PUB_OIDS, EC_CURVES: EC_CURVES, KU_NAMES: KU_NAMES
  };
});
