/**
 * 竞彩足球数据代理 · Node 自托管版（纯字节转发）
 * 运行：node proxy.js   （默认端口 8787）
 * 浏览器里设置代理地址填：http://localhost:8787
 * 路由：GET /matches 与 /results，仅转发 500 彩票页面并加 CORS 头。
 * 中文 GBK 解码 + 解析在浏览器端完成。仅转发公开页面，不过用户下注数据。
 */
const http = require('http');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const PORT = process.env.PORT || 8787;

const TARGETS = {
  '/matches': 'https://trade.500.com/jczq/index.php?playid=271',
  '/results': 'https://zx.500.com/jczq/kaijiang.php'
};

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');
  if (req.method === 'OPTIONS') { res.end(); return; }
  const p = req.url.split('?')[0];
  const target = TARGETS[p] || TARGETS['/' + (p.split('/')[1] || '')];
  if (!target) { res.statusCode = 404; res.end('use /matches or /results'); return; }
  try {
    const r = await fetch(target, { headers: { 'User-Agent': UA, 'Accept-Language': 'zh-CN,zh;q=0.9' } });
    if (!r.ok) { res.statusCode = 502; res.end('upstream ' + r.status); return; }
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader('Content-Type', 'application/octet-stream');
    res.end(buf);
  } catch (e) {
    res.statusCode = 502; res.end('proxy error: ' + String(e.message || e));
  }
});

server.listen(PORT, () => console.log('竞彩代理已启动: http://localhost:' + PORT + '  (/matches /results)'));
