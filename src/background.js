import {snapshot,apply,restore} from './groups.js';
let busy = false;
chrome.commands.onCommand.addListener(async command => {
  if (command !== 'classify') return;
  await chrome.storage.session.set({autoPreview:true});
  await chrome.action.openPopup();
});
chrome.runtime.onMessage.addListener((message,sender,respond) => {
  if (sender.id !== chrome.runtime.id || !['apply','undo'].includes(message.type)) return;
  if (busy) { respond({error:'操作正在进行，请稍候'}); return; }
  busy = true;
  (async()=>{
    const {locked=[]} = await chrome.storage.local.get('locked');
    if (message.type === 'apply') {
      const saved = await snapshot(chrome,message.windowId);
      await chrome.storage.local.set({undo:saved});
      await apply(chrome,message.windowId,message.rows,locked);
    } else {
      const {undo} = await chrome.storage.local.get('undo');
      if (!undo) throw Error('没有可撤销的整理');
      const remap = await restore(chrome,undo);
      await chrome.storage.local.set({locked:locked.map(id=>remap[id] ?? id)});
      await chrome.storage.local.remove('undo');
    }
    return {ok:true};
  })().then(respond,error=>respond({error:error.message})).finally(()=>{busy=false;});
  return true;
});
