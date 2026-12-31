/* ============================================================
 * THANH MENU TRÊN CÙNG — dùng chung cho trang chủ (khung Văn phòng) và 8 trang riêng (bản 3.64.1, vé 06 — DAC-TA 0.21)
 * ============================================================
 * Dương 06/11/2026: "dù chọn cái nào cũng giữ nguyên thanh trên cùng" → cách A: MỘT bảng menu `VP_MENU` cho cả hệ.
 *   - Trang chủ: thanh có sẵn trong trangchu.html; vanphong.js gọi vpVeThanh_() mỗi lần đổi mục.
 *   - Trang riêng (danh sách gọi, phân công, quân số, dữ liệu tuyển, nhập bù, giờ làm, hồ sơ scan, biểu đồ): chưa có #vp_thanh →
 *     tệp này chèn thanh lên đầu <body>, tô việc đang mở; việc nằm trong khung (🏢 Công ty) trỏ trangchu.html#…
 *     Thanh ở trang riêng KHÔNG dính đỉnh (các trang có phần dính riêng) — vanphong.css. Điện thoại: "◀ Trang chủ" + 👤 (DAC-TA 0.18).
 *   - Thiếu tệp này → trang riêng y như cũ (nút "🏠 Về Trang chủ" của trang còn nguyên, chỉ bị ẩn khi có thanh).
 * Nạp SAU goi-may-chu.js (và goi-dau.js nếu trang có — để biết quyền), TRƯỚC khối mã của trang. Kiểu ở vanphong.css.
 * KHÔNG gắn ở trang cổng nhà máy (index.html, doncong.html) và trang hệ công–lương.
 * 3.66.1: chuông 🔔 có số đỏ (tin chưa đọc) ở góc phải, ngay trước nút 👤 — vpVeChuong_().
 * 3.66.2: thanh menu bỏ nhóm 🔔 Thông báo (vào hộp bằng chuông) — cờ `thanh: false` trong VP_MENU.
 */

// MỘT bảng dựng cả thanh menu lẫn ô việc ở trang chủ của khách. `ghi` là HTML viết sẵn ở đây, không có dữ liệu người dùng.
// `can`: '' = ai cũng thấy · 'van_hanh' = phòng Vận hành (+ quản trị) · 'nguoi_don' = phòng Vận hành, KHÔNG quản trị (3.69) ·
//        'phan_cong' = trưởng nhóm / quản trị phòng Vận hành ·
//        'du_lieu_tuyen' = Vận hành đã được khai tên tuyển (cờ xem_du_lieu_tuyen) · 'quan_tri' = chỉ quản trị (3.65).
//        Đầu mục không còn việc nào thì không hiện.
// `cu`: việc có trang riêng (mở trang đó); không có `cu` = mục nằm trong khung trang chủ.
// `cn` / `muc` / `chi_muc` / `trung`: mã chức năng và mức của mục (ADR 0013), để trang biết mục nào đã mở — chưa dùng tới.
// Khối dưới đây DO MÁY SINH: sửa ở nguon/so-chuc-nang.json rồi chạy `node cong-cu/ghep.mjs`. Đừng sửa tay, đừng xoá hai dấu.
/* SO-CHUC-NANG: BẮT ĐẦU, máy sinh */
var VP_MENU = [
  {"id":"cong_ty","ten":"Công ty","bt":"🏢","ghi":"Ai cũng xem được, không cần đăng nhập.","viec":[
    {"id":"thong_tin_cong_ty","ten":"Thông tin công ty","bt":"🏷️","mt":"Tên, mã số thuế, địa chỉ, điện thoại"},
    {"id":"nha_may_dang_tuyen","ten":"Nhà máy đang tuyển","bt":"🏭","mt":"Nơi đang nhận người"},
    {"id":"thong_bao","ten":"Thông báo chung","bt":"📢","mt":"Tin mới cho mọi người"}]},
  {"id":"hop_tb","ten":"Thông báo","bt":"🔔","thanh":false,"ghi":"Tin của công ty, của phòng và việc đang chờ bạn. Cần đăng nhập.","viec":[
    {"id":"hop_thong_bao","ten":"Thông báo của tôi","bt":"🔔","mt":"Tin gửi cho bạn · việc cần làm hôm nay","cu":"trungtam.html","can":"dang_nhap"}]},
  {"id":"van_hanh","ten":"Vận hành","bt":"🛠️","ghi":"Không cần đăng nhập. Đăng ký = ghi người <b>sẽ</b> đến nhà máy (chụp thẻ là tự điền). Quét thẻ đón = ở cổng nhà máy, đánh dấu người <b>đã</b> đến.","viec":[
    {"id":"dang_ky","ten":"Đăng ký lao động","bt":"📝","mt":"Ghi người sẽ đến nhà máy","cu":"index.html"},
    {"id":"quet_the_don","ten":"Quét thẻ đón","bt":"📷","mt":"Đánh dấu người đã đến","cu":"doncong.html","cn":["don"]},
    {"id":"danh_sach_goi","ten":"Danh sách gọi","bt":"📞","mt":"Gọi lao động · báo vào làm · lấy dữ liệu","cu":"danhsach.html","can":"van_hanh","cn":["goi_don"]},
    {"id":"phan_hoi_cn","ten":"Phản hồi công nhân","bt":"💬","mt":"Công nhân báo sai bảng công, lương · trả lời","cu":"noibo.html#phan-hoi","can":"nguoi_don","cn":["phu_trach_luong","thac_mac_doi","bang_cong","nhap_cong","luong_lam"]},
    {"id":"phan_cong_don","ten":"Phân công đón","bt":"👥","mt":"Ai phụ trách nhà máy nào","cu":"phancong.html","can":"phan_cong","cn":["phan_cong"]},
    {"id":"doi_cua_toi","ten":"Đội của tôi","bt":"📇","mt":"Thêm người vào đội · đặt lại mật khẩu · khoá","can":"truong_nhom","muc":"doi","cn":["tai_khoan"]},
    {"id":"ctv_cua_toi","ten":"Cộng tác viên của tôi","bt":"🤝","mt":"Thêm CTV · đặt lại mật khẩu · khoá","can":"nv_van_hanh","chi_muc":"minh","cn":["tai_khoan"]},
    {"id":"bao_quan_so","ten":"Báo quân số","bt":"📊","mt":"Số người đi làm từng công ty","cu":"quanso.html","can":"van_hanh","cn":["quan_so"]},
    {"id":"du_lieu_tuyen","ten":"Người tôi tuyển","bt":"📁","mt":"Người mình đã tuyển · đăng ký lại","cu":"dulieutuyen.html","can":"xem_tuyen","cn":["nguoi_tuyen"]},
    {"id":"nhap_bu","ten":"Nhập bù","bt":"➕","mt":"Người đã đi làm mà chưa đăng ký","cu":"nhapbu.html","can":"du_lieu_tuyen","cn":["nguoi_tuyen_ghi"]},
    {"id":"gio_lam","ten":"Giờ làm người tôi tuyển","bt":"⏱","mt":"Giờ từng tháng theo file kế toán","cu":"giotien.html","can":"xem_tuyen","cn":["nguoi_tuyen"]},
    {"id":"ho_so_scan","ten":"Hồ sơ scan","bt":"🗂️","mt":"Bản scan căn cước tự xếp thư mục (máy tính)","cu":"hososcan.html","can":"van_hanh","cn":["ho_so_scan"]}]},
  {"id":"ke_toan","ten":"Kế toán","bt":"💰","ghi":"Chỉ dành cho kế toán: bảng giá, file giờ. Ai được cấp mật khẩu công–lương riêng thì vào ở đây. Còn lại đăng nhập ở trên.","viec":[
    {"id":"cong_luong","ten":"Hệ công–lương","bt":"📒","mt":"Bảng công · lương · chuyển lương","cu":"noibo.html","cn":["bang_cong","nhap_cong","luong_xem","luong_lam","luong_quan_tri","chuyen_luong","phu_trach_luong"]}]},
  {"id":"bao_cao","ten":"Báo cáo","bt":"📈","ghi":"Số liệu tuyển dụng — trưởng nhóm và quản trị.","viec":[
    {"id":"tong_hop_quan_so","ten":"Tổng hợp quân số","bt":"📊","mt":"Nơi nào chưa báo, số mới nhất bao nhiêu","cu":"quanso.html#tong-hop","can":"phan_cong","muc":"doi","cn":["quan_so"]},
    {"id":"bieu_do","ten":"Biểu đồ tuyển dụng","bt":"📈","mt":"Biến động tuyển dụng · quân số · nhân viên","cu":"bieudo.html","can":"phan_cong","cn":["bieu_do"]},
    {"id":"nguoi_toi_tuyen","ten":"Người tôi tuyển","bt":"👥","mt":"Người mình đã tuyển · đăng ký lại · báo nghỉ","cu":"dulieutuyen.html","can":"phan_cong","trung":true,"cn":["nguoi_tuyen"]}]},
  {"id":"quan_tri","ten":"Quản trị","bt":"⚙️","ghi":"Bảng nhà máy: bật / tắt tuyển, người đón — quản trị và trưởng nhóm (nhà máy đội mình). Thêm nhà máy, tài khoản: chỉ quản trị.","viec":[
    {"id":"quan_ly_nha_may","ten":"Nhà máy","bt":"🏭","mt":"Bật / tắt tuyển · người đón · thêm, sửa nhà máy","can":"quan_ly_nm","cn":["bang_nha_may"]},
    {"id":"tai_khoan_quyen","ten":"Tài khoản & quyền","bt":"🛡️","mt":"Thêm · sửa · khoá tài khoản · đặt lại mật khẩu","can":"quan_tri","cn":["quyen"]},
    {"id":"ai_duoc_gi","ten":"Ai được làm gì","bt":"🎛️","mt":"Bộ phận có những việc gì · bật, tắt việc từng bộ phận","can":"quan_tri","cn":["quyen"]},
    {"id":"noi_cong_luong","ten":"Nối tài khoản công–lương","bt":"🔗","mt":"Chuyển từng người sang dùng tài khoản chung","can":"quan_tri","cn":["quyen"]},
    {"id":"sua_tinh_trang","ten":"Sửa tình trạng đi làm","bt":"🩹","mt":"Ghi đã nghỉ · cho đi làm lại","cu":"tinhtranglam.html","can":"quan_tri","cn":["sua_tinh_trang"]},
    {"id":"suc_khoe_he","ten":"Sức khoẻ hệ","bt":"🩺","mt":"Còn việc gì cần làm để hệ chạy đủ","can":"quan_ly_nm","cn":["suc_khoe"]},
    {"id":"sua_thong_tin","ten":"Thông tin công ty","bt":"🏷️","mt":"Tên, địa chỉ, số gọi hiện trên trang","can":"quan_tri","cn":["cai_dat"]},
    {"id":"ban_tin","ten":"Bản tin và giờ gửi","bt":"⏰","mt":"Bật, tắt, đổi giờ tin gửi vào nhóm","can":"quan_tri","cn":["cai_dat"]},
    {"id":"khoa_bot","ten":"Khoá Zalo, Telegram","bt":"🔑","mt":"Thay khoá bot khi cần","can":"quan_tri","cn":["khoa_bot"]},
    {"id":"lich_su_sua","ten":"Lịch sử sửa","bt":"🕘","mt":"Ai đổi gì · hoàn tác","can":"quan_tri","cn":["cai_dat"]}]}
];
var VP_CHUC_NANG = {
  don: {"ten":"Quét thẻ đón","bo_phan":"Tuyển dụng","muc":["tat_ca"]},
  goi_don: {"ten":"Danh sách gọi","bo_phan":"Tuyển dụng","muc":["nha_may","doi","tat_ca"]},
  quan_so: {"ten":"Báo quân số","bo_phan":"Tuyển dụng","muc":["nha_may","doi","tat_ca"]},
  ho_so_scan: {"ten":"Hồ sơ scan","bo_phan":"Tuyển dụng","muc":["nha_may","doi","tat_ca"]},
  nguoi_tuyen: {"ten":"Người tôi tuyển, giờ làm (xem)","bo_phan":"Tuyển dụng","muc":["minh"]},
  nguoi_tuyen_ghi: {"ten":"Báo đi làm, báo nghỉ, nhập bù","bo_phan":"Tuyển dụng","muc":["minh"]},
  phan_cong: {"ten":"Phân công đón","bo_phan":"Tuyển dụng","muc":["doi","tat_ca"],"truong":true},
  bang_nha_may: {"ten":"Bật, tắt tuyển và đổi người đón","bo_phan":"Tuyển dụng","muc":["doi","tat_ca"],"truong":true},
  bieu_do: {"ten":"Biểu đồ tuyển dụng","bo_phan":"Tuyển dụng","muc":["doi","tat_ca"],"truong":true},
  suc_khoe: {"ten":"Sức khoẻ hệ","bo_phan":"Tuyển dụng","muc":["doi"],"truong":true},
  tai_khoan: {"ten":"Thêm người, đặt lại mật khẩu","bo_phan":"Tuyển dụng","muc":["minh","doi"]},
  khai_nha_may: {"ten":"Thêm, sửa nhà máy","bo_phan":"Quản trị","muc":[],"qt":true},
  chi_tieu: {"ten":"Đặt chỉ tiêu tuyển","bo_phan":"Quản trị","muc":[],"qt":true},
  sua_tinh_trang: {"ten":"Sửa tình trạng đi làm","bo_phan":"Quản trị","muc":[],"qt":true},
  cai_dat: {"ten":"Thông tin công ty, giờ gửi, lịch sử sửa","bo_phan":"Quản trị","muc":[],"qt":true},
  khoa_bot: {"ten":"Khoá Zalo, Telegram","bo_phan":"Quản trị","muc":[],"qt":true},
  quyen: {"ten":"Ai được làm gì","bo_phan":"Quản trị","muc":[],"qt":true},
  tb_dang: {"ten":"Đăng thông báo","bo_phan":"Hành chính","muc":["doi","tat_ca"]},
  tb_khan: {"ten":"Gắn dấu Khẩn","bo_phan":"Hành chính","muc":["tat_ca"],"truong":true},
  tb_sua: {"ten":"Sửa, thu hồi thông báo","bo_phan":"Hành chính","muc":["tat_ca"],"truong":true},
  bang_cong: {"ten":"Bảng công","bo_phan":"Hành chính","muc":["nha_may","tat_ca"],"luong":true},
  nhap_cong: {"ten":"Nhập công","bo_phan":"Hành chính","muc":["nha_may","tat_ca"],"luong":true},
  luong_xem: {"ten":"Xem lương","bo_phan":"Kế toán","muc":["nha_may","tat_ca"],"luong":true},
  luong_lam: {"ten":"Làm lương, gửi lương","bo_phan":"Kế toán","muc":["nha_may","tat_ca"],"luong":true},
  chuyen_luong: {"ten":"Chuyển lương","bo_phan":"Kế toán","muc":["nha_may","tat_ca"],"luong":true},
  phu_trach_luong: {"ten":"Lương tuần, thắc mắc của nhà máy","bo_phan":"Tuyển dụng","muc":["nha_may"],"luong":true},
  thac_mac_doi: {"ten":"Thắc mắc về người phụ trách","bo_phan":"Tuyển dụng","muc":["nha_may"],"luong":true},
  luong_quan_tri: {"ten":"Quản trị được xem mọi lương","bo_phan":"Quản trị","muc":["tat_ca"],"luong":true,"qt":true}
};

var VP_BO_PHAN = {
  tuyen_dung: {"ten":"Tuyển dụng","quyen":["don","goi_don","quan_so","ho_so_scan","nguoi_tuyen","nguoi_tuyen_ghi","tai_khoan"],"quyen_truong":["goi_don","quan_so","ho_so_scan","phan_cong","bang_nha_may","bieu_do","suc_khoe","tai_khoan"]},
  cong_tac_vien: {"ten":"Cộng tác viên","quyen":["don","nguoi_tuyen"],"quyen_truong":[]},
  hanh_chinh: {"ten":"Hành chính","quyen":["bang_cong","tb_dang"],"quyen_truong":["tb_khan","tb_sua"]},
  nhan_su: {"ten":"Nhân sự","quyen":["quan_so","ho_so_scan"],"quyen_truong":["tb_dang","tb_khan"]},
  ke_toan: {"ten":"Kế toán","quyen":["luong_lam"],"quyen_truong":["tb_dang","tb_khan"]},
  marketing: {"ten":"Marketing","quyen":[],"quyen_truong":["tb_dang","tb_khan"]}
};
/* SO-CHUC-NANG: HẾT */
var VP_KHOA_VE = 'phien_ds_v3';   // CHUNG vé với trang chủ + các trang có đăng nhập

var vpMoDm = '';                  // đầu mục đang thả xuống ('' = không)
var vpMenuDaVe = null;            // HTML menu lần trước — giống thì không vẽ lại (menu đang mở không bị đóng)

function vpEl_(id) { return document.getElementById(id); }
function vpThoat_(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function vpCoVe_() { try { return !!localStorage.getItem(VP_KHOA_VE); } catch (e) { return false; } }
function vpLop_(el, lop, bat) { el.classList[bat ? 'add' : 'remove'](lop); }
function vpTimViec_(id) {
  for (var i = 0; i < VP_MENU.length; i++) {
    for (var j = 0; j < VP_MENU[i].viec.length; j++) if (VP_MENU[i].viec[j].id === id) return { dm: VP_MENU[i], v: VP_MENU[i].viec[j] };
  }
  return null;
}

/** Tài khoản đang đăng nhập: gói đầu của vé này (goi-dau.js), chưa có gói thì tài khoản mã cũ trang chủ vừa nhận lúc đăng nhập
 *  (tkTam). null = chưa biết quyền (máy chủ chưa trả lời, hoặc trang không nạp goi-dau.js). */
function vpTK_() {
  try {
    var v = typeof layGoi_ === 'function' ? layGoi_(localStorage.getItem(VP_KHOA_VE) || '') : null;
    if (v && v.goi && v.goi.tai_khoan) return { tk: v.goi.tai_khoan, xemDlt: v.goi.xem_du_lieu_tuyen };
  } catch (e) {}
  return { tk: (typeof tkTam !== 'undefined' && tkTam) || null, xemDlt: undefined };
}
/* ---------- Phiếu P5 — mục mở / 🔒 (ADR 0013 mục 5, 7) ----------
 * Máy chủ KHÔNG gửi `quyen` → vpQuyen_() = null và mọi thứ chạy y như trước. Có `quyen` thì chỉ tin `quyen`, không xét phòng, chức vụ.
 * Đây chỉ là bày cho gọn: máy chủ vẫn xét quyền lại ở mỗi lượt bấm. */
var VP_BAC_QUYEN = ['minh', 'nha_may', 'doi', 'tat_ca'];
var VP_CHU_TRANG_THAI = { khoa: 'Chưa mở', rieng: '⏳ Đăng nhập riêng', cho: 'Đang kiểm…', can_dn: 'Cần đăng nhập' };

function vpGoiVe_() {
  try {
    var ve = localStorage.getItem(VP_KHOA_VE) || '';
    if (!ve) return null;
    var v = typeof layGoi_ === 'function' ? layGoi_(ve) : JSON.parse(localStorage.getItem('goi_dau_v1') || 'null');
    return v && v.phien === ve && v.goi ? v.goi : null;
  } catch (e) { return null; }
}
/** null = cách cũ · { q: quyen } · { q: null } = máy chủ có gửi quyền nhưng chưa có gói cho vé này. `khuon` khác 1 → cách cũ. */
function vpQuyen_() {
  var g = vpGoiVe_();
  if (g) return g.quyen && g.quyen.khuon === 1 ? { q: g.quyen } : null;
  try { return localStorage.getItem('vp_quyen_moi_v1') ? { q: null } : null; } catch (e) { return null; }
}
/**
 * Một mục menu đang ở trạng thái nào: 'mo' | 'khoa' | 'rieng' | 'cho' | 'can_dn', hoặc '' = không vẽ.
 * Mục không có `can` (Quét thẻ đón, Công–lương) có cửa riêng: chưa đăng nhập / chưa biết quyền thì vẫn vào thẳng.
 */
function vpTrangThai_(v, coVe, qy) {
  if (v.trung) return '';
  var cn = v.cn || [];
  if (!cn.length) return 'mo';
  if (coVe === undefined) coVe = vpCoVe_();
  if (qy === undefined) qy = vpQuyen_();
  if (!coVe) return v.chi_muc ? '' : (v.can ? 'can_dn' : 'mo');
  var q = qy && qy.q;
  if (!q) return v.chi_muc ? '' : (v.can ? 'cho' : 'mo');
  var mo = q.mo || {}, rieng = q.rieng || [], can = VP_BAC_QUYEN.indexOf(v.muc || 'minh');
  var co = function (ma) { return Object.prototype.hasOwnProperty.call(mo, ma); };
  if (v.chi_muc && !(co(cn[0]) && mo[cn[0]] === v.chi_muc)) return '';
  if (cn.some(function (ma) { return co(ma) && VP_BAC_QUYEN.indexOf(mo[ma]) >= can; })) return 'mo';
  if (cn.every(function (ma) { return rieng.indexOf(ma) >= 0; })) return 'rieng';
  return 'khoa';
}
/** Tên mục khi bày đủ: "Thông tin công ty" của quản trị trùng tên mục ai cũng xem → nói rõ là Sửa. */
function vpTenMuc_(v) { return v.id === 'sua_thong_tin' && vpQuyen_() ? 'Sửa thông tin công ty' : v.ten; }
function vpThang_(id) { return id.replace(/_/g, '-'); }
function vpBoPhanMuc_(dm, v) {
  if (v.id === 'cong_luong') return dm.ten;
  var c = VP_CHUC_NANG[(v.cn || [])[0]];
  return c ? c.bo_phan : dm.ten;
}

/** Việc này có hiện cho người đang xem không. Chưa biết quyền → hiện (trang tự kiểm), như trang chủ cũ.
 *  Máy chủ cũ không gửi `phong` → coi là Vận hành; phòng gõ lạ ('') → chỉ việc công khai. */
function vpThayViec_(v, coVe, q) {
  var qy = vpQuyen_();
  if (qy) { var st = vpTrangThai_(v, coVe, qy); return st === 'mo' || st === 'rieng'; }
  if (!v.can) return true;
  if (!coVe) return false;
  var tk = q.tk;
  // 3.66 — hộp thông báo: mọi phòng của công ty. KHÔNG hiện cho đối tác (hộp chưa nhận tài khoản không có CCCD) và phòng gõ lạ
  // (chỉ thấy mục công khai, như luật 3.64). Chưa biết quyền → hiện, trang hộp tự kiểm.
  if (v.can === 'dang_nhap') return !tk || (tk.phong !== 'doi_tac' && tk.phong !== '');
  if (v.can === 'quan_tri') return !!(tk && tk.la_quan_tri);   // 3.65 — chưa rõ quyền thì CHƯA hiện (như ô Kế toán của trang chủ)
  // 3.75 — 🏭 Nhà máy (bảng điều khiển): quản trị + trưởng nhóm; chưa rõ quyền thì CHƯA hiện (như quản trị)
  if (v.can === 'quan_ly_nm') return !!(tk && (tk.la_quan_tri || tk.phan_cong_duoc));
  // 3.68 — chưa rõ quyền thì chưa hiện (như quản trị)
  var vhTK = !!tk && !tk.la_quan_tri && (tk.phong === undefined || tk.phong === 'van_hanh');
  if (v.can === 'truong_nhom') return vhTK && !!tk.la_truong_nhom;
  if (v.can === 'nv_van_hanh') return vhTK && !tk.la_truong_nhom;
  if (v.can === 'nguoi_don') return vhTK;                       // 3.69 — người đón + trưởng nhóm Vận hành, không quản trị
  if (!tk) return true;
  var vanHanh = !!tk.la_quan_tri || tk.phong === undefined || tk.phong === 'van_hanh';
  if (v.can === 'xem_tuyen' && tk.phong === 'doi_tac') return q.xemDlt !== false;   // 3.68 — cộng tác viên chỉ xem
  if (!vanHanh) return false;
  if (v.can === 'phan_cong') return !!tk.phan_cong_duoc;
  if (v.can === 'du_lieu_tuyen' || v.can === 'xem_tuyen') return q.xemDlt !== false;
  return v.can === 'van_hanh';
}
/* ---------- 3.66 — con số của ô 🔔 Thông báo của tôi: hỏi THẲNG máy chủ hộp thông báo (cú tb_dem), không qua máy chủ tuyển dụng ----------
 * Địa chỉ ở tệp trungtam-cau-hinh.js (biến URL_TRUNG_TAM, của hệ thông báo). Thiếu tệp / chưa khai / hộp lỗi / hết phiên → ô vẫn bấm
 * được, chỉ KHÔNG có số (trang hộp sẽ nói rõ khi mở). Số nhớ 2 phút trong máy theo vé, để mở lại trang chủ không hỏi lại. */
var VP_NHO_DEM_TB = 'vp_dem_tb_v1', VP_TUOI_DEM_TB = 2 * 60000;
var VP_CHO_LOI_TB = 60000;        // 3.66.1: hỏi hỏng thì 1 phút sau mới hỏi lại — thanh vẽ lại sau mỗi lần đổi mục / mỗi cú bấm
var vpDemTB = null;               // { gap, hom_nay, chua_doc }; null = chưa có số
var vpDemTBVe = '';               // dấu của vé mà vpDemTB thuộc về — đổi người ngay trên trang thì số cũ không còn dùng
var vpDangDemTB = false;
var vpChoDemTB = [];              // 3.66.1: các nơi chờ số của CÙNG một lượt hỏi (ô 🔔 trang chủ + chuông góc phải)
var vpLoiDemTBLuc = 0;            // lúc hỏi hỏng gần nhất
function vpDauVe_() { var s = '', h = 5381; try { s = localStorage.getItem(VP_KHOA_VE) || ''; } catch (e) {} for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36) + '.' + s.length; }
/** Số của ĐÚNG người đang đăng nhập; null khi chưa có. */
function vpDemCuaVe_() { return vpDemTB && vpDemTBVe === vpDauVe_() ? vpDemTB : null; }

/* ---------- Tên công ty + tên màn ở thanh trên (K2) ---------- */
// Chữ hiện nay làm mặc định, chỉ để ở MỘT chỗ. Đổi chữ trên thanh phải có anh đồng ý.
var VP_TEN_CTY_MAC_DINH = { ten: 'Cung ứng lao động Minh Đức', tat: 'MĐ' };
var VP_KHOA_TEN_CTY = 'vp_ten_cty_v1';
/** {ten, tat} theo thứ tự: gói đầu `ten_cong_ty` → bản nhớ `vp_ten_cty_v1` → chữ mặc định hiện nay. */
function vpTenCty_() {
  var tim = null;
  try {
    if (typeof layGoi_ === 'function') {
      var ve = localStorage.getItem(VP_KHOA_VE) || '';
      var v = layGoi_(ve);
      var x = v && v.goi && v.goi.ten_cong_ty;
      if (x && typeof x === 'object' && x.ten) tim = x;
    }
  } catch (e) {}
  if (!tim) {
    try {
      var nho = JSON.parse(localStorage.getItem(VP_KHOA_TEN_CTY) || 'null');
      if (nho && typeof nho === 'object' && nho.ten) tim = nho;
    } catch (e) {}
  }
  if (!tim) return { ten: VP_TEN_CTY_MAC_DINH.ten, tat: VP_TEN_CTY_MAC_DINH.tat };
  return { ten: String(tim.ten), tat: String(tim.tat || VP_TEN_CTY_MAC_DINH.tat) };
}
function vpTenMan_() {
  if (vpMuc === 'trang_chu') return 'Trang chủ';
  if (vpMuc === 'dang_nhap') return 'Đăng nhập';
  if (vpMuc === 'tai_khoan') return 'Tài khoản';
  if (vpMuc === 'bao_cao') return 'Báo cáo';
  if (vpMuc === 'quan_tri') return 'Quản trị';
  var f = vpTimViec_(vpMuc);
  return f ? f.v.ten : '';
}
function vpVeLogo_() {
  var c = vpTenCty_();
  var cham = vpEl_('vp_chu_tat');
  if (cham) {
    var hCham = vpThoat_(c.tat);
    if (cham.innerHTML !== hCham) cham.innerHTML = hCham;
  }
  var khung = vpEl_('vp_logo_chu');
  if (khung) {
    var hKhung = '<span class="vp-logo-ten">VĂN PHÒNG</span><small id="vp_ten_cty">' + vpThoat_(c.ten) + '</small>';
    if (khung.innerHTML !== hKhung) khung.innerHTML = hKhung;
  }
  var tm = vpEl_('vp_ten_man');
  if (tm) {
    var hTm = vpThoat_(vpTenMan_());
    if (tm.innerHTML !== hTm) tm.innerHTML = hTm;
  }
}
function vpNhomCuaToi_(id) {
  var ds = vpMenuCuaToi_();
  for (var i = 0; i < ds.length; i++) if (ds[i].d.id === id) return ds[i];
  return null;
}
function vpNhomCoViec_(id, coVe, q) {
  for (var i = 0; i < VP_MENU.length; i++) {
    if (VP_MENU[i].id !== id) continue;
    for (var j = 0; j < VP_MENU[i].viec.length; j++) if (vpThayViec_(VP_MENU[i].viec[j], coVe, q)) return true;
    return false;
  }
  return false;
}
/** Chữ dưới ô: '' khi chưa có số. */
function vpChuDemTB_() {
  var d = vpDemCuaVe_();
  if (!d) return '';
  if (!d.gap && !d.hom_nay) return d.chua_doc ? d.chua_doc + ' tin chưa đọc' : 'Không có việc cần làm';
  return (d.gap ? '🔴 ' + d.gap + ' gấp' : '') + (d.gap && d.hom_nay ? ' · ' : '') + (d.hom_nay ? '📌 ' + d.hom_nay + ' hôm nay' : '');
}
/** Lấy số (nhiều nhất 2 phút một lần cho mỗi vé). `xong` gọi khi có số mới để nơi gọi vẽ lại. Đang hỏi dở thì `xong` chờ chung lượt đó. */
function vpLayDemTB_(xong) {
  if (!vpCoVe_() || typeof URL_TRUNG_TAM === 'undefined' || !URL_TRUNG_TAM || typeof fetch !== 'function') return;
  if (vpDangDemTB) { if (xong && vpChoDemTB.indexOf(xong) < 0) vpChoDemTB.push(xong); return; }
  var dau = vpDauVe_();
  try {
    var nho = JSON.parse(localStorage.getItem(VP_NHO_DEM_TB) || 'null');
    if (nho && nho.chu === dau && Date.now() - nho.luc < VP_TUOI_DEM_TB) {
      if (!vpDemCuaVe_()) { vpDemTB = nho.dem; vpDemTBVe = dau; if (xong) xong(); }
      return;
    }
  } catch (e) {}
  if (Date.now() - vpLoiDemTBLuc < VP_CHO_LOI_TB) return;
  vpDangDemTB = true;
  vpChoDemTB = xong ? [xong] : [];
  var phien = ''; try { phien = localStorage.getItem(VP_KHOA_VE) || ''; } catch (e) {}
  fetch(URL_TRUNG_TAM, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ hanh_dong: 'tb_dem', phien: phien }) })
    .then(function (r) { return r.json(); })
    .then(function (kq) {
      var cho = vpChoDemTB;
      vpDangDemTB = false; vpChoDemTB = [];
      if (dau !== vpDauVe_()) return;                                      // đã đổi người trong lúc chờ → bỏ
      if (!kq || !kq.ok || !kq.dem) { vpLoiDemTBLuc = Date.now(); return; }
      vpDemTB = { gap: +kq.dem.gap || 0, hom_nay: +kq.dem.hom_nay || 0, chua_doc: +kq.dem.chua_doc || 0 };
      vpDemTBVe = dau;
      try { localStorage.setItem(VP_NHO_DEM_TB, JSON.stringify({ chu: dau, luc: Date.now(), dem: vpDemTB })); } catch (e) {}
      cho.forEach(function (f) { f(); });
    })
    .catch(function () { vpDangDemTB = false; vpChoDemTB = []; vpLoiDemTBLuc = Date.now(); });
}
/** Sang hộp (bấm chuông / ô 🔔): quên số cũ, để lúc quay lại trang hỏi số mới — đọc tin xong thì số giảm ngay, không chờ 2 phút. */
function vpQuenDemTB_() {
  vpDemTB = null; vpLoiDemTBLuc = 0;
  try { localStorage.removeItem(VP_NHO_DEM_TB); } catch (e) {}
}

/* ---------- 3.66.1 — CHUÔNG 🔔 Ở GÓC PHẢI THANH (Dương 11/11/2026: "hiện số thông báo lên con số màu đỏ để người dùng biết vào xem,
 * chứ không phải chọn mới thấy") ----------
 * Số đỏ = số tin CHƯA ĐỌC (chua_doc của tb_dem); 0 thì không có số; quá 99 ghi "99+". Bấm = mở thẳng trungtam.html.
 * Chỉ hiện khi đã đăng nhập, người này được dùng hộp (cùng luật ô "Thông báo của tôi") VÀ trang biết địa chỉ hộp
 * (trungtam-cau-hinh.js — hiện chỉ trang chủ nạp). Không hỏi được hộp thì không bày chuông: chuông không số dễ bị hiểu là "không có tin".
 * Hộp lỗi / hết phiên → chuông vẫn hiện, không số (như ô ở trang chủ). */
function vpVeChuong_() {
  var ch = vpEl_('vp_chuong');
  if (!ch) return;                                                       // trang cũ chưa có chỗ cho chuông
  var co = vpCoVe_() && typeof URL_TRUNG_TAM !== 'undefined' && !!URL_TRUNG_TAM &&
           vpThayViec_(vpTimViec_('hop_thong_bao').v, true, vpTK_());
  ch.hidden = !co;
  if (!co) return;
  var d = vpDemCuaVe_(), n = d ? d.chua_doc : 0;
  var soChu = n > 99 ? '99+' : String(n);
  var html = '<span aria-hidden="true">🔔</span><span class="vp-chuong-chu">' + (n > 0 ? soChu + ' tin' : 'Thông báo') + '</span>' +
             (n > 0 ? '<span class="vp-so">' + soChu + '</span>' : '');
  if (ch.innerHTML !== html) ch.innerHTML = html;
  var nhan = n > 0 ? 'Thông báo: ' + n + ' tin chưa đọc' : 'Thông báo';
  ch.setAttribute('aria-label', nhan);
  ch.setAttribute('title', nhan);
  vpLayDemTB_(vpVeChuongVaThanhMuc_);
}
function vpVeChuongVaThanhMuc_() { vpVeChuong_(); vpThanhMuc_(); }

/** Các đầu mục kèm đúng những việc người này thấy; đầu mục rỗng bỏ đi. */
function vpMenuCuaToi_() {
  var coVe = vpCoVe_(), q = vpTK_(), qy = vpQuyen_();
  return VP_MENU.map(function (d) {
    // Phiếu P5: có quyền mới thì menu bày ĐỦ (mục chưa mở có 🔒)
    return { d: d, viec: d.viec.filter(function (v) { return qy ? !!vpTrangThai_(v, coVe, qy) : vpThayViec_(v, coVe, q); }) };
  }).filter(function (x) { return x.viec.length; });
}

/** Trang này là khung (trang chủ, có vùng dữ liệu #vp_trang) hay trang riêng. Đường tới trang chủ: khung '' (chỉ đổi #) · trang riêng
 *  'trangchu.html'. */
function vpLaKhung_() { return !!vpEl_('vp_trang'); }
function vpVeChu_() { return vpLaKhung_() ? '' : 'trangchu.html'; }

// Mục đang mở. Khung: vanphong.js đặt lại theo địa chỉ. Trang riêng: việc có `cu` trùng tên tệp đang mở.
var vpMuc = (function () {
  var tep = String((typeof location !== 'undefined' && location.pathname) || '').split('/').pop();
  for (var i = 0; i < VP_MENU.length; i++) {
    for (var j = 0; j < VP_MENU[i].viec.length; j++) if (tep && VP_MENU[i].viec[j].cu === tep) return VP_MENU[i].viec[j].id;
  }
  return 'trang_chu';
})();

function vpHtmlViec_(v) {
  var qy = vpQuyen_(), st = qy ? vpTrangThai_(v, vpCoVe_(), qy) : 'mo';
  var thang = st === 'mo' || st === 'rieng';
  var phu = st === 'mo' ? v.mt : VP_CHU_TRANG_THAI[st];
  return '<a class="vp-viec' + (v.id === vpMuc ? ' vp-dang' : '') + '" href="' + ((thang && v.cu) || vpVeChu_() + '#' + vpThang_(v.id)) + '">' +
    '<span class="vp-bt" aria-hidden="true">' + (st === 'khoa' ? '🔒' : v.bt) + '</span><span><b>' + vpThoat_(vpTenMuc_(v)) + '</b>' +
    '<span class="vp-mt">' + vpThoat_(phu) + '</span></span></a>';
}
function vpVeThanh_() {
  var html = vpMenuCuaToi_().filter(function (x) { return x.d.thanh !== false; }).map(function (x) {
    var d = x.d;
    var dang = x.viec.some(function (v) { return v.id === vpMuc; });
    var mo = vpMoDm === d.id;
    return '<div class="vp-dm' + (dang ? ' vp-dang' : '') + (mo ? ' vp-mo' : '') + '" data-dm="' + d.id + '">' +
      '<button type="button" aria-expanded="' + mo + '"><span aria-hidden="true">' + d.bt + '</span>' + vpThoat_(d.ten) +
      ' <span class="vp-mui" aria-hidden="true">▾</span></button>' +
      '<div class="vp-tha">' + x.viec.map(vpHtmlViec_).join('') + '</div></div>';
  }).join('');
  if (html !== vpMenuDaVe) { vpEl_('vp_menu').innerHTML = html; vpMenuDaVe = html; }
  // Nút góc phải: chưa đăng nhập → 🔐 Đăng nhập · đã đăng nhập → 👤 <tên> mở mục Tài khoản ở trang chủ (Đăng xuất ở đó)
  var tk = vpEl_('vp_tk'), q = vpCoVe_() ? vpTK_() : null;
  var laDn = !q;
  var ten = q ? ((q.tk && q.tk.ten_nguoi) || 'Tài khoản') : 'Đăng nhập';
  var chu = (laDn ? '🔐 ' : '👤 ') + ten;
  if (tk.textContent !== chu) tk.textContent = chu;
  var htmlTk = '<span aria-hidden="true">' + (laDn ? '🔐' : '👤') + '</span> <span class="vp-tk-chu">' + vpThoat_(ten) + '</span>';
  if (tk.innerHTML !== htmlTk) tk.innerHTML = htmlTk;
  tk.setAttribute('href', vpVeChu_() + (q ? '#tai-khoan' : '#dang-nhap'));
  vpLop_(tk, 'vp-dang', vpMuc === 'tai_khoan');
  vpVeLogo_();
  vpVeChuong_();
  vpThanhMuc_();
}

/** Trang riêng: chèn thanh lên đầu <body> (cùng khuôn với trangchu.html). Trả true nếu vừa chèn (= đang ở trang riêng). */
function vpGanThanh_() {
  if (vpEl_('vp_thanh')) return false;
  document.body.insertAdjacentHTML('afterbegin', '<header class="vp-thanh" id="vp_thanh"><div class="vp-thanh-trong">' +
    '<a class="vp-ve" id="vp_ve" href="trangchu.html">◀ Trang chủ</a>' +
    '<a class="vp-logo" href="trangchu.html" title="Về trang chủ" id="vp_logo"><span class="vp-cham" id="vp_chu_tat" aria-hidden="true"></span>' +
    '<span class="vp-logo-chu" id="vp_logo_chu"></span></a>' +
    '<span class="vp-ten-man" id="vp_ten_man"></span>' +
    '<nav class="vp-menu" id="vp_menu" aria-label="Các phòng"></nav>' +
    '<a class="vp-chuong" id="vp_chuong" href="trungtam.html" hidden aria-label="Thông báo"><span aria-hidden="true">🔔</span></a>' +
    '<a class="vp-tk" id="vp_tk" href="trangchu.html#dang-nhap">🔐 Đăng nhập</a></div></header>');
  // Đã có 👤 (mục Tài khoản có Đăng xuất) → ẩn nút Đăng xuất riêng của trang. Nút vẫn nằm trong trang: thiếu tệp này thì dùng như cũ.
  var nutThoat = vpEl_('nut_thoat');
  if (nutThoat && nutThoat.style) nutThoat.style.display = 'none';
  // vp-trong-viec: điện thoại hiện "◀ Trang chủ" thay logo · vp-trang-cu: thanh không dính đỉnh · vp-co-thanh: ẩn nút về trang chủ cũ
  ['vp-co-thanh', 'vp-trong-viec', 'vp-trang-cu'].forEach(function (c) { document.body.classList.add(c); });
  return true;
}

/* ---------- Thanh mục ở đáy (≤ 860px) — K2 ---------- */
function vpManHep_() {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try { return !window.matchMedia('(min-width: 861px)').matches; } catch (e) {}
  }
  var r = 0;
  if (typeof window !== 'undefined' && window.innerWidth) r = window.innerWidth;
  else if (typeof document !== 'undefined' && document.documentElement && document.documentElement.clientWidth) r = document.documentElement.clientWidth;
  return !r || r <= 860;
}
function vpTepTrang_() {
  try { return String((typeof location !== 'undefined' && location.pathname) || '').split('/').pop(); }
  catch (e) { return ''; }
}
function vpLaManGocThanhMuc_() {
  if (!vpCoVe_()) return '';
  var tep = vpTepTrang_();
  if (tep === 'danhsach.html') return 'goi';
  if (tep === 'quanso.html') return 'quan_so';
  if (tep === 'index.html' || tep === 'doncong.html' || tep === 'luong.html') return '';
  if (vpLaKhung_() || tep === 'trangchu.html' || tep === '') {
    if (vpMuc === 'trang_chu') return 'nha';
    if (vpMuc === 'bao_cao') return 'bao_cao';
    if (vpMuc === 'quan_tri') return 'quan_tri';
    if (vpMuc === 'tai_khoan') return 'toi';
  }
  return '';
}
function vpDsThanhMuc_() {
  var coVe = vpCoVe_(), q = vpTK_(), tk = q.tk, ds = [], qy = vpQuyen_();
  // Phiếu P5: thanh đáy chỉ bày mục 'mo'
  function laMo(v) { return qy ? vpTrangThai_(v, coVe, qy) === 'mo' : vpThayViec_(v, coVe, q); }
  function duoc(id) {
    if (!id) return true;
    var f = vpTimViec_(id);
    return !!(f && laMo(f.v));
  }
  function nhomDuoc(id) {
    if (!qy) return vpNhomCoViec_(id, coVe, q);
    var x = vpNhomCuaToi_(id);
    return !!(x && x.viec.some(laMo));
  }
  function them(x) { if (ds.length < 5 && x) ds.push(x); }
  var vai = 'khac';
  if (tk && tk.la_quan_tri) vai = 'quan_tri';
  else if (qy ? (duoc('danh_sach_goi') || duoc('bao_quan_so') || duoc('quet_the_don'))
              : (!tk || tk.phong === undefined || tk.phong === 'van_hanh')) vai = 'van_hanh';
  if (vai === 'van_hanh') {
    them({ ten: 'Nhà', hinh: '🏠', href: 'trangchu.html', man: 'nha' });
    if (duoc('danh_sach_goi')) them({ ten: 'Gọi', hinh: '📞', href: 'danhsach.html', man: 'goi' });
    if (duoc('quet_the_don')) them({ ten: 'Đón', hinh: '🪪', href: 'doncong.html', man: 'don' });
    if (duoc('bao_quan_so')) them({ ten: 'Quân số', hinh: '👷', href: 'quanso.html', man: 'quan_so' });
    if (duoc('hop_thong_bao')) them({ ten: 'Tin', hinh: '🔔', href: 'trungtam.html', man: 'tin', so: true });
  } else if (vai === 'quan_tri') {
    them({ ten: 'Nhà', hinh: '🏠', href: 'trangchu.html', man: 'nha' });
    if (duoc('hop_thong_bao')) them({ ten: 'Tin', hinh: '🔔', href: 'trungtam.html', man: 'tin', so: true });
    if (nhomDuoc('bao_cao')) them({ ten: 'Báo cáo', hinh: '📊', href: 'trangchu.html#bao-cao', man: 'bao_cao' });
    if (nhomDuoc('quan_tri')) them({ ten: 'Quản trị', hinh: '⚙️', href: 'trangchu.html#quan-tri', man: 'quan_tri' });
    them({ ten: 'Tôi', hinh: '👤', href: 'trangchu.html#tai-khoan', man: 'toi' });
  } else {
    them({ ten: 'Nhà', hinh: '🏠', href: 'trangchu.html', man: 'nha' });
    if (duoc('hop_thong_bao')) them({ ten: 'Tin', hinh: '🔔', href: 'trungtam.html', man: 'tin', so: true });
    var co = vpMenuCuaToi_(), trung = {};
    trung['#/'] = 1;
    for (var i = 0; i < co.length; i++) {
      for (var j = 0; j < co[i].viec.length; j++) {
        var v = co[i].viec[j];
        if (!v.can || v.id === 'hop_thong_bao') continue;
        if (!laMo(v)) continue;
        var href = v.cu || ('#' + v.id.replace(/_/g, '-'));
        if (trung[href]) continue;
        trung[href] = 1;
        them({ ten: v.id === 'gio_lam' ? 'Giờ làm' : v.ten, hinh: v.bt, href: href, man: '' });
      }
    }
    them({ ten: 'Tôi', hinh: '👤', href: 'trangchu.html#tai-khoan', man: 'toi' });
  }
  return ds;
}
function vpThanhMuc_() {
  if (typeof document === 'undefined' || !document.body) return;
  var nav = vpEl_('vp_thanh_muc');
  var man = !vpManHep_() ? '' : vpLaManGocThanhMuc_();
  if (!man) {
    if (nav) {
      nav.innerHTML = '';
      nav.hidden = true;
      if (nav.classList) nav.classList.add('c-an');
    }
    if (document.body.classList) document.body.classList.remove('c-co-thanh');
    return;
  }
  if (!nav) {
    if (typeof document.body.insertAdjacentHTML !== 'function') return;
    document.body.insertAdjacentHTML('beforeend',
      '<nav class="c-thanh-muc vp-thanh-muc c-an" id="vp_thanh_muc" aria-label="Thanh mục" hidden></nav>');
    nav = vpEl_('vp_thanh_muc');
    if (!nav) return;
  }
  var ds = vpDsThanhMuc_();
  var d = vpDemCuaVe_(), n = d && d.chua_doc ? +d.chua_doc || 0 : 0;
  nav.innerHTML = ds.map(function (it) {
    var h = '<a href="' + vpThoat_(it.href) + '"' + (it.man === man ? ' aria-current="page"' : '') + '>' +
      '<span class="c-tm-hinh" aria-hidden="true">' + vpThoat_(it.hinh) + '</span><span>' + vpThoat_(it.ten) + '</span>';
    if (it.so && n > 0) h += '<span class="c-tm-so">' + (n > 99 ? '99+' : n) + '</span>';
    return h + '</a>';
  }).join('');
  nav.hidden = false;
  if (nav.classList) { nav.classList.remove('c-an'); nav.classList.add('vp-thanh-muc'); }
  if (document.body.classList) document.body.classList.add('c-co-thanh');
}

// ---------------- Bấm ----------------
var vpTrangRieng = vpGanThanh_();
vpEl_('vp_menu').addEventListener('click', function (e) {
  var t = e.target;
  if (t.closest && t.closest('a')) {                         // chọn một việc: menu thu lại (vẽ sau, để link kịp mở)
    vpMoDm = '';
    setTimeout(vpVeThanh_, 0);
    return;
  }
  var dm = t.closest ? t.closest('[data-dm]') : null;
  if (!dm) return;
  // Menu vẽ lại ngay dưới đây nên nút vừa bấm rời khỏi trang: để cú bấm lan lên document thì nó tưởng "bấm ra ngoài" và
  // đóng luôn menu vừa mở (thấy tận mắt 05/11/2026).
  if (e.stopPropagation) e.stopPropagation();
  var id = dm.getAttribute('data-dm');
  vpMoDm = vpMoDm === id ? '' : id;                          // mỗi lúc một đầu mục mở
  vpVeThanh_();
});
document.addEventListener('click', function (e) {
  if (e.target && e.target.closest && e.target.closest('a[href="trungtam.html"]')) vpQuenDemTB_();   // 3.66.1: sang hộp
  if (vpMoDm &&!(e.target && e.target.closest && e.target.closest('#vp_menu'))) { vpMoDm = ''; vpVeThanh_(); }
  // Trang riêng tự đăng nhập / đăng xuất (mã của trang) → nút góc phải + menu đổi theo sau cú bấm đó
  else if (vpTrangRieng) setTimeout(vpVeThanh_, 0);
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && vpMoDm) { vpMoDm = ''; vpVeThanh_(); }
});
if (vpTrangRieng) {
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') vpVeThanh_(); });
  vpVeThanh_();
  // Đăng nhập ngay tại trang: có vé thì đổi 🔐 thành tên, hiện thanh mục — rồi thôi canh.
  if (!vpCoVe_() && typeof window !== 'undefined' && typeof window.setInterval === 'function') {
    var vpCanhVe = window.setInterval(function () {
      if (!vpCoVe_()) return;
      window.clearInterval(vpCanhVe);
      vpVeThanh_();
    }, 1000);
  }
}
// Bàn phím điện thoại bật lên (đang gõ trong ô) thì ẩn thanh mục; đổi cỡ màn hình thì vẽ lại.
(function () {
  function laOGo(t) {
    if (!t) return false;
    var tag = String(t.tagName || '').toUpperCase();
    if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (tag === 'INPUT') {
      var loai = String(t.type || 'text').toLowerCase();
      return !/^(checkbox|radio|button|submit|reset|file|hidden|range|color|image)$/.test(loai);
    }
    return !!t.isContentEditable;
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('focusin', function (e) {
      if (laOGo(e && e.target) && document.body && document.body.classList) document.body.classList.add('vp-dang-go');
    });
    document.addEventListener('focusout', function () {
      if (document.body && document.body.classList) document.body.classList.remove('vp-dang-go');
    });
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try {
      var mq = window.matchMedia('(min-width: 861px)');
      var doi = function () { vpThanhMuc_(); };
      if (mq && typeof mq.addEventListener === 'function') mq.addEventListener('change', doi);
      else if (mq && typeof mq.addListener === 'function') mq.addListener(doi);
    } catch (e) {}
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('resize', function () { vpThanhMuc_(); });
  }
}());
