import PDFDocument from 'pdfkit';
import type { CompileDocumentRequestDto } from '../security/schemas.js';

function sanitizeLine(value: string | undefined, fallback = ''): string {
  return (value ?? fallback).replace(/[\r\n\t]+/g, ' ').trim();
}

/**
 * Generates an official draft PDF document strictly in memory (zero disk persistence of PII).
 * 100% deterministic template — never passes personal data through any LLM.
 */
export async function generateLegalDraftPdf(dto: CompileDocumentRequestDto): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 56,
      info: {
        Title: `DeudaJusta AI - Borrador ${dto.templateType}`,
        Author: 'DeudaJusta AI (Plantilla Determinista)',
        Subject: 'Borrador orientativo sujeto a revisión humana'
      }
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const todayArg = new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'America/Argentina/Buenos_Aires'
    }).format(new Date());

    const senderName = sanitizeLine(dto.senderFullName, '[TU NOMBRE Y APELLIDO]');
    const senderDni = sanitizeLine(dto.senderDni, '[TU DNI]');
    const senderAddr = sanitizeLine(dto.senderAddress, '[TU DOMICILIO]');
    const creditorName = sanitizeLine(dto.creditorName, '[RAZÓN SOCIAL DEL ACREEDOR / ESTUDIO]');
    const creditorAddr = sanitizeLine(dto.creditorAddress, '[DOMICILIO LEGAL DEL DESTINATARIO]');
    const accountRef = sanitizeLine(dto.accountReference, '[N° DE CUENTA / OPERACIÓN]');

    // Header
    doc
      .fontSize(9)
      .fillColor('#1e3a8a')
      .text('DEUDAJUSTA AI · BORRADOR ORIENTATIVO DE DEFENSA DEL CONSUMIDOR', { align: 'left' });
    doc
      .fontSize(8)
      .fillColor('#b91c1c')
      .text(
        'AVISO IMPORTANTE: Este documento es un BORRADOR TIPO generado de forma determinista. Revíselo cuidadosamente antes de presentarlo o consultelo con una Defensoría del Pueblo o abogado matriculado.',
        { align: 'left' }
      );
    doc.moveDown(0.5);
    doc.moveTo(56, doc.y).lineTo(539, doc.y).strokeColor('#cbd5e1').lineWidth(1).stroke();
    doc.moveDown(1);

    // Date & Parties
    doc.fontSize(10).fillColor('#0f172a').text(`Lugar y fecha: __________________, ${todayArg}`, { align: 'right' });
    doc.moveDown(0.8);

    const titleMap: Record<CompileDocumentRequestDto['templateType'], string> = {
      CARTA_DOCUMENTO_PRESCRIPCION_Y_CESE:
        'BORRADOR DE CARTA DOCUMENTO — INTIMACIÓN AL CESE DE COBRANZA, EXHIBICIÓN DE TÍTULO Y RESERVA DE PRESCRIPCIÓN',
      NOTA_STOP_DEBIT_BCRA_6909:
        'NOTA FORMAL DE "STOP DEBIT" Y SOLICITUD DE REINTEGRO (COM. BCRA "A" 6909)',
      RECLAMO_TRATO_DIGNO_ART8BIS:
        'RECLAMO / INTIMACIÓN POR VIOLACIÓN AL DEBER DE TRATO DIGNO (ART. 8 BIS LEY 24.240)'
    };

    doc.fontSize(12).fillColor('#0f172a').font('Helvetica-Bold').text(titleMap[dto.templateType], {
      align: 'center'
    });
    doc.moveDown(1);
    doc.font('Helvetica').fontSize(10);

    doc.text(`REMITENTE: ${senderName} — DNI: ${senderDni}`);
    doc.text(`DOMICILIO: ${senderAddr}`);
    doc.moveDown(0.4);
    doc.text(`DESTINATARIO: ${creditorName}`);
    doc.text(`DOMICILIO: ${creditorAddr}`);
    doc.text(`REFERENCIA / OPERACIÓN: ${accountRef}`);
    doc.moveDown(1);

    if (dto.templateType === 'CARTA_DOCUMENTO_PRESCRIPCION_Y_CESE') {
      doc.text('De mi mayor consideración:', { align: 'justify' });
      doc.moveDown(0.6);
      doc.text(
        `Por medio de la presente, en mi carácter de consumidor y sin que esta comunicación implique reconocimiento alguno de deuda ni interrupción de plazos legales (Art. 2545 CCCN), rechazo categóricamente los reclamos extrajudiciales intimidatorios efectuados en relación con la supuesta obligación identificada bajo referencia ${accountRef}.`,
        { align: 'justify' }
      );
      doc.moveDown(0.6);
      doc.text(
        `PRIMERO (EXHIBICIÓN Y CESIÓN): En virtud de las Comunicaciones BCRA "A" 7097 y "A" 7748 y del deber de información (Art. 4 Ley 24.240), intimo a Ud. en el plazo perentorio de diez (10) días hábiles a exhibir el instrumento contractual original, el contrato de cesión de cartera debidamente notificado y la liquidación discriminada de capital, intereses compensatorios, punitorios y gastos.`,
        { align: 'justify' }
      );
      doc.moveDown(0.6);
      doc.text(
        `SEGUNDO (PRESUNTA PRESCRIPCIÓN): De conformidad con las constancias invocadas${dto.contractualMoraDate ? ` (mora declarada desde ${dto.contractualMoraDate})` : ''}, dejo expresa reserva de oponer la excepción de prescripción liberatoria prevista por el ordenamiento vigente (${dto.prescriptionBasis.length ? dto.prescriptionBasis.join('; ') : 'Ley 25.065 Art. 47 / CCCN Arts. 2560 y 2562'}).`,
        { align: 'justify' }
      );
      doc.moveDown(0.6);
      doc.text(
        'TERCERO (CESE INMEDIATO DE HOSTIGAMIENTO): Intimo al cese inmediato de todo llamado fuera de días y horarios hábiles, comunicaciones a mi lugar de empleo, contacto con familiares/terceros y cualquier notificación con apariencia de mandato judicial, bajo apercibimiento de formular denuncia ante Defensa del Consumidor y el BCRA por infracción al Art. 8 bis de la Ley 24.240, reclamando daño directo (Art. 40 bis) y daño punitivo (Art. 52 bis).',
        { align: 'justify' }
      );
      doc.moveDown(0.6);
      doc.text('QUEDA USTED DEBIDAMENTE NOTIFICADO. RESERVO DERECHOS.', { align: 'left' });
    } else if (dto.templateType === 'NOTA_STOP_DEBIT_BCRA_6909') {
      doc.text('Al Gerente / Área de Protección de Usuarios Financieros:', { align: 'justify' });
      doc.moveDown(0.6);
      doc.text(
        `Por medio de la presente, en mi carácter de titular de la cuenta bancaria/haberes referenciada (${accountRef}), y en ejercicio de los derechos conferidos por la Comunicación BCRA "A" 6909 y la Ley 24.240 de Defensa del Consumidor, ordeno la inmediata suspensión ("STOP DEBIT") de todos los débitos automáticos y/o directos vinculados a ${creditorName}.`,
        { align: 'justify' }
      );
      doc.moveDown(0.6);
      doc.text(
        `Asimismo, desconozco los débitos indebidos o no consentidos realizados${dto.claimedAmountArs ? ` por la suma aproximada de ARS $${dto.claimedAmountArs.toFixed(2)}` : ''}, solicitando su formal reversión y reintegro en cuenta dentro del plazo máximo de treinta (30) días corridos conforme normativa del Banco Central de la República Argentina.`,
        { align: 'justify' }
      );
      doc.moveDown(0.6);
      doc.text(
        'Solicito constancia escrita y número de reclamo de la presente presentación. En caso de negativa o silencio, me reservo el derecho de elevar la denuncia ante el Portal de Protección de Usuarios Financieros del BCRA y Defensa del Consumidor.',
        { align: 'justify' }
      );
    } else {
      doc.text('De mi mayor consideración:', { align: 'justify' });
      doc.moveDown(0.6);
      doc.text(
        `Formulo formal reclamo e intimación contra ${creditorName} por conductas contrarias al deber de trato digno y equitativo garantizado por el Art. 8 bis de la Ley N° 24.240, el Art. 1094 del Código Civil y Comercial de la Nación y las Comunicaciones BCRA "A" 7097 y "A" 7748.`,
        { align: 'justify' }
      );
      doc.moveDown(0.6);
      if (dto.violatedStatutes.length > 0) {
        doc.text(`Normas presuntamente vulneradas: ${dto.violatedStatutes.join(' | ')}.`, { align: 'justify' });
        doc.moveDown(0.5);
      }
      if (dto.summaryFacts) {
        doc.text(`Hechos resumidos (para revisión del usuario): ${sanitizeLine(dto.summaryFacts)}`, {
          align: 'justify'
        });
        doc.moveDown(0.5);
      }
      doc.text(
        'Intimo a cesar inmediatamente toda conducta intimidatoria, contacto con terceros o comunicaciones fuera de días y horarios hábiles, y a remitir en el plazo de cinco (5) días hábiles el detalle completo de la deuda invocada y respaldo documental de su exigibilidad.',
        { align: 'justify' }
      );
    }

    doc.moveDown(1.8);
    doc.text('_________________________________________', { align: 'center' });
    doc.text(`Firma: ${senderName} — DNI: ${senderDni}`, { align: 'center' });

    doc.moveDown(1.6);
    doc.moveTo(56, doc.y).lineTo(539, doc.y).strokeColor('#cbd5e1').lineWidth(0.5).stroke();
    doc.moveDown(0.5);
    doc
      .fontSize(8)
      .fillColor('#475569')
      .text(
        'Pasos sugeridos: (1) Revisá y completá los campos entre corchetes. (2) Para Carta Documento, presentate en una sucursal de Correo Argentino con tu DNI y conservá el comprobante. (3) Para reclamo gratuito online: Ventanilla Única Federal (0800-666-1518) o BCRA Usuarios Financieros. (4) Este archivo fue generado en memoria RAM y NO quedó guardado en el servidor (Ley 25.326).',
        { align: 'justify' }
      );

    doc.end();
  });
}
