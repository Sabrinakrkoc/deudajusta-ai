import type { EvaluateRequestDto } from '../security/schemas.js';

export interface DemoCaseItem {
  id: string;
  title: string;
  expectedOutcome: string;
  expectedColor: 'GREEN' | 'YELLOW' | 'RED';
  locationLabel: string;
  postalCode: string;
  shortDescription: string;
  payload: EvaluateRequestDto;
  isSynthetic: true;
}

/**
 * 5 fictitious, anonymized demo cases across different regions of Argentina
 * so any user or evaluator can test every legal rule and UI state in 1 click.
 * ZERO real personal data (Entrega 2 Directive #3 — mocks sanitizados).
 */
export const SYNTHETIC_DEMO_CASES: readonly DemoCaseItem[] = [
  {
    id: 'demo-tarjeta-avellaneda',
    title: 'Tarjeta vieja + acoso en el trabajo',
    expectedOutcome: 'Presunta prescripción · Art. 8 bis',
    expectedColor: 'GREEN',
    locationLabel: 'Avellaneda, PBA',
    postalCode: '1870',
    shortDescription:
      'Tarjeta bancaria impaga desde 2021 sin juicio, con llamados al trabajo fuera de horario y amenaza de embargo falso (incluye PII ficticio para ver el enmascaramiento).',
    isSynthetic: true,
    payload: {
      creditorCategory: 'TARJETA_CREDITO_BANCARIA',
      contractualMoraDate: '2021-05-10',
      lastPaymentDate: null,
      claimedAmountArs: 480000,
      hasReceivedCourtSummons: false,
      acknowledgedDebtRecently: false,
      isHypervulnerable: false,
      harassmentEvents: [
        {
          channel: 'PHONE_WORKPLACE',
          messageSnippet:
            'Soy Juan Pérez, DNI 30.111.222, tel 011 4567-8901. Me llamaron al trabajo y dijeron que si no pago hoy embargan a mi suegra.',
          timestamp: '2026-12-19T22:45:00-03:00'
        },
        {
          channel: 'WHATSAPP',
          messageSnippet: 'Embargo inminente y último aviso antes de ir a tu empresa.',
          timestamp: '2026-12-19T22:45:00-03:00'
        }
      ],
      freeTextDescription:
        'Soy Juan Pérez, DNI 30.111.222, tel 011 4567-8901. Me llamaron al trabajo de noche y dijeron que si no pago hoy embargan a mi suegra.',
      postalCode: '1870'
    }
  },
  {
    id: 'demo-interrupcion-cordoba',
    title: 'Pago parcial que interrumpe prescripción',
    expectedOutcome: 'Alerta Art. 2545 CCCN',
    expectedColor: 'YELLOW',
    locationLabel: 'Córdoba Capital',
    postalCode: '5000',
    shortDescription:
      'Tarjeta impaga desde 2020, pero el usuario realizó un pago simbólico en noviembre de 2026. Dispara la alerta de interrupción y bloquea la carta de prescripción.',
    isSynthetic: true,
    payload: {
      creditorCategory: 'TARJETA_CREDITO_BANCARIA',
      contractualMoraDate: '2020-08-15',
      lastPaymentDate: '2026-11-01',
      claimedAmountArs: 320000,
      hasReceivedCourtSummons: false,
      acknowledgedDebtRecently: true,
      isHypervulnerable: false,
      harassmentEvents: [
        {
          channel: 'WHATSAPP',
          messageSnippet: 'El estudio dice que si no hago otro pago hoy me van a escrachar en redes sociales.'
        }
      ],
      freeTextDescription:
        'La deuda era de 2020, pero la semana pasada pagué $5.000 para que me dejen de llamar. Ahora me siguen presionando.',
      postalCode: '5000'
    }
  },
  {
    id: 'demo-stop-debit-caba',
    title: 'Débito indebido en jubilación (Stop Debit)',
    expectedOutcome: 'Nota BCRA "A" 6909',
    expectedColor: 'YELLOW',
    locationLabel: 'CABA (Palermo)',
    postalCode: '1425',
    shortDescription:
      'Persona hipervulnerable (jubilada) que sufre descuentos automáticos no autorizados de una mutual/préstamo sobre su cuenta de haberes.',
    isSynthetic: true,
    payload: {
      creditorCategory: 'PRESTAMO_PERSONAL',
      contractualMoraDate: '2025-10-01',
      lastPaymentDate: null,
      claimedAmountArs: 95000,
      hasReceivedCourtSummons: false,
      acknowledgedDebtRecently: false,
      isHypervulnerable: true,
      harassmentEvents: [
        {
          channel: 'BANK_DEBIT',
          messageSnippet: 'Descuento no reconocido en mi jubilación por una mutual mediante débito automático.'
        }
      ],
      freeTextDescription:
        'Soy jubilada y me descuentan dinero del sueldo todos los meses por un crédito que no reconozco. Quiero hacer stop debit y pedir reintegro.',
      postalCode: '1425'
    }
  },
  {
    id: 'demo-cedula-rosario',
    title: 'Cédula judicial real (pagaré fintech)',
    expectedOutcome: 'Urgente · Derivación letrada',
    expectedColor: 'RED',
    locationLabel: 'Rosario, Santa Fe',
    postalCode: '2000',
    shortDescription:
      'Microcrédito fintech con notificación judicial real con sello de juzgado. El sistema bloquea borradores automáticos y deriva de urgencia a Defensoría gratuita.',
    isSynthetic: true,
    payload: {
      creditorCategory: 'PAGARE_CONSUMO',
      contractualMoraDate: '2024-02-20',
      lastPaymentDate: null,
      claimedAmountArs: 740000,
      hasReceivedCourtSummons: true,
      acknowledgedDebtRecently: false,
      isHypervulnerable: false,
      harassmentEvents: [
        {
          channel: 'FAKE_NOTICE',
          messageSnippet: 'Me llegó una cédula judicial de un juzgado civil y comercial por un pagaré de consumo.'
        }
      ],
      freeTextDescription:
        'Recibí una cédula judicial con número de expediente y sello oficial de un juzgado de Rosario por un microcrédito con intereses altísimos.',
      postalCode: '2000'
    }
  },
  {
    id: 'demo-servicio-laplata',
    title: 'Servicio público antiguo (> 2 años)',
    expectedOutcome: 'Presunta prescripción (2 años)',
    expectedColor: 'GREEN',
    locationLabel: 'La Plata, PBA',
    postalCode: '1900',
    shortDescription:
      'Deuda de servicio de internet/telefonía de 2023 reclamada por estudio externo en 2026 sin juicio. Aplica plazo especial de 2 años (CCCN Art. 2562 inc. c).',
    isSynthetic: true,
    payload: {
      creditorCategory: 'SERVICIO_PUBLICO',
      contractualMoraDate: '2023-04-12',
      lastPaymentDate: null,
      claimedAmountArs: 118000,
      hasReceivedCourtSummons: false,
      acknowledgedDebtRecently: false,
      isHypervulnerable: false,
      harassmentEvents: [
        {
          channel: 'SMS_EMAIL',
          messageSnippet: 'Compramos tu deuda de cartera cedida y tenés 24 hs para cancelar sin detalle.'
        }
      ],
      freeTextDescription:
        'Me reclama un estudio externo una factura vieja de internet de abril de 2023 sin mostrar liquidación ni cesión de la empresa original.',
      postalCode: '1900'
    }
  }
];
