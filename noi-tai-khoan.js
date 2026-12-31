/* ============================================================
 * PHIẾU P11 — màn "Nối tài khoản công–lương" (chuyển từng người) + thẻ Trang Đón cần đăng nhập không
 * ============================================================
 * Nạp sau thanh-menu.js, trước vanphong.js. Dùng lại lớp CSS của màn Tài khoản. Không tự xét quyền: máy chủ chặn.
 */
var NoiTaiKhoan = (function () {
  var NHOM_TEN = {
    ngay: 'Chuyển được ngay', ten: 'Cần xem lại tên', doi_mk: 'Chờ người đó đổi mật khẩu',
    chua_tk: 'Chưa có tài khoản Trang chủ', sua: 'Cần sửa trước', da: 'Đã chuyển'
  };
  var NHOM_TT = ['ngay', 'ten', 'doi_mk', 'chua_tk', 'sua', 'da'];
  var S = moiS_();
  function moiS_() {
    return {
      ve: '', dang: false, kq: null, loi: '', loiMa: '', lan: 0, tim: '',
      nhap: null, gui: false, bao: '', guiTaoKhoa: '', tao: {}, loiThem: {},
      don: { dang: false, hien: undefined, chon: '', loi: '', xong: '', luuLoi: '', maYC: '', gui: false }
    };
  }
  function quen_() { var ve = String((typeof veHienTai_ === 'function' ? veHienTai_() : '') || ''); S = moiS_(); S.ve = ve; }
  function veHienTai_() { try { return localStorage.getItem(typeof VP_KHOA_VE !== 'undefined' ? VP_KHOA_VE : 'phien_ds_v3') || ''; } catch (e) { return ''; } }
  function maMoi_(tien) { return (tien || 'ntl') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); }
  function e_(s) { return vpThoat_(s); }
  function veLai_() { if (typeof vpVeLai_ === 'function') vpVeLai_(); }
  function cauLoi_(x) { return (typeof vpCauLoi_ === 'function') ? vpCauLoi_(x) : ((x && (x.loi || x.message)) || 'Không nối được máy chủ. Kiểm tra mạng rồi thử lại.'); }
  function layVe_() { try { return localStorage.getItem(VP_KHOA_VE) || ''; } catch (x) { return ''; } }
  function goiDoc_(body) {
    if (typeof vpGoi_ === 'function') return vpGoi_(body);
    return Promise.resolve({ ok: false, loi: 'Trang chưa tải đủ. Tải lại trang.' });
  }
  function goiGhi_(body) {
    if (typeof goiMayChu_ !== 'function' || typeof TOKEN_API === 'undefined') return Promise.resolve({ ok: false, loi: 'Trang chưa tải đủ. Tải lại trang. Chưa lưu gì.' });
    var b = { token: TOKEN_API, phien: layVe_() };
    for (var k in body) if (Object.prototype.hasOwnProperty.call(body, k)) b[k] = body[k];
    try { return Promise.resolve(goiMayChu_(b)); } catch (e) { return Promise.reject(e); }
  }
  function tenCua_(p) { return p.ten_luong || p.ten_td || '(chưa có tên)'; }
  function chuanTim_(s) {
    var t = String(s == null ? '' : s);
    try {
      if (t.normalize) t = t.normalize('NFD').replace(new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']', 'g'), '');
    } catch (x) {}
    return t.toLowerCase().replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
  }
  function timNguoi_(khoa) {
    var ds = (S.kq && S.kq.nguoi) || [];
    for (var i = 0; i < ds.length; i++) if (String(ds[i].khoa) === String(khoa)) return ds[i];
    return null;
  }

  /* ---------- Lấy danh sách ---------- */
  function layDanhSach_() {
    var lan = ++S.lan, ve = veHienTai_();
    S.dang = true; S.loi = ''; S.loiMa = '';
    goiDoc_({ hanh_dong: 'q_luong_doc' }).then(function (kq) {
      if (lan !== S.lan) return;
      S.dang = false;
      if (kq && kq.ok) { S.kq = kq; S.loi = ''; S.loiMa = ''; }
      else if (kq && kq.ma === 'HET_PHIEN') return;
      else {
        S.kq = null;
        S.loi = (kq && kq.loi) || 'Chưa đọc được bên công–lương. Thử lại.';
        S.loiMa = (kq && kq.ma) || '';
      }
      if (ve !== veHienTai_()) { quen_(); return; }
      veLai_();
    }, function () {
      if (lan !== S.lan) return;
      S.dang = false; S.kq = null; S.loi = 'Chưa đọc được bên công–lương. Thử lại.'; S.loiMa = '';
      veLai_();
    });
  }
  function donMa_(v) {
    var s = String(v == null ? '' : v).toLowerCase();
    if (s.indexOf('bat_buoc') >= 0 || s.indexOf('bắt buộc') >= 0 || s.indexOf('bắt buộc') >= 0 || s === 'bắt buộc') return 'bat_buoc';
    if (s.indexOf('nhac') >= 0 || s.indexOf('nhắc') >= 0) return 'nhac';
    return 'chua';
  }
  function donNhan_(ma) {
    if (ma === 'nhac') return 'Nhắc';
    if (ma === 'bat_buoc') return 'Bắt buộc';
    return 'Chưa bắt';
  }
  function layDon_() {
    if (S.don.dang) return;
    S.don.dang = true; S.don.loi = '';
    goiDoc_({ hanh_dong: 'dk_cai_doc', muc: 'he_thong' }).then(function (kq) {
      S.don.dang = false;
      if (kq && kq.ok) {
        var it = null;
        (kq.ds || []).forEach(function (x) { if (x && x.o === 'don_dang_nhap') it = x; });
        S.don.hien = donMa_(it ? it.gia_tri : (S.kq && S.kq.don_dang_nhap));
        S.don.chon = S.don.hien; S.don.loi = ''; S.don.maYC = '';
      } else if (kq && kq.ma === 'HET_PHIEN') { return; }
      else if (S.kq && typeof S.kq.don_dang_nhap !== 'undefined' && kq && (kq.ma === 'SAI_MUC' || kq.ma === 'SAI_HANH_DONG')) {
        S.don.hien = donMa_(S.kq.don_dang_nhap); S.don.chon = S.don.hien; S.don.loi = ''; S.don.maYC = '';
      } else {
        S.don.loi = cauLoi_(kq);
      }
      veLai_();
    }, function () {
      S.don.dang = false; S.don.loi = 'Không nối được máy chủ. Thử lại.';
      veLai_();
    });
  }
  function thuLaiHet_() {
    S.lan = (S.lan || 0) + 1; S.kq = null; S.loi = ''; S.loiMa = ''; S.dang = false; S.nhap = null; S.bao = '';
    S.loiThem = {}; S.guiTaoKhoa = ''; S.tim = '';
    S.don = { dang: false, hien: undefined, chon: '', loi: '', xong: '', luuLoi: '', maYC: '', gui: false };
    layDanhSach_();
    veLai_();
  }

  /* ---------- Vẽ thẻ người ---------- */
  function dongMoTa_(nhan, arr) {
    var chu = (arr || []).map(String).join(' · ');
    return '<div class="vp-tkm-dong"><b>' + e_(nhan) + '</b> ' + e_(chu) + '</div>';
  }
  function chuaAiXemLuong_() {
    var ds = (S.kq && S.kq.nguoi) || [];
    for (var i = 0; i < ds.length; i++) {
      var v = String((ds[i] && ds[i].vi_sao) || '');
      if (v.indexOf('Phải có một quản trị xem được lương') === 0) return true;
    }
    return false;
  }
  function canhBaoLuong_() {
    return '<div class="vp-cho ntl-canh-luong" role="alert">' +
      '<div class="ntl-canh-luong-chu">⚠ Chưa ai được xem lương, nên chưa chuyển được người làm lương.</div>' +
      '<a class="vp-nut-chinh ntl-canh-luong-nut" href="#tai-khoan-quyen">Mở màn Tài khoản</a>' +
      '</div>';
  }
  function manhLoiNhan_(ten) { return ten + ' mở Trang chủ, đăng nhập bằng mật khẩu tạm rồi đổi mật khẩu.'; }
  function manhLoiNhanTao_(t) {
    return t.ten + ' mở Trang chủ, đăng nhập bằng tên đăng nhập ' + t.dang_nhap + ' và mật khẩu tạm ' + t.mk + ', rồi đổi mật khẩu.';
  }
  function taoBox_(p) {
    var t = S.tao && S.tao[p.khoa];
    if (!t) return '';
    return '<div class="vp-xong ntl-tao-xong" role="status">' +
      '<div class="ntl-tao-dau">Đã tạo tài khoản Trang chủ cho <b>' + e_(t.ten) + '</b>.</div>' +
      '<div class="ntl-tao-dn">Tên đăng nhập: <b>' + e_(t.dang_nhap) + '</b></div>' +
      '<div class="ntl-tao-mk">Mật khẩu tạm: <b>' + e_(t.mk) + '</b></div>' +
      '<div class="ntl-tao-dan">Chỉ hiện một lần này. ' + e_(t.ten) + ' mở Trang chủ, đăng nhập bằng mật khẩu tạm rồi đổi mật khẩu.</div>' +
      '<div class="ntl-tao-nut"><button type="button" class="vp-nut" data-ntl="chep-tao" data-khoa="' + e_(p.khoa) + '">Chép lời nhắn</button></div>' +
      '</div>';
  }
  function formNhap_(p) {
    var n = S.nhap, bat = n.mode === 'bat', ten = tenCua_(p);
    var h = '<div class="vp-ghi-mo" style="overflow-wrap:anywhere">' + e_(bat ? ('Xác nhận bật tài khoản chung cho ' + ten + '.') : ('Trả ' + ten + ' về đăng nhập riêng như trước.')) + '</div>' +
      '<label class="c-nhan" for="vp_ntl_mk">Mật khẩu của bạn</label>' +
      '<input class="c-o" id="vp_ntl_mk" type="password" autocomplete="off" placeholder="Mật khẩu bạn vẫn dùng để đăng nhập"' + (S.gui ? ' disabled' : '') + '>' +
      '<div class="c-loi-o' + (n.loiMk ? '' : ' an') + '" id="vp_ntl_mk_loi" role="alert">' + e_(n.loiMk || '') + '</div>';
    if (n.loi) h += '<div class="c-loi-o" role="alert" style="overflow-wrap:anywhere">' + e_(n.loi) + '</div>';
    h += '<div class="vp-tkm-nut-chinh"><button type="button" class="vp-nut-chinh" data-ntl="gui" data-khoa="' + e_(p.khoa) + '"' + (S.gui ? ' disabled' : '') + '>' +
      (S.gui ? '⏳ Đang lưu…' : (bat ? '💾 Bật' : '💾 Dùng cách cũ')) + '</button></div>' +
      '<div class="vp-tkm-nut-phu"><button type="button" class="vp-nut" data-ntl="huy" data-khoa="' + e_(p.khoa) + '"' + (S.gui ? ' disabled' : '') + '>Thôi</button></div>';
    return h;
  }
  function nutChinh_(viec, khoa, chu, dis) {
    return '<div class="vp-tkm-nut-chinh"><button type="button" class="vp-nut-chinh" data-ntl="' + viec + '" data-khoa="' + e_(khoa) + '"' + (dis ? ' disabled' : '') + '>' + e_(chu) + '</button></div>';
  }
  function nutPhu_(viec, khoa, chu, dis) {
    return '<div class="vp-tkm-nut-phu"><button type="button" class="vp-nut" data-ntl="' + viec + '" data-khoa="' + e_(khoa) + '"' + (dis ? ' disabled' : '') + '>' + e_(chu) + '</button></div>';
  }
  function coTheBat_(p) {
    var v = S.kq && S.kq.luong_chung;
    return v === true || /^co$/i.test(String(v == null ? '' : v).trim());
  }
  function theNguoi_(p) {
    var ten = tenCua_(p);
    var tim = chuanTim_([ten, p.ten_luong, p.ten_td, p.khoa].join(' '));
    var h = '<section class="vp-the vp-tkm-the ntl-the" data-ntl-the="' + e_(p.khoa) + '" data-ntl-tim="' + e_(tim) + '">' +
      '<div class="vp-nhom-ten vp-tkm-ten">' + e_(ten) + '</div>';
    if (p.nhom === 'hong') {
      h += '<div class="vp-loi ntl-hong" role="alert" style="overflow-wrap:anywhere">⚠ ' + e_(p.loi || 'Dữ liệu bên công–lương chưa đúng. Sửa ở Sheet công–lương.') + '</div></section>';
      return h;
    }
    if (p.ten_td && p.ten_td !== p.ten_luong) h += '<div class="vp-tkm-dong vp-ghi-mo">Tài khoản Trang chủ: ' + e_(p.ten_td) + '</div>';
    if (p.lech) {
      h += dongMoTa_('Trước:', p.truoc) + dongMoTa_('Sau:', p.sau);
      h += '<div class="vp-cho" role="alert" style="overflow-wrap:anywhere">⚠ Trước và Sau khác nhau. ' + e_(p.lech_chi || '') + '</div>';
    } else {
      var quyen = (p.truoc && p.truoc[0]) || (p.sau && p.sau[0]) || 'Không có quyền gì';
      h += '<div class="vp-tkm-dong ntl-quyen"><b>Quyền:</b> ' + e_(quyen) + '</div>';
    }
    if (S.tao && S.tao[p.khoa]) h += taoBox_(p);
    if (p.loi) h += '<div class="vp-cho" role="alert" style="overflow-wrap:anywhere">⚠ ' + e_(p.loi) + '</div>';
    if (p.vi_sao) {
      if (chuaAiXemLuong_()) h += '<div class="ntl-cho-luong">🔒 Chờ có người xem được lương</div>';
      else h += '<div class="vp-cho" role="alert" style="overflow-wrap:anywhere">⚠ ' + e_(p.vi_sao) + '</div>';
    }
    if (p.mk_vua_dat) h += '<div class="vp-cho" role="alert" style="overflow-wrap:anywhere">⚠ ' + e_(p.mk_vua_dat) + '</div>';

    if (p.bat) {
      if (p.khong_quyen) h += '<div class="vp-cho" role="status" style="overflow-wrap:anywhere">⚠ ' + e_(ten) + ' đang không làm được gì ở công–lương.</div>';
      else h += '<div class="vp-xong" role="status">✅ ' + e_(ten) + ' dùng tài khoản chung</div>';
      if (S.nhap && S.nhap.khoa === p.khoa) h += formNhap_(p);
      else h += nutPhu_('tat', p.khoa, 'Dùng cách cũ cho ' + ten, false);
      h += '</section>';
      return h;
    }

    if (p.nhom === 'chi_o_luong') {
      if (p.can_lam === 'dang_khoa') h += '<div class="vp-cho" role="alert">⚠ Tài khoản đang bị khoá ở công–lương.</div>';
      else if (!p.loi && !p.vi_sao) {
        h += '<div class="vp-ghi-mo">Chưa có tài khoản ở Trang chủ.</div>';
        if (S.loiThem[p.khoa]) h += '<div class="c-loi-o" role="alert" style="overflow-wrap:anywhere">' + e_(S.loiThem[p.khoa]) + '</div>';
        if (!(S.tao && S.tao[p.khoa])) {
          var dangTao = S.guiTaoKhoa === p.khoa;
          h += nutChinh_('tao', p.khoa, dangTao ? '⏳ Đang tạo tài khoản…' : 'Tạo tài khoản và đưa mật khẩu tạm', !!S.guiTaoKhoa);
        }
      }
      h += '</section>';
      return h;
    }
    if (p.can_lam === 'dang_khoa') {
      h += '<div class="vp-cho" role="alert">⚠ ' + e_(ten) + ' đang bị khoá ở công–lương.</div></section>';
      return h;
    }
    if (p.can_lam === 'cho_doi_mk') {
      if (!(S.tao && S.tao[p.khoa])) h += '<div class="vp-cho" role="alert">⚠ ' + e_(ten) + ' chưa đổi mật khẩu tạm.</div>';
      if (!p.lech && !p.loi && !(S.tao && S.tao[p.khoa])) h += nutPhu_('chep', p.khoa, 'Chép lời nhắn', false);
      h += '</section>';
      return h;
    }
    if (p.lech) { h += '</section>'; return h; }
    if (p.nhom === 'lech_ten') {
      if (!p.sua_duoc) { h += '</section>'; return h; }
      if (!coTheBat_(p)) {
        h += nutChinh_('xac-nhan', p.khoa, 'Đúng là một người', true) + '<div class="vp-ghi-mo">Người cài chưa mở phần này.</div></section>';
        return h;
      }
      if (S.nhap && S.nhap.khoa === p.khoa) h += formNhap_(p);
      else h += nutChinh_('xac-nhan', p.khoa, 'Đúng là một người', false);
      h += '</section>';
      return h;
    }
    if (p.nhom === 'khop') {
      if (!p.sua_duoc) {
        if (!p.loi && !p.vi_sao) h += '<div class="vp-ghi-mo">Chưa bật được cho người này.</div>';
        h += '</section>'; return h;
      }
      if (!coTheBat_(p)) {
        h += nutChinh_('bat', p.khoa, 'Bật cho ' + ten, true) + '<div class="vp-ghi-mo">Người cài chưa mở phần này.</div></section>';
        return h;
      }
      if (S.nhap && S.nhap.khoa === p.khoa) h += formNhap_(p);
      else h += nutChinh_('bat', p.khoa, 'Bật cho ' + ten, false);
      h += '</section>';
      return h;
    }
    h += '</section>';
    return h;
  }

  function nhomViec_(p) {
    if (p.bat) return 'da';
    if (p.nhom === 'hong') return 'sua';
    if (p.can_lam === 'dang_khoa') return 'sua';
    if (p.lech) return 'sua';
    if (p.loi) return 'sua';
    if (p.vi_sao) return 'sua';
    if (p.nhom === 'chi_o_luong') return 'chua_tk';
    if (p.can_lam === 'cho_doi_mk') return 'doi_mk';
    if (p.nhom === 'lech_ten') return (p.sua_duoc && coTheBat_(p)) ? 'ten' : 'sua';
    if (p.nhom === 'khop') return (p.sua_duoc && coTheBat_(p)) ? 'ngay' : 'sua';
    return 'sua';
  }
  function veNhom_(ds) {
    var map = { ngay: [], ten: [], doi_mk: [], chua_tk: [], sua: [], da: [] };
    for (var i = 0; i < ds.length; i++) map[nhomViec_(ds[i])].push(ds[i]);
    var h = '';
    for (var g = 0; g < NHOM_TT.length; g++) {
      var ma = NHOM_TT[g], arr = map[ma];
      if (!arr.length) continue;
      h += '<section class="ntl-nhom" data-ntl-nhom="' + ma + '" data-tong="' + arr.length + '">' +
        '<h2 class="ntl-nhom-ten">' + e_(NHOM_TEN[ma]) + ' <span class="ntl-nhom-so">(' + arr.length + ')</span></h2>' +
        '<div class="vp-tkm-ds">';
      for (var j = 0; j < arr.length; j++) h += theNguoi_(arr[j]);
      h += '</div></section>';
    }
    return h;
  }
  function oTim_() {
    var ds = (S.kq && S.kq.nguoi) || [];
    if (ds.length <= 8) return '';
    return '<div class="ntl-tim"><label class="c-nhan" for="ntl_tim_o">Tìm người</label>' +
      '<input class="c-o" id="ntl_tim_o" type="text" autocomplete="off" placeholder="Tìm người" value="' + e_(S.tim || '') + '"></div>' +
      '<div class="ntl-tim-trong an" id="ntl_tim_trong">Không thấy người nào.</div>';
  }
  function locNguoi_() {
    if (typeof document === 'undefined') return;
    var inp = document.getElementById('ntl_tim_o');
    if (!inp) return;
    var q = chuanTim_(inp.value || '');
    S.tim = inp.value || '';
    var cac = document.querySelectorAll ? document.querySelectorAll('#ntl_ds .ntl-nhom') : [];
    var tong = 0;
    for (var i = 0; i < cac.length; i++) {
      var nhom = cac[i];
      var cards = nhom.querySelectorAll ? nhom.querySelectorAll('.vp-tkm-the') : [];
      var dem = 0;
      for (var j = 0; j < cards.length; j++) {
        var d = cards[j];
        var khop = !q || String(d.getAttribute('data-ntl-tim') || '').indexOf(q) >= 0;
        if (d.classList) {
          if (khop) d.classList.remove('an'); else d.classList.add('an');
        }
        if (khop) dem++;
      }
      var so = nhom.querySelector ? nhom.querySelector('.ntl-nhom-so') : null;
      if (so) so.textContent = '(' + dem + ')';
      if (nhom.classList) {
        if (dem) nhom.classList.remove('an'); else nhom.classList.add('an');
      }
      tong += dem;
    }
    var trong = document.getElementById('ntl_tim_trong');
    if (trong && trong.classList) {
      if (q && !tong) trong.classList.remove('an'); else trong.classList.add('an');
    }
  }

  /* ---------- Thẻ Trang Đón ---------- */
  function theDon_() {
    var h = '<section class="ntl-khu" id="ntl_don" aria-labelledby="ntl_khu_ten">' +
      '<h2 class="ntl-khu-ten" id="ntl_khu_ten">Cài đặt khác</h2>' +
      '<div class="vp-the ntl-don"><div class="vp-nhom-ten">Trang Đón có cần đăng nhập không?</div>';
    if (S.don.hien === undefined && S.don.dang) {
      h += '<div class="vp-ghi-mo">⏳ Đang lấy cài đặt…</div></div></section>';
      return h;
    }
    if (S.don.hien === undefined && S.don.loi) {
      h += '<div class="vp-loi" role="alert">⚠️ ' + e_(S.don.loi) + '</div>' +
        '<button type="button" class="vp-nut" data-ntl="thu-lai-don">🔄 Thử lại</button></div></section>';
      return h;
    }
    var chon = S.don.chon || S.don.hien || 'chua';
    var lua = [
      ['chua', 'Chưa bắt', 'Ai cũng quét được, gõ tên tay'],
      ['nhac', 'Nhắc', 'Vẫn quét được, có nút mời đăng nhập'],
      ['bat_buoc', 'Bắt buộc', 'Phải đăng nhập mới gửi được']
    ];
    h += '<div class="vp-adg-ds">';
    lua.forEach(function (x) {
      h += '<button type="button" class="vp-nut vp-adg-motviec ntl-don-chon" data-ntl="don-chon" data-gt="' + x[0] + '" aria-pressed="' + (chon === x[0] ? 'true' : 'false') + '">' +
        '<span class="ntl-don-chon-dau" aria-hidden="true">✓</span>' +
        '<span class="ntl-don-chon-chu"><b class="ntl-don-chon-ten">' + e_(x[1]) + '</b>' +
        '<span class="ntl-don-chon-phu">' + e_(x[2]) + '</span></span></button>';
    });
    h += '</div>';
    var khac = chon !== S.don.hien;
    h += '<div class="vp-tkm-nut-chinh"><button type="button" class="vp-nut-chinh" data-ntl="don-luu"' + ((S.don.gui || !khac) ? ' disabled' : '') + '>' +
      (S.don.gui ? '⏳ Đang lưu…' : '💾 Lưu') + '</button></div>';
    if (S.don.luuLoi) h += '<div class="c-loi-o" role="alert" style="overflow-wrap:anywhere">' + e_(S.don.luuLoi) + '</div>';
    if (S.don.xong) h += '<div class="vp-xong" role="status" style="overflow-wrap:anywhere">' + e_(S.don.xong) + '</div>';
    h += '</div></section>';
    return h;
  }

  function ve() {
    var ve0 = veHienTai_();
    if (ve0 !== S.ve) { S.ve = ve0; quen_(); }
    if (!S.kq && !S.dang && !S.loi) layDanhSach_();
    if (S.kq && S.don.hien === undefined && !S.don.dang && !S.don.loi) layDon_();
    var h = '';
    if (S.dang && !S.kq) h += '<div class="vp-cho">⏳ Đang lấy danh sách…</div>';
    if (S.loi) {
      h += '<div class="vp-loi" role="alert">⚠️ ' + e_(S.loi) + '</div>';
      if (S.loiMa !== 'CHUA_NOI') h += '<button type="button" class="vp-nut" data-ntl="thu-lai">🔄 Thử lại</button>';
    }
    if (S.kq) {
      var ds = S.kq.nguoi || [], da = 0;
      for (var k = 0; k < ds.length; k++) if (ds[k].bat) da++;
      h += '<p class="ntl-mo">Chuyển xong, người đó chỉ đăng nhập Trang chủ là vào được công–lương. Quyền giữ nguyên.</p>';
      h += '<p class="vp-adg-dau" id="ntl_dem">Đã chuyển ' + da + ' trên ' + ds.length + ' người.</p>';
      if (chuaAiXemLuong_()) h += canhBaoLuong_();
      h += oTim_();
      if (S.bao) h += '<div class="vp-xong" role="status" style="overflow-wrap:anywhere">' + e_(S.bao) + '</div>';
      h += '<div class="ntl-ds" id="ntl_ds">';
      if (!ds.length) h += '<div class="vp-the vp-ghi-mo">Chưa có tài khoản nào bên công–lương.</div>';
      else h += veNhom_(ds);
      h += '</div>';
      h += theDon_();
    }
    if ((S.tim || '').trim() && S.kq && typeof setTimeout === 'function') {
      setTimeout(function () { locNguoi_(); }, 0);
    }
    return h;
  }

  /* ---------- Bấm ---------- */
  function moNhap_(khoa, mode, xacNhan) {
    if (S.gui) return;
    S.nhap = { khoa: khoa, mode: mode, xac_nhan: !!xacNhan, maYC: maMoi_('qlb'), loi: '', loiMk: '' };
    S.loiThem = {}; S.bao = '';
    veLai_();
  }
  function guiNhap_(khoa) {
    if (S.gui || !S.nhap || S.nhap.khoa !== khoa) return;
    var nhap = S.nhap, p = timNguoi_(khoa);
    if (!p) return;
    var mk = (typeof vpGiaO_ === 'function') ? vpGiaO_('vp_ntl_mk') : '';
    nhap.loiMk = ''; nhap.loi = '';
    if (!mk) { nhap.loiMk = 'Gõ mật khẩu của bạn.'; veLai_(); return; }
    if (!nhap.maYC) nhap.maYC = maMoi_('qlb');
    var body = { hanh_dong: 'q_luong_bat', khoa: p.khoa, bat: nhap.mode === 'bat', mat_khau: mk, ma_yeu_cau: nhap.maYC };
    if (nhap.xac_nhan) body.xac_nhan = true;
    S.gui = true; veLai_();
    goiGhi_(body).then(function (kq) {
      if (S.nhap !== nhap) return;
      S.gui = false;
      if (kq && kq.ok) {
        var ten = tenCua_(p), bat = nhap.mode === 'bat';
        S.nhap = null; S.bao = bat ? ('✅ Đã bật cho ' + ten + '.') : ('↩ Đã trả ' + ten + ' về cách cũ.');
        layDanhSach_();
        veLai_();
        return;
      }
      if (kq && kq.ma === 'HET_PHIEN') return;
      if (kq && kq.ma === 'SAI_MAT_KHAU') { nhap.loiMk = kq.loi || 'Mật khẩu không đúng. Gõ lại cho đúng.'; veLai_(); return; }
      nhap.loi = cauLoi_(kq); veLai_();
    }, function () {
      if (S.nhap !== nhap) return;
      S.gui = false; nhap.loi = 'Chưa biết đã lưu chưa. Bấm Thôi rồi Lấy lại để xem.'; veLai_();
    });
  }
  function taoTaiKhoan_(khoa) {
    if (S.guiTaoKhoa) return;
    var p = timNguoi_(khoa); if (!p) return;
    if (typeof Chung === 'undefined' || !Chung.hoi) { taoTaiKhoanThat_(khoa); return; }
    var ten = tenCua_(p);
    Chung.hoi({ tieu: 'Tạo tài khoản Trang chủ?', noi: 'Tạo tài khoản Trang chủ cho ' + ten + '. Máy tạo một mật khẩu tạm, chỉ hiện một lần này.',
      lam: 'Tạo tài khoản', thoi: 'Thôi' }).then(function (dongY) {
      if (dongY) taoTaiKhoanThat_(khoa);
    });
  }
  function taoTaiKhoanThat_(khoa) {
    if (S.guiTaoKhoa) return;
    var p = timNguoi_(khoa); if (!p) return;
    var mk = typeof vpTaoMk_ === 'function' ? vpTaoMk_() : ('t' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5));
    if (mk.length < 6) mk = mk + '123456';
    S.guiTaoKhoa = khoa; delete S.loiThem[khoa]; S.bao = ''; veLai_();
    goiGhi_({ hanh_dong: 'tk_them', ten_nguoi: p.ten_luong, so_cccd: p.khoa, mat_khau: mk, loai: 'nv', sdt: '', ten_tuyen: '' }).then(function (kq) {
      if (S.guiTaoKhoa !== khoa) return;
      S.guiTaoKhoa = '';
      if (kq && kq.ok) {
        S.tao[khoa] = { ten: p.ten_luong || p.ten_td || p.khoa, mk: mk, dang_nhap: p.khoa };
        delete S.loiThem[khoa];
        layDanhSach_(); veLai_();
        return;
      }
      if (kq && kq.ma === 'HET_PHIEN') return;
      S.loiThem[khoa] = cauLoi_(kq); veLai_();
    }, function () {
      if (S.guiTaoKhoa !== khoa) return;
      S.guiTaoKhoa = ''; S.loiThem[khoa] = 'Không nối được máy chủ — chưa chắc đã tạo tài khoản. Bấm lại để thử.'; veLai_();
    });
  }
  function chepChu_(chu, xong) {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      try {
        navigator.clipboard.writeText(chu).then(function () { xong(true); }, function () { xong(false); });
        return;
      } catch (e) {}
    }
    xong(false);
  }
  function chepLoiNhan_(khoa) {
    var p = timNguoi_(khoa); if (!p) return;
    var ten = tenCua_(p), chu = manhLoiNhan_(ten);
    chepChu_(chu, function (duoc) {
      S.bao = duoc ? ('Đã chép lời nhắn cho ' + ten + '.') : ('Lời nhắn: ' + chu);
      if (duoc && typeof Chung !== 'undefined' && Chung.bao) Chung.bao('Đã chép lời nhắn cho ' + ten + '.');
      veLai_();
    });
  }
  function chepTao_(khoa) {
    var t = S.tao && S.tao[khoa]; if (!t) return;
    var chu = manhLoiNhanTao_(t);
    chepChu_(chu, function (duoc) {
      S.bao = duoc ? ('Đã chép lời nhắn cho ' + t.ten + '.') : ('Lời nhắn: ' + chu);
      if (duoc && typeof Chung !== 'undefined' && Chung.bao) Chung.bao('Đã chép lời nhắn cho ' + t.ten + '.');
      veLai_();
    });
  }
  function xacNhanNguoi_(khoa) {
    var p = timNguoi_(khoa); if (!p) return;
    if (typeof Chung === 'undefined' || !Chung.hoi) { moNhap_(khoa, 'bat', true); return; }
    Chung.hoi({ tieu: 'Đúng là một người?',
      noi: 'Tên ở công–lương là "' + p.ten_luong + '", tên tài khoản Trang chủ là "' + p.ten_td + '". Nếu là cùng một người thì bấm Đúng là một người.',
      lam: 'Đúng là một người', thoi: 'Thôi' }).then(function (dongY) { if (dongY) moNhap_(khoa, 'bat', true); });
  }

  /* ---------- Lưu cài đặt Trang Đón ---------- */
  function hoiVoiNutPhu_(noi) {
    return new Promise(function (tra) {
      if (typeof Chung === 'undefined' || !Chung.hoi) { tra(false); return; }
      var bamPhu = false, hop = null;
      var p = Chung.hoi({ tieu: 'Bắt buộc đăng nhập?', noi: noi || '', lam: 'Để sau', thoi: 'Vẫn bắt buộc' });
      try {
        hop = (typeof document !== 'undefined' && document.querySelector) ? document.querySelector('.c-hop') : null;
        if (hop && hop.addEventListener) {
          hop.addEventListener('click', function (ev) {
            var t = ev && ev.target;
            var b = t && t.closest ? t.closest('.hop-thoi') : null;
            if (b) bamPhu = true;
          }, true);
        }
      } catch (e) {}
      p.then(function (dongY) { tra(!dongY && (bamPhu || !hop)); }, function () { tra(false); });
    });
  }
  function luuDon_(dongY) {
    if (S.don.gui) return;
    var chon = S.don.chon; if (!chon) return;
    if (!dongY && chon === S.don.hien) return;
    if (dongY) S.don.maYC = '';
    if (!S.don.maYC) S.don.maYC = maMoi_('dnt');
    var body = { hanh_dong: 'dk_cai_luu', ma_yeu_cau: S.don.maYC, ds: [{ o: 'don_dang_nhap', cu: S.don.hien, moi: chon }] };
    if (dongY) body.dong_y = true;
    S.don.gui = true; S.don.luuLoi = ''; S.don.xong = '';
    veLai_();
    goiGhi_(body).then(function (kq) {
      S.don.gui = false;
      if (kq && kq.ok) {
        S.don.hien = chon; S.don.chon = chon; S.don.maYC = '';
        S.don.xong = 'Đã lưu.';
        if (typeof Chung !== 'undefined' && Chung.bao) {
          var maLuot = kq.ma_luot || '';
          Chung.bao('Đã lưu Trang Đón: ' + donNhan_(chon) + '.', maLuot ? { hoanTac: function () { hoanTacDon_(maLuot); } } : {});
        }
        veLai_(); return;
      }
      if (kq && kq.ma === 'HET_PHIEN') return;
      if (kq && kq.ma === 'CHUA_DU' && kq.hoi === true) {
        if (typeof Chung !== 'undefined' && Chung.hoi) {
          hoiVoiNutPhu_(kq.loi || '').then(function (dongY2) { if (dongY2) luuDon_(true); });
        } else S.don.luuLoi = kq.loi || '';
        veLai_(); return;
      }
      S.don.luuLoi = cauLoi_(kq); veLai_();
    }, function () {
      S.don.gui = false; S.don.luuLoi = 'Chưa lưu được: không nối được máy chủ. Thử lại.'; veLai_();
    });
  }
  function hoanTacDon_(maLuot) {
    goiGhi_({ hanh_dong: 'dk_hoan_tac', ma_yeu_cau: maMoi_('dht'), ma_luot: maLuot }).then(function (kq) {
      if (kq && kq.ok) {
        S.don.maYC = ''; S.don.xong = 'Đã trả lại như trước.';
        if (typeof Chung !== 'undefined' && Chung.bao) Chung.bao('↩ Đã trả lại như trước.');
        layDon_(); veLai_();
        return;
      }
      if (kq && kq.ma === 'HET_PHIEN') return;
      S.don.luuLoi = cauLoi_(kq); veLai_();
    }, function () {
      S.don.luuLoi = 'Chưa biết đã trả lại chưa. Thử lại.'; veLai_();
    });
  }

  var vung = typeof document !== 'undefined' && document.getElementById ? document.getElementById('vp_trang') : null;
  if (vung && typeof vung.addEventListener === 'function') {
    vung.addEventListener('click', function (ev) {
      var b = ev && ev.target && ev.target.closest ? ev.target.closest('[data-ntl]') : null;
      if (!b || b.disabled) return;
      var viec = b.getAttribute('data-ntl'), khoa = b.getAttribute('data-khoa') || '';
      if (viec === 'thu-lai') { thuLaiHet_(); return; }
      if (viec === 'thu-lai-don') { S.don.loi = ''; S.don.dang = false; layDon_(); veLai_(); return; }
      if (viec === 'bat') { moNhap_(khoa, 'bat', false); return; }
      if (viec === 'tat') { moNhap_(khoa, 'tat', false); return; }
      if (viec === 'xac-nhan') { xacNhanNguoi_(khoa); return; }
      if (viec === 'gui') { guiNhap_(khoa); return; }
      if (viec === 'huy') { if (S.gui) return; S.nhap = null; veLai_(); return; }
      if (viec === 'tao') { taoTaiKhoan_(khoa); return; }
      if (viec === 'chep') { chepLoiNhan_(khoa); return; }
      if (viec === 'chep-tao') { chepTao_(khoa); return; }
      if (viec === 'don-chon') { S.don.chon = b.getAttribute('data-gt') || ''; S.don.xong = ''; S.don.luuLoi = ''; S.don.maYC = ''; veLai_(); return; }
      if (viec === 'don-luu') { luuDon_(false); return; }
    });
    vung.addEventListener('input', function (ev) {
      var t = ev && ev.target;
      if (t && t.id === 'ntl_tim_o') { locNguoi_(); return; }
      if (t && t.id === 'vp_ntl_mk' && S.nhap) {
        S.nhap.loiMk = '';
        var o = document.getElementById ? document.getElementById('vp_ntl_mk_loi') : null;
        if (o) { o.textContent = ''; if (o.classList && o.classList.add) o.classList.add('an'); }
      }
    });
  }

  return { ve: ve, quen: quen_ };
})();
if (typeof window !== 'undefined') window.NoiTaiKhoan = NoiTaiKhoan;
