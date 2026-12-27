import { initHeroCitrus3D, initVarietyCitrus3D } from './citrus3d.js';
import { initExportGlobe3D } from './globe3d.js';

const translations = {
  es: {
    pageTitle: 'Guille Hnos. — Productores, Empacadores y Exportadores de Cítricos | Entre Ríos',
    brandSub: 'Entre Ríos · Argentina',
    navCompany: 'Empresa',
    navProduction: 'Producción',
    navVarieties: 'Variedades 3D',
    navCommercial: 'Comercialización',
    navTransport: 'Transporte',
    navContact: 'Contacto',
    navCta: 'Consultar',
    heroEyebrow: 'Productores · Empacadores · Exportadores',
    heroTitle: 'Cítricos de Entre Ríos <em>para el mundo</em>',
    heroSubtitle: 'Empresa familiar con más de veinte años de trayectoria en producción, empaque, cámaras de frío, transporte y exportación de cítricos frescos desde el litoral argentino.',
    heroCtaPrimary: 'Contacto comercial',
    heroCtaSecondary: 'Explorar variedades en 3D',
    heroWhatsapp: 'Escribir por WhatsApp',
    chipTopTitle: 'Villa del Rosario',
    chipTopSub: 'Entre Ríos, Argentina',
    chipBotTitle: 'Años de trayectoria',
    chipBotSub: 'Quinta · Empaque · Frío',
    heroDragHint: '3D interactivo · Arrastrá para girar',
    pillar1Val: '+20 años',
    pillar1Label: 'Empresa familiar con raíces en Villa del Rosario, Entre Ríos.',
    pillar2Val: 'Ciclo completo',
    pillar2Label: 'Plantaciones propias, empaque, lavado, lustrado y cámaras de frío.',
    pillar3Val: 'Mercado Central',
    pillar3Label: 'Puesto propio en Buenos Aires atendido por uno de sus socios.',
    pillar4Val: 'Exportación',
    pillar4Label: 'Experiencia en venta a exportadores y transporte hacia puertos del país.',
    companyEyebrow: 'Nuestra historia',
    companyTitle: 'Tradición citrícola que crece junto a cada cliente',
    companyP1: 'Somos una empresa familiar con más de veinte años de experiencia, dedicada a la producción, procesamiento, transporte y comercialización de cítricos.',
    companyP2: 'Emplazada en Villa del Rosario, provincia de Entre Ríos —corazón citrícola de la República Argentina—, trabajamos tanto para el mercado interno como internacional, cuidando cada etapa para que la fruta llegue a destino en óptimas condiciones.',
    companyH1Title: 'Villa del Rosario, Entre Ríos',
    companyH1Desc: 'Ubicación estratégica en la principal provincia productora de mandarinas del país.',
    companyH2Title: 'Atención directa',
    companyH2Desc: 'Acompañamiento cercano en quinta, empaque y puesto del Mercado Central.',
    companyBadgeTop: 'Cosecha propia',
    companyBadgeSub: 'Corazón citrícola de Argentina',
    prodBadgeTop: 'Planta propia',
    prodBadgeSub: 'Lavado · Lustrado · Frío',
    prodEyebrow: 'Producción e instalaciones',
    prodTitle: 'Control total desde la quinta hasta la cámara de frío',
    prodLead: 'Contamos con producción propia: plantaciones y planta de procesamiento especialmente diseñada para preservar la frescura, el color y la calidad de cada fruto.',
    step1Title: 'Selección del fruto',
    step1Desc: 'Cosecha cuidadosa en plantaciones propias según punto justo de maduración y calibre.',
    step2Title: 'Lavado y lustrado',
    step2Desc: 'Línea de empaque que higieniza, seca y realza la presentación natural de la fruta.',
    step3Title: 'Embalado',
    step3Desc: 'Acondicionamiento adaptado a los requerimientos del mercado interno y exportación.',
    step4Title: 'Cámaras de frío',
    step4Desc: 'Conservación controlada en nuestras propias instalaciones hasta el despacho final.',
    varEyebrow: 'Catálogo interactivo 3D',
    varTitle: 'Principales mandarinas de temporada',
    varLead: 'Seleccioná cada variedad para ver cómo cambian su forma, calibre, textura de cáscara y brillo en tiempo real.',
    varDragHint: 'Girá la variedad en 3D',
    specPeel: 'Pelado',
    specSkin: 'Cáscara / Aspecto',
    specSize: 'Calibre',
    specUse: 'Destacado',
    varProfileTitle: 'Perfil comercial',
    meterAroma: 'Aroma / Sabor',
    meterJuice: 'Nivel de jugo',
    meterPeel: 'Facilidad de pelado',
    meterTransport: 'Resistencia al transporte',
    varNote: 'Información basada en la entrevista de Víctor Hugo Zampedri (Guille Hnos.) sobre las mandarinas más reconocidas del mercado argentino. Consultanos disponibilidad de temporada y calibres.',
    commEyebrow: 'Comercialización',
    commTitle: 'Presencia en el mercado interno y apertura internacional',
    commLead: 'Abastecemos tanto a clientes locales y distribuidores de todo el país como a operaciones de exportación, asegurando fruta firme, fresca y bien presentada.',
    chan1Title: 'Puesto propio en el Mercado Central',
    chan1Desc: 'Contamos con un puesto de venta en el Mercado Central de Buenos Aires, atendido directamente por uno de nuestros socios.',
    chan2Title: 'Exportación y venta a exportadores',
    chan2Desc: 'Experiencia comprobada en operaciones de exportación, garantizando que la producción llegue a destino en muy buenas condiciones.',
    chan3Title: 'Proveedores en todo el país',
    chan3Desc: 'Distribuimos nuestra producción en distintos puntos de Argentina, acompañando el crecimiento de comercios y mercados mayoristas.',
    commBadgeTop: 'Despacho mayorista',
    commBadgeSub: 'Mercado interno y exportación',
    transBadgeTop: 'Cadena de frío',
    transBadgeSub: 'Rutas nacionales y puertos',
    transEyebrow: 'Transporte y logística',
    transTitle: 'Llegamos a tiempo al mercado interno y a los puertos del país',
    transLead: 'Contamos con servicio de transporte para el traslado de mercadería hacia destinos nacionales y distintos puertos exportadores de Argentina.',
    transB1: 'Logística integrada desde Villa del Rosario hacia el Mercado Central y provincias.',
    transB2: 'Despachos coordinados a terminales portuarias para cargas de exportación.',
    transB3: 'Continuidad entre cámara de frío y transporte para preservar la vida útil del fruto.',
    globeVdr: 'Villa del Rosario',
    globeBa: 'Mercado Central · Puerto BA',
    globeBrazil: 'Brasil',
    globeNA: 'Norteamérica',
    globeEurope: 'Europa',
    globeME: 'Medio Oriente',
    globeHint: 'Arrastrá para girar',
    globeLegend1: 'Ruta nacional desde la planta',
    globeLegend2: 'Rutas de exportación (ilustrativas)',
    globeAria: 'Globo 3D interactivo con la ruta desde Villa del Rosario al Mercado Central y rutas de exportación',
    videoEyebrow: 'Conocenos por dentro',
    videoTitle: 'Nuestra planta y el día a día en la quinta',
    videoLead: 'Recorré nuestro canal audiovisual y seguinos en Instagram para acompañar cada campaña citrícola desde Villa del Rosario.',
    videoCardTitle: 'Recorrido audiovisual · Canal oficial',
    videoCardSub: 'Accedé al canal oficial de YouTube de Guille Hnos. para ver material de planta y cosecha.',
    igEyebrow: 'Comunidad en redes',
    igDesc: 'Compartimos la temporada desde adentro: cosecha, empaque, variedades frescas y el trabajo familiar en Villa del Rosario.',
    igBtn: 'Seguir en Instagram',
    ytBtn: 'Ver canal de YouTube',
    contactEyebrow: 'Contacto',
    contactTitle: 'Hablemos sobre tu próximo pedido',
    contactLead: 'Atendemos consultas para mercado interno, distribuidores, puestos mayoristas y operaciones de exportación.',
    contactPhoneLabel: 'Teléfonos',
    contactEmailLabel: 'Correo electrónico',
    contactLocLabel: 'Ubicación',
    contactLocVal: 'Villa del Rosario, Entre Ríos, Argentina<br />Puesto en Mercado Central de Buenos Aires',
    formTitle: 'Enviar una consulta',
    formSub: 'Completá el formulario y te responderemos a la brevedad.',
    formName: 'Nombre y empresa',
    formEmail: 'Correo electrónico',
    formTopic: 'Tipo de consulta',
    optDomestic: 'Mercado interno / Mayorista',
    optExport: 'Exportación / Compra a exportador',
    optCentral: 'Puesto Mercado Central',
    optTransport: 'Transporte y logística',
    optOther: 'Otra consulta',
    formMessage: 'Mensaje',
    formSubmit: 'Preparar consulta por correo',
    formNote: 'En esta demostración estática el envío abre tu cliente de correo prellenado hacia guille_hnos@yahoo.com.ar.',
    formSuccess: 'Listo: se abrió tu cliente de correo con la consulta preparada para guille_hnos@yahoo.com.ar. También podés escribirnos directo por WhatsApp.',
    footerDesc: 'Productores, empacadores y exportadores de cítricos con más de veinte años de trayectoria familiar en Villa del Rosario, Entre Ríos, Argentina.',
    footerNav: 'Navegación',
    footerConnect: 'Contacto y redes',
    footerCredit: 'Propuesta interactiva 3D · v3',
    phName: 'Ej: Juan Pérez — Empresa',
    phEmail: 'nombre@empresa.com',
    phMessage: 'Contanos qué variedades, volumen o destino necesitás...',
    ariaYoutube: 'Abrir canal oficial de YouTube de Guille Hnos.',
    ariaWhatsapp: 'Contactar por WhatsApp'
  },
  en: {
    pageTitle: 'Guille Hnos. — Citrus Producers, Packers & Exporters | Entre Ríos',
    brandSub: 'Entre Ríos · Argentina',
    navCompany: 'Company',
    navProduction: 'Production',
    navVarieties: '3D Varieties',
    navCommercial: 'Markets',
    navTransport: 'Transport',
    navContact: 'Contact',
    navCta: 'Inquire',
    heroEyebrow: 'Producers · Packers · Exporters',
    heroTitle: 'Citrus from Entre Ríos <em>to the world</em>',
    heroSubtitle: 'A family-owned company with over twenty years of experience in growing, packing, cold storage, transport, and exporting fresh citrus from Argentina’s littoral.',
    heroCtaPrimary: 'Commercial inquiry',
    heroCtaSecondary: 'Explore 3D varieties',
    heroWhatsapp: 'Chat on WhatsApp',
    chipTopTitle: 'Villa del Rosario',
    chipTopSub: 'Entre Ríos, Argentina',
    chipBotTitle: 'Years of heritage',
    chipBotSub: 'Orchard · Packing · Cold',
    heroDragHint: 'Interactive 3D · Drag to rotate',
    pillar1Val: '20+ years',
    pillar1Label: 'Family-run company rooted in Villa del Rosario, Entre Ríos.',
    pillar2Val: 'Full cycle',
    pillar2Label: 'Own orchards, washing, polishing, packing, and cold storage chambers.',
    pillar3Val: 'Central Market',
    pillar3Label: 'Own stall at Buenos Aires Central Market run directly by a partner.',
    pillar4Val: 'Export ready',
    pillar4Label: 'Proven experience selling to exporters and shipping to Argentine ports.',
    companyEyebrow: 'Our story',
    companyTitle: 'Citrus heritage growing alongside every client',
    companyP1: 'We are a family company with more than twenty years of experience dedicated to the production, processing, transport, and commercialization of citrus fruits.',
    companyP2: 'Located in Villa del Rosario, Entre Ríos — the citrus heartland of Argentina — we serve both domestic and international markets, taking care of every stage so our fruit arrives in optimal condition.',
    companyH1Title: 'Villa del Rosario, Entre Ríos',
    companyH1Desc: 'Strategically located in Argentina’s leading mandarin-producing province.',
    companyH2Title: 'Direct partnership',
    companyH2Desc: 'Hands-on oversight across orchards, packing line, and Buenos Aires Central Market.',
    companyBadgeTop: 'Own harvest',
    companyBadgeSub: 'Argentina’s citrus heartland',
    prodBadgeTop: 'Own plant',
    prodBadgeSub: 'Wash · Polish · Cold Storage',
    prodEyebrow: 'Production & facilities',
    prodTitle: 'End-to-end control from orchard to cold chamber',
    prodLead: 'We operate our own orchards and a purpose-built processing plant designed to preserve the freshness, color, and quality of every fruit.',
    step1Title: 'Fruit selection',
    step1Desc: 'Careful harvesting in our own orchards at peak ripeness and ideal sizing.',
    step2Title: 'Washing & polishing',
    step2Desc: 'Packing line that gently cleans, dries, and enhances the fruit’s natural sheen.',
    step3Title: 'Packaging',
    step3Desc: 'Sorting and packing tailored to domestic wholesale and export requirements.',
    step4Title: 'Cold storage',
    step4Desc: 'Temperature-controlled chambers on-site to maintain freshness until dispatch.',
    varEyebrow: 'Interactive 3D catalog',
    varTitle: 'Signature seasonal mandarins',
    varLead: 'Select each variety to inspect how its shape, caliber, peel texture, and gloss shift in real time.',
    varDragHint: 'Rotate variety in 3D',
    specPeel: 'Peeling',
    specSkin: 'Rind / Look',
    specSize: 'Caliber',
    specUse: 'Highlight',
    varProfileTitle: 'Commercial profile',
    meterAroma: 'Aroma / Flavor',
    meterJuice: 'Juice content',
    meterPeel: 'Ease of peeling',
    meterTransport: 'Transit resistance',
    varNote: 'Based on insights shared by Víctor Hugo Zampedri (Guille Hnos.) about Argentina’s most recognized mandarin varieties. Ask us about seasonal availability and sizing.',
    commEyebrow: 'Commercialization',
    commTitle: 'Strong domestic presence and global export reach',
    commLead: 'We supply both nationwide distributors and export operations, delivering firm, fresh, well-presented citrus fruit.',
    chan1Title: 'Own stall at Central Market',
    chan1Desc: 'We operate a direct sales stall at the Buenos Aires Central Market, personally managed by one of our partners.',
    chan2Title: 'Exports & exporter supply',
    chan2Desc: 'Hands-on experience supplying export operations so fruit arrives at international destinations in great condition.',
    chan3Title: 'Nationwide suppliers',
    chan3Desc: 'We distribute our citrus across Argentina, supporting wholesale markets and regional buyers.',
    commBadgeTop: 'Wholesale dispatch',
    commBadgeSub: 'Domestic & export ready',
    transBadgeTop: 'Cold chain',
    transBadgeSub: 'National routes & ports',
    transEyebrow: 'Transport & logistics',
    transTitle: 'Reliable delivery to domestic markets and seaports',
    transLead: 'We provide dedicated transport serving Argentina’s domestic market as well as export ports.',
    transB1: 'Integrated logistics from Villa del Rosario to Buenos Aires Central Market and provinces.',
    transB2: 'Coordinated dispatches to port terminals for export shipments.',
    transB3: 'Continuous cold-chain transition between storage chambers and transport.',
    globeVdr: 'Villa del Rosario',
    globeBa: 'Central Market · BA Port',
    globeBrazil: 'Brazil',
    globeNA: 'North America',
    globeEurope: 'Europe',
    globeME: 'Middle East',
    globeHint: 'Drag to rotate',
    globeLegend1: 'Domestic route from our plant',
    globeLegend2: 'Export routes (illustrative)',
    globeAria: 'Interactive 3D globe showing the route from Villa del Rosario to the Central Market and export routes',
    videoEyebrow: 'Inside Guille Hnos.',
    videoTitle: 'Our packing plant and daily orchard work',
    videoLead: 'Explore our official channel and follow us on Instagram to track every citrus harvest season from Villa del Rosario.',
    videoCardTitle: 'Video tour · Official channel',
    videoCardSub: 'Visit the official Guille Hnos. YouTube channel for packing plant and harvest footage.',
    igEyebrow: 'Social community',
    igDesc: 'Behind the scenes of each season: harvesting, packing, fresh varieties, and family teamwork in Villa del Rosario.',
    igBtn: 'Follow on Instagram',
    ytBtn: 'Visit YouTube channel',
    contactEyebrow: 'Contact',
    contactTitle: 'Let’s discuss your next order',
    contactLead: 'We handle inquiries for domestic buyers, wholesale distributors, Central Market pickups, and export shipments.',
    contactPhoneLabel: 'Phone numbers',
    contactEmailLabel: 'Email',
    contactLocLabel: 'Location',
    contactLocVal: 'Villa del Rosario, Entre Ríos, Argentina<br />Sales stall at Buenos Aires Central Market',
    formTitle: 'Send an inquiry',
    formSub: 'Fill out the form and we will get back to you promptly.',
    formName: 'Name & company',
    formEmail: 'Email address',
    formTopic: 'Inquiry type',
    optDomestic: 'Domestic / Wholesale',
    optExport: 'Export / Exporter supply',
    optCentral: 'Central Market stall',
    optTransport: 'Transport & logistics',
    optOther: 'Other inquiry',
    formMessage: 'Message',
    formSubmit: 'Draft inquiry via email',
    formNote: 'In this static preview, submitting opens your email app pre-filled to guille_hnos@yahoo.com.ar.',
    formSuccess: 'Ready: your email client has been opened with a draft addressed to guille_hnos@yahoo.com.ar. You can also reach out directly via WhatsApp.',
    footerDesc: 'Citrus producers, packers, and exporters with more than twenty years of family tradition in Villa del Rosario, Entre Ríos, Argentina.',
    footerNav: 'Navigation',
    footerConnect: 'Contact & social',
    footerCredit: 'Interactive 3D proposal · v3',
    phName: 'e.g. Jane Doe — Fresh Imports',
    phEmail: 'name@company.com',
    phMessage: 'Tell us which varieties, volume, or destination you need...',
    ariaYoutube: 'Open official Guille Hnos. YouTube channel',
    ariaWhatsapp: 'Contact via WhatsApp'
  }
};

const varieties = {
  criolla: {
    es: {
      tag: '01 · Aroma tradicional',
      name: 'Común Criolla',
      desc: 'Clásica del litoral argentino. Se caracteriza por mantener un aroma muy especial impregnado en los aceites esenciales de su cáscara y por ser sumamente fácil de pelar.',
      peel: 'Muy fácil',
      skin: 'Aromática y despegada',
      size: 'Mediano',
      dest: 'Consumo fresco y jugos'
    },
    en: {
      tag: '01 · Classic aroma',
      name: 'Común Criolla',
      desc: 'An Argentine classic prized for the unmistakable aroma held in the essential oils of its rind and for how effortlessly it peels.',
      peel: 'Very easy',
      skin: 'Aromatic & loose-skinned',
      size: 'Medium',
      dest: 'Fresh eating & juices'
    },
    meters: { aroma: 95, juice: 85, peel: 98, transport: 68 }
  },
  murcott: {
    es: {
      tag: '02 · Dulce y equilibrada',
      name: 'Murcott',
      desc: 'Una mandarina jugosa, dulce y fácil de pelar, con muy buen tamaño. Muy valorada por su equilibrio entre sabor y presencia comercial.',
      peel: 'Fácil',
      skin: 'Firme y brillante',
      size: 'Mediano a grande',
      dest: 'Mercado interno y fresco'
    },
    en: {
      tag: '02 · Sweet & balanced',
      name: 'Murcott',
      desc: 'A juicy, sweet, easy-to-peel mandarin with attractive sizing, valued for its balanced flavor and strong market appeal.',
      peel: 'Easy',
      skin: 'Firm & glossy',
      size: 'Medium to large',
      dest: 'Domestic fresh market'
    },
    meters: { aroma: 90, juice: 92, peel: 82, transport: 84 }
  },
  nova: {
    es: {
      tag: '03 · Alta resistencia',
      name: 'Nova',
      desc: 'Pulpa muy jugosa y gran color y sabor. Es la variedad más fuerte del mercado para el transporte, ideal para largos trayectos en tamaños pequeños, medianos y grandes.',
      peel: 'Moderada',
      skin: 'Anaranjado intenso y firme',
      size: 'Pequeño, mediano y grande',
      dest: 'Larga distancia y exportación'
    },
    en: {
      tag: '03 · Transit champion',
      name: 'Nova',
      desc: 'Exceptionally juicy pulp with rich color and flavor. Known as the toughest mandarin for shipping and long-distance transit across small, medium, and large sizes.',
      peel: 'Moderate',
      skin: 'Deep orange & firm',
      size: 'Small, medium & large',
      dest: 'Long haul & exports'
    },
    meters: { aroma: 88, juice: 96, peel: 62, transport: 97 }
  },
  dancy: {
    es: {
      tag: '04 · Fácil de pelar',
      name: 'Dancy',
      desc: 'De tamaño mediano, forma redondeada y achatada en los polos. Su cáscara lisa a ligeramente rugosa se separa con facilidad de los gajos.',
      peel: 'Muy fácil',
      skin: 'Lisa a ligeramente rugosa',
      size: 'Mediano',
      dest: 'Consumo fresco familiar'
    },
    en: {
      tag: '04 · Easy peeler',
      name: 'Dancy',
      desc: 'Medium-sized and slightly flattened at the poles, with a smooth to lightly pebbled rind that separates easily from its segments.',
      peel: 'Very easy',
      skin: 'Smooth to lightly pebbled',
      size: 'Medium',
      dest: 'Fresh family consumption'
    },
    meters: { aroma: 86, juice: 84, peel: 92, transport: 74 }
  },
  encore: {
    es: {
      tag: '05 · Color vibrante',
      name: 'Encore',
      desc: 'De tamaño mediano a grande y forma achatada, destaca por su cáscara de color anaranjado intenso y brillante de excelente presencia en góndola y cajón.',
      peel: 'Fácil',
      skin: 'Naranja intenso y brillante',
      size: 'Mediano a grande',
      dest: 'Presentación destacada'
    },
    en: {
      tag: '05 · Vibrant color',
      name: 'Encore',
      desc: 'Medium to large with an oblate shape, standing out for its bright, deep-orange glossy rind and strong shelf presentation.',
      peel: 'Easy',
      skin: 'Deep glossy orange',
      size: 'Medium to large',
      dest: 'Premium shelf appeal'
    },
    meters: { aroma: 87, juice: 86, peel: 85, transport: 78 }
  }
};

/**
 * Hardware-accelerated CSS 3D perspective tilt + specular glare for [data-tilt] cards.
 */
function initTilt3D() {
  const supportsHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!supportsHover || reducedMotion) return;

  const cards = document.querySelectorAll('[data-tilt]');
  const maxTilt = 7;

  cards.forEach((card) => {
    let targetRx = 0;
    let targetRy = 0;
    let currRx = 0;
    let currRy = 0;
    let rafId = null;

    const tick = () => {
      currRx += (targetRx - currRx) * 0.14;
      currRy += (targetRy - currRy) * 0.14;
      card.style.transform = `perspective(1000px) rotateX(${currRx.toFixed(2)}deg) rotateY(${currRy.toFixed(2)}deg)`;

      if (Math.abs(targetRx - currRx) > 0.04 || Math.abs(targetRy - currRy) > 0.04) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const startTick = () => {
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      targetRy = (px - 0.5) * maxTilt * 2;
      targetRx = (0.5 - py) * maxTilt * 2;
      card.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
      card.style.setProperty('--go', '1');
      startTick();
    });

    card.addEventListener('pointerleave', () => {
      targetRx = 0;
      targetRy = 0;
      card.style.setProperty('--go', '0');
      startTick();
    });
  });
}

function initApp() {
  let currentLang = 'es';
  let currentVariety = 'criolla';

  // Initialize Three.js 3D Citrus stages
  initHeroCitrus3D(
    document.getElementById('hero-citrus-canvas'),
    document.getElementById('hero-citrus-fallback')
  );
  const variety3D = initVarietyCitrus3D(
    document.getElementById('variety-citrus-canvas'),
    document.getElementById('variety-citrus-fallback')
  );
  initExportGlobe3D(
    document.getElementById('globe-canvas'),
    document.getElementById('globe-3d-wrap')
  );

  initTilt3D();

  const header = document.getElementById('site-header');
  const menuOpen = document.getElementById('menu-open');
  const menuClose = document.getElementById('menu-close');
  const mobileMenu = document.getElementById('mobile-menu');
  const langBtns = document.querySelectorAll('.lang-btn');
  const varietyShowcase = document.getElementById('variety-showcase');
  const varietyTabs = document.querySelectorAll('.variety-tab');
  const varietyPanel = document.getElementById('variety-panel');
  const contactForm = document.getElementById('contact-form');
  const formStatus = document.getElementById('form-status');

  // Floating navbar scroll state
  const updateHeader = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 44);
  };
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  // Mobile drawer
  const openDrawer = () => {
    mobileMenu.classList.add('is-open');
    mobileMenu.setAttribute('aria-hidden', 'false');
    menuOpen.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  };
  const closeDrawer = () => {
    mobileMenu.classList.remove('is-open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    menuOpen.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  };
  menuOpen.addEventListener('click', openDrawer);
  menuClose.addEventListener('click', closeDrawer);
  mobileMenu.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeDrawer));

  // Variety selector wired to BOTH panel text/meters & live 3D mandarin morph
  const renderVariety = (key, trigger3D = true, animate = true) => {
    const data = varieties[key];
    if (!data) return;
    currentVariety = key;
    varietyShowcase.setAttribute('data-tone', key);

    if (trigger3D && variety3D) {
      variety3D.setVariety(key);
    }

    const applyDOM = () => {
      const t = data[currentLang];
      document.getElementById('var-tag').textContent = t.tag;
      document.getElementById('var-name').textContent = t.name;
      document.getElementById('var-desc').textContent = t.desc;
      document.getElementById('var-peel').textContent = t.peel;
      document.getElementById('var-skin').textContent = t.skin;
      document.getElementById('var-size').textContent = t.size;
      document.getElementById('var-dest').textContent = t.dest;

      ['aroma', 'juice', 'peel', 'transport'].forEach((m) => {
        document.getElementById(`val-${m}`).textContent = `${data.meters[m]}%`;
        document.getElementById(`bar-${m}`).style.width = `${data.meters[m]}%`;
      });

      varietyPanel.classList.remove('is-fading');
    };

    if (animate) {
      varietyPanel.classList.add('is-fading');
      window.setTimeout(applyDOM, 130);
    } else {
      applyDOM();
    }

    varietyTabs.forEach((btn) => {
      const active = btn.dataset.variety === key;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  };

  varietyTabs.forEach((btn) => {
    btn.addEventListener('click', () => renderVariety(btn.dataset.variety, true, true));
  });

  // Bilingual switch
  const setLanguage = (lang) => {
    currentLang = translations[lang] ? lang : 'es';
    document.documentElement.lang = currentLang;
    const dict = translations[currentLang];
    document.title = dict.pageTitle;

    const htmlKeys = new Set(['heroTitle', 'contactLocVal']);
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (!dict[key]) return;
      if (htmlKeys.has(key)) {
        el.innerHTML = dict[key];
      } else {
        el.textContent = dict[key];
      }
    });

    langBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.lang === currentLang);
    });

    const nameInput = document.getElementById('input-name');
    const emailInput = document.getElementById('input-email');
    const msgInput = document.getElementById('input-message');
    if (nameInput) nameInput.placeholder = dict.phName;
    if (emailInput) emailInput.placeholder = dict.phEmail;
    if (msgInput) msgInput.placeholder = dict.phMessage;

    const ytCard = document.querySelector('.video-card-3d');
    const waFab = document.getElementById('whatsapp-fab');
    if (ytCard) ytCard.setAttribute('aria-label', dict.ariaYoutube);
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const value = dict[el.dataset.i18nAria];
      if (value) el.setAttribute('aria-label', value);
    });
    if (waFab) waFab.setAttribute('aria-label', dict.ariaWhatsapp);

    renderVariety(currentVariety, false, false);
  };

  langBtns.forEach((btn) => {
    btn.addEventListener('click', () => setLanguage(btn.dataset.lang));
  });

  // Contact form mailto draft
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('input-name').value.trim();
    const email = document.getElementById('input-email').value.trim();
    const topic = document.getElementById('input-topic').value;
    const message = document.getElementById('input-message').value.trim();

    const subject = encodeURIComponent(`[Web Guille Hnos.] ${topic} — ${name}`);
    const body = encodeURIComponent(
      `Nombre / Empresa: ${name}\nCorreo: ${email}\nConsulta: ${topic}\n\nMensaje:\n${message}`
    );

    window.location.href = `mailto:guille_hnos@yahoo.com.ar?subject=${subject}&body=${body}`;

    formStatus.textContent = translations[currentLang].formSuccess;
    formStatus.classList.add('is-visible');
  });

  // Scroll reveal
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    reveals.forEach((el) => observer.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  // Active nav indicator
  const navLinks = document.querySelectorAll('.nav-desktop a');
  const sections = document.querySelectorAll('main section[id]');
  if ('IntersectionObserver' in window) {
    const navObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute('id');
          navLinks.forEach((a) => {
            a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`);
          });
        });
      },
      { rootMargin: '-40% 0px -50% 0px' }
    );
    sections.forEach((s) => navObs.observe(s));
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
