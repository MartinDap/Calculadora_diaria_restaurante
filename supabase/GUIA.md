# Conectar la calculadora de La Panca a Supabase

La calculadora y los gráficos leen y guardan todo directo en Supabase. Para entrar hay que iniciar sesión, y los datos se ven igual en cualquier celular o computadora.

Esto se hace **una sola vez** y toma unos 15 minutos.

## 1. Crear el proyecto
1. Entra a <https://supabase.com> y crea tu cuenta (puede ser con GitHub).
2. **New project**:
   - Nombre: `la-panca`.
   - Región: **South America (São Paulo)**, que es la más cercana a Perú.
   - Contraseña de la base: inventa una y guárdala. La calculadora no la usa.
3. Espera a que el proyecto termine de crearse (1–2 minutos).

## 2. Crear las tablas y la seguridad
1. Menú izquierdo → **SQL Editor** → **New query**.
2. Abre `supabase/esquema.sql`, copia todo, pégalo y presiona **Run**.
3. Debe decir *Success*.

## 3. Cerrar el registro público
**Authentication → Sign In / Providers** (en algunos paneles se llama **Settings**) → desactiva **Allow new users to sign up** → Save.

Así nadie de afuera puede crearse una cuenta.

## 4. Crear la cuenta de la pollería
1. **Authentication → Users → Add user → Create new user**.
2. Escribe el correo y la contraseña con los que van a entrar a la calculadora.
3. Marca **Auto Confirm User** y crea el usuario.

## 5. Darle permiso a esa cuenta
En **SQL Editor** ejecuta lo siguiente, cambiando el correo por el tuyo:

```sql
insert into public.miembros (user_id, nombre)
select id, 'La Panca' from auth.users where email = 'TU_CORREO@gmail.com';
```

Para que otra persona entre con su propia cuenta, repite los pasos 4 y 5 con su correo.

## 6. Conectar la página
**Project Settings → API Keys** (o **Data API**). Copia dos datos:
- **Project URL**, por ejemplo `https://abcdxyz.supabase.co`.
- La clave **publishable** (`sb_publishable_…`) o, si no aparece, la **anon public**.

Pégalos en `config-nube.js`:

```js
var NUBE = {
    url: 'https://abcdxyz.supabase.co',
    clave: 'sb_publishable_xxxxxxxx'
};
```

Esa clave es pública a propósito: lo que protege los datos es la seguridad del paso 2. **Nunca** pongas la clave `secret` ni la `service_role`.

## 7. Subir el historial del Excel (una vez)
1. Abre la calculadora y entra con la cuenta.
2. Ve a **Copias y archivos → Subir historial o copia**.
3. Elige `Panca\historial-ventas-panca-2024-2025.json`.

## Para saber
- **Sin internet no se guarda.** La barra de abajo y el botón ☁️ te avisan y la calculadora vuelve a intentar sola cuando regresa la señal. No cierres la página mientras diga "NO SE GUARDÓ".
- **Un solo celular por día.** Si dos personas llenan el mismo día al mismo tiempo, queda la última versión que se guardó.
- **Plan gratuito:** si el proyecto pasa 7 días sin uso, Supabase lo pausa. Con uso diario no pasa, y si pasa se reactiva desde el panel.
- **Analizar con SQL:** en Supabase → **Table Editor** o **SQL Editor** tienes las vistas `ventas_detalle`, `gastos_detalle` y `resumen_dia`. Por ejemplo, ¿qué plato se vende más?

```sql
select producto, sum(cantidad) as unidades, sum(importe) as soles
from ventas_detalle group by producto order by unidades desc;
```
