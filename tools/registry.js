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
    name: '图片压缩',
    file: 'tools/image.html',
    desc: '本地压缩图片体积与尺寸，支持 JPEG/WebP/PNG、质量调节、按目标 KB 自动压。',
    tags: ['图片', '压缩', '缩放', 'WebP'],
    badge: 'IMG'
  },
  {
    name: 'SQL 格式化',
    file: 'tools/sql-format.html',
    desc: '关键字大小写、缩进与换行可配置，识别字符串与注释，不破坏其中内容。',
    tags: ['SQL', '格式化', '缩进'],
    badge: 'SQL'
  },
  {
    name: 'XML 格式化',
    file: 'tools/xml-format.html',
    desc: 'XML 缩进美化，支持属性分行、空标签折叠，保留 CDATA 与注释。',
    tags: ['XML', '格式化', '缩进'],
    badge: '<>'
  },
  {
    name: 'JSON ↔ YAML',
    file: 'tools/yaml.html',
    desc: 'JSON 与 YAML 双向转换，支持映射、列表、标量与注释，可交换方向。',
    tags: ['JSON', 'YAML', '转换', '配置'],
    badge: 'YML'
  },
  {
    name: 'Cron 表达式',
    file: 'tools/cron.html',
    desc: '解析 5/6 段 Cron，展开各字段并给出中文含义与接下来 5 次执行时间。',
    tags: ['Cron', '定时任务', '表达式', 'Quartz'],
    badge: '⏱'
  },
  {
    name: '转义 / 反转义',
    file: 'tools/escape.html',
    desc: 'HTML、JS、JSON、正则、SQL、XML 六种转义与反转义，支持一键交换。',
    tags: ['转义', '反转义', 'HTML', '正则', 'SQL'],
    badge: '\\e'
  },
  {
    name: '文本行处理',
    file: 'tools/lines.html',
    desc: '批量去空格、去空行、去重、正则过滤、排序、加行号与前后缀。',
    tags: ['文本', '行处理', '去重', '排序'],
    badge: '≡'
  },
  {
    name: 'IP 子网计算',
    file: 'tools/ipcalc.html',
    desc: 'IPv4 CIDR 计算：网络地址、广播地址、掩码、可用主机数与地址类型。',
    tags: ['IP', 'CIDR', '子网', '网络'],
    badge: 'IP'
  },
  {
    name: 'Unix 权限计算',
    file: 'tools/chmod.html',
    desc: 'rwx 勾选与八进制双向换算，显示符号权限、分解说明与 chmod 命令。',
    tags: ['chmod', '权限', 'Linux', '八进制'],
    badge: 'rwx'
  },
  {
    name: 'Android Keystore',
    file: 'tools/keystore.html',
    desc: '用 Web Crypto 在本地生成签名密钥库（JKS），自签证书，可直接下载用于 Android 签名。',
    tags: ['Android', 'Keystore', 'JKS', '证书', '签名'],
    badge: 'JKS'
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
  },
  {
    name: 'Markdown 预览',
    file: 'tools/markdown.html',
    desc: 'Markdown 实时渲染预览，支持标题、列表、代码块、表格、链接与任务列表。',
    tags: ['Markdown', 'MD', '预览', '文档'],
    badge: 'MD'
  },
  {
    name: '批量替换',
    file: 'tools/replace.html',
    desc: '批量查找替换，支持普通文本与正则、大小写与全局选项，实时预览命中数。',
    tags: ['替换', '查找', '正则', '批量'],
    badge: '⇢'
  },
  {
    name: 'JSON Path 查询',
    file: 'tools/jsonpath.html',
    desc: '类 jq 路径表达式查询 JSON，支持键、下标、通配与递归下降。',
    tags: ['JSON', 'JSONPath', 'jq', '查询'],
    badge: '$'
  },
  {
    name: 'AES / HMAC 加解密',
    file: 'tools/crypto.html',
    desc: '基于 Web Crypto 的 AES-GCM/CBC 加解密与 HMAC-SHA256 签名验证，全程本地。',
    tags: ['AES', 'HMAC', '加密', 'Web Crypto'],
    badge: '🔒'
  },
  {
    name: '证书查看器',
    file: 'tools/cert.html',
    desc: '解析 X.509 证书 PEM/DER，显示主体、SAN、有效期、公钥与 SHA 指纹。',
    tags: ['证书', 'X.509', 'SSL', 'PEM'],
    badge: 'CERT'
  },
  {
    name: '单位换算',
    file: 'tools/unit.html',
    desc: '时间与数据存储单位互转，字节支持 1024 与 1000 两套进制，实时输出。',
    tags: ['单位', '换算', '字节', '时间'],
    badge: 'U'
  },
  {
    name: 'px / rem 换算',
    file: 'tools/px-rem.html',
    desc: 'px 与 rem 双向换算，含移动端设计稿等比缩放与批量转换。',
    tags: ['px', 'rem', '设计稿', 'CSS'],
    badge: 'px'
  },
  {
    name: '颜色对比度',
    file: 'tools/contrast.html',
    desc: '计算前景/背景对比度并判定 WCAG AA/AAA 是否达标，带取色与预览。',
    tags: ['对比度', 'WCAG', '颜色', '无障碍'],
    badge: '◐'
  },
  {
    name: 'CSS 阴影生成器',
    file: 'tools/shadow.html',
    desc: '可视化配置 box/text-shadow，支持多层叠加并输出 CSS，实时预览。',
    tags: ['CSS', '阴影', 'box-shadow', '生成'],
    badge: '▧'
  },
  {
    name: 'CSS 渐变生成器',
    file: 'tools/gradient.html',
    desc: '线性/径向/锥形渐变配置，多色标调整并输出 CSS，含预设与实时预览。',
    tags: ['CSS', '渐变', 'gradient', '生成'],
    badge: '◒'
  },
  {
    name: '图片裁剪 / 水印',
    file: 'tools/image-crop.html',
    desc: '本地裁剪图片并叠加文字水印，可调位置、透明度与旋转，下载 PNG。',
    tags: ['图片', '裁剪', '水印', 'canvas'],
    badge: '✂'
  },
  {
    name: 'HTML 格式化',
    file: 'tools/html-format.html',
    desc: 'HTML 缩进美化与压缩，保留注释及 script/style 原文，可配置缩进宽度。',
    tags: ['HTML', '格式化', '缩进', '压缩'],
    badge: '<>'
  },
  {
    name: '编码转换',
    file: 'tools/encoding.html',
    desc: '按 GBK/GB18030/Big5 等解码文件转 UTF-8，并显示 UTF-8 字节用于排查乱码。',
    tags: ['编码', 'GBK', 'UTF-8', '乱码'],
    badge: '码'
  },
  {
    name: 'HTTP 状态码',
    file: 'tools/http-status.html',
    desc: '62 个 HTTP 状态码速查，支持搜索与分类筛选，点击复制。',
    tags: ['HTTP', '状态码', '速查'],
    badge: 'HTTP'
  },
  {
    name: 'Git 命令速查',
    file: 'tools/git-cheatsheet.html',
    desc: '按分类整理的常用 Git 命令，支持搜索筛选与一键复制。',
    tags: ['Git', '命令', '速查'],
    badge: 'git'
  },
  {
    name: '正则速查',
    file: 'tools/regex-cheatsheet.html',
    desc: '正则表达式语法速查表，附实时匹配测试框，支持搜索与分类筛选。',
    tags: ['正则', 'Regex', '速查', '语法'],
    badge: '.*'
  },
  {
    name: '端口速查',
    file: 'tools/ports.html',
    desc: '常见 TCP/UDP 端口与服务对照，支持按端口或服务搜索筛选。',
    tags: ['端口', 'TCP', 'UDP', '速查'],
    badge: 'P'
  },
  {
    name: 'ASCII / Unicode',
    file: 'tools/ascii.html',
    desc: 'ASCII 码表查询与码点/字符互转，显示 UTF-8 字节与 HTML 实体。',
    tags: ['ASCII', 'Unicode', '码点', '字符'],
    badge: '§'
  },
  {
    name: '二维码解析',
    file: 'tools/qr-decode.html',
    desc: '从图片中识别二维码内容，支持选择、拖放与粘贴，自动增强对比提升识别率。',
    tags: ['二维码', 'QR', '解析', '图片'],
    badge: 'Q?'
  }
];
