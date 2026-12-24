(function () {
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var views = $$('.view');
  var nav = $('.bar nav');
  var menus = {
    migraciones: ['Migraciones', [['migraciones', 'Proyectos'], ['metodo', 'Cómo trabajo']]],
    integraciones: ['Integraciones', []],
    educacion: ['Plataforma educativa', []],
    trabajos: ['Otros trabajos', []],
    'sobre-mi': ['Sobre mí', []],
    contacto: ['Contacto', []]
  };
  var first = true;
  var now = null;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Cambia la pantalla con una transición si el navegador la admite */
  function move(kind, change) {
    if (!document.startViewTransition || calm.matches || document.hidden) { change(); return; }
    document.documentElement.dataset.go = kind;
    var done = false;
    var t = document.startViewTransition(function () { done = true; change(); });
    /* En equipos lentos se cambia sin animación, para no hacer esperar */
    setTimeout(function () { if (!done) t.skipTransition(); }, 250);
    t.ready.catch(function () {});
    t.finished.catch(function () {}).then(function () {
      delete document.documentElement.dataset.go;
      $$('.card').forEach(function (c) { c.style.viewTransitionName = ''; });
    });
  }
  function cardOf(id) { return $('.kanban li[data-id="' + id + '"] .card'); }

  function route() {
    var id = location.hash.slice(1) || 'inicio';
    if (first) { show(); return; }
    if (now === 'migraciones' && cardOf(id)) cardOf(id).style.viewTransitionName = 'rec';
    var from = now;
    move(id === 'inicio' ? 'home' : from === 'inicio' ? 'app' : 'page', function () {
      $$('.card').forEach(function (c) { c.style.viewTransitionName = ''; });
      if (id === 'migraciones' && cardOf(from)) cardOf(from).style.viewTransitionName = 'rec';
      show();
    });
  }

  function show() {
    var id = location.hash.slice(1) || 'inicio';
    var view = document.getElementById(id);
    if (!view || !view.classList.contains('view')) { id = 'inicio'; view = document.getElementById(id); }
    now = id;
    views.forEach(function (v) { v.hidden = v !== view; });
    var app = view.dataset.app;
    var menu = menus[app];
    document.body.classList.toggle('at-home', id === 'inicio');
    $('.app-name').textContent = menu ? menu[0] : 'Pol Reig Plazas';
    $('.app-name').href = '#' + (menu ? app : 'inicio');
    nav.innerHTML = '';
    (menu ? menu[1] : []).forEach(function (m) {
      var a = document.createElement('a');
      a.href = '#' + m[0];
      a.textContent = m[1];
      if (m[0] === id || (m[0] === 'migraciones' && id !== 'metodo')) a.setAttribute('aria-current', 'page');
      nav.appendChild(a);
    });
    document.title = id === 'inicio' ? 'Pol Reig Plazas | Desarrollador Odoo en Barcelona' : view.dataset.title + ' | Pol Reig Plazas';
    window.scrollTo(0, 0);
    requestAnimationFrame(function () { window.scrollTo(0, 0); });
    if (!first) { var h = $('h1', view); if (h) h.focus({ preventScroll: true }); }
    first = false;
  }
  window.addEventListener('hashchange', route);

  /* Pestañas */
  $$('.book').forEach(function (book) {
    var tabs = $$('[role=tab]', book);
    var panels = $$('[role=tabpanel]', book);
    function pick(n, focus) {
      tabs.forEach(function (t, i) {
        t.setAttribute('aria-selected', String(i === n));
        t.tabIndex = i === n ? 0 : -1;
        panels[i].hidden = i !== n;
        panels[i].classList.toggle('moved', i === n && !first);
      });
      if (focus) tabs[n].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(i); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') pick((i + 1) % tabs.length, true);
        if (e.key === 'ArrowLeft') pick((i + tabs.length - 1) % tabs.length, true);
      });
    });
    pick(0);
  });

  /* El botón de la barra de estado abre la pestaña del ejemplo */
  $$('[data-tab]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = document.getElementById(b.dataset.tab);
      t.click();
      t.closest('.book').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
    });
  });

  /* Búsqueda, filtros, grupos y vistas */
  var mig = document.getElementById('migraciones');
  var input = $('input[type=search]', mig);
  var drop = $('.drop', mig);
  var filters = $$('[data-f]', mig);
  var groups = $$('[data-g]', mig);
  var kanban = $('.kanban', mig);
  var cards = $$('.kanban li', mig);
  var by = 'origen';
  var plain = function (s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
  var isOn = function (b) { return b.getAttribute('aria-pressed') === 'true'; };

  function facet(text, cls, off) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = text;
    b.setAttribute('aria-label', 'Quitar ' + text);
    b.addEventListener('click', function () { off(); input.focus(); });
    $('.facets', mig).appendChild(b);
  }
  function columns() {
    var keys = [];
    cards.forEach(function (c) { var g = c.dataset[by]; if (!c.hidden && keys.indexOf(g) < 0) keys.push(g); });
    if (by !== 'origen') keys.sort();
    kanban.innerHTML = '';
    keys.forEach(function (key) {
      var mine = cards.filter(function (c) { return !c.hidden && c.dataset[by] === key; });
      var col = document.createElement('div');
      col.className = 'col';
      col.innerHTML = '<h2><span></span></h2><div class="sum"><div class="meter" aria-hidden="true">' + mine.map(function (c) { return '<i class="' + c.dataset.c + '"></i>'; }).join('') + '</div><b>' + mine.length + '</b></div><ul></ul>';
      $('h2 span', col).textContent = key;
      mine.forEach(function (c) { $('ul', col).appendChild(c); });
      kanban.appendChild(col);
    });
  }
  function filter() {
    var words = plain(input.value).split(/\s+/).filter(Boolean);
    var on = filters.filter(isOn).map(function (b) { return b.dataset.f; });
    var test = function (el) {
      var q = plain(el.dataset.q);
      var tec = el.dataset.tec.split('|');
      el.hidden = !(words.every(function (w) { return q.indexOf(w) > -1; }) && (!on.length || on.some(function (f) { return tec.indexOf(f) > -1; })));
    };
    cards.forEach(test);
    $$('.pane:not(.kanban) [data-q]', mig).forEach(test);
    columns();
    $('.facets', mig).innerHTML = '';
    filters.filter(isOn).forEach(function (b) { facet(b.dataset.f, '', function () { b.setAttribute('aria-pressed', 'false'); glide(); }); });
    if (by !== 'origen') facet(groups.filter(isOn)[0].textContent, 'by', function () { group('origen'); });
    $('.empty', mig).hidden = cards.some(function (c) { return !c.hidden; });
  }
  /* Las tarjetas se deslizan hasta su sitio nuevo */
  function glide() {
    cards.forEach(function (c) { $('.card', c).style.viewTransitionName = 'card-' + c.dataset.id; });
    move('cards', filter);
  }
  function group(g) {
    by = g;
    groups.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.g === g)); });
    if (g !== 'origen') setView('kanban');
    glide();
  }
  input.addEventListener('input', filter);
  filters.forEach(function (b) {
    b.addEventListener('click', function () { b.setAttribute('aria-pressed', String(!isOn(b))); glide(); });
  });
  groups.forEach(function (b) { b.addEventListener('click', function () { group(b.dataset.g); }); });
  document.addEventListener('click', function (e) { if (!drop.contains(e.target)) drop.open = false; });
  drop.addEventListener('keydown', function (e) { if (e.key === 'Escape') { drop.open = false; $('summary', drop).focus(); } });
  $('.empty button', mig).addEventListener('click', function () {
    input.value = '';
    filters.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    filter();
    input.focus();
  });
  function setView(v) {
    $$('.switch button', mig).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); });
    $$('.pane', mig).forEach(function (p) { p.hidden = p.dataset.v !== v; });
  }
  $$('.switch button', mig).forEach(function (b) {
    b.addEventListener('click', function () { move('page', function () { setView(b.dataset.v); }); });
  });
  setView('kanban');
  filter();

  var table = $('.list', mig);
  $$('th button', table).forEach(function (b, i) {
    b.addEventListener('click', function () {
      var th = b.parentNode;
      var dir = th.getAttribute('aria-sort') === 'ascending' ? -1 : 1;
      $$('th', table).forEach(function (t) { t.removeAttribute('aria-sort'); });
      th.setAttribute('aria-sort', dir === 1 ? 'ascending' : 'descending');
      var body = $('tbody', table);
      $$('tr', body).sort(function (x, y) {
        return dir * x.cells[i].textContent.localeCompare(y.cells[i].textContent, 'es', { numeric: true });
      }).forEach(function (r) { body.appendChild(r); });
    });
  });
  $('tbody', table).addEventListener('click', function (e) {
    var r = e.target.closest('tr');
    if (r && !e.target.closest('a')) location.hash = $('a', r).hash;
  });

  /* Zendesk: importar por tandas */
  (function (d) {
    var box = $('.tickets', d), out = $('.out', d), go = $('[data-do=import]', d), again = $('[data-do=again]', d), n = 0;
    function stage(k) { $$('.status li', d).forEach(function (l, x) { l.className = x === k ? 'on' : ''; }); }
    for (var i = 0; i < 100; i++) box.appendChild(document.createElement('i'));
    go.addEventListener('click', function () {
      if (n === 100) {
        n = 0;
        $$('i', box).forEach(function (t) { t.className = ''; });
        go.textContent = 'Importar 25 tickets';
        again.disabled = true;
        stage(0);
        out.textContent = '0 de 100 tickets en Helpdesk.';
        return;
      }
      $$('i', box).slice(n, n + 25).forEach(function (t, k) { t.style.animationDelay = k * 12 + 'ms'; t.className = 'ok'; });
      n += 25;
      again.disabled = false;
      out.textContent = n + ' de 100 tickets en Helpdesk.' + (n === 100 ? ' Ya están todos.' : '');
      stage(n === 100 ? 2 : 1);
      if (n === 100) { go.textContent = 'Volver a empezar'; hurra('Los 100 tickets ya están en Helpdesk'); }
    });
    again.addEventListener('click', function () {
      out.textContent = 'Los 25 ya estaban, así que no se crea ninguno. Sigue habiendo ' + n + ' tickets en Helpdesk.';
    });
  })($('[data-demo=zendesk]'));

  /* Dafwin: códigos que chocan */
  (function (d) {
    var codes = ['40000125', '40000138', '41000300', '43000210', '43000224', '43000231', '57200010'];
    function draw() {
      var n = +$('input:checked', d).value;
      var cut = codes.map(function (c) { return c.slice(0, n); });
      var bad = 0;
      $('tbody', d).innerHTML = codes.map(function (c, i) {
        var hit = cut.filter(function (x) { return x === cut[i]; }).length > 1;
        if (hit) bad++;
        return '<tr' + (hit ? ' class="bad"' : '') + '><td>' + c + '</td><td>' + cut[i] + '</td><td>' + (hit ? 'Choca con otra' : 'Correcta') + '</td></tr>';
      }).join('');
      $('.out', d).textContent = bad ? bad + ' cuentas chocan: sus movimientos se mezclarían.' : 'No choca ninguna.';
    }
    d.addEventListener('change', draw);
    draw();
  })($('[data-demo=daf]'));

  /* Sage: asientos que cuadran o no */
  (function (d) {
    var rows = [['Compra de material', 350, 305], ['Nómina de marzo', 1840, 1840], ['Factura de luz', 212, 212], ['Alquiler', 900, 890], ['Venta', 1250, 1250]];
    var body = $('tbody', d), only = $('[data-do=only]', d);
    body.innerHTML = rows.map(function (r) {
      return '<tr><td>' + r[0] + '</td><td><input type="number" min="0" aria-label="Debe de ' + r[0] + '" value="' + r[1] + '"></td><td><input type="number" min="0" aria-label="Haber de ' + r[0] + '" value="' + r[2] + '"></td><td></td></tr>';
    }).join('');
    function draw() {
      var bad = 0;
      $$('tr', body).forEach(function (r) {
        var v = $$('input', r), diff = Math.round((v[0].value - v[1].value) * 100) / 100;
        r.className = diff ? 'bad' : '';
        r.cells[3].textContent = diff ? 'Borrador' : 'Publicado';
        r.hidden = only.checked && !diff && !r.contains(document.activeElement);
        if (diff) bad++;
      });
      $('.out', d).textContent = bad ? bad + (bad === 1 ? ' asiento no cuadra y se queda' : ' asientos no cuadran y se quedan') + ' en borrador.' : 'Todos cuadran y se pueden publicar.';
    }
    d.addEventListener('input', draw);
    draw();
  })($('[data-demo=sage]'));

  /* Gestor: una orden para varias instancias */
  (function (d) {
    var names = ['Odoo A', 'Odoo B', 'Odoo C', 'Odoo D'], all = $('[data-do=all]', d), out = $('.out', d);
    $('tbody', d).innerHTML = names.map(function (n) {
      return '<tr><td><label class="check"><input type="checkbox" aria-label="Marcar ' + n + '"></label></td><td>' + n + '</td><td>Ninguna</td></tr>';
    }).join('');
    var rows = $$('tbody tr', d);
    var picked = function () { return rows.filter(function (r) { return $('input', r).checked; }); };
    function count() {
      var n = picked().length;
      all.checked = n === rows.length;
      all.indeterminate = n > 0 && n < rows.length;
      out.textContent = n ? n + (n === 1 ? ' instancia marcada.' : ' instancias marcadas.') : 'Marca al menos una instancia.';
    }
    all.addEventListener('change', function () { rows.forEach(function (r) { $('input', r).checked = all.checked; }); count(); });
    $('tbody', d).addEventListener('change', count);
    $$('[data-act]', d).forEach(function (b) {
      b.addEventListener('click', function () {
        var list = picked();
        if (!list.length) { count(); return; }
        rows.forEach(function (r) { r.className = ''; });
        list.forEach(function (r) { r.className = 'ok'; r.cells[2].textContent = b.dataset.act; });
        out.textContent = 'Una orden, ' + list.length + (list.length === 1 ? ' instancia.' : ' instancias.');
      });
    });
  })($('[data-demo=gestor]'));

  /* Plataforma educativa: plaza a nombre del alumno */
  (function (d) {
    $('select', d).addEventListener('change', function (e) {
      var n = e.target.value;
      $('.out', d).textContent = n ? 'Plaza a nombre de ' + n + ', no de Marta. ' + n + ' ya aparece en la hoja de asistencia.' : 'Todavía no hay ninguna plaza reservada.';
    });
  })($('[data-demo=educacion]'));

  /* Celebración al terminar */
  var timer;
  function hurra(text) {
    var box = $('.hurra');
    var arcs = [['#f08c6c', 120], ['#f6c84c', 103], ['#62c6a4', 86], ['#71639e', 69]].map(function (a, i) {
      return '<path pathLength="1" stroke="' + a[0] + '" style="animation-delay:' + i * 70 + 'ms" d="M' + (150 - a[1]) + ' 150a' + a[1] + ' ' + a[1] + ' 0 0 1 ' + 2 * a[1] + ' 0"/>';
    }).join('');
    box.innerHTML = '<div><svg viewBox="0 0 300 160" aria-hidden="true">' + arcs + '</svg><img src="pol-reig.jpg" alt=""><p></p></div>';
    $('p', box).textContent = text;
    clearTimeout(timer);
    timer = setTimeout(function () { box.innerHTML = ''; }, 3400);
  }

  /* Buscador global */
  (function (d) {
    var box = $('input', d), list = $('ul', d), at = 0, found = [];
    var all = views.map(function (v) {
      var app = menus[v.dataset.app];
      return { id: v.id, name: v.id === 'inicio' ? 'Inicio' : v.dataset.title, app: app && app[0] !== v.dataset.title ? app[0] : '', q: plain(v.dataset.title + ' ' + (app ? app[0] : 'inicio') + ' ' + (v.id === 'inicio' || v.id === 'migraciones' ? '' : v.textContent)) };
    });
    function draw() {
      var words = plain(box.value).split(/\s+/).filter(Boolean);
      found = all.filter(function (x) { return words.every(function (w) { return x.q.indexOf(w) > -1; }); });
      found.sort(function (x, y) {
        var hit = function (z) { return words.length && plain(z.name).indexOf(words[0]) > -1 ? 0 : 1; };
        return hit(x) - hit(y);
      });
      at = 0;
      list.innerHTML = '';
      found.forEach(function (x, i) {
        var li = document.createElement('li');
        li.id = 'res-' + i;
        li.setAttribute('role', 'option');
        li.appendChild(document.createElement('span')).textContent = x.name;
        li.appendChild(document.createElement('small')).textContent = x.app;
        li.addEventListener('click', function () { go(i); });
        list.appendChild(li);
      });
      if (!found.length) { var no = document.createElement('li'); no.textContent = 'No hay nada con esas palabras.'; list.appendChild(no); }
      mark();
    }
    function mark() {
      $$('[role=option]', list).forEach(function (l, i) { l.setAttribute('aria-selected', String(i === at)); if (i === at) l.scrollIntoView({ block: 'nearest' }); });
      if (found.length) box.setAttribute('aria-activedescendant', 'res-' + at); else box.removeAttribute('aria-activedescendant');
    }
    function go(i) { if (found[i]) { d.close(); location.hash = found[i].id; } }
    function open(text) { if (d.open) return; box.value = text || ''; d.showModal(); box.focus(); draw(); }
    box.addEventListener('input', draw);
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' && found.length) { e.preventDefault(); at = (at + 1) % found.length; mark(); }
      if (e.key === 'ArrowUp' && found.length) { e.preventDefault(); at = (at + found.length - 1) % found.length; mark(); }
      if (e.key === 'Enter') { e.preventDefault(); go(at); }
    });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    $('.find').addEventListener('click', function () { open(); });
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); return; }
      if (now === 'inicio' && !d.open && e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); open(e.key); }
    });
  })($('.palette'));

  /* Contacto */
  $$('[data-about]').forEach(function (a) {
    a.addEventListener('click', function () { $('.mailer').asunto.value = 'Sobre ' + a.dataset.about; });
  });
  $('.mailer').addEventListener('submit', function (e) {
    e.preventDefault();
    location.href = 'mailto:polreigdev@gmail.com?subject=' + encodeURIComponent(this.asunto.value) + '&body=' + encodeURIComponent(this.mensaje.value);
  });

  route();
})();
