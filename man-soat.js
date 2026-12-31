/**
 * MÀN SOÁT FILE LƯƠNG — vẽ kết quả SoatFile lên trang nội bộ (thay màn xem trước cũ khi đang có file lương).
 * Dùng lớp chung c-* (chung.css, chung.js). Dữ liệu đưa vào đều bọc qua Chung.thoat.
 */
(function (goc) {
  'use strict';

  var state = {
    key: '', wb: null, cacTrang: {}, kq: null, dt: null, tenFile: '',
    r: null, mapNguoi: [],
    banCuMeta: null,   // bản cũ này là của công ty / kỳ / lần gửi nào (gui-luong.js phải khớp đúng mới dùng)
    banCu: null, thangTruoc: null, loiBanCu: false, loiThangTruoc: false,
    token: 0, cho: 0, coDuLieu: false,
    tab: '', tabHienTai: '', chiSo: 0, hint: null, oXem: null,
    daCuon: false, xemLuoi: false
  };

  function doc() { return goc.document; }
  function el(id) { var d = doc(); return d && d.getElementById ? d.getElementById(id) : null; }
  function C() { return goc.Chung; }
  function esc(s) {
    var c = C();
    if (c && typeof c.thoat === 'function') return c.thoat(s);
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function chu(s) { return String(s === null || s === undefined ? '' : s); }
  function soDep(n) {
    var x = Number(n);
    if (!isFinite(x)) return '';
    x = Math.round(x * 100) / 100;
    var s = String(x), phan = s.split('.');
    var ng = phan[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return phan[1] ? ng + ',' + phan[1] : ng;
  }
  function tienText(n) {
    var c = C();
    if (c && typeof c.tien === 'function') return c.tien(n);
    var x = Number(n);
    if (!isFinite(x)) return '';
    var am = x < 0 ? '−' : '';
    return am + String(Math.round(Math.abs(x))).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đ';
  }
  function tachO(o) {
    var m = /^([A-Za-z]+)(\d+)$/.exec(chu(o));
    if (!m) return null;
    var c = 0, s = m[1].toUpperCase();
    for (var i = 0; i < s.length; i++) c = c * 26 + s.charCodeAt(i) - 64;
    return { cot: c, dong: Number(m[2]) };
  }
  function cotChu(c) {
    var s = '';
    while (c > 0) { var d = (c - 1) % 26; s = String.fromCharCode(65 + d) + s; c = Math.floor((c - 1) / 26); }
    return s;
  }
  function truocThang(ky) {
    var m = /^(\d{4})-(\d{2})$/.exec(chu(ky));
    if (!m) return '';
    var y = Number(m[1]), mm = Number(m[2]) - 1;
    if (mm === 0) { y -= 1; mm = 12; }
    return y + '-' + ('0' + mm).slice(-2);
  }
  function nhanThang(ky) {
    var m = /^\d{4}-(\d{2})$/.exec(chu(ky));
    return m ? 'Tháng ' + Number(m[1]) : '';
  }
  function tenTrangNgan(trang) {
    var t = chu(trang);
    var s = t.normalize ? t.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : t;
    var c = s.toLowerCase();
    if (c.indexOf('cham cong') >= 0) return 'Chấm công';
    if (c.indexOf('bang luong') >= 0) return 'Bảng lương';
    return t.replace(/^\d+\.\s*/, '');
  }
  function chuanTen(v) {
    var d = goc.DocFileLuong;
    if (d && typeof d.chuanTenTra === 'function') return d.chuanTenTra(v);
    return chu(v).toLowerCase();
  }

  function tinhLai() {
    if (!goc.SoatFile || !state.kq) { state.r = null; return null; }
    state.r = goc.SoatFile.soat({
      kq: state.kq,
      cacTrang: state.cacTrang || {},
      thangTruoc: state.thangTruoc || null,
      banCu: state.banCu || null
    });
    state.mapNguoi = [];
    var ds = state.kq.nguoi || [];
    for (var i = 0; i < ds.length; i++) if (ds[i] && ds[i].luong) state.mapNguoi.push(i);
    return state.r;
  }

  function xongViec(loai, ok, r, token, v) {
    if (token !== state.token) return;
    if (loai === 'banCu') {
      if (ok) {
        state.banCu = (r && r.nguoi) || [];
        state.banCuMeta = { ma_ct: v.ma_ct, ky: v.ky, phien_ban: Number(r && r.phien_ban) || 0, nguon_luong: (r && r.nguon_luong) || '',
          so_hong: Number(r && r.so_hong) || 0, canh_bao: (r && r.canh_bao) || '', nguoi: state.banCu };
      } else state.loiBanCu = true;
    } else {
      if (ok) state.thangTruoc = (r && r.nguoi) || []; else state.loiThangTruoc = true;
    }
    state.cho = Math.max(0, (state.cho || 1) - 1);
    tinhLai();
    ve();
  }

  function laySo() {
    var dt = state.dt;
    if (!dt) return;
    if (typeof goc.chiLuongTuan === 'function' && goc.chiLuongTuan()) return;
    var phien = goc.trangThai ? goc.trangThai.phien : '';
    var kyNay = dt.laKyNgan ? (dt.kyGui || dt.ky || '') : (dt.ky || '');
    var kyThang = dt.thang_qt || dt.ky || '';
    var kyTruoc = truocThang(kyThang);
    var dsViec = [];
    if (kyNay && dt.phien_ban_ky > 0) dsViec.push({ loai: 'banCu', ky: kyNay, ma_ct: dt.ma_ct });
    if (kyTruoc) dsViec.push({ loai: 'thangTruoc', ky: kyTruoc });
    if (!dsViec.length) return;
    var token = state.token;
    state.cho = dsViec.length;
    dsViec.forEach(function (v) {
      var ham = goc.goi;
      if (typeof ham !== 'function') { xongViec(v.loai, false, null, token, v); return; }
      var pr = null;
      try { pr = ham({ hanh_dong: 'kt_doc_thang', phien: phien, ma_ct: dt.ma_ct, ky: v.ky }); } catch (e) { pr = null; }
      if (!pr || typeof pr.then !== 'function') { xongViec(v.loai, false, null, token, v); return; }
      pr.then(function (r) { xongViec(v.loai, !!(r && r.ok), r, token, v); },
              function () { xongViec(v.loai, false, null, token, v); });
    });
  }

  function hienKhung() {
    var man = el('manSoat');
    if (man) man.classList.remove('c-an');
    var mTai = el('mTai');
    if (mTai) {
      mTai.classList.add('man-soat-dang');
      if (!state.xemLuoi) mTai.classList.remove('ms-xem-luoi');
      else mTai.classList.add('ms-xem-luoi');
    }
    var d = doc(), body = d && d.body;
    if (body && body.classList) body.classList.add('ms-dang');
  }

  function datLai() {
    state.token++;
    state.key = ''; state.wb = null; state.kq = null; state.cacTrang = {}; state.dt = null; state.tenFile = '';
    state.r = null; state.mapNguoi = [];
    state.banCu = null; state.banCuMeta = null; state.thangTruoc = null; state.loiBanCu = false; state.loiThangTruoc = false;
    state.cho = 0; state.coDuLieu = false;
    state.tab = ''; state.tabHienTai = ''; state.chiSo = 0; state.hint = null; state.oXem = null;
    state.daCuon = false; state.xemLuoi = false;
    var man = el('manSoat');
    if (man) { man.classList.add('c-an'); man.innerHTML = ''; }
    var mTai = el('mTai');
    if (mTai) {
      mTai.classList.remove('man-soat-dang');
      mTai.classList.remove('ms-xem-luoi');
    }
    var d = doc(), body = d && d.body;
    if (body && body.classList) body.classList.remove('ms-dang');
  }

  function mo(tuyChon) {
    if (!tuyChon) return;
    var wb = tuyChon.wb, kq = tuyChon.kq, dt = tuyChon.dt, tenFile = chu(tuyChon.tenFile);
    if (!kq || !dt) return;
    var kyChinh = dt.laKyNgan ? (dt.kyGui || dt.ky || '') : (dt.ky || '');
    var key = [dt.ma_ct || '', kyChinh, dt.thang_qt || '', dt.laKyNgan ? 'tuan' : 'thang'].join('|');
    if (state.key !== key || state.wb !== wb) {
      state.token++;
      state.key = key; state.wb = wb;
      state.banCu = null; state.banCuMeta = null; state.thangTruoc = null; state.loiBanCu = false; state.loiThangTruoc = false;
      state.cho = 0; state.coDuLieu = false;
      state.tab = ''; state.tabHienTai = ''; state.chiSo = 0; state.hint = null; state.oXem = null;
      state.daCuon = false;
    }
    state.cacTrang = tuyChon.cacTrang || {};
    state.kq = kq; state.dt = dt; state.tenFile = tenFile;
    tinhLai();
    hienKhung();
    ve();
    if (!state.coDuLieu) {
      state.coDuLieu = true;
      laySo();
    }
    if (!state.daCuon) {
      state.daCuon = true;
      var man = el('manSoat');
      if (man && typeof man.scrollIntoView === 'function') {
        try { man.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
      }
    }
  }

  function dsDangXem() {
    if (!state.r) return null;
    if (state.tabHienTai === 'phaiSua') return state.r.phaiSua;
    if (state.tabHienTai === 'nenXem') return state.r.nenXem;
    return null;
  }

  function coOLanSua(m) {
    if (!m || !m.trang || !m.o) return false;
    if (m.ma === 'sai_ky' || m.ma === 'sai_cong_ty' || m.ma === 'gio_qua_24') return false;
    if (m.ds && m.ds.length) return false;
    if (!state.wb || !state.wb.Sheets || !state.wb.Sheets[m.trang]) return false;
    return !!tachO(m.o);
  }

  function gioNguoi(p) {
    var ca = p && p.cong && p.cong.ca ? p.cong.ca : [], t = 0;
    for (var i = 0; i < ca.length; i++) {
      var x = ca[i];
      if (!x) continue;
      if (x.tong != null && isFinite(Number(x.tong))) t += Number(x.tong);
      else if (x.gio) for (var j = 0; j < x.gio.length; j++) if (typeof x.gio[j] === 'number' && isFinite(x.gio[j])) t += x.gio[j];
    }
    return Math.round(t * 100) / 100;
  }

  function cauLech(m) {
    if (!m || m.ma !== 'lech_thang_truoc' || !state.r) return '';
    var dt = state.dt || {};
    var kyNay = chu(dt.laKyNgan ? (dt.thang_qt || dt.ky || '') : (dt.ky || ''));
    var kyTruoc = truocThang(kyNay);
    if (!kyNay || !kyTruoc) return '';
    var cur = null, i;
    var tenM = chuanTen(m.ten);
    for (i = 0; i < (state.r.nguoi || []).length; i++) {
      var d = state.r.nguoi[i];
      if (chuanTen(d.ten) === tenM) { cur = d; break; }
    }
    var truoc = null;
    for (i = 0; i < (state.thangTruoc || []).length; i++) {
      var p = state.thangTruoc[i];
      var tenP = p && (p.ten_hien || p.ten_nha_may || p.ten || '');
      var khop = chuanTen(tenP) === tenM;
      if (!khop && m.ten_tra && m.ten_tra.length) khop = m.ten_tra.indexOf(chuanTen(tenP)) >= 0;
      if (khop) { truoc = p; break; }
    }
    if (!cur || !truoc) return '';
    var gioNay = Number(cur.gio) || 0;
    var gioTruoc = gioNguoi(truoc);
    var tienNay = Number(cur.thucLinh) || 0;
    var tienTruoc = truoc.luong ? Number(truoc.luong.thuc_linh) || 0 : 0;
    return nhanThang(kyTruoc) + ': ' + soDep(gioTruoc) + ' công, ' + tienText(tienTruoc) +
      '. ' + nhanThang(kyNay) + ': ' + soDep(gioNay) + ' công, ' + tienText(tienNay) + '.';
  }

  /** Thẻ "file ghi tên công ty khác": ai lấy được tên thì có nút ngay tại thẻ (cùng hàm layTenCT của màn xem trước cũ). */
  function theLayTen() {
    if (typeof goc.quyenLayTen !== 'function' || typeof goc.layTenCT !== 'function') return '';
    var ds = (state.kq && state.kq.loi) || [], i = 0;
    while (i < ds.length && !(ds[i].loai === 'cong_ty' && ds[i].ma_file)) i++;
    if (i >= ds.length) return '';
    var quyen = goc.quyenLayTen(), dau = '<p class="ms-goiy">File ghi tên công ty là "' + esc(ds[i].ma_file) + '".';
    if (!quyen) return dau + ' Đúng công ty này thì báo kế toán bấm "Lấy tên này" khi mở file này. Chọn nhầm file thì bấm Đổi file.</p>';
    return dau + ' Đúng công ty này thì bấm Lấy tên này. Chọn nhầm file thì bấm Đổi file.</p>' +
      (quyen === 'tam' ? '<p class="ms-goiy">Tên công ty đang là tên tạm: chỉ đổi được một lần, nhầm thì bấm ↩ Hoàn tác.</p>' : '') +
      '<div class="ms-o-hang"><button type="button" class="c-nut ms-lay-ten" onclick="layTenCT(' + i + ')">Lấy tên này</button></div>';
  }

  function veTheMuc(m, loai, idx, tong) {
    if (!m) return '';
    var h = '<div class="c-the ms-the-loi">';
    h += '<div class="ms-the-dau"><span class="c-dau ' + (loai === 'phaiSua' ? 'loi' : 'canh') + '">' +
      (loai === 'phaiSua' ? '❌ Phải sửa' : '⚠ Nên xem') + '</span>' +
      '<span class="ms-dem">' + (loai === 'phaiSua' ? 'Lỗi ' : 'Nên xem ') + (idx + 1) + ' trên ' + tong + '</span></div>';
    if (m.ten && m.cau && chu(m.cau).indexOf(chu(m.ten)) < 0) h += '<p class="ms-ten-nguoi">' + esc(m.ten) + '</p>';
    if (m.cau) h += '<p class="ms-cau">' + esc(m.cau) + '</p>';
    var layTen = m.ma === 'sai_cong_ty' ? theLayTen() : '';
    if (layTen) h += layTen;
    else if (m.goiY) h += '<p class="ms-goiy">' + esc(m.goiY) + '</p>';
    var phu = cauLech(m);
    if (phu) h += '<p class="ms-goiy">' + esc(phu) + '</p>';
    if (m.cachSua && m.cachSua !== m.goiY && !layTen && !coOLanSua(m)) h += '<p class="ms-goiy">' + esc(m.cachSua) + '</p>';

    if (m.ds && m.ds.length) {
      h += '<p class="ms-ds-nhac">' + esc(m.ds.length + ' người cùng một chuyện.') + '</p>';
      h += '<button type="button" class="c-nut phu ms-xem-ds" onclick="ManSoat.xemDs(' + idx + ')">Xem ' + m.ds.length + ' người</button>';
    }

    var suaDuoc = coOLanSua(m);
    if (loai === 'nenXem' && m.trang && m.o && tachO(m.o)) {
      h += '<p class="ms-toi-hang"><button type="button" class="c-nut chu ms-toi" onclick="ManSoat.toiO(' + idx + ')">Tới ô ' + esc(m.o) + '</button></p>';
    }
    if (suaDuoc) {
      h += '<div class="ms-o-hang"><label class="ms-o-nhan" for="msOInput">Ô ' + esc(m.o) + '</label>' +
        '<input class="c-o ms-o-nhap" id="msOInput" type="text" autocomplete="off" value="' + esc(chu(m.giaTri)) + '" aria-label="Giá trị mới cho ô ' + esc(m.o) + '">' +
        // thẻ Phải sửa: nút gửi đang khoá xám, nên đây là nút chính của màn
        '<button type="button" class="c-nut' + (loai === 'phaiSua' ? '' : ' phu') + ' ms-sua-nut" id="msSuaNut" onclick="ManSoat.bamSua()">Sửa ô này</button>' +
        (m.soKia ? '<button type="button" class="c-nut phu ms-lay-so" onclick="ManSoat.laySoKia()">Lấy số ở ' +
          (tenTrangNgan(m.trang) === 'Chấm công' ? 'Bảng lương' : 'Chấm công') + '</button>' : '') +
        '</div>';
    } else if (loai === 'phaiSua') {
      if (!m.trang || !m.o) h += '<p class="ms-goiy">Không rõ ô nào trong file.</p>';
      h += '<div class="ms-o-hang"><button type="button" class="c-nut phu ms-doi-file" onclick="ManSoat.doiFile()">Đổi file</button></div>';
    }

    if (tong > 1) h += '<div class="ms-chuyen">' +
      '<button type="button" class="c-nut phu" onclick="ManSoat.chuyen(-1)"' + (idx <= 0 ? ' disabled' : '') + '>Trước</button>' +
      '<button type="button" class="c-nut phu" onclick="ManSoat.chuyen(1)"' + (idx >= tong - 1 ? ' disabled' : '') + '>Sau</button>' +
      '</div>';
    h += '</div>';
    return h;
  }

  function veAnhien(muc) {
    var dich = state.oXem || (muc ? { trang: muc.trang, o: muc.o } : null);
    var h = '<div class="c-the ms-file-the" id="msAnhien">';
    if (!dich || !dich.trang || !dich.o) {
      h += '<p class="ms-file-dau">FILE CỦA BẠN</p><p class="ms-khong-o">Không rõ ô nào trong file.</p></div>';
      return h;
    }
    var tenTrang = tenTrangNgan(dich.trang);
    h += '<p class="ms-file-dau">FILE CỦA BẠN · trang ' + esc(tenTrang) + '</p>';
    var bang = state.cacTrang ? state.cacTrang[dich.trang] : null;
    var oRef = tachO(dich.o);
    if (!bang || !bang.length || !oRef) {
      h += '<p class="ms-khong-o">Không thấy trang hoặc ô này trong file.</p></div>';
      return h;
    }
    var maxCot = 0, i, j;
    for (i = 0; i < bang.length; i++) if (bang[i] && bang[i].length > maxCot) maxCot = bang[i].length;
    if (!maxCot) maxCot = oRef.cot;
    var dauC = Math.max(1, oRef.cot - 2), cuoiC = Math.min(maxCot, oRef.cot + 2);
    var dauR = Math.max(1, oRef.dong - 2), cuoiR = Math.min(bang.length, oRef.dong + 2);
    h += '<div class="ms-mini-hop"><table class="ms-mini"><thead><tr><th class="ms-mini-so"></th>';
    for (j = dauC; j <= cuoiC; j++) h += '<th>' + esc(cotChu(j)) + '</th>';
    h += '</tr></thead><tbody>';
    for (i = dauR; i <= cuoiR; i++) {
      h += '<tr><th class="ms-mini-so">' + i + '</th>';
      for (j = dauC; j <= cuoiC; j++) {
        var v = bang[i - 1] ? bang[i - 1][j - 1] : '';
        var la = i === oRef.dong && j === oRef.cot;
        h += '<td' + (la ? ' class="ms-o-loi"' : '') + '><span>' + esc(v === null || v === undefined ? '' : String(v)) + '</span></td>';
      }
      h += '</tr>';
    }
    h += '</tbody></table></div></div>';
    return h;
  }

  function khacText(d) {
    if (!d || d.cu === null || d.cu === undefined) return '—';
    var lech = d.lech;
    if (lech === null || lech === undefined) lech = Number(d.thucLinh) - Number(d.cu);
    if (!Math.round(lech)) return 'như cũ';
    return (lech > 0 ? '+' : '−') + tienText(Math.abs(lech));
  }

  function chiSoGoc(d) {
    var j = state.r && state.r.nguoi ? state.r.nguoi.indexOf(d) : -1;
    if (j >= 0 && state.mapNguoi[j] !== undefined) return state.mapNguoi[j];
    return j >= 0 ? j : 0;
  }

  function veBan(active, r, coBanCu, khac) {
    var ds = active === 'khac' ? khac : r.nguoi;
    var h = '';
    if (active === 'khac' && !ds.length) h += '<p class="ms-sach">Không có ai khác bản cũ.</p>';
    if (!ds.length) return h;
    var i;
    h += '<div class="c-bang-hop ms-bang"><table class="c-bang ms-bang-tbl"><thead><tr>' +
      '<th>Họ tên</th><th class="c-so">Tổng giờ</th><th class="c-so">Lương</th><th class="c-so">Phụ cấp</th>' +
      '<th class="c-so">Trừ</th><th class="c-so">Thực lĩnh</th>' + (coBanCu ? '<th class="c-so">Khác bản cũ</th>' : '') +
      '</tr></thead><tbody>';
    for (i = 0; i < ds.length; i++) {
      var d = ds[i], idx = chiSoGoc(d);
      h += '<tr><td><button type="button" class="ms-ten" onclick="xemNguoi(' + idx + ', this)">' + esc(d.ten) + '</button></td>' +
        '<td class="c-so">' + esc(soDep(d.gio)) + '</td>' +
        '<td class="c-so">' + esc(tienText(d.luong)) + '</td>' +
        '<td class="c-so">' + esc(tienText(d.phuCap)) + '</td>' +
        '<td class="c-so">' + esc(tienText(d.tru)) + '</td>' +
        '<td class="c-so"><b>' + esc(tienText(d.thucLinh)) + '</b></td>' +
        (coBanCu ? '<td class="c-so">' + esc(khacText(d)) + '</td>' : '') +
        '</tr>';
    }
    h += '</tbody></table></div>';

    h += '<div class="ms-ds-the">';
    for (i = 0; i < ds.length; i++) {
      var x = ds[i], ix = chiSoGoc(x);
      h += '<div class="c-the ms-the-ng">' +
        '<button type="button" class="ms-ten-ng" onclick="xemNguoi(' + ix + ', this)">' + esc(x.ten) + '</button>' +
        '<p class="ms-ng-dong">Thực lĩnh: <b>' + esc(tienText(x.thucLinh)) + '</b></p>' +
        (coBanCu ? '<p class="ms-ng-dong">Khác bản cũ: <b>' + esc(khacText(x)) + '</b></p>' : '') +
        '</div>';
    }
    h += '</div>';
    return h;
  }

  function veDeBiet(ds) {
    var h = '<details class="c-cach-lam ms-de-biet"><summary>Để biết (' + ds.length + ')</summary>';
    for (var i = 0; i < ds.length; i++) {
      var m = ds[i] || {};
      h += '<p class="ms-db-cau">' + esc(m.cau || m.ten || '') +
        (m.goiY && m.goiY !== m.cau ? ' ' + esc(m.goiY) : '') + '</p>';
      if (m.ds && m.ds.length) {
        var ten = [];
        for (var j = 0; j < m.ds.length; j++) if (m.ds[j] && m.ds[j].ten) ten.push(m.ds[j].ten);
        if (ten.length) h += '<p class="ms-db-cau">' + esc(ten.join(', ')) + '</p>';
      }
    }
    h += '</details>';
    return h;
  }

  function veNutChinh(r) {
    var loi = r.phaiSua ? r.phaiSua.length : 0;
    if (loi) return '<button type="button" class="c-nut ms-gui" disabled>Còn ' + loi + ' chỗ phải sửa</button>';
    return '<button type="button" class="c-nut ms-gui" id="msGui" onclick="ManSoat.gui()">📤 Gửi cho ' + (r.tong && r.tong.nguoi ? r.tong.nguoi : 0) + ' người</button>';
  }

  function ve() {
    var man = el('manSoat');
    if (!man) return;
    var r = state.r;
    if (!r) { man.innerHTML = ''; return; }
    var dt = state.dt || {};
    var tenCty = dt.ten || dt.ma_ct || '';
    var nhanKy = '';
    if (dt.laKyNgan) {
      if (dt.kyGui) nhanKy = 'Kỳ ' + (typeof goc.tenKyBatKy === 'function' ? goc.tenKyBatKy(dt.kyGui) : dt.kyGui);
      else if (dt.ky) nhanKy = 'Tháng ' + (typeof goc.thangNam === 'function' ? goc.thangNam(dt.ky) : dt.ky);
    } else if (dt.ky) {
      nhanKy = 'Tháng ' + (typeof goc.thangNam === 'function' ? goc.thangNam(dt.ky) : dt.ky);
    }
    var coBanCu = !!(state.banCu && state.banCu.length);
    var khac = [];
    for (var i = 0; i < (r.nguoi || []).length; i++) {
      var d = r.nguoi[i];
      if (d.cu !== null && d.cu !== undefined && d.lech !== null && d.lech !== undefined && d.lech !== 0) khac.push(d);
    }
    var dsTab = [];
    if (r.phaiSua && r.phaiSua.length) dsTab.push({ ma: 'phaiSua', nhan: '❌ Phải sửa', so: r.phaiSua.length });
    if (r.nenXem && r.nenXem.length) dsTab.push({ ma: 'nenXem', nhan: '⚠ Nên xem', so: r.nenXem.length });
    if (coBanCu) dsTab.push({ ma: 'khac', nhan: 'Khác bản cũ', so: khac.length });
    dsTab.push({ ma: 'tatCa', nhan: 'Tất cả', so: r.tong ? r.tong.nguoi : 0 });
    var active = '';
    for (i = 0; i < dsTab.length; i++) if (dsTab[i].ma === state.tab) active = state.tab;
    if (!active) active = r.phaiSua && r.phaiSua.length ? 'phaiSua' : 'tatCa';
    state.tabHienTai = active;

    var arr = active === 'phaiSua' ? r.phaiSua : (active === 'nenXem' ? r.nenXem : null);
    if (arr) {
      if (state.hint && state.hint.tab === active) {
        state.chiSo = Math.min(state.hint.chiSo, Math.max(0, arr.length - 1));
        state.hint = null;
      }
      if (state.chiSo < 0) state.chiSo = 0;
      if (state.chiSo >= arr.length) state.chiSo = Math.max(0, arr.length - 1);
    }

    var h = '';
    h += '<div class="ms-dau">' +
      '<button type="button" class="c-nut chu ms-quaylai" onclick="ManSoat.quayLai()">' + (goc.nhieu && goc.nhieu.mo != null ? '◀ Gửi nhiều file' : '◀ Việc tháng') + '</button>' +
      '<h2 class="ms-tieu">' + esc(tenCty + (nhanKy ? ' · ' + nhanKy : '')) + '</h2>' +
      '<span class="ms-buoc">Bước 2 trên 3: Soát</span></div>';

    h += '<div class="ms-tong">' +
      '<div class="ms-tong-so">' + esc((r.tong ? r.tong.nguoi : 0) + ' người · ' + soDep(r.tong ? r.tong.gio : 0) + ' giờ · ' + tienText(r.tong ? r.tong.thucLinh : 0)) + '</div>' +
      (!r.phaiSua || !r.phaiSua.length ? '<span class="ms-sach-nhan"><span class="c-dau xong">✅ Không có chỗ phải sửa</span></span>' : '') +
      '<div class="ms-file"><span class="ms-ten-file">' + esc(state.tenFile) + '</span>' +
      '<button type="button" class="c-nut phu ms-doi-file" onclick="ManSoat.doiFile()">Đổi file</button></div>' +
      '</div>';

    if (state.loiBanCu || state.loiThangTruoc) h += '<p class="ms-loi-so">Chưa so được với tháng trước</p>';

    var coBang = !arr && ((active === 'khac' ? khac : r.nguoi).length > 0);
    h += '<div class="ms-tabs-hang"><div class="c-tab-so ms-tabs" role="tablist" aria-label="Phần cần xem">';
    for (i = 0; i < dsTab.length; i++) {
      h += '<button type="button" role="tab" aria-pressed="' + (dsTab[i].ma === active ? 'true' : 'false') +
        '" onclick="ManSoat.chonTab(\'' + dsTab[i].ma + '\')">' + esc(dsTab[i].nhan) + ' <b>' + dsTab[i].so + '</b></button>';
    }
    h += '</div>';
    if (coBang) {
      h += '<button type="button" class="c-nut phu ms-xem-luoi" onclick="ManSoat.xemLuoi()">' +
        (state.xemLuoi ? 'Thu gọn lưới Excel' : 'Xem đủ cột như Excel') + '</button>';
    }
    h += '</div>';

    if (arr) {
      if (arr.length) {
        var muc = arr[state.chiSo];
        h += '<div class="ms-than"><div class="ms-trai">' + veTheMuc(muc, active, state.chiSo, arr.length) + '</div>' +
          '<div class="ms-phai">' + veAnhien(muc) + '</div></div>';
      }
    } else {
      h += veBan(active, r, coBanCu, khac);
    }

    if (r.deBiet && r.deBiet.length) h += veDeBiet(r.deBiet);

    h += '<p class="ms-ghi-chu">Chỉ sửa trên trang này. File Excel trên máy bạn vẫn như cũ.</p>';
    h += '<div class="c-day ms-day"><div class="c-day-trong">' + veNutChinh(r) + '</div></div>';

    man.innerHTML = h;
  }

  function chonTab(ma) {
    if (!ma) return;
    state.tab = ma;
    state.chiSo = 0;
    state.oXem = null;
    state.hint = null;
    ve();
  }

  function chuyen(d) {
    var arr = dsDangXem();
    if (!arr || !arr.length) return;
    var n = state.chiSo + d;
    if (n < 0 || n >= arr.length) return;
    state.chiSo = n;
    state.oXem = null;
    state.hint = null;
    ve();
  }

  function toiO(idx) {
    var arr = dsDangXem();
    var m = arr && arr[idx];
    if (!m || !m.trang || !m.o) return;
    state.oXem = { trang: m.trang, o: m.o };
    ve();
    var khung = el('msAnhien');
    if (khung && typeof khung.scrollIntoView === 'function') {
      try { khung.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
    }
  }

  function xemDs(idx) {
    var arr = dsDangXem();
    var m = arr && arr[idx];
    if (!m || !m.ds || !m.ds.length) return;
    var rows = '';
    for (var i = 0; i < m.ds.length; i++) {
      var d = m.ds[i] || {};
      rows += '<div class="ms-ds-1"><p class="ms-ds-ten">' + esc(d.ten || '(không có tên)') + '</p>' +
        (d.cau ? '<p class="ms-ds-cau">' + esc(d.cau) + '</p>' : '') +
        ((d.o || d.trang) ? '<p class="ms-ds-o">Ô ' + esc(d.o || '') + (d.trang ? ' · trang ' + esc(tenTrangNgan(d.trang)) : '') + '</p>' : '') +
        '</div>';
    }
    var c = C();
    if (c && typeof c.tam === 'function') {
      c.tam({
        tieu: 'Danh sách ' + m.ds.length + ' người',
        than: '<div class="ms-ds-list">' + rows + '</div>',
        thoi: 'Đóng'
      });
    }
  }

  function bamSua() {
    var arr = dsDangXem();
    if (!arr || !arr.length) return;
    var m = arr[state.chiSo];
    if (!m || !coOLanSua(m)) return;
    var oNhap = el('msOInput');
    if (!oNhap) return;
    var moi = chu(oNhap.value).trim();
    var cu = chu(m.giaTri);
    var trang = m.trang, o = m.o;
    var tabCu = state.tabHienTai, chiCu = state.chiSo;
    state.hint = { tab: tabCu, chiSo: chiCu };
    var ok = false;
    if (typeof goc.suaOFile === 'function') ok = goc.suaOFile(trang, o, moi);
    if (!ok) {
      state.hint = null;
      var c1 = C();
      if (c1 && typeof c1.bao === 'function') c1.bao('Chưa đổi ô ' + o + '. Gõ giá trị mới rồi bấm Sửa ô này.');
      return;
    }
    var c = C();
    if (c && typeof c.bao === 'function') {
      c.bao('Đã sửa ô ' + o, {
        hoanTac: function () {
          state.hint = { tab: tabCu, chiSo: chiCu };
          if (typeof goc.suaOFile === 'function') goc.suaOFile(trang, o, cu);
          var c2 = C();
          if (c2 && typeof c2.bao === 'function') c2.bao('↩ Đã trả lại ô ' + o);
        }
      });
    }
  }

  /** Chép số ở trang kia vào ô nhập — chưa ghi; người dùng tự bấm Sửa ô này. */
  function laySoKia() {
    var arr = dsDangXem();
    var m = arr && arr[state.chiSo];
    var oNhap = el('msOInput');
    if (!m || !m.soKia || !oNhap) return;
    oNhap.value = m.soKia;
    if (typeof oNhap.focus === 'function') oNhap.focus();
  }

  function xemLuoi() {
    state.xemLuoi = !state.xemLuoi;
    var mTai = el('mTai');
    if (mTai) {
      if (state.xemLuoi) mTai.classList.add('ms-xem-luoi');
      else mTai.classList.remove('ms-xem-luoi');
    }
    ve();
    if (state.xemLuoi) {
      var kl = el('klTai');
      if (kl && typeof kl.scrollIntoView === 'function') {
        try { kl.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
      }
    }
  }

  function gui() {
    if (state.r && state.r.phaiSua && state.r.phaiSua.length) return;
    if (typeof goc.luuNhap === 'function') goc.luuNhap();
  }

  function quayLai() {
    if (typeof goc.quayLaiManTai === 'function') goc.quayLaiManTai();
    else if (typeof goc.taiLuoi === 'function') goc.taiLuoi();
  }

  function doiFile() {
    var inp = el('chonFile');
    if (inp && typeof inp.click === 'function') { inp.click(); return; }
    var nut = el('taiNut');
    if (nut && typeof nut.click === 'function') nut.click();
  }

  function banCu() { return state.banCu || null; }
  function banCuMeta() { return state.banCuMeta || null; }
  function ketQua() { return state.r || null; }

  goc.ManSoat = {
    mo: mo, datLai: datLai, chonTab: chonTab, chuyen: chuyen, toiO: toiO,
    xemDs: xemDs, bamSua: bamSua, xemLuoi: xemLuoi, gui: gui,
    quayLai: quayLai, doiFile: doiFile, banCu: banCu, banCuMeta: banCuMeta, ketQua: ketQua, laySoKia: laySoKia,
    _state: state
  };
})(typeof window !== 'undefined' ? window : globalThis);
