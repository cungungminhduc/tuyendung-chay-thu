/* ============================================================
 * PHIẾU P7 — màn "Ai được làm gì" (bộ phận có những việc gì)
 * ============================================================
 * Chỉ trả lời: mỗi bộ phận có những việc gì, ở mức nào; bật / tắt ở đây.
 * Nhà máy của từng người sửa ở màn Tài khoản. Mỗi lần lưu hỏi mật khẩu của quản trị, có Hoàn tác.
 * Nạp sau vanphong.js (dùng chung tên việc, mức, cách tính "thấy lương" với màn Tài khoản).
 */
var AiDuocGi = (function () {
  var S = { ve: '', dang: false, kq: null, loi: '', nhap: {}, luu: null, xem: {}, mo: '', them: {}, giu: {}, lan: 0 };

  function veHienTai_() { try { return localStorage.getItem(typeof VP_KHOA_VE !== 'undefined' ? VP_KHOA_VE : 'phien_ds_v3') || ''; } catch (e) { return ''; } }
  function quen_() {
    S.kq = null; S.loi = ''; S.nhap = {}; S.luu = null; S.xem = {}; S.mo = ''; S.them = {}; S.giu = {}; S.lan = (S.lan || 0) + 1; S.dang = false;
  }
  function khoaGiu_(b, sec) { return String(b.ma).toLowerCase() + '|' + sec; }
  function dangGiu_(b, sec, ma) { var g = S.giu[khoaGiu_(b, sec)]; return !!(g && g[ma]); }
  function ghiGiu_(b, sec, ma, bat) {
    var kk = khoaGiu_(b, sec);
    if (!S.giu[kk]) S.giu[kk] = {};
    if (bat) S.giu[kk][ma] = 1; else delete S.giu[kk][ma];
  }
  function boGiu_(b, sec) { if (b && sec) delete S.giu[khoaGiu_(b, sec)]; else S.giu = {}; }
  function cachCu_() { return typeof vpQuyen_ !== 'function' || !vpQuyen_(); }
  function daiCu_() {
    return cachCu_() ? '<div class="vp-cho" role="status">Bạn có thể sắp sẵn ở đây. Hệ chưa dùng cách này nên chưa ai bị đổi gì.</div>' : '';
  }
  function lay_() {
    if (S.dang) return;
    if (typeof vpGoi_ !== 'function' || typeof TOKEN_API === 'undefined') { S.loi = 'Trang thiếu tệp cau-hinh.js hoặc goi-may-chu.js — báo quản trị.'; return; }
    var ve = veHienTai_(), lan = (S.lan || 0) + 1;
    S.lan = lan; S.dang = true; S.loi = '';
    vpGoi_({ hanh_dong: 'q_doc' }).then(function (kq) {
      if (lan !== S.lan) return;
      if (kq && kq.ok) {
        S.kq = kq;
        Object.keys(S.nhap).forEach(function (ma) {
          var b = null;
          (kq.bo_phan || []).forEach(function (x) { if (String(x.ma).toLowerCase() === ma) b = x; });
          if (!b) { delete S.nhap[ma]; return; }
          var gq = adgMapQuyen_(b.quyen), gt = adgMapQuyen_(b.quyen_truong);
          if (adgGiongMap_(S.nhap[ma].quyen, gq) && adgGiongMap_(S.nhap[ma].quyen_truong, gt)) delete S.nhap[ma];
        });
      } else if (kq && kq.ma === 'HET_PHIEN') return;
      else S.loi = vpCauLoi_(kq);
    }, function (e) {
      if (lan !== S.lan) return;
      S.loi = vpCauLoi_(e);
    }).then(function () {
      if (lan !== S.lan) return;
      S.dang = false;
      if (ve !== veHienTai_()) { quen_(); S.ve = veHienTai_(); }
      vpVeLai_();
    });
  }

  function bpCua_(kq, ma) {
    var ds = (kq && kq.bo_phan) || [];
    for (var i = 0; i < ds.length; i++) if (String(ds[i].ma).toLowerCase() === String(ma).toLowerCase()) return ds[i];
    return null;
  }
  function curSec_(b, sec) {
    var ma = String(b.ma).toLowerCase();
    if (!S.nhap[ma]) S.nhap[ma] = { quyen: adgMapQuyen_(b.quyen), quyen_truong: adgMapQuyen_(b.quyen_truong) };
    return S.nhap[ma][sec];
  }
  function coNhap_(b) {
    var ma = String(b.ma).toLowerCase();
    return !!S.nhap[ma] && !(adgGiongMap_(S.nhap[ma].quyen, adgMapQuyen_(b.quyen)) && adgGiongMap_(S.nhap[ma].quyen_truong, adgMapQuyen_(b.quyen_truong)));
  }
  function dsMauBp_(b, sec) {
    var ma = String(b.ma).toLowerCase();
    var bp = (typeof VP_BO_PHAN !== 'undefined' && VP_BO_PHAN && VP_BO_PHAN[ma]) || null;
    return bp && bp[sec] ? bp[sec] : [];
  }
  function tenBpMau_(b) {
    var ma = String(b.ma).toLowerCase();
    var bp = (typeof VP_BO_PHAN !== 'undefined' && VP_BO_PHAN && VP_BO_PHAN[ma]) || null;
    return bp && bp.ten ? bp.ten : b.ten;
  }
  function dsViecCuaBp_(kq, b, sec) {
    var tenMac = tenBpMau_(b);
    var cur = curSec_(b, sec), goc = adgMapQuyen_(b[sec]);
    var ra = [], thay = {};
    function them(ma) {
      if (!ma || thay[ma] || adgLaChiQT_(ma)) return;
      thay[ma] = 1; ra.push(ma);
    }
    dsMauBp_(b, sec).forEach(them);
    Object.keys((typeof VP_CHUC_NANG !== 'undefined' && VP_CHUC_NANG) || {}).forEach(function (ma) {
      var c = VP_CHUC_NANG[ma] || {};
      if (dangGiu_(b, sec, ma)) return;
      if (c.bo_phan === tenMac || goc[ma] || cur[ma]) them(ma);
    });
    var thuTu = Object.keys((typeof VP_CHUC_NANG !== 'undefined' && VP_CHUC_NANG) || {});
    ra.sort(function (a, b2) { return thuTu.indexOf(a) - thuTu.indexOf(b2); });
    return ra;
  }
  function dsConLai_(b, sec, dsDaCo) {
    var thay = {};
    (dsDaCo || []).forEach(function (x) { thay[x] = 1; });
    var ra = [];
    Object.keys((typeof VP_CHUC_NANG !== 'undefined' && VP_CHUC_NANG) || {}).forEach(function (ma) {
      if (thay[ma] || adgLaChiQT_(ma)) return;
      ra.push(ma);
    });
    return ra;
  }
  function moTaMot_(ma, muc) {
    return adgTenViec_(ma) + ' (' + adgNhanMuc_(muc) + ')';
  }
  function dsMoTa_(b, sec) {
    var cur = curSec_(b, sec), ra = [];
    dsViecCuaBp_(S.kq, b, sec).forEach(function (ma) { if (cur[ma]) ra.push(moTaMot_(ma, cur[ma])); });
    return ra.join(', ');
  }
  function nguoiDoi_(kq, b) {
    var gq = adgMapQuyen_(b.quyen), gt = adgMapQuyen_(b.quyen_truong);
    var cur = curSec_(b, 'quyen'), curt = curSec_(b, 'quyen_truong');
    var doiQ = !adgGiongMap_(gq, cur), doiT = !adgGiongMap_(gt, curt);
    var ds = adgNguoiDoiTheo_(kq, String(b.ma).toLowerCase(), doiQ, doiT);
    return { ds: ds, doiQ: doiQ, doiT: doiT };
  }
  function chuNguoi_(ds) {
    if (!ds.length) return 'Không ai đổi theo.';
    if (ds.length <= 5) return ds.length + ' người đổi theo: ' + ds.join(', ') + '.';
    return ds.length + ' người đổi theo: ' + ds.slice(0, 5).join(', ') + ' và ' + (ds.length - 5) + ' người nữa.';
  }
  function htmlXemTen_(b, ds) {
    var ma = String(b.ma).toLowerCase();
    if (!ds.length) return '';
    var h = '<div class="vp-tkm-xem" style="overflow-wrap:anywhere">' + vpThoat_(chuNguoi_(ds)) +
      ' <button type="button" class="vp-nut" data-adg="xem-ten" data-ma="' + vpThoat_(ma) + '">Xem tên</button>';
    if (S.xem[ma]) {
      h += '<ul class="vp-adg-ten">' + ds.map(function (t) { return '<li>' + vpThoat_(t) + '</li>'; }).join('') + '</ul>';
    }
    h += '</div>';
    return h;
  }
  function nhanViec_(ma) {
    var mucs = adgMucCua_(ma);
    return adgTenViec_(ma) + (mucs.length === 1 ? ' · ' + adgNhanMuc_(mucs[0]) : '');
  }
  function htmlChoMuc_(ma, sec, b, cur) {
    var mucs = adgMucCua_(ma);
    if (mucs.length < 2) return '';
    var maBp = String(b.ma).toLowerCase();
    var h;
    if (mucs.length === 1) h = '';
    else h = '<div class="vp-chon">' + mucs.map(function (m) {
      return '<button type="button" class="vp-nut" data-adg="muc" data-bp="' + vpThoat_(maBp) + '" data-sec="' + sec +
        '" data-ma="' + vpThoat_(ma) + '" data-muc="' + vpThoat_(m) + '" aria-pressed="' + (cur[ma] === m ? 'true' : 'false') + '">' +
        vpThoat_(adgNhanMuc_(m)) + '</button>';
    }).join('') + '</div>';
    if (mucs.indexOf('doi') >= 0) {
      h += '<div class="vp-ghi-mo vp-adg-ghi-doi">' +
        vpThoat_(typeof ADG_GHI_DOI !== 'undefined' ? ADG_GHI_DOI : 'Chỉ nhà máy của đội người đó. Không ở đội nào thì không thấy gì.') + '</div>';
    }
    return h;
  }
  function nhomTheoBp_(ds) {
    var bp = (typeof VP_BO_PHAN !== 'undefined' && VP_BO_PHAN) || {}, ra = [], da = {}, con = (ds || []).slice();
    Object.keys(bp).forEach(function (ma) {
      var ten = bp[ma].ten || ma, ds2 = [];
      con.forEach(function (x) { var c = VP_CHUC_NANG[x] || {}; if (c.bo_phan === ten) { ds2.push(x); da[x] = 1; } });
      if (ds2.length) ra.push({ ten: ten, ds: ds2 });
    });
    var le = con.filter(function (x) { return !da[x]; });
    if (le.length) ra.push({ ten: 'Khác', ds: le });
    return ra;
  }
  function htmlSec_(kq, b, sec, tieuDe) {
    var cur = curSec_(b, sec), sua = !!b.sua_duoc;
    var ds = dsViecCuaBp_(kq, b, sec);
    var maBp = String(b.ma).toLowerCase();
    var h = '<div class="c-the" style="margin:10px 0 0"><div class="vp-nhom-ten">' + vpThoat_(tieuDe) + '</div>';
    if (!ds.length) h += '<div class="vp-ghi-mo">Bộ phận này chưa có việc nào.</div>';
    ds.forEach(function (ma) {
      var bat = !!cur[ma];
      h += '<div class="vp-adg-viec">' +
        '<label class="c-tich-hop"><input type="checkbox" class="c-tich" data-adg-cn="1" data-bp="' + vpThoat_(maBp) +
        '" data-sec="' + sec + '" value="' + vpThoat_(ma) + '"' + (bat ? ' checked' : '') + (sua ? '' : ' disabled') + '>' +
        '<span class="c-tich-o" aria-hidden="true"></span>' +
        '<span>' + vpThoat_(nhanViec_(ma)) + '</span></label>' +
        (bat ? htmlChoMuc_(ma, sec, b, cur) : '') + '</div>';
    });
    if (sua) {
      var kk = khoaGiu_(b, sec), conLai = dsConLai_(b, sec, ds);
      h += '<div class="vp-hang-nut"><button type="button" class="vp-nut" data-adg="them-viec" data-bp="' + vpThoat_(maBp) +
        '" data-sec="' + sec + '">' + (S.them[kk] ? 'Thu lại' : '➕ Thêm việc khác') + '</button></div>';
      if (S.them[kk]) {
        if (!conLai.length) h += '<div class="vp-ghi-mo">Không còn việc nào khác.</div>';
        else h += '<div class="vp-adg-ds">' + nhomTheoBp_(conLai).map(function (g) {
          return '<div class="vp-adg-nhom"><div class="vp-adg-nhom-ten">' + vpThoat_(g.ten) + '</div>' + g.ds.map(function (ma) {
            var bat = !!cur[ma];
            return '<div class="vp-adg-viec vp-adg-them-viec">' +
              '<label class="c-tich-hop"><input type="checkbox" class="c-tich" data-adg-cn="1" data-adg-them="1" data-bp="' + vpThoat_(maBp) +
              '" data-sec="' + sec + '" value="' + vpThoat_(ma) + '"' + (bat ? ' checked' : '') + '>' +
              '<span class="c-tich-o" aria-hidden="true"></span>' +
              '<span>' + vpThoat_(nhanViec_(ma)) + '</span></label>' +
              (bat ? htmlChoMuc_(ma, sec, b, cur) : '') + '</div>';
          }).join('') + '</div>';
        }).join('') + '</div>';
      }
    }
    h += '</div>';
    return h;
  }
  function htmlTomTat_(kq, b, sec) {
    var cur = curSec_(b, sec), ds = dsViecCuaBp_(kq, b, sec), theo = {};
    ds.forEach(function (ma) {
      var m = cur[ma];
      if (!m) return;
      if (!theo[m]) theo[m] = [];
      theo[m].push(ma);
    });
    var ms = Object.keys(theo).sort(function (a, b2) { return adgBac_(a) - adgBac_(b2); });
    return ms.map(function (m) {
      return '<div class="vp-adg-dong"><span class="vp-adg-muc">' + vpThoat_(adgNhanMuc_(m) + ':') + '</span> ' +
        vpThoat_(theo[m].map(function (x) { return adgTenViec_(x); }).join(', ')) + '</div>';
    }).join('');
  }
  function htmlThe_(kq, b) {
    var ma = String(b.ma).toLowerCase(), mo = S.mo === ma;
    var h = '<section class="c-the vp-adg-the" id="vp_adg_bp_' + vpThoat_(ma) + '" data-bp="' + vpThoat_(ma) + '">' +
      '<div class="vp-adg-the-dau"><div class="vp-nhom-ten vp-adg-the-ten">' + vpThoat_(b.ten) + '</div>' +
      (b.sua_duoc && !mo ? '<button type="button" class="vp-nut vp-adg-sua" data-adg="sua" data-ma="' + vpThoat_(ma) + '">✏️ Sửa</button>' : '') +
      '</div>';
    if (!mo) {
      var t1 = htmlTomTat_(kq, b, 'quyen'), t2 = htmlTomTat_(kq, b, 'quyen_truong');
      if (!t1 && !t2) h += '<div class="vp-ghi-mo">Chưa có việc nào.</div>';
      else {
        h += t1;
        if (t2) h += '<div class="vp-adg-tieu-nho">Trưởng bộ phận thêm:</div>' + t2;
      }
    } else {
      h += '<div class="vp-nhom-ghi">' + (b.sua_duoc ? 'Bật hoặc tắt từng việc của bộ phận này.' : 'Chưa mở cho bạn sửa bộ phận này.') +
        '</div>' +
        htmlSec_(kq, b, 'quyen', 'Việc thường') +
        htmlSec_(kq, b, 'quyen_truong', 'Trưởng bộ phận thêm');
      var nguoi = nguoiDoi_(kq, b);
      if (nguoi.ds.length || nguoi.doiQ || nguoi.doiT) h += htmlXemTen_(b, nguoi.ds);
      if (b.sua_duoc) h += '<div class="vp-hang-nut"><button type="button" class="vp-nut" data-adg="dong" data-ma="' + vpThoat_(ma) + '">Thu lại</button></div>';
    }
    h += '</section>';
    return h;
  }
  function dongThayDoi_(b) {
    var ra = [];
    function phan(sec, dau) {
      var goc = adgMapQuyen_(b[sec]), cur = curSec_(b, sec);
      Object.keys(cur).forEach(function (ma) {
        if (!cur[ma]) return;
        if (!goc[ma]) ra.push(dau + 'Bật thêm: ' + adgTenViec_(ma) + ' (' + adgNhanMuc_(cur[ma]) + ')');
        else if (goc[ma] !== cur[ma]) ra.push(dau + 'Đổi mức: ' + adgTenViec_(ma) + ' (' + adgNhanMuc_(goc[ma]) + ' → ' + adgNhanMuc_(cur[ma]) + ')');
      });
      Object.keys(goc).forEach(function (ma) {
        if (goc[ma] && !cur[ma]) ra.push(dau + 'Tắt: ' + adgTenViec_(ma));
      });
    }
    phan('quyen', '');
    phan('quyen_truong', 'Trưởng bộ phận — ');
    return ra;
  }
  function nguoiTrongBp_(kq, b) {
    var bpMa = String(b.ma).toLowerCase(), ra = [], thay = {};
    (kq.nguoi || []).forEach(function (p) {
      var khoa = String(p.khoa_tk || p.ten || '');
      if (thay[khoa]) return;
      var co = false;
      if (bpMa === 'tuyen_dung' && !p.qt && p.phong !== 'Đối tác' && p.phong !== 'Chưa rõ phòng') co = true;
      if (bpMa === 'cong_tac_vien' && p.phong === 'Đối tác') co = true;
      (p.suat || []).forEach(function (s) {
        var g = adgTachGoi_(s.goi);
        if (g.kind === 'bp' && g.ma === bpMa) co = true;
      });
      if (co) { thay[khoa] = 1; ra.push(adgTenNguoiDoi_(p, kq)); }
    });
    return ra;
  }
  function htmlNguoiCuaBp_(b, ds) {
    var ten = b.ten || String(b.ma).toLowerCase(), ma = String(b.ma).toLowerCase();
    if (!ds.length) return '<div class="vp-nhom-ghi" id="vp_adg_nguoi">' + vpThoat_(ten) + ' chưa có ai.</div>';
    var dau = ds.length <= 5 ? ds.join(', ') : ds.slice(0, 5).join(', ') + ' và ' + (ds.length - 5) + ' người nữa';
    var h = '<div class="vp-nhom-ghi" id="vp_adg_nguoi" style="overflow-wrap:anywhere">' + vpThoat_(ten) +
      ' có ' + ds.length + ' người: ' + vpThoat_(dau) + '.</div>';
    if (ds.length > 5) {
      h += '<div class="vp-tkm-xem" id="vp_adg_xem_ten" style="overflow-wrap:anywhere">' +
        '<button type="button" class="vp-nut" data-adg="xem-ten" data-ma="' + vpThoat_(ma) + '">Xem tên</button>';
      if (S.xem[ma]) h += '<ul class="vp-adg-ten">' + ds.map(function (t) { return '<li>' + vpThoat_(t) + '</li>'; }).join('') + '</ul>';
      h += '</div>';
    }
    return h;
  }
  function htmlLuu_(kq, b) {
    var L = S.luu, ma = String(b.ma).toLowerCase();
    var thay = dongThayDoi_(b);
    var h = '<section class="c-the vp-adg-luu" id="vp_adg_luu">' +
      '<div class="vp-nhom-ten">Lưu thay đổi của ' + vpThoat_(b.ten) + '</div>';
    if (thay.length) h += '<div class="vp-nhom-ghi vp-adg-thay" style="overflow-wrap:anywhere">' +
      thay.map(function (x) { return '<div class="vp-adg-dong">' + vpThoat_(x) + '</div>'; }).join('') + '</div>';
    h += htmlNguoiCuaBp_(b, nguoiTrongBp_(kq, b));
    if (L.loi || L.loiPhu) {
      h += '<div class="c-loi-o" role="alert" id="vp_adg_loi" style="overflow-wrap:anywhere">' + vpThoat_(L.loi || '') +
        (L.loiPhu ? (L.loi ? ' ' : '') + vpThoat_(L.loiPhu) : '') + '</div>';
    } else if (L.mang) {
      h += '<div class="c-loi-o" role="alert" id="vp_adg_loi">Chưa biết đã lưu chưa. Bấm Xem lại.</div>';
    } else {
      h += '<div class="c-loi-o an" role="alert" id="vp_adg_loi"></div>';
    }
    h += '<label class="c-nhan" for="vp_adg_mk">Mật khẩu của bạn</label>' +
      '<input class="c-o" id="vp_adg_mk" type="password" autocomplete="off" placeholder="Mật khẩu bạn vẫn dùng để đăng nhập"' + (L.gui ? ' disabled' : '') + '>' +
      '<div class="c-loi-o' + (L.loiMk ? '' : ' an') + '" id="vp_adg_mk_loi" role="alert">' + vpThoat_(L.loiMk || '') + '</div>' +
      '<div class="vp-ghi-mo">Gõ mật khẩu của chính bạn để xác nhận. Máy không cất mật khẩu.</div>' +
      '<div class="vp-tkm-nut-chinh">';
    if (L.mang) h += '<button type="button" class="vp-nut-chinh" data-adg="xem-lai" data-ma="' + vpThoat_(ma) + '"' + (L.gui ? ' disabled' : '') + '>🔄 Xem lại</button>';
    else h += '<button type="button" class="vp-nut-chinh" data-adg="gui-luu" data-ma="' + vpThoat_(ma) + '"' + (L.gui ? ' disabled' : '') + '>' +
      (L.gui ? '⏳ Đang lưu…' : '💾 Lưu') + '</button>';
    h += '</div><div class="vp-tkm-nut-phu"><button type="button" class="vp-nut" data-adg="thoi-luu"' + (L.gui ? ' disabled' : '') + '>Thôi</button></div></section>';
    return h;
  }
  function htmlKhoaQT_() {
    var maQT = Object.keys((typeof VP_CHUC_NANG !== 'undefined' && VP_CHUC_NANG) || {}).filter(adgLaChiQT_);
    return '<section class="c-the" id="vp_adg_chi_qt"><div class="vp-nhom-ten">Việc chỉ quản trị làm</div>' +
      maQT.map(function (ma) {
        return '<div class="vp-tkm-dong">🔒 <b>' + vpThoat_(adgTenViec_(ma)) + '</b></div>';
      }).join('') + '</section>';
  }

  /** Trả HTML cho VP_TRANG.ai_duoc_gi. */
  function ve() {
    var ve0 = veHienTai_();
    if (ve0 !== S.ve) { S.ve = ve0; quen_(); }
    if (!S.kq && !S.dang && !S.loi) lay_();
    if (!S.kq) {
      if (S.loi) return daiCu_() + '<div class="vp-loi">⚠️ ' + vpThoat_(S.loi) + '</div><button type="button" class="vp-nut" data-adg="thu-lai">🔄 Thử lại</button>';
      return daiCu_() + VP_CHO;
    }
    var kq = S.kq;
    if (S.luu) {
      var bL = bpCua_(kq, S.luu.ma);
      if (bL) return daiCu_() + htmlLuu_(kq, bL);
      S.luu = null;
    }
    var bMo = S.mo ? bpCua_(kq, S.mo) : null, coDoi = !!(bMo && coNhap_(bMo));
    var chiXem = !(kq.bo_phan || []).some(function (b) { return b.sua_duoc; });
    var h = daiCu_() + '<div class="vp-adg' + (coDoi ? ' vp-adg-co-day' : '') + '">' +
      '<p class="vp-adg-dau">' + (chiXem ? 'Xem mỗi bộ phận làm được gì.' : 'Chọn việc cho từng bộ phận.') + '</p>';
    if (kq.loi && kq.loi.length) h += '<div class="vp-cho">⚠ Có vài dòng trong bảng quyền chưa đúng — xem ở mục Sức khoẻ hệ.</div>';
    h += '<div class="vp-hang-nut vp-adg-quay"><button type="button" class="vp-nut" data-adg="thu-lai"' + (S.dang ? ' disabled' : '') + '>' +
      (S.dang ? '⏳ Đang lấy bản mới…' : '🔄 Lấy lại') + '</button></div>';
    h += (kq.bo_phan || []).map(function (b) { return htmlThe_(kq, b); }).join('');
    h += htmlKhoaQT_();
    h += '<div class="vp-adg-cuoi"><a class="c-nut phu" href="#tai-khoan-quyen">Chọn nhà máy cho từng người</a></div>';
    if (coDoi) {
      h += '<div class="vp-adg-day" role="region" aria-label="Thay đổi chưa lưu"><div class="vp-adg-day-trong">' +
        '<button type="button" class="vp-nut-chinh" data-adg="luu" data-ma="' + vpThoat_(bMo.ma) + '">💾 Lưu thay đổi</button>' +
        '<button type="button" class="vp-nut" data-adg="huy-nhap" data-ma="' + vpThoat_(bMo.ma) + '">Bỏ</button></div></div>';
    }
    h += '</div>';
    return h;
  }

  function bamGhi_(mk) {
    var kq = S.kq, L = S.luu; if (!kq || !L || L.gui) return;
    var b = bpCua_(kq, L.ma); if (!b) return;
    if (!mk) { L.loiMk = 'Gõ mật khẩu của bạn.'; vpVeLai_(); return; }
    if (!L.maYC) L.maYC = 'adg-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    var ma = String(b.ma).toLowerCase(), cur = curSec_(b, 'quyen'), curt = curSec_(b, 'quyen_truong');
    var body = { hanh_dong: 'q_bo_phan_luu', ma: ma, quyen: adgMapSangChuoi_(cur), quyen_truong: adgMapSangChuoi_(curt),
      dau_bang: kq.dau_bang, mat_khau: mk, ma_yeu_cau: L.maYC };
    L.gui = true; L.loi = ''; L.loiPhu = ''; L.loiMk = ''; L.mang = false;
    vpVeLai_();
    vpGoi_(body).then(function (kq2) {
      if (S.luu !== L) return;
      L.gui = false;
      if (kq2 && kq2.ok) {
        var maLuot = kq2.ma_luot || '', ten = b.ten;
        delete S.nhap[ma]; S.luu = null; S.mo = ''; S.them = {}; S.giu = {};
        if (typeof vpTKM !== 'undefined') { vpTKM.qd = null; vpTKM.qdLoi = ''; }
        lay_(); vpVeLai_();
        if (maLuot) tamDaXong_(ten, maLuot, mk);
        else if (typeof Chung !== 'undefined' && Chung.bao) Chung.bao('Không có gì thay đổi.');
        return;
      }
      if (kq2 && kq2.ma === 'HET_PHIEN') return;
      if (kq2 && kq2.ma === 'SAI_MAT_KHAU') { L.loiMk = kq2.loi || 'Mật khẩu không đúng. Chưa đổi gì. Gõ lại cho đúng.'; vpVeLai_(); return; }
      if (kq2 && kq2.ma === 'DA_DOI') {
        L.loi = kq2.loi || ''; L.loiPhu = 'Bản mới đã về. Phần bạn chọn vẫn giữ — xem lại rồi lưu.';
        lay_(); vpVeLai_(); return;
      }
      L.loi = (kq2 && (kq2.loi || kq2.message)) || 'Chưa lưu được. Bấm 💾 Lưu để thử lại.';
      vpVeLai_();
    }, function () {
      if (S.luu !== L) return;
      L.gui = false; L.mang = true; L.loi = ''; L.loiPhu = ''; L.loiMk = '';
      vpVeLai_();
    });
  }
  function daLuu_(kqFresh, b, maYC) {
    var bMoi = bpCua_(kqFresh, b.ma); if (!bMoi) return false;
    var cur = curSec_(b, 'quyen'), curt = curSec_(b, 'quyen_truong');
    return adgGiongMap_(cur, adgMapQuyen_(bMoi.quyen)) && adgGiongMap_(curt, adgMapQuyen_(bMoi.quyen_truong));
  }
  function xemLai_() {
    var L = S.luu; if (!L || L.gui) return;
    var b = bpCua_(S.kq, L.ma); if (!b) return;
    L.gui = true; L.loi = ''; L.loiPhu = ''; vpVeLai_();
    vpGoi_({ hanh_dong: 'q_doc' }).then(function (kq) {
      if (S.luu !== L) return;
      L.gui = false;
      if (!(kq && kq.ok)) { L.loi = 'Chưa kiểm được. Bấm Xem lại.'; vpVeLai_(); return; }
      if (daLuu_(kq, b, L.maYC)) {
        delete S.nhap[String(b.ma).toLowerCase()]; S.luu = null; S.kq = kq; S.mo = '';
        if (typeof vpTKM !== 'undefined') { vpTKM.qd = null; vpTKM.qdLoi = ''; }
        vpVeLai_();
        if (typeof Chung !== 'undefined' && Chung.bao) Chung.bao('Đã lưu xong.');
      } else {
        L.mang = false; L.loi = 'Chưa lưu. Bấm 💾 Lưu để gửi lại.';
        vpVeLai_();
      }
    }, function () {
      if (S.luu !== L) return;
      L.gui = false; L.loi = 'Chưa kiểm được. Bấm Xem lại.'; vpVeLai_();
    });
  }
  function tamDaXong_(ten, maLuot, mk) {
    if (typeof Chung === 'undefined' || !Chung.tam) {
      if (typeof Chung !== 'undefined' && Chung.bao) Chung.bao('Đã lưu thay đổi của ' + ten);
      return;
    }
    var dang = false;
    Chung.tam({
      tieu: 'Đã lưu thay đổi của ' + ten,
      than: '<p id="vp_adg_ht_cau">Người trong bộ phận ' + vpThoat_(ten) + ' nhận quyền mới ngay ở lần mở sau.</p>' +
        '<p class="vp-xong an" id="vp_adg_ht_bao" role="status"></p>' +
        '<div class="c-loi-o an" id="vp_adg_ht_loi" role="alert"></div>' +
        '<button type="button" class="c-nut phu" data-c="ht">↩ Hoàn tác</button>',
      thoi: 'Đóng',
      bam: function (ma, nut) {
        if (ma !== 'ht' || dang) return;
        dang = true;
        var maYC = 'adght-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
        var bao = vpEl_('vp_adg_ht_bao'), loi = vpEl_('vp_adg_ht_loi');
        if (loi) vpLop_(loi, 'an', true);
        vpGoi_({ hanh_dong: 'q_hoan_tac', ma_luot: maLuot, mat_khau: mk, ma_yeu_cau: maYC }).then(function (kq3) {
          dang = false;
          if (kq3 && kq3.ok) {
            var cau = vpEl_('vp_adg_ht_cau');
            if (cau) cau.style.display = 'none';
            if (bao) { bao.textContent = '✅ Đã trả lại như trước.'; vpLop_(bao, 'an', false); }
            if (nut && nut.style) nut.style.display = 'none';
            if (typeof vpTKM !== 'undefined') { vpTKM.qd = null; vpTKM.qdLoi = ''; }
            lay_();
          } else if (kq3 && kq3.ma === 'HET_PHIEN') { return; }
          else if (loi) { loi.textContent = (kq3 && (kq3.loi || kq3.message)) || 'Chưa hoàn tác được.'; vpLop_(loi, 'an', false); }
        }, function () {
          dang = false;
          if (loi) { loi.textContent = 'Chưa biết đã trả lại chưa. Kiểm tra lại rồi bấm Hoàn tác lần nữa.'; vpLop_(loi, 'an', false); }
        });
      }
    });
  }
  function xoaNhap_(ma) {
    if (S.luu) S.luu.maYC = '';
    var mk = String(ma).toLowerCase();
    delete S.nhap[mk];
    delete S.giu[mk + '|quyen']; delete S.giu[mk + '|quyen_truong'];
    vpVeLai_();
  }
  function moSua_(ma) {
    var kq = S.kq; if (!kq) return;
    var maMoi = String(ma || '').toLowerCase(), bpMoi = bpCua_(kq, maMoi);
    if (!bpMoi || !bpMoi.sua_duoc) return;
    var maCu = S.mo, bpCu = maCu ? bpCua_(kq, maCu) : null;
    if (maCu && maCu !== maMoi && bpCu && coNhap_(bpCu)) {
      var tenCu = bpCu.ten || maCu;
      var hoi = (typeof Chung !== 'undefined' && Chung.hoi) ? Chung.hoi({
        tieu: 'Bộ phận ' + tenCu + ' có thay đổi chưa lưu',
        noi: 'Bỏ thay đổi của ' + tenCu + ' rồi mở bộ phận khác, hay quay lại lưu?',
        lam: 'Quay lại lưu', thoi: 'Bỏ thay đổi'
      }) : Promise.resolve(true);
      hoi.then(function (quayLai) {
        if (quayLai || S.mo !== maCu) return;
        delete S.nhap[maCu]; S.mo = maMoi; S.them = {}; S.giu = {}; vpVeLai_();
      });
      return;
    }
    if (maCu && maCu !== maMoi) delete S.nhap[maCu];
    S.mo = maMoi; S.them = {}; S.giu = {}; vpVeLai_();
  }
  function dongSua_(ma) {
    var kq = S.kq; if (!kq) return;
    var maMoi = String(ma || '').toLowerCase(), b = bpCua_(kq, maMoi);
    if (S.mo !== maMoi) return;
    if (b && coNhap_(b)) {
      var hoi = (typeof Chung !== 'undefined' && Chung.hoi) ? Chung.hoi({
        tieu: 'Bỏ thay đổi chưa lưu của ' + (b.ten || maMoi) + '?',
        noi: 'Những gì bạn vừa bật tắt sẽ về như cũ.',
        lam: 'Quay lại lưu', thoi: 'Bỏ thay đổi'
      }) : Promise.resolve(true);
      hoi.then(function (quayLai) {
        if (quayLai || S.mo !== maMoi) return;
        delete S.nhap[maMoi]; S.mo = ''; S.them = {}; S.giu = {}; vpVeLai_();
      });
      return;
    }
    S.mo = ''; S.them = {}; S.giu = {}; vpVeLai_();
  }
  function bam_(ev) {
    var b = ev && ev.target && ev.target.closest ? ev.target.closest('[data-adg]') : null;
    if (!b || b.disabled) return;
    var v = b.getAttribute('data-adg');
    if (v === 'thu-lai') { S.loi = ''; S.kq = null; lay_(); return; }
    var kq = S.kq; if (!kq) return;
    if (v === 'xem-ten') {
      var ma = String(b.getAttribute('data-ma') || '').toLowerCase();
      if (S.xem[ma]) delete S.xem[ma]; else S.xem[ma] = 1;
      vpVeLai_(); return;
    }
    if (v === 'sua') { moSua_(b.getAttribute('data-ma')); return; }
    if (v === 'dong') { dongSua_(b.getAttribute('data-ma')); return; }
    if (v === 'them-viec') {
      var kk = String(b.getAttribute('data-bp') || '').toLowerCase() + '|' + String(b.getAttribute('data-sec') || '');
      if (S.them[kk]) { delete S.them[kk]; delete S.giu[kk]; }
      else { S.them[kk] = 1; S.giu[kk] = {}; }
      vpVeLai_(); return;
    }
    if (v === 'luu') {
      var maL = String(b.getAttribute('data-ma') || '').toLowerCase(), bp = bpCua_(kq, maL);
      if (!bp || !coNhap_(bp)) return;
      S.giu = {};
      S.luu = { ma: maL, maYC: '', gui: false, loi: '', loiPhu: '', loiMk: '', mang: false };
      vpVeLai_(); return;
    }
    if (v === 'huy-nhap') { xoaNhap_(b.getAttribute('data-ma')); return; }
    if (v === 'thoi-luu') { S.luu = null; vpVeLai_(); return; }
    if (v === 'gui-luu') { bamGhi_(vpGiaO_('vp_adg_mk')); return; }
    if (v === 'xem-lai') { xemLai_(); return; }
    if (v === 'muc') {
      var bpM = bpCua_(kq, b.getAttribute('data-bp'));
      if (!bpM || !bpM.sua_duoc) return;
      var sec = b.getAttribute('data-sec'), maV = b.getAttribute('data-ma'), muc = b.getAttribute('data-muc');
      var cur = curSec_(bpM, sec);
      cur[maV] = muc;
      if (S.luu) S.luu.maYC = '';
      vpVeLai_(); return;
    }
  }
  function doi_(ev) {
    var t = ev && ev.target;
    if (!t || typeof t.getAttribute !== 'function') return;
    var kq = S.kq; if (!kq) return;
    if (t.getAttribute('data-adg-cn') != null) {
      var bp = bpCua_(kq, t.getAttribute('data-bp')), sec = t.getAttribute('data-sec'), ma = t.value;
      if (!bp || !bp.sua_duoc) return;
      var cur = curSec_(bp, sec);
      var kk = khoaGiu_(bp, sec);
      var trongChinh = dsViecCuaBp_(kq, bp, sec).indexOf(ma) >= 0;
      var tuThem = t.getAttribute('data-adg-them') === '1' || (!!S.them[kk] && !trongChinh);
      if (t.checked) {
        if (!cur[ma]) cur[ma] = adgMucDau_(ma);
        if (cur[ma] === 'nha_may' && !adgMucCua_(ma).length) cur[ma] = adgMucDau_(ma);
        if (tuThem) ghiGiu_(bp, sec, ma, true);
      } else {
        delete cur[ma];
        if (tuThem) ghiGiu_(bp, sec, ma, true);
      }
      if (S.luu) S.luu.maYC = '';
      vpVeLai_(); return;
    }
    if (t.id === 'vp_adg_mk' && S.luu) { S.luu.loiMk = ''; vpBaoO_('vp_adg_mk', ''); return; }
  }

  var vung = typeof document !== 'undefined' && document.getElementById ? document.getElementById('vp_trang') : null;
  if (vung && typeof vung.addEventListener === 'function') {
    vung.addEventListener('click', bam_);
    vung.addEventListener('change', doi_);
    vung.addEventListener('input', doi_);
  }

  return { ve: ve, quen: quen_ };
})();
if (typeof window !== 'undefined') window.AiDuocGi = AiDuocGi;
