/* ==========================================================
   GRÁFICOS SVG SIN LIBRERÍAS
   barrasH (ranking), columnas (por día / mes / día de semana),
   lineas (evolución), apilada (reparto 100%).
   Cada gráfico tiene tooltip al pasar el mouse o tocar,
   y una tabla con los datos debajo ("Ver datos").
   ========================================================== */
var Graficos = (function () {
    var NS = 'http://www.w3.org/2000/svg';
    var COLORES = ['var(--serie-1)', 'var(--serie-2)', 'var(--serie-3)', 'var(--serie-4)'];
    var tip = null;
    var SUAVE = 'color-mix(in srgb, var(--serie-1) 38%, var(--superficie))';

    function el(tag, attrs, padre) {
        var n = document.createElementNS(NS, tag);
        for (var k in attrs) n.setAttribute(k, attrs[k]);
        if (padre) padre.appendChild(n);
        return n;
    }
    function texto(padre, x, y, contenido, attrs) {
        var t = el('text', Object.assign({ x: x, y: y }, attrs || {}), padre);
        t.textContent = contenido;
        return t;
    }
    function esc(t) {
        return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
    }

    // ---------- Tooltip compartido ----------
    function mostrarTip(evento, html) {
        if (!tip) {
            tip = document.createElement('div');
            tip.className = 'tooltip-grafico';
            document.body.appendChild(tip);
        }
        tip.innerHTML = html;
        tip.style.display = 'block';
        var x = evento.clientX, y = evento.clientY;
        var w = tip.offsetWidth, h = tip.offsetHeight;
        var left = x + 14, top = y - h - 10;
        if (left + w > window.innerWidth - 8) left = x - w - 14;
        if (top < 8) top = y + 16;
        tip.style.left = Math.max(8, left) + 'px';
        tip.style.top = top + 'px';
    }
    function ocultarTip() { if (tip) tip.style.display = 'none'; }
    document.addEventListener('scroll', ocultarTip, true);

    // Escala "bonita" para el eje
    function maximoBonito(max) {
        if (max <= 0) return 1;
        var exp = Math.pow(10, Math.floor(Math.log10(max)));
        var f = max / exp;
        var paso = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
        return paso * exp;
    }

    // Tabla de datos (alternativa accesible al gráfico)
    function tablaDatos(contenedor, cabeceras, filas) {
        var d = document.createElement('details');
        d.className = 'ver-datos';
        d.innerHTML = '<summary>Ver datos</summary><div style="overflow-x:auto;max-height:280px;"><table class="tabla"><thead><tr>' +
            cabeceras.map(function (c, i) { return '<th' + (i ? ' class="num"' : '') + '>' + esc(c) + '</th>'; }).join('') +
            '</tr></thead><tbody>' + filas.map(function (f) {
                return '<tr>' + f.map(function (c, i) { return '<td' + (i ? ' class="num"' : '') + '>' + esc(c) + '</td>'; }).join('') + '</tr>';
            }).join('') + '</tbody></table></div>';
        contenedor.appendChild(d);
    }

    function vacio(contenedor) {
        contenedor.innerHTML = '<p class="sin-datos">No hay datos en este período.</p>';
    }

    // ---------- Barras horizontales (rankings) ----------
    // items: [{etiqueta, valor, detalle?}] ordenados; fmt(valor) -> texto
    function barrasH(contenedor, items, fmt, cabeceras) {
        contenedor.innerHTML = '';
        if (!items.length) return vacio(contenedor);
        var ancho = contenedor.clientWidth || 600;
        var angosto = ancho < 520;   // en celular el nombre va encima de la barra
        var etiquetaW = angosto ? 0 : Math.min(210, Math.max(120, ancho * 0.36));
        var valorW = 78;
        var fila = angosto ? 40 : 30, alto = items.length * fila + 6;
        var max = Math.max.apply(null, items.map(function (i) { return i.valor; })) || 1;
        var svg = el('svg', { width: ancho, height: alto, role: 'img', class: 'grafico' }, contenedor);
        var areaW = ancho - etiquetaW - valorW - 8;
        items.forEach(function (it, i) {
            var y = i * fila + 4;
            var bh = 16, by, ty;
            if (angosto) {
                texto(svg, 0, y + 9, it.etiqueta, { 'dominant-baseline': 'middle', class: 'etiqueta' });
                by = y + 18; ty = by + bh / 2;
            } else {
                var maxLetras = Math.floor((etiquetaW - 10) / 6.4);   // ~6.4 px por letra a 12 px
                var nombre = it.etiqueta.length > maxLetras ? it.etiqueta.slice(0, maxLetras - 1) + '…' : it.etiqueta;
                texto(svg, etiquetaW - 8, y + fila / 2 + 1, nombre, { 'text-anchor': 'end', 'dominant-baseline': 'middle', class: 'etiqueta' });
                by = y + (fila - bh) / 2 - 2; ty = y + fila / 2 + 1;
            }
            var w = Math.max(2, (it.valor / max) * areaW);
            // barra con punta redondeada solo en el extremo del dato
            var rr = Math.min(bh / 2, w / 2);   // punta en forma de píldora
            el('path', { d: 'M' + etiquetaW + ',' + by + 'h' + Math.max(0, w - rr) + 'a' + rr + ',' + rr + ' 0 0 1 ' + rr + ',' + rr + 'v' + (bh - 2 * rr) + 'a' + rr + ',' + rr + ' 0 0 1 -' + rr + ',' + rr + 'h-' + Math.max(0, w - rr) + 'z', style: 'fill:' + (it.color || (i === 0 ? COLORES[0] : SUAVE)) }, svg);
            texto(svg, etiquetaW + w + 6, ty, fmt(it.valor), { 'dominant-baseline': 'middle', class: 'valor' });
            var zona = el('rect', { x: 0, y: y, width: ancho, height: fila, fill: 'transparent' }, svg);
            var html = '<strong>' + esc(it.etiqueta) + '</strong><br>' + esc(fmt(it.valor)) + (it.detalle ? '<br><span>' + esc(it.detalle) + '</span>' : '');
            zona.addEventListener('mousemove', function (e) { mostrarTip(e, html); });
            zona.addEventListener('click', function (e) { mostrarTip(e, html); });
            zona.addEventListener('mouseleave', ocultarTip);
        });
        tablaDatos(contenedor, cabeceras || ['', 'Valor'], items.map(function (i) { return [i.etiqueta, fmt(i.valor)].concat(i.extra || []); }));
    }

    // ---------- Columnas (una serie) ----------
    // items: [{etiqueta, valor, tip?}]; fmtEje para el eje, fmt para tooltip
    function columnas(contenedor, items, fmt, opciones) {
        opciones = opciones || {};
        contenedor.innerHTML = '';
        if (!items.length) return vacio(contenedor);
        var ancho = contenedor.clientWidth || 600, alto = opciones.alto || 240;
        var m = { arriba: 12, derecha: 8, abajo: 34, izquierda: 56 };
        var w = ancho - m.izquierda - m.derecha, h = alto - m.arriba - m.abajo;
        var max = maximoBonito(Math.max.apply(null, items.map(function (i) { return i.valor; })));
        var svg = el('svg', { width: ancho, height: alto, role: 'img', class: 'grafico' }, contenedor);
        var fmtEje = opciones.fmtEje || fmt;
        for (var k = 0; k <= 4; k++) {
            var gy = m.arriba + h - (k / 4) * h;
            el('line', { x1: m.izquierda, x2: ancho - m.derecha, y1: gy, y2: gy, class: k ? 'rejilla' : 'eje' }, svg);
            texto(svg, m.izquierda - 6, gy, fmtEje(max * k / 4), { 'text-anchor': 'end', 'dominant-baseline': 'middle', class: 'eje-texto' });
        }
        var mayor = Math.max.apply(null, items.map(function (i) { return i.valor; }));
        var paso = w / items.length;
        var bw = Math.max(2, Math.min(42, paso - 2));
        var cadaCuanto = Math.ceil(items.length / Math.max(1, Math.floor(w / 46)));
        items.forEach(function (it, i) {
            var x = m.izquierda + i * paso + (paso - bw) / 2;
            var bh = (it.valor / max) * h;
            var y = m.arriba + h - bh;
            if (bh > 0) {
                var r = Math.min(10, bw / 2, bh);   // columnas redondeadas arriba
                el('path', { d: 'M' + x + ',' + (m.arriba + h) + 'v-' + (bh - r) + 'a' + r + ',' + r + ' 0 0 1 ' + r + ',-' + r + 'h' + (bw - 2 * r) + 'a' + r + ',' + r + ' 0 0 1 ' + r + ',' + r + 'v' + (bh - r) + 'z', style: 'fill:' + (it.color || (it.valor === mayor ? COLORES[0] : SUAVE)) }, svg);
            }
            if (i % cadaCuanto === 0) texto(svg, x + bw / 2, alto - m.abajo + 16, it.etiqueta, { 'text-anchor': 'middle', class: 'eje-texto' });
            var zona = el('rect', { x: m.izquierda + i * paso, y: m.arriba, width: paso, height: h, fill: 'transparent' }, svg);
            var html = '<strong>' + esc(it.tipEtiqueta || it.etiqueta) + '</strong><br>' + esc(fmt(it.valor)) + (it.tip ? '<br><span>' + esc(it.tip) + '</span>' : '');
            zona.addEventListener('mousemove', function (e) { mostrarTip(e, html); });
            zona.addEventListener('click', function (e) { mostrarTip(e, html); });
            zona.addEventListener('mouseleave', ocultarTip);
        });
        tablaDatos(contenedor, opciones.cabeceras || ['', 'Valor'], items.map(function (i) { return [i.tipEtiqueta || i.etiqueta, fmt(i.valor)]; }));
    }

    // ---------- Líneas (varias series, mismo eje en soles) ----------
    // etiquetas: [texto eje], series: [{nombre, valores:[...], color}]
    function lineas(contenedor, etiquetas, tipEtiquetas, series, fmt, fmtEje) {
        contenedor.innerHTML = '';
        if (!etiquetas.length) return vacio(contenedor);
        var ancho = contenedor.clientWidth || 600, alto = 260;
        var m = { arriba: 12, derecha: 12, abajo: 34, izquierda: 60 };
        var w = ancho - m.izquierda - m.derecha, h = alto - m.arriba - m.abajo;
        var todos = [];
        series.forEach(function (s) { s.valores.forEach(function (v) { if (v != null) todos.push(v); }); });
        var max = maximoBonito(Math.max.apply(null, todos.concat([0])));

        // leyenda
        var ley = document.createElement('div');
        ley.className = 'leyenda';
        ley.innerHTML = series.map(function (s) { return '<span><i style="background:' + s.color + '"></i>' + esc(s.nombre) + '</span>'; }).join('');
        contenedor.appendChild(ley);

        var svg = el('svg', { width: ancho, height: alto, role: 'img', class: 'grafico' }, contenedor);
        for (var k = 0; k <= 4; k++) {
            var gy = m.arriba + h - (k / 4) * h;
            el('line', { x1: m.izquierda, x2: ancho - m.derecha, y1: gy, y2: gy, class: k ? 'rejilla' : 'eje' }, svg);
            texto(svg, m.izquierda - 6, gy, fmtEje(max * k / 4), { 'text-anchor': 'end', 'dominant-baseline': 'middle', class: 'eje-texto' });
        }
        var n = etiquetas.length;
        var xDe = function (i) { return m.izquierda + (n === 1 ? w / 2 : (i / (n - 1)) * w); };
        var yDe = function (v) { return m.arriba + h - (v / max) * h; };
        var cadaCuanto = Math.ceil(n / Math.max(1, Math.floor(w / 60)));
        etiquetas.forEach(function (e, i) {
            if (i % cadaCuanto === 0) texto(svg, xDe(i), alto - m.abajo + 16, e, { 'text-anchor': 'middle', class: 'eje-texto' });
        });
        series.forEach(function (s, idx) {
            if (idx === 0) {
                var area = '', ini = null, ult = null;
                s.valores.forEach(function (v, i) {
                    if (v == null) { if (ini != null) { area += 'L' + xDe(ult) + ',' + (m.arriba + h) + 'L' + xDe(ini) + ',' + (m.arriba + h) + 'Z'; ini = null; } return; }
                    area += (ini == null ? 'M' : 'L') + xDe(i).toFixed(1) + ',' + yDe(v).toFixed(1);
                    if (ini == null) ini = i;
                    ult = i;
                });
                if (ini != null) area += 'L' + xDe(ult) + ',' + (m.arriba + h) + 'L' + xDe(ini) + ',' + (m.arriba + h) + 'Z';
                el('path', { d: area, style: 'fill:' + s.color + ';fill-opacity:0.10' }, svg);
            }
            var d = '', abierto = false;
            s.valores.forEach(function (v, i) {
                if (v == null) { abierto = false; return; }
                d += (abierto ? 'L' : 'M') + xDe(i).toFixed(1) + ',' + yDe(v).toFixed(1);
                abierto = true;
            });
            el('path', { d: d, fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
            // puntos: todos si son pocos; si son muchos, solo los días sueltos (sin vecinos) para que no desaparezcan
            s.valores.forEach(function (v, i) {
                var suelto = s.valores[i - 1] == null && s.valores[i + 1] == null;
                if (v != null && (n <= 45 || suelto)) el('circle', { cx: xDe(i), cy: yDe(v), r: 3, fill: s.color, stroke: 'var(--superficie)', 'stroke-width': 1.5 }, svg);
            });
        });
        // cursor vertical + tooltip
        var guia = el('line', { y1: m.arriba, y2: m.arriba + h, class: 'guia', visibility: 'hidden' }, svg);
        var marcas = series.map(function (s) { return el('circle', { r: 5, fill: s.color, stroke: 'var(--superficie)', 'stroke-width': 2, visibility: 'hidden' }, svg); });
        var zona = el('rect', { x: m.izquierda - 10, y: m.arriba, width: w + 20, height: h, fill: 'transparent' }, svg);
        function mover(e) {
            var caja = svg.getBoundingClientRect();
            var px = e.clientX - caja.left;
            var i = n === 1 ? 0 : Math.round(((px - m.izquierda) / w) * (n - 1));
            i = Math.max(0, Math.min(n - 1, i));
            guia.setAttribute('x1', xDe(i)); guia.setAttribute('x2', xDe(i)); guia.setAttribute('visibility', 'visible');
            var html = '<strong>' + esc(tipEtiquetas[i]) + '</strong>';
            series.forEach(function (s, j) {
                var v = s.valores[i];
                if (v == null) { marcas[j].setAttribute('visibility', 'hidden'); }
                else { marcas[j].setAttribute('cx', xDe(i)); marcas[j].setAttribute('cy', yDe(v)); marcas[j].setAttribute('visibility', 'visible'); }
                html += '<br><i class="punto" style="background:' + s.color + '"></i>' + esc(s.nombre) + ': ' + (v == null ? '—' : esc(fmt(v)));
            });
            mostrarTip(e, html);
        }
        zona.addEventListener('mousemove', mover);
        zona.addEventListener('click', mover);
        zona.addEventListener('mouseleave', function () {
            ocultarTip(); guia.setAttribute('visibility', 'hidden');
            marcas.forEach(function (c) { c.setAttribute('visibility', 'hidden'); });
        });
        tablaDatos(contenedor, [''].concat(series.map(function (s) { return s.nombre; })), tipEtiquetas.map(function (t, i) {
            return [t].concat(series.map(function (s) { return s.valores[i] == null ? '—' : fmt(s.valores[i]); }));
        }));
    }

    // ---------- Barra apilada 100% (reparto entre pocas partes) ----------
    function apilada(contenedor, partes, fmt) {
        contenedor.innerHTML = '';
        var total = partes.reduce(function (a, p) { return a + p.valor; }, 0);
        if (!total) return vacio(contenedor);
        var ley = document.createElement('div');
        ley.className = 'leyenda';
        ley.innerHTML = partes.map(function (p) {
            return '<span><i style="background:' + p.color + '"></i>' + esc(p.etiqueta) + ' · ' + Math.round(p.valor * 100 / total) + '%</span>';
        }).join('');
        contenedor.appendChild(ley);
        var ancho = contenedor.clientWidth || 600, alto = 34;
        var svg = el('svg', { width: ancho, height: alto, role: 'img', class: 'grafico' }, contenedor);
        var x = 0;
        partes.forEach(function (p, i) {
            var w = (p.valor / total) * ancho;
            var gap = i < partes.length - 1 ? 2 : 0;
            var r = el('rect', { x: x, y: 2, width: Math.max(0, w - gap), height: 28, rx: 4, fill: p.color }, svg);
            var html = '<strong>' + esc(p.etiqueta) + '</strong><br>' + esc(fmt(p.valor)) + ' (' + (p.valor * 100 / total).toFixed(1) + '%)';
            r.addEventListener('mousemove', function (e) { mostrarTip(e, html); });
            r.addEventListener('click', function (e) { mostrarTip(e, html); });
            r.addEventListener('mouseleave', ocultarTip);
            x += w;
        });
        tablaDatos(contenedor, ['', 'Importe', '%'], partes.map(function (p) { return [p.etiqueta, fmt(p.valor), (p.valor * 100 / total).toFixed(1) + '%']; }));
    }

    return { barrasH: barrasH, columnas: columnas, lineas: lineas, apilada: apilada, COLORES: COLORES, ocultarTip: ocultarTip };
})();
