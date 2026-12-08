export const categories = [
  ['开发与技术','blue'],['AI 与研究','purple'],['工作与机会','orange'],
  ['学习与资料','cyan'],['内容创作','pink'],['工具与效率','green'],
  ['娱乐与媒体','red'],['购物与生活','yellow']
].map(([name,color]) => ({name,color}));
export const colors = ['grey','blue','red','yellow','green','pink','purple','cyan','orange'];
const keywords = [
  /\b(github|javascript|typescript|developer|documentation|programming|react)\b|开发|编程|代码/i,
  /\b(ai|llm|agent|arxiv|machine learning|research|gpt)\b|人工智能|大模型|论文/i,
  /\b(remote job|hiring|career|recruit)\b|招聘|求职|外包/i,
  /\b(tutorial|course|lesson|learning)\b|教程|课程|学习/i,
  /\b(figma|design|photoshop|canva)\b|设计|素材|创作/i,
  /\b(productivity|notion|calendar|office)\b|效率|办公/i,
  /\b(youtube|netflix|spotify|gaming|music)\b|娱乐|音乐|游戏/i,
  /\b(amazon|taobao|shopping|jd)\b|购物|商品|淘宝/i
];
export function domain(url) { try { return new URL(url).hostname; } catch { return ''; } }
export function eligible(tab) { return Number.isInteger(tab.id) && !tab.pinned && /^https?:\/\//.test(tab.url || ''); }
export function validateRule(rule) {
  if (!rule || !['domain','url','title','project','regex'].includes(rule.type) || typeof rule.pattern !== 'string' || !rule.pattern.trim() || typeof rule.group !== 'string' || !rule.group.trim()) throw Error('规则需要有效类型、匹配内容和分类名称');
  if (rule.type === 'regex') { if (rule.pattern.length > 200) throw Error('正则表达式最长 200 字符'); new RegExp(rule.pattern, 'i'); }
  return {id: rule.id || crypto.randomUUID(), type:rule.type, pattern:rule.pattern.trim(),group:rule.group.trim(),color:colors.includes(rule.color)?rule.color:'blue'};
}
export function matches(tab, rule) {
  const pattern = rule.pattern.toLowerCase();
  switch (rule.type) {
    case 'domain': { const host = domain(tab.url); return host === pattern || host.endsWith('.' + pattern); }
    case 'url': return tab.url.toLowerCase().includes(pattern);
    case 'title': return (tab.title || '').toLowerCase().includes(pattern);
    case 'project': return `${tab.title} ${tab.url}`.toLowerCase().includes(pattern);
    case 'regex': try { return new RegExp(rule.pattern,'i').test(tab.url); } catch { return false; }
    default: return false;
  }
}
const brands = [
  ['github.com','GitHub','blue'], ['youtube.com','YouTube','red'],
  ['google.com','Google','blue'], ['x.com','X','grey'], ['twitter.com','X','grey'],
  ['reddit.com','Reddit','orange'], ['figma.com','Figma','purple'],
  ['notion.so','Notion','grey'], ['notion.com','Notion','grey'],
  ['kimi.com','Kimi','blue'], ['deepseek.com','DeepSeek','blue'],
  ['chatgpt.com','ChatGPT','green'], ['claude.ai','Claude','orange'],
  ['tencent.com','腾讯','blue'], ['arxiv.org','arXiv','red']
];
export function classifyDomain(tab) {
  const host = domain(tab.url).replace(/^www\./, '');
  const brand = brands.find(([site]) => host === site || host.endsWith('.' + site));
  const name = brand?.[1] || host;
  const hash = [...name].reduce((value,char)=>(value * 31 + char.charCodeAt(0)) >>> 0, 0);
  return {major:!!brand,target:name,color:brand?.[2] || colors[hash % colors.length],reason:brand ? `域名归属：${host} → ${name}` : `同域名归组：${host}`,confidence:'高'};
}
export function classify(tabs, rules = [], locked = [], mode = 'domain') {
  const rows = tabs.filter(eligible).map(tab => {
    if (locked.includes(tab.groupId)) return {...tab, target:`existing:${tab.groupId}`,reason:'已锁定，保留原分组',confidence:'高',locked:true};
    const rule = rules.find(rule => (mode !== 'domain' || ['domain','project'].includes(rule.type)) && matches(tab,rule));
    if (rule) return {...tab,remembered:true,target:rule.group,color:rule.color,reason:`用户规则：${rule.pattern}`,confidence:'高'};
    if (mode === 'domain') {
      const host=domain(tab.url);
      if (host==='qoder.com' || host.endsWith('.qoder.com') || /^qoder(?:\b|[\s：:])/i.test((tab.title||'').trim())) {
        return {...tab,target:'Qoder',color:'orange',reason:'同项目归组：Qoder 官网、文档或同名活动页面',confidence:'中'};
      }
      return {...tab,...classifyDomain(tab)};
    }
    const text = `${tab.title || ''} ${domain(tab.url)} ${decodeURIQuietly(tab.url)}`;
    // 主题词优先于平台域名，避免把研究仓库一律归入开发。
    const order = [1,2,3,4,5,6,7,0];
    const index = order.find(index => keywords[index].test(text));
    return index === undefined ? {...tab,target:'',reason:'信息不足，保留现状',confidence:'低'} : {...tab,target:categories[index].name,color:categories[index].color,reason:'本地标题与网址关键词',confidence:'中'};
  });
  if (mode === 'domain') {
    const counts = new Map();
    for (const row of rows.filter(row=>!row.locked)) counts.set(row.target,(counts.get(row.target)||0)+1);
    for (const row of rows) {
      if (!row.locked && !row.major && !row.remembered && counts.get(row.target) === 1) {
        row.target='杂项';row.color='grey';row.reason='非大平台且只有一个网页，合并到杂项';
      }
    }
  }
  return rows;
}
export function rememberDomains(rows, rules = []) {
  const assignments = new Map();
  for (const row of rows.filter(row=>!row.locked && row.target && !row.target.startsWith('existing:'))) {
    const host=domain(row.url).replace(/^www\./,'');
    const existing=assignments.get(host);
    if (existing && (existing.group!==row.target || existing.color!==row.color)) throw Error(`同一域名 ${host} 有不同分类或颜色，请统一后再记住`);
    assignments.set(host,{type:'domain',pattern:host,group:row.target,color:row.color});
  }
  const saved=[...assignments.values()].map(validateRule);
  return [...saved,...rules.filter(rule=>rule.type!=='domain'||!assignments.has(rule.pattern.toLowerCase()))];
}
function decodeURIQuietly(url) { try { return decodeURI(url); } catch { return url; } }
