(() => {
  'use strict';

  const translations = {
    es: {
      pageTitle: 'Guille Hnos. — Cítricos de Entre Ríos para el mundo',
      navCompany: 'Empresa',
      navProduction: 'Producción',
      navVarieties: 'Variedades',
      navCommercial: 'Comercialización',
      navTransport: 'Transporte',
      navCta: 'Contacto',
      heroKicker: 'Villa del Rosario · Entre Ríos · 30.8°S',
      heroTitle: 'Cítricos de origen<br /><em>para el mundo</em>',
      heroDesc: 'Más de veinte años de trayectoria familiar produciendo, empacando y exportando cítricos frescos desde el litoral argentino.',
      heroCtaPrimary: 'Explorar variedades',
      heroCtaSecondary: 'Consulta comercial',
      heroWhatsapp: 'WhatsApp directo',
      meta1: 'Trayectoria familiar',
      meta2: 'Quinta, empaque y frío',
      meta3: 'Puesto propio en Buenos Aires',
      meta4: 'Despacho a puertos del país',
      companyIndex: 'La empresa',
      companyTitle: 'Una empresa familiar que <em>crece junto a cada cliente</em> desde hace más de dos décadas.',
      companyP1: 'Somos una empresa familiar dedicada a la producción, procesamiento, transporte y comercialización de cítricos. Emplazada en Villa del Rosario, provincia de Entre Ríos —corazón citrícola de Argentina—, abastecemos tanto el mercado interno como operaciones de exportación.',
      originLabel: 'Origen',
      originVal: 'Villa del Rosario, Entre Ríos, República Argentina',
      modelLabel: 'Modelo',
      modelVal: 'Producción propia, planta de empaque, frío y transporte',
      presenceLabel: 'Presencia',
      presenceVal: 'Puesto propio en Mercado Central de Buenos Aires',
      storyCap1: 'Cosecha seleccionada · Villa del Rosario',
      storyStat: 'Años trabajando el citrus entrerriano con atención directa de sus socios.',
      prodIndex: 'Producción y empaque',
      prodTitle: 'Control integral desde la quinta hasta el <em>frío final</em>.',
      prodLead: 'Todas las etapas se realizan en nuestras propias instalaciones, especialmente diseñadas para cuidar la frescura, el brillo natural y la vida útil de cada fruto.',
      step1Title: 'Selección en quinta',
      step1Desc: 'Cosecha en plantaciones propias priorizando punto de maduración, firmeza y calibre uniforme para cada mercado.',
      step2Title: 'Lavado y lustrado',
      step2Desc: 'Proceso controlado de higienización, secado y lustrado que realza el color natural sin perder frescura.',
      step3Title: 'Embalado calibrado',
      step3Desc: 'Acondicionamiento adaptado tanto a requerimientos mayoristas del mercado interno como a estándares de exportación.',
      step4Title: 'Cámaras de frío',
      step4Desc: 'Servicio de frío en planta propia para sostener la temperatura óptima y asegurar fruta impecable hasta el despacho.',
      varIndex: 'Variedades',
      varTitle: 'Cinco mandarinas que definen la <em>temporada</em>.',
      specPeel: 'Pelado',
      specSkin: 'Cáscara',
      specSize: 'Calibre',
      specUse: 'Destino',
      meterAroma: 'Aroma / Sabor',
      meterJuice: 'Nivel de jugo',
      meterPeel: 'Facilidad de pelado',
      meterTransport: 'Resistencia al transporte',
      varNote: 'Referencia basada en Víctor Hugo Zampedri (Guille Hnos.) sobre variedades argentinas · Consultar disponibilidad estacional.',
      commIndex: 'Comercialización',
      commTitle: 'Del lote a las mesas locales y a <em>destinos internacionales</em>.',
      commLead: 'Estructuramos nuestra operación comercial para atender con agilidad tanto a compradores mayoristas de Argentina como a exportadores.',
      chan1Title: 'Mercado Central de Buenos Aires',
      chan1Desc: 'Puesto propio de venta atendido directamente por uno de los socios de la firma.',
      chan2Title: 'Exportación y venta a exportadores',
      chan2Desc: 'Experiencia comprobada en operaciones internacionales con fruta que llega a destino en excelentes condiciones.',
      chan3Title: 'Distribución nacional',
      chan3Desc: 'Abastecimiento constante a distribuidores y mercados mayoristas en distintos puntos del país.',
      transIndex: 'Transporte',
      transTitle: 'Logística directa al <em>mercado interno y puertos</em>.',
      transLead: 'Contamos con transporte propio para conectar Villa del Rosario con el Mercado Central, provincias y los distintos puertos exportadores del país.',
      videoIndex: 'Comunidad y media',
      videoEyebrow: 'Canal oficial · YouTube',
      videoCardTitle: 'Planta y cosecha desde adentro',
      igEyebrow: 'Seguinos en Instagram',
      igDesc: 'Día a día de cada campaña citrícola, variedades frescas y el trabajo en equipo desde Villa del Rosario.',
      igBtn: 'Abrir Instagram',
      ytBtn: 'Ver YouTube →',
      contactIndex: 'Contacto',
      contactTitle: 'Conversemos sobre su <em>próximo pedido</em>.',
      contactPhoneLabel: 'Teléfonos',
      contactEmailLabel: 'Correo',
      contactLocLabel: 'Base',
      contactLocVal: 'Villa del Rosario, Entre Ríos, Argentina · Puesto Mercado Central BA',
      formTitle: 'Consulta comercial',
      formName: 'Nombre / Empresa',
      formEmail: 'Correo electrónico',
      formTopic: 'Área de interés',
      optDomestic: 'Mercado interno / Mayorista',
      optExport: 'Exportación / Compra a exportador',
      optCentral: 'Puesto Mercado Central',
      optTransport: 'Transporte y logística',
      optOther: 'Otra consulta',
      formMessage: 'Mensaje',
      formSubmit: 'Enviar consulta por correo',
      formNote: 'Demo estática · Abre borrador hacia guille_hnos@yahoo.com.ar',
      formSuccess: 'Listo: se abrió su cliente de correo con la consulta preparada para guille_hnos@yahoo.com.ar.',
      footerCredit: 'Propuesta de diseño v2'
    },
    en: {
      pageTitle: 'Guille Hnos. — Citrus from Entre Ríos to the world',
      navCompany: 'Company',
      navProduction: 'Production',
      navVarieties: 'Varieties',
      navCommercial: 'Markets',
      navTransport: 'Transport',
      navCta: 'Contact',
      heroKicker: 'Villa del Rosario · Entre Ríos · 30.8°S',
      heroTitle: 'Origin citrus<br /><em>for the world</em>',
      heroDesc: 'Over twenty years of family heritage growing, packing, and exporting fresh citrus fruit from Argentina’s littoral.',
      heroCtaPrimary: 'Explore varieties',
      heroCtaSecondary: 'Commercial inquiry',
      heroWhatsapp: 'Direct WhatsApp',
      meta1: 'Family heritage',
      meta2: 'Orchard, packing & cold',
      meta3: 'Own stall in Buenos Aires',
      meta4: 'Dispatch to national ports',
      companyIndex: 'The company',
      companyTitle: 'A family business <em>growing alongside every client</em> for more than two decades.',
      companyP1: 'We are a family-owned company dedicated to growing, processing, transporting, and marketing citrus fruits. Based in Villa del Rosario, Entre Ríos — Argentina’s citrus heartland — we serve both domestic wholesale and export markets.',
      originLabel: 'Origin',
      originVal: 'Villa del Rosario, Entre Ríos, Argentina',
      modelLabel: 'Model',
      modelVal: 'Own orchards, packing plant, cold storage, and transport',
      presenceLabel: 'Presence',
      presenceVal: 'Own sales stall at Buenos Aires Central Market',
      storyCap1: 'Selected harvest · Villa del Rosario',
      storyStat: 'Years cultivating Entre Ríos citrus with hands-on partner oversight.',
      prodIndex: 'Production & packing',
      prodTitle: 'Full control from the orchard to <em>cold storage</em>.',
      prodLead: 'Every stage takes place inside our own facilities, purpose-built to preserve freshness, natural sheen, and shelf life.',
      step1Title: 'Orchard selection',
      step1Desc: 'Harvested in our own groves prioritizing ripeness, firmness, and uniform sizing for every market.',
      step2Title: 'Washing & polishing',
      step2Desc: 'Controlled cleaning, drying, and polishing line that enhances natural color without compromising freshness.',
      step3Title: 'Calibrated packing',
      step3Desc: 'Conditioning tailored to both domestic wholesale buyers and export standards.',
      step4Title: 'Cold chambers',
      step4Desc: 'On-site cold storage maintaining optimal temperature until final dispatch.',
      varIndex: 'Varieties',
      varTitle: 'Five mandarins that define the <em>season</em>.',
      specPeel: 'Peeling',
      specSkin: 'Rind',
      specSize: 'Sizing',
      specUse: 'Best for',
      meterAroma: 'Aroma / Flavor',
      meterJuice: 'Juice content',
      meterPeel: 'Ease of peeling',
      meterTransport: 'Transit resistance',
      varNote: 'Based on insights shared by Víctor Hugo Zampedri (Guille Hnos.) on Argentine varieties · Ask for seasonal availability.',
      commIndex: 'Commercialization',
      commTitle: 'From our groves to local tables and <em>global ports</em>.',
      commLead: 'Our commercial structure responds quickly to both nationwide Argentine wholesalers and international exporters.',
      chan1Title: 'Buenos Aires Central Market',
      chan1Desc: 'Dedicated sales stall personally managed by one of the company partners.',
      chan2Title: 'Export & exporter supply',
      chan2Desc: 'Proven track record shipping fruit that arrives at international destinations in top condition.',
      chan3Title: 'Nationwide distribution',
      chan3Desc: 'Consistent supply to distributors and wholesale markets across Argentina.',
      transIndex: 'Transport',
      transTitle: 'Direct logistics to <em>domestic markets & seaports</em>.',
      transLead: 'We provide dedicated transport connecting Villa del Rosario with the Central Market, provinces, and Argentine export ports.',
      videoIndex: 'Community & media',
      videoEyebrow: 'Official channel · YouTube',
      videoCardTitle: 'Inside our packing plant & groves',
      igEyebrow: 'Follow on Instagram',
      igDesc: 'Behind the scenes of each citrus season, fresh varieties, and teamwork from Villa del Rosario.',
      igBtn: 'Open Instagram',
      ytBtn: 'Watch YouTube →',
      contactIndex: 'Contact',
      contactTitle: 'Let’s talk about your <em>next order</em>.',
      contactPhoneLabel: 'Phones',
      contactEmailLabel: 'Email',
      contactLocLabel: 'Base',
      contactLocVal: 'Villa del Rosario, Entre Ríos, Argentina · Central Market BA Stall',
      formTitle: 'Commercial inquiry',
      formName: 'Name / Company',
      formEmail: 'Email address',
      formTopic: 'Topic',
      optDomestic: 'Domestic / Wholesale',
      optExport: 'Export / Exporter supply',
      optCentral: 'Central Market stall',
      optTransport: 'Transport & logistics',
      optOther: 'Other inquiry',
      formMessage: 'Message',
      formSubmit: 'Send inquiry via email',
      formNote: 'Static preview · Opens draft addressed to guille_hnos@yahoo.com.ar',
      formSuccess: 'Ready: your email client has been opened with a draft addressed to guille_hnos@yahoo.com.ar.',
      footerCredit: 'Design proposal v2'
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

  let currentLang = 'es';
  let currentVariety = 'criolla';

  const header = document.getElementById('site-header');
  const heroImg = document.getElementById('hero-img');
  const menuOpen = document.getElementById('menu-open');
  const menuClose = document.getElementById('menu-close');
  const mobileMenu = document.getElementById('mobile-menu');
  const langBtns = document.querySelectorAll('.lang-btn');
  const varietySection = document.getElementById('variedades');
  const varietyItems = document.querySelectorAll('.variety-item');
  const varietyPanel = document.getElementById('variety-panel');
  const contactForm = document.getElementById('contact-form');
  const formStatus = document.getElementById('form-status');

  // Scroll header & subtle hero parallax
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 48);
    if (heroImg && y < window.innerHeight * 1.2) {
      heroImg.style.transform = `translate3d(0, ${y * 0.14}px, 0) scale(1.04)`;
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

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
  mobileMenu.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeDrawer));

  // Variety gallery switcher
  const renderVariety = (key, animate = true) => {
    const data = varieties[key];
    if (!data) return;
    currentVariety = key;
    varietySection.setAttribute('data-tone', key);

    const updateDOM = () => {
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
      window.setTimeout(updateDOM, 140);
    } else {
      updateDOM();
    }

    varietyItems.forEach((btn) => {
      const active = btn.dataset.variety === key;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  };

  varietyItems.forEach((btn) => {
    btn.addEventListener('click', () => renderVariety(btn.dataset.variety, true));
  });

  // Bilingual switch
  const setLanguage = (lang) => {
    currentLang = translations[lang] ? lang : 'es';
    document.documentElement.lang = currentLang;
    const dict = translations[currentLang];
    document.title = dict.pageTitle;

    const htmlKeys = new Set(['heroTitle', 'companyTitle', 'prodTitle', 'varTitle', 'commTitle', 'transTitle', 'contactTitle']);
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

    renderVariety(currentVariety, false);
  };

  langBtns.forEach((btn) => {
    btn.addEventListener('click', () => setLanguage(btn.dataset.lang));
  });

  // Contact form
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('input-name').value.trim();
    const email = document.getElementById('input-email').value.trim();
    const topic = document.getElementById('input-topic').value;
    const message = document.getElementById('input-message').value.trim();

    const subject = encodeURIComponent(`[Web Guille Hnos.] ${topic} — ${name}`);
    const body = encodeURIComponent(`Nombre / Empresa: ${name}\nCorreo: ${email}\nConsulta: ${topic}\n\nMensaje:\n${message}`);
    window.location.href = `mailto:guille_hnos@yahoo.com.ar?subject=${subject}&body=${body}`;

    formStatus.textContent = translations[currentLang].formSuccess;
  });

  // Reveal observer
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    reveals.forEach((el) => obs.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  // Active nav indicator
  const navLinks = document.querySelectorAll('.nav a');
  const sections = document.querySelectorAll('main section[id]');
  if ('IntersectionObserver' in window) {
    const navObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute('id');
          navLinks.forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
          });
        });
      },
      { rootMargin: '-40% 0px -50% 0px' }
    );
    sections.forEach((sec) => navObs.observe(sec));
  }
})();
