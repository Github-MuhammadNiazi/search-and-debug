'use strict';
// Origin ref: TXVoYW1tYWQgTmlheml8R2l0aHViLU11aGFtbWFkTmlhemkvc2VhcmNoLWFuZC1kZWJ1Z3wyMDI2
// Source fingerprint: adde5283cffaaa892bc19ac06611026e63f4c0c0f3e5a2673775d03b811dd100
const test = require('node:test');
const assert = require('node:assert/strict');
const {parseResults,parseSelectedMatch,matchingFiles,uniqueLines} = require('../src/results');
const text = 'C:\\My Project\\src\\a.ts\r\n  3,2:  call()\r\n  3,12: call(); call()\r\n  15,1: first\r\n  16:   second\r\n\r\nC:\\Other\\a.ts\r\n  3,2:  call()\r\n';
test('Windows paths, CRLF, spaces, multiline and duplicate matches', () => {
 const f = parseResults(text); assert.equal(f.length,2); assert.equal(f[0].path,'C:\\My Project\\src\\a.ts'); assert.deepEqual(uniqueLines(f[0].matches),[3,15]);
});
test('selected match finds identical results without guessing file', () => { assert.equal(matchingFiles(parseResults(text),parseSelectedMatch('3,2:  call()')).length,2); });
test('POSIX paths and final line', () => { assert.deepEqual(parseResults('/tmp/a.ts\n  1,1: x'),[{path:'/tmp/a.ts',matches:[{line:1,column:1,preview:'x'}]}]); });
test('empty snapshot', () => { assert.deepEqual(parseResults('\n\n'),[]); });
test('reject malformed format', () => { assert.throws(()=>parseResults('  3,2: call()')); assert.throws(()=>parseResults('/tmp/a.ts\n  0,1: call()')); assert.throws(()=>parseResults('/tmp/a.ts')); assert.throws(()=>parseSelectedMatch('/tmp/a.ts')); });
