/**
 * 竞彩足球数据代理 · Cloudflare Worker 版（纯字节转发）
 * 部署：Cloudflare Workers 新建 → 粘贴本文件 → 部署 → 得到 *.workers.dev 网址
 * 路由：
 *   GET /matches  -> 转发 500 彩票 竞彩足球赛事页（今日/近期在售）
 *   GET /results  -> 转发 500 彩票 竞彩足球开奖页（已完场赛果）
 * 作用：仅用来给浏览器加上 CORS 头（500 本身不允许跨站直读）。
 *       中文 GBK 解码 + 解析都在浏览器端完成，本 Worker 不碰编码，任何区域都能跑。
 * 仅转发公开的比赛/赛果页面，用户下注数据始终在各自浏览器，不经过本服务。
 */
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

function cors() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': '*'
  };
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const p = url.pathname;
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors() });
    let target;
    if (p === '/matches' || p === '/') target = 'https://trade.500.com/jczq/index.php?playid=271';
    else if (p === '/results') target = 'https://zx.500.com/jczq/kaijiang.php';
    else return new Response('use /matches or /results', { status: 404, headers: cors() });
    try {
      const r = await fetch(target, { headers: { 'User-Agent': UA, 'Accept-Language': 'zh-CN,zh;q=0.9' } });
      if (!r.ok) return new Response('upstream ' + r.status, { status: 502, headers: cors() });
      const buf = await r.arrayBuffer();
      return new Response(buf, { headers: { ...cors(), 'Content-Type': 'application/octet-stream' } });
    } catch (e) {
      return new Response('proxy error: ' + String(e.message || e), { status: 502, headers: cors() });
    }
  }
};
