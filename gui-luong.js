/**
 * GỬI LƯƠNG — hộp hỏi trước khi gửi, biên lai sau khi gửi, hoàn tác lần gửi vừa xong.
 * Chỉ dùng cho file lương (tháng, tuần). Bảng công vẫn đi hộp cũ (hoiGuiLen trong noibo.html).
 * Bản cũ chỉ giữ trong biến của trang, không cất vào máy; đăng xuất là xoá.
 *
 * Hoàn tác = gửi lại đúng bản cũ. Chỉ hiện nút khi chắc trả về được y như trước (xem duocHoanTac);
 * có một điều không chắc là ẩn. Bài chứng minh: kiem/hoantac-gui.test.mjs.
 * Đóng biên lai không mất đường hoàn tác: nút còn ở đầu màn Xem lại và dòng báo của Việc tháng (state.hoanTac, chỉ trong biến của trang).
 */
(function (goc) {
  'use strict';

  /** Loại đã qua bài kiểm so từng ô. Loại không chứng minh được thì để ngoài danh sách. */
  var HOAN_TAC_DUOC = ['thang', 'tuan'];
  /** Tiền cần chuyển còn ở hai trạng thái này = chưa ai cầm, chưa đồng nào đi. */
  var TIEN_CHUA_DI = ['chua', 'thieu_tk'];

  // dot: tăng khi đăng xuất, việc đang chờ của phiên cũ tự bỏ
  // hoanTac: 'mã|kỳ' → lần gửi còn hoàn tác được · lan: lần gửi mới nhất của 'mã|kỳ' · daHoan: 'mã|kỳ|phiên bản' đã hoàn tác xong
  var state = { dangGui: false, dangHoanTac: false, dot: 0, bienLai: null, hoanTac: {}, lan: {}, daHoan: {} };

  function C() { return goc.Chung; }
  function chu(s) { return String(s === null || s === undefined ? '' : s); }
  function tien(n) { return C().tien(n); }
  function chep(x) { return x === undefined || x === null ? x : JSON.parse(JSON.stringify(x)); }
  function thangNam(ky) { return typeof goc.thangNam === 'function' ? goc.thangNam(ky) : chu(ky); }
  function tenKy(ky) { return typeof goc.tenKyBatKy === 'function' ? goc.tenKyBatKy(ky) : chu(ky); }
  function kyCua(dt) { return dt.laKyNgan ? (dt.kyGui || dt.ky) : dt.ky; }
  function loaiCua(dt) { return dt.laKyNgan ? 'tuan' : 'thang'; }
  function nhanKy(dt) {
    return dt.laKyNgan ? 'kỳ ' + tenKy(dt.kyGui) + ' (tính vào ' + thangNam(dt.thang_qt) + ')' : 'tháng ' + thangNam(dt.ky);
  }
  function gioCua(luc) {
    var s = chu(luc);
    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s)) return s.substring(11, 16);
    var d = new Date();
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }
  function ngayGio(luc) {
    var m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}:\d{2})/.exec(chu(luc));
    return m ? m[3] + '/' + m[2] + '/' + m[1] + ' ' + m[4] : chu(luc);
  }
  function phien() { return goc.trangThai ? goc.trangThai.phien : ''; }
  function tenToi() { return goc.trangThai && goc.trangThai.tk ? chu(goc.trangThai.tk.ho_ten) : ''; }
  function laKeToan() { return typeof goc.coCV === 'function' && !!(goc.coCV('ke_toan') || goc.coCV('quan_tri')); }
  function baoO(id, loai, cau) { if (typeof goc.bao === 'function') goc.bao(id, loai, cau); }
  function thoat(s) { return C().thoat(s); }

  /** Dòng của công ty × kỳ trên lưới đang có (bản chép), hoặc null. */
  function dongLuoi(maCT, ky, ngan) {
    var luoi = goc.trangThai && goc.trangThai.luoi;
    var c = ((luoi && luoi.cong_ty) || []).filter(function (x) { return x && x.ma_ct === maCT; })[0];
    if (!c) return null;
    return chep(((ngan ? c.ky_ngan : c.ky) || []).filter(function (k) { return k && k.ky === ky; })[0] || null);
  }

  // ---------------- BẢN CŨ + TIỀN CẦN CHUYỂN ----------------

  /** Bản cũ màn soát đã tải sẵn — chỉ dùng khi đúng công ty, đúng kỳ, đúng lần gửi trang đang đứng trên. */
  function banCuTuManSoat(dt) {
    var ms = goc.ManSoat;
    var m = ms && typeof ms.banCuMeta === 'function' ? ms.banCuMeta() : null;
    var pb = Number(dt.phien_ban_ky) || 0;
    if (!m || !pb || m.ma_ct !== dt.ma_ct || m.ky !== kyCua(dt) || m.phien_ban !== pb || !m.nguoi || !m.nguoi.length) return null;
    return { nguoi: chep(m.nguoi), phien_ban: pb, nguon_luong: m.nguon_luong, canh_bao: m.canh_bao, so_hong: m.so_hong };
  }

  function docBanCu(maCT, ky) {
    return goc.goi({ hanh_dong: 'kt_doc_thang', phien: phien(), ma_ct: maCT, ky: ky }).then(function (r) {
      if (!r || !r.ok || !Array.isArray(r.nguoi)) return null;
      return { nguoi: chep(r.nguoi), phien_ban: Number(r.phien_ban) || 0, nguon_luong: chu(r.nguon_luong), canh_bao: chu(r.canh_bao), so_hong: Number(r.so_hong) || 0 };
    }, function () { return null; });
  }

  function docTien(maCT, ky) {
    return goc.goi({ hanh_dong: 'ct_ds', phien: phien(), ma_ct: maCT, ky: ky }).then(function (r) {
      if (!r || !r.ok || !Array.isArray(r.dong)) return null;
      return r.dong.map(function (x) {
        return { ma_chi: chu(x.ma_chi), so_tien: Number(x.so_tien) || 0, tt: chu(x.tt), ghi_chu: chu(x.ghi_chu), khong_con: x.khong_con === true, da_dong_y: x.da_dong_y === true };
      });
    }, function () { return null; });
  }

  /** Chưa ai cầm, chưa đồng nào đi, chưa khoản nào bị dồn sang kỳ khác. */
  function tienChuaDi(ds) {
    return !!ds && ds.every(function (x) { return TIEN_CHUA_DI.indexOf(x.tt) >= 0 && x.ghi_chu.indexOf('đã dồn sang') < 0; });
  }
  function theoMa(ds) {
    var m = {};
    ds.forEach(function (x) { m[x.ma_chi] = x; });
    return m;
  }
  /** Sau lần gửi: vẫn đúng từng ấy khoản, chưa ai cầm; khoản đã khoá từ trước không đổi số. */
  function tienKhop(truoc, sau) {
    if (!truoc || !sau || truoc.length !== sau.length || !tienChuaDi(sau)) return false;
    var m = theoMa(sau);
    return truoc.every(function (x) {
      var y = m[x.ma_chi];
      return !!y && (!x.khong_con || (y.khong_con && y.so_tien === x.so_tien));
    });
  }

  // ---------------- ĐIỀU KIỆN HOÀN TÁC ----------------

  /** Xét theo dòng trên lưới: bản đang có phải là bản công nhân đang xem, gửi từ file, tháng chưa chốt. */
  function dongChoPhep(dt, k, kThang) {
    if (HOAN_TAC_DUOC.indexOf(loaiCua(dt)) < 0 || !laKeToan() || !k) return false;
    var pb = Number(k.phien_ban) || 0;
    if (!pb || pb !== Number(dt.phien_ban_ky)) return false;
    var conTro = [k.cb_luong_phien, k.cb_cong_phien, k.cong_phien, k.cong_chot_phien];
    if (conTro.some(function (x) { return Number(x) !== pb; })) return false;
    if (k.nguon_luong !== 'file' || k.ban_ql || k.thang_chot_luc || k.gio_ly_do !== undefined || !(Number(k.so_nguoi) > 0)) return false;
    if (dt.laKyNgan && (k.thang_qt !== dt.thang_qt || (kThang && kThang.thang_chot_luc))) return false;
    return true;
  }

  /** Bản cũ lấy về đủ từng người, gửi lại được. */
  function banCuDu(old, k) {
    if (!old || !k || old.phien_ban !== Number(k.phien_ban) || old.canh_bao || old.so_hong || old.nguon_luong !== 'file') return false;
    if (old.nguoi.length !== Number(k.so_nguoi)) return false;
    return old.nguoi.every(function (n) {
      return !!(n && n.cccd_tra && n.cccd_nha_may && n.ten_hien && n.luong && typeof n.luong.thuc_linh === 'number' && n.cong && Array.isArray(n.cong.ca));
    });
  }

  /** Mọi điều phải đúng TRƯỚC khi gửi bản mới. */
  function truocGuiDuoc(chup) {
    return !!(chup && chup.thu && banCuDu(chup.old, chup.k) && tienChuaDi(chup.tien));
  }

  /** Câu trả lời của lần gửi có làm gì mà gửi lại bản cũ không xoá được không. */
  function lanGuiSach(r, chup) {
    if (!r || !r.ok || r.gui_len !== true || Number(r.phien_ban) !== chup.pbTruoc + 1) return false;
    if ((r.da_xoa_ky && r.da_xoa_ky.length) || r.tu_chot || (r.chong_ky && r.chong_ky.length)) return false;
    if ((r.da_thay_cong && r.da_thay_cong.length) || r.canh_bao_chi) return false;
    return !!r.chi && Number(r.chi.moi) === 0;          // có khoản tiền mới thì gửi lại bản cũ vẫn còn dòng thừa
  }

  function duocHoanTac(r, chup, tienSau) {
    return truocGuiDuoc(chup) && lanGuiSach(r, chup) && tienKhop(chup.tien, tienSau);
  }

  // ---------------- NÚT HOÀN TÁC CÒN LẠI SAU KHI ĐÓNG BIÊN LAI ----------------

  function khoaLan(ma, ky) { return ma + '|' + ky; }
  /** Có lần gửi mới cho đúng công ty, đúng kỳ: đường hoàn tác cũ hết nghĩa. Trả số thứ tự của lần này. */
  function lanMoi(khoa) {
    delete state.hoanTac[khoa];
    state.lan[khoa] = (state.lan[khoa] || 0) + 1;
    return state.lan[khoa];
  }
  function giuHoanTac(info, r, chup, tienSau) {
    state.hoanTac[khoaLan(info.ma_ct, info.ky)] = { info: info, r: r, chup: chup, tienSau: tienSau };
    veHoanTac();
  }
  /** Lần gửi còn hoàn tác được, hoặc null. Lưới cho thấy đã có bản mới hơn / đã chốt / không còn kỳ đó → ẩn. */
  function conHoanTac(khoa) {
    var m = state.hoanTac[khoa];
    if (!m || m.chup.daHoanTac || phien() !== m.chup.phien) return null;
    var k = dongLuoi(m.info.ma_ct, m.info.ky, m.info.laKyNgan);
    var kThang = m.info.laKyNgan ? dongLuoi(m.info.ma_ct, m.info.thang_qt, false) : null;
    if (!k || Number(k.phien_ban) > Number(m.r.phien_ban) || k.thang_chot_luc || (kThang && kThang.thang_chot_luc)) return null;
    return m;
  }
  function htmlHoanTac(ma, ky) {
    var m = conHoanTac(khoaLan(ma, ky));
    if (!m) return '';
    return '<button type="button" class="c-nut phu gl-hoantac" data-k="' + thoat(khoaLan(ma, ky)) + '" onclick="GuiLuong.hoanTacLai(this.getAttribute(\'data-k\'))">↩ Hoàn tác lần gửi ' +
      thoat(gioCua(m.r.nhap_luc)) + '</button>';
  }
  /** Vẽ lại mọi chỗ có nút: dòng báo ở Việc tháng, đầu màn Xem lại, thẻ "Đã gửi" của lượt nhiều file. */
  function veHoanTac() {
    var o = goc.document && goc.document.getElementById('vtHoanTac');
    if (o) {
      o.innerHTML = Object.keys(state.hoanTac).map(function (khoa) {
        var m = conHoanTac(khoa);
        return m ? '<div class="bao cho gl-ht"><span>Đã gửi lương ' + thoat(m.info.ten) + ', ' + thoat(m.info.nhan) + '.</span> ' + htmlHoanTac(m.info.ma_ct, m.info.ky) + '</div>' : '';
      }).join('');
    }
    if (goc.XemLai && typeof goc.XemLai.veHoanTac === 'function') goc.XemLai.veHoanTac();
    if (goc.nhieu && goc.nhieu.ds.length && typeof goc.veNhieu === 'function') goc.veNhieu();
  }
  function hoanTacLai(khoa) {
    var m = conHoanTac(khoa);
    if (!m) { veHoanTac(); return; }
    hoiHoanTac(m.info, m.r, m.chup, m.tienSau, null);
  }
  function daHoan(ma, ky, pb) { return !!state.daHoan[khoaLan(ma, ky) + '|' + pb]; }
  /** Lượt gửi nhiều file: không có biên lai, chỉ giữ đường hoàn tác khi đủ điều kiện y như gửi một file. */
  function ghiHoanTac(dt, r, chup) {
    var info = thongTin(dt), khoa = khoaLan(info.ma_ct, info.ky), lan = lanMoi(khoa), dot = state.dot;
    veHoanTac();
    if (!(truocGuiDuoc(chup) && lanGuiSach(r, chup))) return;
    docTien(info.ma_ct, info.ky).then(function (tienSau) {
      if (dot === state.dot && state.lan[khoa] === lan && duocHoanTac(r, chup, tienSau)) giuHoanTac(info, r, chup, tienSau);
    });
  }
  /** Gửi mà mất trả lời: không biết bản mới đã lên chưa → không giữ đường hoàn tác cũ. */
  function boHoanTac(dt) { lanMoi(khoaLan(dt.ma_ct, kyCua(dt))); veHoanTac(); }

  // ---------------- SO HAI BẢN ----------------

  function khoaNguoi(n) {
    var nm = chu(n.cccd_nha_may), tr = chu(n.cccd_tra);
    return nm || tr;
  }
  /** { doi, them, bot: [tên] } giữa bản cũ và file sắp gửi. */
  function soSanh(cu, moi) {
    var map = {}, thay = {}, ra = { doi: 0, them: 0, bot: [] };
    cu.forEach(function (p) { map[khoaNguoi(p)] = p; });
    var theoTra = {};
    cu.forEach(function (p) { if (p.cccd_tra) theoTra[p.cccd_tra] = p; });
    (moi || []).forEach(function (n) {
      var o = map[khoaNguoi(n)] || theoTra[n.cccd_tra];
      if (!o) { ra.them++; return; }
      thay[khoaNguoi(o)] = true;
      if (Number(o.luong && o.luong.thuc_linh) !== Number(n.luong && n.luong.thuc_linh)) ra.doi++;
    });
    cu.forEach(function (p) { if (!thay[khoaNguoi(p)]) ra.bot.push(chu(p.ten_hien || p.ten_nha_may)); });
    return ra;
  }
  function cauDoi(s) {
    var c = [];
    if (s.doi) c.push('Có ' + s.doi + ' người đổi số.');
    if (s.them) c.push('Thêm ' + s.them + ' người.');
    if (s.bot.length) c.push('Bớt ' + s.bot.length + ' người.');
    return c.length ? c.join(' ') : 'Không ai đổi số.';
  }
  function tongThucLinh(ds) {
    return Math.round(ds.reduce(function (t, n) { return t + (Number(n.luong && n.luong.thuc_linh) || 0); }, 0));
  }

  /** Người sẽ không có phiếu: máy soát thấy, cộng người đang có phiếu ở bản cũ mà file mới không còn. `soat` = kết quả SoatFile đã chạy (lượt nhiều file). */
  function nguoiMatPhieu(dt, kq, cu, soat) {
    var ds = [], da = {};
    function them(ten) {
      ten = chu(ten).trim();
      var k = ten.toLowerCase();
      if (!ten || da[k]) return;
      da[k] = 1;
      ds.push(ten);
    }
    var ms = goc.ManSoat;
    var r = soat || (ms && ms._state && ms._state.kq === kq ? ms.ketQua() : null);    // chỉ tin kết quả soát của đúng file này
    ((r && r.nenXem) || []).forEach(function (m) {
      var mat = m.ma === 'chi_co_bang_luong' || m.ma === 'chi_co_cham_cong' || (m.ma === 'thang_truoc_khong_co' && !dt.laKyNgan);
      if (!mat) return;
      if (m.ds && m.ds.length) m.ds.forEach(function (d) { them(d.ten); });
      else them(m.ten);
    });
    if (cu) soSanh(cu.nguoi, kq.nguoi).bot.forEach(them);
    return ds;
  }
  function cauMat(ds) {
    var dau = ds.slice(0, 6);
    return '⚠ ' + ds.length + ' người sẽ không có phiếu lương: ' + dau.join(', ') +
      (ds.length > dau.length ? ' và ' + (ds.length - dau.length) + ' người nữa' : '');
  }

  // ---------------- HỘP HỎI TRƯỚC KHI GỬI ----------------

  function chuaGui() { baoO('taiBao', 'cho', 'Chưa gửi gì. Muốn gửi thì bấm nút 📤 Gửi lần nữa.'); }

  /** Đoán trước (chưa hỏi tiền) lần này có hoàn tác được không, để câu cuối hộp nói đúng. */
  function doanHoanTac(dt, kq, cu) {
    if ((dt.ky_xoa || []).length) return false;
    var k = dongLuoi(dt.ma_ct, kyCua(dt), dt.laKyNgan);
    var kThang = dt.laKyNgan ? dongLuoi(dt.ma_ct, dt.thang_qt, false) : null;
    if (!dongChoPhep(dt, k, kThang)) return false;
    return !cu || (banCuDu(cu, k) && !soSanh(cu.nguoi, kq.nguoi).them);
  }

  function hoiGuiChinh(dt, kq) {
    var cu = banCuTuManSoat(dt);
    var soMoi = kq.nguoi.length, tienMoi = kq.tong.tong_thuc_linh;
    var xoa = dt.ky_xoa || [];
    var tenXoa = xoa.length ? goc.chuXoa(xoa) : '';
    var bang = [
      { ten: 'Người', sau: String(soMoi) },
      { ten: 'Thực lĩnh', sau: tien(tienMoi) }
    ];
    if (cu) { bang[0].truoc = String(cu.nguoi.length); bang[1].truoc = tien(tongThucLinh(cu.nguoi)); }

    var noi = '';
    if (!(Number(dt.phien_ban_ky) > 0)) noi = 'Lần đầu gửi ' + (dt.laKyNgan ? 'kỳ này.' : 'tháng này.');
    else if (dt.cb) noi = 'Thay bản công nhân đang xem (gửi ' + ngayGio(dt.cb) + ').';

    var muc = [];
    var ktt = kq.nguoi.filter(function (n) { return n.ky_nhan === 'KTT'; }).map(function (n) { return n.ten_hien; });
    if (ktt.length) {
      muc.push('⚠ ' + ktt.length + ' người có chữ KTT ở cột Ký nhận sẽ bị ẩn khỏi trang công nhân: ' +
        ktt.slice(0, 8).join(', ') + (ktt.length > 8 ? '…' : ''));
    }
    if (goc.trangThai.kiemTuyen && goc.lechTuyen().khac.length) {
      muc.push('⚠ ' + goc.lechTuyen().khac.length + ' người ghi người tuyển khác hệ tuyển dụng. Muốn sửa trước khi gửi: bấm Thôi rồi ✅ Lấy theo hệ tuyển dụng.');
    }
    if (xoa.length) {
      muc.push('⚠ Mỗi công ty chỉ giữ ' + goc.GIU_KY + ' tháng: gửi ' + nhanKy(dt) + ' sẽ XOÁ ' + tenXoa +
        ' — công nhân không tra được tháng đó nữa, phản hồi của tháng đó cũng mất. File Excel gốc vẫn ở máy anh/chị.');
    }
    var cauDs = [];
    if (cu) cauDs.push(cauDoi(soSanh(cu.nguoi, kq.nguoi)));
    cauDs.push('Công nhân xem được ngay.');
    cauDs.push(doanHoanTac(dt, kq, cu) ? 'Gửi nhầm thì hoàn tác được tới khi đóng trang.' : 'Gửi nhầm thì gửi lại file đúng.');

    var hop = {
      tieu: 'Gửi lương ' + dt.ten + ', ' + nhanKy(dt) + '?',
      noi: noi,
      bang: bang,
      ds: { cau: cauDs.join(' '), muc: muc },
      lam: xoa.length ? '📤 Gửi và xoá ' + tenXoa : '📤 Gửi cho ' + soMoi + ' người',
      thoi: 'Thôi',
      nguy: xoa.length > 0
    };
    var mat = nguoiMatPhieu(dt, kq, cu);
    if (mat.length) { hop.canh = cauMat(mat); hop.tich = 'Tôi đã xem'; }
    var dot = state.dot;
    C().hoi(hop).then(function (ok) {
      if (dot !== state.dot) return;
      if (ok) goc.guiLenFile(xoa, false); else chuaGui();
    });
  }

  /** File lương tháng mà trông như file lương tuần: hỏi trước. Vẫn làm tháng thì sang hộp gửi như thường. */
  function hoiNghi(dt, kq, nghi) {
    var dot = state.dot;
    C().hoiChon({
      tieu: 'File này trông như lương tuần',
      noi: nghi,
      ds: [{ ma: 'tuan', chu: '📅 Lưu làm lương tuần' }, { ma: 'thang', chu: 'Vẫn lưu làm tháng' }],
      thoi: 'Thôi'
    }).then(function (ma) {
      if (dot !== state.dot) return;
      if (ma === 'tuan') { goc.chuyenKyNgan(); return; }
      if (ma === 'thang') { dt.daHoiNham = true; hoiGuiChinh(dt, kq); return; }
      chuaGui();
    });
  }

  function moHop() {
    var dt = goc.trangThai.dangTai, kq = goc.trangThai.kqDoc;
    if (!dt || !kq || !kq.ok) return;
    if (state.dangGui) { C().bao('Đang gửi rồi — đợi một chút.'); return; }
    var nghi = !dt.laKyNgan && !dt.sua_luoi && !dt.daHoiNham ? goc.cauNghiKyNgan(kq, dt) : '';
    if (nghi) hoiNghi(dt, kq, nghi);
    else hoiGuiChinh(dt, kq);
  }

  // ---------------- QUANH CÚ GỬI ----------------

  /** false = đang gửi dở, đừng gửi thêm. */
  function batDauGui() {
    if (state.dangGui) return false;
    state.dangGui = true;
    return true;
  }
  function xongGui() { state.dangGui = false; }

  /** Chụp mọi thứ cần TRƯỚC khi gửi bản mới: bản công nhân đang xem và tiền cần chuyển. Không bao giờ chặn việc gửi. */
  function chupTruocGui(dt) {
    var ky = kyCua(dt);
    var chup = {
      ma_ct: dt.ma_ct, ky: ky, pbTruoc: Number(dt.phien_ban_ky) || 0, phien: phien(),
      k: dongLuoi(dt.ma_ct, ky, dt.laKyNgan), thu: false, old: banCuTuManSoat(dt), tien: null, daHoanTac: false
    };
    chup.thu = dongChoPhep(dt, chup.k, dt.laKyNgan ? dongLuoi(dt.ma_ct, dt.thang_qt, false) : null);
    var viec = [];
    if (chup.pbTruoc && !chup.old) viec.push(docBanCu(chup.ma_ct, ky).then(function (o) { chup.old = o && o.phien_ban === chup.pbTruoc ? o : null; }));
    if (chup.thu) viec.push(docTien(chup.ma_ct, ky).then(function (t) { chup.tien = t; }));
    function tra() { return chup; }
    return Promise.all(viec).then(tra, tra);
  }

  // ---------------- BIÊN LAI ----------------

  function dongTuChot(t) {
    if (!t) return [];
    if (!t.ok) return ['⚠ Tháng chưa tự chốt: ' + chu(t.loi) + ' Báo kế toán.'];
    var s = t.chot_lai ? 'Đã chốt lại tháng theo bản mới' : 'Đã tự chốt tháng';
    if (t.gio && t.gio.ok) s += ', giờ đã sang hệ tuyển dụng.';
    else s += ' — ⚠ giờ chưa sang hệ tuyển dụng: ' + chu(t.gio ? t.gio.loi : 'chưa có kết quả.') + ' Báo kế toán.';
    return ['🔒 ' + s];
  }
  /**
   * Máy chủ trả `lech` cho cả khoản chưa ai chuyển (người không còn trong bảng mới) — tên ô `da_chuyen` lúc đó chỉ là số đã lập.
   * Chỉ nói "đã chuyển" khi đọc lại tiền thấy khoản đó `xong`; chưa đọc được thì không đoán.
   */
  function dongKhoiChi(r, tienSau) {
    var ra = [], theo = tienSau ? theoMa(tienSau) : {};
    ((r.chi && r.chi.lech) || []).forEach(function (x) {
      var chenh = Number(x.so_moi) - Number(x.da_chuyen);
      var tt = theo[chu(x.ma_chi)] ? theo[chu(x.ma_chi)].tt : '';
      if (tt !== 'xong') {
        var dau = '⚠ ' + chu(x.ho_ten) + ': ' + (Number(x.so_moi) ? 'bảng mới ' + tien(x.so_moi) + ', đã lập ' + tien(x.da_chuyen)
          : 'không còn trong bảng mới, đã lập ' + tien(x.da_chuyen));
        ra.push(dau + (TIEN_CHUA_DI.indexOf(tt) >= 0 ? ' nhưng chưa chuyển đồng nào.' : '. Mở 💸 Chuyển lương để kiểm.'));
      } else if (chenh > 0) {
        ra.push('⚠ ' + chu(x.ho_ten) + ': đã chuyển ' + tien(x.da_chuyen) + ', bảng mới ' + tien(x.so_moi) +
          '. Còn thiếu ' + tien(chenh) + ' — đóng bảng này rồi bấm Tạo lần chuyển thêm.');
      } else {
        ra.push('⚠ ' + chu(x.ho_ten) + ': đã chuyển thừa ' + tien(-chenh) +
          (Number(x.so_moi) ? ' (đã lập ' + tien(x.da_chuyen) + ', bảng mới ' + tien(x.so_moi) + ')' : ' — không còn trong bảng mới'));
      }
    });
    if (r.canh_bao_chi) ra.push('⚠ ' + chu(r.canh_bao_chi));
    return ra;
  }

  function hienBienLai(tuyChon) {
    state.bienLai = C().bienLai(tuyChon);
    return state.bienLai;
  }
  function dong(bl) { if (bl && bl.dong) bl.dong(); }

  /** Mở màn xem bản đã gửi: màn Xem lại (khi có), không thì màn xem cũ của trang. */
  function xemLai(info) {
    if (goc.XemLai && typeof goc.XemLai.mo === 'function') { goc.XemLai.mo(info.ma_ct, info.ky); return; }
    var ds = (goc.trangThai.luoi && goc.trangThai.luoi.cong_ty) || [], i = 0, j = -1;
    while (i < ds.length && ds[i].ma_ct !== info.ma_ct) i++;
    var cot = ds[i] ? ((info.laKyNgan ? ds[i].ky_ngan : ds[i].ky) || []) : [];
    for (var x = 0; x < cot.length; x++) if (cot[x].ky === info.ky) { j = info.laKyNgan ? 'n' + x : x; break; }
    if (j === -1 || typeof goc.moXem !== 'function') { goc.taiLuoi(); return; }
    var loi = { textContent: '', classList: { add: function () {}, remove: function () { if (loi.textContent) C().bao(loi.textContent); } } };
    goc.moXem(i, j, { textContent: '', disabled: false, nextElementSibling: loi });
  }
  function nutXemLai(info, layBL) {
    return { chu: 'Xem lại', lam: function () { dong(layBL()); xemLai(info); } };
  }

  function thongTin(dt) {
    return { ma_ct: dt.ma_ct, ten: dt.ten, ky: kyCua(dt), thang_qt: dt.laKyNgan ? dt.thang_qt : '', laKyNgan: !!dt.laKyNgan, nhan: nhanKy(dt) };
  }
  function dongDau(info, luc) { return info.ten + ', ' + info.nhan + ' · ' + gioCua(luc) + ' · ' + tenToi(); }

  function bienLaiThanhCong(dt, kq, r, chup) {
    var info = thongTin(dt), dot = state.dot, khoa = khoaLan(info.ma_ct, info.ky), lan = lanMoi(khoa);
    veHoanTac();
    function hien(tienSau) {
      if (dot !== state.dot) return;
      var duoc = duocHoanTac(r, chup, tienSau);
      if (duoc && state.lan[khoa] === lan) giuHoanTac(info, r, chup, tienSau);
      var dong1 = [dongDau(info, r.nhap_luc)];
      if (chup && chup.old) {
        var s = soSanh(chup.old.nguoi, kq.nguoi), c = cauDoi(s);
        dong1.push(s.doi || s.them || s.bot.length ? 'So với bản trước: ' + c.replace(/^Có /, '') : 'Không ai đổi số so với bản trước.');
      }
      if (r.gio_theo_file) dong1.push('Giờ theo file (khác bảng công hành chính đã gửi).');
      else if (!info.laKyNgan) {
        dong1.push('Bảng công công nhân xem cũng theo file này' + (r.doi_gio ? ' (' + r.doi_gio + ' người đổi giờ so với bảng công trước)' : '') + '.');
      }
      if (r.da_xoa_ky && r.da_xoa_ky.length) dong1.push('Đã xoá ' + goc.chuXoa(r.da_xoa_ky) + ' (giữ ' + goc.GIU_KY + ' tháng).');
      dong1 = dong1.concat(dongTuChot(r.tu_chot), dongKhoiChi(r, tienSau));
      if (!duoc && chup && chup.pbTruoc) dong1.push('Lần này không hoàn tác được. Gửi nhầm thì gửi lại file đúng.');
      var bl = null, nuts = [];
      if (duoc) nuts.push({ chu: '↩ Hoàn tác', lam: function () { hoiHoanTac(info, r, chup, tienSau, bl); } });
      nuts.push(nutXemLai(info, function () { return bl; }));
      bl = hienBienLai({ cau: '✅ Đã gửi ' + r.so_nguoi + ' người · ' + tien(r.tong_thuc_linh), dong: dong1, nut: nuts });
    }
    if ((truocGuiDuoc(chup) && lanGuiSach(r, chup)) || (r.chi && r.chi.lech && r.chi.lech.length)) docTien(info.ma_ct, info.ky).then(hien);
    else hien(null);
  }

  // ---------------- HOÀN TÁC ----------------

  /** Người của bản cũ, gắn lại tên tra cứu đúng chỗ như bộ đọc file làm (kt_doc_thang không gửi ten_tra). */
  function nguoiHoanTac(nguoiCu) {
    return nguoiCu.map(function (n) {
      var x = {};
      Object.keys(n).forEach(function (k) {
        x[k] = chep(n[k]);
        if (k === 'cccd_tra') x.ten_tra = goc.DocFileLuong.bienTheTen(n.ten_hien);
      });
      return x;
    });
  }
  function dungGoiHoanTac(info, r, old) {
    return {
      hanh_dong: 'kt_luu_nhap', phien: phien(), ma_ct: info.ma_ct, ky: info.ky,
      thang_qt: info.laKyNgan ? info.thang_qt : undefined,
      phien_ban_ky: Number(r.phien_ban), ten_file: 'Hoàn tác lần gửi ' + gioCua(r.nhap_luc),
      nguoi: nguoiHoanTac(old.nguoi), gui_len: true, dong_y_gio: true
    };
  }

  function hoiHoanTac(info, r, chup, tienSau, bl) {
    if (state.dangHoanTac || chup.daHoanTac || phien() !== chup.phien) return;
    state.dangHoanTac = true;
    var dot = state.dot;
    var soCu = chup.old.nguoi.length, tienCu = tongThucLinh(chup.old.nguoi);
    var hop = {
      tieu: 'Hoàn tác lần gửi lúc ' + gioCua(r.nhap_luc) + '?',
      noi: 'Công nhân sẽ xem lại đúng số của bản trước.',
      bang: [
        { ten: 'Người', truoc: String(r.so_nguoi), sau: String(soCu) },
        { ten: 'Thực lĩnh', truoc: tien(r.tong_thuc_linh), sau: tien(tienCu) }
      ],
      lam: '↩ Hoàn tác',
      thoi: 'Thôi'
    };
    // lời "Tôi đồng ý" gắn với từng lần gửi: gửi lại (kể cả bản cũ) thì công nhân phải bấm lại
    // nút sống tới khi đóng trang, có người bấm đồng ý sau lần gửi mà trang này không biết → luôn nhắc
    hop.ds = { cau: 'Ai đã bấm “Tôi đồng ý” thì cần bấm lại.', muc: [] };
    function thoi() { state.dangHoanTac = false; }
    C().hoi(hop).then(function (ok) {
      if (!ok || dot !== state.dot) { thoi(); return; }
      // từ lúc gửi tới giờ có thể đã có người chuyển tiền: hỏi lại ngay trước khi ghi
      docTien(info.ma_ct, info.ky).then(function (nay) {
        if (dot !== state.dot) return;
        if (!nay) { thoi(); C().bao('Chưa hoàn tác: không kiểm được tiền. Kiểm mạng rồi bấm ↩ Hoàn tác lại.'); return; }
        if (!tienKhop(tienSau, nay)) {
          thoi(); chup.daHoanTac = true; dong(bl); veHoanTac();
          chuaHoanTac(info, 'Tiền của kỳ này đã có người chuyển hoặc đã đổi. Muốn sửa thì gửi lại file đúng.');
          return;
        }
        dong(bl);
        guiHoanTac(info, r, chup, dot);
      });
    });
  }

  function chuaHoanTac(info, cau) {
    baoO('luoiBao', 'do', (cau.indexOf('Chưa hoàn tác') >= 0 ? '' : '<b>Chưa hoàn tác.</b> ') + thoat(cau));
    var bl = null;
    bl = hienBienLai({ loi: true, cau: 'Chưa hoàn tác.', dong: [cau], nut: [nutXemLai(info, function () { return bl; })] });
  }

  function guiHoanTac(info, r, chup, dot) {
    var goiTin = dungGoiHoanTac(info, r, chup.old);
    baoO('luoiBao', 'cho', '⏳ Đang hoàn tác lần gửi… Đừng đóng trang.');
    goc.goi(goiTin, 120).then(function (kq) {
      if (dot !== state.dot) return;
      state.dangHoanTac = false;
      if (kq && kq.ok) {
        chup.daHoanTac = true;
        state.daHoan[khoaLan(info.ma_ct, info.ky) + '|' + r.phien_ban] = true;
        veHoanTac();
        kiemTraVe(info, chup).then(function (khop) { if (dot === state.dot) baoDaHoanTac(info, chup, kq, khop); });
        return;
      }
      if (kq && kq.ma === 'TAM') { chup.daHoanTac = true; veHoanTac(); mangDut(info, Number(r.phien_ban), 'hoan_tac'); return; }
      if (kq && kq.ma === 'DA_DOI') { chup.daHoanTac = true; veHoanTac(); chuaHoanTac(info, 'Người khác vừa gửi bản mới hơn. Chưa hoàn tác.'); return; }
      chuaHoanTac(info, chu(kq && kq.loi) || 'Chưa nhận được trả lời. Đợi một chút rồi mở lại trang.');
    });
  }

  /** Đọc lại bản vừa trả về, so với bản cũ đã giữ. false = có chỗ chắc chắn khác; không đọc được thì coi như chưa phát hiện gì. */
  function kiemTraVe(info, chup) {
    return Promise.all([docBanCu(info.ma_ct, info.ky), docTien(info.ma_ct, info.ky)]).then(function (kq) {
      var ban = kq[0], t = kq[1];
      if (ban && JSON.stringify(ban.nguoi) !== JSON.stringify(chup.old.nguoi)) return false;
      if (t) {
        var m = theoMa(t);
        if (t.length !== chup.tien.length || chup.tien.some(function (x) {
          var y = m[x.ma_chi];
          return !y || y.so_tien !== x.so_tien || y.khong_con !== x.khong_con;
        })) return false;
      }
      return true;
    }, function () { return true; });
  }

  function baoDaHoanTac(info, chup, kq, khop) {
    var soCu = chup.old.nguoi.length, tienCu = tongThucLinh(chup.old.nguoi);
    var dong1 = [dongDau(info, kq.nhap_luc), 'Bản trước: ' + soCu + ' người · ' + tien(tienCu) + '. Công nhân xem được ngay.'];
    if (!khop) dong1.push('⚠ Có chỗ chưa giống hẳn bản trước. Bấm Xem lại để kiểm, cần thì gửi lại file đúng.');
    var cau = khop ? '✅ Đã hoàn tác' : '⚠ Đã gửi lại bản trước, cần kiểm';
    baoO('luoiBao', khop ? 'xanh' : 'do', (khop ? '↩ Đã hoàn tác lần gửi' : '⚠ Đã gửi lại bản trước, cần kiểm') + ': ' +
      thoat(info.ten) + ' ' + thoat(info.nhan) + ' — ' + soCu + ' người, ' + tien(tienCu) + '.');
    var bl = null;
    bl = hienBienLai({ cau: cau, dong: dong1, nut: [nutXemLai(info, function () { return bl; })] });
    var mn = goc.document.getElementById('mNhieu');
    if (mn && !mn.classList.contains('an') && goc.nhieu && goc.nhieu.ds.length) goc.veNhieu();   // đang ở lượt nhiều file: ở lại, còn nhà máy khác
    else if (typeof goc.taiLuoiGiuBao === 'function') goc.taiLuoiGiuBao(goc.document.getElementById('luoiBao').innerHTML);
    if (typeof goc.lenTrangCongNhan === 'function') goc.lenTrangCongNhan();
  }

  // ---------------- MẤT MẠNG ----------------

  /** Cú gửi (hoặc hoàn tác) mất trả lời: không biết đã tới chưa. `pbTruoc` = số lần gửi trước cú này. */
  function mangDut(info, pbTruoc, viec) {
    var bl = null;
    bl = hienBienLai({
      loi: true,
      cau: viec === 'hoan_tac' ? 'Chưa biết đã hoàn tác chưa.' : 'Chưa biết đã gửi chưa.',
      dong: [info.ten + ', ' + info.nhan + '. Mất mạng giữa chừng. Kiểm mạng rồi bấm Xem lại.'],
      nut: [{ chu: 'Xem lại', chinh: true, lam: function () { dong(bl); kiemDaToi(info, pbTruoc, viec); } }]
    });
  }
  function bienLaiLoiMang(dt, chup) {
    boHoanTac(dt);
    mangDut(thongTin(dt), chup ? chup.pbTruoc : Number(dt.phien_ban_ky) || 0, 'gui');
  }

  function kiemDaToi(info, pbTruoc, viec) {
    var dot = state.dot;
    goc.goi({ hanh_dong: 'kt_luoi', phien: phien() }).then(function (kq) {
      if (dot !== state.dot) return;
      var bl = null;
      var lai = { chu: 'Xem lại', chinh: true, lam: function () { dong(bl); kiemDaToi(info, pbTruoc, viec); } };
      if (!kq || !kq.ok) {
        bl = hienBienLai({ loi: true, cau: 'Chưa kiểm được.', dong: ['Kiểm mạng rồi bấm Xem lại.'], nut: [lai] });
        return;
      }
      var c = (kq.cong_ty || []).filter(function (x) { return x.ma_ct === info.ma_ct; })[0];
      var k = c ? ((info.laKyNgan ? c.ky_ngan : c.ky) || []).filter(function (x) { return x.ky === info.ky; })[0] : null;
      if (!k || !(Number(k.phien_ban) > pbTruoc)) {
        bl = hienBienLai({
          loi: true,
          cau: viec === 'hoan_tac' ? 'Chưa thấy hoàn tác.' : 'Chưa thấy bản này tới.',
          dong: [viec === 'hoan_tac' ? 'Đợi 1 phút rồi bấm Xem lại. Vẫn vậy thì gửi lại file đúng.'
                                     : 'Đợi 1 phút rồi bấm Xem lại. Vẫn chưa thấy thì đóng bảng này, bấm nút 📤 Gửi lần nữa.'],
          nut: [lai]
        });
        return;
      }
      var cuaToi = chu(k.nhap_boi) === tenToi();
      bl = hienBienLai({
        cau: cuaToi ? (viec === 'hoan_tac' ? '✅ Đã hoàn tác' : '✅ Đã gửi được') : '⚠ Người khác vừa gửi bản mới',
        dong: [info.ten + ', ' + info.nhan + ' · ' + ngayGio(k.nhap_luc) + ' · ' + chu(k.nhap_boi),
               Number(k.so_nguoi) + ' người · ' + tien(k.tong_thuc_linh) + '.'],
        nut: [{ chu: 'Xem lại', lam: function () { dong(bl); xemLai(info); } }]
      });
      goc.taiLuoi();
      if (typeof goc.lenTrangCongNhan === 'function') goc.lenTrangCongNhan();
    });
  }

  function xoa() {
    state.dot++;
    dong(state.bienLai);
    state.bienLai = null;
    state.dangGui = false;
    state.dangHoanTac = false;
    state.hoanTac = {};
    state.lan = {};
    state.daHoan = {};
    var o = goc.document && goc.document.getElementById('vtHoanTac');
    if (o) o.innerHTML = '';
  }

  goc.GuiLuong = {
    HOAN_TAC_DUOC: HOAN_TAC_DUOC,
    moHop: moHop,
    batDauGui: batDauGui,
    xongGui: xongGui,
    chupTruocGui: chupTruocGui,
    duocHoanTac: duocHoanTac,
    htmlHoanTac: htmlHoanTac,
    veHoanTac: veHoanTac,
    hoanTacLai: hoanTacLai,
    daHoan: daHoan,
    ghiHoanTac: ghiHoanTac,
    boHoanTac: boHoanTac,
    docBanCu: docBanCu,
    nguoiMatPhieu: nguoiMatPhieu,
    cauMat: cauMat,
    cauDoi: cauDoi,
    soSanh: soSanh,
    tongThucLinh: tongThucLinh,
    doanHoanTac: doanHoanTac,
    bienLaiThanhCong: bienLaiThanhCong,
    bienLaiLoiMang: bienLaiLoiMang,
    xoa: xoa,
    _state: state
  };
})(typeof window !== 'undefined' ? window : globalThis);
