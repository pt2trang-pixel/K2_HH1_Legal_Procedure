// Kiểm tra data/tracker.json rồi tạo:
//   dist/k2-hh1.html  trang theo dõi, một tệp duy nhất, mở được khi không có mạng
//   README.md         bảng tóm tắt hiện ngay trên trang kho GitHub
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as L from '../src/logic.js';

const goc = new URL('../', import.meta.url);
const doc = (p) => readFileSync(new URL(p, goc), 'utf8');

const data = JSON.parse(doc('data/tracker.json'));
const loi = L.kiemTra(data);
if (loi.length) {
  console.error(`data/tracker.json có ${loi.length} lỗi:\n- ${loi.join('\n- ')}`);
  process.exit(1);
}

const nay = process.env.NGAY || L.homNay();
mkdirSync(new URL('dist/', goc), { recursive: true });
writeFileSync(new URL('dist/k2-hh1.html', goc), taoHtml());
writeFileSync(new URL('README.md', goc), taoReadme());
console.log(`Đã tạo dist/k2-hh1.html và README.md (${fileURLToPath(goc)})`);

function taoHtml() {
  const DAI = {
    latin: 'U+20-7E,U+A0-FF,U+131,U+152-153,U+2C6,U+2DA,U+2DC,U+2013-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+20AC,U+2212',
    vietnamese: 'U+102-103,U+110-111,U+128-129,U+168-169,U+1A0-1A1,U+1AF-1B0,U+300-301,U+303,U+309,U+323,U+1EA0-1EF9,U+20AB',
  };
  const fonts = Object.entries(DAI).flatMap(([bo, dai]) => [400, 600].map((w) => {
    const b64 = readFileSync(new URL(`src/fonts/be-vietnam-pro-${bo}-${w}-normal.woff2`, goc)).toString('base64');
    return `@font-face{font-family:"Be Vietnam Pro";font-weight:${w};font-display:swap;unicode-range:${dai};src:url(data:font/woff2;base64,${b64}) format("woff2")}`;
  })).join('\n');
  // logic.js và app.js được ghép vào một <script type="module">.
  const js = doc('src/logic.js').replace(/^export /gm, '') + doc('src/app.js').replace(/^import .*logic\.js';\n/m, '');
  const thay = {
    '/*FONTS*/': fonts,
    '/*CSS*/': doc('src/style.css'),
    '/*DATA*/': JSON.stringify(data).replaceAll('<', '\\u003c'),
    '/*JS*/': js,
  };
  return doc('src/index.template.html').replace(/\/\*(FONTS|CSS|DATA|JS)\*\//g, (k) => thay[k]);
}

function taoReadme() {
  const o = (s) => String(s ?? '').replaceAll('|', '\\|').replaceAll('\n', ' ');
  const bang = (dau, hang) => [dau, dau.map(() => '---'), ...hang].map((r) => `| ${r.map(o).join(' | ')} |`).join('\n');
  const tt = (m) => L.TRANG_THAI[m.trangThai];
  const NHAN_HAN = { qua_han: '**Quá hạn**', sap_den: '**Trong 14 ngày**', con_han: '', khong_han: '', xong: '' };
  const quaHan = data.hanhDong.filter((m) => L.mucHan(m, nay) === 'qua_han').length;
  const mo = (nhom) => data[nhom].filter((m) => m.trangThai !== 'xong');
  const spv = L.hanSPV(data.mocSPV);
  const { duAn } = data;

  return `<!-- Tệp này do scripts/build.mjs tạo. Sửa data/tracker.json, không sửa tại đây. -->
# ${duAn.ten}: theo dõi pháp lý

> **Tài liệu nội bộ.** Có nội dung từ dự thảo JVA. Giữ kho ở chế độ riêng tư và không bật GitHub Pages.

**Giai đoạn hiện tại:** ${duAn.giaiDoanHienTai} (${duAn.nguonXacNhan})
**Tư cách của DECV:** ${duAn.tuCachDECV}

${duAn.canhBao ? `> **Mâu thuẫn cần xử lý:** ${duAn.canhBao}\n` : ''}
Trang đầy đủ: tải [dist/k2-hh1.html](dist/k2-hh1.html) về máy rồi mở bằng trình duyệt. Cách cập nhật: [HUONG-DAN.md](HUONG-DAN.md).

## Việc cần làm

${quaHan ? `**${quaHan} việc quá hạn.**` : 'Không có việc quá hạn.'} Hạn là mốc đề xuất, không phải hạn luật định.

${bang(['Mã', 'Việc', 'Phụ trách', 'Hạn', 'Trạng thái', 'Lưu ý'], data.hanhDong.map((m) => [m.id, m.viec, m.phuTrach, L.dinhDangNgay(m.han), tt(m), NHAN_HAN[L.mucHan(m, nay)]]))}

## Mốc luật sắp có hiệu lực

${bang(['Ngày', 'Văn bản', 'Ảnh hưởng với K2-HH1'], data.mocLuat.map((m) => [L.dinhDangNgay(m.ngay), m.trongYeu ? `**${m.ten}**` : m.ten, m.anhHuong]))}

## Hiện trạng đất

${data.nguonHienTrang}

${bang(['Nội dung', 'Tình trạng', 'Số liệu'], data.hienTrang.map((h) => [h.noiDung, h.tinhTrang, h.soLieu]))}

## Giai đoạn theo JVA và DA

${bang(['Giai đoạn', 'Chủ trì', 'Kết quả cần có', 'Mốc đề xuất', 'Việc đã xong'], data.giaiDoan.map((g) => [`${g.so}. ${g.ten}`, g.chuTri, g.cong, g.mocDeXuat, `${g.viec.length - L.chuaXong(g.viec)}/${g.viec.length}`]))}

${spv ? `Hạn góp vốn ban đầu của SPV: ${L.dinhDangNgay(spv.gopVonJVA)} theo JVA, ${L.dinhDangNgay(spv.gopVon)} theo luật.` : 'SPV chưa có ngày cấp ERC, nên chưa tính hạn góp vốn.'}

## Thủ tục với cơ quan nhà nước

Thời hạn chỉ tính từ khi hồ sơ hợp lệ. Hồ sơ cần nộp và lưu ý của từng thủ tục xem ở trang đầy đủ.

${data.thuTuc.map((t) => `<details><summary>${t.id}: ${t.ten} (${t.thoiHan})</summary>

${bang(['Bước', 'Bên thực hiện', 'Cơ quan', 'Thời hạn', 'Căn cứ'], t.buoc.map((b, i) => [`${i + 1}. ${b.viec}`, b.ben, b.coQuan, b.thoiHan, b.canCu]))}

</details>`).join('\n')}

## Điểm JVA và DA chưa xử lý (${mo('jva').length})

${bang(['Mã', 'Vấn đề', 'Đề xuất', 'Mức độ', 'Trạng thái'], mo('jva').map((m) => [m.id, m.vanDe, m.deXuat, m.mucDo, tt(m)]))}

## Rủi ro chưa xử lý (${mo('ruiRo').length})

${bang(['Mã', 'Nhóm', 'Rủi ro', 'Khả năng', 'Tác động', 'Phụ trách'], mo('ruiRo').map((m) => [m.id, m.nhom, m.ruiRo, m.khaNang, m.tacDong, m.phuTrach]))}

## Chưa xác minh (${mo('chuaXacMinh').length})

${bang(['Mã', 'Nội dung', 'Cách xác minh', 'Trạng thái'], mo('chuaXacMinh').map((m) => [m.id, m.noiDung, m.cachXacMinh, tt(m)]))}

Nguồn: [${duAn.nguon.ten}](${duAn.nguon.url}), ${duAn.nguon.phienBan.toLowerCase()}, ${L.dinhDangNgay(duAn.nguon.ngay)}. ${duAn.nguon.ghiChu} Căn cứ pháp lý phần lớn đọc qua bản trích, phải đối chiếu bản gốc trước khi viện dẫn.
`;
}
