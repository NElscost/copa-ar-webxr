export type Locale = "en" | "pt" | "es" | "fr";

const en = {
  checking: "Checking WebXR capabilities…", connecting: "CONNECTING TO SUPABASE", syncing: "SYNCING MATCH",
  loading: "LOADING PLAYBACK", ready: "PLAYBACK READY", noPlayback: "NO PLAYBACK DATA", unavailable: "SUPABASE UNAVAILABLE",
  liveData: "LIVE DATA", waiting: "WAITING FOR MATCH", updated: "UPDATED NOW",
  brandAria: "Copa AR home", eyebrow: "THE WORLD CUP ON YOUR TABLE", headlineA: "The stadium enters", headlineB: "your room.",
  lede: "A mixed-reality football experience built for Meta Quest 3. No installation: open, place and watch.",
  arActive: "AR MODE ACTIVE", enterAr: "ENTER PASSTHROUGH", howTo: "HOW TO USE", matchPicker: "MATCH FOR PLAYBACK",
  previewAria: "Three-dimensional pitch preview", step1: "Open on Quest", step1p: "Open this HTTPS page in Meta Quest Browser.",
  step2: "Find the table", step2p: "Enter passthrough and move your head until the green reticle appears.",
  step3: "Place it", step3p: "Pull the trigger. A WebXR Anchor will keep the pitch attached to the surface.",
  home: "HOME", away: "AWAY", anchored: "PITCH ANCHORED • SCOREBOARD IN MATCH CONTROL", searching: "SEARCHING FOR A SURFACE",
  placed: "Pitch placed. Hit-test has stopped for this session.", anchor: "Pitch fixed with a WebXR Anchor.",
  noAnchor: "Pitch placed with hit-test; anchors are unavailable in this session.",
  placementHelp: "Move your head until the circle appears on the table. Pull the trigger to place the pitch.",
  sessionEnded: "Session ended. You can enter again.", startError: "Could not start. Open via HTTPS in Meta Quest Browser and allow XR access.",
  questReady: "Quest detected. Enter passthrough to place the pitch.", unsupported: "This browser does not support WebXR AR. Use Meta Quest Browser.",
  preview: "3D preview active. For AR, open this address in Meta Quest Browser.",
  matchControl: "MATCH CONTROL", liveTempo: "LIVE TEMPO", teamStats: "TEAM STATS", heatmap: "ACTIVITY HEATMAP",
  eventFlow: "EVENT STREAM", impactPlayer: "IMPACT PLAYER", discipline: "DISCIPLINE", waitingEvents: "WAITING FOR EVENTS",
  substitutions: "SUB.", goal: "GOAL", team: "TEAM", substitution: "SUBSTITUTION", out: "OUT", in: "IN",
  playerIn: "PLAYER COMING IN", playerOut: "PLAYER GOING OUT",
  creditTitle: "Built on an open-source initiative",
  credit: "Special thanks to Daisuke Shukert, creator of the original AR World Cup project. This WebXR adaptation was only possible because he shared the idea and source code with the community.",
  originalProject: "VIEW ORIGINAL PROJECT",
};

export type CopyKey = keyof typeof en;

const translations: Record<Locale, Partial<Record<CopyKey, string>>> = {
  en,
  pt: {
    checking: "Verificando os recursos WebXR…", connecting: "CONECTANDO AO SUPABASE", syncing: "SINCRONIZANDO PARTIDA",
    loading: "CARREGANDO PLAYBACK", ready: "PLAYBACK PRONTO", noPlayback: "SEM DADOS DE PLAYBACK", unavailable: "SUPABASE INDISPONÍVEL",
    liveData: "DADOS AO VIVO", waiting: "AGUARDANDO PARTIDA", updated: "ATUALIZADO AGORA",
    brandAria: "Início Copa AR", eyebrow: "A COPA NA SUA MESA", headlineA: "O estádio entra", headlineB: "na sua sala.",
    lede: "Uma experiência de futebol em realidade mista feita para o Meta Quest 3. Sem instalar: abra, posicione e acompanhe.",
    arActive: "MODO AR ATIVO", enterAr: "ENTRAR EM PASSTHROUGH", howTo: "COMO USAR", matchPicker: "PARTIDA PARA PLAYBACK",
    previewAria: "Prévia tridimensional do campo", step1: "Abra no Quest", step1p: "Acesse esta página HTTPS usando o Meta Quest Browser.",
    step2: "Encontre a mesa", step2p: "Entre em passthrough e mova a cabeça até o retículo verde aparecer.",
    step3: "Posicione", step3p: "Aperte o gatilho. Um WebXR Anchor manterá o campo preso à superfície.",
    home: "CASA", away: "FORA", anchored: "CAMPO ANCORADO • PLACAR NO CONTROLE DA PARTIDA", searching: "PROCURANDO SUPERFÍCIE",
    placed: "Campo posicionado. O hit-test foi encerrado.", anchor: "Campo fixado com WebXR Anchor.", noAnchor: "Campo posicionado; anchor indisponível.",
    placementHelp: "Mova a cabeça até o círculo aparecer sobre a mesa. Aperte o gatilho.", sessionEnded: "Sessão encerrada. Você pode entrar novamente.",
    startError: "Não foi possível iniciar. Abra por HTTPS no Meta Quest Browser e permita XR.", questReady: "Quest detectado. Entre no passthrough para posicionar.",
    unsupported: "Este navegador não oferece WebXR AR. Use o Meta Quest Browser.", preview: "Prévia 3D ativa. Para AR, abra no Meta Quest Browser.",
    matchControl: "CONTROLE DA PARTIDA", liveTempo: "RITMO AO VIVO", teamStats: "ESTATÍSTICAS", heatmap: "MAPA DE ATIVIDADE",
    eventFlow: "FLUXO DE EVENTOS", impactPlayer: "JOGADOR DE IMPACTO", discipline: "DISCIPLINA", waitingEvents: "AGUARDANDO EVENTOS",
    substitutions: "SUB.", goal: "GOL", team: "TIME", substitution: "SUBSTITUIÇÃO", out: "SAI", in: "ENTRA",
    playerIn: "JOGADOR ENTRANDO", playerOut: "JOGADOR SAINDO", creditTitle: "Construído a partir de uma iniciativa open source",
    credit: "Agradecimento especial a Daisuke Shukert, criador do projeto original AR World Cup. Esta adaptação WebXR só foi possível porque ele compartilhou a ideia e o código com a comunidade.",
    originalProject: "VER PROJETO ORIGINAL",
  },
  es: {
    checking: "Comprobando WebXR…", connecting: "CONECTANDO A SUPABASE", syncing: "SINCRONIZANDO PARTIDO", loading: "CARGANDO REPRODUCCIÓN",
    ready: "REPRODUCCIÓN LISTA", noPlayback: "SIN DATOS", unavailable: "SUPABASE NO DISPONIBLE", liveData: "DATOS EN VIVO",
    waiting: "ESPERANDO PARTIDO", updated: "ACTUALIZADO", brandAria: "Inicio Copa AR", eyebrow: "EL MUNDIAL EN TU MESA",
    headlineA: "El estadio entra", headlineB: "en tu sala.", lede: "Una experiencia de fútbol en realidad mixta para Meta Quest 3. Abre, coloca y disfruta.",
    arActive: "MODO AR ACTIVO", enterAr: "ENTRAR EN PASSTHROUGH", howTo: "CÓMO USAR", matchPicker: "PARTIDO PARA REPRODUCCIÓN",
    previewAria: "Vista 3D del campo", step1: "Abre en Quest", step1p: "Abre esta página HTTPS en Meta Quest Browser.",
    step2: "Encuentra la mesa", step2p: "Mueve la cabeza hasta que aparezca el círculo verde.", step3: "Coloca el campo",
    step3p: "Pulsa el gatillo. Un WebXR Anchor mantendrá el campo fijado.", home: "LOCAL", away: "VISITANTE",
    anchored: "CAMPO ANCLADO • MARCADOR EN EL CONTROL", searching: "BUSCANDO SUPERFICIE", placed: "Campo colocado. Hit-test finalizado.",
    anchor: "Campo fijado con WebXR Anchor.", noAnchor: "Campo colocado; anchor no disponible.", placementHelp: "Mueve la cabeza hasta ver el círculo. Pulsa el gatillo.",
    sessionEnded: "Sesión finalizada.", startError: "No se pudo iniciar. Usa Meta Quest Browser y permite XR.", questReady: "Quest detectado. Entra en passthrough.",
    unsupported: "Este navegador no admite WebXR AR.", preview: "Vista 3D activa. Para AR, usa Meta Quest Browser.",
    matchControl: "CONTROL DEL PARTIDO", liveTempo: "RITMO EN VIVO", teamStats: "ESTADÍSTICAS", heatmap: "MAPA DE ACTIVIDAD",
    eventFlow: "EVENTOS", impactPlayer: "JUGADOR CLAVE", discipline: "DISCIPLINA", waitingEvents: "ESPERANDO EVENTOS",
    substitutions: "CAMB.", goal: "GOL", team: "EQUIPO", substitution: "SUSTITUCIÓN", out: "SALE", in: "ENTRA",
    playerIn: "JUGADOR QUE ENTRA", playerOut: "JUGADOR QUE SALE", creditTitle: "Creado a partir de una iniciativa open source",
    credit: "Gracias a Daisuke Shukert, creador del proyecto original AR World Cup. Esta adaptación WebXR fue posible porque compartió la idea y el código con la comunidad.",
    originalProject: "VER PROYECTO ORIGINAL",
  },
  fr: {
    checking: "Vérification de WebXR…", connecting: "CONNEXION À SUPABASE", syncing: "SYNCHRONISATION", loading: "CHARGEMENT DU REPLAY",
    ready: "REPLAY PRÊT", noPlayback: "AUCUNE DONNÉE", unavailable: "SUPABASE INDISPONIBLE", liveData: "DONNÉES EN DIRECT",
    waiting: "EN ATTENTE DU MATCH", updated: "MIS À JOUR", brandAria: "Accueil Copa AR", eyebrow: "LA COUPE DU MONDE SUR VOTRE TABLE",
    headlineA: "Le stade entre", headlineB: "dans votre salon.", lede: "Une expérience de football en réalité mixte pour Meta Quest 3. Ouvrez, placez et regardez.",
    arActive: "MODE AR ACTIF", enterAr: "ENTRER EN PASSTHROUGH", howTo: "MODE D’EMPLOI", matchPicker: "MATCH À REVOIR",
    previewAria: "Aperçu 3D du terrain", step1: "Ouvrez sur Quest", step1p: "Ouvrez cette page HTTPS dans Meta Quest Browser.",
    step2: "Trouvez la table", step2p: "Bougez la tête jusqu’à voir le réticule vert.", step3: "Placez le terrain",
    step3p: "Appuyez sur la gâchette. Un WebXR Anchor fixera le terrain.", home: "DOM.", away: "EXT.",
    anchored: "TERRAIN ANCRÉ • SCORE DANS LE CONTRÔLE", searching: "RECHERCHE D’UNE SURFACE", placed: "Terrain placé. Hit-test terminé.",
    anchor: "Terrain fixé avec WebXR Anchor.", noAnchor: "Terrain placé ; anchor indisponible.", placementHelp: "Bougez la tête jusqu’au cercle, puis appuyez.",
    sessionEnded: "Session terminée.", startError: "Impossible de démarrer. Utilisez Meta Quest Browser et autorisez XR.", questReady: "Quest détecté. Passez en passthrough.",
    unsupported: "Ce navigateur ne prend pas en charge WebXR AR.", preview: "Aperçu 3D actif. Pour l’AR, utilisez Meta Quest Browser.",
    matchControl: "CONTRÔLE DU MATCH", liveTempo: "RYTHME EN DIRECT", teamStats: "STATISTIQUES", heatmap: "CARTE D’ACTIVITÉ",
    eventFlow: "FIL DES ÉVÉNEMENTS", impactPlayer: "JOUEUR CLÉ", discipline: "DISCIPLINE", waitingEvents: "EN ATTENTE",
    substitutions: "REMPL.", goal: "BUT", team: "ÉQUIPE", substitution: "REMPLACEMENT", out: "SORT", in: "ENTRE",
    playerIn: "JOUEUR ENTRANT", playerOut: "JOUEUR SORTANT", creditTitle: "Issu d’une initiative open source",
    credit: "Merci à Daisuke Shukert, créateur du projet AR World Cup original. Cette adaptation WebXR a été possible grâce au partage de son idée et de son code source.",
    originalProject: "VOIR LE PROJET ORIGINAL",
  },
};

export const ui = (locale: Locale, key: CopyKey) => translations[locale][key] ?? en[key];

export const translateEvent = (value: string | null | undefined, locale: Locale) => {
  if (!value || locale === "en") return value ?? "";
  const lists: Record<Exclude<Locale, "en">, Array<[RegExp, string]>> = {
    pt: [[/FULL TIME/gi, "FIM DE JOGO"], [/HALF TIME/gi, "INTERVALO"], [/SUBSTITUTION/gi, "SUBSTITUIÇÃO"], [/YELLOW CARD/gi, "CARTÃO AMARELO"], [/RED CARD/gi, "CARTÃO VERMELHO"], [/GOAL KICK/gi, "TIRO DE META"], [/GOAL/gi, "GOL"], [/FREE KICK/gi, "TIRO LIVRE"], [/CORNER/gi, "ESCANTEIO"], [/OFFSIDE/gi, "IMPEDIMENTO"], [/FOUL/gi, "FALTA"], [/SHOT BLOCKED/gi, "CHUTE BLOQUEADO"], [/SHOT MISSED/gi, "CHUTE PARA FORA"], [/SHOT/gi, "CHUTE"], [/SAVE/gi, "DEFESA"], [/PENALTY/gi, "PÊNALTI"]],
    es: [[/FULL TIME/gi, "FINAL"], [/HALF TIME/gi, "DESCANSO"], [/SUBSTITUTION/gi, "SUSTITUCIÓN"], [/YELLOW CARD/gi, "TARJETA AMARILLA"], [/RED CARD/gi, "TARJETA ROJA"], [/GOAL KICK/gi, "SAQUE DE META"], [/GOAL/gi, "GOL"], [/FREE KICK/gi, "TIRO LIBRE"], [/CORNER/gi, "CÓRNER"], [/OFFSIDE/gi, "FUERA DE JUEGO"], [/FOUL/gi, "FALTA"], [/SHOT/gi, "TIRO"], [/SAVE/gi, "PARADA"], [/PENALTY/gi, "PENALTI"]],
    fr: [[/FULL TIME/gi, "FIN DU MATCH"], [/HALF TIME/gi, "MI-TEMPS"], [/SUBSTITUTION/gi, "REMPLACEMENT"], [/YELLOW CARD/gi, "CARTON JAUNE"], [/RED CARD/gi, "CARTON ROUGE"], [/GOAL KICK/gi, "SIX MÈTRES"], [/GOAL/gi, "BUT"], [/FREE KICK/gi, "COUP FRANC"], [/OFFSIDE/gi, "HORS-JEU"], [/FOUL/gi, "FAUTE"], [/SHOT/gi, "TIR"], [/SAVE/gi, "ARRÊT"], [/PENALTY/gi, "PENALTY"]],
  };
  return lists[locale].reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), value);
};
