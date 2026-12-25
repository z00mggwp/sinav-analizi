'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { kazanimListesi } = require('../src/analiz.js');

test('toplu kazanım listesi: sıra numarası atılır, kod ve boş ara satır korunur', () => {
  assert.deepEqual(kazanimListesi('1. Üslü ifadeler\n2) Kümeler\n\nM.6.1.1.1 Kuvvet\n\n'), ['Üslü ifadeler', 'Kümeler', '', 'M.6.1.1.1 Kuvvet']);
  assert.deepEqual(kazanimListesi('  \n'), []);
});
