export interface LegalAidEntity {
  id: string;
  name: string;
  jurisdiction: string;
  postalPrefixes: string[];
  address: string;
  phone: string;
  hours: string;
  website: string;
  services: string[];
  cost: 'GRATUITO';
}

const OFFICIAL_REFERRALS: readonly LegalAidEntity[] = [
  {
    id: 'defensoria-nacion',
    name: 'Defensoría del Pueblo de la Nación',
    jurisdiction: 'Nacional (Cobertura Federal)',
    postalPrefixes: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
    address: 'Suipacha 365, CABA (Atención presencial y virtual federal)',
    phone: '0810-333-3762',
    hours: 'Lunes a viernes de 09:00 a 16:00 hs',
    website: 'https://www.dpn.gob.ar/',
    services: ['Derechos del consumidor', 'Bancos y servicios financieros', 'Orientación gratuita'],
    cost: 'GRATUITO'
  },
  {
    id: 'caj-nacional',
    name: 'Centros de Acceso a la Justicia (CAJ) — Ministerio de Justicia',
    jurisdiction: 'Nacional (Más de 100 oficinas en todo el país)',
    postalPrefixes: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
    address: 'Red federal — consultar sede más cercana por provincia',
    phone: '0800-222-3425',
    hours: 'Lunes a viernes de 09:00 a 16:00 hs',
    website: 'https://www.argentina.gob.ar/justicia/afianzar/caj',
    services: ['Asesoramiento legal primario', 'Derivación a patrocinio', 'Personas hipervulnerables'],
    cost: 'GRATUITO'
  },
  {
    id: 'defensa-consumidor-nacional',
    name: 'Ventanilla Única Federal de Defensa del Consumidor (COPREC / SNAC)',
    jurisdiction: 'Nacional',
    postalPrefixes: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
    address: 'Trámite 100% digital gratuito',
    phone: '0800-666-1518',
    hours: 'Disponible 24/7 online',
    website: 'https://www.argentina.gob.ar/produccion/defensadelconsumidor/formulario',
    services: ['Reclamo por trato digno (Art. 8 bis)', 'Reclamos bancarios y tarjetas'],
    cost: 'GRATUITO'
  },
  {
    id: 'uba-derecho',
    name: 'Consultorio y Patrocinio Jurídico Gratuito — UBA Derecho',
    jurisdiction: 'CABA',
    postalPrefixes: ['10', '11', '12', '14'],
    address: 'Talcahuano 550 (Palacio de Tribunales, Piso 8), CABA',
    phone: '(011) 4371-3348',
    hours: 'Lunes a viernes de 08:30 a 18:00 hs (confirmar turno)',
    website: 'https://www.derecho.uba.ar/institucional/practica-profesional/',
    services: ['Patrocinio letrado gratuito en sede civil y comercial', 'Defensa de consumidores'],
    cost: 'GRATUITO'
  },
  {
    id: 'defensoria-caba',
    name: 'Defensoría del Pueblo de la Ciudad Autónoma de Buenos Aires',
    jurisdiction: 'CABA',
    postalPrefixes: ['10', '11', '12', '14'],
    address: 'Av. Belgrano 673, CABA',
    phone: '0800-999-3722',
    hours: 'Lunes a viernes de 09:00 a 16:00 hs',
    website: 'https://defensoria.org.ar/',
    services: ['Reclamos por servicios públicos', 'Usuarios financieros', 'Mediación gratuita'],
    cost: 'GRATUITO'
  },
  {
    id: 'defensoria-avellaneda-gba',
    name: 'Defensoría del Pueblo de Avellaneda / Consultorio Jurídico UNDAV',
    jurisdiction: 'GBA Sur (Avellaneda / Zona Sur)',
    postalPrefixes: ['187', '186', '188'],
    address: 'Av. Mitre 366 / Sede UNDAV, Avellaneda, Pcia. de Buenos Aires',
    phone: '0800-222-5262 (Defensoría PBA)',
    hours: 'Lunes a viernes de 09:00 a 15:00 hs',
    website: 'https://www.defensorba.org.ar/',
    services: ['Orientación gratuita en deudas', 'Defensa del consumidor bonaerense'],
    cost: 'GRATUITO'
  },
  {
    id: 'defensoria-pba-unlp',
    name: 'Defensoría del Pueblo PBA / Clínica Jurídica UNLP',
    jurisdiction: 'La Plata y Provincia de Buenos Aires',
    postalPrefixes: ['19', '16', '17', '18'],
    address: 'Calle 50 N° 687, La Plata, Pcia. de Buenos Aires',
    phone: '0800-222-5262',
    hours: 'Lunes a viernes de 08:00 a 17:00 hs',
    website: 'https://www.defensorba.org.ar/',
    services: ['Atención a deudores y jubilados', 'Servicios públicos y tarjetas'],
    cost: 'GRATUITO'
  },
  {
    id: 'defensoria-cordoba',
    name: 'Defensoría del Pueblo de la Provincia de Córdoba',
    jurisdiction: 'Córdoba',
    postalPrefixes: ['50', '51', '52', '58', '59'],
    address: 'Deán Funes 352, Córdoba Capital',
    phone: '0800-777-0337',
    hours: 'Lunes a viernes de 08:00 a 18:00 hs',
    website: 'https://www.defensorcordoba.org.ar/',
    services: ['Asesoría gratuita al consumidor', 'Mediación comunitaria'],
    cost: 'GRATUITO'
  },
  {
    id: 'defensoria-santafe',
    name: 'Defensoría del Pueblo de Santa Fe (Sedes Rosario y Santa Fe)',
    jurisdiction: 'Santa Fe / Rosario',
    postalPrefixes: ['20', '21', '22', '30'],
    address: 'Pasaje Álvarez 1516 (Rosario) / Eva Perón 2726 (Santa Fe)',
    phone: '0800-555-0852',
    hours: 'Lunes a viernes de 08:00 a 14:00 hs',
    website: 'https://www.defensoriasantafe.gob.ar/',
    services: ['Protección del usuario financiero', 'Orientación legal gratuita'],
    cost: 'GRATUITO'
  },
  {
    id: 'bcra-usuarios',
    name: 'Portal de Protección de Usuarios Financieros — BCRA',
    jurisdiction: 'Nacional',
    postalPrefixes: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
    address: 'Trámite online oficial ante incumplimientos bancarios o fintech',
    phone: 'Portal web oficial',
    hours: 'Disponible 24/7 online',
    website: 'https://www.bcra.gob.ar/BCRAyVos/Usuarios_Financieros.asp',
    services: ['Denuncias Com. "A" 6909 (Stop Debit)', 'Denuncias Com. "A" 7097 / 7748'],
    cost: 'GRATUITO'
  }
];

export function findReferralsByPostalCode(postalCode?: string): LegalAidEntity[] {
  const sanitized = (postalCode ?? '').replace(/\D/g, '');
  if (!sanitized) {
    return OFFICIAL_REFERRALS.filter((r) =>
      ['defensoria-nacion', 'caj-nacional', 'defensa-consumidor-nacional', 'bcra-usuarios'].includes(r.id)
    );
  }

  // Prefer specific prefix matches first (3 digits, then 2 digits), then national entities
  const specific = OFFICIAL_REFERRALS.filter((entity) =>
    entity.postalPrefixes.some(
      (prefix) => prefix.length >= 2 && sanitized.startsWith(prefix)
    )
  );

  const national = OFFICIAL_REFERRALS.filter((entity) =>
    ['defensa-consumidor-nacional', 'bcra-usuarios', 'caj-nacional', 'defensoria-nacion'].includes(entity.id)
  );

  const merged = new Map<string, LegalAidEntity>();
  for (const item of [...specific, ...national]) {
    merged.set(item.id, item);
  }
  return Array.from(merged.values()).slice(0, 5);
}
