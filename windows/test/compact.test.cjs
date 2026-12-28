const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

test('compact dashboard uses a bounded viewport grid and only hidden, accessible scrolling',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../src/style.css'),'utf8');
  const html=fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8');
  function rule(selector){
    const escaped=selector.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&');
    return css.match(new RegExp('(?:^|\\n)'+escaped+'\\s*\\{([^}]+)\\}'))?.[1]||'';
  }
  assert.match(rule('.content-scroll'),/flex:\s*1 1 0/);
  assert.match(rule('.content-scroll'),/min-height:\s*0/);
  assert.match(rule('.content-scroll'),/overflow-y:\s*auto/);
  assert.match(rule('.content-scroll'),/scrollbar-width:\s*none/);
  assert.match(rule('.dashboard'),/height:\s*100%/);
  assert.match(rule('.dashboard'),/grid-template-rows:\s*minmax\(0,1fr\)/);
  assert.match(rule('.task-list'),/min-height:\s*0/);
  assert.match(rule('.task-list'),/scrollbar-width:\s*none/);
  assert.match(rule('.task-list'),/overflow-y:\s*auto/);
  assert.match(css,/\.content-scroll::-webkit-scrollbar, \.dashboard \.task-list::-webkit-scrollbar\s*\{\s*display:\s*none/);
  assert.match(rule('.timer'),/width:\s*clamp\(154px,min\(22vw,30vh\),285px\)/);
  assert.match(css,/@media\(max-width: 600px\)[\s\S]*?\.dashboard\s*\{[^}]*height:\s*auto/);
  for (const id of ['contentScroll','taskList','upcomingList'])assert.match(html,new RegExp('id="'+id+'"[^>]*tabindex="0"'));
});
