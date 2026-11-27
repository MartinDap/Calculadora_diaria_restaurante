/* ==========================================================
   NUBE (SUPABASE) - INICIO DE SESIÓN Y ESTADO DE CONEXIÓN
   - Sin sesión no se muestra nada: aparece la pantalla para entrar.
   - Nube.listo es una promesa que se cumple cuando ya hay sesión;
     las páginas cargan sus datos recién ahí.
   - En la barra superior hay un botón con el estado (conectado, sin internet…)
     que abre la cuenta y "Cerrar sesión".
   ========================================================== */
var Nube = (function () {
    var usuario = null;
    var avisarListo;
    var listo = new Promise(function (ok) { avisarListo = ok; });
    var chip = null, modal = null;
    var estado = { tipo: 'conectando', texto: 'Conectando…' };
    var ICONOS = { conectando: '🔄', ok: '☁️', guardando: '⏳', 'sin-internet': '📴', error: '⚠️' };

    function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

    function fijarEstado(tipo, texto) {
        estado = { tipo: tipo, texto: texto };
        if (!chip) return;
        chip.innerHTML = '<span aria-hidden="true">' + (ICONOS[tipo] || '☁️') + '</span><span class="nube-texto">' + esc(texto) + '</span>';
        chip.className = 'chip-nube estado-' + tipo;
    }

    // ---------- Estilos y piezas de la interfaz ----------
    function crearInterfaz() {
        var estilos = document.createElement('style');
        estilos.textContent =
            '.chip-nube{display:flex;align-items:center;gap:6px;height:42px;padding:0 14px;border-radius:999px;border:1px solid var(--borde);background:var(--tarjeta);color:var(--texto);font-family:inherit;font-weight:600;font-size:.82rem;cursor:pointer;box-shadow:var(--sombra);white-space:nowrap}' +
            '.chip-nube.estado-error,.chip-nube.estado-sin-internet{border-color:color-mix(in srgb,var(--peligro) 50%,transparent);color:var(--peligro)}' +
            '.topbar-derecha{display:flex;align-items:center;gap:8px}' +
            '.fondo-modal{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:400;display:flex;align-items:center;justify-content:center;padding:16px}' +
            '.fondo-modal[hidden]{display:none}' +
            '.pantalla-entrar{position:fixed;inset:0;z-index:500;background:var(--fondo);display:flex;align-items:center;justify-content:center;padding:16px}' +
            '.caja-modal{background:var(--tarjeta);color:var(--texto);border:1px solid var(--borde);border-radius:22px;padding:24px;width:min(420px,100%);box-shadow:0 20px 50px rgba(0,0,0,.18)}' +
            '.caja-modal h2{font-family:"DM Serif Display",Georgia,serif;font-weight:400;font-size:1.8rem;margin:10px 0 6px}' +
            '.caja-modal label{display:block;margin-top:12px;font-size:.82rem;font-weight:600;color:var(--texto-2)}' +
            '.caja-modal input{width:100%;margin-top:6px}' +
            '.caja-modal .error-nube{color:var(--peligro);font-size:.85rem;margin-top:10px;min-height:1.2em}' +
            '@media (max-width:640px){.chip-nube .nube-texto{display:none}.chip-nube{width:42px;padding:0;justify-content:center}}';
        document.head.appendChild(estilos);

        var tema = document.getElementById('btnTema');
        if (tema) {
            var derecha = document.createElement('div');
            derecha.className = 'topbar-derecha';
            tema.parentNode.insertBefore(derecha, tema);
            chip = document.createElement('button');
            chip.type = 'button';
            chip.setAttribute('aria-label', 'Cuenta y estado de la nube');
            chip.addEventListener('click', abrirCuenta);
            derecha.appendChild(chip);
            derecha.appendChild(tema);
        }

        modal = document.createElement('div');
        modal.className = 'fondo-modal';
        modal.hidden = true;
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.addEventListener('click', function (e) { if (e.target === modal) modal.hidden = true; });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') modal.hidden = true; });
        document.body.appendChild(modal);
        fijarEstado(estado.tipo, estado.texto);
    }

    // ---------- Pantalla para entrar (tapa toda la página) ----------
    function pantallaEntrar(mensaje) {
        var p = document.createElement('div');
        p.className = 'pantalla-entrar';
        p.innerHTML = '<form class="caja-modal" id="formEntrar">' +
            '<span class="logo" style="width:52px;height:52px;font-size:.7rem">LA<br>PANCA</span>' +
            '<h2>Entrar a La Panca</h2>' +
            '<p class="ayuda" style="margin-top:0">Las ventas, gastos y precios se guardan en la nube. Entra con la cuenta de la pollería.</p>' +
            '<label>Correo<input type="email" id="entrarCorreo" autocomplete="username" required></label>' +
            '<label>Contraseña<input type="password" id="entrarClave" autocomplete="current-password" required></label>' +
            '<div class="error-nube" id="entrarError">' + esc(mensaje || '') + '</div>' +
            '<div class="botones" style="margin-top:14px"><button class="boton" type="submit" style="width:100%">Entrar</button></div>' +
            '</form>';
        document.body.appendChild(p);
        p.querySelector('#entrarCorreo').focus();
        p.querySelector('#formEntrar').addEventListener('submit', function (e) {
            e.preventDefault();
            var err = p.querySelector('#entrarError');
            err.textContent = 'Entrando…';
            SB.auth.signInWithPassword({
                email: p.querySelector('#entrarCorreo').value.trim(),
                password: p.querySelector('#entrarClave').value
            }).then(function (r) {
                if (r.error) throw r.error;
                usuario = r.data.user;
                p.remove();
                conectado();
            }).catch(function (ex) {
                var m = ex && ex.message || String(ex);
                err.textContent = /Invalid login/i.test(m) ? 'Correo o contraseña incorrectos.'
                    : /fetch|network/i.test(m) ? 'Sin internet. Revisa la conexión.'
                    : 'No se pudo entrar: ' + m;
            });
        });
    }

    function pantallaSinConfigurar() {
        var p = document.createElement('div');
        p.className = 'pantalla-entrar';
        var sinLibreria = window.NUBE && NUBE.url && !window.supabase;
        p.innerHTML = '<div class="caja-modal"><h2>' + (sinLibreria ? 'Sin internet' : 'Falta conectar Supabase') + '</h2><p class="ayuda" style="margin-top:0">' +
            (sinLibreria
                ? 'No se pudo cargar la conexión con la nube. Revisa el internet y vuelve a abrir la página.'
                : 'Completa la URL y la clave pública del proyecto en <strong>config-nube.js</strong> (los pasos están en supabase/GUIA.md).') +
            '</p><div class="botones" style="margin-top:14px"><button class="boton" type="button" onclick="location.reload()">Reintentar</button></div></div>';
        document.body.appendChild(p);
    }

    function conectado() {
        fijarEstado(navigator.onLine ? 'ok' : 'sin-internet', navigator.onLine ? 'En la nube' : 'Sin internet');
        avisarListo(usuario);
    }

    // ---------- Ventana de la cuenta ----------
    function abrirCuenta() {
        if (!usuario) return;
        modal.innerHTML = '<div class="caja-modal">' +
            '<h2>Cuenta</h2>' +
            '<p class="ayuda" style="margin-top:0">Entraste como <strong>' + esc(usuario.email || '') + '</strong>.</p>' +
            '<p class="ayuda">Estado: ' + (ICONOS[estado.tipo] || '') + ' ' + esc(estado.texto) + '</p>' +
            '<p class="ayuda">Todo se guarda directo en Supabase y se ve igual en cualquier celular o computadora donde entres con esta cuenta.</p>' +
            '<div class="botones" style="margin-top:16px"><button class="boton secundario" type="button" id="cuentaSalir">Cerrar sesión</button><button class="boton" type="button" id="cuentaListo">Listo</button></div>' +
            '</div>';
        modal.hidden = false;
        modal.querySelector('#cuentaListo').addEventListener('click', function () { modal.hidden = true; });
        modal.querySelector('#cuentaSalir').addEventListener('click', function () {
            if (!confirm('¿Cerrar sesión en este dispositivo?')) return;
            SB.auth.signOut().then(function () { location.reload(); });
        });
    }

    // ---------- Inicio ----------
    function iniciar() {
        crearInterfaz();
        if (!SB) { fijarEstado('error', 'Sin configurar'); pantallaSinConfigurar(); return; }
        SB.auth.getSession().then(function (r) {
            usuario = r.data && r.data.session ? r.data.session.user : null;
            if (usuario) conectado(); else pantallaEntrar();
        }).catch(function () { pantallaEntrar('No se pudo revisar la sesión. ¿Hay internet?'); });
        SB.auth.onAuthStateChange(function (evento, sesion) {
            if (evento === 'SIGNED_OUT' && usuario) location.reload();
            if (sesion) usuario = sesion.user;
        });
        window.addEventListener('online', function () { if (usuario) fijarEstado('ok', 'En la nube'); });
        window.addEventListener('offline', function () { fijarEstado('sin-internet', 'Sin internet'); });
    }
    document.addEventListener('DOMContentLoaded', iniciar);

    return {
        listo: listo,
        // Las páginas avisan cómo va el guardado: 'guardando', 'ok', 'error', 'sin-internet'
        estado: function (tipo, texto) {
            fijarEstado(tipo, texto || { ok: 'En la nube', guardando: 'Guardando…', 'sin-internet': 'Sin internet', error: 'Error' }[tipo]);
        }
    };
})();
