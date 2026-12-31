/**
 * VIỆC THÁNG — ba chặng Bảng công → Lương → Chốt, mỗi công ty đúng một nút; kèm thanh mục của trang công–lương (phiếu L4).
 * Chạy trong trang noibo.html: luật lấy nguyên của trang (lamPhan, lamPhanK, daGui, thieuChot, soMayCu, gioDaSang…), không viết luật mới.
 * Mọi việc khác của ô tháng cũ (oKy) nằm sau nút "Việc khác" của từng công ty, vẫn là chính các nút cũ.
 */
(function (goc) {
  'use strict';

  var KHOA_BANG = 'cl_viec_bang';
  var TAB = [['can', 'Cần làm'], ['cho', 'Đang chờ'], ['xong', 'Xong'], ['tat', 'Tất cả']];
  var ky = '', tab = '', tabDung = '', dangTim = false, soPH = null;

  function el(id) { return goc.document.getElementById(id); }
  function h(s) { return goc.Chung.thoat(s); }
  function cty() { var l = goc.trangThai.luoi; return l ? l.cong_ty : []; }
  function laQL() { return goc.chiLuongTuan(); }

  // ---------------- dạng bảng ----------------
  function coBang() { return goc.kieuLuoi(); }
  function dangBang() { return coBang() && goc.doc(KHOA_BANG) === '1'; }
  function xemBang() { goc.nho(KHOA_BANG, '1'); goc.KieuLuoi.moTrang('viec'); }
  function xemDanhSach() { goc.nho(KHOA_BANG, null); goc.KieuLuoi.moTrang('viec'); }

  // ---------------- tháng ----------------
  function cacThang() {
    var co = {};
    cty().forEach(function (c) { c.ky.forEach(function (k) { co[k.ky] = 1; }); });
    return Object.keys(co).sort().reverse();
  }
  /** Tháng mới nhất có số; chưa có gì thì tháng trước tháng này. */
  function thangMacDinh() {
    var moi = '';
    cty().forEach(function (c) { c.ky.forEach(function (k) { if ((k.co_file || k.co_luong) && k.ky > moi) moi = k.ky; }); });
    if (moi) return moi;
    var ds = cacThang(), nay = String((goc.trangThai.luoi || {}).hom_nay || '').substring(0, 7);
    var truoc = nay ? goc.kyLienTruoc(nay) : '';
    return ds.indexOf(truoc) >= 0 ? truoc : ds[0] || '';
  }
  function viTri(c, t) { for (var j = 0; j < c.ky.length; j++) if (c.ky[j].ky === t) return j; return -1; }
  function oTrong(c, t) { return { ky: t, co_file: false, _ct: c.chinh_thuc === true }; }
  /** Nút của tháng công ty chưa có ô: thêm ô rỗng (như nút "Gửi file tháng cũ hơn") rồi mở màn chọn file. */
  function taiThang(i, t) {
    var c = cty()[i];
    if (viTri(c, t) < 0) {
      var p = 0;
      while (p < c.ky.length && c.ky[p].ky > t) p++;
      c.ky.splice(p, 0, oTrong(c, t));
    }
    goc.moTai(i, viTri(c, t), 'tu_nhan');
  }

  // ---------------- một công ty đang ở đâu, việc tiếp là gì ----------------
  function nutGoi(chu, lam, phu) { return { chu: chu, lam: lam, phu: !!phu }; }
  /** Chưa có bảng công mà luật cũ (ô tháng, nút gửi file) vẫn cho người làm lương gửi file lương: vẫn "Đang chờ", thêm nút phụ. */
  function choBangCong(k, tai) {
    if (!goc.lamPhanK(k, 'luong')) return { tt: 'cho', cau: 'Chờ hành chính gửi bảng công', nut: null };
    return { tt: 'cho', cau: (k.co_file ? 'Bảng công chưa gửi xong.' : 'Chưa có bảng công.') + ' Có file lương thì gửi luôn được.', nut: nutGoi('📤 Gửi file lương', tai, true) };
  }
  /** Trả { tt: 'can' | 'cho' | 'xong', cau, nut }. `j` < 0 = công ty chưa có ô tháng này. */
  function viecChinh(c, i, k, j) {
    var ct = c.chinh_thuc === true;
    var tai = j < 0 ? 'ViecThang.taiThang(' + i + ',\'' + k.ky + '\')' : 'moTai(' + i + ',' + j + ',\'tu_nhan\')';
    var xl = j >= 0 && goc.XemLai && (k.co_file || k.co_luong) ? nutGoi('Xem lại', 'XemLai.moTu(' + i + ',' + j + ')') : null;
    var ra = function (tt, cau, nut) { return { tt: tt, cau: cau, nut: nut || null }; };
    if (!ct && k.thang_chot_luc) return ra('xong', 'Tháng này đã chốt.', xl);
    var co = c.ky.filter(function (x) { return x.co_file; });
    if (!k.co_file && co.length >= goc.GIU_KY && co.every(function (x) { return x.ky > k.ky; })) return ra('xong', 'Tháng này đã cũ, không nhận file nữa.');
    if (goc.lamPhan('cong')) {
      if (!k.co_file) return ra('can', 'Việc tiếp: gửi bảng công', nutGoi('📤 Gửi bảng công', tai));
      if (!goc.daGui(k, 'cong') || (ct && !goc.gioDaSang(k))) return ra('can', 'Việc tiếp: gửi bảng công mới nhất', nutGoi('📤 Gửi lên bảng công', 'guiBan(' + i + ',' + j + ',\'cong\',this)'));
    }
    if (ct) return goc.gioDaSang(k) ? ra('xong', 'Giờ đã sang tuyển dụng.', xl) : ra('cho', 'Chờ hành chính gửi bảng công', null);
    var chot = (k.cong_chot_phien || 0) > 0;
    if (goc.lamPhan('luong')) {
      if (!k.co_luong) return !k.co_file || !chot ? choBangCong(k, tai) : ra('can', 'Việc tiếp: gửi file lương', nutGoi('📤 Gửi file lương', tai));
      if (goc.soMayCu(k)) {
        return k.co_quy_tac && c.nguong_ok && chot ? ra('can', 'Việc tiếp: tính lại lương', nutGoi('Tính lại lương', 'tinhLuong(' + i + ',' + j + ',this)'))
          : ra('can', 'Số máy đã cũ. Bấm "Việc khác" để tính lại.');
      }
      if (!goc.daGui(k, 'luong')) return ra('can', 'Việc tiếp: gửi phiếu lương', nutGoi('📤 Gửi lên phiếu lương', 'guiBan(' + i + ',' + j + ',\'luong\',this)'));
      var thieu = goc.thieuChot(k);
      return thieu ? ra('cho', thieu) : ra('can', 'Việc tiếp: chốt tháng', nutGoi('Chốt tháng', 'chotThang(' + i + ',' + j + ',this)'));
    }
    if (goc.lamPhan('cong') || goc.coCV('xem_luong')) return ra('cho', k.co_luong && goc.daCB(k, 'luong') ? 'Chờ kế toán chốt tháng' : 'Chờ kế toán làm lương');
    return ra('cho', !k.co_file ? 'Chờ hành chính gửi bảng công' : 'Chờ kế toán làm lương');
  }
  /** Một đợt lương tuần: cùng cách một nút. */
  function viecTuan(c, i, n, jn) {
    var j = '\'n' + jn + '\'';
    if (n.co_luong && !goc.daGui(n, 'luong') && goc.lamPhan('luong')) return { tt: 'can', cau: 'Chưa gửi tới công nhân', nut: nutGoi('📤 Gửi lên phiếu lương', 'guiBan(' + i + ',' + j + ',\'luong\',this)') };
    if (!n.co_luong) {
      return goc.lamLuongTuan() ? { tt: 'can', cau: 'Chưa có phiếu lương', nut: nutGoi('📤 Gửi file lương', 'moKyNgan(' + i + ',' + jn + ')') }
        : { tt: 'cho', cau: 'Chờ kế toán gửi file', nut: null };
    }
    var xem = goc.coCV('xem_luong', 'ke_toan', 'quan_tri') ? nutGoi('Xem bảng lương', 'moXem(' + i + ',' + j + ',this)') : null;
    return goc.daGui(n, 'luong') ? { tt: 'xong', cau: 'Đã gửi tới công nhân', nut: xem } : { tt: 'cho', cau: 'Chờ kế toán gửi lên', nut: xem };
  }
  function cacTuan(c, t) {
    if (c.chinh_thuc || !Array.isArray(c.ky_ngan)) return [];
    return c.ky_ngan.map(function (n, jn) { return { n: n, jn: jn }; }).filter(function (x) {
      return x.n.thang_qt === t || (x.n.co_luong && !goc.daGui(x.n, 'luong') && goc.lamPhan('luong'));
    });
  }
  function xet(c, i, t) { return goc.theoCT(c, function () { return xetO(c, i, t); }); }   // chức vụ ở đúng công ty này
  function xetO(c, i, t) {
    var j = viTri(c, t), k = j < 0 ? oTrong(c, t) : c.ky[j];
    var chinh = viecChinh(c, i, k, j);
    var tuan = cacTuan(c, t).map(function (x) { return { n: x.n, jn: x.jn, v: viecTuan(c, i, x.n, x.jn) }; });
    var tt = chinh.tt === 'can' || tuan.some(function (x) { return x.v.tt === 'can'; }) ? 'can' : chinh.tt;
    return { k: k, j: j, chinh: chinh, tuan: tuan, tt: tt };
  }

  // ---------------- thắc mắc còn chưa trả lời ----------------
  function xemDuocTM() { return goc.coCV('quan_ly', 'truong_nhom', 'hanh_chinh', 'nhap_cong', 'ke_toan', 'quan_tri'); }
  function cauTM(so) { return 'Còn ' + so + ' thắc mắc chưa trả lời'; }
  /** Mở Thắc mắc chỉ còn đúng công ty này. */
  function xemThacMac(i) {
    var c = cty()[i], ph = goc.ph;
    ph.loc = 'can'; ph.mo = c.ma_ct; ph.ct = c.ma_ct; ph.tim = ''; ph.hm = '';
    el('timPH').value = '';
    if (goc.kieuLuoi()) goc.KieuLuoi.locPH(c.ma_ct, ''); else goc.moPH();
  }

  // ---------------- vẽ ----------------
  function dau(loai, chu, y) { return '<span class="c-dau ' + loai + '" title="' + h(y) + '">' + ({ xong: '✅', cho: '⏳', canh: '⚠', khoa: '🔒' })[loai] + ' ' + chu + '</span>'; }
  function chang(c, k) {
    var ct = c.chinh_thuc === true, ra = [];
    var congXong = k.co_file && (ct ? goc.gioDaSang(k) : goc.daGui(k, 'cong'));
    var congCu = k.co_file && !congXong && (k.cb_cong_phien || k.cong_chot_phien || 0) > 0;
    ra.push(dau(congXong ? 'xong' : congCu ? 'canh' : 'cho', 'Bảng công', congXong ? 'Bảng công đã gửi' : congCu ? 'Bảng công có bản mới chưa gửi' : 'Bảng công chưa gửi'));
    if (ct) return ra.join('') + '<span class="vt-ct-chu">Chỉ tính giờ</span><span></span>';
    if (goc.coCV('xem_luong', 'ke_toan', 'quan_tri')) {
      var lXong = k.co_luong && goc.daGui(k, 'luong'), lCu = k.co_luong && !lXong && (k.cb_luong_phien || 0) > 0;
      ra.push(dau(lXong ? 'xong' : lCu ? 'canh' : 'cho', 'Lương', lXong ? 'Phiếu lương đã gửi' : lCu ? 'Công nhân đang xem bản cũ' : 'Phiếu lương chưa gửi'));
    } else ra.push('<span></span>');
    if (k.thang_chot_luc) ra.push(dau('khoa', 'Đã chốt', 'Tháng đã chốt'));
    else ra.push(goc.coCV('xem_luong', 'ke_toan', 'quan_tri') ? dau('cho', 'Chốt', 'Tháng chưa chốt') : '<span></span>');
    return ra.join('');
  }
  function nutHTML(v, phu) {
    if (!v.nut) return '';
    return '<button type="button" class="c-nut' + (phu || v.nut.phu || v.nut.chu === 'Xem lại' ? ' phu' : '') + '" onclick="' + v.nut.lam + '">' + h(v.nut.chu) + '</button><div class="loi-o an"></div>';
  }
  /** Nút đã có ở dòng công ty thì ẩn bản trùng trong "Việc khác". */
  function boTrung(html, v) {
    if (!v.nut) return html;
    var lam = 'onclick="' + v.nut.lam + '"';
    html = html.split(lam).join(lam + ' data-trung="1"');
    if (v.nut.lam.indexOf('moTai(') === 0) html = html.split('<div class="nhom-ky tai-file">').join('<div class="nhom-ky tai-file" data-trung="1">');
    return html;
  }
  function theCT(c, i, x, t) { return goc.theoCT(c, function () { return theO(c, i, x, t); }); }
  function theO(c, i, x, t) {
    var k = x.k, soNguoi = k.so_nguoi || k.cong_so_nguoi, soTM = xemDuocTM() ? k.so_ph || 0 : 0;
    var canhCong = !c.chinh_thuc && k.cong_sau_luong === true && goc.coCV('xem_luong', 'ke_toan', 'quan_tri');
    var them = goc.nutQT(c, i) + (goc.guiCongKTDuoc(c) ? '<div class="ql">' + goc.mucCongKT(c, i) + '</div>' : '') + goc.nutKyNgan(c, i) +
      '<div class="cac-ky">' + goc.cacKyHien(c, i) + '</div>' + goc.nutThangCu(c, i);
    them = boTrung(them, x.chinh);
    x.tuan.forEach(function (w) { them = boTrung(them, w.v); });
    var lichSu = goc.LichSuGui && x.j >= 0 ? '<button type="button" class="rong" onclick="ViecThang.lichSuCT(' + i + ')">Lịch sử gửi tháng ' + h(goc.thangNam(t)) + '</button>' : '';
    return '<div class="the ct" data-ma="' + h(c.ma_ct) + '" data-tt="' + x.tt + '" data-tim="' + h(goc.DocFileLuong.chuanTenTra(c.ten + ' ' + c.ma_ct)) + '">' +
      '<div class="vt-hang">' +
        '<div class="vt-ten"><b>' + h(c.ten) + '</b><span class="vt-phu">' + (soNguoi ? soNguoi + ' người' : 'Chưa có file') + '</span></div>' +
        '<div class="vt-chang">' + chang(c, k) + '</div>' +
        '<div class="vt-viec"><p>' + h(x.chinh.cau) + '</p>' + (canhCong ? '<p class="vt-canh">⚠ Bảng công đổi sau khi gửi lương</p>' : '') +
          (soTM ? '<p class="vt-canh">⚠ ' + cauTM(soTM) + '</p>' : '') + '</div>' +
        '<div class="vt-lam">' + nutHTML(x.chinh) + (soTM ? '<button type="button" class="c-nut phu" onclick="ViecThang.xemThacMac(' + i + ')">Xem thắc mắc</button>' : '') + '</div>' +
        '<button type="button" class="c-nut phu dau-ct vt-them" aria-expanded="false" onclick="moCT(' + i + ')"><span class="mui">▸</span> Việc khác</button>' +
      '</div>' +
      x.tuan.map(function (w) {
        return '<div class="vt-tuan"><p><b>' + h(goc.nhanKyNgan(w.n)) + '</b><br>' + h(w.v.cau) + '</p><div class="vt-lam">' + nutHTML(w.v, true) + '</div></div>';
      }).join('') +
      '<div class="than-ct an">' + thongTin(c) + lichSu + them + '</div></div>';
  }
  /** Đầu thẻ cũ: mã, địa bàn, tóm tắt mọi tháng — nằm đầu phần "Việc khác". */
  function thongTin(c) {
    return '<p class="vt-tin"><span class="phu">Mã ' + h(c.ma_ct) + (c.dia_ban ? ' · ' + h(c.dia_ban) : '') + '</span>' +
      (c.chinh_thuc ? '<span class="phu">🏭 Chính thức — chỉ tính giờ, công nhân không xem</span>' : '') + '<span class="tom-ct">' + goc.tomCT(c) + '</span></p>';
  }
  function veDau(xs, thang) {
    var soViec = {};
    thang.forEach(function (t) { soViec[t] = cty().filter(function (c, i) { return xet(c, i, t).tt === 'can'; }).length; });
    el('vtDau').innerHTML = '<div class="c-dau-man"><h2 class="c-ten-man">Việc tháng</h2>' +
      '<select class="c-o vt-thang" id="vtThang" aria-label="Chọn tháng" onchange="ViecThang.chonThang(this.value)">' +
      thang.map(function (t) {
        return '<option value="' + h(t) + '"' + (t === ky ? ' selected' : '') + '>Tháng ' + h(goc.thangNam(t)) + (soViec[t] ? ' · ' + soViec[t] + ' việc' : '') + '</option>';
      }).join('') + '</select>' +
      (coBang() ? '<button type="button" class="c-nut phu" onclick="ViecThang.xemBang()">Xem dạng bảng</button>' : '') + '</div>';
    var dem = { can: 0, cho: 0, xong: 0, tat: xs.length };
    xs.forEach(function (x) { dem[x.tt]++; });
    tabDung = tab || (dem.can ? 'can' : dem.cho ? 'cho' : dem.xong ? 'xong' : 'tat');
    el('vtTab').innerHTML = TAB.map(function (m) {
      return '<button type="button" aria-pressed="' + (tabDung === m[0]) + '" onclick="ViecThang.chonTab(\'' + m[0] + '\')">' + m[1] + ' <b>' + dem[m[0]] + '</b></button>';
    }).join('');
    return dem;
  }
  function lopLoc() { el('luoi').className = 'vt-tab-' + (dangTim ? 'tat' : tabDung); }
  /** Vẽ danh sách từ trangThai.luoi đang có, không gọi máy chủ. Quản lý chỉ có lương tuần thì giữ màn riêng của họ. */
  function ve() {
    if (!goc.trangThai.luoi) return;
    if (goc.GuiLuong) goc.GuiLuong.veHoanTac();
    var khung = el('mLuoi');
    khung.classList.toggle('vt', !laQL());
    if (laQL()) { el('vtDau').innerHTML = ''; el('vtTab').innerHTML = ''; el('luoi').className = ''; goc.veLuoiQL(); return; }
    if (!cty().length) {
      el('vtDau').innerHTML = ''; el('vtTab').innerHTML = '';
      el('luoi').innerHTML = '<div class="bao cho">Tài khoản chưa được giao công ty nào — báo người quản trị.</div>';
      return;
    }
    if (cty().length === 1 && goc.trangThai.moCT === undefined) goc.trangThai.moCT = '';
    var thang = cacThang();
    if (thang.indexOf(ky) < 0) ky = thangMacDinh();
    var xs = cty().map(function (c, i) { return xet(c, i, ky); });
    var dem = veDau(xs, thang);
    el('luoi').innerHTML = cty().map(function (c, i) { return theCT(c, i, xs[i], ky); }).join('') +
      TAB.filter(function (m) { return m[0] !== 'tat' && !dem[m[0]]; }).map(function (m) {
        return '<p class="bao cho vt-rong vt-rong-' + m[0] + '">Không có công ty nào ở mục "' + m[1] + '".</p>';
      }).join('') +
      '<div id="khongCT" class="bao cho an">Không có công ty nào khớp.</div>';
    lopLoc();
    goc.locCT();
    goc.veMoCT();
  }
  function chonThang(t) { ky = t; tab = ''; ve(); }
  function chonTab(t) { tab = t; ve(); }
  /** locCT của trang gọi: đang gõ tìm thì tìm trong mọi công ty, không chỉ mục đang xem. */
  function locTim(q) { dangTim = !!q; if (tabDung && !laQL()) lopLoc(); }
  function lichSuCT(i) { var c = cty()[i]; goc.LichSuGui.mo({ ma_ct: c.ma_ct, ten: c.ten, ky: ky }); }

  /** Sang màn Việc tháng (đúng dạng đang chọn), không tải lại số nếu đã có. */
  function hienViec() {
    if (!goc.trangThai.luoi) { goc.taiLuoi(); return; }
    if (dangBang()) { goc.KieuLuoi.moTrang('viec'); return; }
    goc.hien('mLuoi');
    ve();
  }

  // ---------------- thanh mục ----------------
  function duocXem() { return goc.coCV('hanh_chinh', 'nhap_cong', 'xem_luong', 'ke_toan', 'quan_tri'); }
  function cacMuc() {
    var viec = duocXem() || laQL(), ra = [];
    if (viec) ra.push(['viec', '📋', 'Việc tháng']);
    if (duocXem() && goc.XemLai) ra.push(['xl', '🔎', 'Xem lại']);
    if (goc.coCV('quan_ly', 'truong_nhom', 'hanh_chinh', 'nhap_cong', 'ke_toan', 'quan_tri')) ra.push(['ph', '💬', 'Thắc mắc']);
    if (goc.coCK()) ra.push(['ck', '💸', 'Chuyển lương']);
    if (cacViecThem().length) ra.push(['them', '☰', 'Thêm']);
    return ra;
  }
  var MAN_MUC = { mLuoi: 'viec', mXL: 'xl', mPH: 'ph', mCK: 'ck', mThangN: 'them', mSo: 'them', mGio: 'them' };
  /** Gọi sau mỗi lần đổi màn: hiện thanh ở màn mà mục trỏ tới; màn gửi file, cách tính, sửa giờ thì ẩn. */
  function thanh(id) {
    var nav = el('clThanhMuc');
    if (!nav) return;
    var muc = goc.trangThai.tk ? cacMuc() : [];
    var dang = MAN_MUC[id] || '';
    if (id === 'mKL' && goc.KieuLuoi) {
      var t = goc.KieuLuoi.trangNay();
      dang = t === 'viec' || t === 'ph' || t === 'ck' ? t : 'them';
      if (goc.KieuLuoi.dangSua()) dang = '';
    }
    var an = !muc.length || !dang;
    nav.innerHTML = muc.map(function (m) {
      return '<button type="button" data-m="' + m[0] + '"' + (m[0] === dang ? ' aria-current="page"' : '') + '><span class="c-tm-hinh" aria-hidden="true">' + m[1] + '</span><span>' + m[2] + '</span>' +
        (m[0] === 'ph' && soPH ? '<span class="c-tm-so">' + soPH + '</span>' : '') + '</button>';
    }).join('');
    nav.classList.toggle('an', an);
    var b = goc.document.body;
    if (b && b.classList) { b.classList.toggle('cl-tm', !!muc.length); b.classList.toggle('c-co-thanh', !an); }
  }
  function demPH(n) {
    soPH = n || null;
    var nav = el('clThanhMuc');
    if (!nav || !nav.querySelector) return;
    var nut = nav.querySelector('[data-m="ph"]');
    if (!nut) return;
    var cu = nut.querySelector('.c-tm-so');
    if (cu) cu.remove();
    if (soPH) nut.insertAdjacentHTML('beforeend', '<span class="c-tm-so">' + soPH + '</span>');
  }
  /** Đang ở kiểu lưới mà còn ô chưa gửi thì hỏi trước khi rời. */
  function roi(lam) { if (goc.kieuLuoi()) goc.KieuLuoi.hoiRoi(lam); else lam(); }
  function bam(ma) {
    if (ma === 'them') { moThem(); return; }
    if (ma === 'viec') {
      if (goc.kieuLuoi()) roi(hienViec); else goc.taiLuoi();
      return;
    }
    if (ma === 'xl') { roi(function () { goc.XemLai.moMacDinh(); }); return; }
    if (ma === 'ph') {
      goc.boLocPH();
      if (goc.kieuLuoi()) goc.KieuLuoi.moTrang('ph'); else goc.moPH();
      return;
    }
    if (ma === 'ck') { if (goc.kieuLuoi()) goc.KieuLuoi.moTrang('ck'); else goc.moCK(); }
  }

  // ---------------- Thêm ----------------
  function cacViecThem() {
    var kt = goc.coCV('ke_toan', 'quan_tri'), luoi = goc.kieuLuoi(), ra = [];
    var them = function (ma, ten, cau) { ra.push({ ma: ma, ten: ten, cau: cau }); };
    var trang = function (ma, ten, cau) { if (luoi && goc.KieuLuoi.coTrang(ma)) them(ma, ten, cau); };
    if (kt) {
      them('thangn', 'File giờ Tháng N', 'Gộp giờ mọi công ty đã chốt tháng');
      them('gio', 'Giờ tuyển dụng', 'Lưu file giờ để tính tuyển dụng');
      them('solieu', 'Dữ liệu kế toán', 'Tải lương cả tháng, cả năm về máy');
    }
    if (duocXem() && goc.LichSuGui) them('lichsu', 'Lịch sử gửi', 'Ai gửi gì, lúc nào');
    trang('cong', 'Bảng công cả tháng', 'Giờ từng ngày, sửa giờ');
    trang('luong', 'Bảng lương cả tháng', 'Mọi người, mọi khoản tiền');
    trang('ct', 'Công ty', 'Tên, địa bàn, số công tối thiểu');
    trang('tk', 'Tài khoản', 'Ai được vào, làm được gì');
    trang('qt', 'Cách tính lương', 'Số dùng khi máy tính lương');
    trang('tru', 'Khoản trừ', 'Tạm ứng, lưu động, giảm trừ');
    trang('so', 'So máy với file', 'Chỗ máy tính lệch file kế toán');
    return ra;
  }
  function moThem() {
    var ds = cacViecThem();
    var than = ds.map(function (v) {
      return '<button type="button" class="c-hang" data-c="' + v.ma + '"><span><b>' + h(v.ten) + '</b><br><span class="vt-phu">' + h(v.cau) + '</span></span></button>';
    }).join('') + (!goc.kieuLuoi() && goc.coCV('ke_toan', 'quan_tri') ? '<p class="vt-phu">Mở trên máy tính để sửa công ty, cách tính lương.</p>' : '');
    var t = goc.Chung.tam({ tieu: 'Thêm', than: than, thoi: 'Đóng', bam: function (ma) { t.dong(false); viecThem(ma); } });
  }
  function viecThem(ma) {
    if (ma === 'lichsu') { chonLichSu(); return; }
    var luoi = goc.kieuLuoi();
    if (ma === 'solieu') { roi(function () { goc.moSo(); }); return; }
    if (ma === 'thangn') { if (luoi) goc.KieuLuoi.moTrang('thangn'); else goc.moThangN(); return; }
    if (ma === 'gio') { if (luoi) goc.KieuLuoi.moTrang('gio'); else goc.moGio(); return; }
    if (luoi) goc.KieuLuoi.moTrang(ma);
  }
  /** Chọn công ty, tháng rồi xem lịch sử gửi. */
  function chonLichSu() {
    if (!goc.trangThai.luoi) {
      goc.goi({ hanh_dong: 'kt_luoi', phien: goc.trangThai.phien }).then(function (kq) {
        if (!kq.ok) { goc.Chung.bao(kq.loi); return; }
        goc.chuanLuoi(kq); goc.trangThai.luoi = kq; chonLichSu();
      });
      return;
    }
    var thang = cacThang();
    if (!cty().length || !thang.length) { goc.Chung.bao('Chưa có công ty nào để xem lịch sử.'); return; }
    var chon = ky || thangMacDinh(), ma = '', t = '';
    var than = '<label class="c-nhan" for="vtLsCT">Công ty</label><select class="c-o" id="vtLsCT">' +
      cty().map(function (c) { return '<option value="' + h(c.ma_ct) + '">' + h(c.ten) + '</option>'; }).join('') + '</select>' +
      '<label class="c-nhan" for="vtLsThang">Tháng</label><select class="c-o" id="vtLsThang">' +
      thang.map(function (x) { return '<option value="' + h(x) + '"' + (x === chon ? ' selected' : '') + '>Tháng ' + h(goc.thangNam(x)) + '</option>'; }).join('') + '</select>';
    var hop = goc.Chung.tam({ tieu: 'Lịch sử gửi', than: than, lam: 'Xem lịch sử', kiem: function () {
      ma = el('vtLsCT').value || cty()[0].ma_ct; t = el('vtLsThang').value || chon; return true;
    } });
    hop.xong.then(function (co) {
      if (!co) return;
      var c = cty().filter(function (x) { return x.ma_ct === ma; })[0];
      if (c) goc.LichSuGui.mo({ ma_ct: c.ma_ct, ten: c.ten, ky: t });
    });
  }

  function xoa() { ky = ''; tab = ''; tabDung = ''; dangTim = false; soPH = null; ['vtDau', 'vtTab'].forEach(function (id) { el(id).innerHTML = ''; }); thanh('mDangNhap'); }

  goc.ViecThang = {
    xemThacMac: xemThacMac, cauTM: cauTM, ve: ve, hienViec: hienViec, dangBang: dangBang, xemBang: xemBang, xemDanhSach: xemDanhSach, chonThang: chonThang, chonTab: chonTab, locTim: locTim,
    taiThang: taiThang, lichSuCT: lichSuCT, thanh: thanh, demPH: demPH, bam: bam, xoa: xoa
  };
})(typeof window !== 'undefined' ? window : globalThis);
