const english = {
 '本地标签整理':'Tab Organizer','当前窗口 · 本地处理':'Current window · On device',
 '把标签页理清楚。':'A little less tab chaos.', '刷新':'Refresh', '自动分类':'Group tabs', '手动分类':'Move tabs', '撤销最近整理':'Undo last grouping',
 '按域名 / 品牌（默认）':'By website / brand', '按内容主题':'By topic',
 '多页分组按数量从多到少排列，单页分组靠后，杂项最后。大平台与已保存规则保留独立分组；锁定项隐藏。':'Larger groups first. Single tabs later. Miscellaneous last. Locked groups stay out of the way.',
 '根据标题和网址关键词归入内容主题；信息不足时保留原状。不会读取正文。':'Groups by title and URL keywords. Uncertain tabs stay where they are. Page content is not read.',
 '搜索当前标签页':'Find an open tab','标题、网址、域名或分组':'Title, URL, website or group',
 '全选搜索结果':'Select results','待分类 · 保留原状':'Unsorted · Leave as is', '新分组名称':'New group name', '调整选中项':'Move selected',
 '记住本次分类习惯（域名 → 分组和颜色）':'Remember these choices (website → group and color)',
 '仅在确认应用后保存；下次优先沿用，可在规则中删除。不会记录搜索、浏览频率或网页正文。':'Saved only after you apply. Reused next time; removable in rules. No browsing history or page content is recorded.',
 '仅预览；确认后才移动网页。':'Nothing moves until you apply.', '确认应用':'Apply groups',
 '现有分组与锁定':'Groups and locks','解除当前窗口全部锁定':'Unlock groups in this window',
 '自定义分类规则':'Your grouping rules', '隐私与快捷键':'Privacy and shortcuts',
 '域名模式使用域名和项目规则：例如将某人的域名归入“个人”或站主姓名，将品牌域名归入品牌名称；项目关键词可将不同域名的同项目网页归在一起。内容模式使用全部规则，按列表顺序优先匹配。':'Website mode uses website and project rules. Project keywords can connect pages across websites. Topic mode uses all rules in saved order.',
 '域名（含子域名）':'Website (including subdomains)','网址包含':'URL contains','标题包含':'Title contains','项目关键词':'Project keyword','网址正则表达式':'URL pattern',
 '匹配内容':'Match text','目标分类':'Group name','保存规则':'Save rule','删除':'Delete','锁定':'Lock',
 '分组名称':'Group name','分组颜色':'Group color','保存名称与颜色':'Save name and color',
 '不读取正文、不发出外部网络请求、不持续监控。智能分类尚未接入。固定标签页和非网页标签页跳过；待分类项保留原状。':'No page content reading, external requests or continuous monitoring. AI is not connected. Pinned and internal tabs are skipped; unsorted tabs stay put.',
 '在 Chrome 扩展快捷键页面（chrome://extensions/shortcuts）自定义快捷键。面板内 A 自动分类、M 手动分类、Enter 确认、Esc 关闭；输入时不触发字母快捷键。':'Customize shortcuts at chrome://extensions/shortcuts. In this panel: A to group, M to move, Enter to apply, Esc to close. Letter shortcuts pause while typing.',
 '删除本地规则、锁定和撤销记录':'Clear local rules, locks and undo history',
 '灰':'Gray','蓝':'Blue','红':'Red','黄':'Yellow','绿':'Green','粉':'Pink','紫':'Purple','青':'Cyan','橙':'Orange',
 '杂项':'Miscellaneous','未分组':'Ungrouped','保留原状':'Leave as is','未命名':'Untitled',
 '开发与技术':'Development','AI 与研究':'AI & research','工作与机会':'Work & opportunities','学习与资料':'Learning','内容创作':'Creative work','工具与效率':'Tools','娱乐与媒体':'Entertainment','购物与生活':'Shopping & life',
 '已应用原生标签组，可撤销最近整理':'Groups applied. You can undo this.',
 '已应用分组并记住域名分类习惯':'Groups applied and your choices remembered.',
 '选择网页，再指定新分组或现有分组':'Select tabs, then choose a group.',
 '预览已调整，确认后才应用':'Preview updated. Apply when ready.',
 '没有匹配的网页':'No matching tabs','没有需要应用的调整':'No changes to apply',
 '未调整，保留原状':'No change', '已锁定':'Locked','手动调整':'Your choice',
 '同项目归组：Qoder 官网、文档或同名活动页面':'Same project: Qoder website, docs or activity page',
 '非大平台且只有一个网页，合并到杂项':'One tab from a smaller site → Miscellaneous',
 '本地标题与网址关键词':'Local title and URL keywords','信息不足，保留现状':'Not enough information; left unchanged'
};
export function translate(text) {
 let result=text.replace(/(\d+) 个可整理网页；已隐藏锁定分组内 (\d+) 个网页/g,'$1 tabs ready · $2 locked tabs hidden');
 for(const [source,target] of Object.entries(english).sort((a,b)=>b[0].length-a[0].length)) result=result.split(source).join(target);
 return result.replace(/(\d+) 个可整理网页；已隐藏锁定分组内 (\d+) 个网页/g,'$1 tabs ready · $2 locked tabs hidden')
 .replace(/分类预览：(\d+) 个待分类，确认后才应用/g,'Preview · $1 unsorted tabs · Apply when ready')
 .replace(/(\d+) 个网页 · 已选 (\d+)/g,'$1 tabs · $2 selected')
 .replace(/原分组：/g,'Current group: ').replace(/域名归属：/g,'Website: ').replace(/同域名归组：/g,'Same website: ')
 .replace(/用户规则：/g,'Your rule: ').replace(/高置信度/g,'High confidence').replace(/中置信度/g,'Medium confidence').replace(/低置信度/g,'Low confidence')
 .replace(/现有：/g,'Existing: ').replace(/选择 /g,'Select ').replace(/ 的目标分类/g,' target group').replace(/ 的颜色/g,' color');
}
export async function initLocale() {
 const {language='zh'}=await chrome.storage.local.get('language');
 const select=document.getElementById('language');select.value=language;
 select.onchange=async()=>{await chrome.storage.local.set({language:select.value});location.reload();};
 if(language!=='en')return;
 document.documentElement.lang='en';document.title='Tab Organizer';
 const visit=node=>{
   if(node.nodeType===Node.TEXT_NODE){const value=translate(node.nodeValue);if(value!==node.nodeValue)node.nodeValue=value;return;}
   if(node.nodeType!==Node.ELEMENT_NODE || ['SCRIPT','STYLE'].includes(node.tagName))return;
   for(const attr of ['placeholder','aria-label','title'])if(node.hasAttribute(attr)){const old=node.getAttribute(attr),value=translate(old);if(value!==old)node.setAttribute(attr,value);}
   for(const child of node.childNodes)visit(child);
 };
 const observer=new MutationObserver(records=>{for(const record of records){if(record.type==='childList')for(const node of record.addedNodes)visit(node);else visit(record.target);}});
 visit(document.body);observer.observe(document.body,{childList:true,subtree:true,characterData:true});
}
