(function (g) {
  'use strict';

  /* Bộ dùng chung cho mọi trang: hộp hỏi, tấm trượt, biên lai, dòng báo, lỗi ô, trạng thái.
     Không gọi mạng, không cất gì vào máy, không đụng trang khi vừa nạp. */

  var dem = 0;
  var xep = [];
  var daGanPhim = false;
  var baoHien = null;

  function coDoc() {
    return typeof document !== 'undefined' ? document : null;
  }

  function thoat(s) {
    if (s === null || s === undefined) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function maId(tiep) {
    dem += 1;
    return 'c-' + tiep + '-' + dem;
  }

  function themThuocTinh(el, ten, gt) {
    if (el && typeof el.setAttribute === 'function') {
      try { el.setAttribute(ten, gt); } catch (e) {}
    }
  }

  function boThuocTinh(el, ten) {
    if (el && typeof el.removeAttribute === 'function') {
      try { el.removeAttribute(ten); } catch (e) {}
    }
  }

  function coLop(el, lop) {
    if (!el) return;
    if (el.classList && typeof el.classList.add === 'function') {
      try { el.classList.add(lop); return; } catch (e) {}
    }
    if (typeof el.className === 'string') {
      var ds = el.className ? el.className.split(/\s+/) : [];
      if (ds.indexOf(lop) < 0) ds.push(lop);
      el.className = ds.join(' ');
    }
  }

  function boLop(el, lop) {
    if (!el) return;
    if (el.classList && typeof el.classList.remove === 'function') {
      try { el.classList.remove(lop); return; } catch (e) {}
    }
    if (typeof el.className === 'string') {
      var ds = el.className ? el.className.split(/\s+/) : [];
      var con = [];
      for (var i = 0; i < ds.length; i++) if (ds[i] !== lop) con.push(ds[i]);
      el.className = con.join(' ');
    }
  }

  function datLop(el, lop, co) {
    if (co) coLop(el, lop); else boLop(el, lop);
  }

  function capNhatKhoa() {
    var d = coDoc();
    if (!d || !d.body) return;
    datLop(d.body, 'c-khoa-cuon', xep.length > 0);
  }

  function xuLyPhim(e) {
    if (!e || !xep.length) return;
    var top = xep[xep.length - 1];
    var k = e.key || e.keyCode;
    if (k === 'Escape' || k === 'Esc' || k === 27) {
      if (top.esc !== false) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        try { top.dongLop(); } catch (er) {}
      }
      return;
    }
    if (k === 'Tab' || k === 9) {
      vongTab(e, top.lop);
      return;
    }
    if (k === 'Enter' || k === 13) {
      var t = e.target;
      if (t && t.tagName && String(t.tagName).toLowerCase() === 'input') {
        var loai = t.type ? String(t.type).toLowerCase() : 'text';
        if (loai !== 'checkbox' && loai !== 'radio' && loai !== 'button' && loai !== 'submit') {
          if (typeof e.preventDefault === 'function') e.preventDefault();
        }
      }
    }
  }

  function ganPhim() {
    if (daGanPhim) return;
    var d = coDoc();
    if (!d || typeof d.addEventListener !== 'function') return;
    d.addEventListener('keydown', xuLyPhim);
    daGanPhim = true;
  }

  function vongTab(e, lop) {
    if (!lop || typeof lop.querySelectorAll !== 'function') return;
    var ds = lop.querySelectorAll('button, input, select, textarea, a[href], [tabindex]');
    var loc = [];
    for (var i = 0; i < ds.length; i++) {
      var el = ds[i];
      if (!el) continue;
      if (el.disabled) continue;
      if (el.getAttribute && el.getAttribute('type') === 'hidden') continue;
      if (el.getAttribute && el.getAttribute('tabindex') === '-1') continue;
      loc.push(el);
    }
    if (!loc.length) {
      if (typeof e.preventDefault === 'function') e.preventDefault();
      return;
    }
    var d = coDoc();
    var hien = d && d.activeElement;
    var dau = loc[0];
    var cuoi = loc[loc.length - 1];
    if (e.shiftKey) {
      if (hien === dau || !hien || loc.indexOf(hien) < 0) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        if (cuoi && typeof cuoi.focus === 'function') { try { cuoi.focus(); } catch (er) {} }
      }
    } else {
      if (hien === cuoi || !hien || loc.indexOf(hien) < 0) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        if (dau && typeof dau.focus === 'function') { try { dau.focus(); } catch (er) {} }
      }
    }
  }

  function datTieuDiem(lopX) {
    var lop = lopX && lopX.lop;
    if (!lop || typeof lop.querySelector !== 'function') return;
    var o = null;
    try { o = lop.querySelector('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]), select, textarea'); } catch (e) { o = null; }
    if (!o) {
      if (lopX.nguy) {
        try { o = lop.querySelector('.hop-thoi'); } catch (e) { o = null; }
      }
      if (!o) {
        try { o = lop.querySelector('[tabindex="-1"]'); } catch (e) { o = null; }
      }
    }
    if (o && typeof o.focus === 'function') {
      try { o.focus(); } catch (er) {}
    }
  }

  function moLop(lop, tuyChon) {
    var d = coDoc();
    if (!d || !d.body) return null;
    var truoc = d.activeElement || null;
    var lopX = {
      lop: lop,
      dongLop: tuyChon.dong,
      esc: tuyChon.esc !== false,
      nguy: !!tuyChon.nguy,
      truoc: truoc
    };
    xep.push(lopX);
    try { d.body.appendChild(lop); } catch (e) {}
    capNhatKhoa();
    ganPhim();
    datTieuDiem(lopX);
    return lopX;
  }

  function goLop(lopX) {
    if (!lopX) return;
    var i = xep.indexOf(lopX);
    if (i >= 0) xep.splice(i, 1);
    var d = coDoc();
    if (d && lopX.lop) {
      var el = lopX.lop;
      if (el.parentNode && typeof el.parentNode.removeChild === 'function') {
        try { el.parentNode.removeChild(el); } catch (e) {}
      } else if (d.body && typeof d.body.removeChild === 'function') {
        try { d.body.removeChild(el); } catch (e) {}
      }
    }
    capNhatKhoa();
    if (lopX.truoc && typeof lopX.truoc.focus === 'function') {
      try { lopX.truoc.focus(); } catch (e) {}
    }
  }

  function docTL(t) {
    if (!t || typeof t.closest !== 'function') return null;
    var el = null;
    try { el = t.closest('[data-tl]'); } catch (e) { el = null; }
    if (el && typeof el.getAttribute === 'function') {
      var v = el.getAttribute('data-tl');
      if (v) return v;
    }
    var a = null;
    try { a = t.closest('.hop-dong'); } catch (e) { a = null; }
    if (a) return 'co';
    var b = null;
    try { b = t.closest('.hop-thoi'); } catch (e) { b = null; }
    if (b) return 'khong';
    return null;
  }

  function htmlBang(bang) {
    var coTruoc = false;
    var i;
    for (i = 0; i < bang.length; i++) {
      if (bang[i] && bang[i].truoc !== undefined && bang[i].truoc !== null) { coTruoc = true; break; }
    }
    var h = '<div class="c-bang-hop"><table class="c-bang c-hop-bang"><thead><tr><th>Mục</th>' +
      (coTruoc ? '<th class="c-so">Trước</th>' : '') + '<th class="c-so">Sau</th></tr></thead><tbody>';
    for (i = 0; i < bang.length; i++) {
      var r = bang[i] || {};
      var du = i >= 5;
      h += '<tr' + (du ? ' class="c-bang-du c-an"' : '') + '><td>' + thoat(r.ten) + '</td>' +
        (coTruoc ? '<td class="c-so">' + thoat(r.truoc) + '</td>' : '') +
        '<td class="c-so">' + thoat(r.sau) + '</td></tr>';
    }
    h += '</tbody></table></div>';
    if (bang.length > 5) {
      var con = bang.length - 5;
      h += '<button type="button" class="c-bang-mo" data-mo="' + con + '" aria-expanded="false">Xem thêm ' + con + ' dòng</button>';
    }
    return h;
  }

  function htmlDS(ds) {
    if (!ds) return '';
    if (Object.prototype.toString.call(ds) === '[object Array]') ds = { muc: ds };
    var h = '<div class="c-hop-ds">';
    if (ds.cau) h += '<p class="c-hop-ds-cau">' + thoat(ds.cau) + '</p>';
    if (ds.muc && ds.muc.length) {
      h += '<ul class="c-hop-ds-muc">';
      for (var i = 0; i < ds.muc.length; i++) h += '<li>' + thoat(ds.muc[i]) + '</li>';
      h += '</ul>';
    }
    h += '</div>';
    return h;
  }

  function bamMoBang(bm, lop) {
    if (!lop || typeof lop.querySelectorAll !== 'function') return;
    var du;
    try { du = lop.querySelectorAll('.c-bang-du'); } catch (e) { return; }
    if (!du || !du.length) return;
    var dangMo = false;
    if (typeof bm.getAttribute === 'function') dangMo = bm.getAttribute('aria-expanded') === 'true';
    for (var i = 0; i < du.length; i++) datLop(du[i], 'c-an', dangMo);
    themThuocTinh(bm, 'aria-expanded', dangMo ? 'false' : 'true');
    var chu = dangMo ? ('Xem thêm ' + du.length + ' dòng') : 'Thu gọn';
    if (typeof bm.textContent === 'string' || bm.textContent === undefined) bm.textContent = chu;
    else bm.innerHTML = thoat(chu);
  }

  function hoi(tuyChon) {
    var o = tuyChon || {};
    var d = coDoc();
    if (!d || typeof d.createElement !== 'function') return Promise.resolve(false);
    return new Promise(function (tra) {
      var daTra = false;
      var daTich = !o.tich;
      var idTen = maId('ten');
      var html = '<div class="c-hop" role="dialog" aria-modal="true" aria-labelledby="' + idTen + '">';
      html += '<h2 class="c-hop-ten" id="' + idTen + '" tabindex="-1">' + thoat(o.tieu) + '</h2>';
      if (o.noi) html += '<p class="c-hop-noi">' + thoat(o.noi) + '</p>';
      if (o.bang && o.bang.length) html += htmlBang(o.bang);
      if (o.canh) html += '<p class="c-hop-canh">' + thoat(o.canh) + '</p>';
      if (o.ds) html += htmlDS(o.ds);
      if (o.tich) {
        html += '<label class="c-tich-hop"><input type="checkbox" class="c-tich"><span class="c-tich-o" aria-hidden="true"></span> <span>' + thoat(o.tich) + '</span></label>';
      }
      html += '<div class="c-hop-nut">';
      if (o.thoi !== false) html += '<button type="button" class="c-nut phu hop-thoi" data-tl="khong">' + thoat(o.thoi || 'Thôi') + '</button>';   // thoi:false = hộp chỉ để báo, một nút
      html += '<button type="button" class="c-nut hop-dong' + (o.nguy ? ' nguy' : '') + '" data-tl="co"' +
        (o.tich ? ' disabled' : '') + '>' + thoat(o.lam || 'Đồng ý') + '</button>';
      html += '</div></div>';
      var lop = d.createElement('div');
      lop.className = 'c-lop';
      lop.innerHTML = html;
      var lopX = null;
      var xong = function (kq) {
        if (daTra) return;
        daTra = true;
        goLop(lopX);
        tra(kq);
      };
      lopX = moLop(lop, { dong: function () { xong(false); }, esc: true, nguy: !!o.nguy });
      if (typeof lop.addEventListener === 'function') {
        lop.addEventListener('click', function (e) {
          if (daTra) return;
          var t = e && e.target;
          if (t === lop) { xong(false); return; }
          var tl = docTL(t);
          if (tl === 'khong') { xong(false); return; }
          if (tl === 'co') {
            if (!daTich) return;
            xong(true);
            return;
          }
          if (t && typeof t.closest === 'function') {
            var bm = null;
            try { bm = t.closest('.c-bang-mo'); } catch (er) { bm = null; }
            if (bm) bamMoBang(bm, lop);
          }
        });
        lop.addEventListener('change', function (e) {
          var t = e && e.target;
          if (!t) return;
          var loai = t.type ? String(t.type).toLowerCase() : '';
          if (loai !== 'checkbox') return;
          daTich = !!t.checked;
          var nut = null;
          if (typeof lop.querySelector === 'function') {
            try { nut = lop.querySelector('.hop-dong'); } catch (er) { nut = null; }
          }
          if (nut) {
            nut.disabled = !daTich;
            if (daTich) boThuocTinh(nut, 'disabled');
            else themThuocTinh(nut, 'disabled', 'disabled');
          }
        });
      }
    });
  }

  function hoiChon(tuyChon) {
    var o = tuyChon || {};
    var d = coDoc();
    if (!d || typeof d.createElement !== 'function') return Promise.resolve(null);
    return new Promise(function (tra) {
      var daTra = false;
      var idTen = maId('ten');
      var ds = o.ds || [];
      var html = '<div class="c-hop" role="dialog" aria-modal="true" aria-labelledby="' + idTen + '">';
      html += '<h2 class="c-hop-ten" id="' + idTen + '" tabindex="-1">' + thoat(o.tieu) + '</h2>';
      if (o.noi) html += '<p class="c-hop-noi">' + thoat(o.noi) + '</p>';
      html += '<div class="c-hop-chon-ds">';
      for (var i = 0; i < ds.length; i++) {
        var v = ds[i] || {};
        html += '<button type="button" class="c-nut ' + (v.nguy ? 'nguy' : 'phu') + ' c-hop-chon hop-chon" data-ma="' +
          thoat(v.ma) + '">' + thoat(v.chu);
        if (v.phu) html += '<span class="c-hop-chon-phu">' + thoat(v.phu) + '</span>';
        html += '</button>';
      }
      html += '</div>';
      html += '<div class="c-hop-nut"><button type="button" class="c-nut phu hop-thoi" data-tl="khong">' +
        thoat(o.thoi || 'Thôi') + '</button></div>';
      html += '</div>';
      var lop = d.createElement('div');
      lop.className = 'c-lop';
      lop.innerHTML = html;
      var lopX = null;
      var xong = function (kq) {
        if (daTra) return;
        daTra = true;
        goLop(lopX);
        tra(kq);
      };
      lopX = moLop(lop, { dong: function () { xong(null); }, esc: true, nguy: false });
      if (typeof lop.addEventListener === 'function') {
        lop.addEventListener('click', function (e) {
          if (daTra) return;
          var t = e && e.target;
          if (t === lop) { xong(null); return; }
          var tl = docTL(t);
          if (tl === 'khong' || tl === 'co') { xong(null); return; }
          if (t && typeof t.closest === 'function') {
            var chon = null;
            try { chon = t.closest('[data-ma]'); } catch (er) { chon = null; }
            if (chon && typeof chon.getAttribute === 'function') {
              xong(chon.getAttribute('data-ma'));
            }
          }
        });
      }
    });
  }

  function coOGhiDo(lop) {
    if (!lop || typeof lop.querySelectorAll !== 'function') return false;
    var ds;
    try { ds = lop.querySelectorAll('input, textarea, select'); } catch (e) { return false; }
    for (var i = 0; i < ds.length; i++) {
      var o = ds[i];
      if (!o) continue;
      var loai = o.type ? String(o.type).toLowerCase() : '';
      if (loai === 'hidden') continue;
      if (loai === 'checkbox' || loai === 'radio') {
        var banCk = o.__cBan === undefined ? false : !!o.__cBan;
        if (!!o.checked !== banCk) return true;
      } else {
        var v = o.value === null || o.value === undefined ? '' : String(o.value);
        var ban = o.__cBan === undefined ? '' : String(o.__cBan);
        if (v !== ban) return true;
      }
    }
    return false;
  }

  function tam(tuyChon) {
    var o = tuyChon || {};
    var d = coDoc();
    if (!d || typeof d.createElement !== 'function') {
      return { khung: null, dong: function () {}, xong: Promise.resolve(false) };
    }
    var traXong = null;
    var xongPromise = new Promise(function (tra) { traXong = tra; });
    var daTra = false;
    var idTen = maId('ten');
    var html = '<div class="c-tam" role="dialog" aria-modal="true" aria-labelledby="' + idTen + '">';
    html += '<div class="c-tam-dau"><h2 class="c-tam-ten" id="' + idTen + '" tabindex="-1">' + thoat(o.tieu) + '</h2></div>';
    html += '<div class="c-tam-than">' + (o.than === null || o.than === undefined ? '' : String(o.than)) + '</div>';
    html += '<div class="c-tam-nut c-hop-nut">';
    html += '<button type="button" class="c-nut phu hop-thoi" data-tl="khong">' + thoat(o.thoi || 'Thôi') + '</button>';
    if (o.lam) html += '<button type="button" class="c-nut hop-dong" data-tl="co">' + thoat(o.lam) + '</button>';
    html += '</div></div>';
    var lop = d.createElement('div');
    lop.className = 'c-lop c-lop-tam';
    lop.innerHTML = html;
    var lopX = null;
    var dong = function (kq) {
      if (daTra) return;
      daTra = true;
      goLop(lopX);
      if (traXong) { traXong(kq); traXong = null; }
    };
    lopX = moLop(lop, { dong: function () { dong(false); }, esc: true, nguy: false });
    if (typeof lop.querySelectorAll === 'function') {
      var dsO;
      try { dsO = lop.querySelectorAll('input, textarea, select'); } catch (e) { dsO = []; }
      for (var i = 0; i < dsO.length; i++) {
        var elO = dsO[i];
        if (!elO) continue;
        var loaiO = elO.type ? String(elO.type).toLowerCase() : '';
        if (loaiO === 'checkbox' || loaiO === 'radio') elO.__cBan = !!elO.checked;
        else elO.__cBan = elO.value === null || elO.value === undefined ? '' : String(elO.value);
      }
    }
    if (typeof lop.addEventListener === 'function') {
      lop.addEventListener('click', function (e) {
        if (daTra) return;
        var t = e && e.target;
        if (t === lop) {
          if (coOGhiDo(lop)) return;
          dong(false);
          return;
        }
        var tl = docTL(t);
        if (tl === 'khong') { dong(false); return; }
        if (tl === 'co') {
          if (typeof o.kiem === 'function') {
            var kq = false;
            try { kq = o.kiem(); } catch (er) { kq = false; }
            if (kq === false) return;
          }
          dong(true);
          return;
        }
        if (t && typeof t.closest === 'function') {
          var nutC = null;
          try { nutC = t.closest('[data-c]'); } catch (er) { nutC = null; }
          if (nutC && typeof o.bam === 'function') {
            var ma = null;
            if (typeof nutC.getAttribute === 'function') ma = nutC.getAttribute('data-c');
            try { o.bam(ma, nutC); } catch (er) {}
          }
        }
      });
    }
    return { khung: lop, dong: dong, xong: xongPromise };
  }

  function bienLai(tuyChon) {
    var o = tuyChon || {};
    var d = coDoc();
    if (!d || typeof d.createElement !== 'function') return { dong: function () {} };
    var idTen = maId('ten');
    var cau = o.cau === null || o.cau === undefined ? '' : String(o.cau);
    if (o.loi && cau.indexOf('❌') !== 0) cau = '❌ ' + cau;
    var html = '<div class="c-bienlai' + (o.loi ? ' loi' : '') + '" role="dialog" aria-modal="true" aria-labelledby="' + idTen + '">';
    html += '<h2 class="c-bienlai-dau" id="' + idTen + '" tabindex="-1">' + thoat(cau) + '</h2>';
    var dong = o.dong;
    if (typeof dong === 'string') dong = [dong];
    if (dong && dong.length) {
      for (var i = 0; i < dong.length; i++) {
        html += '<p class="c-bienlai-dong">' + thoat(dong[i]) + '</p>';
      }
    }
    var nuts = o.nut || [];
    html += '<div class="c-bienlai-nut c-hop-nut">';
    for (i = 0; i < nuts.length; i++) {
      var n = nuts[i] || {};
      html += '<button type="button" class="c-nut ' + (n.chinh ? '' : 'phu ') + 'c-bienlai-nut-rieng" data-bl="' + i + '">' +
        thoat(n.chu) + '</button>';
    }
    html += '<button type="button" class="c-nut phu hop-dong-bienlai" data-dong="1">Đóng</button>';
    html += '</div></div>';
    var lop = d.createElement('div');
    lop.className = 'c-lop';
    lop.innerHTML = html;
    var lopX = null;
    var daDong = false;
    var dongFn = function () {
      if (daDong) return;
      daDong = true;
      goLop(lopX);
    };
    lopX = moLop(lop, { dong: dongFn, esc: false, nguy: false });
    if (typeof lop.addEventListener === 'function') {
      lop.addEventListener('click', function (e) {
        if (daDong) return;
        var t = e && e.target;
        if (!t || typeof t.closest !== 'function') return;
        var nutDong = null;
        try { nutDong = t.closest('[data-dong]'); } catch (er) { nutDong = null; }
        if (nutDong) { dongFn(); return; }
        var nutRieng = null;
        try { nutRieng = t.closest('[data-bl]'); } catch (er) { nutRieng = null; }
        if (nutRieng && typeof nutRieng.getAttribute === 'function') {
          var i2 = Number(nutRieng.getAttribute('data-bl'));
          var n2 = nuts[i2];
          if (n2 && typeof n2.lam === 'function') {
            try { n2.lam(); } catch (er) {}
          }
        }
      });
    }
    return { dong: dongFn };
  }

  function bao(cau, tuyChon) {
    var o = tuyChon || {};
    var d = coDoc();
    if (!d || typeof d.createElement !== 'function' || !d.body) return { dong: function () {} };
    if (baoHien && typeof baoHien.an === 'function') {
      try { baoHien.an(); } catch (e) {}
    }
    var el = d.createElement('div');
    el.className = 'c-bao';
    themThuocTinh(el, 'role', 'status');
    themThuocTinh(el, 'aria-live', 'polite');
    var coHT = typeof o.hoanTac === 'function';
    el.innerHTML = '<span class="c-bao-cau">' + thoat(cau) + '</span>' +
      (coHT ? '<button type="button" class="c-nut phu c-bao-ht">↩ Hoàn tác</button>' : '');
    var hen = null;
    var giu = false;
    var choAn = false;
    var daAn = false;
    var b = { el: el, an: null };
    var xoa = function () {
      if (hen && typeof clearTimeout === 'function') {
        try { clearTimeout(hen); } catch (e) {}
      }
      hen = null;
      if (daAn) return;
      daAn = true;
      if (el.parentNode && typeof el.parentNode.removeChild === 'function') {
        try { el.parentNode.removeChild(el); } catch (e) {}
      } else if (typeof d.body.removeChild === 'function') {
        try { d.body.removeChild(el); } catch (e) {}
      }
      if (baoHien === b) baoHien = null;
    };
    b.an = xoa;
    var an = function () {
      if (daAn) return;
      if (giu) { choAn = true; return; }
      xoa();
    };
    baoHien = b;
    try { d.body.appendChild(el); } catch (e) {}
    if (typeof setTimeout === 'function') {
      hen = setTimeout(function () { hen = null; an(); }, 8000);
    }
    var batDauGiu = function () { giu = true; };
    var thoiGiu = function () { giu = false; if (choAn) an(); };
    if (typeof el.addEventListener === 'function') {
      el.addEventListener('mouseenter', batDauGiu);
      el.addEventListener('mouseleave', thoiGiu);
      el.addEventListener('pointerenter', batDauGiu);
      el.addEventListener('pointerleave', thoiGiu);
      el.addEventListener('touchstart', batDauGiu);
      el.addEventListener('touchend', thoiGiu);
      el.addEventListener('touchcancel', thoiGiu);
      el.addEventListener('click', function (e) {
        var t = e && e.target;
        var nut = null;
        if (t && typeof t.closest === 'function') {
          try { nut = t.closest('.c-bao-ht'); } catch (er) { nut = null; }
        }
        if (!nut) return;
        if (nut.__cDaBam) return;
        nut.__cDaBam = true;
        nut.disabled = true;
        themThuocTinh(nut, 'disabled', 'disabled');
        themThuocTinh(nut, 'aria-busy', 'true');
        var kq = null;
        try { kq = o.hoanTac(); } catch (er) { kq = null; }
        if (kq && typeof kq.then === 'function') {
          kq.then(xoa, xoa);
        } else {
          xoa();
        }
      });
    }
    return { dong: xoa };
  }

  function loi(o, cau) {
    if (!o) return;
    var d = coDoc();
    var coCau = cau !== null && cau !== undefined && String(cau) !== '';
    var e = null;
    var ns = o.nextElementSibling || null;
    if (ns) {
      var lopNs = '';
      if (typeof ns.className === 'string') lopNs = ns.className;
      if (lopNs.indexOf('c-loi-o') >= 0 ||
        (ns.classList && typeof ns.classList.contains === 'function' && ns.classList.contains('c-loi-o'))) {
        e = ns;
      }
    }
    if (!e && o.__cLoi) e = o.__cLoi;
    if (coCau) {
      if (!e && d && typeof d.createElement === 'function') {
        e = d.createElement('div');
        e.className = 'c-loi-o';
        if (!e.id) e.id = maId('loi-o');
        if (o.parentNode && typeof o.parentNode.insertBefore === 'function') {
          try { o.parentNode.insertBefore(e, o.nextElementSibling || null); } catch (er) {}
        } else if (o.parentNode && typeof o.parentNode.appendChild === 'function') {
          try { o.parentNode.appendChild(e); } catch (er) {}
        }
        o.__cLoi = e;
      }
      if (e) {
        if (String(e.className || '').indexOf('c-loi-o') < 0) e.className = 'c-loi-o';
        if (!e.id) e.id = maId('loi-o');
        if (typeof e.textContent === 'string' || e.textContent === undefined) e.textContent = String(cau);
        else e.innerHTML = thoat(cau);
        themThuocTinh(e, 'role', 'alert');
        themThuocTinh(o, 'aria-invalid', 'true');
        if (e.id) {
          var ds = '';
          if (typeof o.getAttribute === 'function') ds = o.getAttribute('aria-describedby') || '';
          var tokens = ds ? ds.split(/\s+/) : [];
          if (tokens.indexOf(e.id) < 0) tokens.push(e.id);
          themThuocTinh(o, 'aria-describedby', tokens.join(' ').replace(/^\s+|\s+$/g, ''));
        }
        o.__cLoi = e;
      }
    } else {
      if (e) {
        if (e.parentNode && typeof e.parentNode.removeChild === 'function') {
          try { e.parentNode.removeChild(e); } catch (er) {}
        } else if (o.parentNode && typeof o.parentNode.removeChild === 'function') {
          try { o.parentNode.removeChild(e); } catch (er) {}
        }
        if (typeof o.getAttribute === 'function') {
          var tok = (o.getAttribute('aria-describedby') || '').split(/\s+/);
          var con = [];
          for (var i = 0; i < tok.length; i++) if (tok[i] && tok[i] !== e.id) con.push(tok[i]);
          if (con.length) themThuocTinh(o, 'aria-describedby', con.join(' '));
          else boThuocTinh(o, 'aria-describedby');
        }
      } else if (o.__cLoi) {
        var e2 = o.__cLoi;
        if (e2.parentNode && typeof e2.parentNode.removeChild === 'function') {
          try { e2.parentNode.removeChild(e2); } catch (er) {}
        }
      }
      boThuocTinh(o, 'aria-invalid');
      o.__cLoi = null;
    }
  }

  function trangThai(khung, kieu, tuyChon) {
    if (!khung) return;
    var o = tuyChon || {};
    if (khung.__cHen && typeof clearTimeout === 'function') {
      try { clearTimeout(khung.__cHen); } catch (e) {}
    }
    khung.__cHen = null;
    var token = (khung.__cTT || 0) + 1;
    khung.__cTT = token;
    if (typeof o.lam === 'function') khung.__cLam = o.lam;
    else if (kieu !== 'tai') khung.__cLam = null;
    if (typeof khung.addEventListener === 'function' && !khung.__cDaNghe) {
      khung.__cDaNghe = true;
      khung.addEventListener('click', function (e) {
        var t = e && e.target;
        if (!t || typeof t.closest !== 'function') return;
        var nut = null;
        try { nut = t.closest('.c-trong-nut'); } catch (er) { nut = null; }
        if (nut && typeof khung.__cLam === 'function') {
          try { khung.__cLam(); } catch (er) {}
        }
      });
    }
    if (kieu === 'tai') {
      khung.innerHTML = '<div class="c-xuong-hop" role="status" aria-busy="true">' +
        '<div class="c-xuong"></div><div class="c-xuong"></div><div class="c-xuong"></div></div>';
      themThuocTinh(khung, 'aria-busy', 'true');
      if (typeof setTimeout === 'function') {
        khung.__cHen = setTimeout(function () {
          khung.__cHen = null;
          if (khung.__cTT !== token) return;
          var hopX = null;
          if (typeof khung.querySelector === 'function') {
            try { hopX = khung.querySelector('.c-xuong-hop'); } catch (e) { hopX = null; }
          }
          if (hopX && typeof hopX.appendChild === 'function' && typeof document !== 'undefined' && typeof document.createElement === 'function') {
            var p = document.createElement('p');
            p.className = 'c-xuong-cho';
            p.textContent = 'Đang lấy số, chờ chút';
            try { hopX.appendChild(p); return; } catch (e) {}
          }
          if (typeof khung.innerHTML === 'string') {
            khung.innerHTML += '<p class="c-xuong-cho">Đang lấy số, chờ chút</p>';
          }
        }, 3000);
      }
      return;
    }
    boThuocTinh(khung, 'aria-busy');
    var cau = o.cau === null || o.cau === undefined ? '' : String(o.cau);
    var lopKieu = 'c-trong';
    if (kieu === 'loi') lopKieu = 'c-trong c-trong-loi';
    else if (kieu === 'xong') lopKieu = 'c-trong c-trong-xong';
    var html = '<div class="' + lopKieu + '">';
    if (cau) html += '<p class="c-trong-cau">' + thoat(cau) + '</p>';
    var coNut = kieu === 'loi' ? (o.nut !== false) : !!o.nut;
    if (coNut) {
      var tenNut = o.nut;
      if (tenNut === null || tenNut === undefined || tenNut === true) {
        tenNut = kieu === 'xong' ? 'Đóng' : 'Thử lại';
      }
      html += '<button type="button" class="c-nut c-trong-nut">' + thoat(tenNut) + '</button>';
    }
    html += '</div>';
    khung.innerHTML = html;
    if (kieu === 'trong' || kieu === 'loi' || kieu === 'xong') {
      themThuocTinh(khung, 'aria-live', 'polite');
    }
  }

  function thanhDay(khung, hien) {
    var d = coDoc();
    if (!d || !d.body) return;
    if (khung) datLop(khung, 'c-an', !hien);
    datLop(d.body, 'c-co-day', !!hien);
  }

  function dang(nut, cau) {
    if (!nut) return null;
    if (nut.__cDang) return null;
    nut.__cDang = true;
    var truocHtml = null;
    var truocText = '';
    if ('innerHTML' in nut) truocHtml = nut.innerHTML;
    if ('textContent' in nut) truocText = nut.textContent;
    var truocKhoa = !!nut.disabled;
    nut.disabled = true;
    themThuocTinh(nut, 'aria-busy', 'true');
    var chu = cau === null || cau === undefined ? '' : String(cau);
    if ('textContent' in nut) nut.textContent = chu;
    else if ('innerHTML' in nut) nut.innerHTML = thoat(chu);
    var daTraVe = false;
    return function () {
      if (daTraVe) return;
      daTraVe = true;
      nut.disabled = truocKhoa;
      if (truocKhoa) themThuocTinh(nut, 'disabled', 'disabled');
      else boThuocTinh(nut, 'disabled');
      boThuocTinh(nut, 'aria-busy');
      if (truocHtml !== null && truocHtml.indexOf('<') >= 0 && 'innerHTML' in nut) {
        nut.innerHTML = truocHtml;
      } else if ('textContent' in nut) {
        nut.textContent = truocText !== '' ? truocText : (truocHtml === null ? '' : truocHtml);
      } else if (truocHtml !== null && 'innerHTML' in nut) {
        nut.innerHTML = truocHtml;
      }
      nut.__cDang = false;
    };
  }

  function tien(n) {
    if (n === null || n === undefined || n === '') return '';
    var x;
    if (typeof n === 'number') x = n;
    else {
      var s0 = String(n).replace(/\s+/g, '');
      if (s0 === '') return '';
      x = Number(s0);
    }
    if (!isFinite(x)) return '';
    var am = x < 0;
    x = Math.abs(x);
    var s = String(Math.round(x));
    s = s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (am ? '−' : '') + s + ' đ';
  }

  /* ---------- Màn 🔒 "Phần này chưa mở cho bạn" (phiếu P5, trang con dùng lại) ----------
     o = { ten, bo_phan, nguoi, sdt: quản trị để gọi, toi: tên người đang xem, luong_cu: link công–lương cũ, ve: link trang chủ }.
     Trả HTML; hai nút tự chạy (nghe một lần ở document). Không gọi máy chủ, không tự gửi gì. */
  var daGanKhoa = false;

  function bamChep(e) {
    var t = e && e.target;
    var nut = t && typeof t.closest === 'function' ? t.closest('[data-khoa-chep]') : null;
    if (!nut) return;
    var chu = nut.getAttribute('data-khoa-chep');
    var man = nut.closest('.c-khoa-man');
    var o = man && man.querySelector('.c-khoa-bao');
    var noi = function (cau) { if (o) { o.textContent = cau; boLop(o, 'c-an'); } };
    var hong = function () { noi('Chưa chép được. Giữ tay vào dòng này rồi chọn Sao chép: ' + chu); };
    try { g.navigator.clipboard.writeText(chu).then(function () { noi('Đã chép. Mở Zalo rồi dán.'); }, hong); } catch (er) { hong(); }
  }

  function manKhoa(tuyChon) {
    var o = tuyChon || {};
    var d = coDoc();
    if (!daGanKhoa && d && typeof d.addEventListener === 'function') { d.addEventListener('click', bamChep); daGanKhoa = true; }
    var sdt = String(o.sdt || '').replace(/[^\d+]/g, '');
    var loiNhan = 'Mở giúp em phần ' + (o.ten || 'này') + '.' + (o.toi ? ' ' + o.toi : '');
    return '<section class="c-the c-khoa-man">' +
      '<h2 class="c-khoa-ten"><span aria-hidden="true">🔒</span> Phần này chưa mở cho bạn</h2>' +
      (o.ten ? '<p class="c-khoa-muc">' + thoat(o.ten) + '</p>' : '') +
      (o.bo_phan ? '<p>Đây là việc của ' + thoat(o.bo_phan) + '.</p>' : '') +
      '<p>Cần dùng thì nhắn ' + (o.nguoi ? thoat(o.nguoi) + ' (quản trị)' : 'quản trị') + (sdt ? ', số ' + sdt : '') + '.</p>' +
      '<div class="c-khoa-nut">' +
      (sdt ? '<a class="c-nut goi" href="tel:' + sdt + '">📞 Gọi ' + thoat(o.nguoi || 'quản trị') + '</a>' : '') +
      '<button type="button" class="c-nut phu" data-khoa-chep="' + thoat(loiNhan) + '">Chép lời nhắn</button></div>' +
      '<p class="c-khoa-bao c-an" role="status"></p>' +
      (o.luong_cu ? '<div class="c-khoa-cu"><p>Đã có mật khẩu công–lương từ trước?</p><a class="c-nut phu" href="' + thoat(o.luong_cu) +
        '">Vào bằng mật khẩu công–lương cũ</a></div>' : '') +
      '<a class="c-nut chu" href="' + thoat(o.ve || 'trangchu.html') + '">Về trang chủ</a></section>';
  }

  /* ---------- Đăng xuất một chỗ ra cả ba hệ ---------- */
  // `kho` là bộ nhớ của trình duyệt do trang đưa vào. Kê ĐÚNG TÊN từng khoá của bộ này, không dò theo danh sách khoá:
  // bản chạy thử chung địa chỉ với trang thật và tự thêm đầu tên "thu387_" ở lúc đọc / ghi / xoá, dò tên là lệch.
  var KHOA_VE = ['phien_ds_v3', 'cl_phien', 'cl_tk'];   // vé tuyển dụng (hộp dùng chung) · vé + tên tài khoản công–lương
  // bản nhớ dữ liệu theo tài khoản: gói trang chủ, danh sách gọi, phân công, quân số, biểu đồ, hộp tin, số trên chuông
  var KHOA_NHO = ['goi_dau_v1', 'tuyendung_ds_v1', 'phancong_nho_v1', 'quanso_nho_v1', 'bieudo_nho_v1', 'tb_hop_v1', 'vp_dem_tb_v1'];
  // Không xoá 'vp_quyen_moi_v1': chỉ nhớ máy chủ đang gửi quyền hay không, không theo tài khoản.
  var KHOA_TEN = ['nguoi_don', 'nguoi_nhap'];           // tên người đón / người tuyển điền sẵn
  // KHÔNG BAO GIỜ xoá việc chưa gửi: hang_doi_don, tuyendung_chua_gui_v1, tuyendung_dang_gui_v1, dlt_cho_v1, phieu_cho.

  function boKhoa(kho, ds) {
    ds.forEach(function (k) { try { kho.removeItem(k); } catch (e) {} });
  }

  /** Vé + bản nhớ của tài khoản đang ở trong máy — gọi khi người khác sắp đăng nhập. */
  function quenTaiKhoan(kho) {
    boKhoa(kho, KHOA_VE.concat(KHOA_NHO));
  }

  /** Đăng xuất hẳn: thêm tên đã điền sẵn và sổ "Người tôi đã quét" (khoá theo ngày, 62 ngày gần nhất). */
  function dangXuatHet(kho) {
    quenTaiKhoan(kho);
    var so = [];
    for (var i = 0; i < 62; i++) so.push('don_' + new Date(Date.now() - i * 86400000).toISOString().substring(0, 10));
    boKhoa(kho, KHOA_TEN.concat(so));
  }

  // Máy dùng chung: việc chưa gửi đi theo NGƯỜI. Danh sách gọi còn tự gửi lại lượt treo lúc mở trang, nên để nguyên là người
  // đăng nhập sau gửi việc của người trước dưới tên mình. (Hàng chờ đón không ở đây: mỗi lượt đã ghi sẵn tên người đón.)
  var KHOA_THEO_NGUOI = ['tuyendung_chua_gui_v1', 'tuyendung_dang_gui_v1', 'dlt_cho_v1'];
  var KHOA_CHU_VIEC = 'viec_cua_ai_v1';   // { ai, cat: { "<tên người khác>": { "<khoá>": "<nội dung>" } } }

  function docChuViec(kho) {
    var v = null;
    try { v = JSON.parse(kho.getItem(KHOA_CHU_VIEC) || 'null'); } catch (e) {}
    v = v && typeof v === 'object' ? v : {};
    if (!v.cat || typeof v.cat !== 'object') v.cat = {};
    return v;
  }

  /** Lúc đăng xuất: máy chưa biết việc đang nằm đó của ai thì ghi tên người đang thoát. */
  function ghiChuViec(kho, ai) {
    var v = docChuViec(kho);
    if (!ai || v.ai) return;
    v.ai = ai;
    try { kho.setItem(KHOA_CHU_VIEC, JSON.stringify(v)); } catch (e) {}
  }

  /** Vừa đăng nhập xong (goi-may-chu.js gọi, mọi trang đi qua đó): đổi người thì cất việc của người trước, trả việc của người này. */
  function nhanViecCua(kho, ai) {
    var v = docChuViec(kho);
    if (!ai || v.ai === ai) return;
    if (v.ai) {
      var cat = {}, co = false, cua = v.cat[ai] || {};
      KHOA_THEO_NGUOI.forEach(function (k) {
        var n = null;
        try { n = kho.getItem(k); } catch (e) {}
        if (n) { cat[k] = n; co = true; }
      });
      if (co) v.cat[v.ai] = cat;
      delete v.cat[ai];
      v.ai = ai;
      // Ghi bản cất TRƯỚC rồi mới dời khoá: máy đầy bộ nhớ thì việc của người trước vẫn còn, không mất
      try { kho.setItem(KHOA_CHU_VIEC, JSON.stringify(v)); } catch (e) { return; }
      boKhoa(kho, KHOA_THEO_NGUOI);
      Object.keys(cua).forEach(function (k) { try { kho.setItem(k, cua[k]); } catch (e) {} });
      quenTaiKhoan(kho);
      return;
    }
    v.ai = ai;
    try { kho.setItem(KHOA_CHU_VIEC, JSON.stringify(v)); } catch (e) {}
  }

  /** Những việc chưa gửi còn nằm trong máy, mỗi việc một câu (mảng rỗng = không có gì). */
  function viecChuaGui(kho) {
    function doc(k) {
      try { return JSON.parse(kho.getItem(k) || 'null') || {}; } catch (e) { return {}; }
    }
    var cau = [];
    var don = doc('hang_doi_don');
    if (don.length) cau.push('Còn ' + don.length + ' lượt đón chưa gửi.');
    if (doc('tuyendung_dang_gui_v1').ma) cau.push('Một lượt gửi ở Danh sách gọi chưa nhận được trả lời.');
    var goi = doc('tuyendung_chua_gui_v1'), ngays = goi.ngays || (goi.ngay ? { cu: goi } : {}), nguoi = 0;
    Object.keys(ngays).forEach(function (n) {
      var o = ngays[n] || {}, co = {};
      [o.tt, o.don, o.sua].forEach(function (m) { Object.keys(m || {}).forEach(function (k) { co[k] = 1; }); });
      Object.keys(o.goi || {}).forEach(function (k) { var c = o.goi[k]; if (c && (c.ket_qua || c.so_lan_them)) co[k] = 1; });
      nguoi += Object.keys(co).length;
    });
    if (nguoi) cau.push('Còn ' + nguoi + ' người ở Danh sách gọi chưa gửi.');
    var viec = Object.keys(doc('dlt_cho_v1').viec || {}).length;
    if (viec) cau.push('Còn ' + viec + ' việc ở Người tôi tuyển chưa gửi.');
    if (doc('phieu_cho').so_cccd) cau.push('Còn 1 phiếu đăng ký chưa gửi.');
    return cau;
  }

  /* ---------- Phiếu P6 — một màn đăng nhập, mã trang, màn 🔒, dải ⚠ ----------
     Bảng mã trang: `ve` trên địa chỉ CHỈ được tra trong bảng này bằng hasOwnProperty. Không lấy chữ từ địa chỉ đưa vào
     chỗ khác: đích và mã giữ lại đều là chữ ở bảng, không phải chữ người dùng gõ. */
  var VE_TRANG = {
    goi: { trang: 'danhsach.html', ten: 'Danh sách gọi', cn: 'goi_don', giu: [] },
    quan_so: { trang: 'quanso.html', ten: 'Báo quân số', cn: 'quan_so', giu: ['tong-hop'] },
    phan_cong: { trang: 'phancong.html', ten: 'Phân công đón', cn: 'phan_cong', giu: [] },
    nguoi_tuyen: { trang: 'dulieutuyen.html', ten: 'Người tôi tuyển', cn: 'nguoi_tuyen', giu: [] },
    nhap_bu: { trang: 'nhapbu.html', ten: 'Nhập bù', cn: 'nguoi_tuyen_ghi', giu: [] },
    gio_lam: { trang: 'giotien.html', ten: 'Giờ làm người tôi tuyển', cn: 'nguoi_tuyen', giu: [] },
    scan: { trang: 'hososcan.html', ten: 'Hồ sơ scan', cn: 'ho_so_scan', giu: [] },
    bieu_do: { trang: 'bieudo.html', ten: 'Biểu đồ tuyển dụng', cn: 'bieu_do', giu: [] },
    tinh_trang: { trang: 'tinhtranglam.html', ten: 'Sửa tình trạng đi làm', cn: 'sua_tinh_trang', giu: [] },
    don: { trang: 'doncong.html', ten: 'Quét thẻ đón', cn: 'don', giu: [] },
    hop: { trang: 'trungtam.html', ten: 'Thông báo của tôi', cn: '', giu: [] },
    luong: { trang: 'noibo.html', ten: 'Hệ công–lương', cn: '', giu: [] }
  };

  function veTrang(ma) {
    if (typeof ma !== 'string' || !ma) return null;
    if (!Object.prototype.hasOwnProperty.call(VE_TRANG, ma)) return null;
    var e = VE_TRANG[ma];
    return { ma: ma, trang: e.trang, ten: e.ten, cn: e.cn, giu: e.giu };
  }

  function giaiMaVe(s) {
    try { return decodeURIComponent(String(s || '').replace(/\+/g, ' ')); } catch (e) { return ''; }
  }

  /** Đọc `?ve=` và `&giu=` trên địa chỉ. Mã lạ → null (ở lại trang chủ). */
  function docVe(search) {
    var s = String(search || '');
    var m = /[?&]ve=([^&#]*)/.exec(s);
    if (!m) return null;
    var ma = giaiMaVe(m[1]);
    if (!Object.prototype.hasOwnProperty.call(VE_TRANG, ma)) return null;
    var e = VE_TRANG[ma], giu = '';
    var g = /[?&]giu=([^&#]*)/.exec(s);
    if (g) {
      var ten = giaiMaVe(g[1]);
      for (var i = 0; i < e.giu.length; i++) if (e.giu[i] === ten) { giu = e.giu[i]; break; }
    }
    return { ma: ma, trang: e.trang, ten: e.ten, cn: e.cn, giu: giu };
  }

  /** Địa chỉ quay lại sau khi đăng nhập, dựng từ bảng (không từ địa chỉ). */
  function diaChiQuayLai(v) {
    if (!v || typeof v !== 'object') return '';
    if (!Object.prototype.hasOwnProperty.call(VE_TRANG, v.ma)) return '';
    var e = VE_TRANG[v.ma], giu = '';
    for (var i = 0; i < e.giu.length; i++) if (e.giu[i] === v.giu) { giu = e.giu[i]; break; }
    return e.trang + (giu ? '#' + giu : '');
  }

  /** Ghi nhớ lần chuyển sang màn đăng nhập gần nhất (để chặn vòng lặp). */
  var KHOA_VONG_DN = 'dang_nhap_vong_v1';
  function docVongDn(kho) {
    if (!kho || typeof kho.getItem !== 'function') return null;
    try {
      var v = JSON.parse(kho.getItem(KHOA_VONG_DN) || 'null');
      return (v && typeof v.luc === 'number') ? v : null;
    } catch (e) { return null; }
  }
  function ghiVongDn(kho, luc, ma) {
    if (!kho || typeof kho.setItem !== 'function') return;
    try { kho.setItem(KHOA_VONG_DN, JSON.stringify({ luc: luc, ma: ma })); } catch (e) {}
  }
  /** Có vé rồi (vào được trang) → quên lần chuyển trước, không tính là vòng. */
  function quenVongDn(kho) {
    if (!kho || typeof kho.removeItem !== 'function') return;
    try { kho.removeItem(KHOA_VONG_DN); } catch (e) {}
  }

  /**
   * Trang con chưa có vé / hết vé → sang màn đăng nhập ở trang chủ. `kho` = bộ nhớ trình duyệt do trang đưa vào.
   * Tới lần thứ hai trong 10 giây thì dừng ở màn đăng nhập, kèm cờ `vong=1` để trang chủ nói câu chỉ cách mở lại.
   */
  function diDangNhap(kho, ma, giuHash) {
    var maLuu = '';
    for (var k in VE_TRANG) {
      if (Object.prototype.hasOwnProperty.call(VE_TRANG, k) && k === ma) { maLuu = k; break; }
    }
    if (!maLuu) return false;
    var e = VE_TRANG[maLuu], giu = '';
    var muon = String(giuHash || '').replace(/^#/, '');
    for (var i = 0; i < e.giu.length; i++) if (e.giu[i] === muon) { giu = e.giu[i]; break; }
    var loc = g.location;
    if (!loc || typeof loc.replace !== 'function') return false;
    var now = Date.now(), truoc = docVongDn(kho), vong = false;
    if (truoc && truoc.ma === maLuu && now >= truoc.luc && now - truoc.luc < 10000) vong = true;
    ghiVongDn(kho, now, maLuu);   // hai thẻ khác trang cùng hết vé thì không tính là vòng
    var diaChi = 'trangchu.html?ve=' + maLuu + (giu ? '&giu=' + giu : '') + (vong ? '&vong=1' : '') + '#dang-nhap';
    try { loc.replace(diaChi); } catch (er) {}
    return true;
  }

  /** Máy chủ có đang gửi quyền mới không (thanh-menu.js biết; thiếu tệp / cách cũ → false). */
  function quyenMoiDangDung() {
    try {
      if (typeof g.vpQuyen_ !== 'function') return false;
      return g.vpQuyen_() !== null;
    } catch (e) { return false; }
  }

  function quyenTrongGoi(kho) {
    if (!kho || typeof kho.getItem !== 'function') return { nho: {}, toi: '' };
    try {
      var v = JSON.parse(kho.getItem('goi_dau_v1') || 'null');
      var goi = v && v.goi, q = goi && goi.quyen;
      if (!q || q.khuon !== 1) return { nho: {}, toi: '' };
      var nho = (q.nho && typeof q.nho === 'object') ? q.nho : {};
      return { nho: nho, toi: String((goi.tai_khoan && goi.tai_khoan.ten_nguoi) || '') };
    } catch (e) { return { nho: {}, toi: '' }; }
  }

  /**
   * Màn 🔒 cho một mã chức năng: tên việc, bộ phận lấy từ VP_CHUC_NANG; tên + số quản trị lấy từ `quyen.nho` của gói
   * trang chủ đã nhớ (kho do trang đưa vào); không có thì manKhoa ghi "quản trị".
   */
  function manKhoaMuc(cn, tuyChon) {
    var o = tuyChon || {};
    var ma = cn;
    if (Object.prototype.toString.call(cn) === '[object Array]') ma = cn.length ? cn[0] : '';
    var bn = {};
    if (typeof g.VP_CHUC_NANG !== 'undefined' && g.VP_CHUC_NANG &&
        Object.prototype.hasOwnProperty.call(g.VP_CHUC_NANG, ma)) bn = g.VP_CHUC_NANG[ma] || {};
    var qn = quyenTrongGoi(o.kho);
    var ten = o.ten || bn.ten || '';
    var boPhan = o.bo_phan;
    if (boPhan === undefined || boPhan === null) {
      boPhan = ((bn.truong ? 'trưởng nhóm ' : '') + (bn.bo_phan || ''));
    }
    return manKhoa({
      ten: ten,
      bo_phan: boPhan,
      nguoi: o.nguoi || qn.nho.ten || '',
      sdt: o.sdt || qn.nho.sdt || '',
      toi: o.toi || qn.toi || '',
      luong_cu: o.luong_cu || '',
      ve: o.ve || 'trangchu.html'
    });
  }

  function htmlChuaKiem() {
    return '<div class="c-chua-kiem c-mo-trang" role="status"><span>⚠ Chưa kiểm được. Có thể mạng yếu.</span>' +
      '<button type="button" class="c-nut phu" id="thu_lai_kiem" data-thu-lai-quyen="1">Thử lại</button></div>';
  }

  /* Nháp cầm tay, chỉ để đi qua màn đăng nhập: trang cất NGAY LÚC HẾT VÉ, quay lại thì mở ra rồi bỏ. Trang đưa vào `kho` = { the: bộ nhớ của
     THẺ, may: bộ nhớ của máy }; nháp nằm ở `the`: đóng thẻ là mất, không để họ tên, căn cước người lao động nằm lại trong máy dùng chung. Ghi kèm tên người đang dùng (nhanViecCua ghi lúc đăng
     nhập); người khác đăng nhập vào cùng thẻ, hoặc quá 12 giờ, thì bỏ luôn. */
  function chuMay(kho) { try { return String(docChuViec(kho.may).ai || ''); } catch (e) { return ''; } }
  /** `ten`: tên trang đang biết, dùng khi máy chưa ghi ai là chủ. Trả true = đã cất được. */
  function luuNhap(kho, khoa, duLieu, ten) {
    if (!kho || !kho.the || !kho.may) return false;
    try { ghiChuViec(kho.may, ten); } catch (e) {}
    var ai = chuMay(kho);
    if (!ai) return false;
    try { kho.the.setItem(khoa, JSON.stringify({ ai: ai, luc: Date.now(), d: duLieu })); return true; } catch (e) { return false; }
  }
  function xoaNhap(kho, khoa) { try { kho.the.removeItem(khoa); } catch (e) {} }
  /** Mở nháp MỘT lần rồi bỏ. Của người khác / quá hạn / đọc không được → null. */
  function moNhap(kho, khoa) {
    var v = null;
    try { v = JSON.parse(kho.the.getItem(khoa) || 'null'); } catch (e) {}
    xoaNhap(kho, khoa);
    if (!v || !v.d || !v.ai || v.ai !== chuMay(kho) || !(Date.now() - v.luc < 12 * 3600 * 1000)) return null;
    return v.d;
  }

  g.Chung = {
    quenTaiKhoan: quenTaiKhoan,
    dangXuatHet: dangXuatHet,
    viecChuaGui: viecChuaGui,
    ghiChuViec: ghiChuViec,
    nhanViecCua: nhanViecCua,
    veTrang: veTrang,
    docVe: docVe,
    diaChiQuayLai: diaChiQuayLai,
    diDangNhap: diDangNhap,
    quenVongDn: quenVongDn,
    quyenMoiDangDung: quyenMoiDangDung,
    manKhoaMuc: manKhoaMuc,
    htmlChuaKiem: htmlChuaKiem,
    luuNhap: luuNhap,
    moNhap: moNhap,
    xoaNhap: xoaNhap,
    hoi: hoi,
    hoiChon: hoiChon,
    manKhoa: manKhoa,
    tam: tam,
    bienLai: bienLai,
    bao: bao,
    loi: loi,
    dang: dang,
    trangThai: trangThai,
    thanhDay: thanhDay,
    thoat: thoat,
    tien: tien
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.Chung;
})(typeof window !== 'undefined' ? window : globalThis);
