# Formato de los planes

Un JSON con `"formato": 1`, `"nombre"` y cualquiera de estas partes. Lo que no va en el fichero se queda como estaba.
Los campos desconocidos se rechazan, y la app dice en qué sitio está el fallo. Mira `plan.json` como ejemplo inventado.

| Parte | Qué es |
|---|---|
| `entreno` | Programa semanal, vigente desde `desde` hasta que empiece otro. Con el mismo `desde`, sustituye al anterior. |
| `dieta` | Comidas del día (id, nombre, hora y `kcal`), `gasto` (kcal que se gastan al día de media, con el entreno) y suplementos, vigente desde `desde`. Con `kcal` y `gasto`, Progreso estima el peso perdido por semana. |
| `carreras` | `"2027-02-01": "8 × 1 min fuerte / 90 s suave"`. `null` quita la carrera de ese día. |
| `menu` | `"2027-02-01": [{"plato": "...", "cant": ["..."]}, ...]`, un plato por comida de la dieta y en su orden. `null` lo quita. |
| `tecnica` | Texto de la i, por id: `{"musculos", "pasos": [], "ojo", "img", "nota"}`. Solo hace falta para ejercicios nuevos. |
| `compra` | Listas de la compra por id: `"2027-02-semana1": {"n": "Semana del 1–7", "corto": "1–7", "desde", "hasta", "grupos": [{"n": "Carne", "cosas": ["Pollo, 800 g"]}]}`. `null` la quita. |
| `creditos` | Autoría y licencia de las imágenes. Se ve en la pestaña Plan. |

## Entreno

- `dias`: clave `"1"` (lunes) a `"7"`. Cada uno con `n`, `tag` y `ej`.
- Ejercicio: `id`, `n`, `s` (series, `4×5` con el signo ×), y opcionales `ss` (superserie), `c` (carga de partida) y `tip`.
- `casa`: sesiones alternativas sin gym, con `tag`, `dias` (a qué días sustituyen) y `ej`. `carreraCasa` y `soloCorrer`: textos por defecto.
- `ajustes`: por fechas `desde` y `hasta`. `series`: `"2"` fija, `"-1"` quita una, `"mitad"`. También `texto`, `casa` (rondas) y `soloCorrer`.

## Imágenes

`img` es una lista de `{"src": "data:image/webp;base64,...", "txt": "opcional"}`: primero la posición inicial y luego la final.
Dibujos sobre fondo blanco, de unos 500 px. `nota` dice en qué se diferencia el dibujo de lo que hay que hacer.

## Reglas

- Un ejercicio que continúa mantiene su `id`: de él dependen la última carga y las estadísticas. `r` está reservado para correr.
- Las comidas mantienen `c1` a `c5` mientras sean las mismas.
- En `compra`, cada línea es `Producto, cantidad` y no se repite en la lista. Lo comprado se recuerda por id de lista y texto: si cambia la línea, vuelve a salir sin marcar. `corto` es el texto del botón, hasta 6 letras. La app enseña cinco listas como mucho.
- Lo anterior a hoy nunca cambia. Un programa con `desde` pasado empieza hoy.
