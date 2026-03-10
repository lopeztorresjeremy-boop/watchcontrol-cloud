# ⌚ WatchControl Cloud — Multiusuario

Sistema ERP para negocio de relojes con base de datos en la nube.
Tú y tu equipo pueden registrar datos desde cualquier dispositivo
y todo se sincroniza en tiempo real.

---

## 🚀 GUÍA PASO A PASO (15 minutos)

### PASO 1: Crear la base de datos en Supabase (gratis)

1. Ve a **https://supabase.com** y haz clic en **"Start your project"**
2. Regístrate con tu cuenta de **GitHub** o **email**
3. Haz clic en **"New Project"**
4. Llena los datos:
   - **Name:** `watchcontrol`
   - **Database Password:** pon una contraseña segura (guárdala)
   - **Region:** elige la más cercana a ti (ej: South America - São Paulo)
5. Haz clic en **"Create new project"** y espera ~2 minutos

### PASO 2: Crear las tablas

1. En el menú izquierdo de Supabase, haz clic en **"SQL Editor"**
2. Haz clic en **"New Query"**
3. Abre el archivo **`supabase-schema.sql`** que viene en este proyecto
4. Copia TODO el contenido y pégalo en el editor SQL
5. Haz clic en **"Run"** (botón verde)
6. Deberías ver: "Success. No rows returned" — eso está bien

Para verificar: ve a **"Table Editor"** en el menú izquierdo y deberías
ver 8 tablas (productos, inventario, proveedores, compras, clientes,
ventas, gastos, servicios) con datos de ejemplo.

### PASO 3: Obtener tus claves de conexión

1. En Supabase, ve a **"Settings"** (ícono de engranaje, menú izquierdo)
2. Haz clic en **"API"** (en la sección "Configuration")
3. Copia estos dos valores:
   - **Project URL:** algo como `https://abc123xyz.supabase.co`
   - **anon public key:** una cadena larga que empieza con `eyJ...`

### PASO 4: Configurar el proyecto

1. En la carpeta del proyecto, copia el archivo `.env.example` como `.env`:
   ```
   cp .env.example .env
   ```
   (En Windows: copiar y pegar el archivo y renombrarlo a `.env`)

2. Abre `.env` con cualquier editor y pega tus datos:
   ```
   VITE_SUPABASE_URL=https://abc123xyz.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6...
   ```

### PASO 5: Instalar y ejecutar

```bash
npm install
npm run dev
```

Abre **http://localhost:5173** y verás tu sistema conectado a la nube.

---

## 👥 CÓMO DARLE ACCESO A TU AMIGO

### Opción A: Ambos en la misma computadora (red local)
Si están en la misma red WiFi:
```
npm run dev -- --host
```
Esto muestra una IP local (ej: `http://192.168.1.50:5173`).
Tu amigo abre esa dirección en su navegador.

### Opción B: Publicar en internet (recomendado)

#### Con Vercel (gratis, 3 minutos):
1. Sube el proyecto a GitHub
2. Ve a **https://vercel.com** → "Add New Project"
3. Selecciona tu repositorio
4. **IMPORTANTE:** Agrega las variables de entorno:
   - En la sección "Environment Variables" antes de hacer Deploy
   - Agrega `VITE_SUPABASE_URL` con tu URL
   - Agrega `VITE_SUPABASE_ANON_KEY` con tu key
5. Haz clic en **"Deploy"**
6. En ~60 segundos tienes tu URL (ej: `watchcontrol.vercel.app`)
7. Comparte esa URL con tu amigo — ¡ambos ven los mismos datos!

#### Con Netlify (alternativa):
```bash
npm run build
```
Sube la carpeta `dist/` a https://app.netlify.com/drop
Luego en Site Settings → Environment variables, agrega las mismas keys.

---

## ⚡ FUNCIONALIDADES MULTIUSUARIO

- **Sincronización en tiempo real:** Si tú registras una venta,
  tu amigo la ve aparecer sin recargar la página
- **Sin conflictos:** Cada registro tiene su propio ID único
- **Acceso desde cualquier dispositivo:** PC, celular, tablet
- **Datos centralizados:** Todo vive en Supabase, no en el navegador

---

## 📁 Estructura del proyecto

```
watchcontrol-cloud/
├── supabase-schema.sql    ← SQL para crear tablas (PASO 2)
├── .env.example           ← Plantilla de configuración (PASO 4)
├── .env                   ← Tu configuración (NO subir a GitHub)
├── package.json
├── vite.config.js
├── index.html
└── src/
    ├── main.jsx           ← Punto de entrada
    ├── supabase.js        ← Conexión a Supabase
    ├── useData.js         ← Hook de datos (CRUD + realtime)
    └── App.jsx            ← Interfaz completa
```

---

## 🔒 Seguridad

La configuración actual permite acceso público (sin login) — ideal
para un negocio pequeño donde solo tú y tu equipo usan la app.

Si en el futuro quieres agregar login con contraseña:
1. Supabase tiene autenticación integrada (email/password, Google, etc.)
2. Se modifican las políticas RLS para filtrar por usuario
3. Se agrega una pantalla de login al proyecto

---

## 💡 Límites del plan gratuito de Supabase

- 500 MB de base de datos (suficiente para miles de relojes)
- 1 GB de transferencia de archivos
- 50,000 filas en total
- 2 proyectos simultáneos
- Sin límite de usuarios conectados

Para un negocio de relojes, el plan gratuito te alcanza
por mucho tiempo.

---

## 🛠️ Solución de problemas

**"Error: Connecting to database..."**
→ Verifica que las claves en `.env` sean correctas

**"Error: relation does not exist"**
→ No ejecutaste el SQL del PASO 2. Ve a SQL Editor y ejecútalo.

**Mi amigo no ve mis cambios**
→ Verifica que ambos usen la misma URL y que el `.env` tenga las mismas claves

**Los datos de ejemplo no aparecen**
→ Ve a Table Editor en Supabase y verifica que las tablas tengan datos

---

Desarrollado con React + Vite + Supabase
