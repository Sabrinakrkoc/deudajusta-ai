export const openApiSpec = {
  openapi: '3.1.0',
  info: {
    title: 'DeudaJusta AI API',
    version: '1.0.0',
    description:
      'API cívica de orientación legal gratuita sobre deudas y defensa del consumidor en Argentina. ' +
      'Lógica de prescripción 100% determinista (Ley 25.065, CCCN Arts. 2545/2560/2562) + RAG cerrado SHA-256 + sanitización PII (Ley 25.326). ' +
      'No sustituye patrocinio letrado matriculado.',
    license: {
      name: 'MIT'
    }
  },
  servers: [
    { url: '/', description: 'Servidor actual' }
  ],
  tags: [
    { name: 'Observabilidad', description: 'Estado de servicio y telemetría agregada sin PII' },
    { name: 'Diagnóstico Legal', description: 'Auditoría determinista + multiagente con fallback' },
    { name: 'Documentos', description: 'Compilación determinista de borradores PDF en memoria RAM' },
    { name: 'Recursos Públicos', description: 'Corpus normativo SHA-256 y derivaciones gratuitas' }
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Observabilidad'],
        summary: 'Health check del servicio y dependencias',
        responses: {
          '200': { description: 'Servicio operativo' }
        }
      }
    },
    '/api/v1/metrics': {
      get: {
        tags: ['Observabilidad'],
        summary: 'Telemetría operativa agregada (cero datos personales)',
        responses: {
          '200': { description: 'Métricas agregadas de latencia, tokens, fallbacks y presupuesto diario' }
        }
      }
    },
    '/api/v1/diagnosis/evaluate': {
      post: {
        tags: ['Diagnóstico Legal'],
        summary: 'Auditar prescripción, acoso (Art. 8 bis) y generar plan de acción',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['creditorCategory', 'contractualMoraDate', 'hasReceivedCourtSummons'],
                properties: {
                  creditorCategory: {
                    type: 'string',
                    enum: [
                      'TARJETA_CREDITO_BANCARIA',
                      'PRESTAMO_PERSONAL',
                      'FINTECH_MICROCREDITO',
                      'SERVICIO_PUBLICO',
                      'EXPENSAS',
                      'PAGARE_CONSUMO',
                      'DESCONOCIDO'
                    ]
                  },
                  contractualMoraDate: { type: 'string', example: '2021-05-10' },
                  lastPaymentDate: { type: 'string', nullable: true, example: '2021-05-10' },
                  claimedAmountArs: { type: 'number', example: 450000 },
                  hasReceivedCourtSummons: { type: 'boolean', example: false },
                  acknowledgedDebtRecently: { type: 'boolean', example: false },
                  isHypervulnerable: { type: 'boolean', example: false },
                  harassmentEvents: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        channel: {
                          type: 'string',
                          enum: ['WHATSAPP', 'PHONE_WORKPLACE', 'THIRD_PARTY', 'SMS_EMAIL', 'BANK_DEBIT', 'FAKE_NOTICE']
                        },
                        messageSnippet: { type: 'string' },
                        timestamp: { type: 'string', example: '2026-12-19T22:45:00-03:00' }
                      }
                    }
                  },
                  freeTextDescription: {
                    type: 'string',
                    example: 'Me llaman de noche y amenazan con embargar a mi familia.'
                  },
                  postalCode: { type: 'string', example: '1870' }
                }
              }
            }
          }
        },
        responses: {
          '200': { description: 'Diagnóstico completado con citas normativas verificadas' },
          '400': { description: 'Error de validación Zod en el payload' },
          '429': { description: 'Rate limit excedido (OWASP API4)' }
        }
      }
    },
    '/api/v1/documents/compile': {
      post: {
        tags: ['Documentos'],
        summary: 'Generar borrador PDF en memoria RAM (sin almacenamiento en disco)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['templateType', 'humanReviewed'],
                properties: {
                  humanReviewed: { type: 'boolean', enum: [true], example: true },
                  templateType: {
                    type: 'string',
                    enum: [
                      'CARTA_DOCUMENTO_PRESCRIPCION_Y_CESE',
                      'NOTA_STOP_DEBIT_BCRA_6909',
                      'RECLAMO_TRATO_DIGNO_ART8BIS'
                    ]
                  },
                  senderFullName: { type: 'string' },
                  senderDni: { type: 'string' },
                  senderAddress: { type: 'string' },
                  creditorName: { type: 'string' },
                  accountReference: { type: 'string' }
                }
              }
            }
          }
        },
        responses: {
          '200': { description: 'Archivo PDF descargable (application/pdf)' },
          '400': { description: 'Datos inválidos' }
        }
      }
    },
    '/api/v1/referrals': {
      get: {
        tags: ['Recursos Públicos'],
        summary: 'Consultar Defensorías del Pueblo y CAJ gratuitos por código postal',
        parameters: [
          {
            name: 'postalCode',
            in: 'query',
            schema: { type: 'string' },
            example: '1870'
          }
        ],
        responses: {
          '200': { description: 'Lista de organismos oficiales gratuitos' }
        }
      }
    },
    '/api/v1/demo-cases': {
      get: {
        tags: ['Recursos Públicos'],
        summary: 'Listar 5 casos de prueba sintéticos (distintas deudas y provincias)',
        responses: {
          '200': { description: 'Lista de casos ficticios listos para probar sin PII real' }
        }
      }
    },
    '/api/v1/corpus': {
      get: {
        tags: ['Recursos Públicos'],
        summary: 'Listar corpus normativo cerrado con hashes de integridad SHA-256',
        responses: {
          '200': { description: 'Fragmentos normativos verificados' }
        }
      }
    }
  }
};
