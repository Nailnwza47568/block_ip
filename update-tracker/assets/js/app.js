/*
 * NovaTrack — update tracker for LoginWatch and other projects (block_ip/update-tracker)
 * Real past updates come from LoginWatch git commits in Nailnwza47568/block_ip,
 * plus verified work logs such as the Control Panel unslop pass.
 * Future entries are monthly security-patch plans; there is no Danger Zone here.
 */
(function () {
  'use strict';

  var data = window.LOGINWATCH_UPDATES;
  if (!data) return;

  var $ = function (sel) { return document.querySelector(sel); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function isoOf(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function dateOf(iso) {
    var p = iso.split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function utcDay(iso) {
    var p = iso.split('-');
    return Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function formatDate(iso) {
    var d = dateOf(iso);
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
  }

  function formatThaiDate(iso) {
    var d = dateOf(iso);
    return d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()] + ' ' + (d.getFullYear() + 543);
  }

  function relativeDays(iso) {
    var diff = Math.round((utcDay(iso) - utcDay(todayISO)) / 86400000);
    if (diff === 0) return 'วันนี้';
    if (diff > 0) return 'อีก ' + diff + ' วัน';
    return 'ผ่านมา ' + Math.abs(diff) + ' วัน';
  }

  /* ------------------------------------------------------------------------
     Dates and splits
     ------------------------------------------------------------------------ */
  var today = new Date();
  var todayISO = isoOf(today);

  var items = data.items.slice().sort(function (a, b) {
    return a.date.localeCompare(b.date);
  });
  var doneItems = items.filter(function (item) { return item.date <= todayISO; });
  var plannedItems = items.filter(function (item) { return item.date > todayISO; });
  var latestReal = doneItems.filter(function (item) { return item.commit; }).slice(-1)[0] ||
    items.filter(function (item) { return item.commit; }).slice(-1)[0];
  var nextItem = plannedItems[0] || null;

  /* ------------------------------------------------------------------------
     Hero: latest real commit + copy button
     ------------------------------------------------------------------------ */
  var projectCode = $('#projectCode');
  var latestLine = $('#latestLine');
  if (projectCode) projectCode.textContent = latestReal.version;
  if (latestLine) {
    latestLine.innerHTML =
      '<span class="dot" aria-hidden="true"></span>' +
      '<span>อัปเดตล่าสุด: <strong>' + esc(latestReal.title) + '</strong> · ' +
      '<time datetime="' + esc(latestReal.date) + '">' + esc(formatDate(latestReal.date)) + '</time></span>';
  }

  var copyCode = $('#copyCode');
  var copyTip = $('#copyTip');
  var toast = $('#toast');
  var toastTimer = null;

  function showToast(text) {
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }

  function legacyCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(area);
    return ok;
  }

  if (copyCode) {
    copyCode.addEventListener('click', function () {
      var text = data.items.filter(function (item) { return item.commit; }).slice(-1)[0].version;
      function done(ok) {
        if (copyTip) {
          copyTip.textContent = ok ? 'คัดลอกแล้ว' : 'คัดลอกไม่สำเร็จ';
          copyTip.classList.add('show');
          setTimeout(function () { copyTip.classList.remove('show'); }, 1700);
        }
        if (ok) showToast('คัดลอก ' + text + ' แล้ว');
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(legacyCopy(text)); });
      } else {
        done(legacyCopy(text));
      }
    });
  }

  /* ------------------------------------------------------------------------
     Progress panel
     ------------------------------------------------------------------------ */
  var total = items.length;
  var completed = doneItems.length;
  var percent = total ? Math.round((completed / total) * 100) : 0;
  var progressCount = $('#progressCount');
  var progressTrack = $('#progressTrack');
  var progressBar = $('#progressBar');
  var nextRow = $('#nextRow');
  var nextTitle = $('#nextTitle');
  var nextPill = $('#nextPill');

  if (progressCount) progressCount.textContent = completed + ' จาก ' + total + ' อัปเดตแล้ว';
  if (progressTrack) {
    progressTrack.setAttribute('aria-valuenow', String(percent));
  }
  if (progressBar) {
    progressBar.style.width = '0%';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { progressBar.style.width = percent + '%'; });
    });
  }
  if (nextRow) {
    if (nextItem) {
      if (nextTitle) nextTitle.textContent = nextItem.title;
      if (nextPill) nextPill.textContent = relativeDays(nextItem.date);
    } else {
      nextRow.hidden = true;
    }
  }

  /* ------------------------------------------------------------------------
     Timeline
     ------------------------------------------------------------------------ */
  var timelineList = $('#timelineList');
  if (timelineList) {
    var html = '';
    var todayInserted = false;

    function todayMarkup() {
      return '<li class="tl-now"><span class="tl-now-pill"><svg class="icon" aria-hidden="true"><use href="#i-clock"></use></svg>' +
        'วันนี้ · ' + esc(formatThaiDate(todayISO)) + '</span></li>';
    }

    items.forEach(function (item, index) {
      var isDone = item.date <= todayISO;
      var isNext = nextItem && item.id === nextItem.id;
      var isLatest = latestReal && item.id === latestReal.id;
      var tag = isLatest ? '<span class="tag latest">ล่าสุด</span>' : (!isDone ? '<span class="tag scheduled">กำหนดการ</span>' : '');
      var version = item.commit
        ? '<a class="update-version" href="' + esc(data.repo.url + '/commit/' + item.commit) + '" target="_blank" rel="noopener noreferrer" title="ดูคอมมิตนี้บน GitHub">' + esc(item.version) + '</a>'
        : '<span class="update-version">' + esc(item.version) + '</span>';
      var project = item.project
        ? '<span class="update-project">' + esc(item.project) + '</span>'
        : '';
      var points = isDone && item.points && item.points.length
        ? '<ul class="update-points">' + item.points.map(function (point) { return '<li>' + esc(point) + '</li>'; }).join('') + '</ul>'
        : '';

      if (!isDone && !todayInserted) {
        html += todayMarkup();
        todayInserted = true;
      }

      html += '<li class="update ' + (isDone ? 'is-done' : 'is-scheduled') + (isNext ? ' is-next' : '') + (isLatest ? ' is-latest' : '') + '" style="--delay:' + Math.min(index, 5) * 40 + 'ms">' +
        '<span class="marker" aria-hidden="true"><svg class="icon"><use href="#' + (isDone ? 'i-check' : 'i-clock') + '"></use></svg></span>' +
        '<div class="update-head">' +
          '<h2>' + esc(item.title) + '</h2>' +
          '<time class="update-time" datetime="' + esc(item.date) + '">' + esc(formatDate(item.date)) + '</time>' +
          tag +
        '</div>' +
        '<div class="update-tags">' + version + project + '<span class="update-cat">' + esc(item.category) + '</span></div>' +
        '<p class="update-desc">' + esc(item.summary) + '</p>' +
        points +
      '</li>';
    });

    if (!todayInserted) html += todayMarkup();
    timelineList.innerHTML = html;
  }
})();
