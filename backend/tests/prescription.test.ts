import { describe, expect, it } from 'vitest';
import { evaluatePrescription } from '../src/domain/prescriptionEngine.js';

describe('PrescriptionEngine — deterministic legal rules (CP-01, CP-04)', () => {
  const refDate = new Date('2026-12-20T00:00:00Z');

  it('CP-01: classifies credit card > 3 years without summons as PRESUNCION_PRESCRIPTO_TOTAL (Ley 25.065 Art. 47)', () => {
    const res = evaluatePrescription({
      creditorCategory: 'TARJETA_CREDITO_BANCARIA',
      contractualMoraDate: '2022-03-10',
      hasReceivedCourtSummons: false,
      referenceDate: refDate
    });
    expect(res.status).toBe('PRESUNCION_PRESCRIPTO_TOTAL');
    expect(res.severityColor).toBe('GREEN');
    expect(res.executiveActionPrescribed).toBe(true);
    expect(res.ordinaryActionPrescribed).toBe(true);
    expect(res.prescriptionLegalBasis.join(' ')).toContain('25.065');
  });

  it('classifies credit card between 1 and 3 years as EJECUTIVA_VENCIDA_ORDINARIA_VIGENTE', () => {
    const res = evaluatePrescription({
      creditorCategory: 'TARJETA_CREDITO_BANCARIA',
      contractualMoraDate: '2024-10-01',
      hasReceivedCourtSummons: false,
      referenceDate: refDate
    });
    expect(res.status).toBe('EJECUTIVA_VENCIDA_ORDINARIA_VIGENTE');
    expect(res.severityColor).toBe('YELLOW');
    expect(res.executiveActionPrescribed).toBe(true);
    expect(res.ordinaryActionPrescribed).toBe(false);
  });

  it('CP-04: detects Art. 2545 CCCN interruption when a partial payment occurred after mora', () => {
    const res = evaluatePrescription({
      creditorCategory: 'TARJETA_CREDITO_BANCARIA',
      contractualMoraDate: '2021-05-10',
      lastPaymentDate: '2026-11-01',
      hasReceivedCourtSummons: false,
      referenceDate: refDate
    });
    expect(res.status).toBe('INTERRUPCION_DETECTADA');
    expect(res.interruptionRiskDetected).toBe(true);
    expect(res.severityColor).toBe('YELLOW');
    expect(res.prescriptionLegalBasis.join(' ')).toContain('2545');
  });

  it('overrides prescription when a real court summons exists (JUICIO_EN_TRAMITE)', () => {
    const res = evaluatePrescription({
      creditorCategory: 'TARJETA_CREDITO_BANCARIA',
      contractualMoraDate: '2020-01-01',
      hasReceivedCourtSummons: true,
      referenceDate: refDate
    });
    expect(res.status).toBe('JUICIO_EN_TRAMITE');
    expect(res.severityColor).toBe('RED');
  });

  it('applies 2-year limit to public services (CCCN Art. 2562)', () => {
    const res = evaluatePrescription({
      creditorCategory: 'SERVICIO_PUBLICO',
      contractualMoraDate: '2024-01-15',
      hasReceivedCourtSummons: false,
      referenceDate: refDate
    });
    expect(res.status).toBe('PRESUNCION_PRESCRIPTO_TOTAL');
    expect(res.applicableYearsLimit).toBe(2);
  });

  it('applies 5-year limit to personal loans (CCCN Art. 2560)', () => {
    const res = evaluatePrescription({
      creditorCategory: 'PRESTAMO_PERSONAL',
      contractualMoraDate: '2023-06-01',
      hasReceivedCourtSummons: false,
      referenceDate: refDate
    });
    expect(res.status).toBe('DEUDA_VIGENTE');
    expect(res.applicableYearsLimit).toBe(5);
  });
});
