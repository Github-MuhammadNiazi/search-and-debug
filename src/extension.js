'use strict';
// Origin ref: TXVoYW1tYWQgTmlheml8R2l0aHViLU11aGFtbWFkTmlhemkvc2VhcmNoLWFuZC1kZWJ1Z3wyMDI2
// Source fingerprint: 21aa0ea5068c32152f9e4b82718c7ab600077eec5e3e9aa681205e40a8a10dd4
const vscode = require('vscode');
const path = require('node:path');
const os = require('node:os');
const {randomUUID} = require('node:crypto');
const {parseResults, parseSelectedMatch, matchingFiles, uniqueLines} = require('./results');

let busy = false;
const history = [];
const category = 'Search & Debug';
const context = () => vscode.commands.executeCommand('setContext', 'searchBreakpoints.canUndo', history.length > 0);
const key = (uri, line) => `${process.platform === 'win32' ? uri.fsPath.toLowerCase() : uri.toString()}\0${line}`;

async function copied(command) {
  // VS Code exposes only clipboard text; non-text clipboard formats cannot be preserved.
  const old = await vscode.env.clipboard.readText();
  const marker = `search-breakpoints:${randomUUID()}`;
  let owned = marker;
  await vscode.env.clipboard.writeText(marker);
  try {
    await vscode.commands.executeCommand(command);
    owned = await vscode.env.clipboard.readText();
    if (owned === marker) throw new Error('No selected search result was returned. Select one row and retry.');
    return owned;
  } finally {
    if (await vscode.env.clipboard.readText() === owned) await vscode.env.clipboard.writeText(old);
  }
}
async function allResults() {
  const commands = await vscode.commands.getCommands(true);
  if (commands.includes('search.action.getSearchResults')) {
    const value = await vscode.commands.executeCommand('search.action.getSearchResults');
    if (typeof value === 'string') return parseResults(value);
  }
  return parseResults(await copied('search.action.copyAll'));
}
async function resolveLabel(label) {
  // Local text files only; never guess which workspace a relative label belongs to.
  if (label === '~' || label.startsWith('~/') || label.startsWith('~\\')) label = path.join(os.homedir(), label.slice(2));
  if (path.isAbsolute(label)) return vscode.Uri.file(label);
  const candidates = [];
  for (const folder of vscode.workspace.workspaceFolders || []) {
    if (folder.uri.scheme !== 'file') continue;
    const uri = vscode.Uri.file(path.resolve(folder.uri.fsPath, label));
    try { if ((await vscode.workspace.fs.stat(uri)).type & vscode.FileType.File) candidates.push(uri); } catch {}
  }
  if (candidates.length === 1) return candidates[0];
  throw new Error(`Cannot uniquely resolve search result file: ${label}`);
}
async function pickFile(files, title) {
  const picked = await vscode.window.showQuickPick(files.map(file => ({
    label: path.basename(file.path), description: file.path,
    detail: `${uniqueLines(file.matches).length} matching line(s)`, file
  })), {title, placeHolder: 'Choose a file from the current Search results'});
  return picked?.file;
}
async function targets(scope) {
  if (vscode.env.remoteName) throw new Error('Local workspaces only.');
  if (scope === 'all') return allResults();
  // The toolbar can blur the tree, clearing row-focus context keys. Native
  // Copy still reads its retained selection; never use the active editor alone.
  const snapshot = await allResults();
  if (!snapshot.length) return [];
  let text;
  try { text = await copied('search.action.copyMatch'); } catch { /* picker fallback */ }
  let selectedFile;
  let match;
  if (text) {
    try {
      const files = parseResults(text);
      if (files.length === 1) {
        const f = files[0];
        selectedFile = snapshot.find(x => x.path === f.path && f.matches.every(m => x.matches.some(y => y.line === m.line && y.column === m.column && y.preview === m.preview)));
      }
    } catch { /* a single match has no file header */ }
    try { match = parseSelectedMatch(text); } catch { /* not an individual match */ }
  }
  if (match) {
    const candidates = matchingFiles(snapshot, match);
    if (candidates.length === 1) selectedFile = candidates[0];
    else if (candidates.length > 1) {
      selectedFile = await pickFile(candidates, 'Choose the File for the Selected Match');
      if (!selectedFile) return [];
    }
  }
  const file = selectedFile || await pickFile(snapshot, 'Add Breakpoints to One File');
  return file ? [file] : [];
}
async function add(scope) {
  const files = await targets(scope);
  if (!files.length) { vscode.window.showInformationMessage(`${category}: No results to add.`); return; }
  const wanted = new Map();
  let skipped = 0;
  for (const file of files) {
    const lines = uniqueLines(file.matches);
    try {
      const uri = await resolveLabel(file.path);
      if (uri.fsPath.toLowerCase().endsWith('.ipynb')) { skipped += lines.length; continue; }
      const stat = await vscode.workspace.fs.stat(uri);
      if (!(stat.type & vscode.FileType.File)) { skipped += lines.length; continue; }
      const open = vscode.workspace.textDocuments.find(d => d.uri.toString() === uri.toString());
      for (const oneBased of lines) {
        const line = oneBased - 1;
        if (open && line >= open.lineCount) { skipped++; continue; }
        wanted.set(key(uri,line), {uri,line});
      }
    } catch { skipped += lines.length; }
  }
  const existing = () => new Set(vscode.debug.breakpoints.filter(b => b instanceof vscode.SourceBreakpoint).map(b => key(b.location.uri,b.location.range.start.line)));
  let current = existing();
  let additions = [...wanted.entries()].filter(([k]) => !current.has(k));
  if (additions.length >= 200) {
    const decision = await vscode.window.showWarningMessage(`Add ${additions.length} breakpoints?`, {modal:true}, 'Add Breakpoints');
    if (decision !== 'Add Breakpoints') return;
    current = existing(); additions = additions.filter(([k]) => !current.has(k));
  }
  const created = additions.map(([,p]) => new vscode.SourceBreakpoint(new vscode.Location(p.uri, new vscode.Position(p.line,0))));
  if (created.length) {
    vscode.debug.addBreakpoints(created);
    history.push(new Set(created.map(b => b.id)));
    await context();
  }
  const count = new Set(created.map(b => b.location.uri.toString())).size;
  vscode.window.showInformationMessage(`${category}: ${created.length} added across ${count} file(s); ${wanted.size - created.length} already present; ${skipped} skipped.`);
}
async function undo() {
  const ids = history.pop();
  if (!ids) return;
  // Only remove unchanged, plain breakpoints created by the last batch.
  const remove = vscode.debug.breakpoints.filter(b => ids.has(b.id) && b instanceof vscode.SourceBreakpoint && b.enabled && !b.condition && !b.hitCondition && !b.logMessage);
  if (remove.length) vscode.debug.removeBreakpoints(remove);
  await context();
  vscode.window.showInformationMessage(`${category}: Removed ${remove.length} breakpoint(s) from the last batch.`);
}
function activate(ctx) {
  const register = (id, fn) => ctx.subscriptions.push(vscode.commands.registerCommand(id, async () => {
    if (busy) return;
    busy = true;
    try { await fn(); } catch (e) { vscode.window.showErrorMessage(`${category}: ${e instanceof Error ? e.message : String(e)}`); }
    finally { busy = false; }
  }));
  register('searchBreakpoints.addAll', () => add('all'));
  register('searchBreakpoints.addFile', () => add('file'));
  register('searchBreakpoints.undo', undo);
  void context();
}
function deactivate() {}
module.exports = {activate, deactivate};
