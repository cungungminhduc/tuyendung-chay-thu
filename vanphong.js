/* ============================================================
 * KHUNG VĂN PHÒNG — thanh menu phòng ban + mục 🏢 Công ty công khai (bản 3.64, vé 01)
 * ============================================================
 * Đặc tả: .scratch/van-phong/DAC-TA.md. CHỈ trangchu.html dùng — khung nằm ngay ở link trang chủ, không thêm link mới
 * (Dương chốt 05/11/2026, mục 0.17). Nạp SAU cau-hinh.js · goi-may-chu.js, TRƯỚC khối mã của trang.
 *
 *   - Màn rộng: thanh menu phòng ban trên cùng (đứng yên), chọn việc thì chỉ vùng dưới đổi.
 *   - Màn hẹp ≤ 860 px (chọn bằng CSS, vanphong.css): không có thanh menu; màn đầu là ô việc xếp theo phòng; vào việc thì
 *     trên cùng có "◀ Trang chủ". Đổi bề ngang chỉ đổi cách bày, không mất mục đang mở.
 *   - Địa chỉ đổi theo mục (trangchu.html#nha-may-dang-tuyen): gửi link được, nút ◀ của trình duyệt quay lại mục trước,
 *     tải lại vẫn đúng chỗ. Việc có `cu` mở trang riêng đang chạy, cùng thẻ.
 *
 * Màn đăng nhập (#man_dn) và ô việc sau đăng nhập (#man_chu, gói đầu, làm mới ngầm…) vẫn là mã CŨ của trangchu.html,
 * bọc trong #vp_cu — khung chỉ quyết định lúc nào cho nó hiện. Mã cũ báo mỗi lần đổi màn qua vpDoiMan_().
 * Vé 02: việc theo quyền — cột `can` của VP_MENU (trống = ai cũng thấy), xét theo chức vụ + phòng của tài khoản trong gói đầu.
 * Menu chỉ là đường đi cho gọn: trang nào cũng tự kiểm quyền ở máy chủ.
 * Vé 06 (3.64.1): bảng menu VP_MENU, quyền, vẽ thanh, menu thả chuyển sang thanh-menu.js (dùng chung với 8 trang riêng) —
 * trangchu.html nạp thanh-menu.js TRƯỚC tệp này.
 */

var VP_CHO = '<div class="vp-cho">⏳ <b>Đang lấy thông tin…</b> — có khi phải chờ vài chục giây. Đừng tải lại trang.</div>';

var vpCK = { dang: false, kq: null, loi: '' };    // cú cong_khai: một lượt cho cả Thông tin lẫn Thông báo
var vpTKQ = { dang: false, kq: null, loi: '' };   // 3.65 cú tk_ds (⚙ Tài khoản & quyền) — CHỈ giữ trong trang, không cất vào máy
var vpNM = { dang: false, kq: null, loi: '' };    // danh sách nhà máy (cú danh_sach_cong_ty, bản nhớ chung trang đăng ký)
var vpLH = { dang: false, kq: null, loi: '' };    // 3.70 — người phụ trách + SĐT từng nhà máy (cú lien_he_nha_may). CHỈ giữ trong trang
var vpDaChenZalo = false;

var vpDich = '';      // mục cần đăng nhập mà người dùng vừa bấm
var vpStDaVe = '';    // trạng thái mở / 🔒 của màn đang vẽ — đổi thì mới vẽ lại (không đụng việc đang làm dở)

/** Trạng thái quyền của màn đang mở ('' = cách cũ, hoặc màn không theo quyền). */
function vpStMuc_() {
  var qy = vpQuyen_();
  if (!qy) return '';
  var coVe = vpCoVe_(), gom = vpLaManGom_(vpMuc) ? vpNhomCuaToi_(vpMuc) : null, f = vpTimViec_(vpMuc);
  var ds = gom ? gom.viec : f ? [f.v] : [];
  return ds.map(function (v) { return vpTrangThai_(v, coVe, qy) || '-'; }).join() + (vpDangKiem_() ? '…' : '');
}
function vpDangKiem_() { return typeof dangLay !== 'undefined' && !!dangLay; }
/** Đăng nhập xong: tới đúng mục đã bấm lúc chưa đăng nhập. */
function vpToiDich_(id) {
  var f = vpTimViec_(id);
  if (!f) return false;
  var st = vpQuyen_() ? vpTrangThai_(f.v) : 'mo';
  if (f.v.cu && (st === 'mo' || st === 'rieng')) { location.replace(f.v.cu); return true; }
  if (f.v.cu && !st) return false;
  vpDi_(id, true);
  return true;
}

/** Màn gom trong khung: danh sách việc của một đầu mục VP_MENU (#bao-cao, #quan-tri). */
function vpLaManGom_(m) { return m === 'bao_cao' || m === 'quan_tri'; }

/** Địa chỉ → mục. Lạ, hoặc là việc mở trang riêng → trang chủ. Màn gom phải có ít nhất một việc được xem. */
function vpDocDuong_() {
  var h = String(location.hash || '').replace(/^#/, '').replace(/-/g, '_');
  if (h !== 'dang_nhap') vpDich = '';
  if (vpLaManGom_(h)) return vpNhomCuaToi_(h) ? h : 'trang_chu';
  var f = vpTimViec_(h);
  // Phiếu P5 — mở thẳng một mục đang 🔒 / đang kiểm / cần đăng nhập thì ở lại trong khung để nói rõ, kể cả việc có trang riêng
  var qy = f && vpQuyen_();
  if (qy) {
    var st = vpTrangThai_(f.v, vpCoVe_(), qy);
    if (st === 'can_dn') vpDich = h;           // đăng nhập xong thì về đúng mục này
    if (st === 'khoa' || st === 'cho' || st === 'can_dn') return h;
    if (!st && !f.v.cu) return 'trang_chu';
  }
  return h === 'dang_nhap' || h === 'tai_khoan' || (f && !f.v.cu) ? h : 'trang_chu';
}
function vpDi_(muc, thay) {
  var h = '#' + muc.replace(/_/g, '-');
  if (location.hash === h) { vpTheoDuong_(); return; }
  if (thay) location.replace(h); else location.hash = h;   // đổi địa chỉ → hashchange → vpTheoDuong_
}
function vpTheoDuong_() {
  var cu = vpMuc;
  vpMuc = vpDocDuong_();
  // 3.68 — rời mục thì đóng hộp đang mở + khung có mật khẩu vừa đặt (mật khẩu chỉ hiện MỘT lần, không nằm lại chờ người sau)
  if (cu !== vpMuc) {
    vpNG.hop = null; vpNG.xong = null; vpNG.bao = '';
    vpQLNM.hop = null; vpQLNM.xong = null; vpQLNM.hopDon = null; vpQLNM.bao = null;   // 3.75
    if (typeof vpTKM !== 'undefined') vpTKM.bang = false;
  }
  vpMoDm = '';
  vpVe_();
  if (window.scrollTo) window.scrollTo(0, 0);
}

/** Vẽ theo mục đang mở. Màn cũ (#vp_cu) hiện ở: #dang-nhap khi chưa có vé · trang chủ khi đã có vé. */
function vpVe_() {
  var coVe = vpCoVe_();
  if (vpMuc === 'dang_nhap' && coVe) { vpDi_('trang_chu', true); return; }
  if (vpMuc === 'tai_khoan' && !coVe) { vpDi_('dang_nhap', true); return; }
  var fCan = vpTimViec_(vpMuc);   // 3.65: mục trong khung cần đăng nhập (⚙ Tài khoản & quyền) mà chưa có vé → màn đăng nhập
  var laGom = vpLaManGom_(vpMuc);
  if (((fCan && fCan.v.can) || laGom) && !coVe) { vpDi_('dang_nhap', true); return; }
  // Phiếu P5 — việc có trang riêng chỉ ở lại trong khung khi đang 🔒 / đang kiểm; mở được rồi thì sang trang đó
  if (fCan && fCan.v.cu) {
    var stCu = vpQuyen_() ? vpTrangThai_(fCan.v) : '';
    if (stCu !== 'khoa' && stCu !== 'cho') {
      if (coVe && (stCu === 'mo' || stCu === 'rieng')) location.replace(fCan.v.cu); else vpDi_('trang_chu', true);
      return;
    }
  }
  var cu = vpMuc === 'dang_nhap' || (vpMuc === 'trang_chu' && coVe);
  vpLop_(document.body, 'vp-trong-viec', vpMuc !== 'trang_chu');
  vpLop_(vpEl_('vp_cu'), 'an', !cu);
  vpLop_(vpEl_('vp_trang'), 'an', cu);
  vpVeThanh_();
  // 3.74.1: mục CẦN đăng nhập (⚙ Tài khoản & quyền, sửa nhà máy / người…) cũng chặn trong Zalo — trước chỉ chặn màn đăng
  // nhập + trang chủ đã đăng nhập, nên đã đăng nhập rồi mở thẳng #tai-khoan trong Zalo thì lọt.
  if (cu || (fCan && fCan.v.can) || laGom) vpChenNgoaiZalo_();
  if (cu) { if (coVe) vpVeThemCu_(); } else vpVeMuc_();
}

/** Mã cũ của trang chủ vừa đổi màn: đăng nhập xong → man_chu · vé hết / đăng xuất → man_dn. Số làm mới ngầm cũng gọi vào đây
 *  (man_chu) — lúc đó đang xem mục công khai thì không kéo đi, không vẽ lại. */
function vpDoiMan_(man) {
  if (man === 'man_chu' && vpMuc === 'dang_nhap') {
    var dich = vpDich;
    vpDich = '';
    if (dich && vpToiDich_(dich)) return;
    vpDi_('trang_chu', true); return;
  }
  // 3.65: đăng xuất / vé hết → bỏ danh sách tài khoản đang giữ trong trang (máy dùng chung: người sau không được thấy)
  if (man === 'man_dn' && !vpCoVe_()) {
    vpTKQ = { dang: false, kq: null, loi: '' };
    vpQLNM = { dang: false, kq: null, loi: '', hop: null, xong: null, gui: false, mang: 'thoi_vu', maTay: false,
    dangBat: {}, hopDon: null, bao: null, dangDon: false, moSau: '' };   // 3.68
    vpNG = { hop: null, xong: null, gui: false, loai: 'nv', bao: '' };   // 3.68 — mật khẩu vừa đặt không được nằm lại cho người sau
  }
  var fCan = vpTimViec_(vpMuc);
  if (man === 'man_dn' && !vpCoVe_() && ((fCan && fCan.v.can) || vpLaManGom_(vpMuc))) { vpDi_('dang_nhap', true); return; }
  var loi = vpEl_('dn_loi');
  var coCauBao = !!(loi && !loi.classList.contains('an'));
  // Vé hết (mã cũ hiện man_dn KÈM câu báo) → sang màn đăng nhập cho người dùng đọc được câu báo. Đăng xuất: không câu báo →
  // về trang chủ của khách (kể cả khi đăng xuất từ 👤 Tài khoản).
  if (man === 'man_dn' && !vpCoVe_() && (vpMuc === 'trang_chu' || vpMuc === 'tai_khoan')) {
    if (coCauBao) { vpDi_('dang_nhap', true); return; }
    if (vpMuc === 'tai_khoan') { vpDi_('trang_chu', true); return; }
  }
  if (vpMuc === 'trang_chu' || vpMuc === 'dang_nhap') vpVe_();
  else { vpVeThanh_(); if (vpStMuc_() !== vpStDaVe) vpVe_(); }   // Phiếu P5: gói mới đổi quyền của màn đang xem
}

/** Trang chủ đã đăng nhập (ô việc cũ): thêm nhóm 🏢 Công ty — điện thoại không có thanh menu, đây là đường tới mục công khai.
 *  Dùng đúng lớp của trang chủ cũ cho cùng một kiểu ô. */
function vpVeThemCu_() {
  var o = vpEl_('vp_them');
  if (!o) return;
  // Phiếu P5 — có quyền mới: trang chủ tự bày đủ mục ở "Bạn mở được" / "Chưa mở cho bạn", không bày thêm ở đây
  if (vpQuyen_()) { vpVeThemCu_.ds = []; if (o.innerHTML) o.innerHTML = ''; return; }
  // D4: việc còn lại gom vào "Thêm…" (trangchu.html); riêng nhóm Quản trị vẫn bày ngay trên trang vì điện thoại không có thanh trên.
  var tat = typeof vpMenuCuaToi_ === 'function' ? vpMenuCuaToi_() : [];
  var giu = { cong_ty: 1, nguoi_cua_toi: 1, quan_tri: 1, hop_tb: 1 };
  var ds = tat.map(function (x) {
    if (x.d.id !== 'van_hanh') return x;
    var trong = x.viec.filter(function (v) { return !v.cu; });
    return trong.length ? { d: { id: 'nguoi_cua_toi', bt: '👥', ten: 'Người của tôi' }, viec: trong } : x;
  }).filter(function (x) { return !!giu[x.d.id]; });
  vpVeThemCu_.ds = ds;   // danhSachThem() trong trangchu.html đọc lại các mục này
  var html = ds.filter(function (x) { return x.d.id === 'quan_tri'; }).map(function (x) {
    var d = x.d;
    return '<section class="c-the vp-gom chu-nhom"><div class="chu-muc">' + d.bt + ' ' + vpThoat_(d.ten) + '</div>' +
      x.viec.map(function (v) {
        var href = v.cu || ('#' + v.id.replace(/_/g, '-'));
        return '<a class="c-hang vp-gom-hang" href="' + vpThoat_(href) + '"><span class="vp-gom-chu"><b>' +
          vpThoat_(v.ten) + '</b><span class="vp-gom-mt">' + vpThoat_(v.mt) + '</span></span></a>';
      }).join('') + '</section>';
  }).join('');
  if (o.innerHTML !== html) o.innerHTML = html;
}

/** Trang chặn "Mở bằng trình duyệt" chỉ ở màn đăng nhập / phần cần đăng nhập (DAC-TA mục 4) — mục công khai xem được trong Zalo. */
function vpChenNgoaiZalo_() {
  if (vpDaChenZalo) return;
  vpDaChenZalo = true;
  var s = document.createElement('script');
  s.src = 'ngoai-zalo.js';
  document.body.appendChild(s);
}

// ---------------- Vùng dữ liệu ----------------
function vpHtmlO_(v) {
  return '<a class="vp-o" href="' + (v.cu || '#' + v.id.replace(/_/g, '-')) + '"><span class="vp-bt" aria-hidden="true">' + v.bt +
    '</span><b>' + vpThoat_(v.ten) + '</b><span class="vp-mt">' + vpThoat_(v.mt) + '</span></a>';
}
function vpHtmlChuKhach_() {
  return '<div class="chu-khach"><h1>🏠 Trang chủ</h1>' +
    '<div class="chu-khach-nut">' +
    '<a class="c-nut" href="index.html">Đăng ký đi làm</a>' +
    '<a class="c-nut phu" href="luong.html">Xem lương</a>' +
    '<a class="c-nut phu" href="#dang-nhap">Đăng nhập cho nhân viên</a></div>' +
    '<nav class="c-the chu-khach-ds" aria-label="Xem thêm">' +
    '<a class="c-hang" href="#nha-may-dang-tuyen">Nhà máy đang tuyển</a>' +
    '<a class="c-hang" href="#thong-bao">Thông báo chung</a>' +
    '<a class="c-hang" href="#thong-tin-cong-ty">Về công ty</a>' +
    '<a class="c-hang" href="doncong.html">Quét thẻ đón</a>' +
    '<a class="c-hang" href="noibo.html">Kế toán – công lương</a>' +
    '</nav>' + vpHtmlCanDn_() + '</div>';
}
/** Phiếu P5 — khách: mục cần đăng nhập vẫn hiện, bấm thì tới màn đăng nhập rồi về đúng mục đó. */
function vpHtmlCanDn_() {
  var qy = vpQuyen_();
  if (!qy) return '';
  var h = '';
  VP_MENU.forEach(function (d) {
    d.viec.forEach(function (v) {
      if (vpTrangThai_(v, false, qy) !== 'can_dn') return;
      h += '<a class="c-hang" href="#' + vpThang_(v.id) + '">' + vpThoat_(vpTenMuc_(v)) + '</a>';
    });
  });
  return h ? '<h2 class="chu-muc">Cần đăng nhập</h2><nav class="c-the chu-khach-ds" aria-label="Cần đăng nhập">' + h + '</nav>' : '';
}

/** 👤 Tài khoản của tôi: tên, tên đăng nhập, phòng, chức vụ + Đăng xuất (dùng đúng hộp hỏi lại + xoá vé, xoá số của mã cũ)
 *  + 🔑 Đổi mật khẩu (3.65, vé 03). */
function vpHtmlTaiKhoan_() {
  var tk = vpTK_().tk || {};
  var dong = [['Họ tên', tk.ten_nguoi],
              ['Tên đăng nhập', tk.ten_dang_nhap || (tk.ten_nguoi ? 'Chưa có — đăng nhập bằng số căn cước' : '')],
              ['Phòng', tk.ten_phong || (tk.phong === undefined && tk.ten_nguoi ? 'Vận hành' : '')],
              ['Chức vụ', tk.ten_chuc_vu]];
  return '<div class="vp-duong">👤 Tài khoản ›</div><h1>👤 Tài khoản của tôi</h1>' +
    '<div class="vp-goi-y">👉 Xong việc trên máy dùng chung thì bấm <b>🚪 Đăng xuất</b>. Đổi mật khẩu: bấm <b>🔑 Đổi mật khẩu</b> '
    + 'bên dưới. Đổi tên, phòng, chức vụ: nhờ quản trị.</div>' +
    '<dl class="vp-the vp-tt">' + dong.map(function (x) {
      return '<div class="vp-tt-dong"><dt>' + x[0] + '</dt><dd>' + vpGiaTri_(x[1]) + '</dd></div>';
    }).join('') + '</dl>' +
    '<button type="button" class="vp-nut" data-dang-xuat="1">🚪 Đăng xuất</button>' + vpHtmlDoiMk_();
}

// ---------------- 🔑 Đổi mật khẩu (3.65, vé 03) ----------------
// Khung thu gọn, bấm mới mở. Lưu xong máy này nhận VÉ MỚI (vé cũ chết theo mật khẩu cũ) — thay vào phien_ds_v3 để trang chủ và các
// trang riêng dùng tiếp, khỏi đăng nhập lại; gói đầu chuyển sang vé mới (cùng một người).
var VP_O_MK = [['vp_mk_cu', 'Mật khẩu đang dùng', '', 'current-password'],
               ['vp_mk_moi', 'Mật khẩu mới', 'Ít nhất 6 ký tự', 'new-password'],
               ['vp_mk_lai', 'Gõ lại mật khẩu mới', 'Gõ y hệt ô trên', 'new-password']];
var vpDangMk = false;   // đang có một cú doi_mat_khau trên đường — bấm Lưu thêm không gửi lần hai

function vpHtmlDoiMk_() {
  return '<section class="vp-the vp-dmk"><div class="vp-nhom-ten">🔑 Đổi mật khẩu</div>' +
    '<div class="vp-nhom-ghi">Đổi xong: máy khác đang đăng nhập tài khoản này phải đăng nhập lại bằng mật khẩu mới. Máy này vẫn ở '
    + 'trong.</div><div class="vp-xong an" id="vp_dmk_xong" role="status"></div>' +
    '<button type="button" class="vp-nut" id="vp_dmk_mo" data-dmk="mo">🔑 Đổi mật khẩu</button>' +
    '<div class="an" id="vp_dmk_khung">' + VP_O_MK.map(function (o) {
      return '<label class="vp-nhan" for="' + o[0] + '">' + o[1] + '</label><input class="vp-o-go" id="' + o[0] +
        '" type="password" autocomplete="' + o[3] + '"' + (o[2] ? ' placeholder="' + o[2] + '"' : '') + '>' +
        '<div class="vp-loi-o an" id="' + o[0] + '_loi"></div>';
    }).join('') +
    '<button type="button" class="vp-nut" id="vp_dmk_hien" data-dmk="hien" aria-pressed="false">👁 Hiện mật khẩu</button>' +
    '<div class="vp-loi an" id="vp_dmk_loi" role="alert"></div>' +
    '<div class="vp-hang-nut"><button type="button" class="vp-nut-chinh" id="vp_dmk_luu" data-dmk="luu">💾 Lưu mật khẩu mới</button>' +
    '<button type="button" class="vp-nut" data-dmk="thoi">Thôi</button></div></div></section>';
}
/** Câu đỏ ngay dưới ô (trống = tắt). */
function vpBaoMk_(id, cau) {
  var o = vpEl_(id + '_loi'), h = vpEl_(id);
  if (o) { o.textContent = cau || ''; vpLop_(o, 'an', !cau); }
  if (h) vpLop_(h, 'sai', !!cau);
}
function vpBaoChungMk_(cau) {
  var o = vpEl_('vp_dmk_loi');
  if (o) { o.textContent = cau ? '⚠️ ' + cau : ''; vpLop_(o, 'an', !cau); }
}
function vpHienMk_(bat) {
  VP_O_MK.forEach(function (o) { var h = vpEl_(o[0]); if (h) h.type = bat ? 'text' : 'password'; });
  var n = vpEl_('vp_dmk_hien');
  if (n) { n.textContent = bat ? '🙈 Ẩn mật khẩu' : '👁 Hiện mật khẩu'; n.setAttribute('aria-pressed', bat ? 'true' : 'false'); }
}
/** Mở / thu khung. Thu (Thôi, hoặc lưu xong) thì xoá chữ đã gõ và ẩn mật khẩu — máy hay dùng chung. */
function vpMoMk_(mo) {
  vpLop_(vpEl_('vp_dmk_khung'), 'an', !mo);
  vpLop_(vpEl_('vp_dmk_mo'), 'an', mo);
  if (mo) vpLop_(vpEl_('vp_dmk_xong'), 'an', true);
  else VP_O_MK.forEach(function (o) { var h = vpEl_(o[0]); if (h) h.value = ''; vpBaoMk_(o[0], ''); });
  vpBaoChungMk_('');
  vpHienMk_(false);
}
function vpLuuMk_() {
  var gia = function (id) { var h = vpEl_(id); return (h && h.value) || ''; };
  var cu = gia('vp_mk_cu'), moi = gia('vp_mk_moi'), lai = gia('vp_mk_lai');
  // Soát HẾT một lượt, báo ngay dưới ô sai, nói cách sửa (cùng luật máy chủ — máy chủ vẫn soát lại)
  var loi = {};
  if (!cu) loi.vp_mk_cu = 'Chưa gõ mật khẩu đang dùng (mật khẩu bạn vừa đăng nhập)';
  if (!moi) loi.vp_mk_moi = 'Chưa gõ mật khẩu mới';
  else if (moi.length < 6) loi.vp_mk_moi = 'Mật khẩu mới đang có ' + moi.length + ' ký tự, cần ít nhất 6';
  else if (moi !== moi.trim()) loi.vp_mk_moi = 'Bỏ dấu cách ở đầu hoặc cuối mật khẩu mới';
  else if (moi === cu) loi.vp_mk_moi = 'Mật khẩu mới phải khác mật khẩu đang dùng';
  if (!loi.vp_mk_moi && moi && lai !== moi) loi.vp_mk_lai = lai ? 'Hai lần gõ mật khẩu mới chưa giống nhau — gõ lại ô này' : 'Gõ lại mật khẩu mới vào ô này';
  VP_O_MK.forEach(function (o) { vpBaoMk_(o[0], loi[o[0]] || ''); });
  vpBaoChungMk_('');
  if (loi.vp_mk_cu || loi.vp_mk_moi || loi.vp_mk_lai) return;
  if (typeof goiMayChu_ !== 'function' || typeof TOKEN_API === 'undefined') {
    vpBaoChungMk_('Trang thiếu tệp cau-hinh.js hoặc goi-may-chu.js — báo quản trị. Chưa đổi gì.');
    return;
  }
  var ve = '';
  try { ve = localStorage.getItem(VP_KHOA_VE) || ''; } catch (e) {}
  vpDangMk = true;
  var nut = vpEl_('vp_dmk_luu');
  if (nut) { nut.disabled = true; nut.textContent = '⏳ Đang lưu… có khi phải chờ vài chục giây'; }
  goiMayChu_({ token: TOKEN_API, hanh_dong: 'doi_mat_khau', phien: ve, mk_cu: cu, mk_moi: moi }).then(function (kq) {
    var ma = kq && kq.ma;
    if (kq && kq.ok && kq.phien) vpXongMk_(ve, kq.phien);
    else if (ma === 'HET_PHIEN') vpHetPhienMk_();
    else if (ma === 'SAI_MK_CU') vpBaoMk_('vp_mk_cu', kq.loi);
    else if (ma === 'MK_NGAN' || ma === 'MK_TRUNG' || ma === 'MK_DAU_CACH') vpBaoMk_('vp_mk_moi', kq.loi);
    else if (ma === 'SAI_HANH_DONG') vpBaoChungMk_('Máy chủ chưa lên bản 3.65 — chưa đổi gì. Quản trị cập nhật máy chủ (Apps Script) trước.');
    else vpBaoChungMk_(vpCauLoi_(kq));
  }, function () {
    // Cú ghi không tự gửi lại: hỏng giữa đường thì không biết máy chủ đã ghi chưa — nói thẳng, chỉ cách thoát cả hai ca.
    vpBaoChungMk_('Không nối được máy chủ — chưa chắc mật khẩu đã đổi. Kiểm tra mạng rồi bấm "Lưu mật khẩu mới" lần nữa. Nếu trang '
      + 'báo hết phiên: đăng nhập bằng mật khẩu MỚI, không được thì dùng mật khẩu cũ.');
  }).then(function () {
    vpDangMk = false;
    var n = vpEl_('vp_dmk_luu');
    if (n) { n.disabled = false; n.textContent = '💾 Lưu mật khẩu mới'; }
  });
}
function vpXongMk_(veCu, veMoi) {
  try { localStorage.setItem(VP_KHOA_VE, veMoi); } catch (e) {}
  if (typeof doiVeGoi_ === 'function') doiVeGoi_(veCu, veMoi);
  vpMoMk_(false);
  var x = vpEl_('vp_dmk_xong');
  if (x) {
    x.textContent = '✅ Đã đổi mật khẩu. Lần sau đăng nhập dùng mật khẩu mới. Máy khác đang đăng nhập tài khoản này sẽ phải đăng nhập lại.';
    vpLop_(x, 'an', false);
  }
}
/** Vé đã chết trước khi đổi (đổi ở máy khác, quản trị khoá) — hoặc cú gửi lại sau khi ĐÃ đổi. Không biết ca nào → nói cả hai. */
function vpHetPhienMk_() {
  var cau = 'Phiên đăng nhập đã hết — chưa chắc mật khẩu đã đổi. Đăng nhập lại: thử mật khẩu MỚI trước, không được thì dùng mật khẩu cũ.';
  if (typeof xoaHetBanNho_ === 'function') xoaHetBanNho_();
  try { localStorage.removeItem(VP_KHOA_VE); } catch (e) {}
  if (typeof veManDangNhap === 'function') veManDangNhap(cau); else vpDi_('dang_nhap', true);
}
function vpCauLoi_(x) {
  if (x && x.ma === 'SAI_HANH_DONG') return 'Máy chủ chưa lên bản 3.64 — quản trị cập nhật máy chủ (Apps Script) trước rồi tải lại trang.';
  return (x && (x.loi || x.message)) || 'Không nối được máy chủ. Kiểm tra mạng rồi thử lại.';
}
function vpHtmlLoi_(loi, viec) {
  return '<div class="vp-loi">⚠️ ' + vpThoat_(loi) + '</div><button type="button" class="vp-nut" data-thu-lai="' + viec + '">🔄 Thử lại</button>';
}
function vpGiaTri_(s) {
  if (!s) return '<span class="vp-ghi-mo">—</span>';
  if (/^https?:\/\/[^\s"<>]+$/i.test(s)) return '<a href="' + vpThoat_(s) + '" target="_blank" rel="noopener">' + vpThoat_(s) + '</a>';
  return vpThoat_(s);
}

function vpLayCongKhai_() {
  if (vpCK.dang) return;
  if (typeof goiMayChu_ !== 'function' || typeof TOKEN_API === 'undefined') {
    vpCK.loi = 'Trang thiếu tệp cau-hinh.js hoặc goi-may-chu.js — báo quản trị.';
    return;
  }
  vpCK.dang = true; vpCK.loi = '';
  goiMayChu_({ token: TOKEN_API, hanh_dong: 'cong_khai' }).then(function (kq) {
    if (kq && kq.ok) vpCK.kq = kq; else vpCK.loi = vpCauLoi_(kq);
  }, function (e) { vpCK.loi = vpCauLoi_(e); }).then(function () {
    vpCK.dang = false;
    vpVeLai_();
  });
}
function vpHtmlCongKhai_(ve) {
  if (!vpCK.kq && !vpCK.loi) vpLayCongKhai_();
  if (vpCK.kq) return ve(vpCK.kq);
  return vpCK.loi ? vpHtmlLoi_(vpCK.loi, 'cong_khai') : VP_CHO;
}

/** 3.65 — ⚙ Tài khoản & quyền. Có trang chủ cũ thì đi qua goiAPI (kèm vé; vé hết → xoá vé + số, về màn đăng nhập). */
function vpLayTKQ_() {
  if (vpTKQ.dang) return;
  if (typeof goiMayChu_ !== 'function' || typeof TOKEN_API === 'undefined') {
    vpTKQ.loi = 'Trang thiếu tệp cau-hinh.js hoặc goi-may-chu.js — báo quản trị.';
    return;
  }
  vpTKQ.dang = true; vpTKQ.loi = '';
  var ve = '';
  try { ve = localStorage.getItem(VP_KHOA_VE) || ''; } catch (e) {}
  var goi = typeof goiAPI === 'function' ? goiAPI({ token: TOKEN_API, hanh_dong: 'tk_ds' })
    : goiMayChu_({ token: TOKEN_API, hanh_dong: 'tk_ds', phien: ve });
  goi.then(function (kq) {
    if (kq && kq.ok) vpTKQ.kq = kq;
    else if (kq && kq.ma === 'SAI_HANH_DONG') vpTKQ.loi = 'Máy chủ chưa lên bản 3.65 — quản trị cập nhật máy chủ (Apps Script) trước rồi tải lại trang.';
    else if (!(kq && kq.ma === 'HET_PHIEN')) vpTKQ.loi = vpCauLoi_(kq);
  }, function (e) { vpTKQ.loi = vpCauLoi_(e); }).then(function () {
    vpTKQ.dang = false;
    vpVeLai_();
  });
}
function vpDem_(ds, k) {
  var ra = [];
  ds.forEach(function (r) { if (r[k] && ra.indexOf(r[k]) < 0) ra.push(r[k]); });
  return ra;
}

function vpLayNhaMay_() {
  if (vpNM.dang) return;
  if (typeof napDsCongTy_ !== 'function' || typeof TOKEN_API === 'undefined') {
    vpNM.loi = 'Trang thiếu tệp cau-hinh.js hoặc goi-may-chu.js — báo quản trị.';
    return;
  }
  vpNM.dang = true; vpNM.loi = '';
  // Bản nhớ chung với trang đăng ký / đón: có thì hiện NGAY (lucNho > 0), bản mới về sau (lucNho = 0)
  napDsCongTy_(function (kq, lucNho) {
    vpNM.kq = kq;
    if (!lucNho) vpNM.dang = false;
    vpVeLai_();
  }, function (loi) {
    vpNM.dang = false;
    vpNM.loi = vpCauLoi_(loi);
    vpVeLai_();
  });
}

/** 3.70 — người phụ trách + SĐT. Cú riêng, không cất vào máy (SĐT nhân viên). Hỏng thì danh sách nhà máy vẫn hiện. */
function vpLayLienHe_() {
  if (vpLH.dang) return;
  if (typeof goiMayChu_ !== 'function' || typeof TOKEN_API === 'undefined') {
    vpLH.loi = 'Trang thiếu tệp cau-hinh.js hoặc goi-may-chu.js — báo quản trị.';
    return;
  }
  vpLH.dang = true; vpLH.loi = '';
  goiMayChu_({ token: TOKEN_API, hanh_dong: 'lien_he_nha_may' }).then(function (kq) {
    if (kq && kq.ok) vpLH.kq = kq.lien_he || {};
    else vpLH.loi = kq && kq.ma === 'SAI_HANH_DONG'
      ? 'Máy chủ chưa lên bản 3.70 — quản trị cập nhật máy chủ (Apps Script) rồi tải lại trang.' : vpCauLoi_(kq);
  }, function (e) { vpLH.loi = vpCauLoi_(e); }).then(function () {
    vpLH.dang = false;
    vpVeLai_();
  });
}
/** 0912345678 → "0912 345 678" cho dễ đọc; số dài / ngắn khác thì để nguyên. */
function vpSoDT_(s) { return /^\d{10}$/.test(s) ? s.slice(0, 4) + ' ' + s.slice(4, 7) + ' ' + s.slice(7) : s; }
/** Dòng người phụ trách dưới tên một nhà máy. Chưa lấy xong / lấy hỏng → không vẽ gì (câu báo chung nằm trên danh sách). */
function vpHtmlPhuTrach_(ma) {
  if (!vpLH.kq) return '';
  var ds = vpLH.kq[ma] || [];
  if (!ds.length) return '<div class="vp-pt vp-ghi-mo">Chưa có người phụ trách</div>';
  return ds.map(function (p) {
    return '<div class="vp-pt">👤 ' + (vpThoat_(p.ten) || '(chưa ghi tên)') + (p.ca_dem ? ' <span class="vp-ghi-mo">(ca đêm)</span>' : '') +
      (p.sdt ? ' <a class="vp-goi" href="tel:' + vpThoat_(p.sdt) + '">📞 ' + vpThoat_(vpSoDT_(p.sdt)) + '</a>'
             : ' · <span class="vp-ghi-mo">chưa có số</span>') + '</div>';
  }).join('');
}

// ---------------- 3.68 — khai báo từ trang: cú ghi + chép ----------------
/** Cú gửi máy chủ kèm vé. Có trang chủ cũ thì đi qua goiAPI (vé hết → xoá vé + số, về màn đăng nhập). Cú GHI không tự gửi lại. */
function vpGoi_(body) {
  if (typeof goiMayChu_ !== 'function' || typeof TOKEN_API === 'undefined') {
    return Promise.resolve({ ok: false, loi: 'Trang thiếu tệp cau-hinh.js hoặc goi-may-chu.js — báo quản trị. Chưa lưu gì.' });
  }
  var b = { token: TOKEN_API };
  for (var k in body) b[k] = body[k];
  if (typeof goiAPI === 'function') return goiAPI(b);
  var ve = '';
  try { ve = localStorage.getItem(VP_KHOA_VE) || ''; } catch (e) {}
  b.phien = ve;
  return goiMayChu_(b);
}
/** 3.89 — cú `tb_khoa_*` gửi THẲNG máy chủ hộp thông báo (màn Khoá Zalo, Telegram). Không tự thử lại, không cất gì vào máy. */
function vpGoiHop_(body) {
  if (typeof URL_TRUNG_TAM === 'undefined' || !URL_TRUNG_TAM || typeof fetch !== 'function') return Promise.resolve({ ok: false, ma: 'CHUA_NOI' });
  var b = { phien: '' };
  try { b.phien = localStorage.getItem(VP_KHOA_VE) || ''; } catch (e) {}
  for (var k in body) b[k] = body[k];
  var dk = typeof AbortController === 'function' ? new AbortController() : null;
  var hen = dk ? setTimeout(function () { dk.abort(); }, 60000) : 0;
  return fetch(URL_TRUNG_TAM, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b), signal: dk ? dk.signal : undefined })
    .then(function (r) { return r.text(); })
    .then(function (t) { if (dk) clearTimeout(hen); return JSON.parse(t); });
}
/** Câu khi máy chủ chưa có việc này (chưa đẩy bản 3.68 lên Apps Script). */
var VP_CHUA_368 = 'Máy chủ chưa lên bản 3.68 — chưa lưu gì. Quản trị cập nhật máy chủ (Apps Script) trước rồi tải lại trang.';
function vpCauLoi368_(kq) { return kq && kq.ma === 'SAI_HANH_DONG' ? VP_CHUA_368 : vpCauLoi_(kq); }
/** 📋 Chép `chu` (đang bày ở khung #idKhung). Không chép được (Zalo, máy cũ) thì bôi đen khung đó + chỉ cách tự chép — không im lặng. */
function vpChep_(chu, idKhung, idBao) {
  var k = vpEl_(idKhung), b = vpEl_(idBao);
  var bao = function (s) { if (b) { b.textContent = s; vpLop_(b, 'an', false); } };
  var boiDen = function () {
    try {
      var r = document.createRange(); r.selectNodeContents(k);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    } catch (e) {}
    bao('👆 Đã bôi đen sẵn — giữ tay vào chữ rồi chọn "Sao chép" (máy tính: Ctrl + C).');
  };
  try {
    navigator.clipboard.writeText(chu).then(function () { bao('✅ Đã chép — mở Zalo rồi dán.'); }, boiDen);
  } catch (e) { boiDen(); }
}
/** Câu đỏ dưới một ô của hộp (trống = tắt) + tô viền ô. */
function vpBaoO_(id, cau) {
  var o = vpEl_(id + '_loi'), h = vpEl_(id);
  if (o) { o.textContent = cau || ''; vpLop_(o, 'an', !cau); }
  if (h && h.classList) vpLop_(h, 'sai', !!cau);
}
function vpGiaO_(id) { var h = vpEl_(id); return h ? String(h.value == null ? '' : h.value) : ''; }
function vpBoDauHoa_(s) {
  var t = String(s == null ? '' : s);
  if (t.normalize) t = t.normalize('NFD').replace(new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']', 'g'), '');
  return t.replace(/đ/g, 'd').replace(/Đ/g, 'D').toUpperCase();
}

// ---------------- 3.68 vé 01 — ⚙ Quản trị → 🏭 Nhà máy ----------------
// hop: null | { sua: mã đang sửa ('' = thêm mới) } · xong: null | { nm, moi } · maTay: người đã tự gõ ô Mã (thôi gợi ý theo tên)
var vpQLNM = { dang: false, kq: null, loi: '', hop: null, xong: null, gui: false, mang: 'thoi_vu', maTay: false,
    dangBat: {}, hopDon: null, bao: null, dangDon: false, moSau: '' };
var VP_O_NM = { ten: 'vp_nm_ten', ma_ct: 'vp_nm_ma', loai: 'vp_nm_mang', zalo_chat_id: 'vp_nm_zalo', nhom: 'vp_nm_doi', khu_vuc: 'vp_nm_kv' };

function vpLayQLNM_() {
  if (vpQLNM.dang) return;
  vpQLNM.dang = true; vpQLNM.loi = '';
  // 3.75 — bảng điều khiển: bdk_ds (nhà máy + công tắc + người đón + danh bạ) thay ct_ds
  vpGoi_({ hanh_dong: 'bdk_ds' }).then(function (kq) {
    if (kq && kq.ok) {
      vpQLNM.kq = kq;
      if (vpQLNM.moSau) { var m = vpQLNM.moSau; vpQLNM.moSau = ''; if (vpNMCua_(m)) vpMoHopDon_(m, true); }   // ➕ Thêm → 👥 Chọn người đón ngay
    }
    else if (kq && kq.ma === 'SAI_HANH_DONG') vpQLNM.loi = 'Máy chủ chưa lên bản 3.75 — quản trị cập nhật máy chủ (Apps Script) trước rồi tải lại trang.';
    else if (!(kq && kq.ma === 'HET_PHIEN')) vpQLNM.loi = vpCauLoi_(kq);
  }, function (e) { vpQLNM.loi = vpCauLoi_(e); }).then(function () {
    vpQLNM.dang = false;
    vpVeLai_();
  });
}
function vpNMCua_(ma) {
  var ds = (vpQLNM.kq && vpQLNM.kq.ds) || [];
  for (var i = 0; i < ds.length; i++) if (ds[i].ma_ct === ma) return ds[i];
  return null;
}
/** Mã gợi ý từ tên + mảng: "Sao Mai" thời vụ → TV-SAOMAI. */
function vpGoiYMa_(ten, mang) {
  var t = vpBoDauHoa_(ten).replace(/[^A-Z0-9]/g, '');
  return t ? (mang === 'chinh_thuc' ? 'CT-' : 'TV-') + t.substring(0, 36) : '';
}
function vpHtmlONM_(id, nhan, ghi, gt, them) {
  return '<label class="vp-nhan" for="' + id + '">' + nhan + (ghi ? ' <span class="vp-ghi-mo">— ' + ghi + '</span>' : '') + '</label>' +
    '<input class="vp-o-go" id="' + id + '" value="' + vpThoat_(gt) + '"' + (them || '') + '><div class="vp-loi-o an" id="' + id + '_loi"></div>';
}
function vpHtmlHopNM_() {
  var kq = vpQLNM.kq || {}, sua = vpQLNM.hop.sua, c = sua ? (vpNMCua_(sua) || {}) : { dang_dung: true };
  var ds = function (id, mang) {
    return '<datalist id="' + id + '">' + (mang || []).map(function (x) { return '<option value="' + vpThoat_(x) + '">'; }).join('') + '</datalist>';
  };
  return '<section class="vp-the vp-hop" id="vp_nm_hop"><div class="vp-nhom-ten">' + (sua ? '✏️ Sửa nhà máy' : '➕ Thêm nhà máy') + '</div>' +
    vpHtmlONM_('vp_nm_ten', 'Tên nhà máy', '', c.ten_cong_ty || '', ' placeholder="Ví dụ: Sao Mai" autocomplete="off"') +
    (sua
      ? '<div class="vp-cho">Mảng <b>' + vpThoat_(c.ten_loai) + '</b> và mã <b>' + vpThoat_(c.ma_ct) + '</b> không đổi được ở đây: phiếu cũ, link đã '
        + 'gửi Zalo và giờ làm bên kế toán đều khớp theo mã.</div>'
      : '<div class="vp-nhan" id="vp_nm_mang_nhan">Mảng</div><div class="vp-chon" id="vp_nm_mang" role="group" aria-labelledby="vp_nm_mang_nhan">' +
        [['thoi_vu', 'Thời vụ'], ['chinh_thuc', 'Chính thức']].map(function (m) {
          return '<button type="button" class="vp-nut" data-nm-mang="' + m[0] + '" aria-pressed="' + (vpQLNM.mang === m[0]) + '">' + m[1] + '</button>';
        }).join('') + '</div><div class="vp-loi-o an" id="vp_nm_mang_loi"></div>' +
        vpHtmlONM_('vp_nm_ma', 'Mã', 'máy tự đặt theo tên, sửa được. Lưu rồi thì không đổi được', '', ' placeholder="TV-…" autocomplete="off" autocapitalize="characters"')) +
    vpHtmlONM_('vp_nm_doi', 'Đội quản', 'chọn đội đang có hoặc gõ đội mới. Trống = chỉ quản trị phân công được', c.nhom || '', ' list="vp_nm_ds_doi" autocomplete="off"') +
    ds('vp_nm_ds_doi', kq.ds_doi) +
    vpHtmlONM_('vp_nm_kv', 'Khu vực', 'ví dụ Bắc Giang', c.khu_vuc || '', ' list="vp_nm_ds_kv" autocomplete="off"') + ds('vp_nm_ds_kv', kq.ds_khu_vuc) +
    vpHtmlONM_('vp_nm_zalo', 'ID nhóm Zalo riêng', 'không bắt buộc. Để trống thì tin vào nhóm chung của mảng', c.zalo_chat_id || '', ' placeholder="zgr-…" autocomplete="off" autocapitalize="none"') +
    '<div class="vp-nhom-ghi">Nút tự lấy ID sẽ bổ sung sau. Chưa biết ID thì để trống, hoặc nhờ người cài hệ lấy giúp.</div>' +
    vpHtmlONM_('vp_nm_ghi', 'Ghi chú', 'không bắt buộc', c.ghi_chu || '', ' autocomplete="off"') +
    '<label class="vp-tich"><input type="checkbox" id="vp_nm_mo"' + (c.dang_dung ? ' checked' : '') + '> ' +
    (sua ? 'Đang tuyển (bỏ tích = tạm ngừng)' : 'Mở tuyển ngay') + '</label>' +
    '<div class="vp-loi an" id="vp_nm_loi" role="alert"></div>' +
    '<div class="vp-hang-nut"><button type="button" class="vp-nut-chinh" id="vp_nm_luu" data-nm="luu">💾 Lưu</button>' +
    '<button type="button" class="vp-nut" data-nm="huy">Huỷ</button></div></section>';
}
function vpHtmlXongNM_() {
  var x = vpQLNM.xong, n = x.nm;
  return '<section class="vp-the"><div class="vp-nhom-ten">' + (x.moi ? '✅ Đã thêm "' + vpThoat_(n.ten_cong_ty) + '"' : '🔗 Link đăng ký của "' +
      vpThoat_(n.ten_cong_ty) + '"') + '</div>' +
    (x.moi ? '<div class="vp-xong">' + (n.dang_dung ? 'Trang đăng ký đã thấy nhà máy này.' : 'Nhà máy đang tạm ngừng — bấm ✏️ Sửa để mở tuyển.') + '</div>' : '') +
    '<div class="vp-nhom-ghi">👉 Gửi link này cho người đi tuyển: mở ra là vào thẳng nhà máy này.</div>' +
    '<div class="vp-gui" id="vp_nm_link">' + vpThoat_(n.link) + '</div>' +
    (x.moi ? '<div class="vp-cho">Còn 2 việc: chọn <b>người đón</b> (nút dưới) · báo kế toán thêm nhà máy bên hệ công–lương với '
      + '<b>đúng mã ' + vpThoat_(n.ma_ct) + '</b> (lệch mã thì cột ⏱ Giờ không khớp).</div>' : '') +
    '<div class="vp-xong an" id="vp_nm_chep_bao" role="status"></div>' +
    '<div class="vp-hang-nut"><button type="button" class="vp-nut-chinh" data-nm="chep">📋 Chép link</button>' +
    (x.moi ? '<button type="button" class="vp-nut vp-bdk-nut" data-nm="chon_don" data-ma="' + vpThoat_(n.ma_ct) + '">👥 Chọn người đón ngay</button>' : '') +
    '<button type="button" class="vp-nut" data-nm="xong">Xong</button></div></section>';
}
function vpBamNM_(viec, ma) {
  if (viec === 'them') { vpQLNM.hop = { sua: '' }; vpQLNM.mang = 'thoi_vu'; vpQLNM.maTay = false; vpVeMuc_(); var t = vpEl_('vp_nm_ten'); if (t && t.focus) t.focus(); }
  else if (viec === 'sua') { vpQLNM.hop = { sua: ma }; vpVeMuc_(); }
  else if (viec === 'link') { var c = vpNMCua_(ma); if (c) { vpQLNM.xong = { nm: c, moi: false }; vpVeMuc_(); } }
  else if (viec === 'huy') { vpQLNM.hop = null; vpVeMuc_(); }
  else if (viec === 'chon_don') { vpQLNM.xong = null; vpQLNM.kq = null; vpQLNM.moSau = ma; vpVeMuc_(); }   // 3.75
  else if (viec === 'xong') { var moi = vpQLNM.xong && vpQLNM.xong.moi; vpQLNM.xong = null; if (moi) vpQLNM.kq = null; vpVeMuc_(); }
  else if (viec === 'chep' && vpQLNM.xong) vpChep_(vpQLNM.xong.nm.link, 'vp_nm_link', 'vp_nm_chep_bao');
  else if (viec === 'luu' && !vpQLNM.gui) vpLuuNM_();
}
function vpChonMangNM_(m) {
  vpQLNM.mang = m;
  var g = vpEl_('vp_nm_mang');
  if (g && g.querySelectorAll) [].forEach.call(g.querySelectorAll('[data-nm-mang]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-nm-mang') === m); });
  vpBaoO_('vp_nm_mang', '');
  vpGoiYMaNM_();
}
function vpGoiYMaNM_() {
  var o = vpEl_('vp_nm_ma');
  if (!o || vpQLNM.maTay) return;
  o.value = vpGoiYMa_(vpGiaO_('vp_nm_ten'), vpQLNM.mang);
}
function vpLuuNM_() {
  var sua = vpQLNM.hop.sua;
  var b = { hanh_dong: 'ct_luu', ten: vpGiaO_('vp_nm_ten').trim(), nhom: vpGiaO_('vp_nm_doi').trim(), khu_vuc: vpGiaO_('vp_nm_kv').trim(),
            zalo_chat_id: vpGiaO_('vp_nm_zalo').trim(), ghi_chu: vpGiaO_('vp_nm_ghi').trim(), dang_dung: !!(vpEl_('vp_nm_mo') || {}).checked };
  if (sua) { b.che_do = 'sua'; b.ma_ct = sua; }
  else { b.loai = vpQLNM.mang; b.ma_ct = vpGiaO_('vp_nm_ma').trim().toUpperCase(); }
  // Soát nhanh ở trang (máy chủ vẫn soát lại đủ luật)
  Object.keys(VP_O_NM).forEach(function (k) { vpBaoO_(VP_O_NM[k], ''); });
  vpBaoChung_('vp_nm_loi', '');
  var sai = false;
  if (!b.ten) { vpBaoO_('vp_nm_ten', 'Chưa gõ tên nhà máy.'); sai = true; }
  if (!sua && !/^(TV|CT)-[A-Z0-9]+(-[A-Z0-9]+)*$/.test(b.ma_ct)) {
    vpBaoO_('vp_nm_ma', 'Mã phải dạng ' + (b.loai === 'chinh_thuc' ? 'CT-' : 'TV-') + 'TENNHAMAY: chữ in hoa không dấu, số, gạch ngang.'); sai = true;
  }
  if (sai) return;
  vpQLNM.gui = true;
  var nut = vpEl_('vp_nm_luu');
  if (nut) { nut.disabled = true; nut.textContent = '⏳ Đang lưu… có khi phải chờ vài chục giây'; }
  vpGoi_(b).then(function (kq) {
    if (kq && kq.ok) {
      vpQLNM.hop = null;
      if (sua) { vpQLNM.kq = null; vpVeMuc_(); }
      else { vpQLNM.xong = { nm: kq.nha_may, moi: true }; vpVeMuc_(); }
      return;
    }
    if (kq && kq.ma === 'HET_PHIEN') return;
    if (kq && kq.o && VP_O_NM[kq.o]) vpBaoO_(VP_O_NM[kq.o], kq.loi);
    else vpBaoChung_('vp_nm_loi', vpCauLoi368_(kq));
  }, function () {
    vpBaoChung_('vp_nm_loi', 'Không nối được máy chủ — chưa chắc đã lưu. Bấm Huỷ rồi 🔄 Lấy lại danh sách: chưa thấy nhà máy thì thêm lại '
      + '(thêm trùng thì máy chủ tự từ chối, không sinh hai dòng).');
  }).then(function () {
    vpQLNM.gui = false;
    var n = vpEl_('vp_nm_luu');
    if (n) { n.disabled = false; n.textContent = '💾 Lưu'; }
  });
}
function vpBaoChung_(id, cau) {
  var o = vpEl_(id);
  if (o) { o.textContent = cau ? '⚠️ ' + cau : ''; vpLop_(o, 'an', !cau); }
}

// ---------------- 3.75 — BẢNG ĐIỀU KHIỂN NHÀ MÁY: công tắc + người đón ngay trên bảng (máy chủ bdk_ds / bdk_bat / bdk_don) ----------------
// Bàn bạc: .scratch/bang-dieu-khien-nha-may/BAN-BAC.md. Quản trị: mọi nhà máy + thêm / sửa. Trưởng nhóm: nhà máy đội mình, chỉ bật / tắt +
// người đón. Đổi người đón KHÔNG gửi tin Zalo. Mỗi việc ghi đều có ↩ Hoàn tác (vpQLNM.bao.hoan).
function vpCauBat_(c, o, moi) {
  var t = '"' + c.ten_cong_ty + '"';
  if (o === 'dang_dung') return moi ? '✅ Đã mở tuyển ' + t + ' — trang đăng ký thấy lại nhà máy này.'
    : '⏸ Đã tạm ngừng tuyển ' + t + ' — trang đăng ký không còn thấy nhà máy này. Người đang làm, người đón, báo quân số vẫn như cũ.';
  return moi ? '📊 ' + t + ' phải báo quân số — trang Báo quân số có lại nhà máy này.'
    : '🚫 ' + t + ' không cần báo quân số nữa — không hiện ở trang Báo quân số, không bị nhắc "chưa báo".';
}
/** Chạm công tắc (o = dang_dung | bao_quan_so). hoan = giá trị muốn đặt khi bấm ↩ Hoàn tác (không có = bấm công tắc thường). */
function vpBatBDK_(ma, o, hoan) {
  var c = vpNMCua_(ma), khoa = ma + '|' + o;
  if (!c || vpQLNM.dangBat[khoa]) return;
  var moi = hoan === undefined ? !c[o] : hoan;
  vpQLNM.dangBat[khoa] = true;
  vpQLNM.bao = null;
  vpVeMuc_();
  vpGoi_({ hanh_dong: 'bdk_bat', ma_ct: ma, o: o, gia_tri: moi }).then(function (kq) {
    if (kq && kq.ok) {
      c[o] = kq.gia_tri;
      vpQLNM.bao = hoan === undefined
        ? { cau: vpCauBat_(c, o, kq.gia_tri), hoan: { kieu: 'bat', ma: ma, o: o, gia_tri: !kq.gia_tri } }
        : { cau: '↩ Đã trả lại như cũ: ' + vpCauBat_(c, o, kq.gia_tri) };
    } else if (!(kq && kq.ma === 'HET_PHIEN')) {
      vpQLNM.bao = { loi: 'Chưa đổi được "' + c.ten_cong_ty + '": ' + vpCauLoi368_(kq) };
    }
  }, function () {
    vpQLNM.bao = { loi: 'Không nối được máy chủ — chưa chắc đã đổi "' + c.ten_cong_ty + '". Bấm 🔄 Lấy lại để xem tình trạng thật.' };
  }).then(function () {
    delete vpQLNM.dangBat[khoa];
    vpVeLai_();
  });
}
/** Người đón đang có của một nhà máy (không tính người khai cố định trong Sheet) → { ds, ds_dem }. */
function vpDonDangCo_(c) {
  var ra = { ds: [], ds_dem: [] };
  (c.don || []).forEach(function (n) { if (n.co_dinh) return; ra.ds.push(n.khoa); if (n.ca === 'dem') ra.ds_dem.push(n.khoa); });
  return ra;
}
function vpMoHopDon_(ma, khongVe) {
  var c = vpNMCua_(ma);
  if (!c) return;
  var chon = {};
  (c.don || []).forEach(function (n) { if (!n.co_dinh) chon[n.khoa] = n.ca === 'dem' ? 'dem' : 'ngay'; });
  vpQLNM.hopDon = { ma: ma, chon: chon, tim: '', gui: false, loi: '', vuaDoi: false };
  vpQLNM.bao = null;
  if (khongVe) return;
  vpVeMuc_();
  if (window.scrollTo) window.scrollTo(0, 0);
}
function vpTenCa_(c, ca) { return c.loai === 'chinh_thuc' ? '' : (ca === 'dem' ? ' (🌙 ca đêm)' : ' (☀️ ca ngày)'); }
/** Chữ người đón một nhà máy: "☀️ Ca ngày: Lan, Mai · 🌙 Ca đêm: Tú" (chính thức: "Lan, Mai"). */
function vpChuDon_(c) {
  var ngay = [], dem = [];
  (c.don || []).forEach(function (n) { (n.ca === 'dem' && c.loai !== 'chinh_thuc' ? dem : ngay).push(n.ten + (n.co_dinh ? ' 🔒' : '')); });
  if (!ngay.length && !dem.length) return '';
  if (c.loai === 'chinh_thuc') return ngay.join(', ');
  return (ngay.length ? '☀️ Ca ngày: ' + ngay.join(', ') : '') + (ngay.length && dem.length ? ' · ' : '') + (dem.length ? '🌙 Ca đêm: ' + dem.join(', ') : '');
}
function vpCauAnHan_() {
  var n = (vpQLNM.kq && vpQLNM.kq.an_han_ngay) || 0;
  return n <= 0 ? 'mất quyền xem danh sách ngay' : n === 1 ? 'vẫn xem được danh sách tới hết ngày mai để báo nốt việc'
    : 'vẫn xem được danh sách thêm ' + n + ' ngày để báo nốt việc';
}
function vpHtmlHopDon_() {
  var h = vpQLNM.hopDon, c = vpNMCua_(h.ma) || {}, kq = vpQLNM.kq || {}, ct = c.loai === 'chinh_thuc';
  var ten = {};
  (kq.danh_ba || []).forEach(function (n) { ten[n.khoa] = n.ten_nguoi; });
  var coDinh = (c.don || []).filter(function (n) { return n.co_dinh; }).map(function (n) { return n.ten; });
  var dang = Object.keys(h.chon).filter(function (k) { return h.chon[k]; }).map(function (k) {
    return (ten[k] || (c.don || []).filter(function (n) { return n.khoa === k; }).map(function (n) { return n.ten; })[0] || '?') + vpTenCa_(c, h.chon[k]);
  });
  var cacCa = ct ? [['', 'Không đón'], ['ngay', '✅ Đón']] : [['', 'Không đón'], ['ngay', '☀️ Ca ngày'], ['dem', '🌙 Ca đêm']];
  return '<section class="vp-the vp-hop" id="vp_bdk_hop"><div class="vp-nhom-ten">👥 Người đón — ' + vpThoat_(c.ten_cong_ty) + '</div>' +
    '<div class="vp-bdk-chu">👉 Chọn ' + (ct ? '"✅ Đón"' : 'ca') + ' cho từng người rồi bấm <b>💾 Lưu người đón</b>. Người bị bỏ ra ' +
      vpCauAnHan_() + '. Không gửi tin Zalo — bản tin phân công sáng mai tự báo.</div>' +
    (coDinh.length ? '<div class="vp-bdk-chu">🔒 Khai cố định, không đổi ở đây: <b>' + vpThoat_(coDinh.join(', ')) + '</b></div>' : '') +
    '<div class="vp-bdk-chu">Đang chọn: <b>' + (dang.length ? vpThoat_(dang.join(', ')) : 'chưa chọn ai') + '</b></div>' +
    '<label class="vp-nhan" for="vp_bdk_tim">Tìm người</label>' +
    '<input class="vp-o-go" id="vp_bdk_tim" value="' + vpThoat_(h.tim) + '" placeholder="Gõ vài chữ của tên" autocomplete="off">' +
    '<div id="vp_bdk_ds">' + ((kq.danh_ba || []).map(function (n) {
      var cur = h.chon[n.khoa] || '';
      return '<div class="vp-bdk-nguoi" data-tim="' + vpThoat_(vpBoDauHoa_(n.ten_nguoi)) + '"><div><b>' + vpThoat_(n.ten_nguoi) + '</b> <span class="vp-bdk-phu">' +
        vpThoat_(n.cccd_che || '') + (n.nhom ? ' · Đội ' + vpThoat_(String(n.nhom).toUpperCase()) : '') + '</span></div>' +
        '<div class="vp-chon" role="group" aria-label="' + vpThoat_(n.ten_nguoi) + '">' + cacCa.map(function (x) {
          return '<button type="button" class="vp-nut vp-bdk-nut" data-bdk="chon" data-khoa="' + vpThoat_(n.khoa) + '" data-ca="' + x[0] + '" aria-pressed="' +
            (cur === x[0]) + '">' + x[1] + '</button>';
        }).join('') + '</div></div>';
    }).join('') || '<div class="vp-bdk-chu">Chưa có ai trong danh bạ để chọn — thêm người ở mục Tài khoản / Đội của tôi trước.</div>') + '</div>' +
    (h.loi ? '<div class="vp-loi" role="alert">⚠️ ' + vpThoat_(h.loi) + '</div>' +
      (h.vuaDoi ? '<button type="button" class="vp-nut vp-bdk-nut" data-thu-lai="ct_ds">🔄 Lấy lại</button>' : '') : '') +
    '<div class="vp-hang-nut"><button type="button" class="vp-nut-chinh" id="vp_bdk_luu" data-bdk="luu_don"' + (h.gui ? ' disabled' : '') + '>' +
      (h.gui ? '⏳ Đang lưu… có khi phải chờ vài chục giây' : '💾 Lưu người đón') + '</button>' +
    '<button type="button" class="vp-nut vp-bdk-nut" data-bdk="huy_don">Huỷ</button></div></section>';
}
/** Gửi người đón. hoan = { ds, ds_dem, don } khi bấm ↩ Hoàn tác; không có = lưu từ hộp chọn. */
function vpLuuDon_(hoan) {
  var h = vpQLNM.hopDon, ma = hoan ? hoan.ma : h.ma, c = vpNMCua_(ma);
  if (!c || (h && h.gui) || vpQLNM.dangDon) return;
  var ten = {};
  ((vpQLNM.kq && vpQLNM.kq.danh_ba) || []).forEach(function (n) { ten[n.khoa] = n.ten_nguoi; });
  (c.don || []).forEach(function (n) { if (!ten[n.khoa]) ten[n.khoa] = n.ten; });
  var cu = vpDonDangCo_(c), donCu = (c.don || []).filter(function (n) { return !n.co_dinh; });
  var moi;
  if (hoan) moi = { ds: hoan.ds, ds_dem: hoan.ds_dem };
  else {
    moi = { ds: [], ds_dem: [] };
    Object.keys(h.chon).forEach(function (k) { if (!h.chon[k]) return; moi.ds.push(k); if (h.chon[k] === 'dem') moi.ds_dem.push(k); });
    h.gui = true; h.loi = ''; h.vuaDoi = false;
  }
  vpQLNM.dangDon = true;
  if (hoan) vpQLNM.bao = { cau: '⏳ Đang trả người đón "' + c.ten_cong_ty + '" về như cũ…' };
  vpVeMuc_();
  vpGoi_({ hanh_dong: 'bdk_don', ma_ct: ma, ds: moi.ds, ds_dem: moi.ds_dem, dang_thay: cu.ds, dang_thay_dem: cu.ds_dem }).then(function (kq) {
    if (kq && kq.ok) {
      var coDinh = (c.don || []).filter(function (n) { return n.co_dinh; });
      c.don = moi.ds.map(function (k) { return { khoa: k, ten: ten[k] || '?', ca: moi.ds_dem.indexOf(k) >= 0 ? 'dem' : '' }; }).concat(coDinh);
      var boRa = cu.ds.filter(function (k) { return moi.ds.indexOf(k) < 0; }).map(function (k) { return ten[k] || '?'; });
      vpQLNM.hopDon = null;
      vpQLNM.bao = hoan ? { cau: '↩ Đã trả người đón "' + c.ten_cong_ty + '" về như cũ.' } : {
        cau: '✅ Đã lưu người đón "' + c.ten_cong_ty + '": ' + (vpChuDon_(c) || 'không còn ai') + '.' +
          (boRa.length ? ' ' + boRa.join(', ') + ' ' + (kq.het_han_hien_thi && kq.go_bo ? 'còn xem được danh sách tới hết ngày ' + kq.het_han_hien_thi
            : 'thôi phụ trách nhà máy này') + '.' : ''),
        hoan: { kieu: 'don', ma: ma, ds: cu.ds, ds_dem: cu.ds_dem } };
      return;
    }
    if (kq && kq.ma === 'HET_PHIEN') return;
    var cau = vpCauLoi368_(kq);
    if (hoan) vpQLNM.bao = { loi: 'Chưa trả lại được: ' + cau };
    else { h.loi = cau; h.vuaDoi = !!(kq && kq.ma === 'VUA_DOI'); }
  }, function () {
    var cau = 'Không nối được máy chủ — chưa chắc đã lưu. Bấm 🔄 Lấy lại để xem người đón thật.';
    if (hoan) vpQLNM.bao = { loi: cau }; else { h.loi = cau; h.vuaDoi = true; }
  }).then(function () {
    vpQLNM.dangDon = false;
    if (vpQLNM.hopDon) vpQLNM.hopDon.gui = false;
    vpVeLai_();
  });
}
function vpBamBDK_(viec, el) {
  var ma = el.getAttribute('data-ma');
  if (viec === 'tuyen') vpBatBDK_(ma, 'dang_dung');
  else if (viec === 'bqs') vpBatBDK_(ma, 'bao_quan_so');
  else if (viec === 'don') vpMoHopDon_(ma);
  else if (viec === 'huy_don') { vpQLNM.hopDon = null; vpVeMuc_(); }
  else if (viec === 'luu_don') vpLuuDon_();
  else if (viec === 'chon' && vpQLNM.hopDon && !vpQLNM.hopDon.gui) {
    var t = vpEl_('vp_bdk_tim');
    if (t) vpQLNM.hopDon.tim = t.value || '';
    vpQLNM.hopDon.chon[el.getAttribute('data-khoa')] = el.getAttribute('data-ca');
    var y = window.pageYOffset || 0;
    vpVeMuc_();
    if (window.scrollTo) window.scrollTo(0, y);
  }
  else if (viec === 'hoan' && vpQLNM.bao && vpQLNM.bao.hoan) {
    var x = vpQLNM.bao.hoan;
    vpQLNM.bao = null;
    if (x.kieu === 'bat') vpBatBDK_(x.ma, x.o, x.gia_tri);
    else vpLuuDon_(x);
  }
  else if (viec === 'tat_bao') { vpQLNM.bao = null; vpVeMuc_(); }
}
/** Ô Tìm người trong hộp người đón: ẩn / hiện từng dòng tại chỗ (không vẽ lại — ô gõ không mất con trỏ). */
function vpLocDon_() {
  var t = vpEl_('vp_bdk_tim'), g = vpEl_('vp_bdk_ds');
  if (!t || !g || !g.querySelectorAll) return;
  var q = vpBoDauHoa_(String(t.value || '').trim());
  if (vpQLNM.hopDon) vpQLNM.hopDon.tim = t.value || '';
  [].forEach.call(g.querySelectorAll('.vp-bdk-nguoi'), function (d) { vpLop_(d, 'an', !!q && (d.getAttribute('data-tim') || '').indexOf(q) < 0); });
}
function vpHtmlBaoBDK_() {
  var b = vpQLNM.bao;
  if (!b) return '';
  if (b.loi) return '<div class="vp-loi" role="alert">⚠️ ' + vpThoat_(b.loi) + '</div>';
  return '<div class="vp-xong vp-bdk-bao" role="status">' + vpThoat_(b.cau) +
    '<div class="vp-hang-nut">' + (b.hoan ? '<button type="button" class="vp-nut vp-bdk-nut" data-bdk="hoan">↩ Hoàn tác</button>' : '') +
    '<button type="button" class="vp-nut vp-bdk-nut" data-bdk="tat_bao">Đã xem</button></div></div>';
}

// ---------------- 3.68 vé 02–04 — thêm / sửa / khoá người ----------------
// Ba mục cùng một khuôn, khác phạm vi (máy chủ lọc tk_ds theo vai): tai_khoan_quyen (quản trị) · doi_cua_toi (trưởng nhóm) · ctv_cua_toi
// (nhân viên Vận hành). Nút trên từng dòng theo `quyen` máy chủ trả — trang không tự suy quyền; máy chủ soát lại mỗi cú.
// hop: null | { viec: 'them'|'sua'|'mk'|'khoa'|'chuc', khoa } · xong: null | { tieu, chu, canh } · bao: câu ✅ sau khi lưu
var vpNG = { hop: null, xong: null, gui: false, loai: 'nv', bao: '', chan: '' };
var VP_LOAI_THEM = { qt: ['nv', 'tn', 'ctv'], tn: ['nv', 'ctv'], nv: ['ctv'] };
var VP_TEN_LOAI = { nv: 'Nhân viên', tn: 'Trưởng nhóm', ctv: 'Cộng tác viên' };
var VP_O_NG = { ten_nguoi: 'vp_ng_ten', so_cccd: 'vp_ng_cccd', ten_dang_nhap: 'vp_ng_dn', sdt: 'vp_ng_sdt', nhom: 'vp_ng_doi', ten_tuyen: 'vp_ng_tt',
                mat_khau: 'vp_ng_mk', mat_khau_cua_toi: 'vp_ng_mk_toi', loai: 'vp_ng_loai' };
var VP_MUC_NG = {
  tai_khoan_quyen: { vai: 'qt', nut: '➕ Thêm người', chi: 'Mục này chỉ quản trị dùng được.',
    goi_y: '👉 Thêm người: bấm <b>➕ Thêm người</b>. Sửa, khoá, đặt lại mật khẩu: bấm nút ở dòng của người đó.' },
  doi_cua_toi: { vai: 'tn', nut: '➕ Thêm thành viên', chi: 'Mục này dành cho trưởng nhóm.',
    goi_y: '👉 Thêm người vào đội mình: bấm <b>➕ Thêm thành viên</b>. Ai quên mật khẩu: <b>🔑 Đặt lại</b>. Người nghỉ việc: <b>🔒 Khoá</b> '
      + '(không xoá — mở lại được).' },
  ctv_cua_toi: { vai: 'nv', nut: '➕ Thêm cộng tác viên', chi: 'Mục này dành cho nhân viên Vận hành.',
    goi_y: '👉 Thêm cộng tác viên của bạn: bấm <b>➕ Thêm cộng tác viên</b>. Họ chỉ xem được người mình tuyển và giờ làm, không sửa được gì.' }
};
function vpVaiToi_(tk) {
  if (!tk) return '';
  if (tk.la_quan_tri) return 'qt';
  if (tk.phong !== undefined && tk.phong !== 'van_hanh') return '';
  return tk.la_truong_nhom ? 'tn' : 'nv';
}
function vpNguoiCua_(khoa) {
  var ds = (vpTKQ.kq && vpTKQ.kq.ds) || [];
  for (var i = 0; i < ds.length; i++) if (ds[i].khoa_tk === khoa) return ds[i];
  return null;
}
function vpTaoMk_() {
  var c = 'abcdefghjkmnpqrstuvwxyz23456789', s = '', so = [];
  try { so = Array.prototype.slice.call(window.crypto.getRandomValues(new Uint32Array(8))); } catch (e) {}
  for (var i = 0; i < 8; i++) s += c.charAt((so[i] !== undefined ? so[i] : Math.floor(Math.random() * 1e9)) % c.length);
  return s;
}
function vpHtmlOMk_(nhan) {
  return '<label class="vp-nhan" for="vp_ng_mk">' + nhan + ' <span class="vp-ghi-mo">— từ 6 ký tự</span></label>' +
    '<div class="vp-hang-nut vp-kem"><input class="vp-o-go" id="vp_ng_mk" autocomplete="off" autocapitalize="none">' +
    '<button type="button" class="vp-nut" data-ng="tao_mk">🎲 Tạo giúp</button></div><div class="vp-loi-o an" id="vp_ng_mk_loi"></div>';
}
/** Ô Đội: quản trị gõ / chọn đội đang có · trưởng nhóm, nhân viên: đội của mình (hai đội thì chọn). */
function vpHtmlODoi_(vai, gt) {
  var tk = vpTK_().tk || {}, cua = (tk.ds_nhom || []).map(function (g) { return String(g).toUpperCase(); });
  if (vai === 'qt') {
    var doi = vpDem_((vpTKQ.kq && vpTKQ.kq.ds) || [], 'nhom').join(', ').split(', ').filter(function (x, i, a) { return x && a.indexOf(x) === i; }).sort();
    return vpHtmlONM_('vp_ng_doi', 'Đội', 'chọn đội đang có hoặc gõ đội mới', gt || '', ' list="vp_ng_ds_doi" autocomplete="off"') +
      '<datalist id="vp_ng_ds_doi">' + doi.map(function (x) { return '<option value="' + vpThoat_(x) + '">'; }).join('') + '</datalist>';
  }
  if (cua.length > 1) {
    return '<label class="vp-nhan" for="vp_ng_doi">Đội</label><select class="vp-o-go" id="vp_ng_doi"><option value="">Chọn đội…</option>' +
      cua.map(function (g) { return '<option value="' + vpThoat_(g) + '">' + vpThoat_(g) + '</option>'; }).join('') + '</select><div class="vp-loi-o an" id="vp_ng_doi_loi"></div>';
  }
  return '<div class="vp-nhom-ghi">Đội: <b>' + vpThoat_(cua[0] || 'chưa có đội') + '</b> (đội của bạn)</div><div class="vp-loi-o an" id="vp_ng_doi_loi"></div>';
}
function vpChonBpThem_(bp) {
  bp = String(bp || '');
  if (bp && vpBpDinhLuong_(bp) && !(vpTKM.qd && vpTKM.qd.toi && vpTKM.qd.toi.luong_quan_tri)) {
    vpNG.chan = 'luong'; vpVeMuc_(); return;
  }
  vpNG.chan = '';
  vpNG.bp = bp || ''; vpNG.bpNM = {}; vpNG.bpMoi = false; vpNG.bpTim = ''; vpNG.bpLoiNM = '';
  ['vp_ng_ten', 'vp_ng_cccd', 'vp_ng_dn', 'vp_ng_sdt', 'vp_ng_doi', 'vp_ng_tt', 'vp_ng_mk', 'vp_ng_mk_toi'].forEach(function (id) { vpBaoO_(id, ''); });
  vpBaoChung_('vp_ng_loi', '');
  vpVeMuc_();
}
function vpHtmlHopNG_(vai) {
  var h = vpNG.hop, p = h.khoa ? (vpNguoiCua_(h.khoa) || {}) : {};
  if (vpMuc === 'tai_khoan_quyen' && h.viec === 'them' && vai === 'qt') return vpHtmlHopThemMoi_();
  var nut = '<div class="vp-loi an" id="vp_ng_loi" role="alert"></div><div class="vp-hang-nut"><button type="button" class="vp-nut-chinh" id="vp_ng_luu" data-ng="luu">';
  var huy = '<button type="button" class="vp-nut" data-ng="huy">';
  if (h.viec === 'khoa') {
    return '<section class="vp-the vp-hop"><div class="vp-nhom-ten">' + (p.khoa ? '🔓 Mở lại tài khoản của ' : '🔒 Khoá tài khoản của ') + vpThoat_(p.ten_nguoi) + '?</div>' +
      '<div class="vp-nhom-ghi">' + (p.khoa ? 'Người này đăng nhập lại được bằng mật khẩu cũ.'
        : 'Người này <b>không đăng nhập được nữa</b>, máy đang mở cũng bị đẩy ra ở lần bấm sau. Phiếu, sổ lao động, báo cáo cũ của họ <b>giữ nguyên</b>. '
          + 'Mở lại được bất cứ lúc nào.') + '</div>' + nut + (p.khoa ? '🔓 Mở lại' : '🔒 Khoá') + '</button>' + huy + 'Không, quay lại</button></div></section>';
  }
  if (h.viec === 'chuc') {
    var len = p.loai === 'nv';
    var cu = len ? ((vpTKQ.kq && vpTKQ.kq.ds) || []).filter(function (r) {
      return r.loai === 'tn' && p.nhom && r.nhom.split(', ').some(function (g) { return p.nhom.split(', ').indexOf(g) >= 0; });
    }).map(function (r) { return r.ten_nguoi; }) : [];
    return '<section class="vp-the vp-hop"><div class="vp-nhom-ten">' + (len ? '⬆ Cho ' : '⬇ Cho ') + vpThoat_(p.ten_nguoi) + (len ? ' lên trưởng nhóm' : ' về nhân viên') +
      (p.nhom ? ' (đội ' + vpThoat_(p.nhom) + ')' : '') + '?</div><div class="vp-nhom-ghi">' +
      (len ? 'Người này sẽ thấy cả đội và phân công đón được.' + (cu.length ? ' Đội đang có trưởng nhóm: <b>' + cu.map(vpThoat_).join(', ') +
        '</b> — người đó <b>vẫn là trưởng nhóm</b> cho tới khi bạn bấm ⬇ Về nhân viên.' : '')
        : 'Người này chỉ còn thấy nhà máy được giao, không phân công đón được nữa.') + '</div>' +
      nut + (len ? '⬆ Lên trưởng nhóm' : '⬇ Về nhân viên') + '</button>' + huy + 'Không, quay lại</button></div></section>';
  }
  if (h.viec === 'mk') {
    return '<section class="vp-the vp-hop"><div class="vp-nhom-ten">🔑 Đặt lại mật khẩu — ' + vpThoat_(p.ten_nguoi) + '</div>' +
      '<div class="vp-nhom-ghi">Mật khẩu cũ hết dùng được ngay. Máy nào đang đăng nhập tài khoản này sẽ bị đẩy ra.</div>' +
      vpHtmlOMk_('Mật khẩu mới') + nut + '🔑 Đặt lại</button>' + huy + 'Huỷ</button></div></section>';
  }
  var sua = h.viec === 'sua', ds = VP_LOAI_THEM[vai] || [];
  return '<section class="vp-the vp-hop"><div class="vp-nhom-ten">' + (sua ? '✏️ Sửa — ' + vpThoat_(p.ten_nguoi) : '➕ Thêm người') + '</div>' +
    (sua ? '<div class="vp-nhom-ghi">' + vpThoat_(p.ten_loai) + ' · ' + (p.so_cccd ? 'căn cước ' + vpThoat_(p.so_cccd) : 'tên đăng nhập ' + vpThoat_(p.ten_dang_nhap)) +
        '. Số căn cước, tên đăng nhập không sửa được ở đây.</div>'
      : ds.length > 1 ? '<div class="vp-nhan" id="vp_ng_loai_nhan">Người này là</div><div class="vp-chon" id="vp_ng_loai" role="group" aria-labelledby="vp_ng_loai_nhan">' +
        ds.map(function (l) { return '<button type="button" class="vp-nut" data-ng-loai="' + l + '" aria-pressed="' + (vpNG.loai === l) + '">' + VP_TEN_LOAI[l] + '</button>'; }).join('') +
        '</div><div class="vp-loi-o an" id="vp_ng_loai_loi"></div>'
      : '<div class="vp-nhom-ghi">Cộng tác viên chỉ xem được người mình tuyển và giờ làm của họ.</div>') +
    vpHtmlONM_('vp_ng_ten', 'Họ tên', '', p.ten_nguoi || '', ' autocomplete="off"') +
    (sua ? '' : vpHtmlONM_('vp_ng_cccd', 'Số căn cước', '12 số, dùng để đăng nhập', '', ' inputmode="numeric" autocomplete="off"') +
      '<div id="vp_ng_dn_khoi" class="' + (vpNG.loai === 'ctv' ? '' : 'an') + '">' +
      vpHtmlONM_('vp_ng_dn', 'Tên đăng nhập', 'chỉ khi cộng tác viên là công ty, không có căn cước', '', ' autocomplete="off" autocapitalize="none"') + '</div>') +
    vpHtmlONM_('vp_ng_sdt', 'Số điện thoại', '', p.sdt || '', ' inputmode="tel" autocomplete="off"') +
    (sua ? (vai === 'qt' && !p.nhieu_doi ? vpHtmlODoi_(vai, p.nhom) : '') : vpHtmlODoi_(vai, '')) +
    vpHtmlONM_('vp_ng_tt', 'Tên hay gõ ở ô "Người tuyển dụng"', 'nhiều tên thì cách nhau dấu phẩy', p.ten_tuyen || '', ' placeholder="Ví dụ: Lan, Chị Lan" autocomplete="off"') +
    (sua ? '' : vpHtmlOMk_('Mật khẩu')) +
    '<div class="vp-loi an" id="vp_ng_loi" role="alert"></div>' +
    '<div class="vp-tkm-nut-chinh"><button type="button" class="vp-nut-chinh" id="vp_ng_luu" data-ng="luu">💾 Lưu</button></div>' +
    '<div class="vp-tkm-nut-phu"><button type="button" class="vp-nut" data-ng="huy">Thôi</button></div></section>';
}
function vpHtmlXongNG_() {
  var x = vpNG.xong;
  return '<section class="vp-the"><div class="vp-nhom-ten">' + vpThoat_(x.tieu) + '</div>' +
    (x.canh && x.canh.length ? '<div class="vp-cho">⚠️ Đã lưu nhưng chưa dùng được ngay: ' + x.canh.map(vpThoat_).join('; ') + '. Mở ⚙ Tài khoản & quyền xem lý do.</div>' : '') +
    '<div class="vp-nhom-ghi">👉 Chép khung dưới gửi Zalo cho người này.</div><div class="vp-gui" id="vp_ng_gui">' + vpThoat_(x.chu) + '</div>' +
    '<div class="vp-cho"><b>Mật khẩu chỉ hiện lần này.</b> Đóng khung là không ai đọc lại được. Quên thì bấm 🔑 Đặt lại mật khẩu.</div>' +
    '<div class="vp-xong an" id="vp_ng_chep_bao" role="status"></div>' +
    '<div class="vp-hang-nut"><button type="button" class="vp-nut-chinh" data-ng="chep">📋 Chép để gửi</button>' +
    '<button type="button" class="vp-nut" data-ng="xong">Xong</button></div></section>';
}
function vpChonLoaiNG_(l) {
  vpNG.loai = l;
  var g = vpEl_('vp_ng_loai');
  if (g && g.querySelectorAll) [].forEach.call(g.querySelectorAll('[data-ng-loai]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-ng-loai') === l); });
  var k = vpEl_('vp_ng_dn_khoi');
  if (k) vpLop_(k, 'an', l !== 'ctv');
  vpBaoO_('vp_ng_loai', '');
}
function vpBamNG_(viec, khoa) {
  var vai = vpVaiToi_(vpTK_().tk);
  if (viec === 'them') {
    vpNG.hop = { viec: 'them' }; vpNG.loai = (VP_LOAI_THEM[vai] || ['nv'])[0]; vpNG.bao = ''; vpNG.chan = '';
    vpNG.bp = ''; vpNG.bpNM = {}; vpNG.bpMoi = false; vpNG.bpTim = ''; vpNG.bpLoiNM = '';
    vpVeMuc_();
  }
  else if (viec === 'sua' || viec === 'mk' || viec === 'khoa' || viec === 'chuc') { vpNG.hop = { viec: viec, khoa: khoa }; vpNG.bao = ''; vpNG.chan = ''; vpVeMuc_(); }
  else if (viec === 'huy') { vpNG.hop = null; vpNG.bp = ''; vpNG.bpNM = {}; vpNG.bpMoi = false; vpNG.chan = ''; vpVeMuc_(); }
  else if (viec === 'toi-luong') { vpNG.hop = null; vpNG.chan = ''; vpVeMuc_(); vpCuonToiLuong_(); }
  else if (viec === 'tao_mk') { var o = vpEl_('vp_ng_mk'); if (o) o.value = vpTaoMk_(); vpBaoO_('vp_ng_mk', ''); }
  else if (viec === 'chep' && vpNG.xong) vpChep_(vpNG.xong.chu, 'vp_ng_gui', 'vp_ng_chep_bao');
  else if (viec === 'xong') {
    vpNG.xong = null; vpTKQ.kq = null;
    if (vpMuc === 'tai_khoan_quyen') { vpTKM.qd = null; vpTKM.qdLoi = ''; vpLayQD_(); }
    vpVeMuc_();
  }
  else if (viec === 'luu' && !vpNG.gui && vpNG.hop) vpLuuNG_(vai);
}
function vpLuuNG_(vai) {
  var h = vpNG.hop, p = h.khoa ? (vpNguoiCua_(h.khoa) || {}) : {}, b;
  Object.keys(VP_O_NG).forEach(function (k) { vpBaoO_(VP_O_NG[k], ''); });
  vpBaoChung_('vp_ng_loi', '');
  if (h.viec === 'khoa') b = { hanh_dong: 'tk_khoa', khoa_tk: h.khoa, khoa: !p.khoa };
  else if (h.viec === 'chuc') b = { hanh_dong: 'tk_chuc', khoa_tk: h.khoa, len: p.loai === 'nv' };
  else if (h.viec === 'them' && typeof vpMuc !== 'undefined' && vpMuc === 'tai_khoan_quyen' && vai === 'qt') {
    var bp = vpNG.bp || '', info = vpBpInfo_(bp), mk2 = vpGiaO_('vp_ng_mk');
    if (!bp || !info) { vpBaoChung_('vp_ng_loi', 'Chưa chọn bộ phận.'); return; }
    if (mk2.length < 6) { vpBaoO_('vp_ng_mk', 'Mật khẩu phải từ 6 ký tự. Bấm 🎲 để máy tạo giúp.'); return; }
    var ten2 = vpGiaO_('vp_ng_ten').trim();
    if (!ten2) { vpBaoO_('vp_ng_ten', 'Chưa gõ họ tên.'); return; }
    var coViec = !!info[2], nmArr = [], mkToi = '';
    if (coViec) {
      var deptMoi = info[2];
      if (vpBpCanNM_(deptMoi)) {
        if (vpNG.bpMoi) nmArr = ['*'];
        else {
          var kq0 = vpTKM.qd || { nha_may: [] }, ds0 = adgDsNhaMay_(kq0, null);
          ds0.forEach(function (x) {
            var ma = String(x.ma).toUpperCase();
            if (vpNG.bpNM && (vpNG.bpNM[ma] || vpNG.bpNM[String(x.ma).toLowerCase()])) nmArr.push(ma);
          });
          if (!nmArr.length) { vpNG.bpLoiNM = 'Tích ít nhất một nhà máy, hoặc chọn Mọi nhà máy.'; vpVeMuc_(); return; }
        }
      }
      mkToi = vpGiaO_('vp_ng_mk_toi');
      if (!mkToi) { vpBaoO_('vp_ng_mk_toi', 'Gõ mật khẩu của bạn.'); vpVeMuc_(); return; }
    }
    b = { hanh_dong: 'tk_them', ten_nguoi: ten2, sdt: vpGiaO_('vp_ng_sdt').trim(), ten_tuyen: vpGiaO_('vp_ng_tt').trim(),
          loai: bp, so_cccd: vpGiaO_('vp_ng_cccd').replace(/\D/g, ''), mat_khau: mk2, nhom: vpGiaO_('vp_ng_doi').trim() };
    if (bp === 'ctv') b.ten_dang_nhap = vpGiaO_('vp_ng_dn').trim();
    if (coViec) {
      b.viec = [{ goi: info[2], truong: false, nha_may: nmArr.join(', ') }];
      b.mat_khau_cua_toi = mkToi;
    }
  }
  else {
    var mk = vpGiaO_('vp_ng_mk');
    if (h.viec !== 'sua' && mk.length < 6) { vpBaoO_('vp_ng_mk', 'Mật khẩu phải từ 6 ký tự. Bấm 🎲 để máy tạo giúp.'); return; }
    if (h.viec === 'mk') b = { hanh_dong: 'tk_dat_mk', khoa_tk: h.khoa, mat_khau: mk };
    else {
      var ten = vpGiaO_('vp_ng_ten').trim();
      if (!ten) { vpBaoO_('vp_ng_ten', 'Chưa gõ họ tên.'); return; }
      b = { hanh_dong: h.viec === 'sua' ? 'tk_sua' : 'tk_them', ten_nguoi: ten, sdt: vpGiaO_('vp_ng_sdt').trim(), ten_tuyen: vpGiaO_('vp_ng_tt').trim() };
      // Ô đội có trên hộp khi: quản trị (trừ người hai đội lúc sửa) · thêm người mà mình ở hai đội (chọn). Một đội → máy chủ tự lấy.
      var nhieuDoi = ((vpTK_().tk || {}).ds_nhom || []).length > 1;
      if (vai === 'qt' ? !(h.viec === 'sua' && p.nhieu_doi) : h.viec === 'them' && nhieuDoi) b.nhom = vpGiaO_('vp_ng_doi').trim();
      if (h.viec === 'sua') b.khoa_tk = h.khoa;
      else {
        b.loai = vpNG.loai; b.so_cccd = vpGiaO_('vp_ng_cccd').replace(/\D/g, ''); b.mat_khau = mk;
        if (vpNG.loai === 'ctv') b.ten_dang_nhap = vpGiaO_('vp_ng_dn').trim();
      }
    }
  }
  vpNG.gui = true;
  var nut = vpEl_('vp_ng_luu'), chuNut = nut ? nut.textContent : '';
  if (nut) { nut.disabled = true; nut.textContent = '⏳ Đang lưu… có khi phải chờ vài chục giây'; }
  var mkGui = b.mat_khau;
  vpGoi_(b).then(function (kq) {
    if (kq && kq.ok) {
      vpNG.hop = null;
      if (b.hanh_dong === 'tk_them' || b.hanh_dong === 'tk_dat_mk') {
        var t = kq.tai_khoan || {};
        vpNG.xong = { tieu: (b.hanh_dong === 'tk_them' ? '✅ Đã thêm ' : '✅ Đã đặt lại mật khẩu cho ') + (t.ten_nguoi || b.ten_nguoi || p.ten_nguoi || ''),
                      chu: 'Trang chủ: ' + (kq.link || '') + '\nTên đăng nhập: ' + (t.ten_dang_nhap || '') + '\nMật khẩu: ' + mkGui, canh: kq.canh_bao || [] };
      } else {
        vpNG.bao = b.hanh_dong === 'tk_khoa' ? (b.khoa ? '✅ Đã khoá ' : '✅ Đã mở lại ') + (p.ten_nguoi || '')
          : b.hanh_dong === 'tk_chuc' ? '✅ ' + (p.ten_nguoi || '') + (b.len ? ' đã là trưởng nhóm' : ' đã về nhân viên') : '✅ Đã lưu ' + b.ten_nguoi;
        vpTKQ.kq = null;
      }
      if (typeof vpMuc !== 'undefined' && vpMuc === 'tai_khoan_quyen') { vpTKM.qd = null; vpTKM.qdLoi = ''; }
      vpVeMuc_();
      return;
    }
    if (kq && kq.ma === 'HET_PHIEN') return;
    if (kq && kq.o && VP_O_NG[kq.o] && vpEl_(VP_O_NG[kq.o] + '_loi')) vpBaoO_(VP_O_NG[kq.o], kq.loi);
    else vpBaoChung_('vp_ng_loi', vpCauLoi368_(kq));
  }, function () {
    vpBaoChung_('vp_ng_loi', 'Không nối được máy chủ — chưa chắc đã lưu. Bấm Huỷ rồi 🔄 Lấy lại để xem; thêm lại người trùng số căn cước thì máy chủ tự từ chối.');
  }).then(function () {
    vpNG.gui = false;
    var n = vpEl_('vp_ng_luu');
    if (n) { n.disabled = false; n.textContent = chuNut; }
  });
}
/* ============================================================
 * PHIẾU P7 — phần người: màn Tài khoản (q_doc) + màn Ai được làm gì (ai-duoc-gi.js)
 * ============================================================
 * Dùng chung cho hai màn: tên việc, mức, nhóm lương, cách tính "thấy lương" và xem trước.
 * Trang chỉ vẽ đúng thứ máy chủ trả (sua_duoc, vi_sao, toi); máy chủ vẫn xét lại mỗi cú.
 */
var ADG_MUC_TEN = { minh: 'Của mình', nha_may: 'Nhà máy mình phụ trách', doi: 'Đội mình', tat_ca: 'Mọi nhà máy' };
var ADG_GHI_DOI = 'Chỉ nhà máy của đội người đó. Không ở đội nào thì không thấy gì.';
function adgChucNang_(ma) {
  return (typeof VP_CHUC_NANG !== 'undefined' && VP_CHUC_NANG && VP_CHUC_NANG[ma]) || null;
}
function adgBac_(m) { var ds = ['minh', 'nha_may', 'doi', 'tat_ca']; var i = ds.indexOf(m); return i < 0 ? 0 : i; }
function adgTenViec_(ma) { var c = adgChucNang_(ma); return c && c.ten ? c.ten : String(ma || ''); }
function adgMucCua_(ma) { var c = adgChucNang_(ma); return c && c.muc ? c.muc.slice() : []; }
function adgMucDau_(ma) { var ds = adgMucCua_(ma); return ds.length ? ds[0] : 'minh'; }
function adgLaChiQT_(ma) { var c = adgChucNang_(ma); return !!(c && c.qt); }
function adgLaNhomLuong_(ma) { var c = adgChucNang_(ma); return !!(c && c.luong); }
function adgNhanMuc_(m) { return ADG_MUC_TEN[m] || m; }
function adgTachGoi_(goi) {
  var s = String(goi == null ? '' : goi).trim();
  if (s.indexOf('cn:') !== 0) return { kind: 'bp', ma: s.toLowerCase() };
  var p = s.substring(3).split('='), ma = String(p[0] || '').toLowerCase();
  var muc = p.length > 1 ? String(p[1]).toLowerCase() : adgMucDau_(ma);
  return { kind: 'cn', ma: ma, muc: muc };
}
function adgGoiCN_(ma, muc) { return 'cn:' + ma + (muc && muc !== adgMucDau_(ma) ? '=' + muc : ''); }
function adgNmList_(s) {
  var ra = [];
  String(s == null ? '' : s).split(/[,;\n]/).forEach(function (x) {
    x = String(x).trim().toUpperCase();
    if (x && ra.indexOf(x) < 0) ra.push(x);
  });
  return ra;
}
function adgTenNM_(ma, kq) {
  var ds = (kq && kq.nha_may) || [];
  for (var i = 0; i < ds.length; i++) if (String(ds[i].ma).toUpperCase() === String(ma).toUpperCase()) return ds[i].ten || ds[i].ma;
  return String(ma);
}
function adgDsNMChu_(nm, kq) {
  if (!nm || !nm.length) return '';
  if (nm.indexOf('*') >= 0) return 'mọi nhà máy';
  return nm.map(function (m) { return adgTenNM_(m, kq); }).join(', ');
}
function adgDsNhaMay_(kq, p) {
  var ra = [], thay = {};
  ((kq && kq.nha_may) || []).forEach(function (x) {
    var ma = String(x.ma || '').toUpperCase(); if (!ma || ma === '*' || thay[ma]) return;
    thay[ma] = 1; ra.push({ ma: ma, ten: x.ten || ma, dang_dung: x.dang_dung !== false });
  });
  ((p && p.suat) || []).forEach(function (s) {
    adgNmList_(s.nha_may).forEach(function (ma) {
      if (ma === '*' || thay[ma]) return;
      thay[ma] = 1; ra.push({ ma: ma, ten: ma, dang_dung: true });
    });
  });
  return ra;
}
function adgTenNhaMayPanel_(ds) {
  var dem = {}, ra = {};
  ds.forEach(function (x) { var k = String(x.ten || x.ma).trim().toLowerCase(); dem[k] = (dem[k] || 0) + 1; });
  ds.forEach(function (x) {
    var ten = x.ten || x.ma, k = String(ten).trim().toLowerCase();
    ra[x.ma] = dem[k] > 1 ? ten + ' (' + x.ma + ')' : ten;
  });
  return ra;
}
function adgBpMap_(kq) {
  var ra = {};
  ((kq && kq.bo_phan) || []).forEach(function (b) { ra[String(b.ma).toLowerCase()] = b; });
  return ra;
}
function adgMapQuyen_(v) {
  var ra = {};
  if (!v) return ra;
  if (typeof v === 'string') {
    v.split(';').forEach(function (x) {
      var p = String(x).split('=');
      if (p.length === 2 && String(p[0]).trim()) ra[String(p[0]).trim().toLowerCase()] = String(p[1]).trim().toLowerCase();
    });
    return ra;
  }
  Object.keys(v).forEach(function (k) { if (k) ra[String(k).toLowerCase()] = String(v[k]).toLowerCase(); });
  return ra;
}
function adgMapSangChuoi_(m) {
  return Object.keys(m || {}).filter(function (k) { return m[k]; }).map(function (k) { return k + '=' + m[k]; }).join('; ');
}
function adgGiongMap_(a, b) {
  var ka = Object.keys(a || {}).filter(function (k) { return a[k]; }).sort();
  var kb = Object.keys(b || {}).filter(function (k) { return b[k]; }).sort();
  if (ka.length !== kb.length) return false;
  for (var i = 0; i < ka.length; i++) if (ka[i] !== kb[i] || a[ka[i]] !== b[kb[i]]) return false;
  return true;
}
function adgThemViec_(cn, ma, muc, nm) {
  var cMuc = adgMucCua_(ma);
  var nm0 = (nm || []).map(function (x) { return String(x).toUpperCase(); }).filter(function (x) { return !!x; });
  if (adgLaNhomLuong_(ma)) {
    if (!nm0.length) return;
    var het = nm0.indexOf('*') >= 0;
    if (!het && muc === 'tat_ca') { if (cMuc.indexOf('nha_may') < 0) return; muc = 'nha_may'; }
    if (het && cMuc.indexOf('tat_ca') >= 0) muc = 'tat_ca';
  }
  if (!cn[ma]) cn[ma] = { muc: muc, nm: [] };
  var c = cn[ma];
  if (adgBac_(muc) > adgBac_(c.muc)) c.muc = muc;
  if (muc === 'minh') return;
  (muc === 'tat_ca' ? ['*'] : nm0).forEach(function (m) { if (c.nm.indexOf(m) < 0) c.nm.push(m); });
}
function adgThemBoPhan_(cn, bp, ma, truong, nm) {
  var b = bp[ma]; if (!b) return;
  var q = adgMapQuyen_(b.quyen), qt = adgMapQuyen_(b.quyen_truong);
  Object.keys(q).forEach(function (k) { adgThemViec_(cn, k, q[k], nm); });
  if (truong) Object.keys(qt).forEach(function (k) { adgThemViec_(cn, k, qt[k], nm); });
}
function adgQuyenSau_(kq, p, them, bo) {
  var bp = adgBpMap_(kq), rows = [];
  (p.suat || []).forEach(function (s) {
    var g = adgTachGoi_(s.goi);
    rows.push({ kind: g.kind, ma: g.ma, muc: g.muc, truong: !!s.truong, nm: adgNmList_(s.nha_may) });
  });
  (bo || []).forEach(function (b) {
    var g = adgTachGoi_(b.goi);
    for (var i = rows.length - 1; i >= 0; i--) {
      if (rows[i].kind !== g.kind || rows[i].ma !== g.ma) continue;
      if (g.kind === 'cn' && rows[i].muc !== g.muc) continue;
      rows.splice(i, 1);
    }
  });
  (them || []).forEach(function (t) {
    var g = adgTachGoi_(t.goi);
    if (g.kind === 'cn' && g.muc === adgMucDau_(g.ma) && t.muc) g.muc = t.muc;
    for (var i = rows.length - 1; i >= 0; i--) {
      if (rows[i].kind !== g.kind || rows[i].ma !== g.ma) continue;
      if (g.kind === 'cn' && rows[i].muc !== g.muc) continue;
      rows.splice(i, 1);
    }
    rows.push({ kind: g.kind, ma: g.ma, muc: g.muc, truong: !!t.truong, nm: adgNmList_(t.nha_may) });
  });
  var cn = {};
  if (p.qt) {
    Object.keys((typeof VP_CHUC_NANG !== 'undefined' && VP_CHUC_NANG) || {}).forEach(function (ma) {
      if (!adgLaNhomLuong_(ma)) adgThemViec_(cn, ma, 'tat_ca', ['*']);
    });
    var coLuong = rows.some(function (r) { return r.kind === 'cn' && r.ma === 'luong_quan_tri' && r.nm.indexOf('*') >= 0; });
    if (coLuong) Object.keys((typeof VP_CHUC_NANG !== 'undefined' && VP_CHUC_NANG) || {}).forEach(function (ma) {
      if (adgLaNhomLuong_(ma)) adgThemViec_(cn, ma, 'tat_ca', ['*']);
    });
  } else if (p.phong !== 'Đối tác' && p.phong !== 'Chưa rõ phòng') {
    adgThemBoPhan_(cn, bp, 'tuyen_dung', false, []);
  } else if (p.phong === 'Đối tác') {
    adgThemBoPhan_(cn, bp, 'cong_tac_vien', false, []);
  }
  rows.forEach(function (r) {
    if (r.kind === 'bp') adgThemBoPhan_(cn, bp, r.ma, r.truong, r.nm);
    else if (p.qt || !adgLaChiQT_(r.ma)) adgThemViec_(cn, r.ma, r.muc, r.nm);
  });
  if (p && p.luong_pc && p.luong_pc.length) adgThemViec_(cn, 'phu_trach_luong', 'nha_may', p.luong_pc);
  return cn;
}
function adgLaLuongThang_(ma) {
  var c = adgChucNang_(ma);
  return !!(c && c.luong && (ma === 'luong_quan_tri' || c.bo_phan === 'Kế toán'));
}
function adgLaLuongTuan_(ma) { return ma === 'phu_trach_luong'; }
function adgLuongNhom_(cn, la) {
  var ra = { all: false, list: [] };
  Object.keys(cn || {}).forEach(function (ma) {
    if (!la(ma)) return;
    var x = cn[ma]; if (!x) return;
    if (x.muc === 'tat_ca' || (x.nm || []).indexOf('*') >= 0) { ra.all = true; return; }
    (x.nm || []).forEach(function (m) { if (m !== '*' && ra.list.indexOf(m) < 0) ra.list.push(m); });
  });
  return ra;
}
function adgLuongSau_(cn) {
  return { thang: adgLuongNhom_(cn, adgLaLuongThang_), tuan: adgLuongNhom_(cn, adgLaLuongTuan_) };
}
function adgChenhLuong_(truoc, sau, kq) {
  var them = [], bot = [];
  if (truoc.all) {
    if (sau.all) return { them: them, bot: bot };
    var tatCa = ((kq && kq.nha_may) || []).map(function (x) { return String(x.ma).toUpperCase(); });
    bot = tatCa.filter(function (m) { return sau.list.indexOf(m) < 0; });
    if (!bot.length) bot = ['*'];
    return { them: them, bot: bot };
  }
  if (sau.all) return { them: ['*'], bot: bot };
  sau.list.forEach(function (m) { if (truoc.list.indexOf(m) < 0) them.push(m); });
  truoc.list.forEach(function (m) { if (sau.list.indexOf(m) < 0) bot.push(m); });
  return { them: them, bot: bot };
}
function adgCauLuong_(ten, luong, se, kq) {
  if (!(kq && kq.toi && kq.toi.qt)) return '';
  var L = (luong && luong.thang && luong.tuan) ? luong : { thang: luong || { all: false, list: [] }, tuan: { all: false, list: [] } };
  var chu = function (x) { return x.all ? 'mọi nhà máy' : (x.list && x.list.length ? adgDsNMChu_(x.list, kq) : ''); };
  var a = chu(L.thang), b = chu(L.tuan);
  var cu = se && (typeof vpQuyen_ !== 'function' || !vpQuyen_());
  if (cu) {
    var p2 = [];
    if (a) p2.push(ten + ' sẽ được xem lương tháng ở ' + a);
    if (b) p2.push(ten + ' sẽ chỉ được xem lương tuần và chuyển lương ở ' + b);
    if (!p2.length) return ten + ' sẽ không được xem lương ở đâu khi hệ dùng cách này.';
    return p2.join('. ') + ' khi hệ dùng cách này.';
  }
  if (!a && !b) return ten + (se ? ' sẽ không được xem lương ở đâu.' : ' không được xem lương ở đâu.');
  var p1 = [];
  if (a) p1.push(ten + (se ? ' sẽ được xem lương tháng' : ' được xem lương tháng') + ' ở ' + a);
  if (b) p1.push(ten + (se ? ' sẽ chỉ được xem lương tuần và chuyển lương' : ' chỉ được xem lương tuần và chuyển lương') + ' ở ' + b);
  return p1.join('. ') + '.';
}
function adgMoTaSuat_(s, kq) {
  var g = adgTachGoi_(s.goi), nm = adgNmList_(s.nha_may), chuNM = adgDsNMChu_(nm, kq);
  if (g.kind === 'cn') {
    var ten = adgTenViec_(g.ma), phu = '';
    if (g.muc !== 'nha_may') phu += ' · ' + adgNhanMuc_(g.muc);
    if (g.muc === 'nha_may' && chuNM) phu += ' ở ' + chuNM;
    return 'Bật riêng: ' + ten + phu;
  }
  var b = adgBpMap_(kq)[g.ma];
  if (!adgCanNM_(kq, { loai: 'them', goi: g.ma })) chuNM = '';
  return (b ? b.ten : g.ma) + (s.truong ? ' · trưởng' : '') + (chuNM ? ' ở ' + chuNM : '');
}
function adgMoTaThem_(t, kq, coBatRieng) {
  var g = adgTachGoi_(t.goi), nm = adgNmList_(t.nha_may), chuNM = adgDsNMChu_(nm, kq), phu = '';
  if (g.kind === 'cn') {
    if (g.muc !== 'nha_may') phu += ' · ' + adgNhanMuc_(g.muc);
    if (g.muc === 'nha_may' && chuNM) phu += ' ở ' + chuNM;
    return (coBatRieng ? 'Bật riêng: ' : '') + adgTenViec_(g.ma) + phu;
  }
  var b = adgBpMap_(kq)[g.ma];
  if (!adgCanNM_(kq, { loai: 'them', goi: g.ma })) chuNM = '';
  return (b ? b.ten : g.ma) + (t.truong ? ' · trưởng' : '') + (chuNM ? ' ở ' + chuNM : '');
}
function adgQuyenTruongCuaBp_(b, kq) {
  var m = adgMapQuyen_(b && b.quyen_truong), theo = {};
  Object.keys(m).forEach(function (k) {
    if (!theo[m[k]]) theo[m[k]] = [];
    theo[m[k]].push(adgTenViec_(k));
  });
  var ms = Object.keys(theo).sort(function (a, b2) { return adgBac_(a) - adgBac_(b2); });
  if (!ms.length) return 'Bộ phận này không có thêm việc riêng cho trưởng.';
  return ms.map(function (mm) {
    return '<div class="vp-adg-dong"><span class="vp-adg-muc">' + vpThoat_(adgNhanMuc_(mm) + ':') + '</span> ' +
      vpThoat_(theo[mm].join(', ')) + '</div>';
  }).join('');
}
function adgCanNM_(kq, panel) {
  if (!panel) return false;
  if (panel.loai === 'them' || panel.loai === 'sua') {
    var goi = String(panel.goi || '');
    if (goi.indexOf('cn:') === 0) {
      var g = adgTachGoi_(goi);
      return g.muc === 'nha_may' || adgLaNhomLuong_(g.ma);
    }
    var b = adgBpMap_(kq)[goi.toLowerCase()];
    if (!b) return false;
    var q = adgMapQuyen_(b.quyen), qt = adgMapQuyen_(b.quyen_truong);
    var co = false;
    [q, qt].forEach(function (m) {
      Object.keys(m).forEach(function (k) { if (m[k] === 'nha_may' || adgLaNhomLuong_(k)) co = true; });
    });
    return co;
  }
  if (panel.loai === 'rieng') {
    if (!panel.maCN) return false;
    return panel.muc === 'nha_may' || adgLaNhomLuong_(panel.maCN);
  }
  return false;
}
function adgTenNguoiDoi_(p, kq) {
  var ten = p.ten || '(chưa đặt tên)', trung = 0;
  (kq.nguoi || []).forEach(function (x) { if ((x.ten || '(chưa đặt tên)') === ten) trung++; });
  if (trung < 2) return ten;
  var sc = String(p.so_che || ''), m = /(\d{4})$/.exec(sc), k = String(p.khoa_tk || '').replace(/\D/g, '');
  var duoi = m ? m[1] : (k.length >= 4 ? k.slice(-4) : sc);
  return ten + (duoi ? ' (…' + duoi + ')' : '');
}
function adgNguoiDoiTheo_(kq, bpMa, thayQuyen, thayTruong) {
  var ra = [], thay = {};
  (kq.nguoi || []).forEach(function (p) {
    var khoa = String(p.khoa_tk || p.ten || ''), co = false;
    if (thay[khoa]) return;
    if (bpMa === 'tuyen_dung' && !p.qt && p.phong !== 'Đối tác' && p.phong !== 'Chưa rõ phòng') co = true;
    if (bpMa === 'cong_tac_vien' && p.phong === 'Đối tác') co = true;
    (p.suat || []).forEach(function (s) {
      var g = adgTachGoi_(s.goi);
      if (g.kind !== 'bp' || g.ma !== bpMa) return;
      if (thayQuyen || (thayTruong && s.truong)) co = true;
    });
    if (co) { thay[khoa] = 1; ra.push(adgTenNguoiDoi_(p, kq)); }
  });
  return ra;
}

/** Vẽ chữ "Mai · Đang dùng được" + tên trùng kèm 4 số cuối (khi cần). */
function vpTkmThemDuoi4_(p, kq) {
  var ten = p.ten || '(chưa đặt tên)', trung = 0;
  (kq.nguoi || []).forEach(function (x) { if ((x.ten || '(chưa đặt tên)') === ten) trung++; });
  if (trung < 2) return vpThoat_(ten);
  var sc = String(p.so_che || ''), m = /(\d{4})$/.exec(sc), k = String(p.khoa_tk || '').replace(/\D/g, '');
  var duoi = m ? m[1] : (k.length >= 4 ? k.slice(-4) : sc);
  return vpThoat_(ten) + (duoi ? ' <span class="vp-ghi-mo">(…' + vpThoat_(duoi) + ')</span>' : '');
}
function vpTkmDuoi4_(p) {
  var sc = String(p.so_che || ''), m = /(\d{4})$/.exec(sc);
  if (m) return m[1];
  var k = String(p.khoa_tk || '').replace(/\D/g, '');
  return k.length >= 4 ? k.slice(-4) : '';
}

var vpTKM = { ve: '', qd: null, qdDang: false, qdLoi: '', qdLan: 0, qdLai: false, tim: '', panel: null, xemTen: {}, mkChuaCo: '', bang: false, quay: '', buocSig: '' };

function vpTkmVe_() { try { return localStorage.getItem(typeof VP_KHOA_VE !== 'undefined' ? VP_KHOA_VE : 'phien_ds_v3') || ''; } catch (e) { return ''; } }
function vpTkmQuen_() {
  vpTKM.qd = null; vpTKM.qdDang = false; vpTKM.qdLoi = ''; vpTKM.qdLai = false; vpTKM.tim = ''; vpTKM.panel = null; vpTKM.xemTen = {}; vpTKM.mkChuaCo = '';
  vpTKM.qdLan = (vpTKM.qdLan || 0) + 1; vpTKM.bang = false;
}
function vpLayQD_(ep) {
  if (vpTKM.qdDang) { if (ep) vpTKM.qdLai = true; return; }
  if (typeof vpGoi_ !== 'function' || typeof TOKEN_API === 'undefined') { vpTKM.qdLoi = 'Trang thiếu tệp cau-hinh.js hoặc goi-may-chu.js — báo quản trị.'; return; }
  var ve = vpTkmVe_(), qluc = vpTKM.ve, lan = (vpTKM.qdLan || 0) + 1;
  vpTKM.qdLan = lan; vpTKM.qdDang = true; vpTKM.qdLoi = '';
  vpGoi_({ hanh_dong: 'q_doc' }).then(function (kq) {
    if (lan !== vpTKM.qdLan) return;
    if (kq && kq.ok) vpTKM.qd = kq;
    else if (kq && kq.ma === 'HET_PHIEN') return;
    else vpTKM.qdLoi = vpCauLoi_(kq);
  }, function (e) {
    if (lan !== vpTKM.qdLan) return;
    vpTKM.qdLoi = vpCauLoi_(e);
  }).then(function () {
    if (lan !== vpTKM.qdLan) return;
    vpTKM.qdDang = false;
    if (ve !== vpTkmVe_() || qluc !== vpTKM.ve) { vpVeLai_(); return; }
    if (vpTKM.qdLai) { vpTKM.qdLai = false; vpLayQD_(); return; }
    vpVeLai_();
  });
}
function vpTkmNguoi_(khoa) {
  var ds = (vpTKM.qd && vpTKM.qd.nguoi) || [];
  for (var i = 0; i < ds.length; i++) if (ds[i].khoa_tk === khoa) return ds[i];
  return null;
}
function vpTkmTk_(khoa) {
  var ds = (vpTKQ.kq && vpTKQ.kq.ds) || [];
  for (var i = 0; i < ds.length; i++) if (ds[i].khoa_tk === khoa) return ds[i];
  return null;
}
/** Người mở lương (quản trị có cn:luong_quan_tri ở mọi nhà máy) — để nói "Phần lương do Dương mở." */
function vpTkmNguoiMoLuong_(kq) {
  var ds = (kq && kq.nguoi) || [];
  for (var i = 0; i < ds.length; i++) {
    var p = ds[i];
    if (!p.qt) continue;
    for (var j = 0; j < (p.suat || []).length; j++) {
      var s = p.suat[j];
      if (s.goi === 'cn:luong_quan_tri' && adgNmList_(s.nha_may).indexOf('*') >= 0) return p.ten || '(chưa đặt tên)';
    }
  }
  return '';
}
function vpTkmCoLuongQT_(p) {
  var ds = (p && p.suat) || [];
  for (var i = 0; i < ds.length; i++) if (ds[i].goi === 'cn:luong_quan_tri' && adgNmList_(ds[i].nha_may).indexOf('*') >= 0) return true;
  return false;
}
function vpTkmCoMotSuat_(p, goi) {
  var ds = (p && p.suat) || [];
  for (var i = 0; i < ds.length; i++) if (ds[i].goi === goi) return true;
  return false;
}
function vpTkmCNHienCo_(kq, p, ma) {
  var cn = adgQuyenSau_(kq, p, [], []), x = cn[ma];
  if (!x) return { khoa: false, nhan: '' };
  var mucs = adgMucCua_(ma), maxB = -1;
  mucs.forEach(function (m) { var b = adgBac_(m); if (b > maxB) maxB = b; });
  if (adgBac_(x.muc) >= maxB) return { khoa: true, nhan: 'đã có' };
  return { khoa: false, nhan: 'đang có: ' + adgNhanMuc_(x.muc) };
}
function vpBpDinhLuong_(ma) {
  var bp = (typeof VP_BO_PHAN !== 'undefined' && VP_BO_PHAN && VP_BO_PHAN[String(ma || '').toLowerCase()]) || null;
  if (!bp) return false;
  var ds = (bp.quyen || []).concat(bp.quyen_truong || []);
  for (var i = 0; i < ds.length; i++) {
    var c = adgChucNang_(ds[i]);
    if (c && c.luong) return true;
  }
  return false;
}
function vpCauKhoaLuong_(kq) {
  var toi = (kq && kq.toi) || {}, ten = vpTkmNguoiMoLuong_(kq);
  var cau = toi.tu_bat_luong ? 'Phải có một quản trị xem được lương trước. Về đầu màn, bấm Có ở tên bạn.'
    : ten ? 'Phần này do ' + ten + ' mở. Nhờ ' + ten + '.'
    : 'Phần này do quản trị có quyền xem lương mở. Nhờ quản trị đó.';
  return { cau: cau, di: !!toi.tu_bat_luong };
}
function vpCuonToiLuong_() {
  if (typeof window !== 'undefined' && window.scrollTo) window.scrollTo(0, 0);
}
function vpCuonToiThe_(khoa) {
  if (!khoa || typeof document === 'undefined') return;
  var ds = null;
  try { ds = document.querySelectorAll ? document.querySelectorAll('#vp_tkm_ds .vp-tkm-the') : null; } catch (e) { ds = null; }
  if (!ds) return;
  for (var i = 0; i < ds.length; i++) {
    if (ds[i].getAttribute && ds[i].getAttribute('data-khoa') === String(khoa)) {
      if (ds[i].scrollIntoView) ds[i].scrollIntoView({ block: 'start' });
      return;
    }
  }
}
function vpNhomChucNang_(ds) {
  var bp = (typeof VP_BO_PHAN !== 'undefined' && VP_BO_PHAN) || {}, ra = [], da = {}, con = (ds || []).slice();
  Object.keys(bp).forEach(function (ma) {
    var ten = bp[ma].ten || ma, ds2 = [];
    con.forEach(function (x) { var c = adgChucNang_(x); if (c && c.bo_phan === ten) { ds2.push(x); da[x] = 1; } });
    if (ds2.length) ra.push({ ten: ten, ds: ds2 });
  });
  var le = con.filter(function (x) { return !da[x]; });
  if (le.length) ra.push({ ten: 'Khác', ds: le });
  return ra;
}
function vpTkmChanHtml_(kq, panel) {
  if (!panel || panel.chan !== 'luong') return '';
  var k = vpCauKhoaLuong_(kq);
  return '<div class="c-loi-o vp-tkm-chan" role="alert" id="vp_tkm_chan" style="overflow-wrap:anywhere">' + vpThoat_(k.cau) + '</div>' +
    (k.di ? '<div class="vp-tkm-chan-nut"><button type="button" class="vp-nut" data-tkm="toi-luong">Về phần xem lương</button></div>' : '');
}
function vpTkmTruongGiaiThich_(kq, maBp) {
  var b = adgBpMap_(kq)[maBp], tenBp = b ? b.ten : maBp;
  return '<div class="vp-ghi-mo" style="overflow-wrap:anywhere">Trưởng ' + vpThoat_(tenBp) + ' làm thêm được:' +
    adgQuyenTruongCuaBp_(b, kq) + '</div>';
}
function vpTkmTruongO_(kq, p, panel, maBp) {
  var b = adgBpMap_(kq)[maBp], tenBp = b ? b.ten : maBp, ten = p.ten || '(chưa đặt tên)';
  return '<label class="c-tich-hop"><input type="checkbox" class="c-tich" data-tkm-truong="1"' +
    (panel.truong ? ' checked' : '') + '><span class="c-tich-o" aria-hidden="true"></span><span>' +
    vpThoat_(ten) + ' là trưởng bộ phận ' + vpThoat_(tenBp) + '</span></label>' +
    vpTkmTruongGiaiThich_(kq, maBp);
}
function vpTkmLuongDong_(kq, p) {
  var toi = (kq && kq.toi) || {};
  if (!toi.qt) return '';
  var L = adgLuongSau_(adgQuyenSau_(kq, p, [], []));
  if (L.thang.all) return '💰 Lương tháng: mọi nhà máy';
  var pc = [];
  ((p && p.luong_pc) || []).forEach(function (m) { m = String(m).toUpperCase(); if (m && m !== '*' && pc.indexOf(m) < 0) pc.push(m); });
  var thanh = [];
  if (L.thang.list.length) thanh.push('💰 Lương tháng: ' + adgDsNMChu_(L.thang.list, kq));
  var tuanCon = [];
  if (L.tuan.all) tuanCon = ['*'];
  else L.tuan.list.forEach(function (m) { if (L.thang.list.indexOf(m) < 0) tuanCon.push(m); });
  if (tuanCon.length) {
    var coPC = tuanCon.indexOf('*') < 0 && tuanCon.some(function (m) { return pc.indexOf(m) >= 0; });
    thanh.push('💰 Chỉ lương tuần và chuyển lương: ' + adgDsNMChu_(tuanCon, kq) + (coPC ? ' (do phân công đón)' : ''));
  }
  return thanh.length ? thanh.join(' · ') : '💰 Không thấy lương';
}
function vpTkmLoc_(p, tenHien) {
  var q = vpBoDauHoa_(vpTKM.tim).replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
  if (!q) return true;
  var chu = vpBoDauHoa_(String(p.ten || '') + ' ' + vpTkmDuoi4_(p) + ' ' + String(p.so_che || '') + ' ' + String(p.phong || ''));
  var phan = q.split(' ');
  for (var i = 0; i < phan.length; i++) if (phan[i] && chu.indexOf(phan[i]) < 0) return false;
  return true;
}

function vpTkmMoTaSuat_(s, kq) { return adgMoTaSuat_(s, kq); }

/** Thẻ một người: làm việc gì, ở đâu, có nút Sửa / Bỏ việc này / Thêm việc / Thêm… */
function vpTkmTheHtml_(p, kq) {
  var t = vpTkmTk_(p.khoa_tk), ten = p.ten || '(chưa đặt tên)';
  var sua = !!p.sua_duoc;
  var dis = sua ? '' : ' disabled';
  var h = '<section class="vp-the vp-tkm-the" data-khoa="' + vpThoat_(p.khoa_tk) + '">';
  var trangThai = '';
  if (t) trangThai = t.dung_duoc ? '' : (t.tinh_trang || 'Chưa dùng được');
  h += '<div class="vp-nhom-ten vp-tkm-ten" style="overflow-wrap:anywhere">' + vpTkmThemDuoi4_(p, kq) +
    (trangThai && trangThai !== 'Đang dùng được' ? ' <span class="vp-ghi-mo vp-tkm-tt">· ' + vpThoat_(trangThai) + '</span>' : '') + '</div>';
  var phu = [];
  if (p.qt) phu.push('Quản trị');
  else if (p.phong === 'Đối tác') phu.push('Cộng tác viên');
  else if (p.phong === 'Chưa rõ phòng') phu.push('Chưa rõ phòng');
  else phu.push('Tuyển dụng');
  if (t) {
    if (t.loai === 'tn') phu.push('Trưởng nhóm');
    if (t.nhom) phu.push('Đội ' + t.nhom);
  }
  h += '<div class="vp-tkm-dong vp-ghi-mo vp-tkm-phu">' + vpThoat_(phu.join(' · ')) + '</div>';
  if (p.phong === 'Chưa rõ phòng') {
    h += '<div class="vp-tkm-dong vp-ghi-mo">Phòng chưa ghi rõ — tài khoản này chưa mở được việc nào. Nhờ quản trị sửa ô phòng.</div>';
  }
  var suat = p.suat || [];
  suat.forEach(function (s, i) {
    var g = adgTachGoi_(s.goi), chu = '';
    if (g.kind === 'bp') {
      var b = adgBpMap_(kq)[g.ma], tenBp = b ? b.ten : g.ma;
      var nm = adgNmList_(s.nha_may);
      chu = tenBp + (s.truong ? ' · trưởng' : '') + (nm.length ? (s.truong ? ' · ' : ' ở ') + adgDsNMChu_(nm, kq) : '');
    } else {
      chu = vpTkmMoTaSuat_(s, kq);
    }
    h += '<div class="vp-tkm-viec">' +
      '<div class="vp-tkm-viec-chu" style="overflow-wrap:anywhere">' + vpThoat_(chu) + '</div>' +
      '<div class="vp-tkm-viec-nut">' +
      '<button type="button" class="vp-nut" data-tkm="sua" data-khoa="' + vpThoat_(p.khoa_tk) + '" data-i="' + i + '"' + dis + '>Sửa</button>' +
      '<button type="button" class="vp-nut" data-tkm="bo" data-khoa="' + vpThoat_(p.khoa_tk) + '" data-i="' + i + '"' + dis + '>Bỏ việc này</button>' +
      '</div></div>';
  });
  var dongLuong = vpTkmLuongDong_(kq, p);
  if (dongLuong) h += '<div class="vp-tkm-dong vp-tkm-luong" style="overflow-wrap:anywhere"><b>' + vpThoat_(dongLuong) + '</b></div>';
  h += '<div class="vp-hang-nut vp-tkm-nut-the"><button type="button" class="vp-nut" data-tkm="them" data-khoa="' + vpThoat_(p.khoa_tk) + '"' + dis +
    '>➕ Thêm việc</button>';
  if (kq.toi && kq.toi.qt) h += '<button type="button" class="vp-nut" data-tkm="them-menu" data-khoa="' + vpThoat_(p.khoa_tk) +
    '"' + (vpTkmMenuThemItems_(p).length ? '' : ' disabled') + '>Khác…</button>';
  h += '</div>';
  if (!sua && p.vi_sao) h += '<div class="vp-ghi-mo" style="margin-top:6px;overflow-wrap:anywhere">⚠ ' + vpThoat_(p.vi_sao) + '</div>';
  h += '</section>';
  return h;
}

/** Mục "Quản trị nào xem được lương" — trên cùng màn Tài khoản, chỉ quản trị thấy. */
function vpTkmLuongHtml_(kq) {
  var toi = kq.toi || {};
  if (!toi.qt) return '';
  var ds = (kq.nguoi || []).filter(function (p) { return p.qt; });
  var moTen = vpTkmNguoiMoLuong_(kq);
  var h = '<section class="vp-the" id="vp_tkm_luong"><div class="vp-nhom-ten">Quản trị nào xem được lương?</div>';
  if (toi.tu_bat_luong) h += '<div class="vp-tkm-luong-cau" role="status">Chưa quản trị nào xem được lương. Bấm Có để bạn là người đầu tiên.</div>';
  ds.forEach(function (p) {
    var co = vpTkmCoLuongQT_(p), sua = !!p.sua_duoc;
    var laToi = !!(toi.tu_bat_luong && String(p.khoa_tk) === String(toi.khoa_tk));
    var moCo = laToi || (toi.luong_quan_tri && sua);
    var moKh = !!(toi.luong_quan_tri && sua);
    h += '<div class="vp-tkm-luong-dong"><b>' + vpThoat_(p.ten || '(chưa đặt tên)') + '</b> ' +
      '<button type="button" class="vp-nut vp-tkm-chon" data-tkm="luong" data-khoa="' + vpThoat_(p.khoa_tk) +
      '" data-bat="1" aria-pressed="' + (co ? 'true' : 'false') + '"' + (moCo ? '' : ' disabled') + '>' +
      '<span class="vp-tkm-chon-dau" aria-hidden="true">✓</span>Có</button> ' +
      '<button type="button" class="vp-nut vp-tkm-chon" data-tkm="luong" data-khoa="' + vpThoat_(p.khoa_tk) +
      '" data-bat="0" aria-pressed="' + (!co ? 'true' : 'false') + '"' + (moKh ? '' : ' disabled') + '>' +
      '<span class="vp-tkm-chon-dau" aria-hidden="true">✓</span>Không</button>' +
      (toi.luong_quan_tri && !sua && p.vi_sao ? '<div class="vp-ghi-mo">⚠ ' + vpThoat_(p.vi_sao) + '</div>' : '') +
      '</div>';
  });
  h += '<div class="vp-nhom-ghi">Không thì vẫn làm được mọi việc khác. Người không thấy lương ở đâu vẫn dùng được các mục khác.</div>';
  if (!toi.luong_quan_tri && !toi.tu_bat_luong) h += '<div class="vp-ghi-mo">Phần lương do ' + vpThoat_(moTen || 'quản trị có quyền xem lương') + ' mở.</div>';
  h += '</section>';
  return h;
}

function vpTkmDsHtml_() {
  var kq = vpTKM.qd;
  if (!kq) return '';
  var ds = (kq.nguoi || []).filter(function (p) { return vpTkmLoc_(p, p.ten || ''); });
  if (!ds.length) return '<div class="vp-the vp-ghi-mo">Không thấy người nào khớp chữ bạn gõ.</div>';
  return ds.map(function (p) { return vpTkmTheHtml_(p, kq); }).join('');
}
function vpVeTkmDs_() {
  var o = vpEl_('vp_tkm_ds');
  if (o) o.innerHTML = vpTkmDsHtml_();
}

/** Chọn nhà máy dùng chung cho tấm Thêm việc / Bật riêng / Thêm người mới. */
function adgDsNhaMayPanel_(kq, p, tim, panel, tienTo) {
  var ds = adgDsNhaMay_(kq, p), ten = adgTenNhaMayPanel_(ds);
  var q = vpBoDauHoa_(tim || '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
  var khop = function (x) { return !q || vpBoDauHoa_(x.ten + ' ' + x.ma).indexOf(q) >= 0; };
  var daChon = function (x) { return !!panel.nhaMay[x.ma] || !!panel.nhaMay[String(x.ma).toLowerCase()]; };
  var oMot = function (x) {
    var ma = String(x.ma).toUpperCase(), chon = daChon(x);
    return '<label class="c-tich-hop"><input type="checkbox" class="c-tich" data-tkm-nm="1" value="' + vpThoat_(ma) + '"' +
      (chon ? ' checked' : '') + (panel.moiNM ? ' disabled' : '') + '><span class="c-tich-o" aria-hidden="true"></span><span>' +
      vpThoat_(ten[ma] || x.ten || ma) + '</span></label>';
  };
  var ngungTatCa = ds.filter(function (x) { return x.dang_dung === false; });
  var hoat = ds.filter(function (x) { return x.dang_dung !== false && khop(x); });
  var ngung = ngungTatCa.filter(function (x) { return khop(x) && (panel.hienNgung || !!q || daChon(x)); });
  var h = hoat.map(oMot).join('');
  if (ngungTatCa.length) {
    h += '<button type="button" class="vp-nut" data-tkm="hien-ngung" aria-expanded="' + (panel.hienNgung ? 'true' : 'false') + '">' +
      (panel.hienNgung ? 'Ẩn' : 'Hiện') + ' nhà máy đã ngừng (' + ngungTatCa.length + ')</button>';
  }
  h += ngung.map(oMot).join('');
  if (!hoat.length && !ngung.length && !panel.moiNM && !ngungTatCa.length) h = '<div class="vp-ghi-mo">Không thấy nhà máy nào khớp chữ bạn gõ.</div>';
  h += '<label class="c-tich-hop"><input type="checkbox" class="c-tich" data-tkm-moinm="1" id="vp_tkm_moinm"' + (panel.moiNM ? ' checked' : '') +
    '><span class="c-tich-o" aria-hidden="true"></span><span>Mọi nhà máy (kể cả nhà máy thêm sau)</span></label>';
  return h;
}
function vpVeTkmNm_() {
  var o = vpEl_('vp_tkm_ds_nm'), panel = vpTKM.panel, kq = vpTKM.qd;
  if (!o || !panel) return;
  var p = vpTkmNguoi_(panel.khoa);
  o.innerHTML = adgDsNhaMayPanel_(kq, p, panel.timNM, panel, '');
}

function vpTkmNmTrongPanel_(kq, p, panel) {
  if (panel.moiNM) return ['*'];
  var ds = adgDsNhaMay_(kq, p), ra = [];
  ds.forEach(function (x) {
    var ma = String(x.ma).toUpperCase();
    if (panel.nhaMay[ma] || panel.nhaMay[String(x.ma).toLowerCase()]) ra.push(ma);
  });
  return ra;
}
function vpTkmGoiPanel_(panel) {
  if (panel.loai === 'them' || panel.loai === 'sua') return panel.goi;
  if (panel.loai === 'rieng') return adgGoiCN_(panel.maCN, panel.muc);
  return panel.goi || '';
}

/** Xem trước: nói đúng việc sẽ thêm/bỏ/đổi và nhà máy sẽ thấy lương, so với cách máy chủ tính. */
function vpTkmXemTruoc_(kq, p, panel) {
  var them = [], bo = [], viec = '';
  if (panel.loai === 'bo') {
    var s = null;
    (p.suat || []).forEach(function (x) { if (x.goi === panel.goi) s = x; });
    if (!s && (p.suat || [])[panel.i]) s = p.suat[panel.i];
    bo = [{ goi: panel.goi || (s && s.goi) }];
    viec = 'Bỏ: ' + (s ? vpTkmMoTaSuat_(s, kq) : panel.goi);
  } else if (panel.loai === 'truong') {
    var b = adgBpMap_(kq)[panel.goi], tenBp = b ? b.ten : panel.goi;
    var nmT = panel.moiNM ? '*' : vpTkmNmTrongPanel_(kq, p, panel).join(', ');
    them = [{ goi: panel.goi, truong: !!panel.bat, nha_may: nmT }];
    viec = (panel.bat ? 'Thêm: trưởng bộ phận ' : 'Bỏ: trưởng bộ phận ') + tenBp;
  } else if (panel.loai === 'luong') {
    if (panel.bat) { them = [{ goi: 'cn:luong_quan_tri', truong: false, nha_may: '*' }]; viec = 'Thêm: xem được mọi lương'; }
    else { bo = [{ goi: 'cn:luong_quan_tri' }]; viec = 'Bỏ: xem được mọi lương'; }
  } else {
    var goi = vpTkmGoiPanel_(panel);
    var nm = vpTkmNmTrongPanel_(kq, p, panel).join(', ');
    them = [{ goi: goi, truong: !!panel.truong, nha_may: nm }];
    var mota = adgMoTaThem_(them[0], kq, false);
    viec = (panel.loai === 'sua' ? 'Sửa: ' : 'Thêm: ') + mota;
  }
  var dong = [viec];
  var toi = (kq && kq.toi) || {};
  if (toi.qt) {
    var truoc = adgLuongSau_(adgQuyenSau_(kq, p, [], []));
    var sau = adgLuongSau_(adgQuyenSau_(kq, p, them, bo));
    var duoi = (typeof vpQuyen_ !== 'function' || !vpQuyen_()) ? ' khi hệ dùng cách này' : '';
    var soLoai = function (loai, tenLoai) {
      var d = adgChenhLuong_(truoc[loai], sau[loai], kq), coDoi = false;
      if (d.them.length) { dong.push('💰 Thêm được xem lương ' + tenLoai + ': ' + adgDsNMChu_(d.them, kq) + duoi); coDoi = true; }
      if (d.bot.length) { dong.push('💰 Không còn xem lương ' + tenLoai + ': ' + adgDsNMChu_(d.bot, kq) + duoi); coDoi = true; }
      return coDoi;
    };
    var doiThang = soLoai('thang', 'tháng');
    var doiTuan = soLoai('tuan', 'tuần và chuyển lương');
    if (!doiThang && !doiTuan) dong.push('💰 Phần lương không đổi');
  }
  return { them: them, bo: bo, cau: viec, cauLuong: '', dong: dong };
}
function vpTkmDongXong_(dong) {
  var doi = {
    'Thêm: ': 'Đã thêm: ', 'Sửa: ': 'Đã sửa: ', 'Bỏ: ': 'Đã bỏ: ',
    '💰 Thêm được xem lương tháng: ': '💰 Đã thêm được xem lương tháng: ',
    '💰 Thêm được xem lương tuần và chuyển lương: ': '💰 Đã thêm được xem lương tuần và chuyển lương: ',
    '💰 Không còn xem lương tháng: ': '💰 Đã thôi xem lương tháng: ',
    '💰 Không còn xem lương tuần và chuyển lương: ': '💰 Đã thôi xem lương tuần và chuyển lương: ',
    '💰 Thêm được xem lương: ': '💰 Đã thêm được xem lương: '
  };
  return (dong || []).map(function (s) {
    for (var k in doi) if (Object.prototype.hasOwnProperty.call(doi, k) && s.indexOf(k) === 0) return doi[k] + s.slice(k.length);
    return s;
  });
}

function vpTkmCauHoiBuoc_(panel) {
  if (panel.buoc === 1) return 'Việc gì?';
  if (panel.buoc === 'muc') return 'Làm được ở đâu?';
  if (panel.buoc === 2) return 'Ở nhà máy nào?';
  return 'Xem trước';
}

/** Các bộ phận thêm được cho một người (bỏ Tuyển dụng, Cộng tác viên vì tính từ tài khoản). */
function vpTkmBpThemDuoc_(kq, p) {
  var ds = (kq.bo_phan || []).filter(function (b) { return b.ma !== 'tuyen_dung' && b.ma !== 'cong_tac_vien'; });
  if (kq.toi && kq.toi.qt) return ds;
  var cua = {};
  (kq.nguoi || []).forEach(function (x) {
    (x.suat || []).forEach(function (s) { var g = adgTachGoi_(s.goi); if (g.kind === 'bp') cua[g.ma] = 1; });
  });
  return ds.filter(function (b) { return !!cua[String(b.ma).toLowerCase()]; });
}

function vpTkmPanelHtml_(kq, p) {
  var panel = vpTKM.panel, ten = p.ten || '(chưa đặt tên)';
  var nhan = panel.loai === 'them' ? 'Thêm việc cho ' : panel.loai === 'sua' ? 'Sửa việc của ' :
    panel.loai === 'bo' ? 'Bỏ việc của ' : panel.loai === 'truong' ? 'Trưởng bộ phận của ' :
    panel.loai === 'luong' ? 'Xem lương của ' : 'Bật riêng việc cho ';
  var duocLuong = !!(kq.toi && kq.toi.luong_quan_tri);
  var h = '<section class="vp-the vp-tkm-tam" id="vp_tkm_tam">';
  h += '<div class="vp-nhom-ten" style="overflow-wrap:anywhere">' + vpThoat_(nhan + ten) + '</div>';
  h += '<h2 class="c-ten-man">' + vpThoat_(vpTkmCauHoiBuoc_(panel)) + '</h2>';
  if (panel.chan === 'luong' && panel.buoc === 1) h += vpTkmChanHtml_(kq, panel);
  var goiSua = panel.loai === 'sua' ? adgTachGoi_(vpTkmGoiPanel_(panel)) : null;
  var themTruong = !!(panel.loai === 'sua' && goiSua && goiSua.kind === 'bp');
  if (themTruong && panel.buoc === 2) h += vpTkmTruongO_(kq, p, panel, goiSua.ma);
  else if (themTruong && panel.buoc === 3) h += vpTkmTruongGiaiThich_(kq, goiSua.ma);
  if (panel.loai === 'them' && panel.buoc === 1) {
    var dsp = vpTkmBpThemDuoc_(kq, p);
    if (!dsp.length) h += '<div class="vp-ghi-mo">Không có bộ phận nào thêm được cho người này.</div>';
    h += '<div class="vp-adg-ds vp-tkm-dsbp">' + dsp.map(function (b) {
      var khoa = !duocLuong && vpBpDinhLuong_(b.ma);
      var co = vpTkmCoMotSuat_(p, b.ma) ? ' <span class="vp-ghi-mo">(đang có)</span>' : '';
      return '<button type="button" class="vp-nut vp-adg-motviec" data-tkm="chon-viec" data-goi="' + vpThoat_(b.ma) + '">' +
        '<span class="vp-adg-motviec-ten">' + (khoa ? '🔒 ' : '') + vpThoat_(b.ten) + co + '</span></button>';
    }).join('') + '</div>';
  } else if (panel.loai === 'rieng' && panel.buoc === 1) {
    var dsCN = Object.keys((typeof VP_CHUC_NANG !== 'undefined' && VP_CHUC_NANG) || {}).filter(function (ma) {
      return !adgLaChiQT_(ma) && adgMucCua_(ma).length > 0;
    });
    h += '<div class="vp-ghi-mo">Chọn một việc để bật riêng cho ' + vpThoat_(ten) + '.</div>';
    h += '<div class="vp-adg-ds vp-tkm-dscn">' + vpNhomChucNang_(dsCN).map(function (g) {
      return '<div class="vp-adg-nhom"><div class="vp-adg-nhom-ten">' + vpThoat_(g.ten) + '</div>' + g.ds.map(function (ma) {
        var khoa = !duocLuong && adgLaNhomLuong_(ma), hien = vpTkmCNHienCo_(kq, p, ma);
        return '<button type="button" class="vp-nut vp-adg-motviec" data-tkm="chon-cn" data-ma="' + vpThoat_(ma) + '"' + (hien.khoa ? ' disabled' : '') + '>' +
          '<span class="vp-adg-motviec-ten">' + (khoa ? '🔒 ' : '') + vpThoat_(adgTenViec_(ma)) + '</span>' +
          (hien.nhan ? '<span class="vp-adg-daco">' + vpThoat_(hien.nhan) + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    }).join('') + '</div>';
  } else if (panel.buoc === 'muc') {
    var mucs = adgMucCua_(panel.maCN);
    if (mucs.length < 2) mucs = mucs.concat(['minh', 'nha_may', 'doi', 'tat_ca'].filter(function (m) { return mucs.indexOf(m) < 0; }));
    h += '<div class="vp-chon">' + mucs.map(function (m) {
      return '<button type="button" class="vp-nut" data-tkm="chon-muc" data-muc="' + vpThoat_(m) + '" aria-pressed="' +
        (panel.muc === m ? 'true' : 'false') + '">' + vpThoat_(adgNhanMuc_(m)) + '</button>';
    }).join('') + '</div>';
    if (mucs.indexOf('doi') >= 0) h += '<div class="vp-ghi-mo vp-adg-ghi-doi">' + vpThoat_(ADG_GHI_DOI) + '</div>';
  } else if (panel.buoc === 2) {
    var hoiNM = adgCanNM_(kq, panel);
    if (!hoiNM) {
      h += '<p>Việc này làm được ở mọi nơi, không cần chọn nhà máy.</p>';
    } else {
      h += '<p>Chọn một hoặc nhiều nhà máy.</p>' +
        '<label class="c-nhan" for="vp_tkm_tim_nm">Tìm nhà máy</label>' +
        '<input class="c-o" id="vp_tkm_tim_nm" value="' + vpThoat_(panel.timNM || '') + '" placeholder="Gõ tên nhà máy" autocomplete="off">' +
        '<div id="vp_tkm_ds_nm">' + adgDsNhaMayPanel_(kq, p, panel.timNM, panel, '') + '</div>' +
        '<div class="c-loi-o' + (panel.loiNM ? '' : ' an') + '" id="vp_tkm_nm_loi" role="alert">' + vpThoat_(panel.loiNM || '') + '</div>';
    }
  } else {
    var xr = vpTkmXemTruoc_(kq, p, panel);
    h += '<div class="vp-tkm-xem" id="vp_tkm_xem">' + (xr.dong || []).map(function (s) {
      return '<div class="vp-tkm-xem-dong">' + vpThoat_(s) + '</div>';
    }).join('') + '</div>';
    if (panel.loi || panel.loiPhu) {
      h += '<div class="c-loi-o" role="alert" id="vp_tkm_loi" style="overflow-wrap:anywhere">' + vpThoat_(panel.loi || '') +
        (panel.loiPhu ? (panel.loi ? ' ' : '') + vpThoat_(panel.loiPhu) : '') + '</div>';
    } else if (panel.mang) {
      h += '<div class="c-loi-o" role="alert" id="vp_tkm_loi" style="overflow-wrap:anywhere">Chưa biết đã lưu chưa. Bấm Xem lại.</div>';
    } else {
      h += '<div class="c-loi-o an" role="alert" id="vp_tkm_loi"></div>';
    }
    h += '<label class="c-nhan" for="vp_tkm_mk">Mật khẩu của bạn</label>' +
      '<input class="c-o" id="vp_tkm_mk" type="password" autocomplete="off" placeholder="Mật khẩu bạn vẫn dùng để đăng nhập"' +
      (panel.gui ? ' disabled' : '') + '>' +
      '<div class="c-loi-o' + (panel.loiMk ? '' : ' an') + '" id="vp_tkm_mk_loi" role="alert">' + vpThoat_(panel.loiMk || '') + '</div>' +
      '<div class="vp-ghi-mo">Gõ mật khẩu của chính bạn để xác nhận. Máy không cất mật khẩu.</div>';
  }
  var chinh = '', coLai = false;
  if (panel.buoc === 2) {
    if (panel.loai !== 'sua') coLai = true;
    chinh = '<button type="button" class="vp-nut-chinh" data-tkm="tiep"' + (panel.gui ? ' disabled' : '') + '>Tiếp</button>';
  } else if (panel.buoc === 'muc') {
    coLai = true;
  } else if (panel.buoc === 3) {
    coLai = panel.loai === 'them' || panel.loai === 'rieng' || (panel.loai === 'sua' && adgCanNM_(kq, panel));
    if (panel.mang) chinh = '<button type="button" class="vp-nut-chinh" data-tkm="xem-lai"' +
      (panel.gui ? ' disabled' : '') + '>🔄 Xem lại</button>';
    else chinh = '<button type="button" class="vp-nut-chinh" data-tkm="luu"' +
      (panel.gui ? ' disabled' : '') + '>' + (panel.gui ? '⏳ Đang lưu…' : '💾 Lưu') + '</button>';
  }
  if (chinh) h += '<div class="vp-tkm-nut-chinh">' + chinh + '</div>';
  h += '<div class="vp-tkm-nut-phu">';
  if (coLai) h += '<button type="button" class="vp-nut" data-tkm="lai"' + (panel.gui ? ' disabled' : '') + '>◀ Lại</button>';
  h += '<button type="button" class="vp-nut" data-tkm="thoi"' + (panel.gui ? ' disabled' : '') + '>Thôi</button></div>';
  h += '</section>';
  return h;
}

/** Màn Tài khoản & quyền mới (q_doc): mỗi người một thẻ; quản trị thấy thêm mục Quản trị nào xem được lương. */
function vpHtmlTKM_() {
  var ve = vpTkmVe_();
  if (ve !== vpTKM.ve) {
    vpTKM.ve = ve; vpTKM.qd = null; vpTKM.qdLoi = ''; vpTKM.panel = null; vpTKM.tim = '';
    vpTKM.xemTen = {}; vpTKM.qdDang = false; vpTKM.qdLai = false; vpTKM.qdLan = (vpTKM.qdLan || 0) + 1;
    vpTKM.bang = false;
  }
  if (vpNG.xong) return vpHtmlXongNG_();
  if (!vpTKM.qd && !vpTKM.qdDang && !vpTKM.qdLoi) { vpLayQD_(); }
  if (!vpTKM.qd) {
    if (vpTKM.qdLoi) return '<div class="vp-loi">⚠️ ' + vpThoat_(vpTKM.qdLoi) + '</div><button type="button" class="vp-nut" data-thu-lai="q_doc">🔄 Thử lại</button>';
    return VP_CHO;
  }
  var kq = vpTKM.qd, toi = kq.toi || {};
  if (toi.qt && !vpTKQ.kq && !vpTKQ.dang && !vpTKQ.loi) vpLayTKQ_();
  if (vpNG.hop) return vpHtmlHopNG_(vpVaiToi_(vpTK_().tk) || 'qt');
  if (vpTKM.panel) {
    var pp = vpTkmNguoi_(vpTKM.panel.khoa);
    if (!pp) { vpTKM.panel = null; }
    else return vpTkmPanelHtml_(kq, pp);
  }
  var luong = vpTkmLuongHtml_(kq);
  var h = '';
  if (!vpQuyen_()) h += '<div class="vp-cho" role="status">Bạn có thể sắp sẵn ở đây. Hệ chưa dùng cách này nên chưa ai bị đổi gì.</div>';
  if (toi.tu_bat_luong) h += luong;
  if (vpNG.bao) h += '<div class="vp-xong" role="status">' + vpThoat_(vpNG.bao) + '</div>';
  if (kq.loi && kq.loi.length) h += '<div class="vp-cho">⚠ Có vài dòng trong bảng quyền chưa đúng — xem ở mục Sức khoẻ hệ.</div>';
  h += '<div class="vp-tkm-tim"><label class="c-nhan" for="vp_tkm_tim">Tìm người</label>' +
    '<input class="c-o" id="vp_tkm_tim" value="' + vpThoat_(vpTKM.tim) + '" placeholder="Gõ tên hoặc 4 số cuối căn cước" autocomplete="off"></div>';
  if (toi.qt) h += '<div class="vp-tkm-them"><button type="button" class="vp-nut-chinh" data-ng="them">➕ Thêm người</button></div>';
  h += '<div class="vp-tkm-phu-hang">';
  h += '<button type="button" class="vp-nut vp-tkm-nut-nho" data-thu-lai="q_doc"' + (vpTKM.qdDang ? ' disabled' : '') + '>' +
    (vpTKM.qdDang ? '⏳ Đang lấy bản mới…' : '🔄 Lấy lại') + '</button>';
  if (toi.qt) h += '<button type="button" class="vp-nut vp-tkm-nut-nho" data-tkm="bang">📋 Dạng bảng</button>';
  h += '</div>';
  if (vpTKQ.loi && toi.qt) h += '<div class="vp-ghi-mo">⚠ Chưa lấy được trạng thái tài khoản: ' + vpThoat_(vpTKQ.loi) + '</div>';
  var hongTK = (vpTKQ.kq && vpTKQ.kq.loi_dong) || [];
  if (hongTK.length) {
    h += '<div class="vp-cho">⚠️ ' + hongTK.length + ' dòng khai hỏng, chưa thành tài khoản. ' +
      '<button type="button" class="vp-nut" data-tkm="bang">Dạng bảng</button></div>';
  }
  h += '<div id="vp_tkm_ds" class="vp-tkm-ds">' + vpTkmDsHtml_() + '</div>';
  if (!toi.tu_bat_luong) h += luong;
  return h;
}

function vpTkmMoPanel_(loai, khoa, them) {
  var panel = { loai: loai, khoa: khoa, buoc: 1, goi: '', maCN: '', muc: '', nhaMay: {}, moiNM: false, timNM: '',
    truong: false, gui: false, loi: '', loiPhu: '', loiMk: '', loiNM: '', mang: false, maYC: '', bat: false, i: 0, chan: '', hienNgung: false };
  for (var k in them) if (Object.prototype.hasOwnProperty.call(them, k)) panel[k] = them[k];
  vpTKM.panel = panel;
  vpTKM.quay = khoa;
  vpVeLai_();
}
function vpTkmCoBuocMuc_(ma) { return adgMucCua_(ma).length > 1; }
function vpTkmMenuThemItems_(p) {
  var toi = (vpTKM.qd && vpTKM.qd.toi) || {}, t = vpTkmTk_(p.khoa_tk) || {}, q = t.quyen || {};
  var ds = [];
  if (q.sua) ds.push({ ma: 'sua', chu: 'Sửa tên, số điện thoại, đội', phu: 'Đổi họ tên, số điện thoại, đội, tên hay gõ khi tuyển' });
  if (q.mk) ds.push({ ma: 'mk', chu: 'Đưa lại mật khẩu', phu: 'Người này quên mật khẩu — đặt mật khẩu mới' });
  if (q.chuc) ds.push({ ma: 'chuc', chu: t.loai === 'nv' ? 'Lên trưởng nhóm' : 'Về nhân viên', phu: t.loai === 'nv' ? 'Cho người này làm trưởng nhóm' : 'Cho người này về nhân viên' });
  if (q.khoa) ds.push({ ma: 'khoa', chu: t.khoa ? 'Mở lại tài khoản' : 'Khoá tài khoản', phu: t.khoa ? 'Cho người này đăng nhập lại' : 'Người này không đăng nhập được nữa' });
  if (toi.qt) ds.push({ ma: 'rieng', chu: 'Bật riêng một việc', phu: 'Chỉ mở thêm một việc cho người này' });
  if (toi.qt && p.luong_pc && p.luong_pc.length) ds.push({ ma: 'phancong', chu: 'Đổi nhà máy phụ trách', phu: 'Sang màn Phân công đón để đổi người phụ trách nhà máy' });
  return ds;
}
function vpTkmMenuThem_(p) {
  var ds = vpTkmMenuThemItems_(p);
  if (!ds.length) {
    if (typeof Chung !== 'undefined' && Chung.hoi) Chung.hoi({ tieu: 'Khác…', noi: 'Không còn việc nào khác để làm ở đây.', thoi: false, lam: 'Đóng' });
    return;
  }
  if (typeof Chung === 'undefined' || !Chung.hoiChon) return;
  Chung.hoiChon({ tieu: 'Khác, cho ' + (p.ten || '(chưa đặt tên)'), ds: ds, thoi: 'Thôi' }).then(function (ma) {
    if (!ma || !vpTKM.qd) return;
    if (ma === 'mk') { vpNG.hop = { viec: 'mk', khoa: p.khoa_tk }; vpNG.bao = ''; vpVeLai_(); }
    else if (ma === 'khoa') { vpNG.hop = { viec: 'khoa', khoa: p.khoa_tk }; vpNG.bao = ''; vpVeLai_(); }
    else if (ma === 'sua') { vpNG.hop = { viec: 'sua', khoa: p.khoa_tk }; vpNG.bao = ''; vpVeLai_(); }
    else if (ma === 'chuc') { vpNG.hop = { viec: 'chuc', khoa: p.khoa_tk }; vpNG.bao = ''; vpVeLai_(); }
    else if (ma === 'rieng') vpTkmMoPanel_('rieng', p.khoa_tk, {});
    else if (ma === 'phancong') { location.href = 'phancong.html'; }
  });
}
function vpLuiTKM_(panel) {
  if (panel.gui) return;
  panel.maYC = '';
  if (panel.buoc === 3) {
    if (panel.loai === 'rieng') panel.buoc = vpTkmCoBuocMuc_(panel.maCN) ? 'muc' : 1;
    else if (panel.loai === 'them' || panel.loai === 'sua') panel.buoc = (vpTKM.qd && adgCanNM_(vpTKM.qd, panel)) ? 2 : 1;
    else panel.buoc = 2;
  } else if (panel.buoc === 'muc') panel.buoc = 1;
  else if (panel.buoc === 2) {
    if (panel.loai === 'them') panel.buoc = 1;
    else if (panel.loai === 'rieng') panel.buoc = vpTkmCoBuocMuc_(panel.maCN) ? 'muc' : 1;
  }
  panel.loi = ''; panel.loiPhu = ''; panel.loiMk = ''; panel.loiNM = ''; panel.mang = false;
  vpVeLai_();
}
function vpBamTKM_(viec, b) {
  if (viec === 'bang') {
    vpTKM.bang = true;
    if (typeof vpLayTKQ_ === 'function' && !vpTKQ.kq && !vpTKQ.loi && !vpTKQ.dang) vpLayTKQ_();
    vpVeMuc_(); return;
  }
  if (viec === 'the') { vpTKM.bang = false; vpVeMuc_(); return; }
  var kq = vpTKM.qd; if (!kq) return;
  var khoa = b && b.getAttribute ? (b.getAttribute('data-khoa') || '') : '';
  var p = khoa ? vpTkmNguoi_(khoa) : null;
  var panel = vpTKM.panel;
  if (viec === 'them' && p) { vpTkmMoPanel_('them', khoa, {}); return; }
  if (viec === 'them-menu' && p) { vpTkmMenuThem_(p); return; }
  if (viec === 'sua' && p) {
    var i = Number(b.getAttribute('data-i')), s = (p.suat || [])[i]; if (!s) return;
    var nm = adgNmList_(s.nha_may), obj = {}, moi = nm.indexOf('*') >= 0;
    if (!moi) nm.forEach(function (m) { obj[String(m).toUpperCase()] = 1; });
    var buocSua = adgCanNM_(kq, { loai: 'sua', goi: s.goi }) ? 2 : 3;
    vpTkmMoPanel_('sua', khoa, { goi: s.goi, i: i, buoc: buocSua, nhaMay: obj, moiNM: moi, truong: !!s.truong });
    return;
  }
  if (viec === 'bo' && p) {
    var i2 = Number(b.getAttribute('data-i')), s2 = (p.suat || [])[i2]; if (!s2) return;
    vpTkmMoPanel_('bo', khoa, { goi: s2.goi, i: i2, buoc: 3 });
    return;
  }
  if (viec === 'luong' && p) {
    var bat = b.getAttribute('data-bat') === '1';
    if (vpTkmCoLuongQT_(p) === bat) return;
    vpTkmMoPanel_('luong', khoa, { bat: bat, buoc: 3 });
    return;
  }
  if (!panel) return;
  if (viec === 'thoi') { vpTKM.panel = null; vpVeLai_(); vpCuonToiThe_(vpTKM.quay); return; }
  if (viec === 'toi-luong') { vpTKM.panel = null; vpVeLai_(); vpCuonToiLuong_(); return; }
  if (viec === 'chon-viec') {
    var maChon = String(b.getAttribute('data-goi') || '').toLowerCase();
    if (vpBpDinhLuong_(maChon) && !(kq.toi && kq.toi.luong_quan_tri)) { panel.chan = 'luong'; vpVeLai_(); return; }
    panel.chan = ''; panel.goi = maChon; panel.maYC = '';
    panel.nhaMay = {}; panel.moiNM = false; panel.timNM = ''; panel.loiNM = ''; panel.loi = ''; panel.loiPhu = '';
    panel.buoc = adgCanNM_(kq, panel) ? 2 : 3;
    vpVeLai_(); return;
  }
  if (viec === 'chon-cn') {
    var maCn = String(b.getAttribute('data-ma') || '');
    if (adgLaNhomLuong_(maCn) && !(kq.toi && kq.toi.luong_quan_tri)) { panel.chan = 'luong'; vpVeLai_(); return; }
    panel.chan = ''; panel.maCN = maCn; panel.muc = adgMucDau_(panel.maCN); panel.maYC = '';
    panel.nhaMay = {}; panel.moiNM = false; panel.timNM = ''; panel.loi = ''; panel.loiNM = '';
    panel.buoc = vpTkmCoBuocMuc_(panel.maCN) ? 'muc' : (adgCanNM_(kq, panel) ? 2 : 3);
    vpVeLai_(); return;
  }
  if (viec === 'chon-muc') {
    panel.muc = String(b.getAttribute('data-muc') || ''); panel.loi = ''; panel.maYC = ''; panel.chan = '';
    panel.buoc = adgCanNM_(kq, panel) ? 2 : 3;
    vpVeLai_(); return;
  }
  if (viec === 'tiep' && panel.buoc === 2) {
    var canChon = adgCanNM_(kq, panel);
    if (canChon && !panel.moiNM && !vpTkmNmTrongPanel_(kq, vpTkmNguoi_(panel.khoa), panel).length) {
      panel.loiNM = 'Tích ít nhất một nhà máy, hoặc chọn Mọi nhà máy.'; vpVeLai_(); return;
    }
    panel.loiNM = ''; panel.buoc = 3; vpVeLai_(); return;
  }
  if (viec === 'hien-ngung') { if (panel) { panel.hienNgung = !panel.hienNgung; vpVeLai_(); } return; }
  if (viec === 'lai') { vpLuiTKM_(panel); return; }
  if (viec === 'luu') { vpTkmGuiLuu_(); return; }
  if (viec === 'xem-lai') { vpTkmXemLai_(); return; }
}
function vpTkmDaCoKetQua_(kqFresh, panel) {
  var p = null;
  (kqFresh.nguoi || []).forEach(function (x) { if (x.khoa_tk === panel.khoa) p = x; });
  if (!p) return false;
  if (panel.loai === 'bo') return !vpTkmCoMotSuat_(p, panel.goi);
  if (panel.loai === 'luong') return vpTkmCoLuongQT_(p) === !!panel.bat;
  if (panel.loai === 'truong') {
    var ok = false;
    (p.suat || []).forEach(function (s) { if (s.goi === panel.goi && !!s.truong === !!panel.bat) ok = true; });
    return ok;
  }
  var xr = vpTkmXemTruoc_(kqFresh, p, panel), it = xr.them[0];
  if (!it) return false;
  var nmWant = adgNmList_(it.nha_may).slice().sort(), ok2 = false;
  (p.suat || []).forEach(function (s) {
    if (s.goi !== it.goi) return;
    if (!!s.truong !== !!it.truong) return;
    var nmS = adgNmList_(s.nha_may).slice().sort();
    if (nmS.length === nmWant.length) {
      var giong = true;
      for (var i = 0; i < nmS.length; i++) if (nmS[i] !== nmWant[i]) giong = false;
      if (giong) ok2 = true;
    }
  });
  return ok2;
}
function vpTkmXemLai_() {
  var panel = vpTKM.panel; if (!panel || panel.gui) return;
  panel.gui = true; panel.loi = ''; panel.loiPhu = ''; panel.loiMk = ''; vpVeLai_();
  vpGoi_({ hanh_dong: 'q_doc' }).then(function (kq) {
    if (vpTKM.panel !== panel) return;
    panel.gui = false;
    if (!(kq && kq.ok)) { panel.loi = 'Chưa kiểm được. Bấm Xem lại.'; vpVeLai_(); return; }
    if (vpTkmDaCoKetQua_(kq, panel)) {
      var khoa = panel.khoa;
      vpTKM.qd = kq; vpTKM.panel = null; vpTKM.quay = khoa;
      if (kq.toi && kq.toi.qt) vpLayTKQ_();
      vpVeLai_();
      vpCuonToiThe_(khoa);
      if (typeof Chung !== 'undefined' && Chung.bao) Chung.bao('Đã lưu xong.');
    } else {
      panel.mang = false; panel.loi = 'Chưa lưu. Bấm 💾 Lưu để gửi lại.';
      vpVeLai_();
    }
  }, function () {
    if (vpTKM.panel !== panel) return;
    panel.gui = false; panel.loi = 'Chưa kiểm được. Bấm Xem lại.'; vpVeLai_();
  });
}
function vpTkmGuiLuu_() {
  var panel = vpTKM.panel, kq = vpTKM.qd; if (!panel || panel.gui) return;
  var p = vpTkmNguoi_(panel.khoa); if (!p) return;
  var mk = vpGiaO_('vp_tkm_mk');
  panel.loiMk = ''; panel.loi = ''; panel.loiPhu = '';
  if (!mk) { panel.loiMk = 'Gõ mật khẩu của bạn.'; vpVeLai_(); return; }
  if (!panel.maYC) panel.maYC = 'tkm-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  var xr = vpTkmXemTruoc_(kq, p, panel);
  var body = { hanh_dong: 'q_suat_luu', khoa_tk: p.khoa_tk, them: xr.them, bo: xr.bo,
    dau_bang: kq.dau_bang, mat_khau: mk, ma_yeu_cau: panel.maYC };
  panel.gui = true; panel.mang = false;
  vpVeLai_();
  vpGoi_(body).then(function (kq2) {
    if (vpTKM.panel !== panel) return;
    panel.gui = false;
    if (kq2 && kq2.ok) {
      var ten = p.ten || '(chưa đặt tên)', maLuot = kq2.ma_luot || '', khoa = p.khoa_tk;
      var dongXong = vpTkmDongXong_(xr.dong);
      vpTKM.panel = null; vpTKM.mkChuaCo = ''; vpTKM.quay = khoa;
      if (typeof AiDuocGi !== 'undefined' && AiDuocGi.quen) AiDuocGi.quen();
      vpVeLai_();
      vpLayQD_(true); if (kq.toi && kq.toi.qt) vpLayTKQ_();
      if (maLuot) vpTkmTamDaXong_(ten, dongXong, maLuot, mk, khoa);
      else {
        if (typeof Chung !== 'undefined' && Chung.bao) Chung.bao('Không có gì thay đổi.');
        vpCuonToiThe_(khoa);
      }
      return;
    }
    if (kq2 && kq2.ma === 'HET_PHIEN') return;
    if (kq2 && kq2.ma === 'SAI_MAT_KHAU') {
      panel.loiMk = kq2.loi || 'Mật khẩu không đúng. Chưa đổi gì. Gõ lại cho đúng.';
      vpVeLai_(); return;
    }
    if (kq2 && kq2.ma === 'DA_DOI') {
      panel.loi = kq2.loi || '';
      panel.loiPhu = 'Bản mới đã về. Phần bạn chọn vẫn giữ — xem lại rồi lưu.';
      vpLayQD_(true); vpVeLai_(); return;
    }
    panel.loi = (kq2 && (kq2.loi || kq2.message)) || 'Chưa lưu được. Bấm 💾 Lưu để thử lại.';
    vpVeLai_();
  }, function () {
    if (vpTKM.panel !== panel) return;
    panel.gui = false; panel.mang = true; panel.loi = ''; panel.loiPhu = ''; panel.loiMk = '';
    vpVeLai_();
  });
}
function vpTkmTamDaXong_(ten, dong, maLuot, mk, khoa) {
  if (typeof Chung === 'undefined' || !Chung.tam) {
    if (typeof Chung !== 'undefined' && Chung.bao) Chung.bao('Đã lưu cho ' + ten);
    vpCuonToiThe_(khoa);
    return;
  }
  var dang = false;
  var t = Chung.tam({
    tieu: 'Đã lưu cho ' + ten,
    than: '<div class="vp-tkm-xem-ds" style="overflow-wrap:anywhere">' +
      (dong || []).map(function (s) { return '<div class="vp-tkm-xem-dong">' + vpThoat_(s) + '</div>'; }).join('') + '</div>' +
      '<p class="vp-xong an" id="vp_tkm_ht_bao" role="status"></p>' +
      '<div class="c-loi-o an" id="vp_tkm_ht_loi" role="alert"></div>' +
      '<button type="button" class="c-nut phu" data-c="ht">↩ Hoàn tác</button>',
    thoi: 'Đóng',
    bam: function (ma, nut) {
      if (ma !== 'ht' || dang) return;
      dang = true;
      var maYC = 'tkmht-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
      var bao = vpEl_('vp_tkm_ht_bao'), loi = vpEl_('vp_tkm_ht_loi');
      if (loi) vpLop_(loi, 'an', true);
      vpGoi_({ hanh_dong: 'q_hoan_tac', ma_luot: maLuot, mat_khau: mk, ma_yeu_cau: maYC }).then(function (kq3) {
        dang = false;
        if (kq3 && kq3.ok) {
          if (bao) { bao.textContent = '✅ Đã trả lại như trước.'; vpLop_(bao, 'an', false); }
          if (nut && nut.style) nut.style.display = 'none';
          if (typeof AiDuocGi !== 'undefined' && AiDuocGi.quen) AiDuocGi.quen();
          vpLayQD_(true); if (vpTKM.qd && vpTKM.qd.toi && vpTKM.qd.toi.qt) vpLayTKQ_();
        } else if (kq3 && kq3.ma === 'HET_PHIEN') { return; }
        else if (loi) { loi.textContent = (kq3 && (kq3.loi || kq3.message)) || 'Chưa hoàn tác được.'; vpLop_(loi, 'an', false); }
      }, function () {
        dang = false;
        if (loi) { loi.textContent = 'Chưa biết đã trả lại chưa. Kiểm tra lại rồi bấm Hoàn tác lần nữa.'; vpLop_(loi, 'an', false); }
      });
    }
  });
  if (t && t.xong && t.xong.then) t.xong.then(function () { vpCuonToiThe_(khoa); });
}

/* ---------- Phiếu P7: thêm người mới — chọn bộ phận trước ---------- */
var VP_BP_THEM = (function () {
  var bp = (typeof VP_BO_PHAN !== 'undefined' && VP_BO_PHAN) || {}, ds = [];
  var td = bp.tuyen_dung ? bp.tuyen_dung.ten : 'Tuyển dụng';
  var ctv = bp.cong_tac_vien ? bp.cong_tac_vien.ten : 'Cộng tác viên';
  ds.push(['nv', td + ' · ' + VP_TEN_LOAI.nv, '']);
  ds.push(['tn', td + ' · ' + VP_TEN_LOAI.tn, '']);
  ds.push(['ctv', ctv, '']);
  Object.keys(bp).forEach(function (ma) {
    if (ma === 'tuyen_dung' || ma === 'cong_tac_vien') return;
    ds.push([ma, bp[ma].ten, ma]);
  });
  return ds;
})();
function vpBpInfo_(ma) {
  for (var i = 0; i < VP_BP_THEM.length; i++) if (VP_BP_THEM[i][0] === ma) return VP_BP_THEM[i];
  return null;
}
function vpBpCanNM_(dept) {
  if (!dept || !vpTKM.qd) return false;
  return adgCanNM_(vpTKM.qd, { loai: 'them', goi: dept });
}
function vpHtmlChonNMThem_() {
  var kq = vpTKM.qd || { nha_may: [] }, ds = adgDsNhaMay_(kq, null);
  var q = vpBoDauHoa_(vpNG.bpTim || '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
  var h = '<label class="c-nhan" for="vp_ng_tim_nm">Tìm nhà máy</label>' +
    '<input class="c-o" id="vp_ng_tim_nm" value="' + vpThoat_(vpNG.bpTim || '') + '" placeholder="Gõ tên nhà máy" autocomplete="off">';
  ds.forEach(function (x) {
    var ma = String(x.ma).toUpperCase();
    if (q && vpBoDauHoa_(x.ten + ' ' + ma).indexOf(q) < 0) return;
    var chon = !!(vpNG.bpNM && (vpNG.bpNM[ma] || vpNG.bpNM[String(x.ma).toLowerCase()]));
    h += '<label class="c-tich-hop"><input type="checkbox" class="c-tich" data-ng-nm="1" value="' + vpThoat_(ma) + '"' + (chon ? ' checked' : '') +
      (vpNG.bpMoi ? ' disabled' : '') + '><span class="c-tich-o" aria-hidden="true"></span><span>' + vpThoat_(x.ten) + '</span></label>';
  });
  h += '<label class="c-tich-hop"><input type="checkbox" class="c-tich" data-ng-moinm="1" id="vp_ng_moinm"' + (vpNG.bpMoi ? ' checked' : '') +
    '><span class="c-tich-o" aria-hidden="true"></span><span>Mọi nhà máy (kể cả nhà máy thêm sau)</span></label>';
  return h;
}
function vpVeNgNm_() {
  var o = vpEl_('vp_ng_nm');
  if (o) o.innerHTML = vpHtmlChonNMThem_();
}
function vpHtmlHopThemMoi_() {
  var bp = vpNG.bp || '', kq = vpTKM.qd || {}, duocLuong = !!(kq.toi && kq.toi.luong_quan_tri);
  var h = '<section class="vp-the vp-hop"><div class="vp-nhom-ten">➕ Thêm người</div>';
  if (!bp) {
    h += '<div class="vp-nhom-ghi">Người này làm ở bộ phận nào?</div><div class="vp-adg-ds vp-tkm-dsbp">' +
      VP_BP_THEM.map(function (x) {
        var khoa = !duocLuong && vpBpDinhLuong_(x[0]);
        return '<button type="button" class="vp-nut vp-adg-motviec" data-ng-bp="' + x[0] + '">' +
          '<span class="vp-adg-motviec-ten">' + (khoa ? '🔒 ' : '') + vpThoat_(x[1]) + '</span></button>';
      }).join('') + '</div>';
    if (vpNG.chan === 'luong') {
      var k = vpCauKhoaLuong_(kq);
      h += '<div class="c-loi-o vp-tkm-chan" role="alert" id="vp_ng_chan" style="overflow-wrap:anywhere">' + vpThoat_(k.cau) + '</div>' +
        (k.di ? '<div class="vp-tkm-chan-nut"><button type="button" class="vp-nut" data-ng="toi-luong">Về phần xem lương</button></div>' : '');
    }
    h += '<div class="vp-loi an" id="vp_ng_loi" role="alert"></div>' +
      '<div class="vp-tkm-nut-phu"><button type="button" class="vp-nut" data-ng="huy">Thôi</button></div></section>';
    return h;
  }
  var info = vpBpInfo_(bp), coViec = !!(info && info[2]);
  h += '<div class="vp-nhom-ghi">Bộ phận: <b>' + vpThoat_(info ? info[1] : bp) +
    '</b> <button type="button" class="vp-nut" data-ng-bp="">Đổi bộ phận</button></div>';
  h += vpHtmlONM_('vp_ng_ten', 'Họ tên', '', '', ' autocomplete="off"');
  h += vpHtmlONM_('vp_ng_cccd', 'Số căn cước', bp === 'ctv' ? '12 số nếu có; công ty thì để trống' : '12 số, dùng để đăng nhập', '', ' inputmode="numeric" autocomplete="off"');
  if (bp === 'ctv') h += vpHtmlONM_('vp_ng_dn', 'Tên đăng nhập', 'chỉ khi cộng tác viên là công ty, không có căn cước', '', ' autocomplete="off" autocapitalize="none"');
  h += vpHtmlONM_('vp_ng_sdt', 'Số điện thoại', '', '', ' inputmode="tel" autocomplete="off"');
  if (coViec) {
    h += '<details class="c-cach-lam vp-ng-them"><summary>Người này cũng đi tuyển (không bắt buộc)</summary>' +
      vpHtmlODoi_('qt', '') +
      vpHtmlONM_('vp_ng_tt', 'Tên hay gõ ở ô "Người tuyển dụng"', 'nhiều tên thì cách nhau dấu phẩy', '', ' placeholder="Ví dụ: Lan, Chị Lan" autocomplete="off"') +
      '</details>';
  } else {
    h += vpHtmlODoi_('qt', '');
    h += vpHtmlONM_('vp_ng_tt', 'Tên hay gõ ở ô "Người tuyển dụng"', 'nhiều tên thì cách nhau dấu phẩy', '', ' placeholder="Ví dụ: Lan, Chị Lan" autocomplete="off"');
  }
  if (coViec && vpBpCanNM_(info[2])) {
    h += '<div class="vp-nhom-ghi">Bộ phận này cần chọn nhà máy:</div><div id="vp_ng_nm">' + vpHtmlChonNMThem_() + '</div>' +
      '<div class="c-loi-o' + (vpNG.bpLoiNM ? '' : ' an') + '" id="vp_ng_bp_nm_loi" role="alert">' + vpThoat_(vpNG.bpLoiNM || '') + '</div>';
  }
  h += vpHtmlOMk_('Mật khẩu');
  if (coViec) h += '<label class="vp-nhan" for="vp_ng_mk_toi">Mật khẩu của bạn</label>' +
    '<input class="vp-o-go" id="vp_ng_mk_toi" type="password" autocomplete="off" placeholder="Mật khẩu bạn vẫn dùng để đăng nhập">' +
    '<div class="vp-loi-o an" id="vp_ng_mk_toi_loi"></div>';
  h += '<div class="vp-loi an" id="vp_ng_loi" role="alert"></div>' +
    '<div class="vp-tkm-nut-chinh"><button type="button" class="vp-nut-chinh" id="vp_ng_luu" data-ng="luu">' +
    (vpNG.gui ? '⏳ Đang lưu… có khi phải chờ vài chục giây' : '💾 Lưu') + '</button></div>' +
    '<div class="vp-tkm-nut-phu"><button type="button" class="vp-nut" data-ng="huy">Thôi</button></div></section>';
  return h;
}

function vpHtmlNguoi_(muc) {
  // P7 — chế độ mới: quản trị mở màn mới; trưởng bộ phận để máy chủ xét. Chế độ cũ: quản trị vẫn mở màn mới, người khác như trước.
  if (muc === 'tai_khoan_quyen' && !vpTKM.bang && (vpQuyen_() || vpVaiToi_(vpTK_().tk) === 'qt')) return vpHtmlTKM_();
  var m = VP_MUC_NG[muc], q = vpTK_(), vai = vpVaiToi_(q.tk);
  var goiY = m.goi_y;
  if (muc === 'tai_khoan_quyen' && !vpQuyen_() && !vpTKM.bang) {
    goiY = '👉 Thêm nhân viên, trưởng nhóm, cộng tác viên: bấm <b>➕ Thêm người</b>. Khoá, đặt lại mật khẩu, lên / về trưởng nhóm: bấm nút ở dòng '
      + 'của người đó. Kế toán, hành chính, quản trị thì nhờ người cài hệ khai.';
  }
  var dau = '<div class="vp-goi-y">' + goiY + '</div>';
  if (muc === 'tai_khoan_quyen' && vpTKM.bang) {
    dau = '<div class="vp-hang-nut vp-tkm-quaybang"><button type="button" class="vp-nut" data-tkm="the">◀ Xem dạng thẻ</button></div>' + dau;
  }
  // Phiếu P5 — có quyền mới thì không tự chặn theo phòng / chức vụ (máy chủ vẫn soát). Quản trị có mục riêng đầy đủ hơn.
  if (vpQuyen_()) {
    if (vai === 'qt' && muc === 'doi_cua_toi') {
      return '<div class="vp-goi-y">Bạn là quản trị: thêm và khoá người ở mục <a href="#tai-khoan-quyen">Tài khoản &amp; quyền</a>.</div>';
    }
  } else if (q.tk && vai !== m.vai) return dau + '<div class="vp-loi">⚠️ ' + m.chi + '</div>';
  if (vpNG.xong) return vpHtmlXongNG_();
  if (typeof moBang_ !== 'function') return dau + '<div class="vp-loi">⚠️ Trang thiếu tệp bang-chung.js — tải lại trang (máy tính: Ctrl + F5).</div>';
  if (!vpTKQ.kq && !vpTKQ.loi) vpLayTKQ_();
  if (!vpTKQ.kq) return dau + (vpTKQ.loi ? vpHtmlLoi_(vpTKQ.loi, 'tk_ds') : VP_CHO);
  if (vpNG.hop) return vpHtmlHopNG_(vai);
  var kq = vpTKQ.kq, laQT = vai === 'qt';
  var nutViec = { k: 'viec', ten: 'Việc', khong_xuat: true, ve: function (r) {
    var q2 = r.quyen || {}, n = '', k = ' data-khoa="' + vpThoat_(r.khoa_tk) + '"';
    if (q2.sua) n += '<button type="button" class="vp-nut" data-ng="sua"' + k + '>✏️ Sửa</button>';
    if (q2.mk) n += '<button type="button" class="vp-nut" data-ng="mk"' + k + '>🔑 Đặt lại mật khẩu</button>';
    if (q2.chuc) n += '<button type="button" class="vp-nut" data-ng="chuc"' + k + '>' + (r.loai === 'nv' ? '⬆ Lên trưởng nhóm' : '⬇ Về nhân viên') + '</button>';
    if (q2.khoa) n += '<button type="button" class="vp-nut" data-ng="khoa"' + k + '>' + (r.khoa ? '🔓 Mở lại' : '🔒 Khoá') + '</button>';
    return n ? '<span class="vp-hang-nut vp-nut-o">' + n + '</span>' : '<span class="vp-ghi-mo">' + (laQT ? 'Nhờ người cài' : '—') + '</span>';
  } };
  var tinhTrang = { k: 'tinh_trang', ten: 'Tình trạng', ve: function (r) {
    return '<span class="' + (r.dung_duoc ? 'vp-tot' : 'vp-xau') + '">' + (r.dung_duoc ? '✅ ' : '⚠️ ') + vpThoat_(r.tinh_trang) + '</span>';
  } };
  vpSauVe = function () {
    moBang_(vpEl_('vp_bang'), { id: muc, tep: muc.replace(/_/g, '-'), dong: kq.ds, the_tieu_de: 'ten_nguoi', the_nhan: 'tinh_trang',
      rong: laQT ? 'Tab NGUOI_DON chưa có ai.' : muc === 'ctv_cua_toi' ? 'Bạn chưa có cộng tác viên nào — bấm ➕ Thêm cộng tác viên.' : 'Đội chưa có ai.',
      tim: ['ten_nguoi', 'ten_dang_nhap', 'so_cccd', 'nhom', 'ten_tuyen'],
      loc: laQT ? [{ k: 'phong', ten: 'Phòng', ds: vpDem_(kq.ds, 'ten_phong'), khop: function (r, v) { return r.ten_phong === v; } },
                   { k: 'tinh_trang', ten: 'Tình trạng', ds: vpDem_(kq.ds, 'tinh_trang'), khop: function (r, v) { return r.tinh_trang === v; } }] : [],
      tong: function (ds) {
        var tot = ds.filter(function (r) { return r.dung_duoc; }).length;
        return 'Tổng: <b>' + ds.length + '</b> tài khoản · ✅ <b>' + tot + '</b> dùng được' +
          (ds.length - tot ? ' · ⚠️ <b>' + (ds.length - tot) + '</b> cần xử lý' : '');
      },
      cot: laQT
        ? [{ k: 'ten_nguoi', ten: 'Tên' }, { k: 'ten_dang_nhap', ten: 'Tên đăng nhập' }, { k: 'so_cccd', ten: 'Số căn cước' },
           { k: 'ten_phong', ten: 'Phòng' }, { k: 'ten_chuc_vu', ten: 'Chức vụ' }, { k: 'nhom', ten: 'Nhóm' },
           { k: 'ten_tuyen', ten: 'Tên tuyển', md: false }, { k: 'lan_dang_nhap', ten: 'Đăng nhập gần nhất' },
           { k: 'co_mat_khau', ten: 'Có mật khẩu', chu: function (r) { return r.co_mat_khau ? 'Có' : 'Chưa'; } },
           { k: 'khoa', ten: 'Khoá', chu: function (r) { return r.khoa ? 'Bị khoá' : ''; } }, tinhTrang,
           { k: 'nhac', ten: 'Cần sửa / nhắc', md: false }, { k: 'so_dong', ten: 'Dòng khai số', so: true, md: false },
           { k: 'ten_loai', ten: 'Loại', md: false }, { k: 'nguoi_them', ten: 'Người thêm', md: false }, { k: 'ngay_them', ten: 'Ngày thêm', md: false },
           nutViec]
        : [{ k: 'ten_nguoi', ten: 'Tên' }, { k: 'ten_loai', ten: 'Loại' }, { k: 'so_cccd', ten: 'Số căn cước' }, { k: 'ten_dang_nhap', ten: 'Tên đăng nhập' },
           { k: 'sdt', ten: 'Điện thoại' }, { k: 'nhom', ten: 'Đội' }, { k: 'ten_tuyen', ten: 'Tên tuyển' }, tinhTrang,
           { k: 'lan_dang_nhap', ten: 'Đăng nhập gần nhất', md: false }, nutViec] });
  };
  var hong = kq.loi_dong || [];
  return dau + (vpNG.bao ? '<div class="vp-xong" role="status">' + vpThoat_(vpNG.bao) + '</div>' : '') +
    (hong.length ? '<div class="vp-cho">⚠️ <b>' + hong.length + ' dòng hỏng</b>, không thành tài khoản. Nhờ người cài hệ sửa:<br>' +
      hong.map(vpThoat_).join('<br>') + '</div>' : '') +
    '<div class="vp-hang-nut"><button type="button" class="vp-nut-chinh" data-ng="them">' + m.nut + '</button>' +
    '<button type="button" class="vp-nut" data-thu-lai="tk_ds"' + (vpTKQ.dang ? ' disabled' : '') + '>' +
    (vpTKQ.dang ? '⏳ Đang lấy bản mới…' : '🔄 Lấy lại') + '</button></div>' +
    (vpTKQ.loi ? '<div class="vp-loi">⚠️ Chưa lấy được bản mới: ' + vpThoat_(vpTKQ.loi) + ' Đang hiện bản lấy lúc trước.</div>' : '') +
    '<div class="vp-bang" id="vp_bang"></div>';
}

/** Màn gom #bao-cao / #quan-tri: danh sách dòng bấm lấy từ VP_MENU đã lọc quyền (K2). */
function vpHtmlManGom_(id) {
  var x = vpNhomCuaToi_(id);
  if (!x || !x.viec.length) return '';
  var qy = vpQuyen_();
  return '<div class="c-the vp-gom">' + x.viec.map(function (v) {
    var st = qy ? vpTrangThai_(v, vpCoVe_(), qy) : 'mo', thang = st === 'mo' || st === 'rieng';
    var href = (thang && v.cu) || ('#' + v.id.replace(/_/g, '-'));
    return '<a class="c-hang vp-gom-hang" href="' + vpThoat_(href) + '">' +
      '<span class="vp-gom-chu"><b>' + vpThoat_(st === 'khoa' ? '🔒' : v.bt) + ' ' + vpThoat_(vpTenMuc_(v)) + '</b>' +
      '<span class="vp-gom-mt">' + vpThoat_(st === 'mo' ? v.mt : VP_CHU_TRANG_THAI[st]) + '</span></span></a>';
  }).join('') + '</div>';
}

var VP_TRANG = {
  bao_cao: function () { return vpHtmlManGom_('bao_cao'); },
  quan_tri: function () { return vpHtmlManGom_('quan_tri'); },
  doi_cua_toi: function () { return vpHtmlNguoi_('doi_cua_toi'); },
  ctv_cua_toi: function () { return vpHtmlNguoi_('ctv_cua_toi'); },
  quan_ly_nha_may: function () {
    // 3.75 — BẢNG ĐIỀU KHIỂN: quản trị (mọi nhà máy, thêm / sửa) + trưởng nhóm (nhà máy đội mình, bật / tắt + người đón)
    var q = vpTK_();
    if (!vpQuyen_() && q.tk && !q.tk.la_quan_tri && !q.tk.phan_cong_duoc) return '<div class="vp-loi">⚠️ Mục này chỉ quản trị và trưởng nhóm dùng được.</div>';
    if (vpQLNM.xong) return vpHtmlXongNM_();
    if (!vpQLNM.kq && !vpQLNM.loi) vpLayQLNM_();
    if (!vpQLNM.kq) return vpQLNM.loi ? vpHtmlLoi_(vpQLNM.loi, 'ct_ds') : VP_CHO;
    var kq = vpQLNM.kq, qt = !!kq.la_quan_tri, bn = kq.bo_nho || {};
    if (vpQLNM.hop && qt) return vpHtmlHopNM_();
    if (vpQLNM.hopDon && vpNMCua_(vpQLNM.hopDon.ma)) { vpSauVe = vpLocDon_; return vpHtmlHopDon_(); }
    if (typeof moBang_ !== 'function') return '<div class="vp-loi">⚠️ Trang thiếu tệp bang-chung.js — tải lại trang (máy tính: Ctrl + F5).</div>';
    var dau = '<div class="vp-goi-y">👉 ' + (qt ? 'Mọi nhà máy của công ty.' : 'Nhà máy của đội bạn.') + ' Chạm nút ở cột <b>Tuyển</b> / <b>Báo quân số</b> '
      + 'để bật hoặc tắt (có ↩ Hoàn tác). Bấm <b>👥 Đổi người đón</b> để giao người.' + (qt ? ' Nhà máy mới: <b>➕ Thêm nhà máy</b>.' : '') + '</div>';
    var nut = function (viec, ma, chu, dang) {
      return '<button type="button" class="vp-nut vp-bdk-nut" data-bdk="' + viec + '" data-ma="' + vpThoat_(ma) + '"' + (dang ? ' disabled' : '') + '>' +
        (dang ? '⏳ Đang lưu…' : chu) + '</button>';
    };
    var chuaDon = function (r) { return !(r.don || []).length; };
    vpSauVe = function () {
      moBang_(vpEl_('vp_bang'), { id: 'quan_ly_nha_may', tep: 'nha-may', dong: kq.ds, the_tieu_de: 'ten_cong_ty', the_nhan: 'dang_dung',
        rong: qt ? 'Chưa có nhà máy nào — bấm ➕ Thêm nhà máy.' : 'Đội bạn chưa có nhà máy nào — báo quản trị gắn nhà máy vào đội.',
        tim: ['ten_cong_ty', 'ma_ct', 'nhom', 'khu_vuc', 'don'],
        loc: [{ k: 'loai', ten: 'Mảng', ds: [['thoi_vu', 'Thời vụ'], ['chinh_thuc', 'Chính thức']], khop: function (r, v) { return r.loai === v; } },
              { k: 'dang_dung', ten: 'Tình trạng', ds: [['co', 'Đang tuyển'], ['khong', 'Tạm ngừng']],
                khop: function (r, v) { return r.dang_dung === (v === 'co'); } },
              { k: 'don', ten: 'Người đón', ds: [['chua', '⚠️ Chưa có người đón'], ['co', 'Đã có người đón']],
                khop: function (r, v) { return chuaDon(r) === (v === 'chua'); } }],
        tong: function (ds) {
          var mo = ds.filter(function (r) { return r.dang_dung; }).length;
          var thieu = ds.filter(function (r) { return r.dang_dung && chuaDon(r); }).length;
          return 'Tổng: <b>' + ds.length + '</b> nhà máy · ✅ <b>' + mo + '</b> đang tuyển' + (ds.length - mo ? ' · ⏸ <b>' + (ds.length - mo) + '</b> tạm ngừng' : '') +
            (thieu ? ' · ⚠️ <b>' + thieu + '</b> đang tuyển mà chưa có người đón' : '');
        },
        cot: [{ k: 'ten_cong_ty', ten: 'Tên' }, { k: 'ma_ct', ten: 'Mã', md: qt }, { k: 'ten_loai', ten: 'Mảng' }, { k: 'nhom', ten: 'Đội' },
              { k: 'khu_vuc', ten: 'Khu vực', md: false },
              { k: 'dang_dung', ten: 'Tuyển', chu: function (r) { return r.dang_dung ? 'Đang tuyển' : 'Tạm ngừng'; },
                ve: function (r) {
                  var dang = vpQLNM.dangBat[r.ma_ct + '|dang_dung'];
                  return (r.dang_dung ? '<span class="vp-tot">✅ Đang tuyển</span>' : '<span class="vp-xau">⏸ Tạm ngừng</span>') + '<br>' +
                    nut('tuyen', r.ma_ct, r.dang_dung ? '⏸ Tạm ngừng tuyển' : '▶ Mở tuyển lại', dang);
                } },
              { k: 'bao_quan_so', ten: 'Báo quân số', chu: function (r) { return r.bao_quan_so ? 'Phải báo' : 'Không cần báo'; },
                ve: function (r) {
                  var dang = vpQLNM.dangBat[r.ma_ct + '|bao_quan_so'];
                  return (r.bao_quan_so ? '<span class="vp-tot">📊 Phải báo</span>' : '<span>🚫 Không cần báo</span>') + '<br>' +
                    nut('bqs', r.ma_ct, r.bao_quan_so ? 'Thôi báo quân số' : '📊 Bật báo quân số', dang);
                } },
              { k: 'don', ten: 'Người đón', chu: function (r) { return vpChuDon_(r) || 'Chưa có người đón'; },
                ve: function (r) {
                  var chu = vpChuDon_(r);
                  return (chu ? vpThoat_(chu) : (r.dang_dung ? '<span class="vp-xau">⚠️ Chưa có người đón</span>' : 'Chưa có người đón')) + '<br>' +
                    nut('don', r.ma_ct, '👥 Đổi người đón', vpQLNM.dangDon);
                } },
              { k: 'zalo_chat_id', ten: 'Nhóm Zalo riêng', md: false, chu: function (r) { return r.zalo_chat_id ? 'Có' : 'Dùng nhóm chung'; } },
              { k: 'ghi_chu', ten: 'Ghi chú', md: false }, { k: 'link', ten: 'Link đăng ký', md: false },
              { k: 'viec', ten: 'Việc', khong_xuat: true, ve: function (r) {
                return '<span class="vp-hang-nut vp-nut-o">' + (qt ? '<button type="button" class="vp-nut" data-nm="sua" data-ma="' + vpThoat_(r.ma_ct) + '">✏️ Sửa</button>' : '') +
                  '<button type="button" class="vp-nut" data-nm="link" data-ma="' + vpThoat_(r.ma_ct) + '">🔗 Link</button></span>';
              } }] });
    };
    return dau + vpHtmlBaoBDK_() +
      (qt && bn.tran && bn.dung > bn.tran * 0.8 ? '<div class="vp-cho">⚠️ Bộ nhớ danh sách nhà máy đã dùng ' + Math.round(bn.dung * 100 / bn.tran) +
        '%. Gần đầy thì không thêm được nữa — nhờ người cài hệ dọn các nhà máy đã thôi hẳn.</div>' : '') +
      '<div class="vp-hang-nut">' + (qt ? '<button type="button" class="vp-nut-chinh" data-nm="them">➕ Thêm nhà máy</button>' : '') +
      '<button type="button" class="vp-nut vp-bdk-nut" data-thu-lai="ct_ds"' + (vpQLNM.dang ? ' disabled' : '') + '>' +
      (vpQLNM.dang ? '⏳ Đang lấy bản mới…' : '🔄 Lấy lại') + '</button></div>' +
      (vpQLNM.loi ? '<div class="vp-loi">⚠️ Chưa lấy được bản mới: ' + vpThoat_(vpQLNM.loi) + ' Đang hiện bản lấy lúc trước.</div>' : '') +
      '<div class="vp-bang" id="vp_bang"></div>';
  },
  thong_tin_cong_ty: function () {
    return '<div class="vp-goi-y">👉 Thông tin chung của công ty — ai cũng xem được, không cần đăng nhập. Cần đưa vào Excel: bấm '
      + '<b>📋 Chép dán Excel</b> hoặc <b>⬇ Tải file Excel</b>.</div>' +
      vpHtmlCongKhai_(function (kq) {
        // 3.65 vé 04: khuôn bảng chung (bang-chung.js). Thiếu tệp đó thì bày như 3.64.
        if (typeof moBang_ === 'function') {
          vpSauVe = function () {
            moBang_(vpEl_('vp_bang'), { id: 'thong_tin_cong_ty', tep: 'thong-tin-cong-ty', dong: kq.thong_tin, tim: ['ten', 'gia_tri'],
              the_tieu_de: 'ten', rong: 'Chưa có thông tin nào — quản trị gõ ở Quản trị, mục Thông tin công ty.',
              cot: [{ k: 'ten', ten: 'Mục' }, { k: 'gia_tri', ten: 'Thông tin', ve: function (r) { return vpGiaTri_(r.gia_tri); } }] });
          };
          return '<div class="vp-bang" id="vp_bang"></div>';
        }
        if (!kq.thong_tin.length) return '<div class="vp-the vp-ghi-mo">Chưa có thông tin nào — quản trị gõ ở Quản trị, mục Thông tin công ty.</div>';
        return '<dl class="vp-the vp-tt">' + kq.thong_tin.map(function (r) {
          return '<div class="vp-tt-dong"><dt>' + (vpThoat_(r.ten) || '—') + '</dt><dd>' + vpGiaTri_(r.gia_tri) + '</dd></div>';
        }).join('') + '</dl>';
      });
  },
  thong_bao: function () {
    return '<div class="vp-goi-y">👉 Tin chung cho mọi người. Tin mới nhất ở trên.</div>' +
      vpHtmlCongKhai_(function (kq) {
        if (!kq.thong_bao.length) return '<div class="vp-the vp-ghi-mo">Chưa có thông báo nào.</div>';
        return kq.thong_bao.map(function (t) {
          var phu = [t.ngay, t.nguoi_dang].filter(function (x) { return x; }).map(vpThoat_).join(' · ');
          return '<article class="vp-the"><div class="vp-tb-tieu">📢 ' + (vpThoat_(t.tieu_de) || '(Không có tiêu đề)') + '</div>' +
            (phu ? '<div class="vp-tb-phu">' + phu + '</div>' : '') +
            (t.noi_dung ? '<div class="vp-tb-noi">' + vpThoat_(t.noi_dung) + '</div>' : '') + '</article>';
        }).join('');
      });
  },
  nha_may_dang_tuyen: function () {
    var dau = '<div class="vp-goi-y">👉 Các nhà máy đang nhận người. Cần hỏi: bấm <b>📞 số điện thoại</b> để gọi người phụ trách. '
      + 'Muốn ghi người đi làm: bấm <b>📝 Đăng ký lao động</b> ở cuối danh sách.</div>';
    if (!vpNM.kq && !vpNM.loi) vpLayNhaMay_();
    if (!vpLH.kq && !vpLH.loi) vpLayLienHe_();
    if (!vpNM.kq) return dau + (vpNM.loi ? vpHtmlLoi_(vpNM.loi, 'nha_may') : VP_CHO);
    var ds = vpNM.kq.danh_sach || [];
    var nhom = [['thoi_vu', '🟦 Thời vụ'], ['chinh_thuc', '🟩 Chính thức'], ['', 'Khác']];
    var than = nhom.map(function (n) {
      var cua = ds.filter(function (c) { return n[0] ? c.loai === n[0] : c.loai !== 'thoi_vu' && c.loai !== 'chinh_thuc'; });
      if (!cua.length) return '';
      return '<section class="vp-the"><div class="vp-nhom-ten">' + n[1] + ' · ' + cua.length + ' nhà máy</div><ul class="vp-nm-ds">' +
        cua.map(function (c) {
          return '<li><div class="vp-nm-ten">🏭 ' + vpThoat_(c.ten_cong_ty) + '</div>' + vpHtmlPhuTrach_(c.ma_ct) + '</li>';
        }).join('') + '</ul></section>';
    }).join('') || '<div class="vp-the vp-ghi-mo">Hiện chưa có nhà máy nào đang tuyển.</div>';
    var ghi = vpNM.loi ? '<div class="vp-loi">⚠️ Chưa lấy được bản mới: ' + vpThoat_(vpNM.loi) + ' Đang hiện danh sách lưu trong '
        + 'máy.</div><button type="button" class="vp-nut" data-thu-lai="nha_may">🔄 Thử lại</button>'
      : (vpNM.dang ? '<div class="vp-ghi-mo">⏳ Đang lấy bản mới…</div>' : '');
    // 3.70 — người phụ trách: đang lấy / hỏng thì nói MỘT lần trên danh sách, nhà máy vẫn hiện
    ghi += vpLH.loi ? '<div class="vp-loi">⚠️ Chưa lấy được người phụ trách: ' + vpThoat_(vpLH.loi) + '</div>'
        + '<button type="button" class="vp-nut" data-thu-lai="lien_he">🔄 Thử lại</button>'
      : (!vpLH.kq ? '<div class="vp-ghi-mo">⏳ Đang lấy người phụ trách và số điện thoại…</div>' : '');
    return dau + ghi + than + '<a class="vp-nut-chinh" href="index.html">📝 Đăng ký lao động</a>';
  },
  // 3.65 vé 05: chỉ xem · 3.68 vé 02–03: thêm / sửa / khoá ngay trên trang (máy chủ chặn quyền). Chỉ quản trị.
  tai_khoan_quyen: function () { return vpHtmlNguoi_('tai_khoan_quyen'); },
  // Phiếu P7 — màn "Ai được làm gì" (bộ phận có những việc gì), vẽ bởi ai-duoc-gi.js
  ai_duoc_gi: function () {
    return (typeof AiDuocGi !== 'undefined' && AiDuocGi.ve) ? AiDuocGi.ve()
      : '<div class="vp-loi">⚠️ Trang chưa tải đủ. Tải lại trang.</div>';
  },
  noi_cong_luong: function () {
    return (typeof NoiTaiKhoan !== 'undefined' && NoiTaiKhoan.ve) ? NoiTaiKhoan.ve()
      : '<div class="vp-loi">⚠️ Trang chưa tải đủ. Tải lại trang.</div>';
  },
  // Phiếu Q2 — 4 mục điều khiển hệ, vẽ bởi quan-tri.js (tự có đầu màn "◀ Quản trị")
  suc_khoe_he: function () { return vpQuanTri_('suc_khoe_he'); },
  sua_thong_tin: function () { return vpQuanTri_('sua_thong_tin'); },
  ban_tin: function () { return vpQuanTri_('ban_tin'); },
  lich_su_sua: function () { return vpQuanTri_('lich_su_sua'); },
  khoa_bot: function () { return vpQuanTri_('khoa_bot'); }
};
function vpQuanTri_(muc) {
  return typeof QuanTri !== 'undefined' ? QuanTri.ve(muc) : '<div class="vp-loi">⚠️ Trang chưa tải đủ. Tải lại trang.</div>';
}

var vpSauVe = null;   // 3.65: việc phải làm SAU khi vùng dữ liệu đã có HTML (khuôn bảng gắn vào #vp_bang)
function vpVeMuc_() {
  var f = vpTimViec_(vpMuc), gom = vpLaManGom_(vpMuc) ? vpNhomCuaToi_(vpMuc) : null;
  vpSauVe = null;
  // Phiếu P5 — mục 🔒 / chưa kiểm được: chỉ vẽ câu nói rõ, KHÔNG gọi máy chủ
  var qy = f && vpQuyen_(), st = qy ? vpTrangThai_(f.v, vpCoVe_(), qy) : '';
  vpStDaVe = vpStMuc_();
  if (st === 'khoa') { vpEl_('vp_trang').innerHTML = vpHtmlKhoa_(f, qy); return; }
  if (st === 'cho') { vpEl_('vp_trang').innerHTML = vpHtmlChoQuyen_(f); return; }
  if (f && f.v.cu) return;
  if (vpMuc === 'tai_khoan') vpEl_('vp_trang').innerHTML = vpHtmlTaiKhoan_();
  else if (gom) vpEl_('vp_trang').innerHTML = '<h1>' + gom.d.bt + ' ' + vpThoat_(gom.d.ten) + '</h1>' + VP_TRANG[vpMuc]();
  else if (f && typeof QuanTri !== 'undefined' && QuanTri.la(vpMuc)) vpEl_('vp_trang').innerHTML = VP_TRANG[vpMuc]();
  else vpEl_('vp_trang').innerHTML = !f ? vpHtmlChuKhach_()
    : '<div class="vp-duong">' + f.dm.bt + ' ' + vpThoat_(f.dm.ten) + ' ›</div><h1>' + f.v.bt + ' ' + vpThoat_(f.v.ten) + '</h1>' +
      VP_TRANG[vpMuc]();
  if (vpSauVe) { var sau = vpSauVe; vpSauVe = null; sau(); }
  if (vpMuc === 'tai_khoan_quyen' && vpTKM.panel) {
    var pn = vpTKM.panel;
    var sig = [pn.loai, pn.khoa, pn.buoc, pn.goi, pn.maCN, pn.muc, pn.chan || ''].join('|');
    if (sig !== vpTKM.buocSig) {
      vpTKM.buocSig = sig;
      if (typeof window !== 'undefined' && window.scrollTo) window.scrollTo(0, 0);
    }
  } else vpTKM.buocSig = '';
}
function vpHtmlKhoa_(f, qy) {
  var nho = (qy.q && qy.q.nho) || {}, tk = vpTK_().tk || {};
  var c = VP_CHUC_NANG[(f.v.cn || [])[0]] || {};
  return Chung.manKhoa({ ten: vpTenMuc_(f.v), bo_phan: (c.truong || f.v.muc === 'doi' ? 'trưởng nhóm ' : '') + vpBoPhanMuc_(f.dm, f.v), nguoi: nho.ten, sdt: nho.sdt, toi: tk.ten_nguoi,
                         luong_cu: f.v.id === 'cong_luong' ? f.v.cu : '', ve: '#trang-chu' });
}
function vpHtmlChoQuyen_(f) {
  return '<h1>' + f.v.bt + ' ' + vpThoat_(vpTenMuc_(f.v)) + '</h1>' + (vpDangKiem_()
    ? '<div class="vp-the">Đang kiểm…</div>'
    : '<div class="c-chua-kiem"><span>⚠ Chưa kiểm được. Có thể mạng yếu.</span>' +
      '<button type="button" class="c-nut phu" data-thu-lai="quyen">Thử lại</button></div>');
}

/** Số vừa về: đang xem một mục trong khung thì vẽ lại mục đó (trang chủ không cần số). */
function vpVeLai_() { if ((vpTimViec_(vpMuc) || vpLaManGom_(vpMuc)) && !vpEl_('vp_trang').classList.contains('an')) vpVeMuc_(); }

// ---------------- Bấm (menu thả ở thanh-menu.js) ----------------
vpEl_('vp_trang').addEventListener('click', function (e) {
  // 👤 Tài khoản → Đăng xuất: bấm đúng nút Đăng xuất của mã cũ (hộp hỏi lại, xoá vé + số đã lưu); xong thì vpDoiMan_ đưa về trang chủ
  if (e.target && e.target.closest && e.target.closest('[data-dang-xuat]')) { vpEl_('nut_thoat').click(); return; }
  // 3.65 — 🔑 Đổi mật khẩu
  var m = e.target && e.target.closest ? e.target.closest('[data-dmk]') : null;
  if (m) {
    var viec = m.getAttribute('data-dmk');
    if (viec === 'mo') vpMoMk_(true);
    else if (viec === 'thoi') vpMoMk_(false);
    else if (viec === 'hien') { var h = vpEl_('vp_mk_cu'); vpHienMk_(!!h && h.type === 'password'); }
    else if (viec === 'luu' && !vpDangMk) vpLuuMk_();
    return;
  }
  // 3.75 — bảng điều khiển nhà máy (công tắc, người đón, hoàn tác)
  var bd = e.target && e.target.closest ? e.target.closest('[data-bdk]') : null;
  if (bd) { if (!bd.disabled) vpBamBDK_(bd.getAttribute('data-bdk'), bd); return; }
  // 3.68 — 🏭 Nhà máy
  var nm = e.target && e.target.closest ? e.target.closest('[data-nm]') : null;
  if (nm) { vpBamNM_(nm.getAttribute('data-nm'), nm.getAttribute('data-ma')); return; }
  var mg = e.target && e.target.closest ? e.target.closest('[data-nm-mang]') : null;
  if (mg) { vpChonMangNM_(mg.getAttribute('data-nm-mang')); return; }
  // P7 — màn Tài khoản: thêm việc, sửa việc, bỏ việc, trưởng bộ phận, xem lương
  var tk = e.target && e.target.closest ? e.target.closest('[data-tkm]') : null;
  if (tk) { if (!tk.disabled) vpBamTKM_(tk.getAttribute('data-tkm'), tk); return; }
  var nbp = e.target && e.target.closest ? e.target.closest('[data-ng-bp]') : null;
  if (nbp) { vpChonBpThem_(nbp.getAttribute('data-ng-bp')); return; }
  // 3.68 — thêm / sửa / khoá người
  var ng = e.target && e.target.closest ? e.target.closest('[data-ng]') : null;
  if (ng) { vpBamNG_(ng.getAttribute('data-ng'), ng.getAttribute('data-khoa')); return; }
  var lo = e.target && e.target.closest ? e.target.closest('[data-ng-loai]') : null;
  if (lo) { vpChonLoaiNG_(lo.getAttribute('data-ng-loai')); return; }
  var b = e.target && e.target.closest ? e.target.closest('[data-thu-lai]') : null;
  if (!b) return;
  if (b.getAttribute('data-thu-lai') === 'q_doc') { vpTKM.qdLoi = ''; vpLayQD_(); }
  else if (b.getAttribute('data-thu-lai') === 'nha_may') { vpNM.loi = ''; vpLayNhaMay_(); }
  else if (b.getAttribute('data-thu-lai') === 'quyen') { if (typeof layGoiMoi === 'function') layGoiMoi(); }
  else if (b.getAttribute('data-thu-lai') === 'lien_he') { vpLH.loi = ''; vpLayLienHe_(); }
  else if (b.getAttribute('data-thu-lai') === 'tk_ds') { vpTKQ.loi = ''; vpLayTKQ_(); }
  else if (b.getAttribute('data-thu-lai') === 'ct_ds') { vpQLNM.loi = ''; vpQLNM.hopDon = null; vpQLNM.bao = null; vpLayQLNM_(); }
  else { vpCK.loi = ''; vpLayCongKhai_(); }
  vpVeMuc_();
});
// 3.65 — ô mật khẩu: gõ lại thì câu đỏ của ô đó tắt; Enter = Lưu
vpEl_('vp_trang').addEventListener('input', function (e) {
  var id = e.target && e.target.id;
  if (VP_O_MK.some(function (o) { return o[0] === id; })) vpBaoMk_(id, '');
  // 3.68 — 🏭 Nhà máy: gõ tên → gợi ý mã (tới khi người dùng tự gõ ô Mã); gõ lại ô nào thì câu đỏ ô đó tắt
  if (id === 'vp_nm_ten') vpGoiYMaNM_();
  if (id === 'vp_bdk_tim') vpLocDon_();   // 3.75
  if (id === 'vp_nm_ma') vpQLNM.maTay = !!vpGiaO_('vp_nm_ma');
  // P7 — màn Tài khoản: tìm người, tìm nhà máy trong tấm thêm việc / thêm người
  if (id === 'vp_tkm_tim') { vpTKM.tim = e.target.value || ''; vpVeTkmDs_(); return; }
  if (id === 'vp_tkm_tim_nm') { if (vpTKM.panel) { vpTKM.panel.timNM = e.target.value || ''; vpVeTkmNm_(); } return; }
  if (id === 'vp_ng_tim_nm') { vpNG.bpTim = e.target.value || ''; vpVeNgNm_(); return; }
  if (id === 'vp_tkm_mk') { if (vpTKM.panel) { vpTKM.panel.loiMk = ''; vpBaoO_('vp_tkm_mk', ''); } return; }
  if (id && (id.indexOf('vp_nm_') === 0 || id.indexOf('vp_ng_') === 0)) vpBaoO_(id, '');
});
// P7 — ô tích trong tấm thêm việc / thêm người mới
vpEl_('vp_trang').addEventListener('change', function (e) {
  var t = e.target;
  if (!t || typeof t.getAttribute !== 'function') return;
  var panel = vpTKM.panel;
  if (t.getAttribute('data-tkm-nm') != null) {
    if (!panel) return;
    var ma = String(t.value || '').toUpperCase();
    if (t.checked) panel.nhaMay[ma] = 1; else delete panel.nhaMay[ma];
    delete panel.nhaMay[ma.toLowerCase()];
    panel.maYC = ''; panel.loiNM = ''; panel.loi = '';
    var ln = vpEl_('vp_tkm_nm_loi'); if (ln) { ln.textContent = ''; vpLop_(ln, 'an', true); }
    return;
  }
  if (t.getAttribute('data-tkm-moinm') != null) {
    if (!panel) return;
    if (!t.checked) { panel.moiNM = false; panel.maYC = ''; vpVeLai_(); return; }
    t.checked = false;
    var hoi = (typeof Chung !== 'undefined' && Chung.hoi) ? Chung.hoi({
      tieu: 'Dùng mọi nhà máy?',
      noi: 'Việc này sẽ áp dụng cho mọi nhà máy, kể cả nhà máy thêm sau.',
      lam: 'Dùng mọi nhà máy', thoi: 'Thôi'
    }) : Promise.resolve(false);
    hoi.then(function (ok) {
      if (!ok || vpTKM.panel !== panel) return;
      panel.moiNM = true; panel.maYC = ''; panel.loiNM = ''; panel.loi = '';
      vpVeLai_();
    });
    return;
  }
  if (t.getAttribute('data-tkm-truong') != null) {
    if (!panel) {
      var khoa = t.getAttribute('data-khoa'), i = Number(t.getAttribute('data-i')), p = vpTkmNguoi_(khoa);
      if (!p) return;
      var s = (p.suat || [])[i]; if (!s) return;
      var nm = adgNmList_(s.nha_may), obj = {}, moi = nm.indexOf('*') >= 0;
      if (!moi) nm.forEach(function (m) { obj[String(m).toUpperCase()] = 1; });
      vpTkmMoPanel_('truong', khoa, { goi: s.goi, i: i, buoc: 3, bat: !!t.checked, nhaMay: obj, moiNM: moi });
    } else if (panel.loai === 'sua') {
      panel.truong = !!t.checked; panel.maYC = ''; panel.loi = ''; panel.loiPhu = '';
      vpVeLai_();
    }
    return;
  }
  if (t.getAttribute('data-ng-nm') != null) {
    var ma2 = String(t.value || '').toUpperCase();
    if (t.checked) vpNG.bpNM[ma2] = 1; else delete vpNG.bpNM[ma2];
    delete vpNG.bpNM[ma2.toLowerCase()];
    vpNG.bpLoiNM = '';
    var l2 = vpEl_('vp_ng_bp_nm_loi'); if (l2) { l2.textContent = ''; vpLop_(l2, 'an', true); }
    return;
  }
  if (t.getAttribute('data-ng-moinm') != null) {
    if (!t.checked) { vpNG.bpMoi = false; vpVeNgNm_(); return; }
    t.checked = false;
    var hoi2 = (typeof Chung !== 'undefined' && Chung.hoi) ? Chung.hoi({
      tieu: 'Dùng mọi nhà máy?', noi: 'Người này làm được ở mọi nhà máy, kể cả nhà máy thêm sau.',
      lam: 'Dùng mọi nhà máy', thoi: 'Thôi'
    }) : Promise.resolve(false);
    hoi2.then(function (ok) {
      if (!ok || !vpNG.bp) return;
      vpNG.bpMoi = true; vpNG.bpLoiNM = ''; vpVeMuc_();
    });
  }
});
vpEl_('vp_trang').addEventListener('keydown', function (e) {
  var id = e.target && e.target.id;
  if (e.key === 'Enter' && !vpDangMk && VP_O_MK.some(function (o) { return o[0] === id; })) vpLuuMk_();
});
window.addEventListener('hashchange', vpTheoDuong_);

// Vẽ lần đầu khi cả trang (kể cả khối mã cũ) đã chạy xong. Mã cũ đổi màn trước đó thì vpDoiMan_ đã vẽ phần của nó.
vpMuc = vpDocDuong_();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vpVe_); else vpVe_();
