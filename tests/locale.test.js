import test from 'node:test';
import assert from 'node:assert/strict';
import {translate} from '../src/locale.js';
import {compareGroups} from '../src/order.js';
test('英文界面翻译静态及动态标签，重复执行保持稳定',()=>{
 for(const text of ['确认应用','8 个可整理网页；已隐藏锁定分组内 0 个网页','分类预览：0 个待分类，确认后才应用','域名归属：github.com → GitHub · 高置信度','非大平台且只有一个网页，合并到杂项']){
  const translated=translate(text);assert.ok(!/[\u3400-\u9fff]/.test(translated),translated);assert.equal(translate(translated),translated);
 }
});
test('英文杂项分组仍在最后',()=>{
 assert.deepEqual([{name:'Miscellaneous',count:10},{name:'GitHub',count:3}].sort(compareGroups).map(g=>g.name),['GitHub','Miscellaneous']);
});
