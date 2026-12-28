import * as logic from './logic.js';

const GOC = JSON.parse(document.getElementById('dulieu').textContent);
// Đổi phienBanDuLieu khi mã mục đổi nghĩa, để bản nháp cũ không gắn nhầm vào mục mới.
const KHOA = `k2-hh1-thay-doi-${GOC.duAn.phienBanDuLieu}`;
const nay = homNay();
const $ = (id) => document.getElementById(id);

// ---------- Tiện ích ----------
function el(the, thuocTinh = {}, ...con) {
  const e = document.createElement(the);
  for (const [k, v] of Object.entries(thuocTinh)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...con.flat().filter((c) => c != null && c !== false && c !== ''));
  return e;
}

/** Chuyển [tên](https://...) và [tên](#phần/mã) thành liên kết và làm nổi "CHƯA XÁC MINH". Phần còn lại là chữ thường. */
function vanBan(s) {
  const ra = [];
  let cuoi = 0;
  for (const m of s.matchAll(/\[([^\]]+)\]\((https:\/\/[^\s)]+|#[a-z]+\/[\w-]+)\)|CHƯA XÁC MINH/g)) {
    ra.push(s.slice(cuoi, m.index));
    ra.push(m[1]
      ? el('a', m[2].startsWith('#') ? { href: m[2] } : { href: m[2], target: '_blank', rel: 'noopener noreferrer' }, m[1])
      : el('strong', { class: 'cxm' }, m[0]));
    cuoi = m.index + m[0].length;
  }
  ra.push(s.slice(cuoi));
  return ra;
}

// ---------- Thay đổi trên trình duyệt này ----------
// thayDoi: { "HD-01": { trangThai: "xong", ... }, "SPV": { ngayCapERC: "..." } }
let thayDoi = {};
try { thayDoi = JSON.parse(localStorage.getItem(KHOA)) || {}; } catch { /* trình duyệt chặn lưu trữ */ }

function mucGoc(id, d = GOC) {
  if (id === 'SPV') return d.mocSPV;
  for (const [, m] of moiMuc(d)) if (m.id === id) return m;
  return null;
}

// Bỏ các thay đổi đã có trong dữ liệu mới hoặc thuộc mục không còn tồn tại.
for (const [id, t] of Object.entries(thayDoi)) {
  const g = mucGoc(id);
  for (const k of Object.keys(t)) if (!g || (g[k] ?? '') === (t[k] ?? '')) delete t[k];
  if (!Object.keys(t).length) delete thayDoi[id];
}

function duLieu() {
  const d = structuredClone(GOC);
  for (const [id, t] of Object.entries(thayDoi)) Object.assign(mucGoc(id, d), t);
  return d;
}
let D = duLieu();

function sua(id, truong, giaTri) {
  const g = mucGoc(id);
  const t = (thayDoi[id] ??= {});
  if ((g[truong] ?? '') === (giaTri ?? '')) delete t[truong];
  else t[truong] = giaTri;
  if (!Object.keys(t).length) delete thayDoi[id];
  try { localStorage.setItem(KHOA, JSON.stringify(thayDoi)); } catch { /* vẫn giữ trong phiên này */ }
  D = duLieu();
  veDau(); veTruc(); veMuc(); veThanhLuu();
}

function taiTep() {
  const loi = kiemTra(D);
  if (loi.length) { veThanhLuu(loi); return; }
  const url = URL.createObjectURL(new Blob([`${JSON.stringify(D, null, 2)}\n`], { type: 'application/json' }));
  el('a', { href: url, download: 'tracker.json' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  veThanhLuu([], true);
}

function veThanhLuu(loi = [], daTai = false) {
  const n = Object.keys(thayDoi).length;
  const o = $('thanhluu');
  o.hidden = !n;
  if (!n) return;
  o.replaceChildren(
    el('div', { role: 'status' },
      el('strong', {}, `${n} mục đã sửa, chỉ lưu trên trình duyệt này.`), ' ',
      loi.length
        ? el('ul', { class: 'loi' }, loi.map((l) => el('li', {}, l)))
        : daTai
          ? 'Đã tải tracker.json. Tải tệp này lên thư mục data của kho để mọi người cùng thấy.'
          : 'Tải tệp dữ liệu rồi đưa lên thư mục data của kho.'),
    el('div', { class: 'nut' },
      el('button', { class: 'chinh', onclick: taiTep }, 'Tải tệp dữ liệu'),
      el('button', {
        onclick: () => {
          if (!confirm(`Bỏ thay đổi ở ${n} mục? Không khôi phục được.`)) return;
          thayDoi = {};
          try { localStorage.removeItem(KHOA); } catch { /* không có gì để xóa */ }
          D = duLieu();
          veTatCa();
        },
      }, 'Bỏ thay đổi')),
  );
}

// ---------- Phần đầu ----------
function veDau() {
  const a = D.duAn;
  const mo = D.hanhDong.filter((m) => m.trangThai !== 'xong').sort((x, y) => (x.han || '9').localeCompare(y.han || '9'));
  const quaHan = mo.filter((m) => mucHan(m, nay) === 'qua_han').length;
  const ke = mo[0];
  $('dau').replaceChildren(
    el('div', { class: 'ten' },
      el('h1', {}, a.ten),
      el('p', {}, `Theo dõi pháp lý, ${a.diaDiem}. Tài liệu nội bộ.`)),
    el('dl', { class: 'tinhhinh' },
      el('div', {}, el('dt', {}, 'Giai đoạn hiện tại'), el('dd', {}, a.giaiDoanHienTai)),
      ke && el('div', {}, el('dt', {}, 'Việc kế tiếp'),
        el('dd', {}, el('a', { href: `#viec/${ke.id}` }, ke.viec), ` (${moTaHan(ke, nay) || 'chưa có hạn'})`)),
      el('div', {}, el('dt', {}, 'Quá hạn'),
        el('dd', { class: quaHan ? 'do' : null }, quaHan ? `${quaHan} việc` : 'Không có'))),
    a.canhBao && el('p', { class: 'canhbao' }, el('strong', {}, 'Mâu thuẫn cần xử lý. '), a.canhBao),
  );
}

// ---------- Trục thời gian ----------
function veTruc() {
  const moc = [...D.hanhDong.map((m) => m.han), ...D.giaiDoan.map((g) => g.han), ...D.mocLuat.map((m) => m.ngay)].filter(Boolean).sort();
  const dau = `${[nay, moc[0]].sort()[0].slice(0, 7)}-01`;
  const het = congThang(`${[nay, moc.at(-1)].sort()[1].slice(0, 7)}-01`, 1);
  const tong = soNgay(dau, het);
  const x = (d) => `${(soNgay(dau, d) / tong) * 100}%`;
  const rong = (a, b) => `${(soNgay(a, b) / tong) * 100}%`;

  const thang = [];
  for (let t = dau; t < het; t = congThang(t, 1)) {
    thang.push(el('span', { class: 'thang', style: `left:${x(t)};width:${rong(t, congThang(t, 1))}` }, `${Number(t.slice(5, 7))}/${t.slice(0, 4)}`));
  }

  let truoc = dau;
  const chang = D.giaiDoan.filter((g) => g.han).map((g) => {
    const b = truoc < g.han ? truoc : g.han;
    truoc = g.han;
    const xong = chuaXong(g.viec) === 0;
    return el('a', {
      class: `chang${xong ? ' xong' : g.han < nay ? ' tre' : ''}`, href: `#giaidoan/G${g.so}`,
      style: `left:${x(b)};width:${rong(b, g.han)}`, title: `Giai đoạn ${g.so}: ${g.ten}. Mốc ${dinhDangNgay(g.han)}`,
    }, el('b', {}, String(g.so)), el('span', {}, g.ten));
  });

  // Xếp các chấm cách nhau dưới 7 ngày xuống hàng dưới để không đè lên nhau.
  const hangCuoi = [];
  const viec = D.hanhDong.filter((m) => m.han).sort((p, q) => p.han.localeCompare(q.han)).map((m) => {
    let tang = hangCuoi.findIndex((h) => soNgay(h, m.han) >= 7);
    if (tang < 0) tang = hangCuoi.length;
    hangCuoi[tang] = m.han;
    return el('a', {
      class: `cham ${mucHan(m, nay)} tt-${m.trangThai}`, href: `#viec/${m.id}`, style: `left:${x(m.han)};top:${tang * 30}px`,
      title: `${m.id}: ${m.viec}. Hạn ${dinhDangNgay(m.han)}, ${TRANG_THAI[m.trangThai].toLowerCase()}`,
      'aria-label': `${m.id}: ${m.viec}. Hạn ${dinhDangNgay(m.han)}`,
    }, String(Number(m.id.split('-')[1])));
  });

  const luat = D.mocLuat.map((m, i) => el('div', {
    class: `luat${m.trongYeu ? ' trongyeu' : ''}${soNgay(dau, m.ngay) / tong > 0.7 ? ' phai' : ''}`, style: `left:${x(m.ngay)};--tang:${i % 2}`, title: `${m.ten}. ${m.anhHuong}`,
  }, el('b', {}, dinhDangNgay(m.ngay)), el('span', {}, m.tenNgan)));

  $('truc').replaceChildren(el('div', { class: 'cuon', tabindex: '0', role: 'group', 'aria-label': 'Trục thời gian, cuộn ngang được' },
    el('div', { class: 'khung', style: `--viec:${Math.max(hangCuoi.length, 1) * 30 + 10}px` },
      el('div', { class: 'nhan' }, el('span', {}, 'Giai đoạn'), el('span', {}, 'Việc'), el('span', {}, 'Luật mới')),
      el('div', { class: 've' },
        el('div', { class: 'lan thangs' }, thang),
        el('div', { class: 'lan changs' }, chang),
        el('div', { class: 'lan viecs' }, viec),
        el('div', { class: 'lan luats' }, luat),
        el('div', { class: 'homnay', style: `left:${x(nay)}` }, el('span', {}, 'Hôm nay'))))));
}

// ---------- Các phần ----------
const PHAN = {
  viec: { ten: 'Việc cần làm', dem: () => chuaXong(D.hanhDong), ve: veViec },
  giaidoan: { ten: 'Giai đoạn', ve: veGiaiDoan },
  thutuc: { ten: 'Thủ tục', ve: veThuTuc },
  jva: { ten: 'JVA và DA', dem: () => chuaXong(D.jva), ve: veJva },
  ruiro: { ten: 'Rủi ro', dem: () => chuaXong(D.ruiRo), ve: veRuiRo },
  xacminh: { ten: 'Chưa xác minh', dem: () => chuaXong(D.chuaXacMinh), ve: veXacMinh },
  quyetdinh: { ten: 'Quyết định và người ký', dem: () => chuaXong(D.quyetDinh), ve: veQuyetDinh },
};

function tuyen() {
  const [p, id] = decodeURIComponent(location.hash.slice(1)).split('/');
  return { p: Object.hasOwn(PHAN, p) ? p : 'viec', id };
}

function veMuc() {
  const { p } = tuyen();
  $('muc').replaceChildren(...Object.entries(PHAN).map(([k, v]) => el('a', { href: `#${k}`, 'aria-current': k === p ? 'page' : null },
    v.ten, v.dem && el('span', { class: 'dem', title: 'Số mục chưa xong' }, String(v.dem())))));
}

let boLoc = { chu: '', trangThai: '' };

/** Một mục mở ra được: xem chi tiết và cập nhật ngay tại chỗ. */
function theMuc(nhom, m, { tieuDe, phu, chiTiet, suaThem = [] }) {
  const nhanTT = el('span', { class: `tt tt-${m.trangThai}` }, TRANG_THAI[m.trangThai]);
  const oHan = el('span', { class: `han ${mucHan(m, nay)}` });
  const veHan = (x) => {
    oHan.className = `han ${mucHan(x, nay)}`;
    oHan.replaceChildren(...(x.han ? [dinhDangNgay(x.han), x.trangThai === 'xong' ? '' : el('small', {}, moTaHan(x, nay))] : []));
  };
  veHan(m);
  const canhBao = el('p', { class: 'thieu', role: 'alert' });
  const kq = TRUONG_KET_QUA[nhom];
  const kiem = (x) => {
    canhBao.textContent = x.trangThai === 'xong' && !x[kq]?.trim() ? `Điền "${NHAN_TRUONG[kq]}" thì mới ghi được là Xong.` : '';
  };
  kiem(m);
  const doi = (truong) => (e) => {
    sua(m.id, truong, e.target.value);
    const x = mucGoc(m.id, D);
    nhanTT.className = `tt tt-${x.trangThai}`;
    nhanTT.textContent = TRANG_THAI[x.trangThai];
    veHan(x);
    kiem(x);
  };
  const o = (nhan, truong, kieu = 'text') => el('label', { class: kieu === 'textarea' ? 'dai' : null }, nhan,
    kieu === 'textarea'
      ? el('textarea', { rows: 2, onchange: doi(truong) }, m[truong] ?? '')
      : el('input', { type: kieu, value: m[truong] ?? '', onchange: doi(truong) }));
  return el('details', { class: 'muc', id: m.id },
    el('summary', {},
      el('span', { class: 'ma' }, m.id),
      el('span', { class: 'chinh' }, el('span', { class: 'td' }, tieuDe), phu && el('span', { class: 'phu' }, phu)),
      oHan, nhanTT),
    el('div', { class: 'than' },
      el('dl', {}, chiTiet.filter(([, v]) => v).map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, vanBan(v))))),
      el('div', { class: 'capnhat' },
        el('label', {}, 'Trạng thái', el('select', { onchange: doi('trangThai') },
          Object.entries(TRANG_THAI).map(([k, v]) => el('option', { value: k, selected: k === m.trangThai }, v)))),
        suaThem.map(([nhan, truong, kieu]) => o(nhan, truong, kieu)),
        kq !== 'ghiChu' && o(NHAN_TRUONG[kq], kq, 'textarea'),
        o('Ghi chú', 'ghiChu', 'textarea'),
        canhBao)));
}

function dauPhan(ten, moTa) {
  return el('div', { class: 'dauphan' }, el('h2', {}, ten), moTa && el('p', {}, vanBan(moTa)));
}

function bang(ten, cot, hang) {
  return el('div', { class: 'bang', tabindex: '0', role: 'group', 'aria-label': `Bảng: ${ten}` }, el('table', {},
    el('thead', {}, el('tr', {}, cot.map((t) => el('th', { scope: 'col' }, t)))),
    el('tbody', {}, hang.map(([dau, ...con]) => el('tr', {}, el('th', { scope: 'row' }, vanBan(dau)), con.map((c) => el('td', {}, vanBan(c))))))));
}

function veViec() {
  const danhSach = el('div', { class: 'ds' });
  const loc = () => {
    const q = boLoc.chu.trim().toLocaleLowerCase('vi');
    const hop = D.hanhDong.filter((m) => (!boLoc.trangThai
        || (boLoc.trangThai === 'mo' ? m.trangThai !== 'xong'
          : boLoc.trangThai === 'gap' ? ['qua_han', 'sap_den'].includes(mucHan(m, nay))
            : m.trangThai === 'xong'))
      && `${m.id} ${m.viec} ${m.phuTrach}`.toLocaleLowerCase('vi').includes(q));
    danhSach.replaceChildren(...(hop.length ? hop.map((m) => theMuc('hanhDong', m, {
      tieuDe: m.viec, phu: m.phuTrach,
      chiTiet: [...m.chiTiet, ['Bằng chứng cần có', m.bangChungYeuCau]],
      suaThem: [['Người phụ trách', 'phuTrach'], ['Hạn', 'han', 'date']],
    })) : [el('p', { class: 'trong' }, 'Không có việc nào khớp. Xóa chữ tìm kiếm hoặc chọn "Tất cả".')]));
  };
  loc();
  return [
    dauPhan('Việc cần làm', 'Hạn là mốc đề xuất, không phải hạn luật định. Mở từng việc để cập nhật.'),
    el('div', { class: 'loc' },
      el('label', {}, 'Tìm theo việc hoặc người phụ trách', el('input', { type: 'search', value: boLoc.chu, oninput: (e) => { boLoc.chu = e.target.value; loc(); } })),
      el('label', {}, 'Hiển thị', el('select', { onchange: (e) => { boLoc.trangThai = e.target.value; loc(); } },
        [['', 'Tất cả'], ['mo', 'Chưa xong'], ['gap', 'Quá hạn hoặc trong 14 ngày'], ['xong', 'Đã xong']].map(([k, v]) => el('option', { value: k, selected: k === boLoc.trangThai }, v))))),
    danhSach,
  ];
}

function veGiaiDoan() {
  return [
    dauPhan('Hiện trạng đất', D.nguonHienTrang),
    bang('Hiện trạng đất', ['Nội dung', 'Tình trạng', 'Số liệu'], D.hienTrang.map((h) => [h.noiDung, h.tinhTrang, h.soLieu])),
    dauPhan('Giai đoạn theo JVA và DA', 'Trình tự lấy từ JVA Điều 3.1.2 và DA Điều 3.1, đều là dự thảo. PTA là quyết định cho phép chuyển nhượng, PTC là hợp đồng chuyển nhượng.'),
    ...D.giaiDoan.map((g) => el('section', { class: 'gd', id: `G${g.so}` },
      el('div', { class: 'gddau' },
        el('h3', {}, `${g.so}. ${g.ten}`),
        el('p', {}, `Chủ trì: ${g.chuTri}. Mốc: ${g.mocDeXuat}.`),
        el('p', {}, el('strong', {}, 'Kết quả cần có: '), g.cong)),
      g.so === 3 && oSPV(),
      el('div', { class: 'ds' }, g.viec.map((v) => theMuc('viec', v, {
        tieuDe: v.viec, phu: v.thoaThuan,
        chiTiet: [['Bên thực hiện', v.thucHien], ['Cơ quan, tổ chức liên quan', v.coQuan], ['Căn cứ pháp lý', v.canCu],
          ['Quy trình', (v.thuTuc ?? []).map(lienKetThuTuc).join('; ')]],
      }))),
      g.luuY.length > 0 && el('div', { class: 'luuy' }, g.luuY.map((s) => el('p', {}, vanBan(s)))))),
  ];
}

const lienKetThuTuc = (id) => `[${id}: ${D.thuTuc.find((t) => t.id === id).ten}](#thutuc/${id})`;

function veThuTuc() {
  const phan = (ten, ...con) => el('section', {}, el('h3', {}, ten), ...con);
  return [
    dauPhan('Thủ tục với cơ quan nhà nước', 'Xếp theo thứ tự thực hiện trong JVA và DA. Thời hạn giải quyết chỉ tính từ khi hồ sơ hợp lệ. Mở từng thủ tục để xem các bước, hồ sơ và căn cứ.'),
    el('div', { class: 'ds' }, D.thuTuc.map((t) => el('details', { class: 'thutuc', id: t.id },
      el('summary', {},
        el('span', { class: 'ma' }, t.id),
        el('span', {}, el('span', { class: 'td' }, t.ten), el('span', { class: 'phu' }, t.giaiDoan)),
        el('span', { class: 'thoihan' }, t.thoiHan)),
      el('div', { class: 'ttthan' },
        el('dl', {}, t.tomTat.map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, vanBan(v))))),
        t.truongHop && phan('Trường hợp áp dụng',
          bang(`Trường hợp áp dụng, ${t.ten}`, ['Trường hợp', t.cotTruongHop, 'Thời hạn', 'Căn cứ'], t.truongHop)),
        phan('Các bước', bang(`Các bước, ${t.ten}`, ['Bước', 'Bên thực hiện', 'Cơ quan', 'Thời hạn', 'Căn cứ'],
          t.buoc.map((b, i) => [`${i + 1}. ${b.viec}`, b.ben, b.coQuan, b.thoiHan, b.canCu]))),
        phan('Thành phần hồ sơ', el('ul', {}, t.hoSo.map((h) => el('li', {}, vanBan(h))))),
        phan('Quy phạm pháp luật', bang(`Quy phạm pháp luật, ${t.ten}`, ['Văn bản, điều khoản', 'Nội dung', 'Hiệu lực từ'],
          t.canCu.map((c) => [c.vanBan, c.noiDung, c.hieuLuc]))),
        phan('Lưu ý', el('ul', {}, t.luuY.map((l) => el('li', {}, vanBan(l))))))))),
  ];
}

function oSPV() {
  const kq = el('p', { 'aria-live': 'polite' });
  const ve = () => {
    const h = hanSPV(D.mocSPV);
    kq.replaceChildren(...(h
      ? ['Góp vốn ban đầu chậm nhất ', el('strong', {}, dinhDangNgay(h.gopVonJVA)), ' theo JVA (80 ngày), ', el('strong', {}, dinhDangNgay(h.gopVon)),
        ' theo luật (90 ngày). Nếu lập ERC trước IRC: phải có IRC trước ', el('strong', {}, dinhDangNgay(h.irc)), '.']
      : ['Chọn ngày cấp ERC để tính hạn góp vốn 80 ngày theo JVA và 90 ngày theo luật.']));
  };
  ve();
  return el('div', { class: 'spv' },
    el('label', {}, 'Ngày cấp ERC của SPV', el('input', { type: 'date', value: D.mocSPV.ngayCapERC ?? '', onchange: (e) => { sua('SPV', 'ngayCapERC', e.target.value || null); ve(); } })),
    kq);
}

function veJva() {
  return [
    dauPhan('Điểm phải xử lý trong JVA và DA', 'JVA Rev3 và DA đều là dự thảo chưa ký.'),
    el('div', { class: 'ds' }, D.jva.map((m) => theMuc('jva', m, {
      tieuDe: m.vanDe, phu: m.mucDo, chiTiet: [['Vì sao quan trọng', m.lyDo], ['Đề xuất', m.deXuat]],
    }))),
    dauPhan('Vai trò của DECV', D.duAn.tuCachDECV),
    bang('Vai trò của DECV', ['Vai trò', 'Nội dung', 'Căn cứ trong JVA Rev3', 'Giới hạn cần nhớ'],
      D.vaiTroDECV.map((v) => [v.vaiTro, v.noiDung, v.canCu, v.gioiHan])),
  ];
}

function veRuiRo() {
  const nhom = [...new Set(D.ruiRo.map((m) => m.nhom))];
  return [
    dauPhan('Rủi ro tài chính và thủ tục', 'Khả năng và tác động là nhận định, chưa được các bên xác nhận. Số tiền lấy từ dự thảo JVA Rev3 và DA.'),
    ...nhom.flatMap((n) => [
      el('h3', { class: 'nhom' }, n === 'PTA' ? 'Chuyển nhượng (PTA)' : n),
      el('div', { class: 'ds' }, D.ruiRo.filter((m) => m.nhom === n).map((m) => theMuc('ruiRo', m, {
        tieuDe: m.ruiRo, phu: `Khả năng: ${m.khaNang.toLowerCase()}. Tác động: ${m.tacDong.toLowerCase()}.`,
        chiTiet: [['Tình huống', m.tinhHuong], ['Biện pháp', m.bienPhap], ['Căn cứ', m.canCu]], suaThem: [['Người phụ trách', 'phuTrach']],
      }))),
    ]),
  ];
}

function veXacMinh() {
  return [
    dauPhan('Chưa xác minh', 'Không dùng các nội dung này làm kết luận trong hồ sơ nộp cho đến khi có văn bản xác nhận.'),
    el('div', { class: 'ds' }, D.chuaXacMinh.map((m) => theMuc('chuaXacMinh', m, {
      tieuDe: m.noiDung, phu: `Ảnh hưởng: ${m.anhHuong}`, chiTiet: [['Cách xác minh', m.cachXacMinh]],
    }))),
  ];
}

function veQuyetDinh() {
  return [
    dauPhan('Quyết định cần có'),
    el('div', { class: 'ds' }, D.quyetDinh.map((m) => theMuc('quyetDinh', m, {
      tieuDe: m.viec, chiTiet: [['Phương án', m.phuongAn], ['Khuyến nghị', m.khuyenNghi]],
    }))),
    dauPhan('Ai đứng tên, ai ký', 'Đối chiếu tên và chức danh người ký với ERC hiện hành trước mỗi lần nộp.'),
    bang('Người ký', ['Pháp nhân', 'Đứng tên hồ sơ', 'Người ký', 'Không được làm'],
      D.kyHoSo.map((k) => [k.phapNhan, k.dungTen, k.nguoiKy, k.khongDuoc])),
  ];
}

function veNoiDung() {
  const { p, id } = tuyen();
  if (p === 'viec' && id) boLoc = { chu: '', trangThai: '' };
  $('noidung').replaceChildren(...PHAN[p].ve().filter(Boolean));
  if (!id) return;
  const e = document.getElementById(id);
  if (!e) return;
  if (e.tagName === 'DETAILS') { e.open = true; e.firstElementChild.focus({ preventScroll: true }); }
  e.scrollIntoView({ block: p === 'thutuc' ? 'start' : 'center' });
}

function veCuoi() {
  const n = D.duAn.nguon;
  $('cuoi').replaceChildren(el('p', {}, 'Nguồn: ', el('a', { href: n.url, target: '_blank', rel: 'noopener noreferrer' }, n.ten),
    `, ${n.phienBan.toLowerCase()}, ${dinhDangNgay(n.ngay)}. ${n.ghiChu} Căn cứ pháp lý phần lớn đọc qua bản trích, phải đối chiếu bản gốc trước khi viện dẫn vào hồ sơ nộp.`));
}

function veTatCa() { veDau(); veTruc(); veMuc(); veNoiDung(); veCuoi(); veThanhLuu(); }
addEventListener('hashchange', () => { veMuc(); veNoiDung(); });
addEventListener('beforeprint', () => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
veTatCa();
