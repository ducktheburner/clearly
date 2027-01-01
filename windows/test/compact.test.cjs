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

test('timer modes are separate rounded buttons and Upcoming receives more space than Completion',()=>{
 const css=fs.readFileSync(path.join(__dirname,'../src/style.css'),'utf8');
 const html=fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8');
 const modes=css.match(/^\.modes\s*\{([^}]+)\}/m)[1];
 const buttons=css.match(/^\.modes button\s*\{([^}]+)\}/m)[1];
 const selected=css.match(/^\.modes \.selected\s*\{([^}]+)\}/m)[1];
 assert.match(modes,/gap:\s*10px/);assert.match(modes,/border:\s*0/);assert.match(modes,/background:\s*transparent/);
 assert.match(buttons,/border-radius:\s*13px/);assert.match(buttons,/border:\s*1px solid/);
 assert.match(selected,/border-color:\s*#eee/);assert.doesNotMatch(css,/\.modes button\+button/);
 assert.match(css,/\.right\s*\{[^}]*grid-template-rows:\s*minmax\(123px,1\.05fr\) minmax\(132px,1\.10fr\) minmax\(150px,\.70fr\)/);
 assert.match(css,/minmax\(123px,1\.05fr\) minmax\(132px,1\.10fr\) minmax\(132px,\.70fr\)/);
 assert.match(html,/data-mode="pomo" class="selected" aria-pressed="true"/);
 assert.match(html,/data-mode="deep" aria-pressed="false"/);
 assert.match(html,/data-mode="custom" aria-pressed="false"/);
});

test('normal window clips only the outer corners and expanded windows are square',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../src/style.css'),'utf8');
  const renderer=fs.readFileSync(path.join(__dirname,'../src/renderer.js'),'utf8');
  assert.match(css,/--window-radius: 16px/);
  assert.match(css,/html, body \{[^}]*background: transparent/);
  assert.match(css,/^\.window \{[^}]*overflow: hidden; background: var\(--bg\);[^}]*border-radius: var\(--window-radius\)/m);
  assert.match(css,/body.fullscreen, body.maximized, body.square-corners \{ --window-radius: 0px; \}/);
  assert.match(css,/dialog::backdrop \{[^}]*border-radius: var\(--window-radius\)/);
  assert.doesNotMatch(css,/\.window \{ border-radius: 0; \}/);
  assert.match(renderer,/classList.toggle\('square-corners',!!state.squareCorners\)/);
});
