import scribe from 'scribe.js-ocr';

export async function reconocerConScribe(file, nombre = file.name, reportar = () => {}) {
  scribe.opt.langPath = new URL('tessdata/', document.baseURI).href;
  scribe.opt.workerN = 1;
  scribe.opt.progressHandler = (message) => {
    if (message.type === 'recognize') {
      const pagina = message.n != null ? window.mensajeIUV('ocr.scribePage', { page: message.n + 1 }) : '';
      reportar(window.mensajeIUV('ocr.scribeProgress', { name: nombre, page: pagina }));
    }
  };

  const doc = await scribe.openDocument([file]);
  try {
    await doc.recognize({
      langs: ['spa'],
      mode: 'quality',
      modeAdv: 'combined',
    });
    // Keep word positions: plain-text export reflows tables and can detach grades from courses.
    return (doc.ocr.active || []).map(page => ({
      dims: { ...page.dims },
      lines: (page.lines || []).map(line => ({
        bbox: line.bbox ? { ...line.bbox } : null,
        words: (line.words || []).map(word => ({
          text: word.text,
          conf: word.conf,
          bbox: word.bbox ? { ...word.bbox } : null,
        })),
      })),
    }));
  } finally {
    await doc.close();
    await scribe.terminate();
  }
}

window.ScribeOCR = { reconocerConScribe };
