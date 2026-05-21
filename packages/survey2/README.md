# Survey

Aplicación de encuesta simplificada con foco en 3 funciones:

1. Mostrar y completar la encuesta.
2. Ver respuestas registradas.
3. Ver resultados agregados.

## Arquitectura

La versión actual evita context/hook layers y estilos complejos. Se basa en:

- `src/data/survey.json`: definición única de la encuesta.
- `src/pages/SurveyPage.tsx`: formulario para registrar respuestas.
- `src/pages/ResponsesPage.tsx`: vista tabular de respuestas crudas.
- `src/pages/ResultsPage.tsx`: agregación por pregunta/opción.
- `src/api.ts`: acceso directo a json-server.
- `src/markdown.tsx`: render ligero de markdown (`**negrita**`, `*cursiva*`, `` `code` ``).

## Persistencia

Se usa `vite-plugin-json-server` con base en `db1/db.json`.

- Participantes: `participantes`
- Respuestas: `respuestas`
- Secuencia de códigos: `squences`

## Ejecución

```bash
npm install
npm run dev
```

Puerto por defecto: `8081`.

## Impresión

La UI usa estilo formal y directo para lectura/impresión (tipografía serif, contraste sobrio, tabla clara). El menú de navegación se oculta en `@media print`.
