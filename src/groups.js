import {orderGroups} from './order.js';
export async function snapshot(api, windowId) {
  const [tabs,groups] = await Promise.all([api.tabs.query({windowId}),api.tabGroups.query({windowId})]);
  return {windowId,tabs:tabs.map(({id,groupId,index,pinned})=>({id,groupId,index,pinned})),groups};
}
export async function apply(api, windowId, rows, locked = []) {
  const current = await api.tabs.query({windowId});
  const live = new Map(current.map(tab=>[tab.id,tab]));
  const batches = new Map();
  for (const row of rows) {
    const tab = live.get(row.id);
    if (!tab || tab.pinned || locked.includes(tab.groupId) || row.locked || !row.target) continue;
    if (!batches.has(row.target)) batches.set(row.target,{ids:[],color:row.color || 'blue'});
    batches.get(row.target).ids.push(row.id);
  }
  const groups = await api.tabGroups.query({windowId});
  for (const [target,batch] of batches) {
    let groupId;
    if (target.startsWith('existing:')) {
      groupId = Number(target.slice(9));
      if (!groups.some(group=>group.id===groupId) || locked.includes(groupId)) throw Error('目标分组已关闭或锁定，请刷新');
      await api.tabs.group({tabIds:batch.ids,groupId});
    } else {
      const existing = groups.find(group=>!locked.includes(group.id) && group.title===target);
      groupId = existing ? await api.tabs.group({tabIds:batch.ids,groupId:existing.id})
        : await api.tabs.group({tabIds:batch.ids,createProperties:{windowId}});
      await api.tabGroups.update(groupId,{title:target,color:batch.color});
    }
  }
  if (batches.size) await orderGroups(api,windowId,locked);
}
export async function restore(api, saved) {
  const live = await api.tabs.query({windowId:saved.windowId});
  const ids = new Set(live.filter(t=>!t.pinned).map(t=>t.id));
  const tabs = saved.tabs.filter(t=>ids.has(t.id) && !t.pinned);
  if (tabs.length) await api.tabs.ungroup(tabs.map(t=>t.id));
  const existing = await api.tabGroups.query({windowId:saved.windowId});
  const remap = {};
  for (const group of saved.groups) {
    const members = tabs.filter(t=>t.groupId===group.id).map(t=>t.id);
    if (!members.length) continue;
    const id = await api.tabs.group(existing.some(g=>g.id===group.id) ? {tabIds:members,groupId:group.id} : {tabIds:members,createProperties:{windowId:saved.windowId}});
    await api.tabGroups.update(id,{title:group.title,color:group.color,collapsed:group.collapsed});
    remap[group.id]=id;
  }
  return remap;
}
