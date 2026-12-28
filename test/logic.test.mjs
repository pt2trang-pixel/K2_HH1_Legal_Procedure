import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../src/logic.js';

const data = () => JSON.parse(readFileSync(new URL('../data/tracker.json', import.meta.url), 'utf8'));

test('dữ liệu trong kho hợp lệ', () => assert.deepEqual(L.kiemTra(data()), []));

test('ngày hôm nay tính theo GMT+7', () => {
  assert.equal(L.homNay(new Date('2026-12-28T16:59:59Z')), '2026-12-28');
  assert.equal(L.homNay(new Date('2026-12-28T17:00:00Z')), '2026-12-29');
});

test('hạn: hôm nay chưa quá hạn, 14 ngày là sắp đến', () => {
  const m = (han, trangThai = 'dang_lam') => ({ han, trangThai });
  assert.equal(L.mucHan(m('2027-01-04'), '2027-01-05'), 'qua_han');
  assert.equal(L.mucHan(m('2027-01-05'), '2027-01-05'), 'sap_den');
  assert.equal(L.mucHan(m('2027-01-19'), '2027-01-05'), 'sap_den');
  assert.equal(L.mucHan(m('2027-01-20'), '2027-01-05'), 'con_han');
  assert.equal(L.mucHan(m('2027-01-04', 'xong'), '2027-01-05'), 'xong');
  assert.equal(L.mucHan(m(null), '2027-01-05'), 'khong_han');
});

test('hạn SPV: 80 ngày, 90 ngày và 12 tháng từ ngày cấp ERC', () => {
  assert.deepEqual(L.hanSPV({ ngayCapERC: '2027-04-30' }), { gopVonJVA: '2027-07-19', gopVon: '2027-07-29', irc: '2028-04-30' });
  assert.equal(L.hanSPV({ ngayCapERC: '2028-02-29' }).irc, '2029-02-28');
  assert.equal(L.hanSPV({ ngayCapERC: null }), null);
});

test('chặn ghi Xong khi thiếu bằng chứng, trạng thái lạ, mã trùng, ngày sai', () => {
  const d = data();
  d.hanhDong[1].trangThai = 'xong';
  d.hanhDong[2].trangThai = 'done';
  d.hanhDong[3].id = 'HD-01';
  d.hanhDong[4].han = '2027-02-30';
  const loi = L.kiemTra(d).join('\n');
  for (const s of ['Bằng chứng hoàn thành', '"done"', 'trùng mã', '2027-02-30']) assert.ok(loi.includes(s), s);
});

test('thủ tục: chặn bước thiếu căn cứ và liên kết tới thủ tục không có', () => {
  const d = data();
  d.thuTuc[0].buoc[1].canCu = '';
  d.giaiDoan[1].viec[0].thuTuc = ['TT-99'];
  const loi = L.kiemTra(d).join('\n');
  for (const s of ['TT-01, bước 2: thiếu "canCu"', 'không có thủ tục "TT-99"']) assert.ok(loi.includes(s), s);
});

test('mọi liên kết nội bộ #thutuc/... trong dữ liệu đều có đích', () => {
  const d = data();
  const ma = new Set(d.thuTuc.map((t) => t.id));
  const dich = [...JSON.stringify(d).matchAll(/#thutuc\/([\w-]+)/g)].map((m) => m[1]);
  assert.ok(dich.length);
  for (const id of dich) assert.ok(ma.has(id), id);
});
