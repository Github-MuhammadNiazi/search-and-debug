'use strict';
// Origin ref: TXVoYW1tYWQgTmlheml8R2l0aHViLU11aGFtbWFkTmlhemkvc2VhcmNoLWFuZC1kZWJ1Z3wyMDI2
// Source fingerprint: 1e66ecaf7775fd587942a79639f342c0307d7e2e3e2313ab50a0906fd1b63eea

// Native Copy All / Get Search Results format: absolute file label followed
// by indented line,column: preview. Continuation lines omit the column.
const row = /^ {2}(\d+),(\d+):\s?(.*)$/;
const continuation = /^ {2}\d+:\s?/;
const selectedRow = /^(\d+),(\d+):\s?(.*)$/;
function parseResults(text) {
  const files = [];
  let current;
  for (const line of String(text).split(/\r?\n/)) {
    if (!line.trim()) { current = undefined; continue; }
    const m = row.exec(line);
    if (m) {
      if (!current) throw new Error('Unexpected search result without a file heading.');
      const lineNumber = Number(m[1]), column = Number(m[2]);
      if (!Number.isSafeInteger(lineNumber) || !Number.isSafeInteger(column) || lineNumber < 1 || column < 1) throw new Error('Invalid search result position.');
      current.matches.push({line: lineNumber, column, preview: m[3]});
    } else if (continuation.test(line)) {
      if (!current || !current.matches.length) throw new Error('Unexpected continuation line.');
    } else {
      if (current || /^\s/.test(line)) throw new Error('Unrecognized search result format.');
      current = {path: line, matches: []};
      files.push(current);
    }
  }
  if (files.some(f => !f.matches.length)) throw new Error('Search result file has no readable matches.');
  return files;
}
function parseSelectedMatch(text) {
  const first = String(text).split(/\r?\n/)[0];
  const m = selectedRow.exec(first);
  if (!m) throw new Error('Select an individual result in the Search panel.');
  const line = Number(m[1]), column = Number(m[2]);
  if (!Number.isSafeInteger(line) || !Number.isSafeInteger(column) || line < 1 || column < 1) throw new Error('Invalid search result position.');
  return {line, column, preview: m[3]};
}
function matchingFiles(files, match) {
  return files.filter(f => f.matches.some(m => m.line === match.line && m.column === match.column && m.preview === match.preview));
}
function uniqueLines(matches) { return [...new Set(matches.map(m => m.line))]; }
module.exports = {parseResults, parseSelectedMatch, matchingFiles, uniqueLines};
