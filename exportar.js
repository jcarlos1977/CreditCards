// exportar.js — Reporte en Excel (.xlsx) con formato y gráficas
//
// Hoja 1 "Resumen": datos de la tarjeta, gastos por categoría, mes por mes y 3 gráficas.
// Hoja 2 "Movimientos": todos los gastos y pagos, con filtros y totales.
// El archivo se arma aquí mismo, sin librerías externas.
// En el teléfono se abre con Excel, Google Sheets o Numbers (gratis).

// ===================== ZIP (formato del archivo .xlsx) =====================
const TABLA_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = TABLA_CRC[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function crearZip(archivos) {
  const enc = new TextEncoder();
  const partes = [];
  const central = [];
  let offset = 0;

  for (const a of archivos) {
    const nombre = enc.encode(a.nombre);
    const datos = enc.encode(a.texto);
    const crc = crc32(datos);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true);
    local.setUint16(8, 0, true);
    local.setUint16(10, 0, true);
    local.setUint16(12, 0x21, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, datos.length, true);
    local.setUint32(22, datos.length, true);
    local.setUint16(26, nombre.length, true);
    local.setUint16(28, 0, true);
    partes.push(new Uint8Array(local.buffer), nombre, datos);

    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint16(8, 0x0800, true);
    cen.setUint16(10, 0, true);
    cen.setUint16(12, 0, true);
    cen.setUint16(14, 0x21, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, datos.length, true);
    cen.setUint32(24, datos.length, true);
    cen.setUint16(28, nombre.length, true);
    cen.setUint16(30, 0, true);
    cen.setUint16(32, 0, true);
    cen.setUint16(34, 0, true);
    cen.setUint16(36, 0, true);
    cen.setUint32(38, 0, true);
    cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), nombre);

    offset += 30 + nombre.length + datos.length;
  }

  const tamCentral = central.reduce((s, p) => s + p.length, 0);
  const fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true);
  fin.setUint16(8, archivos.length, true);
  fin.setUint16(10, archivos.length, true);
  fin.setUint32(12, tamCentral, true);
  fin.setUint32(16, offset, true);

  return new Blob([...partes, ...central, new Uint8Array(fin.buffer)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
}

// ===================== AYUDANTES =====================
function xmlEsc(t) {
  return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function numCol(letras) {
  let n = 0;
  for (const ch of letras) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}

// Fecha ISO (2026-12-21) -> número de fecha de Excel
function fechaExcel(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000;
}

function redondear(n) {
  return Math.round(n * 100) / 100;
}

// Estilos (índices de styles.xml)
const E = {
  normal: 0, titulo: 1, subtitulo: 2, seccion: 3, encabezado: 4, encabezadoDer: 5,
  texto: 6, dinero: 7, fecha: 8, porcentaje: 9, dineroRojo: 10, dineroVerde: 11,
  totalTexto: 12, totalDinero: 13, textoNegrita: 14
};

// Hoja de cálculo sencilla
function nuevaHoja() {
  const filas = new Map();
  const alturas = new Map();
  const unir = [];

  function poner(ref, celda) {
    const [, col, fila] = ref.match(/^([A-Z]+)(\d+)$/);
    const f = Number(fila);
    if (!filas.has(f)) filas.set(f, []);
    filas.get(f).push(Object.assign({ ref, col: numCol(col) }, celda));
  }

  return {
    texto(ref, v, s = E.normal) { poner(ref, { tipo: 's', v, s }); },
    numero(ref, v, s = E.normal) { poner(ref, { tipo: 'n', v, s }); },
    formula(ref, f, cache, s = E.normal) { poner(ref, { tipo: 'f', f, v: cache, s }); },
    altura(fila, alto) { alturas.set(fila, alto); },
    unir(rango) { unir.push(rango); },
    xml({ columnas, congelar, filtro, conDibujo, color }) {
      let x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">';
      x += `<sheetPr><tabColor rgb="${color}"/><pageSetUpPr fitToPage="1"/></sheetPr>`;
      x += '<sheetViews><sheetView workbookViewId="0" showGridLines="0">';
      if (congelar) {
        x += `<pane ySplit="${congelar - 1}" topLeftCell="A${congelar}" activePane="bottomLeft" state="frozen"/>`;
      }
      x += '</sheetView></sheetViews>';
      x += '<sheetFormatPr defaultRowHeight="16"/>';
      x += '<cols>' + columnas.map((w, i) =>
        `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols>';
      x += '<sheetData>';
      [...new Set([...filas.keys(), ...alturas.keys()])].sort((a, b) => a - b).forEach(f => {
        const alto = alturas.has(f) ? ` ht="${alturas.get(f)}" customHeight="1"` : '';
        x += `<row r="${f}"${alto}>`;
        (filas.get(f) || []).sort((a, b) => a.col - b.col).forEach(c => {
          if (c.tipo === 's') {
            x += `<c r="${c.ref}" s="${c.s}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(c.v)}</t></is></c>`;
          } else if (c.tipo === 'n') {
            x += `<c r="${c.ref}" s="${c.s}"><v>${Number(c.v) || 0}</v></c>`;
          } else {
            x += `<c r="${c.ref}" s="${c.s}"><f>${xmlEsc(c.f)}</f><v>${Number(c.v) || 0}</v></c>`;
          }
        });
        x += '</row>';
      });
      x += '</sheetData>';
      if (filtro) x += `<autoFilter ref="${filtro}"/>`;
      if (unir.length) x += `<mergeCells count="${unir.length}">` + unir.map(r => `<mergeCell ref="${r}"/>`).join('') + '</mergeCells>';
      x += '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>';
      x += '<pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>';
      if (conDibujo) x += '<drawing r:id="rId1"/>';
      x += '</worksheet>';
      return x;
    }
  };
}

// ===================== ESTILOS =====================
function estilosXml() {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="3">' +
    '<numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0.00"/>' +
    '<numFmt numFmtId="165" formatCode="mm/dd/yyyy"/>' +
    '<numFmt numFmtId="166" formatCode="0.00%"/>' +
    '</numFmts>' +
    '<fonts count="9">' +
    '<font><sz val="11"/><color rgb="FF121A2C"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FF121A2C"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="20"/><color rgb="FF0A3FA8"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><sz val="10"/><color rgb="FF667085"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><sz val="11"/><color rgb="FFD92D20"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><sz val="11"/><color rgb="FF079455"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="13"/><color rgb="FF121A2C"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="12"/><color rgb="FF0A3FA8"/><name val="Calibri"/><family val="2"/></font>' +
    '</fonts>' +
    '<fills count="4">' +
    '<fill><patternFill patternType="none"/></fill>' +
    '<fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FF0A3FA8"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFEAF0FF"/><bgColor indexed="64"/></patternFill></fill>' +
    '</fills>' +
    '<borders count="2">' +
    '<border><left/><right/><top/><bottom/><diagonal/></border>' +
    '<border><left/><right/><top/><bottom style="thin"><color rgb="FFE3E7EF"/></bottom><diagonal/></border>' +
    '</borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="15">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"><alignment vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="0" fontId="7" fillId="0" borderId="0" xfId="0" applyFont="1"><alignment vertical="bottom"/></xf>' +
    '<xf numFmtId="0" fontId="4" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="0" fontId="4" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="right" vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="166" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="164" fontId="5" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="164" fontId="6" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="0" fontId="8" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="164" fontId="8" fillId="3" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" indent="1"/></xf>' +
    '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>';
}

// ===================== GRÁFICAS =====================
const COLORES_CAT = {
  comida: 'F97316', gasolina: '0EA5E9', electronicos: '6366F1', licores: 'A855F7',
  seven: '10B981', otros: '94A3B8', intereses: 'EF4444'
};

function tituloGrafica(texto) {
  return '<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1300" b="1"/></a:pPr>' +
    `<a:r><a:rPr lang="es-MX" sz="1300" b="1"><a:solidFill><a:srgbClr val="121A2C"/></a:solidFill></a:rPr><a:t>${xmlEsc(texto)}</a:t></a:r></a:p></c:rich></c:tx>` +
    '<c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/>';
}

function cacheTexto(lista) {
  return `<c:strCache><c:ptCount val="${lista.length}"/>` +
    lista.map((v, i) => `<c:pt idx="${i}"><c:v>${xmlEsc(v)}</c:v></c:pt>`).join('') + '</c:strCache>';
}

function cacheNumeros(lista) {
  return `<c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="${lista.length}"/>` +
    lista.map((v, i) => `<c:pt idx="${i}"><c:v>${redondear(v)}</c:v></c:pt>`).join('') + '</c:numCache>';
}

function serie({ idx, nombreRef, nombre, catRef, cats, valRef, vals, relleno, extra = '' }) {
  return `<c:ser><c:idx val="${idx}"/><c:order val="${idx}"/>` +
    `<c:tx><c:strRef><c:f>${nombreRef}</c:f>${cacheTexto([nombre])}</c:strRef></c:tx>` +
    relleno + extra +
    `<c:cat><c:strRef><c:f>${catRef}</c:f>${cacheTexto(cats)}</c:strRef></c:cat>` +
    `<c:val><c:numRef><c:f>${valRef}</c:f>${cacheNumeros(vals)}</c:numRef></c:val>`;
}

function ejes(idCat, idVal) {
  const linea = '<c:spPr><a:ln><a:solidFill><a:srgbClr val="E3E7EF"/></a:solidFill></a:ln></c:spPr>';
  const letra = '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="900"><a:solidFill><a:srgbClr val="667085"/></a:solidFill></a:defRPr></a:pPr><a:endParaRPr lang="es-MX"/></a:p></c:txPr>';
  return `<c:catAx><c:axId val="${idCat}"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/>` +
    '<c:axPos val="b"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/>' +
    `<c:tickLblPos val="low"/>${linea}${letra}<c:crossAx val="${idVal}"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>` +
    `<c:valAx><c:axId val="${idVal}"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/>` +
    `<c:axPos val="l"/><c:majorGridlines>${linea}</c:majorGridlines><c:numFmt formatCode="&quot;$&quot;#,##0" sourceLinked="0"/>` +
    `<c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr>${letra}` +
    `<c:crossAx val="${idCat}"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx>`;
}

function envolverGrafica(titulo, area, conLeyenda) {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" ' +
    'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<c:roundedCorners val="0"/><c:chart>' + tituloGrafica(titulo) +
    `<c:plotArea><c:layout/>${area}</c:plotArea>` +
    (conLeyenda ? '<c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>' : '') +
    '<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart>' +
    '<c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln w="9525"><a:solidFill><a:srgbClr val="E3E7EF"/></a:solidFill></a:ln></c:spPr>' +
    '</c:chartSpace>';
}

function graficaDona(titulo, datos) {
  const puntos = datos.claves.map((k, i) =>
    `<c:dPt><c:idx val="${i}"/><c:bubble3D val="0"/><c:spPr><a:solidFill><a:srgbClr val="${COLORES_CAT[k] || '94A3B8'}"/></a:solidFill>` +
    '<a:ln w="19050"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:ln></c:spPr></c:dPt>').join('');
  const etiquetas = '<c:dLbls><c:numFmt formatCode="0%" sourceLinked="0"/><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>' +
    '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1000" b="1"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:defRPr></a:pPr><a:endParaRPr lang="es-MX"/></a:p></c:txPr>' +
    '<c:showLegendKey val="0"/><c:showVal val="0"/><c:showCatName val="0"/><c:showSerName val="0"/>' +
    '<c:showPercent val="1"/><c:showBubbleSize val="0"/><c:showLeaderLines val="0"/></c:dLbls>';
  const area = '<c:doughnutChart><c:varyColors val="1"/>' +
    serie({
      idx: 0, nombreRef: datos.nombreRef, nombre: datos.nombre,
      catRef: datos.catRef, cats: datos.cats, valRef: datos.valRef, vals: datos.vals,
      relleno: '', extra: puntos + etiquetas
    }) + '</c:ser><c:firstSliceAng val="0"/><c:holeSize val="55"/></c:doughnutChart>';
  return envolverGrafica(titulo, area, true);
}

function graficaBarras(titulo, series) {
  const area = '<c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/>' +
    series.map((s, i) => serie(Object.assign({ idx: i }, s, {
      relleno: `<c:spPr><a:solidFill><a:srgbClr val="${s.color}"/></a:solidFill></c:spPr><c:invertIfNegative val="0"/>`
    })) + '</c:ser>').join('') +
    '<c:gapWidth val="70"/><c:overlap val="-10"/><c:axId val="5001"/><c:axId val="5002"/></c:barChart>' + ejes(5001, 5002);
  return envolverGrafica(titulo, area, true);
}

function graficaLinea(titulo, s) {
  const relleno = `<c:spPr><a:ln w="34925" cap="rnd"><a:solidFill><a:srgbClr val="${s.color}"/></a:solidFill><a:round/></a:ln></c:spPr>` +
    `<c:marker><c:symbol val="circle"/><c:size val="7"/><c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill>` +
    `<a:ln w="19050"><a:solidFill><a:srgbClr val="${s.color}"/></a:solidFill></a:ln></c:spPr></c:marker>`;
  const area = '<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>' +
    serie(Object.assign({ idx: 0 }, s, { relleno })) + '<c:smooth val="0"/></c:ser>' +
    '<c:marker val="1"/><c:axId val="6001"/><c:axId val="6002"/></c:lineChart>' + ejes(6001, 6002);
  return envolverGrafica(titulo, area, false);
}

function dibujoXml(anclas) {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" ' +
    'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">' +
    anclas.map((a, i) =>
      '<xdr:twoCellAnchor editAs="oneCell">' +
      `<xdr:from><xdr:col>${a.c1}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${a.f1}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>` +
      `<xdr:to><xdr:col>${a.c2}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${a.f2}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>` +
      `<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${i + 2}" name="Chart ${i + 1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>` +
      '<xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm>' +
      '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart">' +
      `<c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId${i + 1}"/>` +
      '</a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>'
    ).join('') + '</xdr:wsDr>';
}

// ===================== DATOS DEL REPORTE =====================
function datosPorMes() {
  if (estado.movimientos.length === 0) return [];
  const fechas = estado.movimientos.map(m => m.fecha).sort();
  const hoy = hoyISO();
  let [y, m] = fechas[0].split('-').map(Number);
  const [yFin, mFin] = (fechas[fechas.length - 1] > hoy ? fechas[fechas.length - 1] : hoy).split('-').map(Number);

  const meses = [];
  while (y < yFin || (y === yFin && m <= mFin)) {
    const clave = `${y}-${String(m).padStart(2, '0')}`;
    const ultimo = fechaAISO(new Date(y, m, 0));
    let gastos = 0, pagos = 0;
    estado.movimientos.forEach(mov => {
      if (mov.fecha.slice(0, 7) !== clave) return;
      if (mov.tipo === 'pago') pagos += mov.monto;
      else gastos += mov.monto;
    });
    const nombre = new Date(y, m - 1, 1).toLocaleDateString(localeFechas(), { month: 'short', year: 'numeric' });
    meses.push({
      nombre: nombre.charAt(0).toUpperCase() + nombre.slice(1),
      gastos: redondear(gastos),
      pagos: redondear(pagos),
      saldo: redondear(Math.max(0, saldoEnFecha(ultimo)))
    });
    m++;
    if (m > 12) { m = 1; y++; }
  }
  return meses.slice(-12);
}

// ===================== ARMAR EL ARCHIVO =====================
function construirExcel() {
  const r = calcularResumen();
  const nombreHoja1 = t('xlHojaResumen');
  const nombreHoja2 = t('xlHojaMovs');
  const h1 = `'${nombreHoja1}'`;
  const usuario = (auth.currentUser && (auth.currentUser.displayName || auth.currentUser.email)) || '';
  const subtitulo = [usuario, t('xlGenerado', { f: fechaCorta(new Date()) })].filter(Boolean).join('  ·  ');

  // ---------- Hoja 1: Resumen ----------
  const s1 = nuevaHoja();
  s1.texto('A1', t('xlTitulo'), E.titulo);
  s1.unir('A1:F1');
  s1.altura(1, 34);
  s1.texto('A2', subtitulo, E.subtitulo);
  s1.unir('A2:F2');
  s1.altura(3, 28);

  // Resumen de la tarjeta
  s1.texto('A3', t('xlResumen'), E.seccion);
  s1.texto('A4', t('xlConcepto'), E.encabezado);
  s1.texto('B4', t('xlValor'), E.encabezadoDer);
  s1.altura(4, 22);

  const filasResumen = [
    [t('saldoActual'), r.saldoPublicado, E.dinero],
    [t('xlEnProceso'), r.pendGastos - r.pendPagos, E.dinero],
    [t('xlSaldoConProceso'), r.saldo, E.dinero],
    [t('xlLimite'), r.limite, E.dinero],
    [t('disponible'), r.disponible, E.dinero],
    [t('creditoUsado'), r.usoPorc / 100, E.porcentaje],
    [t('xlApr'), r.apr / 100, E.porcentaje],
    [t('proximoCorte'), r.ciclo ? fechaAISO(r.ciclo.fin) : null, 'fecha'],
    [t('interesCiclo'), r.interesCiclo, E.dineroRojo],
    [t('totalEstado'), r.estadoCuenta, E.dinero],
    [t('xlPagoPlaneado'), r.pago, E.dineroVerde],
    [t('teQueda'), r.saldoDespues, 'total'],
    [t('interesSiguiente'), r.interesSiguiente, E.dineroRojo]
  ];
  if (r.fechaPago) filasResumen.splice(8, 0, [t('fechaLimite'), fechaAISO(r.fechaPago), 'fecha']);

  let fila = 5;
  filasResumen.forEach(([etiqueta, valor, estilo]) => {
    if (estilo === 'total') {
      s1.texto(`A${fila}`, etiqueta, E.totalTexto);
      s1.numero(`B${fila}`, redondear(valor), E.totalDinero);
    } else if (estilo === 'fecha') {
      s1.texto(`A${fila}`, etiqueta, E.texto);
      if (valor) s1.numero(`B${fila}`, fechaExcel(valor), E.fecha);
      else s1.texto(`B${fila}`, t('xlSinCorte'), E.texto);
    } else {
      s1.texto(`A${fila}`, etiqueta, E.texto);
      s1.numero(`B${fila}`, estilo === E.porcentaje ? valor : redondear(valor), estilo);
    }
    s1.altura(fila, 20);
    fila++;
  });

  // Gastos por categoría
  const periodo = r.ciclo
    ? t('cicloActual', { a: fechaCorta(r.periodoDesde), b: fechaCorta(r.periodoHasta) })
    : t('esteMes', { a: fechaCorta(r.periodoDesde), b: fechaCorta(r.periodoHasta) });
  s1.texto('D3', `${t('porCategoria')} — ${periodo}`, E.seccion);
  s1.texto('D4', t('categoria'), E.encabezado);
  s1.texto('E4', t('monto'), E.encabezadoDer);
  s1.texto('F4', '%', E.encabezadoDer);

  const cats = Object.entries(r.categorias.totales).sort((a, b) => b[1] - a[1]);
  const totalCats = r.categorias.total;
  cats.forEach(([cat, monto], i) => {
    const f = 5 + i;
    s1.texto(`D${f}`, nombreCategoria(cat), E.texto);
    s1.numero(`E${f}`, redondear(monto), E.dinero);
    s1.formula(`F${f}`, `IF($E$${5 + cats.length}=0,0,E${f}/$E$${5 + cats.length})`, totalCats ? monto / totalCats : 0, E.porcentaje);
  });
  const filaTotalCat = 5 + cats.length;
  s1.texto(`D${filaTotalCat}`, t('totalGastado'), E.totalTexto);
  if (cats.length) s1.formula(`E${filaTotalCat}`, `SUM(E5:E${filaTotalCat - 1})`, totalCats, E.totalDinero);
  else s1.numero(`E${filaTotalCat}`, 0, E.totalDinero);
  s1.texto(`F${filaTotalCat}`, '', E.totalTexto);

  // Mes por mes
  const meses = datosPorMes();
  const filaMesTitulo = Math.max(fila, filaTotalCat + 1) + 2;
  const filaMesEnc = filaMesTitulo + 1;
  s1.altura(filaMesTitulo, 28);
  s1.texto(`A${filaMesTitulo}`, t('xlMesPorMes'), E.seccion);
  s1.texto(`A${filaMesEnc}`, t('xlMes'), E.encabezado);
  s1.texto(`B${filaMesEnc}`, t('totalGastos'), E.encabezadoDer);
  s1.texto(`C${filaMesEnc}`, t('totalPagos'), E.encabezadoDer);
  s1.texto(`D${filaMesEnc}`, t('xlSaldoFinMes'), E.encabezadoDer);
  s1.altura(filaMesEnc, 22);
  meses.forEach((mes, i) => {
    const f = filaMesEnc + 1 + i;
    s1.texto(`A${f}`, mes.nombre, E.texto);
    s1.numero(`B${f}`, mes.gastos, E.dinero);
    s1.numero(`C${f}`, mes.pagos, E.dineroVerde);
    s1.numero(`D${f}`, mes.saldo, E.dinero);
  });
  if (meses.length === 0) s1.texto(`A${filaMesEnc + 1}`, t('sinMovs'), E.subtitulo);

  // Gráficas
  const graficas = [];
  const anclas = [];
  if (cats.length) {
    graficas.push(graficaDona(t('xlGrafCategorias'), {
      nombreRef: `${h1}!$E$4`, nombre: t('monto'),
      claves: cats.map(c => c[0]),
      catRef: `${h1}!$D$5:$D$${filaTotalCat - 1}`, cats: cats.map(c => nombreCategoria(c[0])),
      valRef: `${h1}!$E$5:$E$${filaTotalCat - 1}`, vals: cats.map(c => c[1])
    }));
    anclas.push({ c1: 7, f1: 2, c2: 15, f2: 20 });
  }
  if (meses.length) {
    const f1 = filaMesEnc + 1;
    const f2 = filaMesEnc + meses.length;
    const nombres = meses.map(m => m.nombre);
    graficas.push(graficaBarras(t('xlGrafMeses'), [
      { nombreRef: `${h1}!$B$${filaMesEnc}`, nombre: t('totalGastos'), catRef: `${h1}!$A$${f1}:$A$${f2}`, cats: nombres,
        valRef: `${h1}!$B$${f1}:$B$${f2}`, vals: meses.map(m => m.gastos), color: '1E5EFF' },
      { nombreRef: `${h1}!$C$${filaMesEnc}`, nombre: t('totalPagos'), catRef: `${h1}!$A$${f1}:$A$${f2}`, cats: nombres,
        valRef: `${h1}!$C$${f1}:$C$${f2}`, vals: meses.map(m => m.pagos), color: '10B981' }
    ]));
    anclas.push({ c1: 7, f1: 21, c2: 15, f2: 39 });
    graficas.push(graficaLinea(t('xlGrafSaldo'), {
      nombreRef: `${h1}!$D$${filaMesEnc}`, nombre: t('xlSaldoFinMes'), catRef: `${h1}!$A$${f1}:$A$${f2}`, cats: nombres,
      valRef: `${h1}!$D$${f1}:$D$${f2}`, vals: meses.map(m => m.saldo), color: '0A3FA8'
    }));
    anclas.push({ c1: 7, f1: 40, c2: 15, f2: 58 });
  }

  const hoja1 = s1.xml({
    columnas: [34, 16, 14, 26, 14, 10, 3],
    color: 'FF0A3FA8',
    conDibujo: graficas.length > 0
  });

  // ---------- Hoja 2: Movimientos ----------
  const s2 = nuevaHoja();
  s2.texto('A1', t('navMovimientos'), E.titulo);
  s2.unir('A1:F1');
  s2.altura(1, 34);
  s2.texto('A2', subtitulo, E.subtitulo);
  s2.unir('A2:F2');
  ['fecha', 'xlTipo', 'descripcion', 'categoria', 'monto', 'xlEstado'].forEach((k, i) => {
    s2.texto(`${'ABCDEF'[i]}4`, t(k), i === 4 ? E.encabezadoDer : E.encabezado);
  });
  s2.altura(4, 22);

  const movs = [...estado.movimientos].sort((a, b) => {
    if (a.fecha !== b.fecha) return a.fecha < b.fecha ? 1 : -1;
    return (b.creadoMs || 0) - (a.creadoMs || 0);
  });
  const txtGasto = t('gasto');
  const txtPago = t('pago');
  movs.forEach((m, i) => {
    const f = 5 + i;
    const esPago = m.tipo === 'pago';
    s2.numero(`A${f}`, fechaExcel(m.fecha), E.fecha);
    s2.texto(`B${f}`, esPago ? txtPago : txtGasto, E.texto);
    s2.texto(`C${f}`, m.descripcion || '', E.texto);
    s2.texto(`D${f}`, esPago ? '' : nombreCategoria(m.categoria), E.texto);
    s2.numero(`E${f}`, redondear(m.monto), esPago ? E.dineroVerde : E.dinero);
    s2.texto(`F${f}`, m.estado === 'pendiente' ? t('enProceso') : t('xlProcesado'), E.texto);
  });

  let filtro = null;
  if (movs.length) {
    const ultima = 4 + movs.length;
    filtro = `A4:F${ultima}`;
    const totG = movs.filter(m => m.tipo !== 'pago').reduce((s, m) => s + m.monto, 0);
    const totP = movs.filter(m => m.tipo === 'pago').reduce((s, m) => s + m.monto, 0);
    const f1 = ultima + 2;
    const rango = `$B$5:$B$${ultima}`;
    const montos = `$E$5:$E$${ultima}`;
    s2.texto(`D${f1}`, t('totalGastos'), E.textoNegrita);
    s2.formula(`E${f1}`, `SUMIF(${rango},"${txtGasto}",${montos})`, totG, E.dinero);
    s2.texto(`D${f1 + 1}`, t('totalPagos'), E.textoNegrita);
    s2.formula(`E${f1 + 1}`, `SUMIF(${rango},"${txtPago}",${montos})`, totP, E.dineroVerde);
    s2.texto(`D${f1 + 2}`, t('xlSaldoNeto'), E.totalTexto);
    s2.formula(`E${f1 + 2}`, `E${f1}-E${f1 + 1}`, totG - totP, E.totalDinero);
  } else {
    s2.texto('A5', t('sinMovs'), E.subtitulo);
  }

  const hoja2 = s2.xml({
    columnas: [16, 12, 40, 22, 16, 16],
    color: 'FF10B981',
    congelar: 5,
    filtro
  });

  // ---------- Partes del archivo ----------
  const archivos = [];
  const tipos = [
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
    '<Default Extension="xml" ContentType="application/xml"/>',
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>',
    '<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>',
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>',
    '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>'
  ];
  if (graficas.length) {
    tipos.push('<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>');
    graficas.forEach((_, i) => tipos.push(
      `<Override PartName="/xl/charts/chart${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`));
  }

  const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const rels = items => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    items.map(([id, tipo, destino]) => `<Relationship Id="${id}" Type="${tipo}" Target="${destino}"/>`).join('') +
    '</Relationships>';

  archivos.push({
    nombre: '[Content_Types].xml',
    texto: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' + tipos.join('') + '</Types>'
  });
  archivos.push({
    nombre: '_rels/.rels',
    texto: rels([
      ['rId1', `${REL}/officeDocument`, 'xl/workbook.xml'],
      ['rId2', 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', 'docProps/core.xml'],
      ['rId3', `${REL}/extended-properties`, 'docProps/app.xml']
    ])
  });
  const ahora = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  archivos.push({
    nombre: 'docProps/core.xml',
    texto: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" ' +
      'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" ' +
      'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
      `<dc:title>${xmlEsc(t('xlTitulo'))}</dc:title><dc:creator>${xmlEsc(t('appNombre'))}</dc:creator>` +
      `<dcterms:created xsi:type="dcterms:W3CDTF">${ahora}</dcterms:created>` +
      `<dcterms:modified xsi:type="dcterms:W3CDTF">${ahora}</dcterms:modified>` +
      '</cp:coreProperties>'
  });
  archivos.push({
    nombre: 'docProps/app.xml',
    texto: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">' +
      `<Application>${xmlEsc(t('appNombre'))}</Application></Properties>`
  });
  archivos.push({
    nombre: 'xl/workbook.xml',
    texto: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${REL}">` +
      '<bookViews><workbookView activeTab="0"/></bookViews><sheets>' +
      `<sheet name="${xmlEsc(nombreHoja1)}" sheetId="1" r:id="rId1"/>` +
      `<sheet name="${xmlEsc(nombreHoja2)}" sheetId="2" r:id="rId2"/>` +
      '</sheets>' +
      (filtro ? `<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="1" hidden="1">'${xmlEsc(nombreHoja2)}'!$A$4:$F$${4 + movs.length}</definedName></definedNames>` : '') +
      '<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'
  });
  archivos.push({
    nombre: 'xl/_rels/workbook.xml.rels',
    texto: rels([
      ['rId1', `${REL}/worksheet`, 'worksheets/sheet1.xml'],
      ['rId2', `${REL}/worksheet`, 'worksheets/sheet2.xml'],
      ['rId3', `${REL}/styles`, 'styles.xml']
    ])
  });
  archivos.push({ nombre: 'xl/styles.xml', texto: estilosXml() });
  archivos.push({ nombre: 'xl/worksheets/sheet1.xml', texto: hoja1 });
  archivos.push({ nombre: 'xl/worksheets/sheet2.xml', texto: hoja2 });

  if (graficas.length) {
    archivos.push({
      nombre: 'xl/worksheets/_rels/sheet1.xml.rels',
      texto: rels([['rId1', `${REL}/drawing`, '../drawings/drawing1.xml']])
    });
    archivos.push({ nombre: 'xl/drawings/drawing1.xml', texto: dibujoXml(anclas) });
    archivos.push({
      nombre: 'xl/drawings/_rels/drawing1.xml.rels',
      texto: rels(graficas.map((_, i) => [`rId${i + 1}`, `${REL}/chart`, `../charts/chart${i + 1}.xml`]))
    });
    graficas.forEach((g, i) => archivos.push({ nombre: `xl/charts/chart${i + 1}.xml`, texto: g }));
  }

  return crearZip(archivos);
}

// ===================== DESCARGAR =====================
async function exportarExcel() {
  const blob = construirExcel();
  const nombre = `${t('xlArchivo')}-${hoyISO()}.xlsx`;

  // En el teléfono: abre el menú de compartir (Guardar en Archivos, abrir en Excel, Google Sheets…)
  const esTelefono = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (esTelefono && navigator.canShare) {
    const archivo = new File([blob], nombre, { type: blob.type });
    if (navigator.canShare({ files: [archivo] })) {
      try {
        await navigator.share({ files: [archivo], title: t('xlTitulo') });
        return 'compartido';
      } catch (err) {
        if (err && err.name === 'AbortError') return 'cancelado';
        // si falla, se descarga normal
      }
    }
  }

  // En la computadora (o si no se puede compartir): descarga normal
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'descargado';
}