import {compareGroups,orderGroups} from '../src/order.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {classify,eligible,matches,validateRule,rememberDomains} from '../src/engine.js';
import {apply,restore} from '../src/groups.js';
const tab=(id,title,url='https://github.com/example/repo',groupId=-1)=>({id,title,url,groupId,pinned:false,index:id-1});
test('研究主题优先于 GitHub 平台；低置信度保留原状',()=>{
  const result=classify([tab(1,'AI agent research'),tab(2,'Dashboard','https://example.com')],[],[],'content');
  assert.equal(result[0].target,'AI 与研究');assert.equal(result[1].target,'');
});
test('用户规则优先，锁定最高优先级',()=>{
  const rules=[{type:'project',pattern:'agent',group:'我的项目',color:'green'}];
  assert.equal(classify([tab(1,'agent')],rules,[],'content')[0].target,'我的项目');
  assert.equal(classify([tab(1,'agent',undefined,3)],rules,[3])[0].target,'existing:3');
});
test('域名边界、无效规则、固定与内部页面',()=>{
  const rule={type:'domain',pattern:'example.com'};
  assert.ok(matches(tab(1,'','https://docs.example.com'),rule));
  assert.ok(!matches(tab(1,'','https://evil-example.com'),rule));
  assert.throws(()=>validateRule({type:'regex',pattern:'[',group:'x'}));
  assert.ok(!eligible({...tab(1,''),pinned:true}));assert.ok(!eligible(tab(1,'','chrome://settings')));
});
function mock(){
  const calls=[];const current=[tab(1,'a'),{...tab(2,'b'),pinned:true},tab(3,'c',undefined,8)];
  return {calls,tabs:{query:async()=>current,group:async x=>{calls.push(['group',x]);return 12;},ungroup:async x=>calls.push(['ungroup',x]),move:async(id,x)=>calls.push(['move',id,x])},tabGroups:{move:async(id,x)=>calls.push(['groupMove',id,x]),query:async()=>[{id:8,title:'保护',color:'red'}],update:async(id,x)=>calls.push(['update',id,x])}};
}
test('应用时重新检查已锁定和固定标签，忽略已关闭网页',async()=>{
  const api=mock();await apply(api,1,[{id:1,target:'开发'},{id:2,target:'开发'},{id:3,target:'开发'},{id:4,target:'开发'}],[8]);
  assert.deepEqual(api.calls[0][1].tabIds,[1]);
});
test('撤销恢复组名称颜色并跳过关闭、固定标签',async()=>{
  const api=mock();await restore(api,{windowId:1,tabs:[tab(1,''),{...tab(2,''),pinned:true},tab(3,'',undefined,5),tab(4,'')],groups:[{id:5,title:'原分组',color:'cyan',collapsed:false}]});
  assert.deepEqual(api.calls[0],['ungroup',[1,3]]);
  assert.ok(api.calls.some(c=>c[0]==='update'&&c[2].title==='原分组'&&c[2].color==='cyan'));
});

test('默认按域名品牌分类，不受内容主题影响',()=>{
  const rows=classify([tab(1,'AI research'),tab(2,'Tutorial','https://docs.github.com/en'),tab(3,'设计','https://www.example.co.uk/a'),tab(4,'学习','https://example.co.uk/b')]);
  assert.deepEqual(rows.map(r=>r.target),['GitHub','GitHub','example.co.uk','example.co.uk']);
});
test('个人和品牌域名规则优先；不误认相似域名',()=>{
  const rules=[{type:'title',pattern:'blog',group:'错误标题规则'},{type:'domain',pattern:'jane.dev',group:'个人',color:'pink'}];
  assert.equal(classify([tab(1,'blog','https://jane.dev')],rules)[0].target,'个人');
  assert.equal(classify([tab(2,'GitHub','https://notgithub.com')])[0].target,'杂项');
  assert.equal(classify([tab(3,'blog','https://unknown.example')],rules)[0].target,'杂项');
});

test('非大平台单页合并，多页及大平台保留独立组',()=>{
  const rows=classify([tab(1,'a','https://one.example'),tab(2,'b','https://two.example/a'),tab(3,'c','https://two.example/b'),tab(4,'d')]);
  assert.deepEqual(rows.map(r=>r.target),['杂项','two.example','two.example','GitHub']);
});
test('显式记住个人分类和颜色，拒绝同域名冲突',()=>{
  const rows=[{...tab(1,'','https://jane.dev'),target:'个人',color:'pink'}];
  const rules=rememberDomains(rows);
  assert.equal(classify([tab(2,'','https://jane.dev/blog')],rules)[0].target,'个人');
  assert.equal(classify([tab(2,'','https://jane.dev/blog')],rules)[0].color,'pink');
  assert.throws(()=>rememberDomains([...rows,{...rows[0],target:'学习'}]));
});

test('Qoder 官网、文档及跨站活动页面合并，不匹配相似词',()=>{
  const rows=classify([tab(1,'Qoder 开源贡献者计划申请表','https://survey.alibaba.com/form'),tab(2,'Qoder Developer Pass','https://qoder.com/pass'),tab(3,'活动文档','https://docs.qoder.com/pass'),tab(4,'Qoderly','https://other.example')]);
  assert.deepEqual(rows.map(r=>r.target),['Qoder','Qoder','Qoder','杂项']);
});
test('项目规则在域名模式可跨站生效',()=>{
  const rules=[{type:'project',pattern:'自定义项目',group:'项目组',color:'purple'}];
  assert.equal(classify([tab(1,'自定义项目申请','https://forms.example')],rules)[0].target,'项目组');
});
test('应用时复用已有同名分组，不复用锁定分组',async()=>{
  const api=mock();api.tabGroups.query=async()=>[{id:8,title:'Qoder',color:'orange'}];
  await apply(api,1,[{id:1,target:'Qoder',color:'orange'}]);
  assert.deepEqual(api.calls[0][1],{tabIds:[1],groupId:8});
  api.calls.length=0;
  await apply(api,1,[{id:1,target:'Qoder',color:'orange'}],[8]);
  assert.deepEqual(api.calls[0][1],{tabIds:[1],createProperties:{windowId:1}});
});

test('多页组优先、单页靠后，杂项即使最多也最后，同数量保持顺序',()=>{
  const groups=[{name:'单页',count:1},{name:'杂项',count:20},{name:'Qoder',count:3},{name:'X',count:9},{name:'YouTube',count:3}];
  assert.deepEqual(groups.sort(compareGroups).map(g=>g.name),['X','Qoder','YouTube','单页','杂项']);
});
test('按实时成员数量排序，不移动锁定组',async()=>{
  const moved=[];
  const api={tabs:{query:async()=>[{groupId:1},{groupId:2},{groupId:2},{groupId:3},{groupId:4},{groupId:4},{groupId:4}]},tabGroups:{query:async()=>[{id:1,title:'单页'},{id:2,title:'多页'},{id:3,title:'锁定'},{id:4,title:'杂项'}],move:async id=>moved.push(id)}};
  await orderGroups(api,1,[3]);
  assert.deepEqual(moved,[2,1,4]);
});
