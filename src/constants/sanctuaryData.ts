import type {
  CardStyleMeta,
  CategoryTemplateGroup,
  ComfortItem,
  FeelingId,
  FeelingMeta,
  LetterItem,
} from '../types/sanctuary';

export const BRAND_NAME = 'Conversa Divina';
export const BRAND_DOMAIN = 'conversadivina.com';
export const BRAND_TAGLINE = 'Deixe seu coração aqui. Leve um carinho para alguém.';
export const DEFAULT_ANON_AUTHOR = 'Um coração por aqui';

export const SANCTUARY_HERO_IMAGE = '/src/assets/images/sanctuary_hero_arches_1797281458241.jpg';

export const LIMITS = {
  LETTER_MESSAGE_MAX: 500,
  COMFORT_MESSAGE_MAX: 400,
  ENVELOPE_MESSAGE_MAX: 420,
  AUTHOR_NAME_MAX: 48,
  RECIPIENT_NAME_MAX: 60,
  SENDER_NAME_MAX: 60,
  JOURNAL_FIELD_MAX: 800,
  REPORT_DETAILS_MAX: 300,
} as const;

export const FEELINGS: Record<FeelingId, FeelingMeta> = {
  grato: {
    id: 'grato',
    label: 'Grato',
    filterLabel: 'Gratidão',
    shortPrompt: 'Algo simples pelo qual seu coração agradece hoje…',
    accentHex: '#B58E4F',
    softBgHex: '#FAF5EB',
    glowRgba: 'rgba(208, 170, 99, 0.24)',
    secondaryGlowRgba: 'rgba(181, 142, 79, 0.12)',
    borderHex: 'rgba(181, 142, 79, 0.34)',
    textHex: '#7A5B26',
  },
  ansioso: {
    id: 'ansioso',
    label: 'Ansioso',
    filterLabel: 'Ansiedade',
    shortPrompt: 'O que tem acelerado seus pensamentos neste momento…',
    accentHex: '#6F6894',
    softBgHex: '#F4F2F8',
    glowRgba: 'rgba(134, 122, 178, 0.22)',
    secondaryGlowRgba: 'rgba(111, 104, 148, 0.11)',
    borderHex: 'rgba(111, 104, 148, 0.32)',
    textHex: '#4E4770',
  },
  desanimado: {
    id: 'desanimado',
    label: 'Desanimado',
    filterLabel: 'Desânimo',
    shortPrompt: 'Se quiser, partilhe o cansaço que tem carregado…',
    accentHex: '#4E6685',
    softBgHex: '#F0F3F7',
    glowRgba: 'rgba(84, 114, 152, 0.22)',
    secondaryGlowRgba: 'rgba(42, 68, 107, 0.12)',
    borderHex: 'rgba(78, 102, 133, 0.32)',
    textHex: '#2F4663',
  },
  saudade: {
    id: 'saudade',
    label: 'Com saudade',
    filterLabel: 'Saudade',
    shortPrompt: 'De quem ou de qual tempo seu coração sente falta…',
    accentHex: '#A66A77',
    softBgHex: '#FAF2F4',
    glowRgba: 'rgba(186, 124, 137, 0.22)',
    secondaryGlowRgba: 'rgba(166, 106, 119, 0.11)',
    borderHex: 'rgba(166, 106, 119, 0.32)',
    textHex: '#7A424E',
  },
  coragem: {
    id: 'coragem',
    label: 'Precisando de coragem',
    filterLabel: 'Coragem',
    shortPrompt: 'Qual passo ou decisão pede força e serenidade hoje…',
    accentHex: '#5A7A64',
    softBgHex: '#F1F6F2',
    glowRgba: 'rgba(104, 146, 117, 0.22)',
    secondaryGlowRgba: 'rgba(90, 122, 100, 0.11)',
    borderHex: 'rgba(90, 122, 100, 0.32)',
    textHex: '#3B5944',
  },
};

export const FEELING_LIST: FeelingMeta[] = [
  FEELINGS.grato,
  FEELINGS.ansioso,
  FEELINGS.desanimado,
  FEELINGS.saudade,
  FEELINGS.coragem,
];

export const COMFORT_STARTERS: string[] = [
  'Não sei exatamente como você está se sentindo, mas…',
  'Espero que hoje você encontre…',
  'Uma coisa que gostaria de te lembrar…',
];

export const CARD_STYLES: CardStyleMeta[] = [
  {
    id: 'luz-amanhecer',
    name: 'Luz do amanhecer',
    subtitle: 'Papel artesanal em marfim e claridade dourada da manhã',
    imageUrl: '/src/assets/images/card_style_dawn_1797281461009.jpg',
    isDark: false,
    bgFallback: 'linear-gradient(160deg, #FBF6EA 0%, #F5EBDD 55%, #EFE6D8 100%)',
    textColor: '#25211D',
    mutedColor: '#6D6254',
    accentColor: '#A67F3F',
    panelScrim: 'rgba(252, 249, 243, 0.42)',
  },
  {
    id: 'papel-flores',
    name: 'Papel e flores',
    subtitle: 'Folhas de oliveira, pétalas secas e delicadeza botânica',
    imageUrl: '/src/assets/images/card_style_botanical_1797281461450.jpg',
    isDark: false,
    bgFallback: 'linear-gradient(165deg, #F7F5EE 0%, #EEF2EC 55%, #F6EFEF 100%)',
    textColor: '#232824',
    mutedColor: '#5B675E',
    accentColor: '#5A7A64',
    panelScrim: 'rgba(250, 248, 242, 0.62)',
  },
  {
    id: 'vitral-sereno',
    name: 'Vitral sereno',
    subtitle: 'Azul profundo de santuário com luz filtrada em ouro e lavanda',
    imageUrl: '/src/assets/images/card_style_stained_glass_1797281464053.jpg',
    isDark: true,
    bgFallback: 'linear-gradient(170deg, #16233E 0%, #24385D 52%, #1B2945 100%)',
    textColor: '#FBF8F1',
    mutedColor: '#D6D9E4',
    accentColor: '#DFC18A',
    panelScrim: 'rgba(17, 27, 48, 0.62)',
  },
];

export const AFFECTION_CATEGORIES: CategoryTemplateGroup[] = [
  {
    id: 'amor',
    label: 'Amor',
    templates: [
      'Você passou pelo meu pensamento e eu quis passar pelo seu dia. Espero que esteja bem.',
      'Com você, os dias comuns ganham paz. Obrigado por caminhar comigo com tanta gentileza.',
      'Que o seu dia seja leve e que você sinta o quanto é amado, nos detalhes mais simples.',
    ],
  },
  {
    id: 'amizade',
    label: 'Amizade',
    templates: [
      'Não precisa responder agora. Só queria que você soubesse que estou aqui.',
      'Lembrei das nossas conversas hoje e sorri sozinho. Sua amizade faz bem à alma.',
      'Mesmo na correria da semana, guardo você com muito carinho nas minhas orações.',
    ],
  },
  {
    id: 'familia',
    label: 'Família',
    templates: [
      'Hoje agradeci a Deus pela sua presença na minha vida.',
      'A distância da rotina nunca diminui o lugar que você tem no meu coração. Cuide-se bem hoje.',
      'Obrigado por ser abrigo e raiz. Que a paz visite sua casa neste dia.',
    ],
  },
  {
    id: 'dias-dificeis',
    label: 'Dias difíceis',
    templates: [
      'Não precisa responder agora. Só queria que você soubesse que estou aqui.',
      'Você não precisa resolver tudo hoje. Respire fundo, dê um passo pequeno e descanse quando precisar.',
      'Mesmo quando o dia pesa, você não atravessa este tempo sozinho. Conte com o meu carinho.',
    ],
  },
  {
    id: 'gratidao',
    label: 'Gratidão',
    templates: [
      'Hoje agradeci a Deus pela sua presença na minha vida.',
      'Passando só para dizer obrigado pelo gesto de cuidado que você teve comigo. Fez diferença.',
      'Pessoas como você tornam o caminho mais humano. Gratidão por tudo o que você é.',
    ],
  },
  {
    id: 'saudade',
    label: 'Saudade',
    templates: [
      'Você passou pelo meu pensamento e eu quis passar pelo seu dia. Espero que esteja bem.',
      'A saudade bateu mansa hoje e trouxe junto a vontade de te desejar um dia cheio de luz.',
      'Quando puder, vamos tomar um café sem pressa. Sinto falta da sua presença.',
    ],
  },
  {
    id: 'lembrar',
    label: 'Só para lembrar de você',
    templates: [
      'Você passou pelo meu pensamento e eu quis passar pelo seu dia. Espero que esteja bem.',
      'Sem motivo especial, só porque lembrei de você com carinho e desejei paz ao seu coração.',
      'Que hoje você encontre pequenas pausas de respiro e boas notícias pelo caminho.',
    ],
  },
  {
    id: 'fe-esperanca',
    label: 'Fé e esperança',
    templates: [
      'Que a serenidade encontre você hoje, trazendo clareza para o próximo passo e descanso para a mente.',
      'Hoje agradeci a Deus pela sua presença na minha vida.',
      'Ainda que a manhã pareça silenciosa, a luz continua chegando devagar. Que a esperança renove suas forças.',
    ],
  },
];

export const JOURNAL_PROMPTS = [
  {
    key: 'gratitude' as const,
    question: 'Pelo que agradeço hoje?',
    placeholder: 'Um encontro, um alívio, uma beleza pequena que passou pelo seu dia…',
  },
  {
    key: 'weighing' as const,
    question: 'O que está pesando no meu coração?',
    placeholder: 'Coloque em palavras simples o que tem pedido silêncio ou cuidado…',
  },
  {
    key: 'tomorrowGesture' as const,
    question: 'Qual pequeno gesto quero levar para amanhã?',
    placeholder: 'Uma mensagem, um descanso, uma pausa de gentileza consigo ou com alguém…',
  },
];

// Configurable support contacts — must be verified locally before broad public launch
export const SUPPORT_CONTACTS = [
  {
    name: 'CVV — Centro de Valorização da Vida (Brasil)',
    channel: 'Ligue 188 ou acesse cvv.org.br',
    availability: 'Gratuito, sigiloso, 24 horas por dia',
  },
  {
    name: 'SAMU — Atendimento de Urgência (Brasil)',
    channel: 'Ligue 192',
    availability: 'Emergências médicas e risco imediato',
  },
  {
    name: 'Rede Pública de Saúde Mental (CAPS / UBS)',
    channel: 'Procure a unidade de saúde mais próxima',
    availability: 'Acolhimento presencial gratuito pelo SUS',
  },
];

// Strictly labeled demonstration letters — separated from live Firestore records and NEVER counted in 24h community stats
const BASE_DEMO_TIME = Date.now();

export const EXAMPLE_LETTERS: LetterItem[] = [
  {
    id: 'exemplo-gratidao-1',
    feeling: 'grato',
    message:
      'Depois de meses difíceis cuidando da minha mãe, hoje recebemos uma notícia serena no médico. Sentei na varanda em silêncio e chorei de alívio.',
    authorName: 'Helena',
    allowExternalShare: false,
    status: 'approved',
    repliesOpen: true,
    comfortCount: 1,
    authorUid: 'example',
    lastComfortId: 'exemplo-conforto-1',
    createdAtMs: BASE_DEMO_TIME - 1000 * 60 * 50,
    updatedAtMs: BASE_DEMO_TIME - 1000 * 60 * 40,
    isExample: true,
  },
  {
    id: 'exemplo-ansioso-1',
    feeling: 'ansioso',
    message:
      'Estou prestes a mudar de cidade para recomeçar no trabalho e o peito aperta toda noite. Queria conseguir confiar um pouco mais no caminho.',
    authorName: DEFAULT_ANON_AUTHOR,
    allowExternalShare: false,
    status: 'approved',
    repliesOpen: true,
    comfortCount: 0,
    authorUid: 'example',
    lastComfortId: '',
    createdAtMs: BASE_DEMO_TIME - 1000 * 60 * 115,
    updatedAtMs: BASE_DEMO_TIME - 1000 * 60 * 115,
    isExample: true,
  },
  {
    id: 'exemplo-saudade-1',
    feeling: 'saudade',
    message:
      'Hoje fez cheiro de café coado na casa vizinha e lembrei na hora da cozinha do meu avô. A saudade ainda dói, mas também aquece.',
    authorName: 'Lucas M.',
    allowExternalShare: false,
    status: 'approved',
    repliesOpen: true,
    comfortCount: 1,
    authorUid: 'example',
    lastComfortId: 'exemplo-conforto-2',
    createdAtMs: BASE_DEMO_TIME - 1000 * 60 * 240,
    updatedAtMs: BASE_DEMO_TIME - 1000 * 60 * 180,
    isExample: true,
  },
  {
    id: 'exemplo-coragem-1',
    feeling: 'coragem',
    message:
      'Preciso ter uma conversa difícil de reconciliação com alguém da minha família. Peço serenidade para falar com verdade e mansidão.',
    authorName: DEFAULT_ANON_AUTHOR,
    allowExternalShare: false,
    status: 'approved',
    repliesOpen: true,
    comfortCount: 0,
    authorUid: 'example',
    lastComfortId: '',
    createdAtMs: BASE_DEMO_TIME - 1000 * 60 * 320,
    updatedAtMs: BASE_DEMO_TIME - 1000 * 60 * 320,
    isExample: true,
  },
  {
    id: 'exemplo-desanimado-1',
    feeling: 'desanimado',
    message:
      'A semana pareceu longa demais e sinto que minhas forças diminuíram. Só queria ouvir uma palavra gentil que me lembrasse de seguir com calma.',
    authorName: 'Clara',
    allowExternalShare: false,
    status: 'approved',
    repliesOpen: true,
    comfortCount: 0,
    authorUid: 'example',
    lastComfortId: '',
    createdAtMs: BASE_DEMO_TIME - 1000 * 60 * 410,
    updatedAtMs: BASE_DEMO_TIME - 1000 * 60 * 410,
    isExample: true,
  },
];

export const EXAMPLE_COMFORTS: Record<string, ComfortItem[]> = {
  'exemplo-gratidao-1': [
    {
      id: 'exemplo-conforto-1',
      letterId: 'exemplo-gratidao-1',
      message:
        'Que notícia preciosa, Helena. Que esse respiro na varanda renove o cansaço de tantos meses de cuidado. Um abraço sereno para vocês duas.',
      authorName: 'Marina (exemplo)',
      authorUid: 'example',
      status: 'approved',
      thankedByAuthor: true,
      createdAtMs: BASE_DEMO_TIME - 1000 * 60 * 35,
      updatedAtMs: BASE_DEMO_TIME - 1000 * 60 * 35,
      isExample: true,
    },
  ],
  'exemplo-saudade-1': [
    {
      id: 'exemplo-conforto-2',
      letterId: 'exemplo-saudade-1',
      message:
        'Algumas lembranças têm mesmo o dom de morar nos cheiros simples. Que a memória do seu avô continue iluminando os seus dias.',
      authorName: 'Um coração por aqui (exemplo)',
      authorUid: 'example',
      status: 'approved',
      thankedByAuthor: false,
      createdAtMs: BASE_DEMO_TIME - 1000 * 60 * 160,
      updatedAtMs: BASE_DEMO_TIME - 1000 * 60 * 160,
      isExample: true,
    },
  ],
};
