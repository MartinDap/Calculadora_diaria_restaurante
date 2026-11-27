/* ==========================================================
   DATOS DE LA PANCA
   - Catálogo de productos y gastos predefinidos
   - Conexión con la base de datos en la nube (Supabase), donde se guarda cada día
   - Ayudas para dinero (todo se guarda en céntimos, sin decimales)
   ========================================================== */

// ---------- Catálogo por defecto (precios actuales en céntimos) ----------
// octavos = cuántos octavos de pollo lleva el producto (1 pollo = 8 octavos)
// Carta V5 (canvas "La Panca – Rediseño de logo") + Vaso de Refresco y Gaseosa Gordita.
// Si cambias esta lista, sube CATALOGO_VERSION para que los celulares tomen la nueva.
var CATALOGO_VERSION = 2;
var CATEGORIAS = ['Pollos y combos', 'Platos a la carta', 'Guarniciones', 'Bebidas'];
var CATEGORIA_ICONO = { 'Pollos y combos': '🍗', 'Platos a la carta': '🍽️', 'Guarniciones': '🍟', 'Bebidas': '🥤' };
// Nombres antiguos de categoría -> actuales (para los días guardados antes)
var CATEGORIA_ANTERIOR = { 'Acompañamientos': 'Guarniciones', 'Parrillas': 'Platos a la carta' };
function categoriaActual(c) { return CATEGORIA_ANTERIOR[c] || c; }

var PRODUCTOS_BASE = [
    { id: 'pollo_entero',        nombre: 'Pollo Entero',                  categoria: 'Pollos y combos', precio: 7800, octavos: 8 },
    { id: 'medio_pollo',         nombre: 'Medio Pollo',                   categoria: 'Pollos y combos', precio: 4000, octavos: 4 },
    { id: 'cuarto_pollo',        nombre: 'Cuarto de Pollo',               categoria: 'Pollos y combos', precio: 2000, octavos: 2 },
    { id: 'cuarto_pollo_chaufa', nombre: 'Cuarto de Pollo + Chaufa',      categoria: 'Pollos y combos', precio: 2200, octavos: 2 },
    { id: 'octavo_pollo',        nombre: 'Octavo de Pollo',               categoria: 'Pollos y combos', precio: 1200, octavos: 1 },
    { id: 'octavo_pollo_chaufa', nombre: 'Octavo de Pollo + Chaufa',      categoria: 'Pollos y combos', precio: 1400, octavos: 1 },
    { id: 'chicharron_pollo',    nombre: 'Chicharrón de Pollo',           categoria: 'Platos a la carta', precio: 2500, octavos: 0 },
    { id: 'pechuga_parrilla',    nombre: 'Pechuga a la Parrilla',         categoria: 'Platos a la carta', precio: 2500, octavos: 0 },
    { id: 'papa_5',              nombre: 'Papas o Plátano (pequeño)',     categoria: 'Guarniciones', precio: 500,  octavos: 0 },
    { id: 'papa_8',              nombre: 'Papas o Plátano (grande)',      categoria: 'Guarniciones', precio: 800,  octavos: 0 },
    { id: 'ensalada_7',          nombre: 'Ensalada (pequeña)',            categoria: 'Guarniciones', precio: 700,  octavos: 0 },
    { id: 'ensalada',            nombre: 'Ensalada (grande)',             categoria: 'Guarniciones', precio: 1300, octavos: 0 },
    { id: 'chaufa_6',            nombre: 'Arroz Chaufa (pequeño)',        categoria: 'Guarniciones', precio: 600,  octavos: 0 },
    { id: 'chaufa_12',           nombre: 'Arroz Chaufa (grande)',         categoria: 'Guarniciones', precio: 1200, octavos: 0 },
    { id: 'jarra_refresco',      nombre: 'Jarra de Refresco (1 L)',       categoria: 'Bebidas', precio: 1200, octavos: 0 },
    { id: 'media_jarra',         nombre: '1/2 Jarra de Refresco (1/2 L)', categoria: 'Bebidas', precio: 600,  octavos: 0 },
    { id: 'vaso_refresco',       nombre: 'Vaso de Refresco',              categoria: 'Bebidas', precio: 200,  octavos: 0 },
    { id: 'gaseosa_personal',    nombre: 'Gaseosa 500 ml',                categoria: 'Bebidas', precio: 400,  octavos: 0 },
    { id: 'gaseosa_gordita',     nombre: 'Gaseosa Gordita',               categoria: 'Bebidas', precio: 600,  octavos: 0 },
    { id: 'gaseosa_litro_medio', nombre: 'Gaseosa 1.5 L',                 categoria: 'Bebidas', precio: 1100, octavos: 0 },
    { id: 'gaseosa_grande',      nombre: 'Gaseosa 2.25 L',                categoria: 'Bebidas', precio: 1300, octavos: 0 },
    { id: 'agua_andina',         nombre: 'Agua Mineral',                  categoria: 'Bebidas', precio: 300,  octavos: 0 }
];

// Gastos que aparecen ya listos para llenar cada día
var GASTOS_BASE = [
    { concepto: 'Pollos',                icono: '🐔' },
    { concepto: 'Gas',                   icono: '🔥' },
    { concepto: 'Carbón / leña',         icono: '🪵' },
    { concepto: 'Verduras',              icono: '🥬' },
    { concepto: 'Papas',                 icono: '🥔' },
    { concepto: 'Arroz',                 icono: '🍚' },
    { concepto: 'Aceite',                icono: '🫙' },
    { concepto: 'Gaseosas',              icono: '🥤' },
    { concepto: 'Cremas y ajíes',        icono: '🌶️' },
    { concepto: 'Descartables (táper, bolsas)', icono: '🥡' },
    { concepto: 'Personal',              icono: '👩‍🍳' },
    { concepto: 'Luz / agua',            icono: '💡' }
];

// ---------- Dinero ----------
function aCentimos(texto) {
    var n = parseFloat(String(texto).replace(',', '.'));
    return isNaN(n) ? 0 : Math.round(n * 100);
}
function soles(centimos) {
    var negativo = centimos < 0;
    var s = (Math.abs(centimos) / 100).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (negativo ? '- ' : '') + 'S/ ' + s;
}
function solesCorto(centimos) {
    return 'S/ ' + Math.round(centimos / 100).toLocaleString('es-PE');
}

// ---------- Fechas (siempre hora local de Perú, nunca UTC) ----------
function fechaISO(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function desdeISO(iso) {
    var p = iso.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
}
var DIAS_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
var MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
function fechaLarga(iso) {
    var d = desdeISO(iso);
    return DIAS_SEMANA[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()] + ' del ' + d.getFullYear();
}
function fechaCorta(iso) {
    var d = desdeISO(iso);
    return d.getDate() + '/' + (d.getMonth() + 1) + '/' + String(d.getFullYear()).slice(2);
}

// ---------- Totales de un día ----------
function totalesDia(dia) {
    var ventas = 0, octavos = 0, gastos = 0;
    (dia.ventas || []).forEach(function (v) { ventas += v.cantidad * v.precio; octavos += v.cantidad * (v.octavos || 0); });
    (dia.gastos || []).forEach(function (g) { gastos += g.monto; });
    var ganancia = ventas - gastos;
    var plataFinal = (dia.cajaInicial || 0) + ganancia;
    return {
        ventas: ventas,
        gastos: gastos,
        ganancia: ganancia,
        octavos: octavos,
        plataFinal: plataFinal,
        digital: dia.digital || 0,
        efectivo: plataFinal - (dia.digital || 0)
    };
}

// ---------- Base de datos en la nube (Supabase) ----------
// Todo se lee y se guarda directo en Supabase. No hay base de datos en el celular.
// La conexión sale de config-nube.js; el inicio de sesión lo maneja nube.js.
var SB = (window.NUBE && NUBE.url && NUBE.clave && window.supabase && window.supabase.createClient)
    ? window.supabase.createClient(NUBE.url, NUBE.clave)
    : null;

var DB = (function () {
    var LOTE = 200, PAGINA = 1000;

    function pedir(consulta) {
        if (!SB) return Promise.reject(new Error('La nube no está configurada (config-nube.js).'));
        return consulta().then(function (r) {
            if (r.error) throw traducirError(r.error);
            return r;
        });
    }
    function traducirError(e) {
        var m = (e && e.message) || String(e);
        if (/Failed to fetch|NetworkError|network/i.test(m)) return new Error('Sin internet');
        if (/JWT|token|not authenticated/i.test(m)) return new Error('La sesión venció: vuelve a entrar');
        if (/row-level|permission|42501/i.test(m)) return new Error('Tu cuenta no tiene permiso (falta agregarla a "miembros")');
        return new Error(m);
    }
    function aDia(fila) {
        var d = fila.datos || {};
        d.fecha = fila.fecha;
        d.ventas = d.ventas || [];
        d.gastos = d.gastos || [];
        return d;
    }
    function fila(dia) {
        return { fecha: dia.fecha, datos: dia };
    }

    return {
        dia: function (fecha) {
            return pedir(function () { return SB.from('dias').select('fecha, datos').eq('fecha', fecha).maybeSingle(); })
                .then(function (r) { return r.data ? aDia(r.data) : undefined; });
        },
        // Todos los días (de a 1000 por pedido)
        dias: function () {
            var lista = [];
            function pagina(n) {
                return pedir(function () { return SB.from('dias').select('fecha, datos').order('fecha').range(n * PAGINA, n * PAGINA + PAGINA - 1); })
                    .then(function (r) {
                        lista = lista.concat(r.data.map(aDia));
                        return r.data.length === PAGINA ? pagina(n + 1) : lista;
                    });
            }
            return pagina(0);
        },
        // Los últimos n días antes de una fecha (para sugerir la caja inicial)
        diasAntes: function (fecha, n) {
            return pedir(function () { return SB.from('dias').select('fecha, datos').lt('fecha', fecha).order('fecha', { ascending: false }).limit(n); })
                .then(function (r) { return r.data.map(aDia); });
        },
        // Cuántos días hay y desde/hasta cuándo, sin bajar todo
        resumen: function () {
            return Promise.all([
                pedir(function () { return SB.from('dias').select('fecha', { count: 'exact' }).order('fecha').limit(1); }),
                pedir(function () { return SB.from('dias').select('fecha').order('fecha', { ascending: false }).limit(1); })
            ]).then(function (r) {
                return { total: r[0].count || 0, primero: r[0].data[0] && r[0].data[0].fecha, ultimo: r[1].data[0] && r[1].data[0].fecha };
            });
        },
        guardarDia: function (dia) {
            dia.actualizado = new Date().toISOString();
            return pedir(function () { return SB.from('dias').upsert(fila(dia), { onConflict: 'fecha' }); });
        },
        // Varios días de una vez (importar el historial)
        guardarDias: function (dias) {
            var cadena = Promise.resolve();
            for (var i = 0; i < dias.length; i += LOTE) {
                (function (lote) {
                    cadena = cadena.then(function () {
                        return pedir(function () { return SB.from('dias').upsert(lote.map(fila), { onConflict: 'fecha' }); });
                    });
                })(dias.slice(i, i + LOTE));
            }
            return cadena;
        },
        borrarDia: function (fecha) {
            return pedir(function () { return SB.from('dias').delete().eq('fecha', fecha); });
        },
        leerConfig: function (clave) {
            return pedir(function () { return SB.from('config').select('valor').eq('clave', clave).maybeSingle(); })
                .then(function (r) { return r.data ? r.data.valor : undefined; });
        },
        guardarConfig: function (clave, valor) {
            return pedir(function () { return SB.from('config').upsert({ clave: clave, valor: valor }, { onConflict: 'clave' }); });
        }
    };
})();

// Catálogo vigente: el guardado en la nube o el de fábrica (si es de una carta anterior, la nueva)
function cargarProductos() {
    return DB.leerConfig('productos').then(function (v) {
        return v && v.version === CATALOGO_VERSION && v.lista && v.lista.length ? v.lista : PRODUCTOS_BASE.slice();
    });
}
function guardarProductos(lista) {
    return DB.guardarConfig('productos', { version: CATALOGO_VERSION, lista: lista });
}

// Último día con caja o gastos anotados antes de una fecha (para sugerir la caja inicial)
function diaAnterior(fecha) {
    return DB.diasAntes(fecha, 15).then(function (dias) {
        return dias.filter(function (d) { return d.cajaInicial || d.gastos.length || d.digital; })[0] || null;
    });
}

// ---------- Respaldo (exportar / importar) ----------
function descargar(nombre, contenido, tipo) {
    var blob = new Blob([contenido], { type: tipo });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

function exportarRespaldo() {
    return Promise.all([DB.dias(), cargarProductos()]).then(function (r) {
        var datos = { app: 'panca-calculadora', version: 1, exportado: new Date().toISOString(), catalogoVersion: CATALOGO_VERSION, productos: r[1], dias: r[0] };
        descargar('respaldo-panca-' + fechaISO(new Date()) + '.json', JSON.stringify(datos), 'application/json');
        return r[0].length;
    });
}

// Importa un respaldo. Los días que ya existen se reemplazan solo si reemplazar = true.
function importarRespaldo(texto, reemplazar) {
    var datos = JSON.parse(texto);
    if (!datos || datos.app !== 'panca-calculadora' || !Array.isArray(datos.dias)) {
        return Promise.reject(new Error('El archivo no es un respaldo de la calculadora Panca.'));
    }
    return Promise.all([cargarProductos(), DB.dias()]).then(function (r) {
        var porId = {};
        PRODUCTOS_BASE.concat(r[0]).forEach(function (p) { porId[p.id] = p; });
        var existentes = {};
        r[1].forEach(function (d) { existentes[d.fecha] = true; });
        var nuevos = 0, omitidos = 0, lista = [];
        datos.dias.forEach(function (d) {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(d.fecha)) return;
            if (existentes[d.fecha] && !reemplazar) { omitidos++; return; }
            var dia = {
                fecha: d.fecha,
                cajaInicial: +d.cajaInicial || 0,
                digital: +d.digital || 0,
                nota: String(d.nota || ''),
                ventas: (d.ventas || []).map(function (v) {
                    var p = porId[v.id] || {};
                    return {
                        id: String(v.id),
                        nombre: String(v.nombre || p.nombre || v.id),
                        categoria: categoriaActual(String(v.categoria || p.categoria || 'Otros')),
                        precio: Math.round(+v.precio) || 0,
                        cantidad: Math.round(+v.cantidad) || 0,
                        octavos: v.octavos != null ? +v.octavos : (p.octavos || 0)
                    };
                }).filter(function (v) { return v.cantidad > 0; }),
                gastos: (d.gastos || []).map(function (g) {
                    return { concepto: String(g.concepto || 'Otros'), monto: Math.round(+g.monto) || 0 };
                }).filter(function (g) { return g.monto > 0; })
            };
            nuevos++;
            lista.push(dia);
        });
        var cadena = DB.guardarDias(lista);
        // La lista de productos del respaldo solo se usa si es de la misma carta
        if (datos.productos && datos.productos.length && datos.catalogoVersion === CATALOGO_VERSION) {
            cadena = cadena.then(function () { return guardarProductos(datos.productos); });
        }
        return cadena.then(function () { return { nuevos: nuevos, omitidos: omitidos }; });
    });
}

// CSV para abrir en Excel: una fila por producto vendido y por gasto
function exportarCSV() {
    return DB.dias().then(function (dias) {
        function dec(c) { return (c / 100).toFixed(2).replace('.', ','); }
        var filas = [['fecha', 'dia_semana', 'tipo', 'categoria', 'concepto', 'cantidad', 'precio_unitario', 'importe']];
        dias.sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; }).forEach(function (d) {
            var ds = DIAS_SEMANA[desdeISO(d.fecha).getDay()];
            d.ventas.forEach(function (v) {
                filas.push([d.fecha, ds, 'venta', v.categoria, v.nombre, v.cantidad, dec(v.precio), dec(v.cantidad * v.precio)]);
            });
            d.gastos.forEach(function (g) {
                filas.push([d.fecha, ds, 'gasto', 'Gastos', g.concepto, 1, dec(g.monto), dec(g.monto)]);
            });
        });
        var csv = filas.map(function (f) {
            return f.map(function (c) { c = String(c); return /[;"\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(';');
        }).join('\r\n');
        descargar('ventas-y-gastos-panca-' + fechaISO(new Date()) + '.csv', '﻿' + csv, 'text/csv;charset=utf-8');
    });
}

// ---------- Tema claro / oscuro (botón 🌙 de la barra superior) ----------
(function () {
    function pintarBoton(b) {
        var oscuro = document.documentElement.dataset.tema === 'oscuro';
        b.textContent = oscuro ? '☀️' : '🌙';
        b.title = oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro';
    }
    document.addEventListener('DOMContentLoaded', function () {
        var b = document.getElementById('btnTema');
        if (!b) return;
        pintarBoton(b);
        b.addEventListener('click', function () {
            var nuevo = document.documentElement.dataset.tema === 'oscuro' ? 'claro' : 'oscuro';
            document.documentElement.dataset.tema = nuevo;
            localStorage.setItem('tema', nuevo);
            pintarBoton(b);
        });
    });
})();
