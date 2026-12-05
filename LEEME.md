# Predictamen de Equivalencias IUV

En línea: **https://predictamen-equivalencias.netlify.app**

También funciona sin internet: abre `app/index.html` con doble clic (Chrome, Edge o Safari). El emparejamiento por texto funciona en ese modo; las sugerencias semánticas E5 y Scribe requieren servir la app por HTTP, como hace la aplicación. Todo se procesa en el dispositivo; los kárdex no se envían a ningún servidor.

## Cómo se usa

1. **Alumno y carrera:** escribe el nombre y busca la carrera IUV destino (por nombre o RVOE).
2. **Materias que ya cursó:** arrastra el kárdex (Excel, CSV o PDF), pega la lista o, si viene de otro plan IUV, elige ese plan y captura las calificaciones.
   - Antes de subir archivos, elige **Rápida** o **Calidad** en el control de lectura OCR.
   - Si mandan boletas por separado, arrastra todos los PDF a la vez o súbelos conforme lleguen: se suman. Una materia repetida se queda una sola vez con la calificación más alta.
   - **PDF (escaneados o con texto seleccionable):** 
     - La lectura puede tardar varios segundos por página, según el dispositivo y la calidad del documento. Puedes cerrar la ventana de progreso; la lectura seguirá en segundo plano.
     - También acepta **fotos y capturas de pantalla** (PNG/JPG) y endereza solo las hojas que vienen giradas.
     - Encuentra la columna de calificaciones aunque no se lea el encabezado, y no la confunde con la de créditos.
     - Entiende calificaciones de 0 a 100 (93 = 9.3).
     - Descarta lo que hay fuera de la tabla (sellos, fotos, franjas de texto).
     - Cada calificación la lee de varias maneras y se queda con la que más coincide.
     - Revisa lo que leyó: si no pudo leer una calificación, la casilla queda en rojo para que la escribas.
   - **Kárdex con columnas extra** (créditos, tipo, periodo, como "COMPUTACION BASICA 6 T 201601"): se quitan del nombre y el periodo (2016-01) se pone en su columna. Solo se reconocen años, formatos numéricos comunes (por ejemplo, 2024-01, 01/2024 y 15/01/2024) y fechas con meses en español (por ejemplo, Enero de 2024); no se interpretan valores como "Ciclo 2" o "Tercer semestre" como periodos. Los nombres largos partidos en dos renglones se unen solos ("HABILIDADES DEL PENSAMIENTO CRITICO" + "CREATIVO").
   - **Reincorporación / cambio de carrera:** al cargar el kárdex, la app reconoce de qué programa IUV son las materias. Si aún no eliges carrera, te sugiere el programa (con un clic lo elige, marca "Reincorporación" y pone "IUV Universidad"). Si el trámite dice "Equivalencia", te avisa que parece reincorporación. Las materias con 0 (sin calificar o reprobadas) salen como no acreditadas.
   - También puedes arrastrar el Excel del sistema anterior (`Sistema de Predictamen...xlsx`) y elegir un expediente.
3. **Revisión:** el sistema propone una materia destino para todas las materias acreditadas; algunas pueden aparecer en más de una fila. Revisa las marcadas con **Revisar** y confírmalas con ✓: al aceptarlas, desaparecen de las demás sugerencias. Las propuestas con menos de 50% aparecen en naranja. Las materias no acreditadas aparecen en rojo y no se pueden aceptar. Para cambiar o agregar una materia usa **Elegir materia…**. Con **+ Integrar otra** puedes asociar varias materias de origen a una misma materia destino; se muestra la calificación más alta y aparecen como lista en el PDF y Excel. Con **×** quitas una.
4. **Dictamen:** elige el periodo de inicio y luego **Imprimir / PDF**, **Descargar Excel** o **Guardar expediente**. Al preparar PDF, Excel o JSON aparece un indicador; el navegador controla el guardado final del archivo.

## Reglas

- **Comparación de nombres:** primero compara pares consecutivos de palabras exactos mediante TF-IDF con bigramas; si no hay suficiente coincidencia, usa la coincidencia ponderada de tokens y las reglas de similitud existentes. Si tampoco encuentra una coincidencia textual suficiente, usa multilingual-e5-small para proponer hasta tres materias semánticamente parecidas, con afinidad mínima de 85%. E5 se ejecuta localmente, sin enviar nombres a internet; sus resultados siempre quedan en **Revisar** y su porcentaje representa afinidad semántica, no probabilidad de equivalencia. El modelo y sus archivos ocupan aproximadamente 140 MB adicionales. El modelo original tiene licencia MIT y Transformers.js, Apache-2.0. También conserva la normalización y la regla de materias seriadas del Sheets (Amparo II ↔ Amparo II = 90%, ↔ Amparo III = 70%, ↔ Amparo I = 30%), con mejoras de precisión:
  - Cada palabra pesa según qué tan distintiva es dentro del plan IUV. Por ejemplo, "educación física" se repite en casi todo el plan de "Licenciatura en Educación Física, Recreación y Deporte" y pesa poco.
  - Si a uno de los nombres le sobra una parte importante, la equivalencia nunca es automática, queda en "Revisar". Por ejemplo: "Economía" / "Economía de la salud", "Base de datos" / "Base de datos avanzadas", "Taller de radio" / "Taller de radio I".
  - Cuentan como la misma palabra los plurales, el género y las erratas u OCR ("coporal" = "corporal"). "Informática" y "Computación" = "Tecnologías de la información".
  - **Por área de conocimiento:** materias con nombres distintos pero del mismo tema se proponen como "Revisar" (nunca automáticas). Por ejemplo: "Computación básica" ↔ "Sistemas y tecnologías de la información", "Lectura y redacción…" ↔ "Estrategias para el estudio y la comunicación", "Inglés II" ↔ "Lengua extranjera", "Habilidades del pensamiento crítico y creativo" ↔ "Pensamiento crítico". Áreas: idiomas, cómputo, lectura/redacción, pensamiento, estadística, investigación, ética, desarrollo personal, emprendimiento, contabilidad, economía, mercadotecnia, cálculo, amparo, globalización, sociología y psicología.
- **Umbrales (hoja CONFIGURACION):**
  - 85% o más: se marca como equivalente automáticamente si todas las materias sugeridas en esa fila alcanzan ese nivel.
  - Menos de 85%: queda **por revisar** y no cuenta hasta que la confirmes con ✓. Las propuestas menores a 50% se resaltan en naranja.
  - Si una materia no alcanza 60% con ningun destino, se muestra igualmente en su mejor candidata para revisión.
- **Equivalencia integrada:** puedes asignar varias materias de origen a una misma materia IUV; se conserva la calificación más alta. Por ejemplo, "Cálculo diferencial" + "Cálculo integral" = "Cálculo diferencial e integral" (9.1 y 10 → 10).
- **Calificaciones:** menor a la mínima = no acreditada. En reincorporación y cambio de carrera, las materias sin calificación se ignoran.
- **Periodo sugerido:** avanza ciclo por ciclo mientras lo que adeuda de ciclos anteriores cumpla con todo esto:
  - 6 materias o menos
  - 2 o menos del mismo ciclo
  - 30% del plan o menos

  Si no puede pasar del 1er ciclo, el resultado es **NO CUMPLE**.

## Aprende de las equivalencias que confirmas

Las equivalencias con nombre distinto (ej. "Informática I" → "Sistemas y tecnologías de la información I") se toman de los dictámenes que ya existían en el Excel. Además, cada expediente que guardas enseña al sistema las equivalencias que confirmaste. Todo se guarda en este navegador.

## Actualizar planes de estudio

Si cambian los planes en el Excel:

```
pip install openpyxl
python3 herramientas/actualizar_catalogo.py "Sistema de Predictamen de Equivalencias IUV.xlsx"
```

## Conexión con la plataforma

El botón **Exportar JSON** genera un archivo con los datos del alumno, el resultado y la tabla completa del dictamen. Ese archivo es el que se conectaría con la plataforma de la escuela.

## Usar el OCR adicional Scribe en la copia local

Cuando la app se sirve desde un sitio web o con Vite, Scribe es el OCR principal. **Calidad** usa el modo combinado y es el predeterminado; **Rápida** usa sólo el motor LSTM de Scribe. Si no obtiene materias, la app intenta con Tesseract como respaldo, sin cambiar su configuración.

Si abres `app/index.html` directamente con doble clic, el navegador bloquea los módulos y recursos locales que Scribe y E5 necesitan. En ese modo se conserva el OCR de Tesseract y el emparejamiento textual; para usar Scribe y las sugerencias semánticas se necesita servir la página por HTTP, HTTPS, o utilizar la app.

## Publicar cambios en Netlify

Primero genera el sitio para que Vite prepare los módulos del navegador y los archivos locales de E5. Después publica `app/dist/`:

```
npm run build
npx netlify-cli deploy --dir app/dist --prod
```

## Publicar una actualización de escritorio

La app de escritorio busca nuevas versiones en los Releases de GitHub al iniciar, en `2026IUV/Equivalencias_SS_CAMT`. Para cada actualización, aumenta `version` en `package.json` y ejecuta `npm run desktop:publish` con `GH_TOKEN` configurado en la terminal. El token debe tener permiso para publicar Releases en ese repositorio; no lo guardes en el repositorio. El comando genera y publica el instalador y los metadatos de actualización.

La versión 1.0.1 incorpora el actualizador. Quienes ya instalaron una versión anterior deben instalar este build manualmente una vez; las versiones publicadas después podrán actualizarse desde la app. No publiques el build hasta cambiar el destino de GitHub del repositorio original al repositorio que controles.
