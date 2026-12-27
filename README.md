# GTTFG

App para el móvil que enseña lo que toca entrenar y comer cada día, con ticks, extras fuera del plan y estadísticas.
No tiene servidor ni cuentas. Es una web estática que se instala con icono y funciona sin conexión.

## Dónde están los datos

Solo en el móvil de quien la usa. La web publicada lleva la app vacía, y su política de seguridad (CSP) no la deja conectarse a otros sitios.
Este repositorio puede ser público: no guardes en él planes ni copias reales. `ejemplos/plan.json` es inventado.

- **Plan:** un fichero JSON que se carga en la pestaña Plan. El formato está en `ejemplos/FORMATO.md`.
- **Copia de seguridad:** se guarda y se restaura en la misma pestaña. Lleva todo lo apuntado y el plan. La app la recuerda cada 30 días.

## Instalar en el iPhone

1. Abre la dirección en Safari, Compartir, Añadir a pantalla de inicio.
2. Ábrela desde el icono con conexión y carga el plan en la pestaña Plan. Safari y el icono guardan los datos por separado.
3. Cuando ponga "Lista para usar sin conexión", ya no necesita internet.

## Lista de la compra en Recordatorios

Una web no puede escribir en Recordatorios. El botón abre un atajo de la app Atajos, `Compra GTTFG`, con lo que falta por comprar, una cosa por línea.
El atajo lo crea cada persona una vez: Dividir texto (Entrada del atajo, por líneas), Repetir con cada y, dentro, crear un recordatorio con el ítem de repetición.

## Desarrollo

    npm ci
    npm test
    npm run build     # deja la web en dist/

Una app ya instalada sigue abriendo aunque la web se retire, pero no podría reinstalarse ni actualizarse.
`dist/` se puede publicar en cualquier alojamiento de ficheros con HTTPS, también en una subcarpeta.
`.github/workflows/pages.yml` la publica en GitHub Pages con cada push a `main` (Settings > Pages > Source: GitHub Actions).
Una versión nueva se descarga en segundo plano y se ve al volver a abrir la app. Los datos se conservan si no cambia la dirección.

Letras: Barlow y Barlow Condensed (SIL OFL 1.1) y Yellowtail (Apache 2.0). Los textos completos están en `web/licencias.txt`.
