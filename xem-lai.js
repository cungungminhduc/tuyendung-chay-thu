/**
 * XEM LẠI — một công ty, một tháng: mở ra thấy ngay sai chỗ nào, ai, ô nào, bấm một cái là tới chỗ sửa (phiếu L3).
 * Chạy trong trang noibo.html, dùng chung goi(), trangThai, hien(), guiSuaGio()… của trang.
 * Số lấy về chỉ giữ trong bộ nhớ của trang đang mở, không cất vào máy; đăng xuất là bỏ hết (XemLai.xoa).
 */
(function (goc) {
  'use strict';

  var CAU_CHOT = '🔒 Tháng này đã chốt. Muốn sửa thì mở khoá tháng trước.';
  var CAU_CHUA_DOI_TIEN = 'Sửa giờ chưa làm đổi tiền. Tính lại lương rồi gửi file mới.';
  var VAI_PH = ['quan_ly', 'truong_nhom', 'hanh_chinh', 'nhap_cong', 'ke_toan', 'quan_tri'];
  var TAB = [['nen', 'Nên xem'], ['doi', 'Vừa đổi'], ['ph', 'Đang thắc mắc'], ['tat', 'Tất cả']];

  var S;
  function moi() {
    return { ma: '', ky: '', tab: '', tim: '', luot: 0, kho: {}, banTruoc: {}, xong: null, sua: null, tam: null, khoa: '' };
  }
  S = moi();

  function el(id) { return goc.document.getElementById(id); }
  function h(s) { return goc.Chung.thoat(s); }
  function soTien(n) { return goc.VePhieu.tien(n); }
  function dong(n) { return goc.Chung.tien(n); }
  function soGio(n) { return String(Math.round(n * 100) / 100).replace('.', ','); }
  function laTuan(ky) { return String(ky).indexOf('~') >= 0; }
  function thangTruocCua(ky) {
    if (laTuan(ky)) return '';
    var y = Number(ky.substring(0, 4)), m = Number(ky.substring(5, 7)) - 1;
    if (!m) { m = 12; y--; }
    return y + '-' + (m < 10 ? '0' : '') + m;
  }
  function dangXemManNay() { var m = el('mXL'); return !!(m && m.classList && !m.classList.contains('an')); }

  // ---------------- công ty, tháng ----------------
  function congTy(ma) {
    var l = goc.trangThai.luoi;
    return l ? l.cong_ty.filter(function (c) { return c.ma_ct === ma; })[0] : null;
  }
  function oKyCua(ma, ky) {
    var c = congTy(ma);
    if (!c) return null;
    var ds = laTuan(ky) ? (c.ky_ngan || []) : c.ky;
    return ds.filter(function (k) { return k.ky === ky; })[0] || null;
  }
  function tenCT() { var c = congTy(S.ma); return c ? c.ten : S.ma; }
  function tenThang() { return laTuan(S.ky) ? 'kỳ ' + goc.tenKyBatKy(S.ky) : 'tháng ' + goc.thangNam(S.ky); }
  function daChot(k) { return !!(k && k.thang_chot_luc && !k._ct); }

  // ---------------- lấy số ----------------
  function khoaKy(ma, ky) { var k = oKyCua(ma, ky); return ma + '|' + ky + '|' + (k && k.phien_ban || 0); }
  function layThang(ma, ky) {
    var kh = khoaKy(ma, ky), kho = S.kho;
    if (kho[kh]) return Promise.resolve(kho[kh]);
    return goc.goi({ hanh_dong: 'kt_doc_thang', phien: goc.trangThai.phien, ma_ct: ma, ky: ky }, 60).then(function (kq) {
      if (kq && kq.ok && kho === S.kho) kho[kh] = kq;
      return kq;
    });
  }
  /** Phiếu thắc mắc chưa xong của đúng công ty, đúng kỳ. null = vai này không xem được hoặc chưa lấy được → giấu mục. */
  function layThacMac(ma, ky) {
    if (!goc.coCV.apply(null, VAI_PH)) return Promise.resolve(null);
    return goc.goi({ hanh_dong: 'ph_ds', phien: goc.trangThai.phien }).then(function (kq) {
      if (!kq || !kq.ok) return null;
      var ra = [];
      kq.cong_ty.forEach(function (c) {
        if (c.ma_ct !== ma) return;
        c.viec.forEach(function (v) { if (v.ky === ky && v.tt !== 'xong') ra.push(v); });
      });
      return ra;
    });
  }

  // ---------------- tính bảng ----------------
  function gioCua(n) {
    var t = 0;
    ((n.cong || {}).ca || []).forEach(function (c) { t += Number(c.tong) || 0; });
    return Math.round(t * 100) / 100;
  }
  function congCua(n) {
    var x = n.them && n.them.tong_cong;
    if (x !== '' && x != null && isFinite(Number(x))) return Math.round(Number(x) * 10) / 10;
    return Math.round(gioCua(n) / 8 * 10) / 10;
  }
  function bangTim(ds) {
    var nm = {}, tra = {};
    ds.forEach(function (p) {
      if (p.cccd_nha_may) nm[p.cccd_nha_may] = p;
      if (p.cccd_tra) tra[p.cccd_tra] = tra[p.cccd_tra] === undefined ? p : null;   // hai người cùng số → không đoán
    });
    return function (n) { return (n.cccd_nha_may && nm[n.cccd_nha_may]) || (n.cccd_tra && tra[n.cccd_tra]) || null; };
  }
  function cauCong(n, p) { return 'Đi ' + soGio(congCua(n)) + ' công, tháng trước ' + soGio(congCua(p)) + ' công.'; }
  /** Ô ngày ghi quá 24 giờ hoặc chữ lạ (dùng khi người này không qua bộ soát lương). */
  function oLa(n) {
    var c = n.cong || {}, ra = [], nghi = /^(NP|KP|LD|NV|NN|CV|CG|NL)$/i;
    (c.ca || []).forEach(function (ca) {
      (ca.gio || []).forEach(function (g, j) {
        if (g === null || g === '' || g === undefined) return;
        if ((typeof g === 'number' && (g < 0 || g > 24)) || (typeof g !== 'number' && !nghi.test(String(g).trim())))
          ra.push('Ngày ' + goc.ngayNgan((c.ngay || [])[j]) + ' ghi "' + g + '".');
      });
    });
    return ra.slice(0, 3);
  }

  /** Lý do "nên xem" của từng người có phiếu lương — mượn bộ soát soat-file.js (không có các trang gốc vẫn chạy). Trả null nếu không dùng được. */
  function soatLuong(nguoi, truoc) {
    var SF = goc.SoatFile;
    if (!SF) return null;
    var r;
    try {
      r = SF.soat({ kq: { nguoi: nguoi, loi: [], canh_bao: [], thong_tin: { ky: S.ky } },
                    thangTruoc: truoc.filter(function (p) { return p.luong; }) });
    } catch (x) { return null; }
    var coLuong = nguoi.filter(function (n) { return n.luong; }), ra = new Map();
    coLuong.forEach(function (n, i) {
      var d = r.nguoi[i];
      if (!d || !d.dau) return;
      var ds = [];
      r.nenXem.concat(r.phaiSua).forEach(function (m) {
        if (m.ma === 'thang_truoc_khong_co') return;
        var trung = m.ds && m.ds.length ? m.ds.filter(function (x) { return x.ten === n.ten_hien; })[0] : (m.ten === n.ten_hien ? m : null);
        if (trung) ds.push({ ma: m.ma, cau: trung.cau });
      });
      ra.set(n, ds);
    });
    return ra;
  }

  /** Dữ liệu đã lấy → các dòng của bảng. */
  function tinh(cur, prev, ph) {
    var nguoi = cur.nguoi, tien = nguoi.some(function (n) { return n.luong; });
    var truoc = prev ? prev.nguoi : null, coTruoc = !!(truoc && truoc.length);
    var tim = bangTim(truoc || []), banCu = S.banTruoc[S.ma + '|' + S.ky], timCu = bangTim(banCu || []);
    var soat = tien ? soatLuong(nguoi, truoc || []) : null;
    var moc = goc.SoatFile ? goc.SoatFile.MOC_LECH : Infinity;
    var daThay = new Set();
    var dong = nguoi.map(function (n, i) {
      var p = coTruoc ? tim(n) : null;
      if (p) daThay.add(p);
      var r = { i: i, n: n, ten: n.ten_hien, gio: gioCua(n), p: p, moiVao: coTruoc && !p, chenh: null, lyDo: [], doi: '', ph: [] };
      if (n.luong) {
        r.luong = n.luong.tong_luong; r.pc = n.luong.tong_phu_cap; r.tru = n.luong.tong_khau_tru; r.thuc = n.luong.thuc_linh;
        if (p && p.luong) r.chenh = (Number(r.thuc) || 0) - (Number(p.luong.thuc_linh) || 0);
      }
      if (!tien && p) r.chenh = Math.round((r.gio - gioCua(p)) * 100) / 100;

      var ds = soat && soat.get(n);
      if (ds) ds.forEach(function (m) {
        if (m.ma !== 'lech_thang_truoc') { r.lyDo.push(m.cau); return; }
        var cu = p && p.luong ? Number(p.luong.thuc_linh) : 0;
        var dau = /^Vào\/nghỉ/.test(m.cau) || !cu ? m.cau
          : (r.thuc >= cu ? 'Tăng ' : 'Giảm ') + Math.round(Math.abs(r.thuc - cu) / Math.abs(cu) * 100) + '%.';
        r.lyDo.push(dau + (p ? ' ' + cauCong(n, p) : ''));
      });
      if (tien && !soat && p && p.luong && n.luong && Number(p.luong.thuc_linh) > 0) {
        var lech = (r.thuc - p.luong.thuc_linh) / p.luong.thuc_linh;
        if (Math.abs(lech) > moc) r.lyDo.push((lech > 0 ? 'Tăng ' : 'Giảm ') + Math.round(Math.abs(lech) * 100) + '%. ' + cauCong(n, p));
      }
      if (tien && !n.luong) r.lyDo.push('Có bảng công nhưng không có phiếu lương.');
      if (!n.luong) {
        r.lyDo = r.lyDo.concat(oLa(n));
        if (!tien && p && gioCua(p) > 0) {
          var lg = (r.gio - gioCua(p)) / gioCua(p);
          if (Math.abs(lg) > moc) r.lyDo.push('Giờ ' + (lg > 0 ? 'nhiều hơn ' : 'ít hơn ') + Math.round(Math.abs(lg) * 100) + '%. ' + cauCong(n, p));
        }
      }

      if (banCu) {
        var cu = timCu(n);
        if (!cu) r.doi = 'Mới thêm so với lần gửi trước.';
        else {
          var cau = [];
          if (n.luong && cu.luong && Number(cu.luong.thuc_linh) !== Number(r.thuc)) cau.push('Thực lĩnh trước ' + goc.Chung.tien(cu.luong.thuc_linh) + ', nay ' + goc.Chung.tien(r.thuc) + '.');
          if (gioCua(cu) !== r.gio) cau.push('Trước ' + soGio(gioCua(cu)) + ' giờ, nay ' + soGio(r.gio) + ' giờ.');
          r.doi = cau.join(' ');
        }
      }
      return r;
    });

    var vang = [];
    if (coTruoc) truoc.forEach(function (p) {
      if (daThay.has(p) || (tien && !p.luong)) return;
      vang.push({ i: -1, ten: p.ten_hien, vang: true, p: p, lyDo: ['Tháng trước có, tháng này không có.'], doi: '', ph: [] });
    });
    if (banCu) {
      var timNay = bangTim(nguoi);
      banCu.forEach(function (c) {
        if (timNay(c)) return;
        var v = vang.filter(function (x) { return x.p.cccd_nha_may === c.cccd_nha_may; })[0];
        if (!v) { v = { i: -1, ten: c.ten_hien, vang: true, p: c, lyDo: [], doi: '', ph: [], chiDoi: true }; vang.push(v); }
        v.doi = 'Không còn trong bản mới.';
      });
    }

    var lac = 0;
    (ph || []).forEach(function (v) {
      var ten = goc.DocFileLuong.chuanTenTra(v.ho_ten);
      var r = dong.filter(function (x) {
        var so = goc.DocFileLuong.chuanSoGiayTo(x.n.cccd_tra || '').slice(-4);
        return (goc.DocFileLuong.chuanTenTra(x.n.ten_hien) === ten || goc.DocFileLuong.chuanTenTra(x.n.ten_nha_may) === ten) && (!so || !v.cccd4 || so === v.cccd4);
      })[0];
      if (r) r.ph.push(v); else lac++;
    });

    var tong = { gio: 0, luong: 0, pc: 0, tru: 0, thuc: 0 };
    dong.forEach(function (r) {
      tong.gio += r.gio;
      ['luong', 'pc', 'tru', 'thuc'].forEach(function (k) { tong[k] += Number(r[k]) || 0; });
    });
    tong.gio = Math.round(tong.gio * 100) / 100;
    var tatCa = dong.concat(vang);
    return {
      tien: tien, coTruoc: coTruoc, loiTruoc: prev === null && !laTuan(S.ky), dong: dong, vang: vang, tong: tong, lac: lac,
      coDoi: !!banCu, coPH: !!ph, canh: cur.canh_bao || [],
      muc: {
        nen: tatCa.filter(function (r) { return r.lyDo.length; }),
        doi: tatCa.filter(function (r) { return r.doi; }),
        ph: dong.filter(function (r) { return r.ph.length; }),
        tat: dong
      }
    };
  }

  // ---------------- mở màn ----------------
  function mo(ma, ky) {
    if (S.ma !== ma || S.ky !== ky) { S.tab = ''; S.tim = ''; S.sua = null; S.xong = null; }
    S.ma = ma; S.ky = ky;
    goc.hien('mXL');
    el('xlBao').innerHTML = '';
    el('xlTim').value = S.tim;
    return tai();
  }
  /** Nút "Xem lại" trong ô tháng của màn thẻ / ngăn bên phải: i = công ty, j = tháng. */
  function moTu(i, j) {
    var c = goc.trangThai.luoi.cong_ty[i];
    S.kho = {};
    return mo(c.ma_ct, c.ky[j].ky);
  }
  function moMacDinh() {
    var l = goc.trangThai.luoi;
    if (!l) {
      return goc.goi({ hanh_dong: 'kt_luoi', phien: goc.trangThai.phien }).then(function (kq) {
        if (kq.ok) { goc.chuanLuoi(kq); goc.trangThai.luoi = kq; return moMacDinh(); }
        goc.hien('mXL');
        goc.Chung.trangThai(el('xlDs'), 'loi', { cau: kq.loi, nut: '🔄 Thử lại', lam: moMacDinh });
      });
    }
    var thang = function (c) { return c.ky.filter(function (k) { return k.co_file || k.co_luong; }); };
    var ds = l.cong_ty.filter(function (c) { return thang(c).length; });
    if (l.cong_ty.length === 1 && ds.length) return mo(ds[0].ma_ct, thang(ds[0])[0].ky);
    S.ma = ''; S.ky = ''; S.luot++;
    goc.hien('mXL');
    xoaManHinh();
    el('xlDau').innerHTML = nutVe() + '<h2 class="c-ten-man">Xem lại</h2></div>';
    if (!ds.length) {
      goc.Chung.trangThai(el('xlDs'), 'trong', { cau: 'Chưa có công ty nào có bảng công hay phiếu lương.', nut: '◀ Việc tháng', lam: veViecThang });
      return Promise.resolve();
    }
    el('xlDs').innerHTML = '<div class="c-the"><label class="c-nhan" for="xlChonCT">Công ty</label><select class="c-o" id="xlChonCT" onchange="XemLai.doiCT()">' +
      ds.map(function (c) { return '<option value="' + h(c.ma_ct) + '">' + h(c.ten) + '</option>'; }).join('') + '</select>' +
      '<label class="c-nhan" for="xlChonKy">Tháng</label><select class="c-o" id="xlChonKy"></select>' +
      '<p><button type="button" class="c-nut" onclick="XemLai.xemChon()">Xem</button></p></div>';
    el('xlChonCT').value = ds[0].ma_ct;
    doiCT();
    return Promise.resolve();
  }
  function doiCT() {
    var c = congTy(el('xlChonCT').value);
    var ds = c ? c.ky.filter(function (k) { return k.co_file || k.co_luong; }) : [];
    el('xlChonKy').innerHTML = ds.map(function (k) { return '<option value="' + h(k.ky) + '">Tháng ' + h(goc.thangNam(k.ky)) + '</option>'; }).join('');
    el('xlChonKy').value = ds.length ? ds[0].ky : '';
  }
  function xemChon() { return mo(el('xlChonCT').value, el('xlChonKy').value); }

  /** Khung danh sách sắp được vẽ lại bằng tay: tắt hẹn giờ "Đang lấy số, chờ chút" của khung xám trước đó. */
  function thoiCho() {
    var k = el('xlDs');
    goc.Chung.trangThai(k, 'trong');
    if (k.removeAttribute) k.removeAttribute('aria-live');
  }
  /** ↩ Hoàn tác lần gửi vừa rồi của đúng công ty, đúng tháng đang xem (gui-luong.js quyết có còn hay không). */
  function veHoanTac() {
    var o = el('xlHoanTac');
    if (o) o.innerHTML = goc.GuiLuong && S.ma ? goc.GuiLuong.htmlHoanTac(S.ma, S.ky) : '';
  }
  function xoaManHinh() {
    thoiCho();
    veHoanTac();
    ['xlDau', 'xlTom', 'xlTab', 'xlDs', 'xlGhi'].forEach(function (id) { el(id).innerHTML = ''; });
    el('xlTimO').classList.add('an');
  }
  function veViecThang() {
    if (goc.ViecThang) goc.ViecThang.hienViec();
    else if (goc.trangThai.luoi) goc.hien('mLuoi'); else goc.taiLuoi();
  }
  function nutVe() { return '<div class="c-dau-man"><button type="button" class="c-nut chu" onclick="XemLai.veViecThang()">◀ Việc tháng</button>'; }

  function tai() {
    var luot = ++S.luot, ma = S.ma, ky = S.ky, kh = khoaKy(ma, ky), truocKy = thangTruocCua(ky);
    S.khoa = kh;
    var cungCho = S.xong && S.xong.ma === ma && S.xong.ky === ky;
    if (!cungCho) {
      S.xong = null;
      xoaManHinh();
      el('xlDau').innerHTML = nutVe() + '<h2 class="c-ten-man">' + h(tenCT()) + ' · ' + h(tenThang()) + '</h2></div>';
      goc.Chung.trangThai(el('xlDs'), 'tai');
    }
    return Promise.all([layThang(ma, ky), truocKy ? layThang(ma, truocKy) : Promise.resolve(undefined), layThacMac(ma, ky)]).then(function (x) {
      if (luot !== S.luot) return;                                   // đã sang công ty / tháng khác, hoặc đã đăng xuất
      var cur = x[0], prev = x[1], ph = x[2];
      if (!cur || !cur.ok) {
        S.xong = null;
        xoaManHinh();
        el('xlDau').innerHTML = nutVe() + '<h2 class="c-ten-man">' + h(tenCT()) + ' · ' + h(tenThang()) + '</h2></div>';
        goc.Chung.trangThai(el('xlDs'), 'loi', { cau: 'Chưa lấy được số. ' + (cur && cur.loi || ''), nut: '🔄 Thử lại', lam: tai });
        return;
      }
      if (prev !== undefined && !(prev && prev.ok)) prev = null;
      S.xong = { ma: ma, ky: ky, cur: cur, prev: prev === undefined ? { nguoi: [] } : prev, ph: ph };
      ve();
    });
  }

  // ---------------- vẽ ----------------
  function ve() {
    var x = S.xong;
    if (!x) return;
    veHoanTac();
    var m = x.m = tinh(x.cur, x.prev, x.ph), k = oKyCua(S.ma, S.ky);
    var nut = '';
    if (goc.LichSuGui) nut += '<button type="button" class="c-nut phu" onclick="XemLai.lichSu()">Lịch sử gửi</button>';
    if (goc.kieuLuoi() && m.tien && !laTuan(S.ky) && goc.KieuLuoi.xemLuong) nut += '<button type="button" class="c-nut phu" onclick="XemLai.bangDu()">Bảng đủ cột</button>';
    el('xlDau').innerHTML = nutVe() + '<h2 class="c-ten-man">' + h(tenCT()) + ' · ' + h(tenThang()) + '</h2>' + nut + '</div>';

    if (!x.cur.nguoi.length) {
      xoaManHinh();
      el('xlDau').innerHTML = nutVe() + '<h2 class="c-ten-man">' + h(tenCT()) + ' · ' + h(tenThang()) + '</h2>' + nut + '</div>';
      goc.Chung.trangThai(el('xlDs'), 'trong', { cau: 'Tháng này chưa có bảng công hay phiếu lương.', nut: '◀ Việc tháng', lam: veViecThang });
      return;
    }
    el('xlTom').innerHTML = '<p class="xlai-tom">' + m.dong.length + ' người · ' + (m.tien ? dong(m.tong.thuc) : soGio(m.tong.gio) + ' giờ') + cauGui(k, m.tien) + '</p>' +
      m.canh.map(function (c) { return '<p class="xlai-canh">⚠ ' + h(typeof c === 'string' ? c : c.loi) + '</p>'; }).join('') +
      (!m.tien && goc.theoCT(congTy(S.ma), function () { return goc.coCV('ke_toan', 'quan_tri', 'xem_luong'); }) && !(k && k._ct) ? '<p class="xlai-phu">Tháng này chưa có phiếu lương nên chỉ xem được giờ.</p>' : '');

    if (!S.tab || !m.muc[S.tab] || (S.tab !== 'tat' && !m.muc[S.tab].length))
      S.tab = TAB.filter(function (t) { return m.muc[t[0]].length; }).map(function (t) { return t[0]; })[0] || 'tat';
    el('xlTab').innerHTML = TAB.filter(function (t) {
      if (t[0] === 'doi' && !m.coDoi) return false;
      if (t[0] === 'ph' && !m.coPH) return false;
      return t[0] === 'tat' || m.muc[t[0]].length;
    }).map(function (t) {
      return '<button type="button" aria-pressed="' + (S.tab === t[0]) + '" onclick="XemLai.chonTab(\'' + t[0] + '\')">' + t[1] + ' <b>' + m.muc[t[0]].length + '</b></button>';
    }).join('');
    el('xlTimO').classList.remove('an');
    veDs();
    el('xlGhi').innerHTML = (m.loiTruoc ? '<p class="xlai-canh">⚠ Chưa lấy được tháng trước nên chưa so được. <button type="button" class="c-nut phu" onclick="XemLai.lamMoi()">🔄 Thử lại</button></p>'
      : !m.coTruoc && !laTuan(S.ky) ? '<p class="xlai-phu">Không có số tháng trước để so.</p>' : '') +
      (m.lac ? '<p class="xlai-phu">Có ' + m.lac + ' phiếu thắc mắc không khớp tên ai trong bảng. Xem ở Phản hồi công nhân.</p>' : '');
  }
  /** "· Đã gửi 22:45" (khác ngày hôm nay thì thêm ngày). */
  function cauGui(k, tien) {
    if (!k) return '';
    var luc = [k.cb_cong_luc, tien ? k.cb_luong_luc : ''].filter(Boolean).map(String).sort().pop() || k.cb_luong_luc;   // lần gửi mới nhất
    if (!luc) return ' · Chưa gửi';
    var d = new Date(), hai = function (n) { return (n < 10 ? '0' : '') + n; };
    var nay = d.getFullYear() + '-' + hai(d.getMonth() + 1) + '-' + hai(d.getDate());
    return ' · Đã gửi ' + h(String(luc).indexOf(nay) === 0 ? String(luc).substring(11, 16) : goc.lucNgan(luc));
  }
  function chuChenh(r, tien) {
    if (r.moiVao) return 'Mới';
    if (r.chenh === null) return '—';
    if (!r.chenh) return 'như cũ';
    return (r.chenh > 0 ? '+' : '−') + (tien ? soTien(Math.abs(r.chenh)) : soGio(Math.abs(r.chenh)));
  }
  function chuChenhDai(r, tien) {
    if (r.moiVao) return 'Mới, tháng trước không có';
    if (r.chenh === null) return '';
    if (!r.chenh) return 'bằng tháng trước';
    return (r.chenh > 0 ? 'nhiều hơn' : 'ít hơn') + ' tháng trước ' + (tien ? dong(Math.abs(r.chenh)) : soGio(Math.abs(r.chenh)) + ' giờ');
  }
  function lyDoCua(r, tab) {
    var ds = tab === 'doi' ? [r.doi].concat(r.lyDo) : r.lyDo.slice();
    if (r.ph.length) ds.push('Đang thắc mắc' + (cauHoi(r.ph[0]) ? ': "' + cauHoi(r.ph[0]) + '"' : '.'));
    return ds.join(' ');
  }
  function cauHoi(v) {
    var t = (v.tin || [])[0], s = String(t && t.nd || '');
    return s.length > 90 ? s.substring(0, 88) + '…' : s;
  }
  function dongLoc() {
    var m = S.xong.m, q = goc.DocFileLuong.chuanTenTra(S.tim).replace(/ /g, '');
    var khop = function (r) { return !q || goc.DocFileLuong.chuanTenTra(r.ten).replace(/ /g, '').indexOf(q) >= 0; };
    return { ds: m.muc[S.tab].filter(khop), ngoai: q && S.tab !== 'tat' ? m.muc.tat.filter(khop).length : 0 };
  }
  function veDs() {
    if (!S.xong || !S.xong.m) return;
    var m = S.xong.m, loc = dongLoc(), tien = m.tien, khung = el('xlDs');
    if (!loc.ds.length) {
      goc.Chung.trangThai(khung, 'trong', loc.ngoai
        ? { cau: 'Không thấy tên này ở mục đang xem.', nut: 'Tìm trong Tất cả', lam: function () { chonTab('tat'); } }
        : { cau: 'Không có ai tên như vậy.', nut: 'Xoá ô tìm', lam: function () { S.tim = ''; el('xlTim').value = ''; veDs(); } });
      return;
    }
    var goi = function (r) { return 'XemLai.moNguoi(' + (r.vang ? -1 - m.vang.indexOf(r) : r.i) + ')'; };
    var ten = function (r) { return (r.lyDo.length || r.ph.length ? '⚠ ' : '') + h(r.ten); };
    var so = function (v) { return '<td class="c-so">' + (v === undefined || v === null || v === '' ? '—' : soTien(v)) + '</td>'; };

    var bang = '<div class="c-bang-hop xlai-may"><table class="c-bang xlai-bang"><thead><tr><th>Họ tên</th><th class="c-so">Giờ</th>' +
      (tien ? '<th class="c-so">Lương</th><th class="c-so">Phụ cấp</th><th class="c-so">Trừ</th><th class="c-so">Thực lĩnh</th>' : '') +
      '<th class="c-so">' + (tien ? 'So tháng trước' : 'So giờ tháng trước') + '</th></tr></thead>' +
      loc.ds.map(function (r) {
        var ly = lyDoCua(r, S.tab), cot = tien ? 7 : 3;
        return '<tbody class="xlai-nguoi" onclick="' + goi(r) + '"><tr><td><button type="button" class="xlai-ten">' + ten(r) + '</button></td>' +
          (r.vang ? '<td class="c-so">—</td>' + (tien ? '<td class="c-so">—</td><td class="c-so">—</td><td class="c-so">—</td><td class="c-so">—</td>' : '') + '<td class="c-so">không có</td>'
            : '<td class="c-so">' + soGio(r.gio) + '</td>' + (tien ? so(r.luong) + so(r.pc) + so(r.tru) + so(r.thuc) : '') + '<td class="c-so">' + chuChenh(r, tien) + '</td>') +
          '</tr>' + (ly ? '<tr class="xlai-ly"><td colspan="' + cot + '">' + h(ly) + '</td></tr>' : '') + '</tbody>';
      }).join('') +
      (S.tab === 'tat' && !S.tim ? '<tfoot><tr><td><b>Cộng ' + m.dong.length + ' người</b></td><td class="c-so"><b>' + soGio(m.tong.gio) + '</b></td>' +
        (tien ? '<td class="c-so"><b>' + soTien(m.tong.luong) + '</b></td><td class="c-so"><b>' + soTien(m.tong.pc) + '</b></td><td class="c-so"><b>' +
          soTien(m.tong.tru) + '</b></td><td class="c-so"><b>' + soTien(m.tong.thuc) + '</b></td>' : '') + '<td></td></tr></tfoot>' : '') +
      '</table></div>';

    var the = '<div class="xlai-dt">' + loc.ds.map(function (r) {
      var ly = lyDoCua(r, S.tab), phu = r.vang ? '' : [soGio(r.gio) + ' giờ', chuChenhDai(r, tien)].filter(Boolean).join(' · ');
      return '<button type="button" class="xlai-the" onclick="' + goi(r) + '"><span class="xlai-hang"><b>' + ten(r) + '</b>' +
        (tien && !r.vang && r.thuc != null ? '<b class="xlai-so">' + dong(r.thuc) + '</b>' : '') + '</span>' +
        (phu ? '<span class="xlai-phu">' + h(phu) + '</span>' : '') + (ly ? '<span class="xlai-ly-chu">' + h(ly) + '</span>' : '') + '</button>';
    }).join('') + '</div>';
    thoiCho();
    khung.innerHTML = bang + the;
  }
  function chonTab(t) { S.tab = t; ve(); }
  function timTen(v) { S.tim = v; veDs(); }

  // ---------------- một người ----------------
  /** Sửa giờ được không — cùng điều kiện choSuaGio() của kieu-luoi.js. Trả 'duoc' | 'chot' | ''. */
  function choSua() { return goc.theoCT(congTy(S.ma), choSuaO); }
  function choSuaO() {
    var k = oKyCua(S.ma, S.ky);
    if (laTuan(S.ky) || !(goc.lamPhan('cong') || goc.lamPhan('luong')) || !k || !k.co_file) return '';
    if (daChot(k)) return 'chot';
    return S.xong && S.xong.cur.phien_ban === k.phien_ban ? 'duoc' : '';
  }
  /** Máy chủ không nhận bảng công có người thiếu ngày vào: nói trước, đừng để gõ xong mới bị từ chối. */
  function thieuNgayVao() { return S.xong.cur.nguoi.filter(function (n) { return !n.ngay_vao; }).length; }
  /** Chọn file đã sửa được không (đúng điều kiện nút 📤 Tải file tháng trong ô tháng). */
  function choTaiFile() { return goc.theoCT(congTy(S.ma), choTaiFileO); }
  function choTaiFileO() {
    var k = oKyCua(S.ma, S.ky);
    return !laTuan(S.ky) && !!k && !daChot(k) && (goc.lamPhan('cong') || goc.lamPhanK(k, 'luong'));
  }
  function moNguoi(i) {
    var x = S.xong;
    if (!x || !x.m) return null;
    var r = i < 0 ? x.m.vang[-1 - i] : x.m.dong[i];
    if (!r) return null;
    var than = '<div class="xlai-nguoi-mo">', ly = r.lyDo.concat(r.doi ? [r.doi] : []);
    if (r.vang) {
      than += ly.map(function (c) { return '<p class="xlai-canh">⚠ ' + h(c) + '</p>'; }).join('') +
        '<p>Tháng trước: ' + soGio(gioCua(r.p)) + ' giờ' + (r.p.luong && x.m.tien ? ', thực lĩnh ' + dong(r.p.luong.thuc_linh) : '') + '.</p>' +
        '<p>Người này có đi làm tháng này thì thêm vào file rồi gửi lại.</p>';
    } else {
      var n = r.n, sua = choSua(), thieu = sua === 'duoc' ? thieuNgayVao() : 0;
      than += (n.luong ? '<p class="xlai-to">' + dong(n.luong.thuc_linh) + '</p>' : '<p class="xlai-to">' + soGio(r.gio) + ' giờ</p>') +
        '<p class="xlai-phu">' + (n.luong ? soGio(r.gio) + ' giờ · ' : '') + soGio(congCua(n)) + ' công' +
        (x.m.coTruoc ? ' · ' + h(chuChenhDai(r, x.m.tien)) : '') + '</p>' +
        ly.map(function (c) { return '<p class="xlai-canh">⚠ ' + h(c) + '</p>'; }).join('') +
        (n.ky_nhan === 'KTT' ? '<p class="xlai-canh">⚠ Người này có chữ KTT: trang công nhân không hiện bảng công và phiếu lương.</p>' : '') +
        r.ph.map(function (v) {
          return '<div class="xlai-hoi"><p><b>Đang thắc mắc</b>' + (cauHoi(v) ? ': "' + h(cauHoi(v)) + '"' : '') + '</p>' +
            '<button type="button" class="c-nut" data-c="tl:' + h(v.ma) + '">Trả lời</button></div>';
        }).join('') +
        (thieu ? '<p>Có ' + thieu + ' người chưa có ngày vào nên chưa sửa giờ ở đây được. Điền ngày vào trong file rồi chọn file đã sửa.</p>'
          : sua === 'chot' ? '<p>' + CAU_CHOT + '</p>' : '');
    }
    var nut = (!r.vang && sua === 'duoc' && !thieu ? '<button type="button" class="c-nut phu" data-c="sua">Sửa giờ</button>' : '') +
      (choTaiFile() ? '<button type="button" class="c-nut phu" data-c="file">Chọn file đã sửa</button>' : '');
    if (nut) than += '<div class="xlai-nut">' + nut + '</div>';
    if (!r.vang) {
      if (r.n.luong) than += goc.VePhieu.phieuLuong(r.n, { cong_ty: tenCT(), ky: S.ky });
      if (r.n.cong) than += '<details class="c-cach-lam"><summary>Giờ từng ngày</summary>' + goc.VePhieu.bangCong(r.n) + '</details>';
    }
    than += '</div>';
    var t = goc.Chung.tam({ tieu: r.ten, than: than, thoi: 'Đóng', bam: function (ma) {
      t.dong(false);
      if (ma === 'sua') moSua(r.i);
      else if (ma === 'file') chonFile();
      else if (ma.indexOf('tl:') === 0) traLoi(r.ten);
    } });
    S.tam = t;
    return t;
  }
  function chonFile() {
    var l = goc.trangThai.luoi.cong_ty, i = 0;
    while (i < l.length && l[i].ma_ct !== S.ma) i++;
    var j = l[i].ky.map(function (k) { return k.ky; }).indexOf(S.ky);
    goc.moTai(i, j, 'tu_nhan');
  }
  function traLoi(ten) {
    var ph = goc.ph;
    ph.loc = 'can'; ph.mo = S.ma; ph.ct = S.ma; ph.tim = ten; ph.hm = '';   // màn Phản hồi: chỉ công ty này, lọc đúng tên
    el('timPH').value = ten;
    if (goc.kieuLuoi()) goc.KieuLuoi.locPH(S.ma, ten); else goc.moPH();
  }

  // ---------------- sửa giờ ----------------
  function cuO(n, a, j) {
    var ca = n.cong.ca[a], v = j < 0 ? ca.tong : ca.gio[j];
    return v === null || v === undefined || v === 0 ? '' : String(v);
  }
  function docO(s) {
    var t = String(s).trim().replace(',', '.');
    if (t === '') return { v: '' };
    if (!/^\d+(\.\d{1,2})?$/.test(t)) return { loi: true };
    return { v: Number(t) };
  }
  /** Các ô đã đổi khác số đang có → { sua: [{i, ma, ngay, moi}], loi: ['a_j'] }. i = chỗ của người trong danh sách kt_doc_thang gửi về. */
  function dsSua() {
    var st = S.sua, n = S.xong.cur.nguoi[st.i], sua = [], loi = [];
    Object.keys(st.gt).forEach(function (kh) {
      var p = kh.split('_'), a = Number(p[0]), j = Number(p[1]), cu = cuO(n, a, j), go = st.gt[kh];
      if (String(go).trim() === cu.replace('.', ',') || String(go).trim() === cu) return;
      var d = docO(go);
      if (d.loi || (j >= 0 && d.v !== '' && d.v > 24)) { loi.push(kh); return; }
      var moiGt = d.v === 0 ? '' : d.v;
      if (String(moiGt) === cu) return;
      sua.push({ i: st.i, ma: n.cong.ca[a].ma, ngay: j < 0 ? '' : n.cong.ngay[j], moi: d.v });
    });
    return { sua: sua, loi: loi };
  }
  function cauLoiO(n, j) {
    return j < 0 ? 'Tổng cả tháng: gõ số giờ từ 0 trở lên, hoặc để trống.' : 'Ngày ' + goc.ngayNgan(n.cong.ngay[j]) + ': gõ số từ 0 đến 24, hoặc để trống.';
  }
  function chuNutGui(so) { return so ? '📤 Gửi ' + so + ' ô đã sửa' : '📤 Gửi ô đã sửa'; }
  function capNhatSua() {
    if (!S.sua || !S.xong) return;
    var n = S.xong.cur.nguoi[S.sua.i], d = dsSua(), loiNhom = {};
    d.loi.forEach(function (kh) { loiNhom[Number(kh.split('_')[1])] = kh; });
    S.sua.nhom.forEach(function (j) {
      var o = el('xle_' + (j < 0 ? 't' : j));
      if (o) o.textContent = loiNhom[j] !== undefined ? cauLoiO(n, j) : '';
    });
    Object.keys(S.sua.gt).forEach(function (kh) {
      var o = el('xlo_' + kh);
      if (o && o.setAttribute) o.setAttribute('aria-invalid', d.loi.indexOf(kh) >= 0 ? 'true' : 'false');
    });
    var khung = S.tam && S.tam.khung, nut = khung && khung.querySelector && khung.querySelector('.hop-dong');
    if (nut) nut.textContent = chuNutGui(d.sua.length);
    var tong = el('xlSuaLoi');
    if (tong && !d.loi.length) tong.textContent = '';
  }
  function goO(kh, v) {
    if (!S.sua) return;
    S.sua.gt[kh] = v;
    capNhatSua();
  }
  function moSua(i) {
    var n = S.xong.cur.nguoi[i];
    if (!n || !n.cong || choSua() !== 'duoc' || thieuNgayVao()) return;
    if (!S.sua || S.sua.i !== i) S.sua = { i: i, gt: {}, nhom: [] };
    var c = n.cong, tungNgay = c.co_chi_tiet !== false && (c.ngay || []).length;
    var nhom = tungNgay ? c.ngay.map(function (d, j) { return d ? j : null; }).filter(function (j) { return j !== null; }) : [-1];
    S.sua.nhom = nhom;
    var o = function (a, j) {
      var kh = a + '_' + j, v = S.sua.gt[kh] !== undefined ? S.sua.gt[kh] : cuO(n, a, j).replace('.', ',');
      return '<label class="xlai-o">' + h(c.ca[a].ten || c.ca[a].ma) + '<input class="c-o" type="text" inputmode="decimal" autocomplete="off" id="xlo_' + kh + '" value="' + h(v) +
        '" oninput="XemLai.goO(\'' + kh + '\', this.value)"></label>';
    };
    var than = (n.luong ? '<p class="xlai-canh">⚠ ' + CAU_CHUA_DOI_TIEN + '</p>' : '') +
      '<p class="xlai-phu">Gõ số giờ. Để trống là không làm.</p>' +
      nhom.map(function (j) {
        return '<div class="xlai-ngay"><b>' + (j < 0 ? 'Cả tháng' : 'Ngày ' + h(goc.ngayNgan(c.ngay[j]))) + '</b><div class="xlai-cac-o">' +
          c.ca.map(function (x, a) { return o(a, j); }).join('') + '</div><span class="c-loi-o" id="xle_' + (j < 0 ? 't' : j) + '"></span></div>';
      }).join('') + '<p class="c-loi-o" id="xlSuaLoi" role="alert"></p>';
    var t = goc.Chung.tam({ tieu: 'Sửa giờ · ' + n.ten_hien, than: than, thoi: 'Đóng', lam: chuNutGui(dsSua().sua.length), kiem: kiemSua });
    S.tam = t;
    capNhatSua();
    var luot = S.luot;
    t.xong.then(function (co) {
      if (luot !== S.luot || !S.sua || S.tam !== t) return;
      if (co) { guiSua(); return; }
      var d = dsSua(), so = d.sua.length + d.loi.length;
      if (!so) { S.sua = null; return; }
      goc.Chung.hoi({ tieu: 'Bỏ ' + so + ' ô vừa sửa?', lam: 'Bỏ ô đã sửa', thoi: 'Sửa tiếp', nguy: true }).then(function (bo) {
        if (luot !== S.luot || !S.sua) return;
        if (bo) S.sua = null; else moSua(S.sua.i);
      });
    });
  }
  /** Bấm 📤: còn ô sai hay chưa đổi ô nào thì giữ tờ sửa lại và chỉ chỗ. */
  function kiemSua() {
    var d = dsSua(), tong = el('xlSuaLoi');
    if (d.loi.length) {
      capNhatSua();
      tong.textContent = 'Còn ' + d.loi.length + ' ô gõ sai (chữ đỏ ở trên). Sửa xong rồi bấm gửi lại.';
      var o = el('xlo_' + d.loi[0]);
      if (o && o.scrollIntoView) { o.scrollIntoView({ block: 'center' }); o.focus(); }
      return false;
    }
    if (!d.sua.length) { tong.textContent = 'Chưa đổi ô nào. Sửa số giờ rồi bấm gửi, hoặc bấm Đóng.'; return false; }
    return true;
  }
  /** Giao cho đúng đường gửi sẵn có của trang: hộp hỏi Gửi lên → máy chủ. */
  function guiSua() {
    var d = dsSua();
    if (!S.sua || d.loi.length || !d.sua.length) return;
    var l = goc.trangThai.luoi.cong_ty, i = 0;
    while (i < l.length && l[i].ma_ct !== S.ma) i++;
    var j = l[i].ky.map(function (k) { return k.ky; }).indexOf(S.ky);
    el('xlBao').innerHTML = '';
    goc.guiSuaGio(i, j, S.xong.cur.nguoi, d.sua);
    goc.trangThai.dangTai.tu_xem_lai = true;
  }
  /** Bấm "Thôi" ở hộp hỏi Gửi lên: mở lại tờ sửa, số đã gõ còn nguyên. */
  function chuaGui() { if (S.sua && S.xong) moSua(S.sua.i); }

  // ---------------- sau khi gửi ----------------
  /** Mọi lần gửi thành công (kể cả từ màn tải file): giữ bản cũ để mục "Vừa đổi", bỏ số đã lấy. */
  function daGui(dt, chup) {
    var ky = dt.laKyNgan ? dt.kyGui : dt.ky, kh = dt.ma_ct + '|' + ky;
    var cu = chup && chup.old && chup.old.nguoi;
    if (!cu) Object.keys(S.kho).forEach(function (k) { if (k.indexOf(kh + '|') === 0) cu = S.kho[k].nguoi; });
    if (cu && cu.length) S.banTruoc[kh] = cu;
    S.kho = {};
    if (dt.ma_ct === S.ma && ky === S.ky) { S.sua = null; S.tab = ''; }
  }
  /** Sửa giờ gửi xong: quay về đúng màn này, câu "đã gửi" ở trên, số lấy lại. */
  function sauGui(dt, bao) {
    goc.hien('mXL');
    el('xlBao').innerHTML = bao;
    return tai();
  }
  function lamMoi() { S.kho = {}; el('xlBao').innerHTML = ''; return tai(); }
  /** Danh sách công ty vừa tải lại: đang mở màn này thì lấy số mới nếu tháng đã đổi bản. */
  function luoiMoi() {
    if (!dangXemManNay() || !S.ma) return;
    var ngan = goc.document.getElementById('klNgan');
    if (ngan) ngan.hidden = true;
    if (khoaKy(S.ma, S.ky) !== S.khoa) tai(); else if (S.xong) ve();
  }
  function lichSu() { goc.LichSuGui.mo({ ma_ct: S.ma, ten: tenCT(), ky: S.ky }); }
  function bangDu() { goc.KieuLuoi.xemLuong(S.ma, S.ky); }

  function xoa() {
    var t = S.tam, banTam = S.luot + 1;
    S = moi();
    S.luot = banTam;
    if (t && t.dong) t.dong(false);
    xoaManHinh();
    el('xlBao').innerHTML = ''; el('xlTim').value = '';
  }

  goc.XemLai = {
    mo: mo, moTu: moTu, moMacDinh: moMacDinh, doiCT: doiCT, xemChon: xemChon, veViecThang: veViecThang,
    chonTab: chonTab, timTen: timTen, moNguoi: moNguoi, moSua: moSua, goO: goO, guiSua: guiSua, chuaGui: chuaGui,
    daGui: daGui, sauGui: sauGui, lamMoi: lamMoi, luoiMoi: luoiMoi, lichSu: lichSu, bangDu: bangDu, xoa: xoa, veHoanTac: veHoanTac,
    _state: function () { return S; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
