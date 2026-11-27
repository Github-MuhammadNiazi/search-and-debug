'use strict';
// Origin ref: TXVoYW1tYWQgTmlheml8R2l0aHViLU11aGFtbWFkTmlhemkvc2VhcmNoLWFuZC1kZWJ1Z3wyMDI2
// Source fingerprint: e3440d5ff7837b400072d04d805a26a4a6a5b47d25aa0ec7fdab2b7acc8af3e0
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const snapshot = '/work/a.ts\n  3,2: call()\n  8,1: call()\n\n/work/b.ts\n  12,1: call()';
function setup(selection, pickIndex = 0) {
  let clipboard = 'original', picks = [], errors = [], counter = 0;
  const handlers = {}, breakpoints = [];
  class Position { constructor(line, character) { Object.assign(this,{line,character}); } }
  class Location { constructor(uri, pos) { this.uri = uri; this.range = {start:pos}; } }
  class SourceBreakpoint { constructor(location) { Object.assign(this,{location,id:String(++counter),enabled:true}); } }
  const vscode = {
    Position, Location, SourceBreakpoint,
    Uri: {file: fsPath => ({fsPath, toString:()=>`file://${fsPath}`})},
    FileType: {File:1},
    env:{clipboard:{readText:async()=>clipboard,writeText:async x=>{clipboard=x;}}},
    workspace:{fs:{stat:async()=>({type:1})},textDocuments:[]},
    commands:{registerCommand:(id,fn)=>{handlers[id]=fn;return {};},getCommands:async()=>['search.action.getSearchResults'],executeCommand:async id=>{
      if(id==='search.action.getSearchResults')return snapshot;
      if(id==='search.action.copyMatch' && selection!==undefined)clipboard=selection;
    }},
    window:{showQuickPick:async items=>{picks.push(items);return items[pickIndex];},showInformationMessage:()=>{},showErrorMessage:x=>errors.push(x)},
    debug:{breakpoints,addBreakpoints:bs=>breakpoints.push(...bs),removeBreakpoints:bs=>{for(const b of bs)breakpoints.splice(breakpoints.indexOf(b),1);}}
  };
  const original = Module._load;
  Module._load = function(id,...args){return id==='vscode'?vscode:original.call(this,id,...args);};
  try {delete require.cache[require.resolve('../src/extension')];require('../src/extension').activate({subscriptions:[]});} finally {Module._load=original;}
  return {handlers,breakpoints,picks,errors,get clipboard(){return clipboard;}, positions:()=>breakpoints.map(b=>[b.location.uri.fsPath,b.location.range.start.line+1])};
}
test('workspace scope retains all results and undo',async()=>{const s=setup();await s.handlers['searchBreakpoints.addAll']();assert.deepEqual(s.positions(),[['/work/a.ts',3],['/work/a.ts',8],['/work/b.ts',12]]);await s.handlers['searchBreakpoints.undo']();assert.deepEqual(s.positions(),[]);assert.deepEqual(s.errors,[]);});
test('selected file heading adds only that file',async()=>{const s=setup('/work/a.ts\n  3,2: call()\n  8,1: call()');await s.handlers['searchBreakpoints.addFile']();assert.deepEqual(s.positions(),[['/work/a.ts',3],['/work/a.ts',8]]);assert.equal(s.picks.length,0);assert.equal(s.clipboard,'original');});
test('file action works when a match is selected',async()=>{const s=setup('8,1: call()');await s.handlers['searchBreakpoints.addFile']();assert.deepEqual(s.positions(),[['/work/a.ts',3],['/work/a.ts',8]]);});
test('missing selection falls back to file picker',async()=>{const s=setup(undefined,1);await s.handlers['searchBreakpoints.addFile']();assert.deepEqual(s.positions(),[['/work/b.ts',12]]);assert.equal(s.picks.length,1);assert.equal(s.clipboard,'original');});
test('cancel picker adds nothing',async()=>{const s=setup(undefined,99);await s.handlers['searchBreakpoints.addFile']();assert.deepEqual(s.positions(),[]);assert.deepEqual(s.errors,[]);});
test('repeated file and workspace actions skip duplicates',async()=>{const s=setup('/work/a.ts\n  3,2: call()\n  8,1: call()');await s.handlers['searchBreakpoints.addFile']();await s.handlers['searchBreakpoints.addFile']();assert.deepEqual(s.positions(),[['/work/a.ts',3],['/work/a.ts',8]]);await s.handlers['searchBreakpoints.addAll']();assert.deepEqual(s.positions(),[['/work/a.ts',3],['/work/a.ts',8],['/work/b.ts',12]]);await s.handlers['searchBreakpoints.undo']();assert.deepEqual(s.positions(),[['/work/a.ts',3],['/work/a.ts',8]]);assert.deepEqual(s.errors,[]);});
test('only two add commands and undo are registered or contributed; F9 is untouched',()=>{const s=setup();const expected=['searchBreakpoints.addAll','searchBreakpoints.addFile','searchBreakpoints.undo'].sort();const c=require('../package.json').contributes;assert.deepEqual(Object.keys(s.handlers).sort(),expected);assert.deepEqual(c.commands.map(x=>x.command).sort(),expected);assert.deepEqual(c.keybindings.map(x=>x.command).sort(),expected);assert.ok(c.keybindings.every(x=>x.key!=='f9'));assert.deepEqual(c.menus['view/title'].filter(x=>x.group.startsWith('navigation')).map(x=>x.command),['searchBreakpoints.addAll','searchBreakpoints.addFile']);});
