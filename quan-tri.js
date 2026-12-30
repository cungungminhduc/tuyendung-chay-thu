/* ============================================================
 * QUẢN TRỊ RÚT GỌN (phiếu Q2) — 4 mục trong khung trang chủ:
 *   #suc-khoe-he (dk_kiem) · #sua-thong-tin · #ban-tin (dk_cai_doc / dk_cai_luu) · #lich-su-sua (dk_ls / dk_hoan_tac)
 * ============================================================
 * Nạp SAU thanh-menu.js, TRƯỚC vanphong.js (vanphong.js gọi QuanTri.ve để vẽ). Chỉ CHỈ trangchu.html dùng.
 * Luật:
 *   - Quyền do MÁY CHỦ chặn; ẩn mục ở đây chỉ để gọn.
 *   - Chữ đang sửa (the[..].nhap) chỉ nằm trong trang, kèm `cu` = giá trị lúc bắt đầu sửa → người khác sửa chen thì báo DA_DOI.
 *   - Cú ghi: một `ma_yeu_cau` cho một lượt, mất mạng thử lại dùng lại mã cũ; đổi chữ thì mã mới.
 *   - Cú ghi đi thẳng goiMayChu_ (không qua goiAPI) để hết phiên không đá người dùng khỏi chữ đang gõ.
 */
var QuanTri = (function () {
  'use strict';

  var TEN_MUC = { suc_khoe_he: 'Sức khoẻ hệ', sua_thong_tin: 'Thông tin công ty', ban_tin: 'Bản tin và giờ gửi', lich_su_sua: 'Lịch sử sửa' };
  var CAU_CHUA_NANG = 'Mục này chưa dùng được vì hệ chưa nâng bản. Nhắn người cài.';
  var CAU_CHUA_MO = 'Tài khoản chưa mở phần này. Nhờ quản trị mở giúp.';
  var GOI_Y = {
    chu_viet_tat: 'Tối đa 4 chữ. Để trống máy tự lấy.',
    dien_thoai: 'Tối đa 3 số, cách nhau bằng dấu phẩy.',
    hotline: 'Tối đa 3 số, cách nhau bằng dấu phẩy.',
    video: 'Mở đầu bằng https://'
  };
  var O_TEN_CTY = ['Tên công ty', 'Chữ viết tắt'];

  var kho, chuNhap = '', veDangDung = '', quayVe = '';

  function moiDoc() { return { du: null, dang: false, loi: '', cu: true, lan: 0 }; }
  function xoaDuLieu() {
    kho.doc = { suc_khoe_he: moiDoc(), sua_thong_tin: moiDoc(), ban_tin: moiDoc(), lich_su_sua: moiDoc() };
  }
  function xoaHet() {
    kho = { doc: null, the: {}, maHT: {}, dangHT: {} };
    xoaDuLieu();
  }
  xoaHet();

  function e(s) { return vpThoat_(s); }
  function el(id) { return document.getElementById(id); }
  function la(m) { return Object.prototype.hasOwnProperty.call(TEN_MUC, m); }
  function mucTuHash() { return String((location && location.hash) || '').replace(/^#/, '').replace(/-/g, '_'); }
  function layVe() { try { return localStorage.getItem(VP_KHOA_VE) || ''; } catch (x) { return ''; } }
  function maMoi() { return 'qt-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); }
  function hai(n) { return (n < 10 ? '0' : '') + n; }
  function gioMay() { var d = new Date(); return hai(d.getHours()) + ':' + hai(d.getMinutes()); }
  function chung() { return window.Chung; }

  /** "930", "9h30", "9.30", "9" → "09:30" / "09:00". '' giữ ''. Không đọc được → null. */
  function chuanGio(s) {
    s = String(s == null ? '' : s).trim().toLowerCase();
    if (!s) return '';
    var m = s.match(/^(\d{1,2})\s*(?::|h|\.|giờ)\s*(\d{0,2})$/) || s.match(/^(\d{1,2})(\d{2})$/) || s.match(/^(\d{1,2})$/);
    if (!m) return null;
    var h = Number(m[1]), p = Number(m[2] || 0);
    if (h > 23 || p > 59) return null;
    return hai(h) + ':' + hai(p);
  }

  /** Chữ tắt như máy chủ tự lấy (dkChuTat_) — để xem thử khi ô Chữ viết tắt để trống. */
  function chuTat(ten) {
    var bo = ['CONG', 'TY', 'TNHH', 'CO', 'PHAN', 'TRACH', 'NHIEM', 'HUU', 'HAN', 'MOT', 'THANH', 'VIEN',
              'CHI', 'NHANH', 'DOANH', 'NGHIEP', 'TU', 'NHAN', 'DNTN', 'HOP', 'TAC', 'XA', 'HTX', 'MTV'];
    var ds = vpBoDauHoa_(ten).split(/[^A-Z0-9]+/).filter(function (t) { return t && bo.indexOf(t) < 0; });
    if (!ds.length) return 'VP';
    if (ds.length === 1) return ds[0].charAt(0);
    return ds[ds.length - 2].charAt(0) + ds[ds.length - 1].charAt(0);
  }

  // ---------------- Gọi máy chủ ----------------
  function cauLoiDoc(kq) {
    if (kq && kq.ma === 'SAI_HANH_DONG') return CAU_CHUA_NANG;
    if (kq && kq.ma === 'KHONG_QUYEN') return kq.loi || CAU_CHUA_MO;
    return vpCauLoi_(kq);
  }
  function goiDoc(b) { return vpGoi_(b); }
  function goiGhi(b) {
    if (typeof goiMayChu_ !== 'function' || typeof TOKEN_API === 'undefined') {
      return Promise.resolve({ ok: false, loi: 'Trang chưa tải đủ. Tải lại trang. Chưa lưu gì.' });
    }
    var g = { token: TOKEN_API, phien: layVe() };
    for (var k in b) g[k] = b[k];
    try { return Promise.resolve(goiMayChu_(g)); } catch (x) { return Promise.reject(x); }
  }
  function diaChiDangMo() { return String((location && location.href) || '').split('#')[0].split('?')[0]; }

  function tai(m) {
    var d = kho.doc[m], lan = ++d.lan, ve = layVe();
    d.dang = true; d.cu = false; d.loi = '';
    var p;
    if (m === 'suc_khoe_he') p = goiDoc({ hanh_dong: 'dk_kiem', trang_dang_mo: diaChiDangMo() });
    else if (m === 'sua_thong_tin') p = goiDoc({ hanh_dong: 'dk_cai_doc', muc: 'cong_khai' });
    else if (m === 'ban_tin') p = goiDoc({ hanh_dong: 'dk_cai_doc', muc: 'ban_tin' });
    else p = Promise.all([goiDoc({ hanh_dong: 'dk_ls' }), goiDoc({ hanh_dong: 'dk_cai_doc', muc: 'ban_tin' })]).then(function (a) {
      if (!(a[0] && a[0].ok)) return a[0];
      if (!(a[1] && a[1].ok)) return a[1];
      return { ok: true, ds: a[0].ds || [], bt: a[1].ds || [] };
    });
    p.then(function (kq) {
      if (d.lan !== lan || ve !== layVe()) return;
      d.dang = false;
      if (kq && kq.ok) {
        d.du = kq;
        if (m === 'sua_thong_tin') dongBoTen(kq.ds);
      } else if (!(kq && kq.ma === 'HET_PHIEN')) d.loi = cauLoiDoc(kq);
      veLai(m);
    }, function (x) {
      if (d.lan !== lan || ve !== layVe()) return;
      d.dang = false; d.loi = vpCauLoi_(x);
      veLai(m);
    });
  }
  function veLai(m) {
    if (vpMuc !== m) return;
    var t = el('vp_trang');
    if (t && t.classList.contains('an')) return;
    vpVeMuc_();
  }

  // ---------------- Tên công ty ở thanh trên ----------------
  function giaTriTrong(ds, o) {
    for (var i = 0; i < (ds || []).length; i++) if (ds[i].o === o) return ds[i].gia_tri || '';
    return '';
  }
  function dongBoTen(ds) {
    var ten = giaTriTrong(ds, 'ten_cong_ty'), tat = giaTriTrong(ds, 'chu_viet_tat') || chuTat(ten);
    try {
      if (ten) localStorage.setItem(VP_KHOA_TEN_CTY, JSON.stringify({ ten: ten, tat: tat }));
      else localStorage.removeItem(VP_KHOA_TEN_CTY);
    } catch (x) {}
    // Gói đầu đứng trước bản nhớ trong vpTenCty_ → sửa luôn chữ trong gói, giữ nguyên mốc giờ của gói.
    if (typeof layGoi_ === 'function' && typeof ghiKhoa_ === 'function') {
      var v = layGoi_(layVe());
      if (v) {
        if (ten) v.goi.ten_cong_ty = { ten: ten, tat: tat }; else delete v.goi.ten_cong_ty;
        ghiKhoa_(KHOA_GOI, v);
      }
    }
    vpVeLogo_();
  }

  // ---------------- Thẻ đang sửa ----------------
  function the(key) {
    if (!kho.the[key]) kho.the[key] = { nhap: {}, ma: '', gui: false, hoi: false, bao: null, loi: {} };
    return kho.the[key];
  }
  function coNhapThe(key) { return !!kho.the[key] && Object.keys(kho.the[key].nhap).length > 0; }
  function khoaCua(m) {
    return Object.keys(kho.the).filter(function (k) { return m === 'sua_thong_tin' ? k === 'tt' : m === 'ban_tin' && k !== 'tt'; });
  }
  function coNhap(m) { return khoaCua(m).some(coNhapThe); }
  function boNhap(m) { khoaCua(m).forEach(function (k) { delete kho.the[k]; }); }

  function mucDuLieu(m, o) {
    var du = kho.doc[m].du, ds = (du && (m === 'lich_su_sua' ? du.bt : du.ds)) || [];
    for (var i = 0; i < ds.length; i++) if (ds[i].o === o) return ds[i];
    return null;
  }
  function theoTen(ten) {
    var ds = (kho.doc.lich_su_sua.du && kho.doc.lich_su_sua.du.bt) || (kho.doc.ban_tin.du && kho.doc.ban_tin.du.ds) || [];
    for (var i = 0; i < ds.length; i++) if (ds[i].ten === ten) return ds[i];
    return null;
  }
  function hienGiaTri(info, v) {
    if (info && info.kieu === 'co_khong') return v === 'CO' ? 'đang bật' : 'đang tắt';
    if (info && info.kieu === 'gio') return v || 'đang tắt';
    return v || 'để trống';
  }

  /** Giờ mới đã qua + hôm nay chưa gửi + có nhóm nhận → lưu là tin đi ngay, phải hỏi trước. */
  function guiNgay(info, gt) {
    return !!(info && info.kieu === 'gio' && gt && info.co_nhom && !info.da_gui_hom_nay && gt < gioMay());
  }
  function cauGuiNgay(gio) { return gio + ' đã qua và hôm nay chưa gửi. Lưu thì vài phút nữa bản tin sẽ vào nhóm.'; }

  /** Đặt chữ đang sửa của một ô. Trở lại như cũ thì bỏ nháp. Đổi chữ → mã yêu cầu mới, tắt câu báo cũ. */
  function datNhap(key, o, moi, bat) {
    var t = the(key), x = mucDuLieu(key === 'tt' ? 'sua_thong_tin' : 'ban_tin', o);
    var cu = t.nhap[o] ? t.nhap[o].cu : String((x && x.gia_tri) || '');
    var giong;
    if (x && x.kieu === 'gio') giong = chuanGio(moi) === cu && bat === (cu !== '');
    else if (x && x.kieu === 'co_khong') giong = (moi === 'CO') === (cu === 'CO');
    else giong = String(moi).trim() === cu;
    if (giong) delete t.nhap[o]; else t.nhap[o] = { cu: cu, moi: moi, bat: bat };
    t.ma = ''; t.bao = null; delete t.loi[o];
    var tk = vpTK_().tk;
    if (tk && tk.ten_nguoi) chuNhap = tk.ten_nguoi;
  }

  // ---------------- Lưu ----------------
  function luu(key, daHoi) {
    var t = the(key);
    if (t.gui || t.hoi) return;
    var m = key === 'tt' ? 'sua_thong_tin' : 'ban_tin';
    var ds = [], sai = false, ngay = '';
    Object.keys(t.nhap).forEach(function (o) {
      var n = t.nhap[o], x = mucDuLieu(m, o), moi = n.moi;
      if (x && x.kieu === 'gio') {
        moi = n.bat ? chuanGio(n.moi) : '';
        if (moi === null || (n.bat && !moi)) { t.loi[o] = 'Gõ giờ như 09:30.'; sai = true; return; }
        n.moi = moi;
        if (moi !== n.cu && guiNgay(x, moi)) ngay = moi;
      }
      ds.push({ o: o, cu: n.cu, moi: moi });
    });
    if (sai) { veLai(m); return; }
    if (!ds.length) return;
    if (ngay && !daHoi) {
      t.hoi = true;
      chung().hoi({ tieu: 'Gửi ngay hôm nay?', noi: cauGuiNgay(ngay), lam: '📤 Lưu và gửi hôm nay', thoi: 'Thôi' }).then(function (ok) {
        t.hoi = false;
        if (ok) luu(key, true);
      });
      return;
    }
    if (!t.ma) t.ma = maMoi();
    var ma = t.ma;
    t.gui = true; t.bao = null; t.loi = {};
    veLai(m);
    goiGhi({ hanh_dong: 'dk_cai_luu', ma_yeu_cau: ma, ds: ds }).then(function (kq) {
      t.gui = false;
      if (kq && kq.ok) return xongLuu(key, ds, kq);
      var mm = kq && kq.ma;
      if (mm === 'DA_DOI') { veLai(m); daDoi(key, kq); return; }
      if (mm === 'HET_PHIEN') t.bao = { kieu: 'phien' };
      else if (mm === 'LOI_HE_THONG' || mm === 'DANG_XU_LY') t.bao = { kieu: 'mang' };
      else if (mm === 'SAI_GIA_TRI' && kq.o && t.nhap[kq.o]) { t.loi[kq.o] = kq.loi; t.ma = ''; }
      else t.bao = { kieu: 'loi', cau: mm === 'SAI_HANH_DONG' ? CAU_CHUA_NANG : ((kq && kq.loi) || 'Chưa lưu được. Bấm Lưu lại.') };
      veLai(m);
    }, function () {
      t.gui = false; t.bao = { kieu: 'mang' };
      veLai(m);
    });
  }

  function xongLuu(key, ds, kq) {
    var m = key === 'tt' ? 'sua_thong_tin' : 'ban_tin', laGio = false;
    var rows = ds.map(function (r) {
      var x = mucDuLieu(m, r.o);
      if (x) { if (x.kieu === 'gio') laGio = true; x.gia_tri = r.moi; }
      return { o: r.o, ten: x ? x.ten : '', cu: r.cu, moi: r.moi };
    });
    delete kho.the[key];
    kho.doc.lich_su_sua.cu = true;
    if (m === 'sua_thong_tin') dongBoTen(kho.doc[m].du.ds);
    tai(m);
    veLai(m);
    var cau = kq.da_vay ? 'Đã lưu, không có gì khác trước' : key === 'tt' ? 'Đã lưu thông tin công ty' : laGio ? 'Đã lưu giờ gửi' : 'Đã lưu';
    chung().bao(cau, kq.ma_luot ? { hoanTac: function () { return hoanTacNhanh(kq.ma_luot, rows); } } : {});
  }

  function chuNguoi(loi) {
    var m = String(loi || '').match(/^(.*?) vừa sửa ô này(?! ở)/);
    return (m ? m[1] : 'Có người') + ' vừa đổi ô này.';
  }
  /** Bảng Trước · Sau của hộp hỏi. Chữ dài thì xếp dòng để khỏi phải kéo ngang. */
  function truocSau(rows) {
    var dai = rows.some(function (r) { return String(r.truoc).length > 14 || String(r.sau).length > 14; });
    if (!dai) return { bang: rows };
    var muc = [];
    rows.forEach(function (r) { muc.push(r.ten + ' — Trước: ' + r.truoc); muc.push(r.ten + ' — Sau: ' + r.sau); });
    return { ds: { muc: muc } };
  }
  function ghepHop(a, b) { for (var k in b) a[k] = b[k]; return a; }

  function daDoi(key, kq) {
    var t = the(key), m = key === 'tt' ? 'sua_thong_tin' : 'ban_tin', n = t.nhap[kq.o], x = mucDuLieu(m, kq.o);
    if (!n) { t.bao = { kieu: 'loi', cau: kq.loi }; veLai(m); return; }
    var dangCo = String(kq.dang_co == null ? '' : kq.dang_co);
    var cuaToi = x && x.kieu === 'gio' && !n.bat ? '' : n.moi;
    t.hoi = true;
    chung().hoi(ghepHop({ tieu: chuNguoi(kq.loi), lam: 'Lưu chữ của tôi', thoi: 'Thôi' },
      truocSau([{ ten: x ? x.ten : 'Ô này', truoc: hienGiaTri(x, dangCo), sau: hienGiaTri(x, cuaToi) }]))).then(function (ok) {
      t.hoi = false;
      if (x) x.gia_tri = dangCo;
      t.ma = '';
      if (ok) { n.cu = dangCo; luu(key, true); return; }
      delete t.nhap[kq.o];
      tai(m);
      veLai(m);
    });
  }

  // ---------------- Hoàn tác ----------------
  function hopBao(tieu, noi) { return chung().hoi({ tieu: tieu, noi: noi, lam: 'Đóng', thoi: false }); }

  function guiHoanTac(maLuot, rows) {
    if (kho.dangHT[maLuot]) return Promise.resolve();
    kho.dangHT[maLuot] = true;
    if (!kho.maHT[maLuot]) kho.maHT[maLuot] = maMoi();
    veLai('lich_su_sua');
    function lai(tieu, noi) {
      chung().hoi({ tieu: tieu, noi: noi, lam: 'Thử lại', thoi: 'Đóng' }).then(function (ok) { if (ok) guiHoanTac(maLuot, rows); });
    }
    return goiGhi({ hanh_dong: 'dk_hoan_tac', ma_yeu_cau: kho.maHT[maLuot], ma_luot: maLuot }).then(function (kq) {
      delete kho.dangHT[maLuot];
      var mm = kq && kq.ma;
      if (kq && kq.ok) {
        delete kho.maHT[maLuot];
        chung().bao('Đã hoàn tác', {});
        sauHoanTac(rows);
        return;
      }
      veLai('lich_su_sua');
      if (mm === 'LOI_HE_THONG' || mm === 'DANG_XU_LY') { lai('Chưa biết đã hoàn tác chưa.', 'Bấm Thử lại để hỏi lại máy.'); return; }
      if (mm === 'HET_PHIEN') {
        chung().hoi({ tieu: 'Phiên đăng nhập đã hết', noi: 'Đăng nhập lại rồi bấm Hoàn tác.', lam: 'Đăng nhập lại', thoi: 'Đóng' })
          .then(function (ok) { if (ok) dangNhapLai('Đăng nhập lại rồi bấm Hoàn tác.'); });
        return;
      }
      delete kho.maHT[maLuot];
      if (mm !== 'BAN') { kho.doc.lich_su_sua.cu = true; veLai('lich_su_sua'); }
      hopBao('Chưa hoàn tác được', mm === 'SAI_HANH_DONG' ? CAU_CHUA_NANG : ((kq && kq.loi) || 'Bấm lại sau ít giây.'));
    }, function () {
      delete kho.dangHT[maLuot];
      veLai('lich_su_sua');
      lai('Chưa biết đã hoàn tác chưa.', 'Mạng yếu. Bấm Thử lại để hỏi lại máy.');
    });
  }

  function sauHoanTac(rows) {
    ['sua_thong_tin', 'ban_tin', 'lich_su_sua'].forEach(function (m) {
      var du = kho.doc[m].du;
      // đổi ngay chữ đang bày, rồi lấy lại bản thật
      ((du && m !== 'lich_su_sua' && du.ds) || []).forEach(function (x) {
        rows.forEach(function (r) { if (x.ten === r.ten) x.gia_tri = r.cu; });
      });
      kho.doc[m].cu = true;
    });
    if (rows.some(function (r) { return O_TEN_CTY.indexOf(r.ten) >= 0; })) {
      var d = kho.doc.sua_thong_tin;
      if (d.du) dongBoTen(d.du.ds);
      tai('sua_thong_tin');
    }
    if (la(vpMuc)) veLai(vpMuc);
  }

  /** ↩ trên dòng báo sau khi lưu: làm luôn; chỉ hỏi khi trả giờ cũ sẽ làm tin đi ngay. */
  function hoanTacNhanh(maLuot, rows) {
    var ngay = '';
    rows.forEach(function (r) { if (guiNgay(mucDuLieu('ban_tin', r.o), r.cu)) ngay = r.cu; });
    if (!ngay) return guiHoanTac(maLuot, rows);
    chung().hoi({ tieu: 'Gửi ngay hôm nay?', noi: cauGuiNgay(ngay), lam: '📤 Lưu và gửi hôm nay', thoi: 'Thôi' })
      .then(function (ok) { if (ok) guiHoanTac(maLuot, rows); });
    return Promise.resolve();
  }

  /** ↩ ở Lịch sử sửa: hỏi có Trước, Sau. */
  function hoanTacLichSu(maLuot) {
    var du = kho.doc.lich_su_sua.du, luot = null;
    ((du && du.ds) || []).forEach(function (x) { if (x.ma_luot === maLuot) luot = x; });
    if (!luot || kho.dangHT[maLuot] || kho.dangHoiHT) return;
    var ngay = '';
    var rows = luot.o.map(function (r) {
      var info = theoTen(r.ten);
      if (guiNgay(info, r.cu)) ngay = r.cu;
      return { ten: r.ten, truoc: hienGiaTri(info, r.moi), sau: hienGiaTri(info, r.cu) };
    });
    var hop = ghepHop({ tieu: 'Trả lại như cũ?', lam: ngay ? '📤 Lưu và gửi hôm nay' : '↩ Hoàn tác', thoi: 'Thôi' }, truocSau(rows));
    if (ngay) hop.canh = cauGuiNgay(ngay);
    kho.dangHoiHT = true;
    chung().hoi(hop).then(function (ok) {
      kho.dangHoiHT = false;
      if (ok) guiHoanTac(maLuot, luot.o);
    });
  }

  // ---------------- Vẽ ----------------
  function khung(m, than) {
    return '<div style="max-width:640px;margin:0 auto"><div class="c-dau-man"><a class="c-nut chu" href="#quan-tri">◀ Quản trị</a>' +
      '<h2 class="c-ten-man">' + e(TEN_MUC[m]) + '</h2></div>' + than + '</div>';
  }
  function htmlTrong(cau, loi, nut) {
    return '<div class="c-trong' + (loi ? ' c-trong-loi' : '') + '"><p class="c-trong-cau">' + e(cau) + '</p>' + (nut || '') + '</div>';
  }
  var NUT_THU_LAI = '<button type="button" class="c-nut c-trong-nut" data-qt="tai-lai">Thử lại</button>';

  function ve(m) {
    var ve0 = layVe();
    if (ve0 !== veDangDung) {
      // đổi người / đăng nhập lại: bỏ số đã lấy; chữ đang sửa chỉ giữ cho đúng người đã gõ
      veDangDung = ve0; xoaDuLieu();
    }
    var q = vpTK_();
    if (chuNhap && q.tk && q.tk.ten_nguoi && q.tk.ten_nguoi !== chuNhap) { xoaHet(); chuNhap = ''; }
    var f = vpTimViec_(m);
    if (q.tk && f && !vpThayViec_(f.v, true, q)) return khung(m, htmlTrong(CAU_CHUA_MO, false));
    var d = kho.doc[m];
    if (!d.dang && (d.cu || (!d.du && !d.loi))) tai(m);
    if (!d.du) {
      if (d.loi) return khung(m, htmlTrong(d.loi, true, d.loi === CAU_CHUA_NANG ? '' : NUT_THU_LAI));
      vpSauVe = function () { var o = el('qt_tai'); if (o && chung()) chung().trangThai(o, 'tai'); };
      return khung(m, '<div id="qt_tai"><div class="c-xuong-hop" role="status"><div class="c-xuong"></div><div class="c-xuong"></div></div></div>');
    }
    var dauLoi = d.loi ? '<div class="c-hop-canh" role="alert" style="margin:0 0 12px">⚠ Chưa lấy được số mới. ' + e(d.loi) +
      ' <button type="button" class="c-nut phu" data-qt="tai-lai">Thử lại</button></div>' : '';
    var than = m === 'suc_khoe_he' ? veSucKhoe(d) : m === 'sua_thong_tin' ? veThongTin(d.du) : m === 'ban_tin' ? veBanTin(d.du) : veLichSu(d.du);
    return khung(m, dauLoi + than);
  }

  // ----- Sức khoẻ hệ -----
  function chuNut(s) { return String(s || '').replace(/^[^A-Za-zÀ-ỹ]+/, ''); }
  function duongCua(den) {
    var f = den && vpTimViec_(den);
    if (!f || !vpThayViec_(f.v, true, vpTK_())) return '';
    return f.v.cu || '#' + den.replace(/_/g, '-');
  }
  function laHongKiem(x) { return x.tinh_trang === 'chua_ro' && /Bấm Kiểm lại/.test(x.cau || ''); }
  function veMucKiem(x, dau) {
    var href = x.nut && duongCua(x.nut.den);
    var nut = href ? '<a class="c-nut phu" style="margin-top:8px" href="' + e(href) + '">' + e(chuNut(x.nut.chu)) + '</a>'
      : (x.tinh_trang === 'thieu' && x.ai === 'ban' && x.viec ? '<div>' + e(x.viec) + '</div>' : '');
    return '<section class="c-the"><div>' + dau + ' ' + e(x.cau) + '</div>' + nut + '</section>';
  }
  function tieuDe(s) { return '<h3 style="margin:16px 0 8px;font-size:18px">' + e(s) + '</h3>'; }
  function cauNhan(dong) {
    var ds = dong.filter(function (x) { return x.tinh_trang === 'thieu' && x.ai === 'nguoi_cai'; });
    return 'Nhờ xem giúp hệ:\n' + ds.map(function (x) { return '- ' + x.cau; }).join('\n');
  }
  function veSucKhoe(d) {
    var kq = d.du, dong = kq.dong || [];
    var ban = dong.filter(function (x) { return x.tinh_trang === 'thieu' && x.ai === 'ban'; });
    var cai = dong.filter(function (x) { return x.tinh_trang === 'thieu' && x.ai !== 'ban'; });
    var hong = dong.filter(laHongKiem);
    var on = dong.filter(function (x) { return x.tinh_trang === 'ok'; });
    var khac = dong.filter(function (x) { return (x.tinh_trang === 'chua_ro' || x.tinh_trang === 'chua_dung') && !laHongKiem(x); });
    var n = ban.length + cai.length;
    var tk = vpTK_().tk;
    var h = '<p style="margin:0 0 8px;font-size:22px;font-weight:700">' +
      (n ? '⚠ Còn ' + n + ' việc cần làm' : hong.length ? '⚠ Còn mục chưa kiểm được' : '✅ Mọi thứ đang ổn') + '</p>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap"><span>Xem lúc ' + e(kq.luc) + '</span>' +
      '<button type="button" class="c-nut phu" data-qt="tai-lai"' + (d.dang ? ' disabled' : '') + '>' +
      (d.dang ? 'Đang kiểm…' : '🔄 Kiểm lại') + '</button></div>';
    if (ban.length) h += tieuDe('Bạn làm được ngay') + ban.map(function (x) { return veMucKiem(x, '⚠'); }).join('');
    if (cai.length) {
      h += tieuDe(tk && !tk.la_quan_tri ? 'Nhờ quản trị' : 'Nhờ người cài') + cai.map(function (x) { return veMucKiem(x, '⚠'); }).join('') +
        '<button type="button" class="c-nut phu" data-qt="chep">Chép câu này để nhắn</button>' +
        '<div class="c-the c-an" id="qt_chep" style="margin-top:8px;white-space:pre-line">' + e(cauNhan(dong)) + '</div>';
    }
    if (hong.length) h += tieuDe('Chưa kiểm được') + hong.map(function (x) { return veMucKiem(x, 'Chưa kiểm được:'); }).join('');
    if (on.length || khac.length) {
      var chu = on.length ? 'Xem ' + on.length + ' mục đang ổn' + (khac.length ? ' và ' + khac.length + ' mục khác' : '') : 'Xem ' + khac.length + ' mục khác';
      h += '<details class="c-cach-lam"><summary>' + chu + '</summary>' +
        on.map(function (x) { return veMucKiem(x, '✅'); }).join('') +
        khac.map(function (x) { return veMucKiem(x, x.tinh_trang === 'chua_dung' ? (x.ma === 'he_luong' ? 'Hệ công–lương:' : x.ma === 'gmail' ? 'Trợ lý Gmail:' : x.ma === 'hop_thong_bao' ? 'Hộp thông báo:' : '') : 'Chưa kiểm được:'); }).join('') +
        '</details>';
    }
    return h;
  }

  // ----- Thẻ báo dưới ô / trên nút -----
  function htmlBaoThe(key) {
    var t = kho.the[key], b = t && t.bao;
    if (!b) return '';
    var than = b.kieu === 'mang' ? '⚠ Chưa biết đã lưu chưa. <button type="button" class="c-nut phu" data-qt="luu" data-k="' + key + '">Thử lưu lại</button>'
      : b.kieu === 'phien' ? '⚠ Đăng nhập lại rồi bấm Lưu. <button type="button" class="c-nut phu" data-qt="dang-nhap">Đăng nhập lại</button>'
      : '⚠ ' + e(b.cau);
    return '<div class="c-hop-canh" role="alert" id="qt_bao_' + key + '" style="margin:0 0 12px">' + than + '</div>';
  }
  function htmlNutLuu(key, chu, anKhiChua) {
    var t = kho.the[key], co = coNhapThe(key), dang = !!(t && t.gui);
    var an = (t && t.bao && t.bao.kieu !== 'loi') || (anKhiChua && !co);
    return '<button type="button" class="c-nut' + (an ? ' c-an' : '') + '" id="qt_luu_' + key + '" data-qt="luu" data-k="' + key + '" data-chu="' + e(chu) + '"' +
      (dang || !co ? ' disabled' : '') + ' style="width:100%">' + (dang ? 'Đang lưu…' : co ? chu : 'Chưa có gì để lưu') + '</button>';
  }

  // ----- Thông tin công ty -----
  function chuThu(du) {
    var t = kho.the.tt;
    function gt(o) { return t && t.nhap[o] ? String(t.nhap[o].moi).trim() : giaTriTrong(du.ds, o); }
    var ten = gt('ten_cong_ty') || VP_TEN_CTY_MAC_DINH.ten;
    return { ten: ten, tat: gt('chu_viet_tat') || (gt('ten_cong_ty') ? chuTat(ten) : VP_TEN_CTY_MAC_DINH.tat) };
  }
  function veThongTin(du) {
    var t = the('tt'), x = chuThu(du);
    var o = (du.ds || []).map(function (f) {
      var id = 'qt_o_' + f.o, loi = t.loi[f.o];
      var gt = t.nhap[f.o] ? t.nhap[f.o].moi : f.gia_tri;
      return '<div style="margin:0 0 16px"><label class="c-nhan" for="' + id + '" style="font-size:18px">' + e(f.ten) + '</label>' +
        '<input class="c-o" id="' + id + '" data-qt-o="' + e(f.o) + '" data-k="tt" value="' + e(gt) + '" autocomplete="off"' +
        (f.kieu === 'dien_thoai' || f.kieu === 'ma_so_thue' ? ' inputmode="tel"' : '') + (loi ? ' aria-invalid="true"' : '') + '>' +
        (loi ? '<div class="c-loi-o" id="' + id + '_loi" role="alert">' + e(loi) + '</div>' : '') +
        (GOI_Y[f.o] ? '<div id="' + id + '_goi">' + e(GOI_Y[f.o]) + '</div>' : '') + '</div>';
    }).join('');
    var loiO = Object.keys(t.loi);
    var tom = loiO.length ? '<button type="button" class="c-nut nguy" data-qt="toi-o" data-o="' + e(loiO[0]) + '" style="width:100%;margin:0 0 12px">' +
      '❌ Còn ' + loiO.length + ' ô phải sửa. Bấm để tới ô.</button>' : '';
    return '<p style="margin:0 0 12px">Ai cũng xem được các dòng này.</p>' +
      '<div class="c-the"><div style="margin:0 0 8px">Chữ trên thanh</div><div style="display:flex;align-items:center;gap:8px">' +
      '<span class="vp-cham" id="qt_thu_tat" aria-hidden="true">' + e(x.tat) + '</span>' +
      '<span style="min-width:0;overflow-wrap:anywhere"><b>VĂN PHÒNG</b><br><span id="qt_thu_ten">' + e(x.ten) + '</span></span></div></div>' +
      '<section class="c-the">' + o + tom + htmlBaoThe('tt') + htmlNutLuu('tt', '💾 Lưu thông tin', false) + '</section>';
  }

  // ----- Bản tin và giờ gửi -----
  function veBanTin(du) {
    return (du.ds || []).map(function (x) {
      var t = kho.the[x.o], n = t && t.nhap[x.o], id = 'qt_o_' + x.o;
      var laGio = x.kieu === 'gio';
      var bat = laGio ? (n ? n.bat : !!x.gia_tri) : (n ? n.moi : x.gia_tri) === 'CO';
      var h = '<section class="c-the"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px">' +
        '<h3 style="margin:0;font-size:18px;line-height:1.3;min-width:0">' + e(x.ten) + '</h3>' +
        '<label class="c-tat-mo" style="flex:none"><input type="checkbox" data-qt-bat="' + e(x.o) + '" aria-label="' + e(x.ten) + '"' + (bat ? ' checked' : '') +
        (t && t.gui ? ' disabled' : '') + '><span class="c-tat-mo-vien" aria-hidden="true"></span><span>' + (bat ? 'Đang bật' : 'Đang tắt') + '</span></label></div>';
      if (!laGio) h += '<div>' + e(String(x.goi_y || '').replace(/^CÓ là (.)/, function (a, c) { return c.toUpperCase(); })) + '</div>';
      if (laGio && bat) {
        var loi = t && t.loi[x.o];
        h += '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0 0"><label for="' + id + '">Gửi lúc</label>' +
          '<input class="c-o" style="width:110px" id="' + id + '" data-qt-o="' + e(x.o) + '" data-k="' + e(x.o) + '" value="' + e(n ? n.moi : x.gia_tri) +
          '" inputmode="numeric" placeholder="09:30" autocomplete="off"' + (loi ? ' aria-invalid="true"' : '') + '>' +
          (x.da_gui_hom_nay ? '<span>· hôm nay đã gửi</span>' : '') + '</div>' +
          (loi ? '<div class="c-loi-o" id="' + id + '_loi" role="alert">' + e(loi) + '</div>' : '');
      }
      if (!x.co_nhom) h += '<div class="c-hop-canh">⚠ Bản tin này chưa có nhóm nhận. Nhờ người cài hệ mở giúp.</div>';
      h += '<div style="margin-top:8px">' + htmlBaoThe(x.o) + htmlNutLuu(x.o, laGio ? '💾 Lưu giờ gửi' : '💾 Lưu', true) + '</div></section>';
      return h;
    }).join('');
  }

  // ----- Lịch sử sửa -----
  function chuLuc(luc) {
    var m = String(luc || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}:\d{2})/);
    if (!m) return String(luc || '');
    function ngayVN(lui) { return new Date(Date.now() + 7 * 3600000 - lui * 86400000).toISOString().slice(0, 10); }
    var ngay = m[1] + '-' + m[2] + '-' + m[3];
    return m[4] + ' ' + (ngay === ngayVN(0) ? 'hôm nay' : ngay === ngayVN(1) ? 'hôm qua' : 'ngày ' + m[3] + '/' + m[2] + '/' + m[1]);
  }
  function veLichSu(du) {
    if (!du.ds.length) return htmlTrong('Chưa ai sửa gì.', false, '<a class="c-nut c-trong-nut" href="#ban-tin">Bản tin và giờ gửi</a>');
    return du.ds.map(function (l) {
      var dang = !!kho.dangHT[l.ma_luot];
      return '<section class="c-the"><div style="font-weight:700">' + e(chuLuc(l.luc)) + ' · ' + e(l.nguoi) + '</div>' +
        l.o.map(function (r) {
          var info = theoTen(r.ten);
          return '<div style="overflow-wrap:anywhere">' + e(r.ten) + ': ' + e(hienGiaTri(info, r.cu)) + ' → ' + e(hienGiaTri(info, r.moi)) + '</div>';
        }).join('') +
        (l.hoan_tac_duoc ? '<button type="button" class="c-nut phu" style="margin-top:8px" data-qt="ht" data-luot="' + e(l.ma_luot) + '"' +
          (dang ? ' disabled' : '') + '>' + (dang ? 'Đang hoàn tác…' : '↩ Hoàn tác') + '</button>' : '') + '</section>';
    }).join('');
  }

  // ---------------- Bấm, gõ, rời mục ----------------
  function dangNhapLai(cau) {
    quayVe = vpMuc;
    if (typeof xoaHetBanNho_ === 'function') xoaHetBanNho_();
    try { localStorage.removeItem(VP_KHOA_VE); } catch (x) {}
    Object.keys(kho.the).forEach(function (k) { kho.the[k].bao = null; });
    if (typeof veManDangNhap === 'function') veManDangNhap(cau); else vpDi_('dang_nhap', true);
  }
  function chep(chu) {
    var hop = el('qt_chep');
    function tay() {
      if (!hop) return;
      hop.classList.remove('c-an');
      try { var r = document.createRange(); r.selectNodeContents(hop); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); } catch (x) {}
      chung().bao('Chưa chép được. Giữ tay vào chữ rồi chọn Sao chép.', {});
    }
    try {
      navigator.clipboard.writeText(chu).then(function () { chung().bao('Đã chép. Mở Zalo rồi dán.', {}); }, tay);
    } catch (x) { tay(); }
  }

  function bam(ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('[data-qt]') : null;
    if (!b || b.disabled || !la(vpMuc)) return;
    var v = b.getAttribute('data-qt');
    if (v === 'luu') luu(b.getAttribute('data-k'), false);
    else if (v === 'tai-lai') { if (!kho.doc[vpMuc].dang) { tai(vpMuc); veLai(vpMuc); } }
    else if (v === 'ht') hoanTacLichSu(b.getAttribute('data-luot'));
    else if (v === 'dang-nhap') dangNhapLai('Đăng nhập lại rồi bấm Lưu.');
    else if (v === 'chep') { var d = kho.doc.suc_khoe_he.du; if (d) chep(cauNhan(d.dong || [])); }
    else if (v === 'toi-o') { var o = el('qt_o_' + b.getAttribute('data-o')); if (o && o.focus) o.focus(); }
  }

  /** Gõ chữ: chỉ đổi nút và câu báo tại chỗ, không vẽ lại cả màn (mất con trỏ). */
  function go(ev) {
    var i = ev.target, o = i && i.getAttribute && i.getAttribute('data-qt-o');
    if (!o || !la(vpMuc)) return;
    var key = i.getAttribute('data-k');
    datNhap(key, o, i.value, true);
    if (i.removeAttribute) i.removeAttribute('aria-invalid');
    var loi = el('qt_o_' + o + '_loi'), bao = el('qt_bao_' + key), nut = el('qt_luu_' + key);
    if (loi && loi.classList) loi.classList.add('c-an');
    if (bao && bao.classList) bao.classList.add('c-an');
    var t = the(key), co = coNhapThe(key);
    if (nut) {
      nut.disabled = !co || t.gui;
      nut.textContent = co ? nut.getAttribute('data-chu') : 'Chưa có gì để lưu';
      if (nut.classList) nut.classList[key !== 'tt' && !co ? 'add' : 'remove']('c-an');
    }
    if (key === 'tt') {
      var x = chuThu(kho.doc.sua_thong_tin.du), a = el('qt_thu_tat'), c = el('qt_thu_ten');
      if (a) a.textContent = x.tat;
      if (c) c.textContent = x.ten;
    }
  }

  function doi(ev) {
    var i = ev.target;
    if (!i || !i.getAttribute || !la(vpMuc)) return;
    var o = i.getAttribute('data-qt-bat');
    if (o) {
      var x = mucDuLieu('ban_tin', o);
      if (!x) return;
      var n = the(o).nhap[o];
      if (x.kieu === 'gio') {
        var cu = n ? n.cu : x.gia_tri;
        datNhap(o, o, i.checked ? (cu || x.gio_truoc || '') : '', !!i.checked);
      } else datNhap(o, o, i.checked ? 'CO' : 'KHONG', !!i.checked);
      veLai('ban_tin');
      return;
    }
    // ô giờ: rời ô thì viết lại cho đúng dạng 09:30
    var oo = i.getAttribute('data-qt-o');
    if (oo && vpMuc === 'ban_tin') {
      var g = chuanGio(i.value);
      if (g) { i.value = g; go(ev); }
    }
  }

  var mucTruoc = mucTuHash();
  function doiDuong() {
    var moi = mucTuHash(), cu = mucTruoc;
    mucTruoc = moi;
    if (moi === cu) return;
    if (la(moi)) kho.doc[moi].cu = true;
    if (quayVe && cu === 'dang_nhap' && vpCoVe_()) {   // đăng nhập lại xong → về đúng mục đang sửa dở
      var v = quayVe; quayVe = '';
      location.hash = '#' + v.replace(/_/g, '-');
      return;
    }
    if (!la(cu) || !coNhap(cu) || !vpCoVe_() || moi === 'dang_nhap' || !chung()) return;
    chung().hoi({ tieu: 'Bỏ chữ vừa sửa?', noi: 'Chữ bạn vừa sửa chưa được lưu.', lam: 'Bỏ, không lưu', thoi: 'Ở lại sửa tiếp', nguy: true }).then(function (ok) {
      if (ok) boNhap(cu);
      else location.hash = '#' + cu.replace(/_/g, '-');
    });
  }
  /** Bấm đường dẫn mở trang khác khi còn chữ chưa lưu → hỏi trước. */
  function roiTrang(ev) {
    var m = mucTuHash();
    if (!la(m) || !coNhap(m) || !chung()) return;
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    var href = a && a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || /^(tel|mailto):/.test(href) || a.getAttribute('target') === '_blank') return;
    ev.preventDefault();
    chung().hoi({ tieu: 'Bỏ chữ vừa sửa?', noi: 'Chữ bạn vừa sửa chưa được lưu.', lam: 'Bỏ, không lưu', thoi: 'Ở lại sửa tiếp', nguy: true }).then(function (ok) {
      if (!ok) return;
      boNhap(m);
      location.href = href;
    });
  }

  var vung = document.getElementById('vp_trang');
  if (vung) {
    vung.addEventListener('click', bam);
    vung.addEventListener('input', go);
    vung.addEventListener('change', doi);
  }
  window.addEventListener('hashchange', doiDuong);
  document.addEventListener('click', roiTrang, true);

  return { la: la, ve: ve, chuanGio: chuanGio, chuTat: chuTat };
}());
