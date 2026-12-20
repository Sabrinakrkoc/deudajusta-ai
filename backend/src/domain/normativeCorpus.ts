import crypto from 'node:crypto';

export interface NormativeChunk {
  chunkCode: string;
  cuerpoLegal: string;
  articulo: string;
  titulo: string;
  contenidoTexto: string;
  fuenteOficialUrl: string;
  keywords: string[];
  vigente: boolean;
  hashSha256: string;
}

type RawNormativeChunk = Omit<NormativeChunk, 'hashSha256'>;

function computeSha256(chunk: RawNormativeChunk): string {
  const canonical = `${chunk.chunkCode}|${chunk.cuerpoLegal}|${chunk.articulo}|${chunk.contenidoTexto}|${chunk.fuenteOficialUrl}`;
  return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
}

const RAW_CORPUS: RawNormativeChunk[] = [
  {
    chunkCode: 'LEY_25065_ART_47',
    cuerpoLegal: 'Ley N° 25.065 de Tarjetas de Crédito',
    articulo: 'Art. 47 inc. a y b',
    titulo: 'Prescripción de acciones por saldo de tarjeta de crédito',
    contenidoTexto:
      'Las acciones derivadas de la Ley de Tarjetas de Crédito prescriben: (a) al año (1 año) la acción ejecutiva, y (b) a los tres años (3 años) las acciones ordinarias. Si transcurrieron más de 3 años desde la mora exigible sin demanda judicial válidamente notificada ni causal de interrupción, la acción se presume prescripta.',
    fuenteOficialUrl: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/55000-59999/55556/texact.htm',
    keywords: ['tarjeta', 'credito', 'prescripcion', 'ejecutiva', 'ordinaria', '1 ano', '3 anos', 'resumen', 'saldo'],
    vigente: true
  },
  {
    chunkCode: 'CCCN_ART_2560',
    cuerpoLegal: 'Código Civil y Comercial de la Nación (CCCN)',
    articulo: 'Art. 2560',
    titulo: 'Plazo genérico de prescripción (5 años)',
    contenidoTexto:
      'El plazo de la prescripción es de cinco años (5 años), excepto que esté previsto uno diferente en la legislación local o especial. Aplica de manera general a préstamos personales, mutuos bancarios y créditos de consumo fintech sin plazo especial más corto.',
    fuenteOficialUrl: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/235000-239999/235975/texact.htm',
    keywords: ['prestamo', 'personal', 'fintech', 'mutuo', 'microcredito', '5 anos', 'generico', 'prescripcion'],
    vigente: true
  },
  {
    chunkCode: 'CCCN_ART_2562',
    cuerpoLegal: 'Código Civil y Comercial de la Nación (CCCN)',
    articulo: 'Art. 2562 inc. c',
    titulo: 'Plazo de prescripción de dos años (servicios y expensas)',
    contenidoTexto:
      'Prescriben a los dos años (2 años) el reclamo de todo lo que se devenga por años o plazos periódicos más cortos, excepto que se trate del reintegro de un capital en cuotas. Aplica típicamente a servicios públicos periódicos, telecomunicaciones y expensas comunes.',
    fuenteOficialUrl: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/235000-239999/235975/texact.htm',
    keywords: ['servicio', 'publico', 'expensas', 'luz', 'gas', 'agua', 'telefono', 'internet', '2 anos', 'periodico'],
    vigente: true
  },
  {
    chunkCode: 'CCCN_ART_2545',
    cuerpoLegal: 'Código Civil y Comercial de la Nación (CCCN)',
    articulo: 'Art. 2545',
    titulo: 'Interrupción de la prescripción por reconocimiento',
    contenidoTexto:
      'El curso de la prescripción se interrumpe por el reconocimiento que el deudor hace del derecho de aquel contra quien prescribe. Realizar un pago parcial simbólico, firmar un convenio o prometer por escrito el pago de una deuda antigua interrumpe la prescripción y reinicia el plazo desde cero.',
    fuenteOficialUrl: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/235000-239999/235975/texact.htm',
    keywords: ['interrupcion', 'reconocimiento', 'pago parcial', 'cuota', 'promesa', 'refinanciar', 'trampa', 'reinicio'],
    vigente: true
  },
  {
    chunkCode: 'LEY_24240_ART_8BIS',
    cuerpoLegal: 'Ley N° 24.240 de Defensa del Consumidor',
    articulo: 'Art. 8 bis',
    titulo: 'Trato digno y prácticas abusivas en cobranza',
    contenidoTexto:
      'Los proveedores deben garantizar condiciones de atención y trato digno y equitativo a los consumidores y usuarios. Deberán abstenerse de desplegar conductas que coloquen a los consumidores en situaciones vergonzantes, vejatorias o intimidatorias. En reclamos extrajudiciales de deudas, deben abstenerse de utilizar cualquier medio que otorgue la apariencia de reclamo judicial.',
    fuenteOficialUrl: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/0-4999/638/texact.htm',
    keywords: ['acoso', 'trato digno', 'embargo', 'falso', 'amenaza', 'vergonzante', 'trabajo', 'empleador', 'vecino', 'familia', 'cobranza'],
    vigente: true
  },
  {
    chunkCode: 'LEY_24240_ART_36',
    cuerpoLegal: 'Ley N° 24.240 de Defensa del Consumidor',
    articulo: 'Art. 36',
    titulo: 'Requisitos obligatorios en operaciones de crédito para consumo (pagaré de consumo)',
    contenidoTexto:
      'En las operaciones financieras para consumo y de crédito para el consumo debe consignarse de modo claro bajo pena de nulidad: descripción del bien o servicio, precio, tasa efectiva anual, costo financiero total y detalle de cuotas. Los pagarés desvinculados de la relación de consumo infringen este deber informativo.',
    fuenteOficialUrl: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/0-4999/638/texact.htm',
    keywords: ['pagare', 'consumo', 'cft', 'tasa', 'usura', 'interes', 'credito', 'nulidad', 'blanco'],
    vigente: true
  },
  {
    chunkCode: 'LEY_24240_ART_40BIS',
    cuerpoLegal: 'Ley N° 24.240 de Defensa del Consumidor',
    articulo: 'Art. 40 bis y Art. 52 bis',
    titulo: 'Daño directo y daño punitivo',
    contenidoTexto:
      'El incumplimiento de obligaciones legales o contractuales frente al consumidor habilita la aplicación de sanciones por daño directo en sede administrativa y daño punitivo (multa civil) en sede judicial ante conductas graves como el hostigamiento sistemático de cobranza.',
    fuenteOficialUrl: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/0-4999/638/texact.htm',
    keywords: ['dano', 'directo', 'punitivo', 'multa', 'sancion', 'defensa', 'consumidor', 'coprec'],
    vigente: true
  },
  {
    chunkCode: 'BCRA_COM_A_7097',
    cuerpoLegal: 'Comunicación BCRA "A" 7097 / "A" 7748',
    articulo: 'Protección de Usuarios de Servicios Financieros',
    titulo: 'Límites a cobranzas bancarias y fintech y notificación de cesión',
    contenidoTexto:
      'Las entidades financieras y proveedores no financieros de crédito deben informar de forma clara y fehaciente la composición de la deuda y toda cesión o encomienda a estudios externos. Quedan vedadas las comunicaciones en días/horarios inhábiles, el contacto con terceros ajenos a la deuda y cualquier apariencia de notificación judicial.',
    fuenteOficialUrl: 'https://www.bcra.gob.ar/BCRAyVos/Usuarios_Financieros.asp',
    keywords: ['bcra', 'fintech', 'horario', 'inhabil', 'noche', 'domingo', 'sabado', 'estudio', 'cesion', 'cartera', 'liquidacion'],
    vigente: true
  },
  {
    chunkCode: 'BCRA_COM_A_6909',
    cuerpoLegal: 'Comunicación BCRA "A" 6909',
    articulo: 'Stop Debit y Débito Directo',
    titulo: 'Suspensión de débitos automáticos y reintegro dentro de 30 días',
    contenidoTexto:
      'Los usuarios financieros tienen derecho a ordenar la suspensión (Stop Debit) de débitos automáticos o directos en sus cuentas bancarias y a solicitar el reintegro de débitos no autorizados o indebidos dentro de los 30 días corridos desde la fecha del débito.',
    fuenteOficialUrl: 'https://www.bcra.gob.ar/BCRAyVos/Usuarios_Financieros.asp',
    keywords: ['stop debit', 'debito', 'automatico', 'sueldo', 'jubilacion', 'haberes', 'banco', 'reintegro', 'descuento', 'mutual'],
    vigente: true
  },
  {
    chunkCode: 'LEY_25326_ART_26',
    cuerpoLegal: 'Ley N° 25.326 de Protección de Datos Personales',
    articulo: 'Art. 26 inc. 4',
    titulo: 'Caducidad de antecedentes crediticios (Derecho al olvido financiero)',
    contenidoTexto:
      'Solo se podrán archivar, registrar o ceder datos personales significativos para evaluar la solvencia económico-financiera por un máximo de 5 años desde el hecho. Si el deudor cancela o extingue la obligación, dicho plazo se reduce a 2 años.',
    fuenteOficialUrl: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/60000-64999/64790/texact.htm',
    keywords: ['veraz', 'nosis', 'bcra', 'central', 'deudores', 'datos', 'olvido', 'caducidad', '5 anos', '2 anos', 'habeas data', 'informe'],
    vigente: true
  },
  {
    chunkCode: 'CCCN_ART_1094',
    cuerpoLegal: 'Código Civil y Comercial de la Nación (CCCN)',
    articulo: 'Art. 1094 / Res. SCI 139/2020',
    titulo: 'Interpretación más favorable y tutela de hipervulnerables',
    contenidoTexto:
      'Las normas que regulan las relaciones de consumo deben ser aplicadas e interpretadas conforme con el principio de protección del consumidor. Las personas en situación de hipervulnerabilidad (adultos mayores, discapacidad, vulnerabilidad socioeconómica grave) cuentan con tutela reforzada.',
    fuenteOficialUrl: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/235000-239999/235975/texact.htm',
    keywords: ['hipervulnerable', 'jubilado', 'adulto mayor', 'auh', 'discapacidad', 'proteccion', 'tutela', 'consumidor'],
    vigente: true
  }
];

export const NORMATIVE_CORPUS: readonly NormativeChunk[] = RAW_CORPUS.map((chunk) => ({
  ...chunk,
  hashSha256: computeSha256(chunk)
}));

/** Verifies integrity of every chunk against its computed SHA-256 hash. */
export function verifyChunkIntegrity(chunk: NormativeChunk): boolean {
  const { hashSha256, ...raw } = chunk;
  return computeSha256(raw) === hashSha256;
}
