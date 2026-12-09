/* FSProcurement — loader dùng chung cho dữ liệu đấu thầu (Finsuccess Data Center → data/procurement/).
   Không phụ thuộc thư viện. Dùng ở mọi độ sâu trang bằng tùy chọn base:
     FSProcurement.load({base: '../data/procurement/'}).then(p => p.getCompany('VCG'))
   Quy tắc (DATA_CONTRACT.md, mục Loader):
   1. manifest.json tải với cache:'no-store'; dataset_version được KHÓA cho cả phiên (mỗi base một client).
   2. schema_version major phải bằng 1 (manifest và từng tệp).
   3. Tệp tải lười, URL kèm ?v={dataset_version}; đường dẫn phải nằm trong versions/{dataset_version}/.
   4. Tùy chọn kiểm sha256 + bytes bằng SubtleCrypto (tắt mặc định).
   5. Lỗi bất kỳ → Promise bị từ chối với FSProcurement.ProcurementError có .code; trang hiển thị trạng thái
      thiếu dữ liệu. Không bao giờ quay về số cũ, không trộn phiên bản. */
(function (root) {
  'use strict';

  var SCHEMA_MAJOR = 1;
  var TICKER_RE = /^[A-Za-z0-9_-]{1,16}$/;
  var KEY_RE = /^[A-Za-z0-9_-]{1,64}$/;

  var MESSAGES = {
    manifest_fetch: 'Không tải được manifest dữ liệu đấu thầu',
    manifest_invalid: 'Manifest dữ liệu đấu thầu không hợp lệ',
    schema_unsupported: 'Phiên bản cấu trúc dữ liệu không được hỗ trợ',
    not_found: 'Không có tệp dữ liệu này trong phiên bản hiện tại',
    file_fetch: 'Không tải được tệp dữ liệu',
    file_invalid: 'Tệp dữ liệu không hợp lệ',
    checksum_mismatch: 'Tệp dữ liệu sai checksum so với manifest',
    version_mismatch: 'Tệp dữ liệu không cùng phiên bản với manifest',
    verify_unavailable: 'Trình duyệt không hỗ trợ kiểm checksum (cần HTTPS hoặc localhost)',
    bad_argument: 'Tham số không hợp lệ'
  };

  function ProcurementError(code, detail, cause) {
    var msg = (MESSAGES[code] || 'Lỗi dữ liệu đấu thầu') + (detail ? ' (' + detail + ')' : '');
    var err = new Error(msg);
    err.name = 'ProcurementError';
    err.code = code;
    err.detail = detail || null;
    if (cause) err.cause = cause;
    Object.setPrototypeOf(err, ProcurementError.prototype);
    return err;
  }
  ProcurementError.prototype = Object.create(Error.prototype);
  ProcurementError.prototype.constructor = ProcurementError;

  function isError(e) { return !!e && e.name === 'ProcurementError' && typeof e.code === 'string'; }
  function reject(code, detail, cause) { return Promise.reject(ProcurementError(code, detail, cause)); }
  function major(v) { var m = /^(\d+)\.\d+\.\d+$/.exec(String(v == null ? '' : v)); return m ? Number(m[1]) : NaN; }
  function isObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }

  function normBase(base) {
    var b = String(base == null ? '../data/procurement/' : base);
    return b.charAt(b.length - 1) === '/' ? b : b + '/';
  }

  function hex(buf) {
    var a = new Uint8Array(buf), s = '';
    for (var i = 0; i < a.length; i++) s += (a[i] < 16 ? '0' : '') + a[i].toString(16);
    return s;
  }

  function validateManifest(m) {
    if (!isObj(m)) return 'không phải object';
    if (major(m.schema_version) !== SCHEMA_MAJOR) return 'schema';
    if (typeof m.dataset_version !== 'string' || !/^[A-Za-z0-9_-]{6,64}$/.test(m.dataset_version)) return 'dataset_version';
    if (!isObj(m.files)) return 'files';
    var prefix = 'versions/' + m.dataset_version + '/';
    for (var k in m.files) {
      if (!Object.prototype.hasOwnProperty.call(m.files, k)) continue;
      var f = m.files[k];
      if (!isObj(f) || typeof f.path !== 'string') return 'files.' + k;
      // Mọi tệp phải thuộc đúng thư mục phiên bản đang khóa: không trộn phiên bản.
      if (f.path.indexOf(prefix) !== 0 || f.path.indexOf('..') !== -1) return 'path ' + k;
    }
    return '';
  }

  function Client(opts) {
    opts = opts || {};
    this.base = normBase(opts.base);
    this.verify = !!opts.verify;
    this._fetch = opts.fetch || (typeof fetch === 'function' ? fetch.bind(root) : null);
    this._manifest = null;      // Promise<manifest>
    this._m = null;             // manifest object khi đã tải
    this._cache = {};           // key -> Promise<json>
  }

  Client.prototype._get = function (url, init) {
    if (!this._fetch) return Promise.reject(new Error('fetch không khả dụng'));
    return this._fetch(url, init);
  };

  Client.prototype.getManifest = function () {
    var self = this;
    if (this._manifest) return this._manifest;
    this._manifest = this._get(this.base + 'manifest.json', {cache: 'no-store'})
      .then(function (r) {
        if (!r || !r.ok) throw ProcurementError('manifest_fetch', 'HTTP ' + (r ? r.status : '?'));
        return r.json().catch(function (e) { throw ProcurementError('manifest_invalid', 'JSON', e); });
      }, function (e) { throw isError(e) ? e : ProcurementError('manifest_fetch', e && e.message, e); })
      .then(function (m) {
        var bad = validateManifest(m);
        if (bad === 'schema') throw ProcurementError('schema_unsupported', 'manifest ' + (m && m.schema_version));
        if (bad) throw ProcurementError('manifest_invalid', bad);
        self._m = m;
        return m;
      });
    // Lỗi manifest không được cache vĩnh viễn: lần gọi sau thử lại (vẫn không có số cũ).
    this._manifest.catch(function () { self._manifest = null; });
    return this._manifest;
  };

  Client.prototype.datasetVersion = function () { return this._m ? this._m.dataset_version : null; };
  Client.prototype.asOf = function () { return this._m ? (this._m.data_as_of || null) : null; };
  Client.prototype.publishedAt = function () { return this._m ? (this._m.published_at || null) : null; };
  Client.prototype.sources = function () { return this._m && Array.isArray(this._m.sources) ? this._m.sources.slice() : []; };

  /** Khóa tệp có trong manifest đang khóa (vd 'companies/VCG', 'packages/VCG/2024'). */
  Client.prototype.keys = function (prefix) {
    if (!this._m) return [];
    var p = prefix || '';
    return Object.keys(this._m.files).filter(function (k) { return k.indexOf(p) === 0; }).sort();
  };
  /** URL đã gắn ?v= của một khóa (dùng cho dòng nguồn bấm được). */
  Client.prototype.fileUrl = function (key) {
    if (!this._m || !this._m.files[key]) return null;
    return this.base + this._m.files[key].path + '?v=' + encodeURIComponent(this._m.dataset_version);
  };
  Client.prototype.sectorKeys = function () { return this.keys('sectors/').map(function (k) { return k.slice(8); }); };
  /** Năm có tệp packages cho mã (số), cộng 'undated' nếu có. */
  Client.prototype.packageYears = function (ticker) {
    var t = String(ticker || '').toUpperCase(), pre = 'packages/' + t + '/';
    return this.keys(pre).map(function (k) { var y = k.slice(pre.length); return y === 'undated' ? y : Number(y); })
      .sort(function (a, b) { return a === 'undated' ? 1 : b === 'undated' ? -1 : a - b; });
  };

  Client.prototype._file = function (key, check) {
    var self = this;
    if (this._cache[key]) return this._cache[key];
    var p = this.getManifest().then(function (m) {
      var f = m.files[key];
      if (!f) throw ProcurementError('not_found', key);
      var url = self.base + f.path + '?v=' + encodeURIComponent(m.dataset_version);
      return self._get(url, {cache: 'default'}).then(function (r) {
        if (!r || !r.ok) throw ProcurementError('file_fetch', key + ' HTTP ' + (r ? r.status : '?'));
        if (!self.verify) return r.json().catch(function (e) { throw ProcurementError('file_invalid', key + ' JSON', e); });
        var subtle = root.crypto && root.crypto.subtle;
        if (!subtle || typeof TextDecoder === 'undefined') throw ProcurementError('verify_unavailable', key);
        return r.arrayBuffer().then(function (buf) {
          if (typeof f.bytes === 'number' && buf.byteLength !== f.bytes) throw ProcurementError('checksum_mismatch', key + ' bytes');
          return subtle.digest('SHA-256', buf).then(function (d) {
            if (typeof f.sha256 !== 'string' || hex(d) !== f.sha256.toLowerCase()) throw ProcurementError('checksum_mismatch', key);
            try { return JSON.parse(new TextDecoder('utf-8').decode(buf)); }
            catch (e) { throw ProcurementError('file_invalid', key + ' JSON', e); }
          });
        });
      }, function (e) { throw isError(e) ? e : ProcurementError('file_fetch', key, e); }).then(function (j) {
        if (!isObj(j)) throw ProcurementError('file_invalid', key);
        if (major(j.schema_version) !== SCHEMA_MAJOR) throw ProcurementError('schema_unsupported', key + ' ' + j.schema_version);
        // Ngày dữ liệu của tệp phải khớp manifest đang khóa.
        if (m.data_as_of && j.as_of && j.as_of !== m.data_as_of) throw ProcurementError('version_mismatch', key + ' as_of ' + j.as_of);
        if (check) { var bad = check(j); if (bad) throw ProcurementError('file_invalid', key + ' ' + bad); }
        return j;
      });
    });
    this._cache[key] = p;
    // Lỗi không cache: lần gọi sau thử lại cùng phiên bản đang khóa.
    p.catch(function () { if (self._cache[key] === p) delete self._cache[key]; });
    return p;
  };

  Client.prototype.getCompanyIndex = function () {
    return this._file('company_index', function (j) { return Array.isArray(j.companies) ? '' : 'companies'; });
  };
  Client.prototype.getCoverage = function () {
    return this._file('coverage', function (j) { return isObj(j.global) ? '' : 'global'; });
  };
  Client.prototype.getPipeline = function () {
    return this._file('pipeline', function (j) { return Array.isArray(j.rows) ? '' : 'rows'; });
  };
  Client.prototype.getCompany = function (ticker) {
    var t = String(ticker || '').toUpperCase();
    if (!TICKER_RE.test(t)) return reject('bad_argument', 'ticker');
    return this._file('companies/' + t, function (j) { return j.ticker === t && Array.isArray(j.annual) ? '' : 'ticker/annual'; });
  };
  Client.prototype.getSector = function (key) {
    if (!KEY_RE.test(String(key || ''))) return reject('bad_argument', 'sector');
    return this._file('sectors/' + key, function (j) { return j.sector === key && Array.isArray(j.rows) ? '' : 'sector/rows'; });
  };
  Client.prototype.getPeers = function (key) {
    if (!KEY_RE.test(String(key || ''))) return reject('bad_argument', 'sector');
    return this._file('peers/' + key, function (j) { return j.sector === key && Array.isArray(j.rows) ? '' : 'sector/rows'; });
  };
  /** year: số năm (2024) hoặc 'undated'. Năm không có tệp → lỗi 'not_found' (trang hiển thị "không có kết quả"). */
  Client.prototype.getPackages = function (ticker, year) {
    var t = String(ticker || '').toUpperCase();
    var y = year === 'undated' ? 'undated' : String(year);
    if (!TICKER_RE.test(t) || !(y === 'undated' || /^\d{4}$/.test(y))) return reject('bad_argument', 'ticker/year');
    return this._file('packages/' + t + '/' + y, function (j) {
      if (j.ticker !== t || !Array.isArray(j.awards)) return 'ticker/awards';
      if (y === 'undated' ? j.year !== null : Number(j.year) !== Number(y)) return 'year';
      return '';
    });
  };
  /** Kiểm có phiên bản mới hơn trên server (không đổi phiên bản đang khóa; trang chỉ nhắc tải lại). */
  Client.prototype.checkForUpdate = function () {
    var self = this;
    return this.getManifest().then(function (cur) {
      return self._get(self.base + 'manifest.json', {cache: 'no-store'}).then(function (r) { return r && r.ok ? r.json() : null; })
        .then(function (m) { return m && m.dataset_version && m.dataset_version !== cur.dataset_version ? m.dataset_version : null; },
          function () { return null; });
    });
  };

  var clients = {};
  function resolveKey(base) {
    try { return new URL(normBase(base), root.location ? root.location.href : 'http://x/').href; } catch (e) { return normBase(base); }
  }
  /** Client theo base, dùng chung trong phiên (mọi chart của trang đọc cùng một dataset_version). */
  function client(opts) {
    opts = opts || {};
    var k = resolveKey(opts.base) + (opts.verify ? '#verify' : '');
    if (!clients[k] || opts.fresh) clients[k] = new Client(opts);
    return clients[k];
  }
  /** Tải và khóa manifest; trả Promise<Client>. */
  function load(opts) {
    var c = client(opts);
    return c.getManifest().then(function () { return c; });
  }

  var api = {
    load: load,
    client: client,
    Client: Client,
    ProcurementError: ProcurementError,
    isError: isError,
    messages: MESSAGES,
    SCHEMA_MAJOR: SCHEMA_MAJOR
  };
  root.FSProcurement = api;
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
