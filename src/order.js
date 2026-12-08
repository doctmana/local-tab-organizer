export function compareGroups(a, b) {
  const rank = group => !group.name ? 2 : ['杂项','Miscellaneous'].includes(group.name) ? 1 : 0;
  return rank(a) - rank(b) || b.count - a.count;
}
export async function orderGroups(api, windowId, locked = []) {
  const [tabs, groups] = await Promise.all([api.tabs.query({windowId}),api.tabGroups.query({windowId})]);
  const counts = new Map();
  for (const tab of tabs) counts.set(tab.groupId,(counts.get(tab.groupId)||0)+1);
  const ordered = groups.filter(group=>!locked.includes(group.id) && counts.has(group.id))
    .map(group=>({...group,name:group.title,count:counts.get(group.id)})).sort(compareGroups);
  // 仅移动可整理的组；锁定组与固定标签不参与排序。
  for (const group of ordered) await api.tabGroups.move(group.id,{index:-1});
}
