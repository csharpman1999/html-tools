/**
 * 工具清单：新增工具时在数组里加一项即可，首页会自动渲染。
 * file 为相对 index.html 的路径。
 */
window.HTML_TOOLS = [
  {
    name: 'JSON 格式化',
    file: 'tools/json-formatter.html',
    desc: '格式化、压缩、校验 JSON，支持键排序、字符串转义与错误定位。',
    tags: ['JSON', '格式化', '校验'],
    badge: '{ }'
  },
  {
    name: '时间戳转换',
    file: 'tools/timestamp.html',
    desc: 'Unix 时间戳与日期互转，支持秒/毫秒单位，实时显示本地与 UTC 时间。',
    tags: ['时间', '时间戳', 'Epoch', '日期'],
    badge: 'ts'
  },
  {
    name: 'Base64 编解码',
    file: 'tools/base64.html',
    desc: 'UTF-8 安全的 Base64 编码与解码，支持文件转 Base64 及还原导出。',
    tags: ['Base64', '编码', '解码', '文件'],
    badge: 'B64'
  },
  {
    name: 'URL 编解码',
    file: 'tools/url.html',
    desc: 'encodeURIComponent / decodeURIComponent 编解码，并解析查询参数为键值列表。',
    tags: ['URL', '编码', '解码', '参数'],
    badge: 'URL'
  },
  {
    name: 'JWT 解析',
    file: 'tools/jwt.html',
    desc: '解码 JWT 的 Header 与 Payload，显示算法、过期状态（不校验签名）。',
    tags: ['JWT', 'Token', '解析'],
    badge: 'JWT'
  },
  {
    name: 'UUID 生成',
    file: 'tools/uuid.html',
    desc: '批量生成 RFC 4122 v4 UUID，支持大写与去连字符，基于随机数。',
    tags: ['UUID', '随机', '生成'],
    badge: 'ID'
  },
  {
    name: '随机生成',
    file: 'tools/random.html',
    desc: '随机密码、用户名、PIN、Key 生成，可自定义字符集并排除字符。',
    tags: ['随机', '密码', '用户名', '字符集'],
    badge: '⚄'
  },
  {
    name: '二维码生成',
    file: 'tools/qrcode.html',
    desc: '文本转二维码，可选纠错级别、尺寸、边距与配色，支持透明背景与 PNG 下载。',
    tags: ['二维码', 'QR', '生成', 'PNG'],
    badge: 'QR'
  },
  {
    name: '哈希计算',
    file: 'tools/hash.html',
    desc: 'MD5 / SHA-1 / SHA-256 纯前端实现，SHA-384/512 走 Web Crypto，支持文件。',
    tags: ['哈希', 'MD5', 'SHA', '校验'],
    badge: '#'
  },
  {
    name: '正则测试',
    file: 'tools/regex.html',
    desc: '实时匹配正则，列出命中位置、内容与捕获组，支持 g/i/m/s 修饰符。',
    tags: ['正则', 'Regex', '匹配'],
    badge: '.*'
  },
  {
    name: '进制转换',
    file: 'tools/base-convert.html',
    desc: '2/8/10/16 进制互转，基于 BigInt 可处理超大整数。',
    tags: ['进制', '转换', 'BigInt'],
    badge: '0x'
  },
  {
    name: '命名风格转换',
    file: 'tools/case.html',
    desc: 'camel / snake / kebab / Pascal / CONSTANT / Sentence 风格互转。',
    tags: ['命名', '大小写', '风格', '转换'],
    badge: 'Aa'
  },
  {
    name: '颜色转换',
    file: 'tools/color.html',
    desc: 'HEX / RGB / HSL 互转，实时预览色块，支持任意格式输入。',
    tags: ['颜色', 'HEX', 'RGB', 'HSL', '转换'],
    badge: '●'
  },
  {
    name: '字符串统计',
    file: 'tools/text-stats.html',
    desc: '统计字符、UTF-8 字节、行数与词数，并提供多种大小写转换。',
    tags: ['字符串', '统计', '字数', '大小写'],
    badge: 'Σ'
  },
  {
    name: 'JSON ↔ CSV',
    file: 'tools/json-csv.html',
    desc: 'JSON 数组对象与带表头 CSV 双向转换，嵌套值以 JSON 嵌入单元格。',
    tags: ['JSON', 'CSV', '转换', '表格'],
    badge: '⇄'
  },
  {
    name: '文本对比',
    file: 'tools/diff.html',
    desc: '行级 LCS 差异对比，标注新增与删除，适合查看版本变动。',
    tags: ['对比', 'Diff', '文本', '差异'],
    badge: '≠'
  }
];
