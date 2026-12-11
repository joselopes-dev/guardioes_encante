import {
  Chapter4MissionId,
  Chapter4Progress,
  DialogueNode,
  GenericMissionDef,
  MissionObjective,
  NarrativeBeat,
  WorldPoint,
} from '../types/game';
import { GAME_ASSETS } from './gameData';

export const CHAPTER4_LOCATION_NAME = 'Vila Esperança · A Cidade da Borracha';

export const CHAPTER4_NARRATIVE_BEATS: NarrativeBeat[] = [
  {
    id: 'ch4_chegada_cidade',
    chapterLabel: 'Capítulo IV · Ano de 1894',
    title: 'A Cidade da Borracha',
    paragraphs: [
      'Descendo pela passagem oculta além do Coração da Mata, Iara e Tainá emergem às margens movimentadas de Vila Esperança — um entreposto erguido sobre ruas de terra batida, trapiches largos, casas comerciais e armazéns abarrotados de peles de borracha.',
      'Sob fachadas iluminadas por lampiões caros, contrastam o luxo da sede de Coronel Firmino e os barracões vigiados por guardas armados onde trabalhadores pagam dívidas intermináveis com suor e medo.',
    ],
    imageUrl: GAME_ASSETS.titleBackdrop,
    imageAlt: 'Porto fluvial iluminado por lampiões na Cidade da Borracha em 1894',
  },
  {
    id: 'ch4_planos_coronel',
    chapterLabel: 'A Operação de Coronel Firmino',
    title: 'Rumo ao Coração do Encante',
    paragraphs: [
      'No porto fluvial, embarcações de transporte são carregadas para uma expedição em massa: Coronel Firmino pretende abrir uma rota definitiva até o território protegido conhecido como Coração do Encante.',
      'Investiguem a cidade, infiltrem-se no armazém para recolher os documentos do coronel, articulem a resistência dos trabalhadores explorados e conquistem uma embarcação para escapar pelo rio rumo à Terra dos Encantados.',
    ],
    imageUrl: GAME_ASSETS.portraitIara,
    imageAlt: 'Iara e Tainá planejando a infiltração na Cidade da Borracha',
  },
];

export const CHAPTER4_LOADING_TIPS: string[] = [
  'Na Cidade da Borracha, guardas armados patrulham o Armazém e a Sede de Firmino. Use Z para andar furtivo ou a Fumaça de Iara para não ser visto.',
  'Converse com Dona Rosa na rua comercial e com o estivador Bento no trapiche para descobrir onde Firmino esconde a chave do armazém.',
  'No Armazém Central (X: 6, Z: -12), recolha os Planos de Firmino sobre a mesa de despacho para revelar seus objetivos contra o Coração do Encante.',
  'Ajude os trabalhadores presos no Pátio de Borracha (X: -14, Z: 11) antes de embarcar no Barco de Transporte do Porto (X: 22, Z: 14).',
];

export interface Chapter4MissionDef extends GenericMissionDef {
  id: Chapter4MissionId;
}

export const CHAPTER4_MISSIONS: Chapter4MissionDef[] = [
  {
    id: 'c4_m1_cidade_contrastes',
    number: 1,
    title: 'Missão 1 · A Cidade dos Contrastes',
    summary:
      'Explore as ruas de terra, converse com os moradores, investigue o porto fluvial e descubra informações sobre Coronel Firmino.',
    objectives: [
      { id: 'c4_talk_moradora', label: 'Conversar com Dona Rosa na Casa Comercial' },
      { id: 'c4_inspect_port', label: 'Investigar o movimento de cargas no Porto Fluvial' },
      { id: 'c4_info_firmino', label: 'Obter informações sobre a Sede de Coronel Firmino' },
    ],
  },
  {
    id: 'c4_m2_documentos_coronel',
    number: 2,
    title: 'Missão 2 · Os Documentos do Coronel',
    summary:
      'Infiltre-se no Armazém de Borracha evitando os guardas e recupere os documentos sobre a expedição ao Coração do Encante.',
    objectives: [
      { id: 'c4_get_warehouse_key', label: 'Conseguir acesso ao Armazém de Borracha' },
      { id: 'c4_warehouse_docs', label: 'Recuperar os Planos de Firmino dentro do Armazém' },
    ],
  },
  {
    id: 'c4_m3_resistencia',
    number: 3,
    title: 'Missão 3 · A Resistência',
    summary:
      'Una forças com os trabalhadores, liberte os explorados no pátio da borracha e obtenha a rota secreta para a Terra dos Encantados.',
    objectives: [
      { id: 'c4_talk_bento', label: 'Articular a resistência com Bento nos trapiches' },
      { id: 'c4_free_city_workers', label: 'Libertar os trabalhadores vigiados no Pátio de Borracha' },
      { id: 'c4_secret_route', label: 'Conseguir a carta da rota secreta para a Terra dos Encantados' },
    ],
  },
  {
    id: 'c4_m4_fuga_porto',
    number: 4,
    title: 'Missão 4 · Fuga do Porto',
    summary:
      'Alcance o Porto Fluvial, embarque no Barco de Transporte com os trabalhadores libertados e escape da perseguição rumo à Terra dos Encantados.',
    objectives: [
      { id: 'c4_port_escape', label: 'Concluir a Fuga de Embarcação pelo Porto Fluvial' },
    ],
  },
];

export const CHAPTER4_SIDE_OBJECTIVES: MissionObjective[] = [
  {
    id: 'c4_side_confronto_sede',
    label: 'Secundária: Desmascarar Coronel Firmino diante de sua Sede no centro da cidade',
  },
  {
    id: 'c4_side_suprimentos_barco',
    label: 'Secundária: Coletar tábuas de calafeto e provisões extras para a travessia do porto',
  },
];

export const CHAPTER4_WORLD_POINTS: WorldPoint[] = [
  {
    id: 'passagem_volta_coracao',
    name: 'Passagem · Retorno ao Coração da Mata',
    category: 'passage',
    actionLabel: 'Voltar para a Fase 3 (O Coração da Mata)',
    description:
      'Trilha oculta a oeste da cidade que regressa ao santuário da Sumaúma-Mãe.',
    position: [-22.0, 0],
    radius: 3.6,
    repeatable: true,
    passageTo: 3,
  },
  {
    id: 'c4_moradora_rosa',
    name: 'Dona Rosa · Casa Comercial',
    category: 'npc',
    actionLabel: 'Conversar com Dona Rosa',
    description:
      'Comerciante antiga da rua de terra que observa o contraste entre a riqueza da sede e o sofrimento dos barracões.',
    position: [-12.5, -5.8],
    radius: 3.2,
    repeatable: true,
  },
  {
    id: 'c4_bento_resistencia',
    name: 'Bento · Líder dos Trabalhadores',
    category: 'npc',
    actionLabel: 'Conversar com Bento no Trapiche',
    description:
      'Estivador que coordena secretamente a fuga de trabalhadores endividados pelas barcaças.',
    position: [12.8, 12.2],
    radius: 3.3,
    repeatable: true,
  },
  {
    id: 'c4_trabalhador_jonas',
    name: 'Pátio de Borracha · Trabalhadores Vigiados',
    category: 'rescue',
    actionLabel: 'Libertar trabalhadores e organizar fuga',
    description:
      'Seringueiros e carregadores mantidos sob ameaça de capatazes no depósito aberto de peles de borracha.',
    position: [-14.2, 11.2],
    radius: 3.6,
    repeatable: false,
    rewards: [{ itemId: 'madeira_calafeto', quantity: 2 }],
  },
  {
    id: 'c4_chave_cabine',
    name: 'Escritório do Trapiche Sul',
    category: 'mission',
    actionLabel: 'Pegar chave reserva do Armazém',
    description:
      'Uma escrivaninha próxima às pilhas de látex guarda a chave de latão do Armazém Central e óleo para a lamparina.',
    position: [3.2, 11.8],
    radius: 3.1,
    repeatable: false,
    rewards: [
      { itemId: 'chave_armazem', quantity: 1 },
      { itemId: 'oleo_querosene', quantity: 1 },
    ],
  },
  {
    id: 'c4_armazem_docs',
    name: 'Armazém Central · Planos de Firmino',
    category: 'mission',
    actionLabel: 'Pressione E para recuperar os Planos de Firmino',
    description:
      'Mapas e documentos de expedição sobre a mesa dentro do Armazém Central, detalhando o plano de Coronel Firmino contra o Coração do Encante.',
    position: [6.5, -11.8],
    radius: 3.4,
    repeatable: false,
    rewards: [
      { itemId: 'planos_firmino_cidade', quantity: 1 },
      { itemId: 'manifesto_porto', quantity: 1 },
    ],
  },
  {
    id: 'c4_coronel_firmino_sede',
    name: 'Coronel Firmino · Sede da Companhia',
    category: 'npc',
    actionLabel: 'Confrontar Coronel Firmino na Sede',
    description:
      'Varanda luxuosa onde Coronel Firmino comanda guardas armados e negocia carregamentos de borracha.',
    position: [-2.5, -15.5],
    radius: 3.6,
    repeatable: true,
  },
  {
    id: 'c4_suprimentos_mercado',
    name: 'Banca da Feira Ribeirinha',
    category: 'resource',
    actionLabel: 'Recolher provisões e madeira de calafeto',
    description:
      'Farinha, peixe seco, ervas medicinais e tábuas preparadas para vedação rápida de cascos.',
    position: [-6.0, 2.5],
    radius: 3.1,
    repeatable: false,
    rewards: [
      { itemId: 'farinha_mandioca', quantity: 2 },
      { itemId: 'peixe_seco', quantity: 2 },
      { itemId: 'ervas_medicinais', quantity: 2 },
      { itemId: 'madeira_calafeto', quantity: 2 },
    ],
  },
  {
    id: 'c4_fonte_praca',
    name: 'Chafariz e Fogueira da Travessa',
    category: 'shelter',
    actionLabel: 'Descansar, hidratar e apagar pistas',
    description: 'Poço antigo e lampião de abrigo nos fundos das casas de madeira.',
    position: [-15.8, -12.0],
    radius: 3.2,
    repeatable: true,
  },
  {
    id: 'c4_porto_inspecao',
    name: 'Cais Principal · Porto Fluvial',
    category: 'clue',
    actionLabel: 'Inspecionar embarcações e cargas do porto',
    description:
      'Barcos carregados com machados, pólvora e mantimentos prontos para partir rumo ao Coração do Encante.',
    position: [18.5, 4.5],
    radius: 3.5,
    repeatable: false,
    rewards: [{ itemId: 'flecha_taquara', quantity: 5 }],
  },
  {
    id: 'c4_barco_transporte_porto',
    name: 'Barco de Transporte · Fuga do Porto',
    category: 'canoe',
    actionLabel: 'Embarcar e iniciar a Fuga do Porto',
    description:
      'Embarcação de transporte ribeirinha preparada por Bento para escapar da Cidade da Borracha rumo à Terra dos Encantados.',
    position: [21.5, 13.8],
    radius: 3.8,
    repeatable: true,
  },
];

export function createInitialChapter4Progress(): Chapter4Progress {
  return {
    activeMissionId: 'c4_m1_cidade_contrastes',
    completedObjectives: [],
    sideObjectives: [],
    warehouseDocsFound: false,
    workersFreed: 0,
    resistanceJoined: false,
    portEscapeCompleted: false,
    chapter4Completed: false,
  };
}

export const CHAPTER4_DIALOGUES: Record<string, DialogueNode> = {
  rosa_comercio: {
    id: 'rosa_comercio',
    speakerName: 'Dona Rosa',
    speakerRole: 'Moradora da Casa Comercial',
    speakerAccent: '#c89b4b',
    paragraphs: [
      '“Olhem bem para essas casas de madeira pintadas na frente e podres nos fundos... Tudo aqui brilha só para o armazém e para a sede do Coronel Firmino lá ao norte.”',
      '“Desde ontem ele fechou o Porto Fluvial com guardas armados. Dizem que comprou mapas antigos para invadir uma terra virgem chamada Coração do Encante. Procurem a chave reserva do armazém no escritório do trapiche sul e falem com Bento no cais.”',
    ],
    choices: [
      {
        id: 'rosa_ask_workers',
        label: 'Como os trabalhadores vivem sob as ordens dele aqui?',
        nextNodeId: 'rosa_workers_reply',
        effectTag: 'c4_talked_rosa',
      },
      {
        id: 'rosa_done',
        label: 'Obrigada, Dona Rosa. Vamos investigar o porto e o armazém.',
        nextNodeId: null,
        effectTag: 'c4_talked_rosa',
      },
    ],
  },
  rosa_workers_reply: {
    id: 'rosa_workers_reply',
    speakerName: 'Dona Rosa',
    speakerRole: 'Moradora da Casa Comercial',
    speakerAccent: '#c89b4b',
    paragraphs: [
      '“O barracão cobra até pela água e pela farinha. Quem tenta ir embora fica preso no pátio de borracha a sudoeste, vigiado pelos capatazes. Só alguém de fora com coragem — ou a resistência de Bento — pode quebrar esse cerco.”',
    ],
    choices: [
      {
        id: 'rosa_close',
        label: 'Vamos ajudá-los a escapar hoje mesmo.',
        nextNodeId: null,
      },
    ],
  },
  bento_resistencia: {
    id: 'bento_resistencia',
    speakerName: 'Bento',
    speakerRole: 'Estivador e Líder da Resistência',
    speakerAccent: '#5ea87b',
    paragraphs: [
      '“Fiquem abaixadas perto das pilhas de madeira. Meus companheiros viram os capatazes carregando o barco grande com pólvora para cortar o rio até o Coração do Encante.”',
      '“Se vocês recuperarem os planos de Firmino dentro do Armazém e libertarem nossos companheiros presos no pátio sudoeste, eu abro as amarras do Barco de Transporte aqui no porto e guio vocês pela rota secreta da Terra dos Encantados!”',
    ],
    choices: [
      {
        id: 'bento_deliver_route',
        label: 'Já temos os planos de Firmino e libertamos o pátio — passar a rota secreta!',
        hint: 'Requer os Planos de Firmino do Armazém',
        requiresItemId: 'planos_firmino_cidade',
        nextNodeId: 'bento_ready_escape',
        effectTag: 'c4_bento_secret_route',
      },
      {
        id: 'bento_commit',
        label: 'Conte conosco, Bento. Vamos resgatar o pessoal e pegar os papéis.',
        nextNodeId: null,
        effectTag: 'c4_bento_joined',
      },
    ],
  },
  bento_ready_escape: {
    id: 'bento_ready_escape',
    speakerName: 'Bento',
    speakerRole: 'Estivador e Líder da Resistência',
    speakerAccent: '#5ea87b',
    paragraphs: [
      '“Isso prova tudo! Com esse manifesto e o salvo-conduto dos canoeiros da resistência, os outros barcos não vão entregar nossa posição até cruzarmos o canal sul.”',
      '“Corram para o Barco de Transporte na ponta do porto (X: 21, Z: 14) assim que estiverem prontas — o alarme vai soar no momento em que soltarmos as amarras!”',
    ],
    choices: [
      {
        id: 'bento_ready_close',
        label: 'Para o Barco de Transporte! Vamos fugir pelo porto.',
        nextNodeId: null,
      },
    ],
  },
  firmino_cidade_sede: {
    id: 'firmino_cidade_sede',
    speakerName: 'Coronel Firmino',
    speakerRole: 'Sede da Companhia da Borracha',
    speakerAccent: '#d66e3a',
    paragraphs: [
      '“Vocês outra vez?! Pensei que a floresta ou meus homens do rio já tivessem dado fim nessa teimosia!”',
      '“Olhem ao redor: esta cidade inteira trabalha para mim! Amanhã minhas barcaças sobem rumo ao Coração do Encante e nada — nem índia, nem benzedeira, nem lenda da mata — vai ficar no caminho do progresso!”',
    ],
    choices: [
      {
        id: 'firmino_city_expose',
        label: 'Tainá e Iara: “Seu império de dívidas termina aqui. Os trabalhadores vão se levantar.”',
        hint: 'Enfrenta Firmino moralmente (objetivo secundário)',
        nextNodeId: null,
        effectTag: 'c4_firmino_confronted',
      },
      {
        id: 'firmino_city_retreat',
        label: 'Recuar silenciosamente antes que os guardas cerquem a varanda.',
        nextNodeId: null,
      },
    ],
  },
};
