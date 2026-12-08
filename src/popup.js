import {initLocale,translate} from './locale.js';
import {compareGroups} from './order.js';
import {categories,colors,classify,eligible,domain,validateRule,rememberDomains} from './engine.js';
const $ = id => document.getElementById(id);
let tabs=[], groups=[], rows=[], rules=[], locked=[], windowId, selected=new Set(), busy=false;
const colorNames = ['灰','蓝','红','黄','绿','粉','紫','青','橙'];
function option(value,label){const el=document.createElement('option');el.value=value;el.textContent=label;return el;}
colors.forEach((c,i)=>$('color').append(option(c,colorNames[i])));
function status(text){$('status').textContent=text;}
function groupName(id){return groups.find(g=>g.id===id)?.title || '未分组';}
function targets(){return [...new Set([...categories.map(c=>c.name),...rules.map(r=>r.group),...rows.map(r=>r.target).filter(t=>t&&!t.startsWith('existing:'))])];}
function fillTargets(select,value=''){
  select.replaceChildren(option('','待分类 · 保留原状'));
  groups.filter(g=>!locked.includes(g.id)).forEach(g=>select.append(option(`existing:${g.id}`,`现有：${g.title||'未命名'}`)));
  targets().forEach(name=>select.append(option(name,name)));
  select.value=value;
}
function visible(){const q=$('search').value.toLowerCase().trim();return rows.filter(r=>!r.locked && `${r.title} ${r.url} ${domain(r.url)} ${groupName(r.groupId)} ${r.target}`.toLowerCase().includes(q));}
function render(){
  fillTargets($('destination'),$('destination').value);
  const shown=visible(); $('count').textContent=`${shown.length} 个网页 · 已选 ${selected.size}`;
  $('all').checked=shown.some(r=>!r.locked)&&shown.filter(r=>!r.locked).every(r=>selected.has(r.id));
  renderPreview(shown);
  $('list').replaceChildren();
  if(!shown.length){const p=document.createElement('p');p.className='empty';p.textContent='没有匹配的网页';$('list').append(p);}
  for(const row of shown){
    const item=document.createElement('div');item.className='tab';
    const check=document.createElement('input');check.type='checkbox';check.checked=selected.has(row.id);check.disabled=!!row.locked;check.setAttribute('aria-label',`选择 ${row.title}`);
    check.onchange=()=>{check.checked?selected.add(row.id):selected.delete(row.id);render();};
    const text=document.createElement('div');const title=document.createElement('span');title.className='title';title.textContent=row.title||row.url;title.title=row.url;
    const meta=document.createElement('div');meta.className='meta';meta.textContent=`${domain(row.url)} · 原分组：${groupName(row.groupId)}`;
    const reason=document.createElement('div');reason.className='reason';reason.textContent=`${row.reason} · ${row.confidence}置信度`;
    text.append(title,meta,reason);
    const select=document.createElement('select');fillTargets(select,row.target);select.setAttribute('aria-label',`${row.title} 的目标分类`);
    if(row.locked){select.append(option(row.target,`🔒 ${groupName(row.groupId)}`));select.value=row.target;select.disabled=true;}
    select.onchange=()=>{const color=targetColor(select.value);row.target=select.value;row.color=color;row.reason='手动调整';row.confidence='高';render();};
    item.append(check,text,select);$('list').append(item);
  }
}
function targetColor(target){
  if(target.startsWith('existing:')) return groups.find(g=>g.id===Number(target.slice(9)))?.color||'blue';
  return rows.find(r=>r.target===target)?.color||categories.find(c=>c.name===target)?.color||'blue';
}
function renderPreview(shown){
  $('preview').replaceChildren();
  const buckets=new Map();
  for(const row of shown){const key=row.target||'';if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(row);}
  const ordered=[...buckets].map(([target,members])=>({target,members,name:target.startsWith('existing:')?groupName(Number(target.slice(9))):target,count:rows.filter(r=>!r.locked&&r.target===target).length})).sort(compareGroups);
  for(const {target,members} of ordered){
    const card=document.createElement('section');card.className='preview-group';
    const color=targetColor(target);card.dataset.color=color;
    const heading=document.createElement('strong');heading.textContent=`${target.startsWith('existing:')?groupName(Number(target.slice(9))):target||'保留原状'} · ${members.length}`;
    const picker=document.createElement('select');picker.setAttribute('aria-label',`${heading.textContent} 的颜色`);
    colors.forEach((c,i)=>picker.append(option(c,colorNames[i])));picker.value=color;picker.disabled=!target||target.startsWith('existing:');
    picker.onchange=()=>{rows.filter(r=>!r.locked&&r.target===target).forEach(r=>r.color=picker.value);render();};
    card.append(heading,picker);
    for(const row of members){const text=document.createElement('p');text.textContent=row.title||domain(row.url);text.title=row.url;card.append(text);}
    $('preview').append(card);
  }
}
function renderGroups(){
  $('groups').replaceChildren();
  for(const group of groups.filter(g=>!locked.includes(g.id))){
    const line=document.createElement('div');line.className='group-line';
    const lock=document.createElement('input');lock.type='checkbox';lock.checked=locked.includes(group.id);lock.setAttribute('aria-label','锁定分组');
    lock.onchange=()=>run(async()=>{locked=lock.checked?[...locked,group.id]:locked.filter(id=>id!==group.id);await chrome.storage.local.set({locked});resetManual();status('锁定设置已保存；预览已重置');});
    const name=document.createElement('input');name.type='text';name.value=group.title||'';name.placeholder='分组名称';name.setAttribute('aria-label','分组名称');
    const color=document.createElement('select');colors.forEach((c,i)=>color.append(option(c,colorNames[i])));color.value=group.color;color.setAttribute('aria-label','分组颜色');
    const save=document.createElement('button');save.textContent='保存名称与颜色';save.onclick=()=>run(async()=>{await chrome.tabGroups.update(group.id,{title:name.value.trim(),color:color.value});await load();status('分组已更新');});
    line.append(lock,document.createTextNode('锁定'),name,color,save);$('groups').append(line);
  }
}
function renderRules(){
  $('rules').replaceChildren();rules.forEach(rule=>{const line=document.createElement('div');line.className='rule';const label=document.createElement('span');label.textContent=`${rule.type} · ${rule.pattern} → ${rule.group}`;const remove=document.createElement('button');remove.textContent='删除';remove.onclick=()=>run(async()=>{rules=rules.filter(r=>r.id!==rule.id);await chrome.storage.local.set({rules});resetManual();renderRules();status('规则已删除；预览已重置，请重新分类');});line.append(label,remove);$('rules').append(line);});
}
function resetManual(){rows=tabs.filter(eligible).map(t=>({...t,target:locked.includes(t.groupId)?`existing:${t.groupId}`:'',locked:locked.includes(t.groupId),reason:locked.includes(t.groupId)?'已锁定':'未调整，保留原状',confidence:'高'}));selected.clear();render();renderGroups();}
async function load(){
  const win=await chrome.windows.getCurrent();windowId=win.id;
  const [current,currentGroups,data]=await Promise.all([chrome.tabs.query({windowId}),chrome.tabGroups.query({windowId}),chrome.storage.local.get(['rules','locked','classifyMode'])]);
  tabs=current;groups=currentGroups;rules=data.rules||[];locked=data.locked||[];$('classifyMode').value=data.classifyMode === 'content' ? 'content' : 'domain';updateModeHint();
  resetManual();renderRules();status(`${rows.filter(r=>!r.locked).length} 个可整理网页；已隐藏锁定分组内 ${rows.filter(r=>r.locked).length} 个网页`);
}
async function run(task){if(busy)return;busy=true;document.querySelectorAll('button').forEach(b=>b.disabled=true);try{await task();}catch(error){status(`操作未完成：${error.message}。如已部分移动，可撤销最近整理。`);}finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false);}}
function updateModeHint(){
  $('modeHint').textContent=$('classifyMode').value==='domain'
    ? '多页分组按数量从多到少排列，单页分组靠后，杂项最后。大平台与已保存规则保留独立分组；锁定项隐藏。'
    : '根据标题和网址关键词归入内容主题；信息不足时保留原状。不会读取正文。';
}
$('classifyMode').onchange=()=>run(async()=>{const mode=$('classifyMode').value;await chrome.storage.local.set({classifyMode:mode});resetManual();updateModeHint();status('分类方式已保存；点击自动分类生成新预览');});
$('refresh').onclick=()=>run(load);
$('auto').onclick=()=>run(async()=>{await load();rows=classify(tabs,rules,locked,$('classifyMode').value);render();status(`分类预览：${rows.filter(r=>!r.target).length} 个待分类，确认后才应用`);});
$('manual').onclick=()=>{resetManual();status('选择网页，再指定新分组或现有分组');};
$('search').oninput=render;
$('all').onchange=()=>{visible().filter(r=>!r.locked).forEach(r=>$('all').checked?selected.add(r.id):selected.delete(r.id));render();};
$('assign').onclick=()=>{const name=$('newGroup').value.trim();const target=name||$('destination').value;if(!selected.size){status('请先选择网页');return;}if(name.startsWith('existing:')){status('此名称为系统保留前缀');return;}rows.filter(r=>selected.has(r.id)&&!r.locked).forEach(r=>{r.target=target;r.color=target.startsWith('existing:')?targetColor(target):$('color').value;r.reason='手动调整';r.confidence='高';});render();status('预览已调整，确认后才应用');};
$('apply').onclick=()=>run(async()=>{if(!rows.some(r=>r.target&&!r.locked)){status('没有需要应用的调整');return;}const habitRows=rows.filter(r=>!r.locked).map(r=>({...r,target:r.target.startsWith('existing:')?groupName(Number(r.target.slice(9))):r.target,color:targetColor(r.target)}));const learned=$('remember').checked?rememberDomains(habitRows,rules):null;const result=await chrome.runtime.sendMessage({type:'apply',windowId,rows:document.documentElement.lang==='en'?rows.map(row=>({...row,target:translate(row.target)})):rows});if(result.error)throw Error(result.error);if(learned)await chrome.storage.local.set({rules:learned});$('remember').checked=false;await load();status(learned?'已应用分组并记住域名分类习惯':'已应用原生标签组，可撤销最近整理');});
$('unlockAll').onclick=()=>run(async()=>{locked=locked.filter(id=>!groups.some(g=>g.id===id));await chrome.storage.local.set({locked});resetManual();status('当前窗口分组已解除锁定');});
$('undo').onclick=()=>run(async()=>{const result=await chrome.runtime.sendMessage({type:'undo'});if(result.error)throw Error(result.error);await load();status('已恢复整理前分组；已关闭或移到其他窗口的网页会跳过');});
$('ruleForm').onsubmit=event=>{event.preventDefault();run(async()=>{const rule=validateRule({type:$('ruleType').value,pattern:$('pattern').value,group:$('ruleGroup').value,color:$('color').value});if(rule.group.startsWith('existing:'))throw Error('分类名称使用了系统保留前缀');rules.push(rule);await chrome.storage.local.set({rules});resetManual();renderRules();$('ruleForm').reset();status('规则已保存；预览已重置，请重新分类');});};
$('clear').onclick=()=>run(async()=>{if(!confirm('删除全部本地规则、锁定和撤销记录？现有浏览器分组会保留。'))return;await chrome.storage.local.clear();await load();status('本地记录已删除');});
document.addEventListener('keydown',event=>{if(event.key==='Escape'){window.close();return;}if(/INPUT|SELECT|TEXTAREA|BUTTON/.test(event.target.tagName)||event.ctrlKey||event.metaKey||event.altKey)return;if(event.key.toLowerCase()==='a')$('auto').click();if(event.key.toLowerCase()==='m')$('manual').click();if(event.key==='Enter'){event.preventDefault();$('apply').click();}});
run(async()=>{await initLocale();await load();const {autoPreview}=await chrome.storage.session.get('autoPreview');if(autoPreview){await chrome.storage.session.remove('autoPreview');rows=classify(tabs,rules,locked,$('classifyMode').value);render();status('自动分类预览，确认后应用');}});
