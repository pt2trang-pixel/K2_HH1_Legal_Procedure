// Quy tắc tính hạn và kiểm tra dữ liệu. Dùng chung cho trang web và scripts/build.mjs.

export const TRANG_THAI = {
  chua_cap_nhat: 'Chưa cập nhật',
  chua_bat_dau: 'Chưa bắt đầu',
  dang_lam: 'Đang làm',
  cho_ben_ngoai: 'Chờ bên ngoài',
  vuong: 'Vướng',
  xong: 'Xong',
};

// Trường phải có nội dung thì một mục mới được ghi là "Xong".
export const TRUONG_KET_QUA = {
  hanhDong: 'bangChung',
  viec: 'bangChung',
  quyetDinh: 'ketQua',
  jva: 'ghiChu',
  ruiRo: 'ghiChu',
  chuaXacMinh: 'ghiChu',
};

export const NHAN_TRUONG = {
  bangChung: 'Bằng chứng hoàn thành',
  ketQua: 'Kết quả quyết định',
  ghiChu: 'Ghi chú',
};

const MS_NGAY = 86400000;

/** Ngày hôm nay theo giờ Việt Nam (GMT+7), dạng YYYY-MM-DD. */
export function homNay(now = new Date()) {
  return new Date(now.getTime() + 7 * 3600000).toISOString().slice(0, 10);
}

export function ngayHopLe(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Số ngày từ a đến b. Âm nghĩa là b đã qua. */
export function soNgay(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / MS_NGAY);
}

export function congNgay(s, n) {
  return new Date(Date.parse(`${s}T00:00:00Z`) + n * MS_NGAY).toISOString().slice(0, 10);
}

/** Cộng tháng, lùi về ngày cuối tháng khi tháng đích không có ngày tương ứng. */
export function congThang(s, n) {
  const [y, m, d] = s.split('-').map(Number);
  const cuoiThang = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, cuoiThang))).toISOString().slice(0, 10);
}

export function dinhDangNgay(s) {
  return s ? s.split('-').reverse().join('/') : '';
}

/** 'xong' | 'qua_han' | 'sap_den' (trong 14 ngày) | 'con_han' | 'khong_han' */
export function mucHan(muc, nay) {
  if (muc.trangThai === 'xong') return 'xong';
  if (!muc.han) return 'khong_han';
  const n = soNgay(nay, muc.han);
  if (n < 0) return 'qua_han';
  return n <= 14 ? 'sap_den' : 'con_han';
}

export function moTaHan(muc, nay) {
  if (!muc.han) return '';
  const n = soNgay(nay, muc.han);
  if (n < 0) return `quá hạn ${-n} ngày`;
  return n === 0 ? 'đến hạn hôm nay' : `còn ${n} ngày`;
}

/**
 * Hạn tính từ ngày cấp ERC: 80 ngày theo JVA Rev3, 90 ngày theo Điều 113 Luật 59/2020/QH14,
 * và 12 tháng để có IRC theo Điều 72.4 NĐ 96/2026/NĐ-CP (chỉ khi lập ERC trước IRC).
 */
export function hanSPV(mocSPV) {
  const d = mocSPV?.ngayCapERC;
  if (!d) return null;
  return { gopVonJVA: congNgay(d, 80), gopVon: congNgay(d, 90), irc: congThang(d, 12) };
}

/** Duyệt mọi mục có trạng thái, kèm tên nhóm. */
export function* moiMuc(data) {
  for (const m of data.hanhDong) yield ['hanhDong', m];
  for (const g of data.giaiDoan) for (const m of g.viec) yield ['viec', m];
  for (const nhom of ['quyetDinh', 'jva', 'ruiRo', 'chuaXacMinh']) {
    for (const m of data[nhom]) yield [nhom, m];
  }
}

export function chuaXong(ds) {
  return ds.filter((m) => m.trangThai !== 'xong').length;
}

/** Trả về danh sách lỗi. Mảng rỗng nghĩa là dữ liệu dùng được. */
export function kiemTra(data) {
  const loi = [];
  for (const k of ['hanhDong', 'giaiDoan', 'quyetDinh', 'jva', 'ruiRo', 'chuaXacMinh', 'mocLuat', 'kyHoSo', 'vaiTroDECV', 'hienTrang', 'thuTuc']) {
    if (!Array.isArray(data?.[k])) loi.push(`Thiếu danh sách "${k}"`);
  }
  if (!data?.duAn) loi.push('Thiếu "duAn"');
  if (loi.length) return loi;

  const daGap = new Set();
  for (const [nhom, m] of moiMuc(data)) {
    const ten = m.id || `(một mục trong ${nhom} thiếu id)`;
    if (!m.id) loi.push(`${ten}`);
    else if (daGap.has(m.id)) loi.push(`${ten}: trùng mã`);
    daGap.add(m.id);
    if (!Object.hasOwn(TRANG_THAI, m.trangThai)) loi.push(`${ten}: trạng thái "${m.trangThai}" không hợp lệ`);
    if (m.han && !ngayHopLe(m.han)) loi.push(`${ten}: hạn "${m.han}" phải có dạng YYYY-MM-DD`);
    const truong = TRUONG_KET_QUA[nhom];
    if (m.trangThai === 'xong' && !m[truong]?.trim()) {
      loi.push(`${ten}: ghi "Xong" thì phải điền "${NHAN_TRUONG[truong]}"`);
    }
  }
  for (const g of data.giaiDoan) {
    if (g.han && !ngayHopLe(g.han)) loi.push(`Giai đoạn ${g.so}: hạn "${g.han}" phải có dạng YYYY-MM-DD`);
  }
  for (const m of data.mocLuat) {
    if (!ngayHopLe(m.ngay)) loi.push(`Mốc luật "${m.tenNgan}": ngày "${m.ngay}" không hợp lệ`);
  }
  for (const t of data.thuTuc) {
    for (const k of ['tomTat', 'buoc', 'hoSo', 'canCu', 'luuY']) {
      if (!t[k]?.length) loi.push(`Thủ tục ${t.id}: thiếu "${k}"`);
    }
    (t.buoc ?? []).forEach((b, i) => {
      for (const k of ['viec', 'ben', 'coQuan', 'thoiHan', 'canCu']) {
        if (!b[k]?.trim()) loi.push(`Thủ tục ${t.id}, bước ${i + 1}: thiếu "${k}"`);
      }
    });
  }
  const maThuTuc = new Set(data.thuTuc.map((t) => t.id));
  for (const g of data.giaiDoan) {
    for (const v of g.viec) {
      for (const id of v.thuTuc ?? []) if (!maThuTuc.has(id)) loi.push(`${v.id}: không có thủ tục "${id}"`);
    }
  }
  const erc = data.mocSPV?.ngayCapERC;
  if (erc && !ngayHopLe(erc)) loi.push(`mocSPV.ngayCapERC "${erc}" phải có dạng YYYY-MM-DD`);
  return loi;
}
