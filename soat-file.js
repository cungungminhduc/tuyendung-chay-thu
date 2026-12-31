/**
 * SOÁT FILE LƯƠNG — máy đoán chỗ sai trong file lương, tính từ kết quả của DocFileLuong + các trang gốc.
 * HÀM THUẦN: không đụng màn hình, không gọi mạng, không cất vào máy. Chạy được cả trong trang lẫn trong node.
 *
 *   SoatFile.soat({ kq, cacTrang, thangTruoc, banCu, chuaCoTuyenDung })
 *     → { phaiSua: [Muc], nenXem: [Muc], deBiet: [Muc], nguoi: [Dong], tong: { nguoi, gio, thucLinh } }
 *
 * Muc  = { ma, ten, ten_tra, cau, goiY, trang, o, giaTri, cachSua, soTien, ds }
 * Dong = { ten, ten_tra, gio, luong, phuCap, tru, thucLinh, cu, lech, dau: 'phai' | 'nen' | '' }
 */
(function (goc) {
  'use strict';

  /** Thực lĩnh lệch quá tỉ lệ này so với tháng trước thì nhắc. */
  var MOC_LECH = 0.3;

  /** Ký hiệu nghỉ trong ô ngày của bảng công (giống DocBangCong.KY_HIEU / Code.gs). */
  var KY_HIEU = ['NP', 'KP', 'LD', 'NV', 'NN', 'CV', 'CG', 'NL'];

  // ---------- lấy hàm chung của bộ đọc file lương, không chép lại ----------

  var DFL = goc.DocFileLuong, CB = DFL.coBan;
  var chuanChu = CB.chuanChu, chuanTenTra = DFL.chuanTenTra;
  var chuanSoGiayTo = DFL.chuanSoGiayTo, chuanMaHoSo = DFL.chuanMaHoSo, gocHoSo = DFL.gocHoSo, bienTheTen = DFL.bienTheTen;
  var tenO = DFL.tenO, o = CB.o, trong = CB.trong, diaChiO = CB.diaChiO;
  var so = CB.so, tron = CB.tron, laNgay = CB.laNgay, laChuKhongSo = CB.laChuKhongSo;
  var baoGom = CB.baoGom, dungChu = CB.dungChu, timCot = CB.timCot;

  // ---------- hàm riêng của bộ soát ----------

  function timTrang(cacTrang, dau) {
    var ten = Object.keys(cacTrang || {}).filter(function (t) { return chuanChu(t).indexOf(dau) === 0; });
    return ten.length ? ten[0] : '';
  }
  function laDongTong(bl, b) {
    for (var c = 1; c <= 4; c++) if (chuanChu(o(bl, b, c)) === 'tong cong') return true;
    return false;
  }
  function soDep(n) {
    var x = Math.round(Number(n) || 0), am = x < 0 ? '-' : '';
    x = Math.abs(x);
    var s = String(x);
    if (s.length <= 3) return am + s;
    return am + s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  function chuSo(n) { return String(tron(n, 2)).replace('.', ','); }

  // ---------- đọc bố cục trang gốc (để chỉ đúng ô và dò người trùng tên) ----------

  function docTrangChamCong(cc) {
    if (!cc || !cc.length) return null;
    var dongTD = 0;
    for (var r = 1; r <= 12 && !dongTD; r++) if (timCot(cc, [r], baoGom('cccd nha may'))) dongTD = r;
    if (!dongTD) return null;
    var hai = [dongTD, dongTD + 1];
    var bc = { dong_td: dongTD, dong_ngay: dongTD + 1, ds: [], theoDong: {}, theoCCCD: {} };
    bc.ma_ct = timCot(cc, [dongTD], baoGom('ma cong ty'));
    [['cccd', baoGom('cccd nha may')], ['ten', baoGom('ho va ten nha may')], ['ten_thuc', baoGom('ho va ten thuc')],
     ['cccd_thuc', baoGom('cccd thuc')], ['tuyen', baoGom('tuyen dung')], ['ca', dungChu('ca')], ['tong', baoGom('tong gio cong')]
    ].forEach(function (x) { bc[x[0]] = timCot(cc, hai, x[1]); });
    bc.ngay_vao = timCot(cc, hai, baoGom('ngay vao'));
    bc.sinh = timCot(cc, hai, function (s) { return s.indexOf('nam sinh') >= 0 || s.indexOf('ngay sinh') >= 0; }, 1, bc.ca - 1 || undefined);
    bc.ngay_nghi = timCot(cc, hai, baoGom('ngay nghi'), 1, bc.ca - 1 || undefined);

    if (bc.ca && bc.tong) {
      bc.cot_ngay = 0;
      for (var c = bc.ca + 1; c < bc.tong && !bc.cot_ngay; c++) if (laNgay(o(cc, bc.dong_ngay, c))) bc.cot_ngay = c;
      if (bc.cot_ngay) bc.so_ngay = bc.tong - bc.cot_ngay;
      bc.ngay = [];
      for (var d = 0; d < (bc.so_ngay || 0); d++) bc.ngay.push(o(cc, bc.dong_ngay, bc.cot_ngay + d));
    }
    bc.dau = bc.dong_ngay + 1;
    if (bc.ca) while (bc.dau <= cc.length && !laChuKhongSo(o(cc, bc.dau, bc.ca))) bc.dau++;

    if (!bc.cccd) return bc;
    for (var rr = bc.dau; rr <= cc.length; rr++) {
      var raw = o(cc, rr, bc.cccd);
      if (trong(raw) || raw === 0 || raw === '0') continue;
      var cNM = chuanMaHoSo(raw);
      var tenRaw = bc.ten ? String(o(cc, rr, bc.ten) || '').replace(/\s+/g, ' ').trim() : '';
      var tenThucRaw = bc.ten_thuc ? String(o(cc, rr, bc.ten_thuc) || '').replace(/\s+/g, ' ').trim() : '';
      var rec = {
        dong: rr, cccd_raw: raw, cccd: cNM, cccd_thuc_raw: bc.cccd_thuc ? o(cc, rr, bc.cccd_thuc) : '',
        ten_raw: tenRaw, ten_thuc_raw: tenThucRaw,
        ca: bc.ca ? String(o(cc, rr, bc.ca) || '').trim().toUpperCase() : '',
        tong: bc.tong ? so(o(cc, rr, bc.tong)) : null,
        gio: [], o_cccd: tenO(rr, bc.cccd)
      };
      if (bc.cot_ngay && bc.so_ngay) for (var k = 0; k < bc.so_ngay; k++) rec.gio.push(o(cc, rr, bc.cot_ngay + k));
      bc.theoDong[rr] = rec;
      bc.ds.push(rec);
      if (cNM) (bc.theoCCCD[cNM] = bc.theoCCCD[cNM] || []).push(rec);
    }
    return bc;
  }

  function docTrangBangLuong(bl) {
    if (!bl || !bl.length) return null;
    var dongMa = 0;
    for (var r = 1; r <= 12 && !dongMa; r++) if (timCot(bl, [r], dungChu('hcn'))) dongMa = r;
    if (!dongMa) return null;
    var dongs = [dongMa - 3, dongMa - 2, dongMa - 1];
    var bc = { dong_ma: dongMa, dongs: dongs, ca: [], ds: [], theoDong: {}, theoCCCD: {} };
    var c = timCot(bl, [dongMa], dungChu('hcn'));
    for (; c && laChuKhongSo(o(bl, dongMa, c)); c++) bc.ca.push({ ma: String(o(bl, dongMa, c)).trim().toUpperCase(), cot_gio: c });
    var cuoiMa = c ? c - 1 : (bc.ca.length ? bc.ca[bc.ca.length - 1].cot_gio : 0);
    bc.cccd = timCot(bl, dongs, dungChu('cccd'));
    bc.ten = timCot(bl, dongs, baoGom('ho va ten'));
    bc.tong_luong = timCot(bl, dongs, dungChu('tong cong'), cuoiMa + 1);
    bc.tong_pc = timCot(bl, dongs, baoGom('tong phu cap'), (bc.tong_luong || cuoiMa) + 1);
    bc.tong_luong_pc = timCot(bl, dongs, baoGom('tong luong va cac khoan phu cap'), (bc.tong_luong || cuoiMa) + 1);
    bc.tong_gt = timCot(bl, dongs, baoGom('tong giam tru'), (bc.tong_luong || cuoiMa) + 1);
    bc.thuc_linh = timCot(bl, dongs, baoGom('thuc linh'), (bc.tong_luong || cuoiMa) + 1);
    bc.ky_nhan = timCot(bl, dongs, baoGom('ky nhan'), (bc.tong_luong || cuoiMa) + 1);
    bc.ghi_chu = timCot(bl, dongs, dungChu('ghi chu'), (bc.tong_luong || cuoiMa) + 1);
    if (!bc.cccd) return bc;

    for (var b = dongMa + 1; b <= bl.length; b++) {
      if (laDongTong(bl, b)) { bc.dong_tong = b; break; }
      var raw = o(bl, b, bc.cccd);
      if (trong(raw) || raw === 0 || raw === '0') continue;
      var cc = chuanMaHoSo(raw);
      var rec = {
        dong: b, cccd_raw: raw, cccd: cc,
        ten_raw: bc.ten ? String(o(bl, b, bc.ten) || '').replace(/\s+/g, ' ').trim() : '',
        o_cccd: tenO(b, bc.cccd),
        o_thuc_linh: bc.thuc_linh ? tenO(b, bc.thuc_linh) : '',
        o_ky_nhan: bc.ky_nhan ? tenO(b, bc.ky_nhan) : '',
        thuc_linh_raw: bc.thuc_linh ? o(bl, b, bc.thuc_linh) : null,
        ky_nhan_raw: bc.ky_nhan ? o(bl, b, bc.ky_nhan) : null
      };
      bc.theoDong[b] = rec;
      bc.ds.push(rec);
      if (cc && !bc.theoCCCD[cc]) bc.theoCCCD[cc] = rec;
    }
    return bc;
  }

  function docBoCuc(cacTrang) {
    cacTrang = cacTrang || {};
    var tCC = timTrang(cacTrang, '1.cham cong'), tBL = timTrang(cacTrang, '2.bang luong');
    return {
      tCC: tCC, tBL: tBL,
      cc: tCC ? docTrangChamCong(cacTrang[tCC]) : null,
      bl: tBL ? docTrangBangLuong(cacTrang[tBL]) : null
    };
  }

  // ---------- giúp việc chung ----------

  function tapTen(tenHien, tenKhac) {
    var tap = {};
    function them(v) {
      bienTheTen(v).forEach(function (x) { tap[x] = 1; });
      var c = chuanTenTra(v); if (c) tap[c] = 1;
    }
    them(tenHien);
    if (Array.isArray(tenKhac)) tenKhac.forEach(function (x) { if (x) { var c = chuanTenTra(x); if (c) tap[c] = 1; } });
    else if (tenKhac) them(tenKhac);
    return tap;
  }
  function coTenTrongTap(tap, ten) {
    var ds = bienTheTen(ten);
    var c = chuanTenTra(ten); if (c) ds.push(c);
    for (var i = 0; i < ds.length; i++) if (tap[ds[i]]) return true;
    return false;
  }

  function mucChuan(x) {
    return {
      ma: String(x.ma || ''),
      ten: String(x.ten || ''),
      ten_tra: Array.isArray(x.ten_tra) ? x.ten_tra.slice() : [],
      cau: String(x.cau == null ? '' : x.cau).replace(/\s+/g, ' ').trim(),
      goiY: String(x.goiY || ''),
      trang: String(x.trang || ''),
      o: String(x.o || ''),
      giaTri: x.giaTri === undefined || x.giaTri === null ? '' : x.giaTri,
      cachSua: String(x.cachSua || ''),
      soTien: Math.round(Number(x.soTien) || 0),
      soKia: String(x.soKia == null ? '' : x.soKia),   // số căn cước ở trang kia ('' nếu không có)
      ds: Array.isArray(x.ds) ? x.ds.map(function (d) {
        return {
          ten: String((d && d.ten) || ''),
          ten_tra: Array.isArray(d && d.ten_tra) ? d.ten_tra.slice() : [],
          trang: String((d && d.trang) || ''),
          o: String((d && d.o) || ''),
          cau: String((d && d.cau) || '')
        };
      }) : []
    };
  }
  function sapXep(ds) {
    return ds.map(function (x, i) { return { x: x, i: i }; })
      .sort(function (a, b) { return ((Number(b.x.soTien) || 0) - (Number(a.x.soTien) || 0)) || (a.i - b.i); })
      .map(function (z) { return z.x; });
  }
  function layDs(x) {
    if (!x) return [];
    if (Array.isArray(x)) return x;
    if (typeof x === 'object') {
      if (Array.isArray(x.nguoi)) return x.nguoi;
      if (Array.isArray(x.ds)) return x.ds;
    }
    return [];
  }
  function tongGio(n) {
    var ca = n && n.cong && Array.isArray(n.cong.ca) ? n.cong.ca : [], t = 0;
    ca.forEach(function (x) {
      if (!x) return;
      if (x.tong != null && isFinite(Number(x.tong))) t += Number(x.tong);
      else if (Array.isArray(x.gio)) x.gio.forEach(function (v) { if (typeof v === 'number' && isFinite(v)) t += v; });
    });
    return tron(t, 2);
  }
  function tongTien(ds, tong) {
    if (tong != null && isFinite(Number(tong))) return Number(tong);
    var t = 0;
    (Array.isArray(ds) ? ds : []).forEach(function (x) { if (x && x.tien != null && isFinite(Number(x.tien))) t += Number(x.tien); });
    return Math.round(t);
  }
  function ngayNgan(d) {
    var s = String(d || '');
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.substring(8, 10) + '/' + s.substring(5, 7);
    return s;
  }
  function soTuChu(s) {
    s = String(s == null ? '' : s).trim().replace(/\s/g, '');
    if (/^-?\d+,\d+$/.test(s)) s = s.replace(',', '.');
    else s = s.replace(/\./g, '').replace(',', '.');
    var n = Number(s);
    return isFinite(n) ? n : 0;
  }
  /** Chữ số gốc trong ô (bỏ dấu cách, chấm, gạch, dấu nháy) — chưa đệm số 0. */
  function soChuTrongO(v) {
    if (typeof v === 'number') return isFinite(v) ? Math.round(v).toString() : '';
    var s = String(v == null ? '' : v).trim();
    if (s.charAt(0) === "'") s = s.substring(1);
    return s.replace(/[\s.\-]/g, '');
  }
  /** So căn cước giữa bảng lương (rawBL) và ô chấm công (rawCC): trả { cau, goiY } hoặc null nếu đệm 0 vào đầu là khớp. */
  function moTaCanCuoc(ten, rawBL, rawCC, oCC) {
    var aRaw = soChuTrongO(rawBL);
    var bRaw = soChuTrongO(rawCC);
    var aNorm = chuanSoGiayTo(rawBL) || aRaw;
    var bNorm = chuanSoGiayTo(rawCC) || '';
    if (aNorm && bNorm && aNorm === bNorm) return null;
    var aShow = aNorm || aRaw;
    var goiY = 'Bảng lương ghi ' + aShow + '. Chấm công, ô ' + oCC + ' ghi ' + (bRaw || String(rawCC == null ? '' : rawCC)) + '.';
    var cau;
    if (bRaw.length !== 12 && bRaw.length !== 9) {
      if (bRaw.length < 12) cau = 'Căn cước của ' + ten + ' ở trang Chấm công thiếu ' + (12 - bRaw.length) + ' số (đang có ' + bRaw.length + ' số, cần 12).';
      else cau = 'Căn cước của ' + ten + ' ở trang Chấm công thừa ' + (bRaw.length - 12) + ' số (đang có ' + bRaw.length + ' số, cần 12).';
    } else if (aRaw.length === bRaw.length || aShow.length === bRaw.length) {
      var aSo = aShow.length === bRaw.length ? aShow : aRaw;
      var vt = [];
      for (var i = 0; i < bRaw.length; i++) if (aSo.charAt(i) !== bRaw.charAt(i)) vt.push(i + 1);
      cau = 'Căn cước của ' + ten + ' ở hai trang khác nhau ' + vt.length + ' số.';
      if (vt.length) goiY = 'Bảng lương ghi ' + aShow + '. Chấm công, ô ' + oCC + ' ghi ' + bRaw + ' (khác ở vị trí ' + vt.join(', ') + ').';
    } else {
      cau = 'Căn cước của ' + ten + ' ở hai trang khác nhau (' + aShow.length + ' số và ' + bRaw.length + ' số).';
    }
    return { cau: cau, goiY: goiY, soKia: aShow };
  }
  function laKyHieuChu(s) {
    var t = chuanChu(String(s || '')).replace(/\s/g, '');
    return /^[A-Za-z]+$/.test(t);
  }

  // ---------- soát ----------

  function soat(dauVao) {
    dauVao = dauVao || {};
    var kq = dauVao.kq || {};
    var cacTrang = dauVao.cacTrang || {};
    var thangTruoc = layDs(dauVao.thangTruoc);
    var banCu = layDs(dauVao.banCu);
    var nguoiKq = Array.isArray(kq.nguoi) ? kq.nguoi : [];
    var loiDoc = Array.isArray(kq.loi) ? kq.loi : [];
    var canhBao = Array.isArray(kq.canh_bao) ? kq.canh_bao : [];
    var bo = docBoCuc(cacTrang);
    var tCC = bo.tCC, tBL = bo.tBL;

    var mapNM = {}, mapTra = {};
    nguoiKq.forEach(function (n) {
      if (!n) return;
      if (n.cccd_nha_may) {
        mapNM[n.cccd_nha_may] = n;
        var nm = chuanMaHoSo(n.cccd_nha_may);
        if (nm && !mapNM[nm]) mapNM[nm] = n;
      }
      var tr = chuanSoGiayTo(n.cccd_tra || '');
      if (tr) (mapTra[tr] = mapTra[tr] || []).push(n);
    });
    function timNguoiKq(cccd, ten) {
      if (cccd) {
        if (mapNM[cccd]) return mapNM[cccd];
        var nm = chuanMaHoSo(cccd); if (nm && mapNM[nm]) return mapNM[nm];
        var tr = chuanSoGiayTo(cccd); if (tr && mapTra[tr] && mapTra[tr].length === 1) return mapTra[tr][0];
      }
      if (ten) {
        var c = chuanTenTra(ten);
        for (var i = 0; i < nguoiKq.length; i++) {
          var n = nguoiKq[i];
          if (chuanTenTra(n.ten_hien) === c || chuanTenTra(n.ten_nha_may) === c) return n;
        }
      }
      return null;
    }
    function khoaNguoi(n) {
      if (!n) return '';
      return String(n.cccd_nha_may || '') + '|' + String(n.cccd_tra || '');
    }
    var dauPhai = {}, dauNen = {};
    function danhDau(n, loai) {
      var k = khoaNguoi(n); if (!k) return;
      if (loai === 'phai') dauPhai[k] = 1; else if (loai === 'nen') dauNen[k] = 1;
    }
    function tenTraCua(n, ten) {
      if (n && Array.isArray(n.ten_tra) && n.ten_tra.length) return n.ten_tra.slice();
      return bienTheTen(ten || (n && (n.ten_hien || n.ten_nha_may)) || '');
    }
    function tenCua(n) { return String((n && (n.ten_hien || n.ten_nha_may)) || ''); }

    var phaiSua = [], nenXem = [], deBiet = [];
    var daPhai = {}, daNen = {}, daBiet = {};
    var daPhaiCanCuoc = {};
    function laKTT(n) {
      return String((n && n.ky_nhan) == null ? '' : n.ky_nhan).trim().toUpperCase().indexOf('KTT') === 0;
    }
    function them(ds, da, m, khoa) {
      m = mucChuan(m);
      var k = m.ma + '|' + (khoa || (m.trang + '|' + m.o));
      if (da[k]) return false;
      da[k] = true;
      ds.push(m);
      return true;
    }

    // ----- người trùng tên khác căn cước ở Chấm công, không có bên Bảng lương -----
    var blCoCCCD = {}, blCoGoc = {};
    if (bo.bl && bo.bl.ds) bo.bl.ds.forEach(function (rec) {
      if (rec.cccd) { blCoCCCD[rec.cccd] = 1; var g = gocHoSo(rec.cccd); if (g) blCoGoc[g] = 1; }
    });
    function coTrongBangLuong(cccd) {
      if (!cccd) return false;
      return !!(blCoCCCD[cccd] || blCoGoc[gocHoSo(cccd)]);
    }
    function gioTrongCa(rec, caMa) {
      if (rec.ca && caMa && rec.ca === caMa && rec.tong != null && isFinite(rec.tong)) return rec.tong;
      if (rec.ca && caMa && rec.ca !== caMa) return 0;
      var t = 0, co = false;
      (rec.gio || []).forEach(function (v) { if (typeof v === 'number' && isFinite(v)) { t += v; co = true; } });
      return co ? t : 0;
    }
    function timNguoiTrungTen(n, caMa) {
      if (!bo.cc || !bo.cc.ds) return null;
      var tap = tapTen(n.ten_hien, n.ten_tra);
      if (n.ten_nha_may) {
        var tapNN = tapTen(n.ten_nha_may);
        Object.keys(tapNN).forEach(function (k) { tap[k] = 1; });
      }
      var dsTen = [];
      bo.cc.ds.forEach(function (rec) {
        if (!rec.cccd) return;
        if (rec.cccd === n.cccd_nha_may || gocHoSo(rec.cccd) === gocHoSo(n.cccd_nha_may)) return;
        if (coTrongBangLuong(rec.cccd)) return;
        var khop = coTenTrongTap(tap, rec.ten_raw) || (rec.ten_thuc_raw && coTenTrongTap(tap, rec.ten_thuc_raw));
        if (!khop) return;
        var gCa = gioTrongCa(rec, caMa), gTong = gioTrongCa(rec, '');
        dsTen.push({ rec: rec, uuTien: (gCa > 0 ? 2 : 0) + (gTong > 0 ? 1 : 0) });
      });
      if (!dsTen.length) return null;
      dsTen.sort(function (a, b) { return b.uuTien - a.uuTien; });
      return dsTen[0].rec;
    }

    /** Ngày kiểu số của Excel → 'ngày 03/12'. */
    function tenNgaySo(v) {
      if (typeof v !== 'number' || !(v > 30000 && v < 80000)) return 'một ngày';
      var d = new Date(Math.round((v - 25569) * 86400000));
      return 'ngày ' + ('0' + d.getUTCDate()).slice(-2) + '/' + ('0' + (d.getUTCMonth() + 1)).slice(-2);
    }
    /** Ô chấm công đầu tiên ghi quá 24 giờ một ngày của đúng người, đúng ca; không có thì null. coTong: file có sẵn cột tổng, sửa một ô trên trang không làm tổng đổi theo. */
    function oQua24(cccd, caMa) {
      var ds = cccd && bo.cc && bo.cc.theoCCCD ? bo.cc.theoCCCD[cccd] || [] : [];
      for (var i = 0; i < ds.length; i++) {
        if (caMa && ds[i].ca !== caMa.toUpperCase()) continue;
        for (var j = 0; j < ds[i].gio.length; j++) {
          var g = so(ds[i].gio[j]);
          if (g === null || isNaN(g) || g <= 24) continue;
          return { o: tenO(ds[i].dong, bo.cc.cot_ngay + j), gio: g, nhan: tenNgaySo(bo.cc.ngay[j]), coTong: ds[i].tong !== null && !isNaN(ds[i].tong) };
        }
      }
      return null;
    }

    // ----- xử lý lỗi chặn -----
    function xuLyGioLech(entry, L) {
      var m = /^(.*): ca ([^\s]+) bảng lương ghi (.+?) giờ, trang chấm công cộng được (.+?) giờ\.?$/.exec(L);
      var caMa = m ? m[2].trim() : '';
      var gBL = m ? soTuChu(m[3]) : 0, gCC = m ? soTuChu(m[4]) : 0;
      var dc = diaChiO(entry.o);
      var blRec = dc && bo.bl && bo.bl.theoDong ? bo.bl.theoDong[dc.dong] : null;
      var n = blRec ? timNguoiKq(blRec.cccd, blRec.ten_raw) : (m ? timNguoiKq('', m[1].trim()) : null);
      if (!n && blRec) {
        var ccList = blRec.cccd && bo.cc && bo.cc.theoCCCD ? bo.cc.theoCCCD[blRec.cccd] : null;
        var ccRec = ccList && ccList[0];
        var tenHien = (ccRec && (ccRec.ten_thuc_raw || ccRec.ten_raw)) || blRec.ten_raw || (m ? m[1].trim() : '');
        var tenNM = (ccRec && ccRec.ten_raw) || blRec.ten_raw || tenHien;
        n = { ten_hien: tenHien, ten_nha_may: tenNM, ten_tra: bienTheTen(tenHien), cccd_nha_may: blRec.cccd, cccd_tra: '' };
      }
      if (n && gBL > 0 && gCC === 0 && caMa) {
        var ung = timNguoiTrungTen(n, caMa);
        if (ung) {
          var tenUng = tenCua(n);
          var ss = moTaCanCuoc(tenUng, blRec ? blRec.cccd_raw : n.cccd_nha_may, ung.cccd_raw, ung.o_cccd);
          if (ss) {
            danhDau(n, 'phai');
            daPhaiCanCuoc['c:' + (chuanMaHoSo(ung.cccd_raw) || '')] = 1;
            daPhaiCanCuoc['o:' + ung.o_cccd] = 1;
            daPhaiCanCuoc['r:' + ung.dong] = 1;
            them(phaiSua, daPhai, {
              ma: 'cai_nham_can_cuoc',
              ten: tenUng, ten_tra: tenTraCua(n, tenUng),
              cau: ss.cau,
              goiY: ss.goiY,
              trang: tCC, o: ung.o_cccd, giaTri: ung.cccd_raw, soKia: ss.soKia,
              cachSua: 'Đối chiếu số căn cước hai trang rồi sửa ô ' + ung.o_cccd + ' ở trang Chấm công.',
              soTien: 0
            }, khoaNguoi(n));
            return;
          }
        }
      }
      var tenNguoi = n ? tenCua(n) : (m ? m[1].trim() : '');
      if (n) danhDau(n, 'phai');
      // Một ngày ghi quá 24 giờ ở Chấm công thì đó mới là chỗ sai: chỉ thẳng ô đó, đừng để người ta sửa ô giờ ở Bảng lương cho bằng số sai.
      var qua = oQua24(blRec ? blRec.cccd : n && n.cccd_nha_may, caMa);
      if (qua) {
        them(phaiSua, daPhai, {
          ma: qua.coTong ? 'gio_qua_24' : 'gio_lech',
          ten: tenNguoi, ten_tra: n ? tenTraCua(n, tenNguoi) : bienTheTen(tenNguoi),
          cau: 'Chấm công ' + qua.nhan + ' ghi ' + chuSo(qua.gio) + ' giờ, quá 24 giờ. Vì vậy chấm công cộng ra ' + chuSo(gCC) + ' giờ, bảng lương ghi ' + chuSo(gBL) + ' giờ.',
          goiY: qua.coTong ? 'Sửa ô ' + qua.o + ' trang Chấm công trong Excel, lưu lại rồi bấm Đổi file.' : 'Gõ đúng số giờ của ngày đó vào ô dưới đây.',
          trang: tCC, o: qua.o, giaTri: qua.gio,
          cachSua: '', soTien: 0
        }, n ? khoaNguoi(n) : '');
        return;
      }
      them(phaiSua, daPhai, {
        ma: 'gio_lech',
        ten: tenNguoi, ten_tra: n ? tenTraCua(n, tenNguoi) : bienTheTen(tenNguoi),
        cau: (caMa ? 'Ca ' + caMa + ' bảng lương ghi ' + chuSo(gBL) + ' giờ, chấm công ' + chuSo(gCC) + ' giờ.' : 'Giờ bảng lương khác chấm công.'),
        goiY: entry.cach_sua || 'Sửa cho hai trang bằng nhau rồi Lưu Excel và chọn lại file.',
        trang: entry.trang || tBL, o: entry.o || '', giaTri: entry.dang_ghi === undefined ? '' : entry.dang_ghi,
        cachSua: entry.cach_sua || '',
        soTien: 0
      }, n ? khoaNguoi(n) : '');
    }

    function xuLyTongLech(entry, L) {
      var dsLech = [];
      nguoiKq.forEach(function (n) {
        if (!n || !n.luong) return;
        var l = n.luong;
        var tl = tongTien(l.luong, l.tong_luong), pc = tongTien(l.phu_cap, l.tong_phu_cap);
        var tru = tongTien(l.khau_tru, l.tong_khau_tru);
        var mongDoi = tl + pc - tru;
        var thuc = Number(l.thuc_linh) || 0;
        var chenh = thuc - mongDoi;
        if (Math.abs(chenh) > 500) dsLech.push({ n: n, chenh: chenh, mongDoi: mongDoi, thuc: thuc });
      });
      if (dsLech.length) {
        dsLech.forEach(function (x) {
          var n = x.n;
          var rec = bo.bl && bo.bl.theoCCCD ? bo.bl.theoCCCD[n.cccd_nha_may] : null;
          if (!rec && bo.bl && bo.bl.ds) for (var i = 0; i < bo.bl.ds.length; i++) if (bo.bl.ds[i].cccd === n.cccd_nha_may) { rec = bo.bl.ds[i]; break; }
          var oTL = rec ? rec.o_thuc_linh : '';
          var ten = tenCua(n);
          danhDau(n, 'phai');
          them(phaiSua, daPhai, {
            ma: 'thuc_linh_lech',
            ten: ten, ten_tra: tenTraCua(n, ten),
            cau: 'Thực lĩnh của ' + ten + ' lệch ' + soDep(x.chenh) + ' đ so với lương trừ giảm trừ.',
            goiY: 'Kiểm ô ' + (oTL || 'Thực lĩnh') + ': Tổng lương + phụ cấp − Giảm trừ = ' + soDep(x.mongDoi) + ' đ.',
            trang: tBL, o: oTL, giaTri: rec ? rec.thuc_linh_raw : x.thuc,
            cachSua: rec ? 'Sửa ô ' + oTL + ' hoặc công thức Thực lĩnh của dòng ' + rec.dong + '.' : 'Kiểm công thức Thực lĩnh của dòng này.',
            soTien: Math.abs(x.chenh)
          }, khoaNguoi(n));
        });
        return;
      }
      var tongMay = entry.tong_may != null ? Number(entry.tong_may) : null;
      var tongFile = entry.tong_file != null ? Number(entry.tong_file) : null;
      var soTien = tongMay != null && tongFile != null ? Math.abs(tongFile - tongMay) : 0;
      var chiTiet = tongMay != null && tongFile != null
        ? 'Máy cộng ' + soDep(tongMay) + ' đ, dòng Tổng cộng ghi ' + soDep(tongFile) + ' đ. Kiểm công thức dòng Tổng cộng.'
        : (entry.cach_sua || 'Kiểm công thức dòng Tổng cộng.');
      them(phaiSua, daPhai, {
        ma: 'tong_lech',
        ten: '', ten_tra: [],
        cau: 'Tổng cộng lệch so với cộng từng người.',
        goiY: chiTiet,
        trang: entry.trang || tBL, o: entry.o || '', giaTri: entry.dang_ghi === undefined ? (tongFile != null ? tongFile : '') : entry.dang_ghi,
        cachSua: entry.cach_sua || '',
        soTien: soTien
      }, '');
    }

    function layNguoiTuONhom(entry) {
      var dc = diaChiO(entry.o);
      if (!dc) return null;
      if (bo.bl && entry.trang === tBL && bo.bl.theoDong && bo.bl.theoDong[dc.dong]) {
        var br = bo.bl.theoDong[dc.dong];
        var nb = timNguoiKq(br.cccd, br.ten_raw);
        if (nb) return nb;
        if (br.ten_raw) return { ten_hien: br.ten_raw, ten_nha_may: br.ten_raw, ten_tra: bienTheTen(br.ten_raw), cccd_nha_may: br.cccd, cccd_tra: '' };
      }
      if (bo.cc && entry.trang === tCC && bo.cc.theoDong && bo.cc.theoDong[dc.dong]) {
        var cr = bo.cc.theoDong[dc.dong];
        var nc = timNguoiKq(cr.cccd, cr.ten_raw);
        if (nc) return nc;
        if (cr.ten_raw) return { ten_hien: cr.ten_raw, ten_nha_may: cr.ten_raw, ten_tra: bienTheTen(cr.ten_raw), cccd_nha_may: cr.cccd, cccd_tra: '' };
      }
      return null;
    }

    function phanLoaiLoi(entry) {
      var L = String(entry.loi || '');
      var m;
      if (/Không thấy trang "1\.Chấm công/.test(L))
        return { ma: 'thieu_trang', cau: 'Thiếu trang chấm công trong file.', goiY: entry.cach_sua || 'Chọn đúng file lương theo mẫu.' };
      if (/Không thấy trang "2\.Bảng lương/.test(L))
        return { ma: 'thieu_trang', cau: 'Thiếu trang bảng lương trong file.', goiY: entry.cach_sua || 'Chọn đúng file lương theo mẫu.' };
      if ((m = /Không thấy cột tiền của ca (\S+)\.?/.exec(L)))
        return { ma: 'thieu_cot_ca', cau: 'Thiếu cột tiền của ca ' + m[1] + '.', goiY: entry.cach_sua || 'Giữ nguyên chữ tiêu đề cột tiền của ca.' };
      if ((m = /Không thấy cột "([^"]+)"/.exec(L)))
        return { ma: 'thieu_cot', cau: 'Thiếu cột "' + m[1] + '" trong file.', goiY: entry.cach_sua || 'Giữ nguyên chữ tiêu đề các cột.' };
      if (/Không thấy ngày của bảng công ở dòng (\d+)/.test(L))
        return { ma: 'thieu_ngay', cau: 'Không thấy ngày của bảng công.', goiY: entry.cach_sua || 'Ô ngày phải là ngày tháng thật, không gõ dạng chữ.' };
      if (/Không thấy dòng mã ca/.test(L))
        return { ma: 'thieu_dong_ma_ca', cau: 'Bảng lương thiếu dòng mã ca.', goiY: entry.cach_sua || 'Giữ nguyên dòng mã ca trên bảng lương.' };
      if (/Không thấy cột khấu trừ nào/.test(L))
        return { ma: 'thieu_cot_khau_tru', cau: 'Bảng lương thiếu cột khấu trừ.', goiY: entry.cach_sua || 'Giữ nguyên chữ tiêu đề các cột khấu trừ.' };
      if ((m = /^File là lương kỳ (\d+\/\d+), ô anh\/chị chọn là kỳ (\d+\/\d+)/.exec(L)))
        return { ma: 'sai_ky', cau: 'File là kỳ ' + m[1] + ', đang chọn kỳ ' + m[2] + '.', goiY: entry.cach_sua || 'Chọn đúng kỳ trên lưới hoặc chọn đúng file.' };
      if (/Số CCCD nhà máy không hợp lệ/.test(L))
        return { ma: 'cccd_nha_may', cau: 'Số CCCD nhà máy không hợp lệ.', goiY: entry.cach_sua || 'Cần 12 số CCCD hoặc 9 số CMND.' };
      if (/Số CCCD thực không hợp lệ/.test(L))
        return { ma: 'cccd_thuc', cau: 'Số CCCD thực không hợp lệ.', goiY: entry.cach_sua || 'Cần 12 số CCCD hoặc 9 số CMND, hoặc để trống.' };
      if (/Tổng giờ công không phải số/.test(L))
        return { ma: 'tong_gio_chu', cau: 'Tổng giờ công không phải số.', goiY: entry.cach_sua || 'Kiểm công thức ô tổng giờ.' };
      if (/^File ghi tên công ty/.test(L))
        return { ma: 'sai_cong_ty', cau: 'File ghi tên công ty khác công ty đã chọn.', goiY: entry.cach_sua || 'Chọn đúng công ty hoặc bấm "Lấy tên này".' };
      if (/^Số CCCD không hợp lệ\.?$/.test(L.trim()))
        return { ma: 'cccd', cau: 'Số CCCD không hợp lệ.', goiY: entry.cach_sua || 'Cần 12 số CCCD hoặc 9 số CMND.' };
      if ((m = /^Số CCCD này đã có ở dòng (\d+)/.exec(L)))
        return { ma: 'trung_cccd', cau: 'Số CCCD này trùng ở dòng ' + m[1] + '.', goiY: entry.cach_sua || 'Mỗi người một dòng — xoá dòng lặp.' };
      if (/Ô thực lĩnh trống hoặc không phải số/.test(L))
        return { ma: 'thuc_linh_trong', cau: 'Ô thực lĩnh trống hoặc không phải số.', goiY: entry.cach_sua || 'Mở file bằng Excel, để công thức tính xong rồi Lưu lại.' };
      if (/Ô tiền không phải số/.test(L))
        return { ma: 'tien_chu', cau: 'Ô tiền không phải số.', goiY: entry.cach_sua || 'Sửa ô này thành số.' };
      if (/Ô số giờ không phải số/.test(L))
        return { ma: 'gio_chu', cau: 'Ô số giờ không phải số.', goiY: entry.cach_sua || 'Sửa ô này thành số.' };
      if (/File không có người nào có lương/.test(L))
        return { ma: 'rong', cau: 'File không có người nào có lương.', goiY: entry.cach_sua || 'Kiểm file đã điền dữ liệu chưa.' };
      var cau = L.split(/[.\n]/)[0];
      return { ma: 'khac', cau: cau || 'File có lỗi cần sửa.', goiY: entry.cach_sua || '' };
    }

    loiDoc.forEach(function (entry) {
      if (!entry || typeof entry !== 'object') return;
      var L = String(entry.loi || '');
      if (/bảng lương ghi .* giờ, trang chấm công cộng được/i.test(L)) { xuLyGioLech(entry, L); return; }
      if (entry.loai === 'tong' || /Tổng thực lĩnh từng người cộng lại/.test(L)) { xuLyTongLech(entry, L); return; }
      var loai = phanLoaiLoi(entry);
      var nguoi = layNguoiTuONhom(entry);
      var ten = nguoi ? tenCua(nguoi) : '';
      var tenTra = nguoi ? tenTraCua(nguoi, ten) : [];
      if (nguoi && nguoi.ten_hien) danhDau(nguoi, 'phai');
      var giaTri = entry.dang_ghi;
      if (giaTri === undefined) {
        var dc = diaChiO(entry.o);
        var bang = entry.trang && cacTrang[entry.trang];
        if (dc && bang) { var v = o(bang, dc.dong, dc.cot); giaTri = v == null ? '' : v; } else giaTri = '';
      }
      them(phaiSua, daPhai, {
        ma: loai.ma, ten: ten, ten_tra: tenTra, cau: loai.cau, goiY: loai.goiY,
        trang: entry.trang || '', o: entry.o || '', giaTri: giaTri,
        cachSua: entry.cach_sua || '', soTien: 0
      }, nguoi && nguoi.cccd_nha_may ? khoaNguoi(nguoi) : '');
    });

    // ----- cảnh báo của docFile: người chỉ có một trang, tháng lệch, trùng hồ sơ… -----
    canhBao.forEach(function (cb) {
      if (!cb) return;
      var L = String(cb.loi || '');
      if (/^File không có cột "Ngày tháng năm sinh"/.test(L) || /^\d+ người thiếu hoặc sai ngày sinh:/.test(L)) return;
      var m;
      if ((m = /^Người ở dòng (\d+) bảng lương/.exec(L))) {
        var rowBL = Number(m[1]);
        var recBL = bo.bl && bo.bl.theoDong ? bo.bl.theoDong[rowBL] : null;
        var tenBL = recBL ? recBL.ten_raw : '';
        var nguoiBL = recBL ? timNguoiKq(recBL.cccd, tenBL) : null;
        if (!tenBL && nguoiBL) tenBL = tenCua(nguoiBL);
        var oChi = cb.o || (recBL ? recBL.o_cccd : '');
        var trangChi = cb.trang || tBL;
        var giaChi = recBL ? recBL.cccd_raw : '', soKia = '';
        var goiY = 'Kiểm số căn cước ở hai trang (dòng ' + rowBL + ' bảng lương).';
        var cauBL = tenBL + ' chỉ có ở bảng lương, sẽ không có phiếu.';
        // trùng tên khác căn cước bên Chấm công → chỉ ô căn cước ở Chấm công như mục 1
        if (recBL && bo.cc && bo.cc.ds) {
          var tapBL = tapTen(tenBL);
          for (var i = 0; i < bo.cc.ds.length; i++) {
            var rc = bo.cc.ds[i];
            if (!rc.cccd || rc.cccd === recBL.cccd || gocHoSo(rc.cccd) === gocHoSo(recBL.cccd)) continue;
            if (!(coTenTrongTap(tapBL, rc.ten_raw) || (rc.ten_thuc_raw && coTenTrongTap(tapBL, rc.ten_thuc_raw)))) continue;
            var ss = moTaCanCuoc(tenBL, recBL.cccd_raw, rc.cccd_raw, rc.o_cccd);
            trangChi = tCC; oChi = rc.o_cccd; giaChi = rc.cccd_raw;   // ô đang chỉ ở Chấm công → giá trị cũng phải của ô đó
            if (ss) { soKia = ss.soKia; cauBL = ss.cau; goiY = ss.goiY + ' Người này chỉ có ở bảng lương nên chưa có phiếu.'; }
            break;
          }
        }
        them(nenXem, daNen, {
          ma: 'chi_co_bang_luong', ten: tenBL, ten_tra: bienTheTen(tenBL),
          cau: cauBL, goiY: goiY,
          trang: trangChi, o: oChi, giaTri: giaChi, soKia: soKia,
          cachSua: 'Kiểm số căn cước ở hai trang cho khớp nhau.', soTien: 0
        }, (recBL ? recBL.cccd : '') || tenBL);
        return;
      }
      if ((m = /^Người ở dòng (\d+) trang chấm công \((.*?)\) không có trong bảng lương/.exec(L))) {
        var rowCC = Number(m[1]), tenCC = m[2].trim();
        var recCC = bo.cc && bo.cc.theoDong ? bo.cc.theoDong[rowCC] : null;
        if (recCC && ((recCC.cccd && daPhaiCanCuoc['c:' + recCC.cccd]) || daPhaiCanCuoc['o:' + recCC.o_cccd] || daPhaiCanCuoc['r:' + rowCC])) return;
        var oCC = recCC ? recCC.o_cccd : '';
        var soKiaCC = '';
        var cau = tenCC + ' chỉ có ở chấm công, sẽ không có phiếu.';
        var goiYCC = 'Kiểm số căn cước ở hai trang (dòng ' + rowCC + ' chấm công).';
        if (recCC && recCC.cccd && bo.bl && bo.bl.ds) {
          var nguoiC = timNguoiKq(recCC.cccd, tenCC);
          var tapCC = tapTen(tenCC, nguoiC ? nguoiC.ten_tra : null);
          for (var j = 0; j < bo.bl.ds.length; j++) {
            var rb = bo.bl.ds[j];
            if (!rb.cccd || rb.cccd === recCC.cccd || gocHoSo(rb.cccd) === gocHoSo(recCC.cccd)) continue;
            if (!(coTenTrongTap(tapCC, rb.ten_raw) || (rb.ten_raw && coTenTrongTap(tapCC, rb.ten_raw)))) continue;
            var ss2 = moTaCanCuoc(tenCC, rb.cccd_raw, recCC.cccd_raw, oCC);
            if (ss2) { soKiaCC = ss2.soKia; cau = ss2.cau; goiYCC = ss2.goiY + ' Người này chỉ có ở chấm công nên chưa có phiếu.'; }
            break;
          }
        }
        them(nenXem, daNen, {
          ma: 'chi_co_cham_cong', ten: tenCC, ten_tra: bienTheTen(tenCC),
          cau: cau, goiY: goiYCC,
          trang: tCC, o: oCC, giaTri: recCC ? recCC.cccd_raw : '', soKia: soKiaCC,
          cachSua: 'Kiểm số căn cước ở hai trang cho khớp nhau.', soTien: 0
        }, (recCC ? recCC.cccd : '') || tenCC);
        return;
      }
      if (/^Không thấy dòng "Tổng cộng"/.test(L)) {
        them(nenXem, daNen, {
          ma: 'thieu_dong_tong', ten: '', ten_tra: [],
          cau: 'Không thấy dòng Tổng cộng trong bảng lương.', goiY: L,
          trang: cb.trang || tBL, o: cb.o || '', giaTri: '', cachSua: 'Thêm dòng Tổng cộng.', soTien: 0
        }, '');
        return;
      }
      if (/ghi tháng .* máy lấy kỳ/.test(L)) {
        them(nenXem, daNen, {
          ma: 'thang_lech', ten: '', ten_tra: [],
          cau: 'Ô ' + (cb.o || '') + ' ghi tháng khác ngày cuối bảng công.', goiY: L,
          trang: cb.trang || '', o: cb.o || '', giaTri: '', cachSua: 'Sửa chữ tháng cho khớp ngày bảng công.', soTien: 0
        }, '');
        return;
      }
      if (/^Hai hồ sơ nhà máy cùng một CCCD thực/.test(L)) {
        var mn = /\(([^)]+)\)/.exec(L);
        var tenTrung = mn ? mn[1] : '';
        them(nenXem, daNen, {
          ma: 'trung_cccd_thuc', ten: tenTrung, ten_tra: bienTheTen(tenTrung),
          cau: 'Có hai hồ sơ nhà máy cùng một CCCD thực.', goiY: L,
          trang: cb.trang || tCC, o: cb.o || '', giaTri: '', cachSua: 'Kiểm lại hồ sơ phụ của người này.', soTien: 0
        }, tenTrung || cb.o || '');
        return;
      }
      if (/^Các hồ sơ …/.test(L)) {
        them(nenXem, daNen, {
          ma: 'trung_so_goc', ten: '', ten_tra: [],
          cau: 'Các hồ sơ phụ ghi CCCD thực khác nhau.', goiY: L,
          trang: cb.trang || tCC, o: cb.o || '', giaTri: '', cachSua: 'Kiểm lại cột CCCD THỰC của các hồ sơ phụ.', soTien: 0
        }, cb.o || '');
        return;
      }
      them(nenXem, daNen, {
        ma: 'canh_bao', ten: '', ten_tra: [],
        cau: L, goiY: L, trang: cb.trang || '', o: cb.o || '', giaTri: '',
        cachSua: '', soTien: 0
      }, cb.o || '');
    });

    // ----- 4. ô giờ một ngày trên 24 hoặc chữ lạ -----
    nguoiKq.forEach(function (n) {
      if (!n || !n.luong) return;
      var ten = tenCua(n);
      var dsLoi = [];
      var rows = n.cccd_nha_may && bo.cc && bo.cc.theoCCCD ? bo.cc.theoCCCD[n.cccd_nha_may] : null;
      var caDs = n.cong && Array.isArray(n.cong.ca) ? n.cong.ca : [];
      var ngayDs = n.cong && Array.isArray(n.cong.ngay) ? n.cong.ngay : [];
      caDs.forEach(function (ca) {
        if (!ca || !Array.isArray(ca.gio)) return;
        var row = null;
        if (rows) for (var z = 0; z < rows.length; z++) if (!ca.ma || rows[z].ca === ca.ma) { row = rows[z]; break; }
        ca.gio.forEach(function (g, i) {
          var loi = null;
          if (typeof g === 'number' && isFinite(g) && g > 24) loi = { loai: 'qua24', val: g };
          else if (typeof g === 'string' && g.trim() !== '' && !laKyHieuChu(g)) loi = { loai: 'chu', val: g.trim() };
          if (!loi) return;
          dsLoi.push({
            loai: loi.loai, val: loi.val, ngay: ngayDs[i] || '',
            o: row && bo.cc && bo.cc.cot_ngay ? tenO(row.dong, bo.cc.cot_ngay + i) : ''
          });
        });
      });
      if (!dsLoi.length) return;
      var d0 = dsLoi[0];
      var cau;
      if (d0.loai === 'qua24') cau = 'Ô giờ ngày ' + (ngayNgan(d0.ngay) || '?') + ' ghi ' + chuSo(d0.val) + ' giờ, quá 24 giờ.';
      else cau = 'Ô giờ ngày ' + (ngayNgan(d0.ngay) || '?') + ' ghi "' + d0.val + '", không phải số giờ.';
      if (dsLoi.length > 1) cau += ' Còn ' + (dsLoi.length - 1) + ' ô nữa.';
      danhDau(n, 'nen');
      them(nenXem, daNen, {
        ma: 'gio_bat_thuong', ten: ten, ten_tra: tenTraCua(n, ten),
        cau: cau,
        goiY: 'Sửa thành số giờ hoặc ký hiệu nghỉ hợp lệ (' + KY_HIEU.join(', ') + ').',
        trang: tCC, o: d0.o, giaTri: d0.val,
        cachSua: 'Sửa ô giờ này cho đúng.', soTien: 0
      }, khoaNguoi(n));
    });

    // ----- 5. thực lĩnh âm (người KTT không nhắc ở đây) -----
    var dsKtt = [];
    nguoiKq.forEach(function (n) {
      if (!n || !n.luong || laKTT(n)) return;
      var thuc = Number(n.luong.thuc_linh) || 0;
      if (thuc >= 0) return;
      var ten = tenCua(n);
      var rec = bo.bl && bo.bl.theoCCCD ? bo.bl.theoCCCD[n.cccd_nha_may] : null;
      danhDau(n, 'nen');
      them(nenXem, daNen, {
        ma: 'thuc_linh_am', ten: ten, ten_tra: tenTraCua(n, ten),
        cau: ten + ' có thực lĩnh âm: ' + soDep(thuc) + ' đ.',
        goiY: 'Kiểm lại lương, phụ cấp và khoản trừ của dòng này.',
        trang: tBL, o: rec ? rec.o_thuc_linh : '', giaTri: rec ? rec.thuc_linh_raw : thuc,
        cachSua: 'Sửa lại số tiền cho đúng.', soTien: Math.abs(thuc)
      }, khoaNguoi(n));
    });

    // ----- 6. KTT (gộp sang deBiet) / người do nơi khác tuyển -----
    nguoiKq.forEach(function (n) {
      if (!n || !n.luong) return;
      var ten = tenCua(n);
      var rec = bo.bl && bo.bl.theoCCCD ? bo.bl.theoCCCD[n.cccd_nha_may] : null;
      if (laKTT(n)) {
        dsKtt.push({
          ten: ten, ten_tra: tenTraCua(n, ten), trang: tBL, o: rec ? rec.o_ky_nhan : '',
          cau: ten + ' ghi KTT nên công nhân không thấy phiếu.'
        });
      }
      var noiKhac = n.noi_khac || n.tuyen_noi_khac || n.do_noi_khac ||
        (n.nguon_tuyen && chuanChu(n.nguon_tuyen) === 'noi khac');
      if (noiKhac) {
        danhDau(n, 'nen');
        them(nenXem, daNen, {
          ma: 'noi_khac_tuyen', ten: ten, ten_tra: tenTraCua(n, ten),
          cau: ten + ' do nơi khác tuyển.',
          goiY: 'Kiểm lại người tuyển dụng của người này.',
          trang: tBL, o: rec ? rec.o_thuc_linh : '', giaTri: '', cachSua: '', soTien: Math.abs(Number(n.luong.thuc_linh) || 0)
        }, khoaNguoi(n));
      }
    });
    if (dsKtt.length) {
      them(deBiet, daBiet, {
        ma: 'an_ktt', ten: dsKtt.length + ' người ghi KTT', ten_tra: [],
        cau: dsKtt.length + ' người ghi KTT nên công nhân không thấy phiếu.',
        goiY: 'Ký nhận ghi KTT thì công nhân không thấy phiếu trên trang công nhân. Bỏ KTT nếu muốn công nhân thấy.',
        trang: tBL, o: '', giaTri: dsKtt.length, cachSua: 'Bỏ KTT ở cột Ký nhận nếu muốn công nhân thấy phiếu.',
        soTien: 0, ds: dsKtt
      }, 'group');
    }

    // ----- 7, 8. so tháng trước -----
    if (thangTruoc.length) {
      var truocNM = {}, truocTra = {}, truocGoc = {};
      thangTruoc.forEach(function (p) {
        if (!p) return;
        if (p.cccd_nha_may) {
          if (!truocNM[p.cccd_nha_may]) truocNM[p.cccd_nha_may] = p;
          var gp = gocHoSo(p.cccd_nha_may); if (gp && !truocGoc[gp]) truocGoc[gp] = p;
        }
        var tr = chuanSoGiayTo(p.cccd_tra || '') || String(p.cccd_tra || '');
        if (tr) (truocTra[tr] = truocTra[tr] || []).push(p);
      });
      function timTruoc(n) {
        if (n.cccd_nha_may && truocNM[n.cccd_nha_may]) return truocNM[n.cccd_nha_may];
        var gp = gocHoSo(n.cccd_nha_may || ''); if (gp && truocGoc[gp]) return truocGoc[gp];
        var tr = chuanSoGiayTo(n.cccd_tra || '');
        if (tr && truocTra[tr] && truocTra[tr].length === 1) return truocTra[tr][0];
        return null;
      }
      var dauKy = '', cuoiKy = '';
      nguoiKq.forEach(function (n) {
        var ng = (n && n.cong && Array.isArray(n.cong.ngay)) ? n.cong.ngay : [];
        ng.forEach(function (d) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d || ''))) return;
          if (!dauKy || d < dauKy) dauKy = d;
          if (!cuoiKy || d > cuoiKy) cuoiKy = d;
        });
      });
      if (!dauKy && kq.thong_tin && /^\d{4}-\d{2}$/.test(String(kq.thong_tin.ky || ''))) {
        var yy = Number(kq.thong_tin.ky.substring(0, 4)), mm = Number(kq.thong_tin.ky.substring(5, 7));
        var truoc = mm === 1 ? { y: yy - 1, m: 12 } : { y: yy, m: mm - 1 };
        dauKy = truoc.y + '-' + ('0' + truoc.m).slice(-2) + '-26';
        cuoiKy = yy + '-' + ('0' + mm).slice(-2) + '-26';
      }
      function trongKy(d) { return /^\d{4}-\d{2}-\d{2}$/.test(d || '') && (!dauKy || d >= dauKy) && (!cuoiKy || d <= cuoiKy); }

      nguoiKq.forEach(function (n) {
        if (!n || !n.luong) return;
        var p = timTruoc(n);
        if (!p) return;
        var prevThuc = p.luong && typeof p.luong.thuc_linh === 'number' ? p.luong.thuc_linh : Number(p.luong && p.luong.thuc_linh);
        if (!isFinite(prevThuc) || prevThuc <= 0) return;
        var cur = Number(n.luong.thuc_linh) || 0;
        var lech = Math.abs(cur - prevThuc) / Math.abs(prevThuc);
        if (lech <= MOC_LECH) return;
        var giuaThang = trongKy(n.ngay_vao) || trongKy(n.ngay_nghi) || trongKy(p.ngay_nghi);
        var ten = tenCua(n);
        var rec = bo.bl && bo.bl.theoCCCD ? bo.bl.theoCCCD[n.cccd_nha_may] : null;
        var dongMuc = null;
        if (giuaThang) {
          var gCur = tongGio(n), gPrev = tongGio(p);
          if (gCur > 0 && gPrev > 0) {
            var rCur = cur / gCur, rPrev = prevThuc / gPrev;
            var lechR = Math.abs(rCur - rPrev) / Math.abs(rPrev);
            if (lechR <= MOC_LECH) return;
            dongMuc = {
              cau: 'Vào/nghỉ giữa tháng, tiền mỗi giờ lệch ' + Math.round(lechR * 100) + '% so tháng trước.',
              goiY: 'So theo tiền mỗi giờ: ' + soDep(rCur) + ' đ/giờ so với ' + soDep(rPrev) + ' đ/giờ tháng trước.'
            };
          }
        }
        if (!dongMuc) {
          dongMuc = {
            cau: ten + ' có thực lĩnh lệch ' + Math.round(lech * 100) + '% so tháng trước.',
            goiY: 'Tháng trước ' + soDep(prevThuc) + ' đ, tháng này ' + soDep(cur) + ' đ. Kiểm lại nếu có thay đổi.'
          };
        }
        danhDau(n, 'nen');
        them(nenXem, daNen, {
          ma: 'lech_thang_truoc', ten: ten, ten_tra: tenTraCua(n, ten),
          cau: dongMuc.cau, goiY: dongMuc.goiY,
          trang: tBL, o: rec ? rec.o_thuc_linh : '', giaTri: rec ? rec.thuc_linh_raw : cur,
          cachSua: 'Kiểm lại thực lĩnh tháng này so với tháng trước.', soTien: Math.abs(cur - prevThuc)
        }, khoaNguoi(n));
      });

      // 8. tháng trước có, tháng này không có
      var coNay = {};
      nguoiKq.forEach(function (n) {
        if (!n) return;
        if (n.cccd_nha_may) { coNay[n.cccd_nha_may] = 1; var g = gocHoSo(n.cccd_nha_may); if (g) coNay[g] = 1; }
        var tr = chuanSoGiayTo(n.cccd_tra || '') || String(n.cccd_tra || '');
        if (tr) coNay[tr] = 1;
      });
      thangTruoc.forEach(function (p) {
        if (!p) return;
        var nm = p.cccd_nha_may ? String(p.cccd_nha_may) : '', tr = chuanSoGiayTo(p.cccd_tra || '') || String(p.cccd_tra || '');
        if ((nm && coNay[nm]) || (nm && coNay[gocHoSo(nm)]) || (tr && coNay[tr])) return;
        var ten = p.ten_hien || p.ten_nha_may || (Array.isArray(p.ten_tra) && p.ten_tra[0]) || '';
        var prevThuc = p.luong ? Number(p.luong.thuc_linh) || 0 : 0;
        them(nenXem, daNen, {
          ma: 'thang_truoc_khong_co', ten: ten,
          ten_tra: Array.isArray(p.ten_tra) && p.ten_tra.length ? p.ten_tra.slice() : bienTheTen(ten),
          cau: (ten ? ten + ' có' : 'Có') + ' lương tháng trước, tháng này không có.',
          goiY: 'Kiểm người này có đi làm tháng này không, có bị bỏ dòng không.',
          trang: '', o: '', giaTri: prevThuc, cachSua: '', soTien: Math.abs(prevThuc)
        }, nm || tr || ten);
      });
    }

    // ----- 9. thiếu ngày sinh (gộp một mục) -----
    var thieuSinh = nguoiKq.filter(function (n) { return n && n.luong && !chuanChu(n.ngay_sinh || ''); });
    if (thieuSinh.length) {
      var thieuCot = canhBao.some(function (c) { return /^File không có cột "Ngày tháng năm sinh"/.test(String((c && c.loi) || '')); });
      var ten5 = thieuSinh.slice(0, 5).map(function (n) { return tenCua(n); }).filter(Boolean).join(', ');
      var N = thieuSinh.length;
      var goiY9 = thieuCot
        ? 'Thêm cột "Ngày tháng năm sinh" rồi gõ đủ ngày/tháng/năm.'
        : 'Gõ đủ ngày/tháng/năm (ví dụ 05/07/1990)' + (ten5 ? ' cho: ' + ten5 + (N > 5 ? ' và ' + (N - 5) + ' người nữa' : '') : '') + '.';
      them(deBiet, daBiet, {
        ma: 'thieu_ngay_sinh', ten: N + ' người chưa có ngày sinh', ten_tra: [],
        cau: N + ' người chưa có ngày sinh.',
        goiY: goiY9, trang: tCC, o: '', giaTri: N,
        cachSua: 'Gõ đủ ngày/tháng/năm sinh rồi chọn lại file.', soTien: 0
      }, 'group');
    }

    // ----- 10. chưa có trong hệ tuyển dụng (gộp một mục) -----
    var dsChua = [];
    var chua = dauVao.chuaCoTuyenDung;
    if (chua) {
      if (Array.isArray(chua)) dsChua = chua;
      else if (typeof chua === 'string') dsChua = [chua];
      else if (typeof chua === 'object') {
        if (Array.isArray(chua.nguoi)) dsChua = chua.nguoi;
        else if (Array.isArray(chua.ds)) dsChua = chua.ds;
        else if (Array.isArray(chua.cccd)) dsChua = chua.cccd.map(function (c) { return { cccd: c }; });
        else dsChua = Object.keys(chua).filter(function (k) { return chua[k]; });
      }
    }
    if (dsChua.length) {
      var tenChua = [], daChua = {};
      dsChua.forEach(function (item) {
        var ten = '', cccd = '';
        if (typeof item === 'string') cccd = item;
        else if (item && typeof item === 'object') {
          ten = item.ten || item.ten_hien || item.ho_ten || item.ten_nha_may || '';
          cccd = item.cccd || item.cccd_tra || item.cccd_nha_may || '';
        }
        var n = cccd ? timNguoiKq(cccd, '') : null;
        if (!n && ten) n = timNguoiKq('', ten);
        if (n) ten = tenCua(n) || ten;
        if (!ten) ten = String(cccd || '');
        var k = chuanTenTra(ten) || String(cccd);
        if (k && !daChua[k]) { daChua[k] = 1; tenChua.push(ten || String(cccd)); }
      });
      var NC = tenChua.length;
      if (NC) {
        var tenC5 = tenChua.slice(0, 5).join(', ');
        them(deBiet, daBiet, {
          ma: 'chua_co_tuyen_dung', ten: NC + ' người chưa có trong hệ tuyển dụng', ten_tra: [],
          cau: NC + ' người chưa có trong hệ tuyển dụng.',
          goiY: 'Kiểm danh sách tuyển dụng cho: ' + tenC5 + (NC > 5 ? ' và ' + (NC - 5) + ' người nữa' : '') + '.',
          trang: '', o: '', giaTri: NC, cachSua: 'Cập nhật danh sách tuyển dụng nếu cần.', soTien: 0
        }, 'group');
      }
    }

    // ----- gộp nhắc cùng loại trong nenXem (từ 4 người); chi_co_… luôn nêu từng người -----
    function gomNenXem(ds) {
      var CAU_NHOM = {
        gio_bat_thuong: 'có ô giờ bất thường',
        thuc_linh_am: 'có thực lĩnh âm',
        noi_khac_tuyen: 'do nơi khác tuyển',
        lech_thang_truoc: 'có thực lĩnh lệch trên 30% so tháng trước',
        thang_truoc_khong_co: 'có lương tháng trước, tháng này không có',
        thang_lech: 'ghi tháng lệch ngày bảng công',
        canh_bao: 'có cảnh báo cần xem'
      };
      var map = {}, thuTu = [];
      ds.forEach(function (m) {
        if (m.ma.indexOf('chi_co_') === 0) { thuTu.push({ rieng: m }); return; }
        if (!map[m.ma]) { map[m.ma] = { ma: m.ma, items: [] }; thuTu.push(map[m.ma]); }
        map[m.ma].items.push(m);
      });
      var ra = [];
      thuTu.forEach(function (x) {
        if (x.rieng) { ra.push(x.rieng); return; }
        var arr = x.items;
        if (arr.length < 4) { arr.forEach(function (m) { ra.push(m); }); return; }
        var N = arr.length, cum = CAU_NHOM[x.ma] || 'cùng một lỗi cần xem', tong = 0;
        arr.forEach(function (m) { tong += Number(m.soTien) || 0; });
        ra.push(mucChuan({
          ma: x.ma, ten: N + ' người ' + cum, ten_tra: [],
          cau: N + ' người ' + cum + '.',
          goiY: 'Bấm từng người trong danh sách để xem chỗ cần kiểm.',
          trang: '', o: '', giaTri: N, cachSua: '', soTien: tong,
          ds: arr.map(function (m) { return { ten: m.ten, ten_tra: m.ten_tra, trang: m.trang, o: m.o, cau: m.cau }; })
        }));
      });
      return ra;
    }
    nenXem = gomNenXem(nenXem);

    // ----- bảng người -----
    var banCuNM = {}, banCuTra = {};
    banCu.forEach(function (p) {
      if (!p) return;
      if (p.cccd_nha_may && !banCuNM[p.cccd_nha_may]) banCuNM[p.cccd_nha_may] = p;
      var tr = chuanSoGiayTo(p.cccd_tra || '') || String(p.cccd_tra || '');
      if (tr && !banCuTra[tr]) banCuTra[tr] = p;
    });
    function timBanCu(n) {
      if (n.cccd_nha_may && banCuNM[n.cccd_nha_may]) return banCuNM[n.cccd_nha_may];
      var tr = chuanSoGiayTo(n.cccd_tra || '') || String(n.cccd_tra || '');
      if (tr && banCuTra[tr]) return banCuTra[tr];
      return null;
    }
    var nguoi = nguoiKq.filter(function (n) { return n && n.luong; }).map(function (n) {
      var ten = tenCua(n), gio = tongGio(n);
      var l = n.luong;
      var tl = tongTien(l.luong, l.tong_luong), pc = tongTien(l.phu_cap, l.tong_phu_cap), tru = tongTien(l.khau_tru, l.tong_khau_tru);
      var thuc = Number(l.thuc_linh) || 0;
      var old = timBanCu(n);
      var cu = old && old.luong && old.luong.thuc_linh != null ? Number(old.luong.thuc_linh) : null;
      var k = khoaNguoi(n);
      return {
        ten: ten, ten_tra: tenTraCua(n, ten),
        gio: gio, luong: tl, phuCap: pc, tru: tru, thucLinh: thuc,
        cu: cu, lech: cu == null ? null : thuc - cu,
        dau: dauPhai[k] ? 'phai' : (dauNen[k] ? 'nen' : '')
      };
    });
    var tongG = 0, tongT = 0;
    nguoi.forEach(function (d) { tongG += Number(d.gio) || 0; tongT += Number(d.thucLinh) || 0; });

    return {
      phaiSua: sapXep(phaiSua),
      nenXem: sapXep(nenXem),
      deBiet: sapXep(deBiet),
      nguoi: nguoi,
      tong: { nguoi: nguoi.length, gio: tron(tongG, 2), thucLinh: Math.round(tongT) }
    };
  }

  goc.SoatFile = { soat: soat, MOC_LECH: MOC_LECH };
})(typeof window !== 'undefined' ? window : globalThis);
