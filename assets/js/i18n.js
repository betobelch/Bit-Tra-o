// Português fica no HTML (bom para buscadores e para quem está sem JavaScript).
// O inglês vem deste dicionário. Elementos usam data-i18n="chave" (texto)
// e data-i18n-attr="atributo:chave, atributo2:chave2" (atributos).
(function () {
  'use strict';

  // Textos que só existem no JavaScript (mensagens do formulário, rótulos dos botões).
  var PT_JS = {
    'theme.toLight': 'Mudar para o tema claro',
    'theme.toDark': 'Mudar para o tema escuro',
    'anim.pause': 'Pausar animação de fundo',
    'anim.play': 'Retomar animação de fundo',
    'copy.ok': 'E-mail copiado.',
    'copy.fail': 'Não foi possível copiar. Selecione o endereço e copie manualmente.',
    'whats.msg': 'Olá! Vim pelo site Bit & Traço e quero conversar sobre um projeto.',
    'buy.msg': 'Olá! Quero comprar um projeto como este: {projeto}',
    'form.errRequired': 'Preencha este campo.',
    'form.errEmail': 'Digite um e-mail válido, como nome@exemplo.com.',
    'form.sending': 'Enviando…',
    'form.ok': 'Mensagem enviada. Respondo por e-mail.',
    'form.fail': 'Não foi possível enviar. Tente de novo ou escreva para o e-mail ao lado.',
    'form.noEndpoint': 'O formulário ainda não está ativo. Escreva direto para o e-mail ao lado.'
  };

  var EN = {
    'meta.title': 'Bit & Traço — web and software development',
    'meta.desc': 'Roberto, web and software developer. Websites and systems from first sketch to launch, for clients in Brazil and abroad.',
    'skip': 'Skip to content',
    'nav.home': 'Bit & Traço, home',
    'nav.aria': 'Main',
    'nav.services': 'Services',
    'nav.cases': 'Projects',
    'nav.about': 'About me',
    'nav.process': 'Process',
    'nav.contact': 'Contact',
    'lang.aria': 'Language',
    'menu.label': 'Menu',
    'hero.title': 'Websites designed and built by the same person.',
    'hero.lead': 'I’m Roberto, a web and software developer. You talk directly to the person doing the work, from the first sketch to a live project.',
    'hero.cta1': 'See projects',
    'hero.cta2': 'Get in touch',
    'hero.legendL': 'design',
    'hero.legendR': 'code',
    'services.title': 'What I do',
    'svc1.t': 'Company websites and portfolios',
    'svc1.d': 'Clear, fast pages to present your business or your work, in one or two languages.',
    'svc2.t': 'Menus, stores and online ordering',
    'svc2.d': 'From catalog to cart to checkout, built for people shopping on their phones.',
    'svc3.t': 'Visual identity and interfaces',
    'svc3.d': 'Colors, typography and screens designed in Figma, with a design system ready for code.',
    'svc4.t': 'Code review and security',
    'svc4.d': 'I read the code you already have, point out flaws such as SQL injection and XSS, and deliver tested fixes.',
    'tag.design': 'design',
    'tag.frontend': 'front-end',
    'tag.security': 'security',
    'tag.tests': 'tests',
    'tag.fictional': 'fictional brand',
    'cases.title': 'Projects',
    'cases.lead': 'A few projects that show how I think and work.',
    'cases.sistemas': 'My own systems',
    'cases.sistemas.lead': 'Tools, platforms and apps I created.',
    'cases.sites': 'Websites',
    'cases.sites.lead': 'Websites and landing pages for businesses.',
    'tag.tool': 'tool',
    'tag.a11y': 'accessibility',
    'tag.sample': 'sample data',
    'tag.desktop': 'desktop app',
    'link.buy': 'Buy',
    'link.demo': 'Live demo',
    'link.site': 'Visit the site ↗',
    'link.github': 'Code on GitHub ↗',
    'carousel.prev': 'Previous image',
    'carousel.next': 'Next image',
    'tag.ai': 'AI',
    'case8.kind': 'AI customer service assistant',
    'case8.d': 'Serves customers in conversations that simulate WhatsApp. In version 2.0 she checks the calendar of a fictional beauty studio, books, reschedules and cancels appointments, respects the 24-hour notice and hands the conversation to the team when needed. She also merges back-to-back messages into one reply, remembers earlier conversations and removes sensitive data before anything reaches the AI. Built to reply with the Claude API; the screenshots show the demo mode without AI.',
    'case1.shots': 'Website template screenshots',
    'case1.s1.c': 'Sol da Vila, bakery',
    'case1.s1.alt': 'Top of the website for Sol da Vila, a fictional bakery: the name in hand-painted letters on a yellow background, buttons to message on WhatsApp and see the menu, and an illustrated shop window with a striped awning, breads and cakes.',
    'case1.s2.c': 'Menu with ordering over WhatsApp',
    'case1.s2.alt': 'The Sol da Vila menu: three highlights on yellow cards (house bread at R$ 24.00, cheese bread at R$ 6.50 and full breakfast at R$ 26.90), each with an Add to order button, and below them the lists of breads, snacks and breakfast.',
    'case1.s3.c': 'Roda Livre: another business, same template',
    'case1.s3.alt': 'Top of the website for Roda Livre, a fictional bike shop built with the same template: the name in large letters on a blue background, buttons to message on WhatsApp and see services and prices, and an illustrated shop window with bicycles.',
    'case1.s4.c': 'Services with prices and booking',
    'case1.s4.alt': 'The What the shop does section: full service at R$ 160, gear adjustment at R$ 60 and tire repair at R$ 25 on green cards with a Book button, and the list of other services.',
    'case1.s5.c': 'On a phone',
    'case1.s5.alt': 'Three phone screens side by side: the top of Sol da Vila, the bakery menu and the top of Roda Livre.',
    'case2.shots': 'Site auditor screenshots',
    'case2.s1.c': 'Overall score and score by area',
    'case2.s1.alt': 'Top of a Site auditor report for any.bittracos.workers.dev: an overall score of 77 (Good) on a gauge, which rises to 95 with five fixes, and the scores by area: Google and meta tags 93, local SEO and contact 24, accessibility 100 and speed 90.',
    'case2.s2.c': 'Start here: what raises the score most',
    'case2.s2.alt': 'The Start here section: the fixes in order, with how many points each one adds, such as business details for search engines (+5.3), a visible address (+5.3), a tappable phone number (+3.9), WhatsApp contact (+2.0) and a secure connection (+1.7).',
    'case2.s3.c': 'Each issue with how to fix it',
    'case2.s3.alt': 'The Local SEO and contact section, scored 24 out of 100: each failed item explains the problem and shows how to fix it, with a ready-to-copy structured data code sample.',
    'case2.s4.c': 'On a phone',
    'case2.s4.alt': 'Three phone screens of the report: the overall score of 77, the Start here list and the accessibility section scored 100.',
    'case3.shots': 'Course platform screenshots',
    'case3.s1.c': 'Home page',
    'case3.s1.alt': 'Home page of the course platform pilot: the headline “Cursos curtos para quem toca o próprio negócio.” (short courses for people who run their own business) on a teal background, the See courses and I’m already a student buttons, and a card listing the lessons of a spreadsheet course.',
    'case3.s2.c': 'Course page',
    'case3.s2.alt': 'The Planilhas do zero ao painel (spreadsheets from scratch to dashboard) course page: the description, what you will learn and a card with the Enroll button, 2 h 39 min of content, 4 modules and 12 lessons, intermediate level and a certificate.',
    'case3.s3.c': 'Student dashboard',
    'case3.s3.alt': 'Dashboard for the student Marina: a card with the next lesson, Ponto de equilíbrio (break-even point), and a Continue lesson button, overall progress of 60% and the courses in progress.',
    'case3.s4.c': 'Lesson with video and modules',
    'case3.s4.alt': 'Lesson page: modules and lessons on the left, with the finished ones checked; on the right the player with the demo video of the Ponto de equilíbrio lesson.',
    'case3.s5.c': 'On a phone',
    'case3.s5.alt': 'Three phone screens: the home page, the student dashboard and a lesson with the video.',
    'case4.shots': 'Farol screenshots',
    'case4.s1.c': 'Home: Claude, music and focus',
    'case4.s1.alt': 'The Farol panel open on a dark purple background: three cards side by side, Claude with a timer at the Testing step, Music showing nothing playing and Focus at 25:00, with the Home, Claude, Music, Assistant, Focus, Clipboard and Notes tabs below.',
    'case4.s2.c': 'Follows Claude Code live',
    'case4.s2.alt': 'The Claude Code tab: the loja-virtual project, a timer at 0:03, the Testing step (3 of 4), the request given to the agent and a bar with the Read, Edit, Test and Finish steps; beside it, the code that was edited.',
    'case4.s3.c': 'Focus mode',
    'case4.s3.alt': 'The Focus mode tab: a 25:00 timer with a start button and the 25 min, 50 min, Break 5 and Break 15 options.',
    'case4.s4.c': 'Quick notes',
    'case4.s4.alt': 'The Quick notes tab with two notes: review the sign-up form and publish version 0.3.5.',
    'case7.shots': 'Barro Vivo screenshots',
    'case7.s1.c': 'Top of the page',
    'case7.s1.alt': 'Top of the Barro Vivo landing page: the headline “Uma xícara feita por você. Queimada a 1.240 °C.” (A cup made by you. Fired at 1,240 °C.), the book-a-class button and an illustration of a vase, a bowl and a mug.',
    'case7.s2.c': 'The steps and the firing curve',
    'case7.s2.alt': 'The Duas queimas, cinco etapas (two firings, five steps) section on a blue background: the shaping, drying, bisque firing and glazing steps, and a chart of the glaze firing curve rising to 1,240 °C.',
    'case7.s3.c': 'Plans and prices',
    'case7.s3.alt': 'The plans section: a trial class at R$ 160, the monthly plan at R$ 460 highlighted and open studio at R$ 640, each with what it includes and a button.',
    'case7.s4.c': 'On a phone',
    'case7.s4.alt': 'Three phone screens: the top of the page, the firing steps and the plans.',
    'case8.shots': 'Lia 2.0 screenshots',
    'case8.s1.c': 'Books the slot in the chat',
    'case8.s1.alt': 'The Lia panel: on the left, five fictional customers of a beauty studio; in the middle, Camila’s WhatsApp chat, where Lia checks the calendar and confirms a facial; on the right, the calendar with the new appointment.',
    'case8.s2.c': 'Finds and moves an appointment',
    'case8.s2.alt': 'Diego’s conversation: Lia finds the haircut booked for Wednesday, moves it to Tuesday at 3 pm and shows the summary; the calendar beside it already has the new date.',
    'case8.s3.c': 'Respects the 24-hour notice',
    'case8.s3.alt': 'Tiago’s conversation, where he asks to cancel a same-day appointment: Lia calls the team, and the panel shows the reason, a cancellation with less than 24 hours’ notice.',
    'case8.s4.c': 'Hands complaints to the team',
    'case8.s4.alt': 'Renata’s conversation, where she complains about her nail polish: Lia says she will call someone from the team, stops replying and the status changes to Waiting for attendant.',
    'case8.s5.c': 'On a phone',
    'case8.s5.alt': 'Three phone screens of the panel: Camila’s booking, Tiago’s cancellation handed to the team and the details of Diego’s conversation.',
    'case4.kind': 'Windows app that follows Claude Code',
    'case4.d': 'An island at the top of the screen shows, live, what the coding agent is doing and lets you approve permission requests without going back to the terminal. It also controls Windows media and has an assistant, a focus timer, clipboard history and notes. Since it is a desktop app, there is no browser demo: the code and the installer are on GitHub.',
    'case1.t': 'Website template',
    'case1.kind': 'Websites for neighborhood shops',
    'case1.d': 'A single configuration file becomes a complete website: a menu with ordering over WhatsApp, opening hours with an open/closed notice, FAQs, a map and the image shown when the link is shared. Both demos below come from the same template: the Sol da Vila bakery and the Roda Livre bike repair shop.',
    'case2.t': 'Site auditor',
    'case2.kind': 'Diagnostic tool for small businesses',
    'case2.d': 'Analyzes a page and scores Google and meta tags, local SEO, accessibility and speed. It explains in plain language how to fix each problem, shows how many points each fix adds and builds a report ready to send to the client. Pictured: the report for this very website.',
    'case3.t': 'Course platform',
    'case3.kind': 'E-learning pilot: prototype and WordPress theme',
    'case3.d': 'A clickable model of an online course platform, built for approval: home page, course, enrollment, student dashboard and lesson, with progress updating across every screen. The same interface became a WordPress theme for Tutor LMS, tested on desktop, tablet and phone. Name, courses and students are placeholders or fictional.',
    'case5.alt': 'Home screen of the Yakisoba Lucky prototype: dark background with a bowl of yakisoba front and center.',
    'case5.kind': 'Restaurant website prototype',
    'case5.d': 'Seven pages: home, menu, product, cart, checkout, confirmation and the design system page.',
    'case6.alt': 'Top of the Feirinha landing page: the headline “Saiba onde tem feira hoje e quando começa a xepa” (find out where the street market is today and when the xepa starts), two buttons and the first blocks, with the markets open now and the xepa alert.',
    'case6.kind': 'Landing page for a street-market app',
    'case6.d': 'A page for a fictional app that finds street markets: what is open now, the week’s schedule by day, the xepa alert and an email waitlist. Markets and times are sample data.',
    'case7.kind': 'Landing page for a ceramics studio',
    'case7.d': 'A page for a fictional ceramics studio: wheel and hand-building classes, the steps of the two firings, glazes, three plans and frequently asked questions. Prices and classes are sample data.',
    'case9.shots': 'Booking screenshots',
    'case9.s1.c': 'Home page with the next free slot',
    'case9.s1.alt': 'Home page of Estúdio Exemplo, a fictional beauty studio: the headline “Seu momento de cuidado, sem fila e sem espera.” (your time for self-care, no lines and no waiting), the Book and See services buttons, and a card with the next free slot and opening hours.',
    'case9.s2.c': 'Calendar showing only days with free slots',
    'case9.s2.alt': 'The Date and time step: a December calendar where only days with free slots can be picked, the day’s available times split into morning, afternoon and evening, and a summary with service, date, time and price.',
    'case9.s3.c': 'Fields checked as you type',
    'case9.s3.alt': 'The Your details step: the name shows as valid, while the incomplete phone number and email show red error messages explaining the right format.',
    'case9.s4.c': 'Confirmation with a calendar file',
    'case9.s4.alt': 'The confirmation screen: “Pedido de agendamento registrado!” (booking request received), the request code, a summary with service, date, time, price, name and address, and the Add to calendar (.ics) and Send via WhatsApp buttons.',
    'case9.s5.c': 'Admin area with the requests',
    'case9.s5.alt': 'The demo admin area: totals for all requests, upcoming appointments, today’s appointments and expected revenue, and a table with the booking that was made and a Cancel button.',
    'case9.s6.c': 'On a phone',
    'case9.s6.alt': 'Three phone screens: the home page, the calendar with the times and the request confirmation.',
    'case9.t': 'Booking',
    'case9.kind': 'Landing page with booking for service businesses',
    'case9.d': 'A prototype to pitch to salons, studios and clinics: clients pick a service, see only the free days and times, fill in their details with instant validation and get a confirmation with a calendar file. Times come from opening hours, breaks, each service’s length and the gap between appointments, all in a single configuration file. It also has a demo admin area. The business and data are fictional.',
    'case12.shots': 'Olmira screenshots',
    'case12.s1.c': 'Home page with the open jar',
    'case12.s1.alt': 'Olmira home page: the brand name in huge letters behind a glass and copper cream jar with its lid floating open, and the Conhecer a linha (see the range) button.',
    'case12.s2.c': 'Shop with filters',
    'case12.s2.alt': 'The Loja (shop) page: filters by category and skin type, sorting and the first products of the range on light photos.',
    'case12.s3.c': 'Product page',
    'case12.s3.alt': 'The Aurora serum page: a peach dropper bottle, the R$ 329.00 price, quantity, the add-to-bag button and tabs for description, directions and ingredients.',
    'case12.s4.c': 'Side bag with shipping and coupon',
    'case12.s4.alt': 'The bag open on the side of the screen with two products, postcode and coupon fields, and a R$ 718.00 subtotal.',
    'case12.s5.c': 'The full range, modelled in 3D',
    'case12.s5.alt': 'The six Olmira products together: peach and amber glass bottles, cream packaging and copper caps.',
    'case12.s6.c': 'On a phone',
    'case12.s6.alt': 'Three phone screens: the home page, the Véspera cream page and the bag.',
    'case12.kind': 'Online cosmetics store',
    'case12.d': 'A complete online store for a fictional cosmetics brand: the jar lid turns and lifts away as you scroll, the shop has filters and search, and the bag works out shipping and coupons through to a simulated checkout that never asks for card details. The six products were modelled in 3D for the project. Prices and reviews are samples.',
    'case13.shots': 'Prumo e Cota screenshots',
    'case13.s1.c': 'Home page',
    'case13.s1.alt': 'Prumo e Cota home page: the headline “Sua reforma com escopo, prazo e preço no papel antes de começar” (your renovation with scope, timeline and price on paper before it starts), the estimate and WhatsApp buttons, and a kitchen photo with dimension lines.',
    'case13.s2.c': 'Estimator, question 1 of 5',
    'case13.s2.alt': 'The cost estimator on the first of five questions, “Que reforma você quer fazer?” (what do you want to renovate?), with seven options.',
    'case13.s3.c': 'Estimate with price and timeline',
    'case13.s3.alt': 'The estimator result: R$ 17,100 to R$ 24,300, a 4 to 5 week timeline, and buttons to send it by form or WhatsApp.',
    'case13.s4.c': 'Projects with filters',
    'case13.s4.alt': 'The Obras (projects) page with filters by service and neighbourhood and cards showing a photo, area and timeline.',
    'case13.s5.c': 'Before-and-after comparison',
    'case13.s5.alt': 'A bathroom project page with the slider: half of the drawing shows the bathroom before, with mould and cracked tiles, and half after the work.',
    'case13.s6.c': 'On a phone',
    'case13.s6.alt': 'Three phone screens: the home page, the estimate and a project.',
    'case13.kind': 'Website with a cost estimator for a renovation company',
    'case13.d': 'A website for a fictional renovation company in Porto Alegre. A five-question estimator returns a price range and timeline, and the summary goes out by form or WhatsApp. It has service pages that say what is included, eight projects with filters and a before-and-after slider. Projects and prices are samples.',
    'case14.shots': 'Pousada Vento Leste screenshots',
    'case14.s1.c': 'Home page',
    'case14.s1.alt': 'Pousada Vento Leste home page: the headline “Pousada pé na areia a 300 m da Praia da Ribeira” (beachside guesthouse 300 m from Ribeira beach), a date search and an illustration of a house among palm trees.',
    'case14.s2.c': 'Suites with nightly prices',
    'case14.s2.alt': 'The Suítes page: Suíte Mar with capacity, amenities, a rate from R$ 620 per night and the book-this-suite button.',
    'case14.s3.c': 'Booking request with an estimate',
    'case14.s3.alt': 'A booking request for four nights in Suíte Mar and, beside it, the summary with a R$ 2,480 estimate.',
    'case14.s4.c': 'Travel guide',
    'case14.s4.alt': 'The Itacaré guide with three articles: when to go, how to get there, and easy trails and beaches.',
    'case14.s5.c': 'Behind-the-SEO panel',
    'case14.s5.alt': 'The behind-the-scenes panel open over the suites page, listing what was done for search engines.',
    'case14.s6.c': 'On a phone',
    'case14.s6.alt': 'Three phone screens: the home page, Suíte Mar and the booking request.',
    'case14.kind': 'Guesthouse website with booking requests',
    'case14.d': 'A website for a fictional guesthouse in Itacaré, prepared for Google search and AI assistants. It has suites with prices, booking requests with an instant estimate and a travel guide with three articles. The “Bastidores do SEO” (behind the SEO) panel shows the data search engines read on each page.',
    'case15.shots': 'Varanda Consultoria screenshots',
    'case15.s1.c': 'Home page',
    'case15.s1.alt': 'Varanda home page: the headline “Mais reservas diretas para hotéis e pousadas independentes” (more direct bookings for independent hotels and guesthouses), two buttons and an illustration of a house with arches.',
    'case15.s2.c': 'Services explained',
    'case15.s2.alt': 'The Serviços (services) page: revenue management and online distribution, each with a description and a list of deliverables.',
    'case15.s3.c': 'Event page',
    'case15.s3.alt': 'The Encontro Varanda 2027 event page on a dark green background, with date, time, venue, live stream and the sign-up button.',
    'case15.s4.c': 'Event sign-up',
    'case15.s4.alt': 'The sign-up form filled in with sample data, with in-person and online options.',
    'case15.s5.c': 'Behind-the-SEO panel',
    'case15.s5.alt': 'The behind-the-scenes panel open over the event page, listing what was done for search engines.',
    'case15.s6.c': 'On a phone',
    'case15.s6.alt': 'Three phone screens: the home page, the event page and the sign-up form.',
    'case15.kind': 'Consultancy website with an event page',
    'case15.d': 'A website for a fictional hotel consultancy, with service pages, frequently asked questions and an event with sign-up. Its text and company data are structured for Google and AI assistants, and each sign-up records which campaign the person came from. The “Bastidores do SEO” (behind the SEO) panel shows how it works.',
    'case10.shots': 'Coleta screenshots',
    'case10.s1.c': '“Paper office” design system',
    'case10.s1.alt': 'Top of the Coleta component reference on a paper-colored background: the title in a serif font, the section menu on the left and color swatches with their name and use (paper, surfaces, ink, action green and the stamp color for each status).',
    'case10.s2.c': 'Pending map: whoever holds up the month comes first',
    'case10.s2.alt': 'Pending-documents map: six fictional clients, one per row, each with small colored squares for the month’s documents (red late, ochre awaiting review, green reviewed, dashed due), the count of resolved items and a stamp such as ATRASADO (late) or EM DIA (up to date).',
    'case10.s3.c': 'Folder tabs and ledger table',
    'case10.s3.alt': 'Folder tabs for November, October and September 2026, the open tab’s sheet with three documents and their status stamps, and below it the ledger table with file names, dates and amounts in a monospaced font.',
    'case10.s4.c': 'Dark mode, with contrast checked by tests',
    'case10.s4.alt': 'The same pending-documents map in dark mode, on a charcoal background, with the status colors lightened to keep the contrast.',
    'case10.s5.c': 'Client area on a phone',
    'case10.s5.alt': 'Three phone screens of the client area: the sentence “Faltam 3 de 4 documentos de novembro.” (3 of 4 November documents left) with the document list, a returned document with the reason and a Send corrected file button, and the file upload area in dark mode.',
    'case10.t': 'Coleta',
    'case10.kind': 'SaaS for accounting firms · in progress',
    'case10.d': 'A system for accounting firms to request, receive and organize each client’s monthly documents, without chasing them one by one on WhatsApp. It is being built in nine stages; the first, done, is the “paper office” design system: colors, type and spacing as tokens, light and dark themes, and the component reference, with the pending-documents map, status stamps, folder tabs, a ledger table and a client area designed for phones. The contrast of every color is checked by tests (WCAG AA). Firms and clients are fictional. The interface is in Portuguese.',
    'case11.shots': 'Aprova screenshots',
    'case11.s1.c': 'Comments pinned to the exact spot on the image',
    'case11.s1.alt': 'The Aprova review screen: a fictional bakery layout on a grey background, with crop marks in the corners and numbered red pins; a thin line links pin 1 to the open comment in the side list, above the Pedir ajustes (request changes) and Aprovar esta versão (approve this version) buttons.',
    'case11.s2.c': 'Client and studio side by side, in real time',
    'case11.s2.alt': 'Two-sided demo: on the left, the client area with the layout and comments; on the right, the studio dashboard, where the comment the client just wrote already shows up.',
    'case11.s3.c': 'Comparing versions with a slider',
    'case11.s3.alt': 'Two versions of the bakery home page overlaid and split by a vertical line: v1 on the left, with a smaller title and pale text; v2 on the right, with a larger title and darker text.',
    'case11.s4.c': 'Studio dashboard: pieces by status',
    'case11.s4.alt': 'Studio dashboard with four columns (waiting for client, changes requested, in progress and approved), each piece with a thumbnail, version and number of open comments, and below them the open comments by assignee.',
    'case11.s5.c': 'PDF approval receipt',
    'case11.s5.alt': 'Approval receipt drawn as a printer’s proof sheet, with crop and registration marks, the layout thumbnail, a green stamp saying version 3 was approved with date and time, and the approver’s details.',
    'case11.s6.c': 'On a phone: client, team and dashboard',
    'case11.s6.alt': 'Three phone screens: the client area with the layout and the approve and request changes buttons, the same piece as seen by the team, and the studio dashboard with pieces by status.',
    'case11.t': 'Aprova',
    'case11.kind': 'SaaS for layout review and approval',
    'case11.d': 'A system for designers and agencies to share layouts by link and get comments on the exact spot of the image, with no account for the client. Every upload becomes a version, and versions can be compared. On approval the version locks, and a PDF receipt records who approved, when and which file. It has a real-time dashboard, email notices, plans with limits, and isolation between studios checked by tests. The demo opens the review screen as the client: comment, request changes or approve. Nothing leaves your browser. The full system, with database and queue, is on GitHub. Studio, clients and layouts are fictional. The interface is in Portuguese.',
    'about.title': 'About me',
    'about.lead': 'I work with clients in Brazil and abroad, in Portuguese and in English.',
    'about.roberto.role': 'Web and Software Developer',
    'about.roberto.d': 'I build websites and software, from the first sketch to launch, and take care of performance, security and testing.',
    'process.title': 'How I work',
    'step1.t': 'Conversation',
    'step1.d': 'I learn about your goal, your audience and your deadline.',
    'step2.t': 'Design',
    'step2.d': 'I design the screens and show them to you. You approve them before a single line of code is written.',
    'step3.t': 'Code',
    'step3.d': 'I build the project and test it on phones and computers.',
    'step4.t': 'Launch',
    'step4.d': 'I publish the project and show you how to update it.',
    'contact.title': 'Let’s talk about your project',
    'contact.lead': 'Tell me what you need and I will reply by email.',
    'contact.emailLabel': 'Email',
    'contact.copy': 'Copy email',
    'contact.insta': 'Instagram:',
    'form.name': 'Name',
    'form.email': 'Your email',
    'form.msg': 'About the project',
    'form.msgPh': 'What do you want to build? By when?',
    'form.submit': 'Send message',
    'nf.meta': 'Page not found — Bit & Traço',
    'nf.title': 'Page not found.',
    'nf.lead': 'The address may be wrong or the page may have moved. Go back to the home page to see my work.',
    'nf.cta': 'Back to home',
    'footer.credit': 'Roberto, web and software developer',
    'theme.toLight': 'Switch to light theme',
    'theme.toDark': 'Switch to dark theme',
    'anim.pause': 'Pause background animation',
    'anim.play': 'Resume background animation',
    'copy.ok': 'Email copied.',
    'copy.fail': 'Could not copy. Select the address and copy it manually.',
    'whats.aria': 'Chat on WhatsApp',
    'whats.msg': 'Hi! I found you through the Bit & Traço website and would like to talk about a project.',
    'buy.msg': 'Hi! I’d like to buy a project like this one: {projeto}',
    'form.errRequired': 'Fill in this field.',
    'form.errEmail': 'Enter a valid email, like name@example.com.',
    'form.sending': 'Sending…',
    'form.ok': 'Message sent. I will reply by email.',
    'form.fail': 'Could not send. Try again or write to the email beside it.',
    'form.noEndpoint': 'The form is not active yet. Write directly to the email beside it.'
  };

  var root = document.documentElement;
  var PT = {};
  Object.keys(PT_JS).forEach(function (k) { PT[k] = PT_JS[k]; });

  var textEls = Array.prototype.slice.call(document.querySelectorAll('[data-i18n]'));
  var attrEls = Array.prototype.slice.call(document.querySelectorAll('[data-i18n-attr]'));

  function pairs(el) {
    return el.getAttribute('data-i18n-attr').split(',').map(function (p) {
      var i = p.indexOf(':');
      return [p.slice(0, i).trim(), p.slice(i + 1).trim()];
    });
  }

  // Guarda o português que já está no HTML.
  textEls.forEach(function (el) { PT[el.getAttribute('data-i18n')] = el.textContent; });
  attrEls.forEach(function (el) {
    pairs(el).forEach(function (p) { PT[p[1]] = el.getAttribute(p[0]); });
  });

  var lang = 'pt';

  function t(key) {
    var dict = lang === 'en' ? EN : PT;
    return Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : key;
  }

  function apply() {
    root.lang = lang === 'en' ? 'en' : 'pt-BR';
    textEls.forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    attrEls.forEach(function (el) {
      pairs(el).forEach(function (p) { el.setAttribute(p[0], t(p[1])); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-msg]'), function (el) {
      el.textContent = t(el.getAttribute('data-msg'));
    });
    document.dispatchEvent(new CustomEvent('bt:langchange'));
  }

  function setLang(next) {
    if (next !== 'pt' && next !== 'en') return;
    lang = next;
    try { localStorage.setItem('bt-lang', next); } catch (e) { /* ignora */ }
    apply();
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
  });

  var initial = null;
  try { initial = localStorage.getItem('bt-lang'); } catch (e) { /* ignora */ }
  // Sem escolha salva, o site abre em português, qualquer que seja o idioma do navegador.
  if (initial !== 'pt' && initial !== 'en') initial = 'pt';

  window.BT = { t: t, getLang: function () { return lang; } };
  lang = initial;
  if (lang === 'en') { apply(); } else { document.dispatchEvent(new CustomEvent('bt:langchange')); }
})();
