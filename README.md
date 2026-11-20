# Evaluaciones Asesores Quirúrgicos · BioSteel de Colombia

Aplicación para que los asesores quirúrgicos presenten las 16 evaluaciones de capacitación (8 preguntas cada una, se aprueba con 6/8).

Cada módulo tiene tres etapas con las mismas preguntas: **pre → test → post**. El asesor pasa de una a otra con *Siguiente* y al terminar el post pulsa **Enviar respuestas**, que envía las tres juntas. El avance de cada etapa se guarda solo. La hoja de respuestas (PDF del panel) muestra las tres filas por módulo con su puntaje.

- **Frontend:** React + Vite (`src/`)
- **Backend:** funciones serverless de Node en Vercel (`api/`). La calificación se hace en el servidor, así que las respuestas correctas nunca llegan al navegador.
- **Base de datos:** Supabase, tabla `respuestas_evaluacion`

## 1. Supabase

1. Cree un proyecto en https://supabase.com.
2. En **SQL Editor**, ejecute el archivo [`supabase/schema.sql`](supabase/schema.sql).
   Si la base ya existía antes de agregar pre y post, ejecute [`supabase/migracion_pre_post.sql`](supabase/migracion_pre_post.sql) y luego [`supabase/migracion_pre_test_post.sql`](supabase/migracion_pre_test_post.sql).
3. En **Project Settings → API**, copie la `Project URL` y la clave `service_role`.

## 2. Desarrollo local

```bash
cp .env.example .env      # complete SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY y ADMIN_PASSWORD
npm install
npm run dev               # web en http://localhost:5173, API en http://localhost:3001
```

## 3. Despliegue en Vercel

1. Suba la carpeta a un repositorio de GitHub.
2. En https://vercel.com, use **Add New → Project** y elija el repositorio. Vercel detecta Vite automáticamente.
3. En **Settings → Environment Variables**, agregue:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_PASSWORD`
4. Haga clic en **Deploy**.

También se puede desplegar desde la terminal: `npx vercel` (vista previa) y `npx vercel --prod` (producción).

## Rutas

| Ruta | Descripción |
|---|---|
| `/` | Datos del asesor y listado de evaluaciones |
| `/evaluacion/:id` | Presentar un módulo (pre → test → post y envío final) |
| `/admin` | Panel de resultados con clave (`ADMIN_PASSWORD`) y exportación a CSV |

## Editar preguntas

Las preguntas y la hoja de respuestas están en [`api/_lib/evaluaciones.js`](api/_lib/evaluaciones.js), que se generó desde el documento Word.
