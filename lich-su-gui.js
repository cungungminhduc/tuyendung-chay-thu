(function (g) {
  'use strict';

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function nhanKy(ky) {
    var s = String(ky == null ? '' : ky).trim();
    var m = /^(\d{4})-(\d{1,2})$/.exec(s);
    if (m) return 'tháng ' + pad2(Number(m[2])) + '/' + m[1];
    var w = /^(\d{4})-(\d{2})-(\d{2})\s*~\s*(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (w) {
      var a = w[3] + '/' + w[2], b = w[6] + '/' + w[5];
      return 'tuần ' + (w[1] === w[4] ? a + '–' + b + '/' + w[4] : a + '/' + w[1] + '–' + b + '/' + w[4]);
    }
    return s;
  }

  function ngayGio(luc) {
    var s = String(luc == null ? '' : luc).trim();
    var m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})/.exec(s);
    if (!m) return s;
    var gio = pad2(Number(m[4])) + ':' + m[5];
    var ngay = m[1] + '-' + m[2] + '-' + m[3];
    var now = new Date();
    var hn = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
    var hqDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    var hq = hqDate.getFullYear() + '-' + pad2(hqDate.getMonth() + 1) + '-' + pad2(hqDate.getDate());
    var nhan = ngay === hn ? 'hôm nay' : ngay === hq ? 'hôm qua' : m[3] + '/' + m[2];
    return gio + ' ' + nhan;
  }

  function cauViec(C, d) {
    var viec = d && d.viec;
    if (viec === 'gui_len_luong') {
      var phan = [];
      if (d.so_nguoi != null && d.so_nguoi !== '') phan.push(d.so_nguoi + ' người');
      if (d.tong != null && d.tong !== '') phan.push(C.tien(d.tong));
      return '📤 Gửi lương' + (phan.length ? ' ' + phan.join(' · ') : '');
    }
    if (viec === 'gui_len_cong') return '📤 Gửi bảng công';
    if (viec === 'sua_gio_luoi') {
      var so = (typeof d.so_o === 'number' && d.so_o > 0) ? d.so_o : null;
      return so ? 'Sửa ' + so + ' ô giờ' : 'Sửa giờ';
    }
    if (viec === 'chot_thang') return 'Chốt tháng';
    if (viec === 'tu_chot_thang') return 'Máy tự chốt tháng';
    if (viec === 'mo_chot_thang') return 'Mở khoá tháng' + (d.ly_do ? '. Lý do: ' + d.ly_do : '');
    return '';
  }

  function chenh(it, ds, i) {
    if (!it || it.viec !== 'gui_len_luong') return '';
    if (typeof it.tong !== 'number' || !isFinite(it.tong)) return '';
    for (var j = i + 1; j < ds.length; j++) {
      var k = ds[j];
      if (k && k.viec === 'gui_len_luong' && typeof k.tong === 'number' && isFinite(k.tong)) {
        var lech = it.tong - k.tong;
        if (!lech) return '';
        var C = g.Chung;
        return (lech > 0 ? 'nhiều hơn' : 'ít hơn') + ' lần trước ' + C.tien(Math.abs(lech));
      }
    }
    return '';
  }

  function mo(o) {
    o = o || {};
    var C = g.Chung;
    if (!C || typeof C.tam !== 'function') return null;
    var ten = String(o.ten == null ? (o.ma_ct == null ? '' : o.ma_ct) : o.ten);
    var ky = String(o.ky == null ? '' : o.ky);
    var dau = ten + ' · ' + nhanKy(ky);
    var than = '<div class="lsg-dau"><p>' + C.thoat(dau) + '</p></div>' +
      '<div class="lsg-noi">' + C.thoat('⏳ Đang lấy lịch sử…') + '</div>';
    var tamRef = null;
    tamRef = C.tam({
      tieu: 'Lịch sử gửi',
      than: than,
      thoi: 'Đóng',
      bam: function (ma) { if (ma === 'thu-lai') tai(); }
    });
    var khung = tamRef && tamRef.khung;
    var noi = null;
    try { if (khung && typeof khung.querySelector === 'function') noi = khung.querySelector('.lsg-noi'); } catch (er) { noi = null; }

    function dat(html) {
      if (noi) { try { noi.innerHTML = html; } catch (er) {} }
    }

    function htmlLoi(cau) {
      return '<div class="c-trong c-trong-loi"><p class="c-trong-cau">' + C.thoat(cau) + '</p>' +
        '<button type="button" class="c-nut c-trong-nut" data-c="thu-lai">' + C.thoat('🔄 Thử lại') + '</button></div>';
    }

    function veDanhSach(kq) {
      var ds = (kq && Array.isArray(kq.dong)) ? kq.dong : [];
      if (!ds.length) {
        dat('<p class="c-trong-cau">' + C.thoat('Chưa ai gửi gì cho tháng này.') + '</p>');
        return;
      }
      var html = '';
      for (var i = 0; i < ds.length; i++) {
        var d = ds[i] || {};
        var dong1 = ngayGio(d.luc) + ' · ' + String(d.boi == null ? '' : d.boi);
        var cau = cauViec(C, d);
        html += '<div class="c-the lsg-dong">';
        html += '<p class="lsg-luc">' + C.thoat(dong1) + '</p>';
        if (cau) html += '<p class="lsg-viec">' + C.thoat(cau) + '</p>';
        var ch = chenh(d, ds, i);
        if (ch) html += '<p class="lsg-chenh">' + C.thoat(ch) + '</p>';
        html += '</div>';
      }
      if (kq && kq.con_nua) html += '<p class="lsg-con-nua">' + C.thoat('Chỉ hiện 50 lần gần nhất.') + '</p>';
      dat(html);
    }

    var dangTai = false;
    function tai() {
      if (dangTai) return;
      dangTai = true;
      dat(C.thoat('⏳ Đang lấy lịch sử…'));
      var phien = '';
      try { phien = (g.trangThai && g.trangThai.phien) ? g.trangThai.phien : ''; } catch (er) {}
      var p;
      try {
        p = g.goi({ hanh_dong: 'kt_lich_su', phien: phien, ma_ct: o.ma_ct, ky: o.ky });
      } catch (er) {
        p = Promise.resolve({ ok: false, ma: 'TAM', loi: '' });
      }
      Promise.resolve(p).then(function (kq) {
        dangTai = false;
        if (!kq || !kq.ok) {
          if (kq && kq.ma === 'KHONG_RO') {
            dat(C.thoat('Chưa xem được lịch sử. Phần khác vẫn dùng bình thường.'));
            return;
          }
          var cau = (kq && kq.loi) ? kq.loi : 'Mất mạng, chưa lấy được lịch sử. Kiểm mạng rồi thử lại.';
          dat(htmlLoi(cau));
          return;
        }
        veDanhSach(kq);
      }, function () {
        dangTai = false;
        dat(htmlLoi('Mất mạng, chưa lấy được lịch sử. Kiểm mạng rồi thử lại.'));
      });
    }
    tai();
    return tamRef;
  }

  var LichSuGui = { mo: mo };
  g.LichSuGui = LichSuGui;
  if (typeof module !== 'undefined' && module.exports) module.exports = LichSuGui;
})(typeof window !== 'undefined' ? window : globalThis);
