import {
  Chapter2Progress,
  ChoiceFlags,
  DialogueNode,
  MissionDef,
  NarrativeBeat,
  WorldPoint,
} from '../types/game';
import { GAME_ASSETS } from './gameData';

export const CHAPTER2_LOCATION_NAME = 'São Miguel das Águas · Rio das Almas';

export const CHAPTER2_NARRATIVE_BEATS: NarrativeBeat[] = [
  {
    id: 'fuga_seringal_rio',
    chapterLabel: 'Capítulo II · Ano de 1894',
    title: 'O Chamado das Águas',
    paragraphs: [
      'Depois de escapar da clareira do Seringal Velho sob o cerco do Mapinguari, Iara e Tainá seguem por picadas alagadas até alcançarem as barrancas escuras do Rio das Almas.',
      'A água corre turva e pesada. Peixes sem vida boiam junto às raízes de aninga, e até os ninhos nas copas ribeirinhas permanecem num silêncio antinatural.',
    ],
    imageUrl: GAME_ASSETS.titleBackdrop,
    imageAlt: 'Margem escura do Rio das Almas sob neblina e chuva em 1894',
  },
  {
    id: 'vozes_e_canoa',
    chapterLabel: 'Sinais na Correnteza',
    title: 'Sussurros e um Pano na Lama',
    paragraphs: [
      'Quando a noite cai sobre a várzea, Iara escuta murmúrios que parecem brotar debaixo da superfície escura do rio. Ao amanhecer, Tainá encontra uma canoa encalhada entre os aguapés — e, preso ao remo partido, o pano bordado de uma criança desaparecida.',
      'Mais adiante, erguida sobre palafitas feridas pela enchente e pelo abandono, surge a comunidade de São Miguel das Águas.',
    ],
    imageUrl: GAME_ASSETS.portraitIara,
    imageAlt: 'Iara e Tainá investigando vestígios na margem do rio',
  },
  {
    id: 'sao_miguel_aguas',
    chapterLabel: 'São Miguel das Águas',
    title: 'Entre a Ganância e o Encante',
    paragraphs: [
      'Casas sobre palafitas resistem parcialmente destruídas. Moradores desapareceram nos últimos dias enquanto homens armados de Coronel Firmino fecham o igarapé para expandir a extração da borracha.',
      'Converse com Anselmo no trapiche e com Maíra, guardiã da memória de seu povo, para descobrir o que desperta sob as águas antes que o rio engula toda a comunidade.',
    ],
    imageUrl: GAME_ASSETS.portraitTaina,
    imageAlt: 'Chegada à comunidade ribeirinha de São Miguel das Águas',
  },
];

export const CHAPTER2_LOADING_TIPS: string[] = [
  'Pegue o Remo de Itaúba com Anselmo no trapiche para embarcar na canoa [E] e atravessar o Rio das Almas.',
  'No acampamento de Coronel Firmino, agache (Z) ou use a Fumaça de Iara para evitar os capatazes sem alarmar o campo.',
  'A Cobra Grande reage ao seu comportamento: remar devagar, apagar a lamparina ou usar o Amuleto das Águas acalma sua aproximação.',
  'Use farinha de mandioca, peixe seco e frutas da várzea no Inventário (I) para manter o Sustento alto.',
  'Liberte os trabalhadores cativos com a Corda de Fibra antes de decidir o destino final do confronto nas águas.',
];

export const CHAPTER2_MISSIONS: MissionDef[] = [
  {
    id: 'm1_vozes_rio',
    number: 1,
    title: 'Missão 1 · São Miguel das Águas',
    summary:
      'Conheça a comunidade ribeirinha, converse com Anselmo, encontre Maíra e investigue os desaparecimentos.',
    objectives: [
      { id: 'm1_talk_anselmo', label: 'Conversar com Anselmo no trapiche' },
      { id: 'm1_investigate_cloth', label: 'Investigar o pano infantil e os peixes na margem' },
      { id: 'm1_gather_supplies', label: 'Coletar alimento e ervas para a comunidade' },
      { id: 'm1_talk_maira', label: 'Encontrar Maíra e ouvir sobre os desaparecidos' },
    ],
  },
  {
    id: 'm2_igarape_esquecidos',
    number: 2,
    title: 'Missão 2 · A Cobra que Dorme',
    summary:
      'Explore o igarapé na canoa, encontre símbolos antigos nas ruínas submersas e sobreviva à perseguição pela água.',
    objectives: [
      { id: 'm2_board_canoe', label: 'Embarcar na canoa com o Remo de Itaúba' },
      { id: 'm2_reach_igarape', label: 'Explorar o Igarapé dos Esquecidos e recolher pertences' },
      { id: 'm2_survive_cobra', label: 'Investigar a Cobra Grande e sobreviver à perseguição' },
      { id: 'm4_submerged_symbols', label: 'Encontrar os símbolos antigos nas ruínas submersas' },
      { id: 'm4_decode_maira', label: 'Decifrar os símbolos com Maíra' },
    ],
  },
  {
    id: 'm3_cativeiro_borracha',
    number: 3,
    title: 'Missão 3 · O Cativeiro',
    summary:
      'Localize o acampamento de Coronel Firmino, evite ou enfrente os capatazes, liberte trabalhadores e recupere documentos.',
    objectives: [
      { id: 'm3_reach_camp', label: 'Localizar o acampamento de Coronel Firmino' },
      { id: 'm3_rescue_workers', label: 'Libertar os trabalhadores cativos' },
      { id: 'm3_recover_docs', label: 'Recuperar documentos e impedir explosivos no leito' },
    ],
  },
  {
    id: 'm5_despertar_cobra',
    number: 4,
    title: 'Missão 4 · A Fuga pelo Rio',
    summary:
      'Reúna os sobreviventes, embarque no barco de madeira para a fuga pelo rio e alcance a passagem para O Coração da Mata.',
    objectives: [
      { id: 'm5_resolve_cobra', label: 'Sintonizar ou enfrentar a Cobra Grande no altar das águas' },
      { id: 'm4_river_escape', label: 'Fugir de barco com os resgatados rumo ao Coração da Mata' },
    ],
  },
];

export const CHAPTER2_SIDE_OBJECTIVES = [
  {
    id: 'c2_side_provisoes_completas',
    label: 'Secundária: Entregar jirau de alimentos e cordas para São Miguel das Águas',
  },
  {
    id: 'c2_side_pacificar_cobra',
    label: 'Secundária: Apaziguar a Cobra Grande sem violência com o Amuleto das Águas',
  },
];

export const CHAPTER2_WORLD_POINTS: WorldPoint[] = [
  {
    id: 'anselmo_canoe',
    name: 'Anselmo — O Canoeiro',
    category: 'npc',
    actionLabel: 'Conversar com Anselmo',
    description: 'Canoeiro experiente que conhece cada remanso e correnteza do Rio das Almas.',
    position: [-8.5, -1.5],
    radius: 3.1,
    repeatable: true,
  },
  {
    id: 'canoa_trapiche',
    name: 'Canoa Ribeirinha',
    category: 'canoe',
    actionLabel: 'Embarcar na canoa',
    description: 'Canoa de itaúba atracada ao trapiche. Requer o Remo de Itaúba para navegar.',
    position: [-5.6, -1.2],
    radius: 3.4,
    repeatable: true,
  },
  {
    id: 'maira_palafita',
    name: 'Maíra — Guardiã da Memória',
    category: 'npc',
    actionLabel: 'Conversar com Maíra',
    description: 'Guardiã das histórias e saberes antigos do povo das margens altas.',
    position: [-16.2, -9.8],
    radius: 3.2,
    repeatable: true,
  },
  {
    id: 'fogueira_comunidade',
    name: 'Fogueira da Praça Ribeirinha',
    category: 'shelter',
    actionLabel: 'Descansar e secar vestes',
    description: 'Abrigo comunitário onde os moradores resistem à chuva. Restaura lucidez, óleo e calor.',
    position: [-13.5, 2.8],
    radius: 3.3,
    repeatable: true,
  },
  {
    id: 'pano_crianca_margem',
    name: 'Margem dos Peixes e Pano Infantil',
    category: 'clue',
    actionLabel: 'Examinar vestígio infantil',
    description:
      'Entre peixes mortos e lama escura, um pedaço de pano trançado aponta para uma criança levada rumo ao igarapé.',
    position: [-7.2, 10.6],
    radius: 3.2,
    repeatable: false,
  },
  {
    id: 'cesto_provisoes_aldeia',
    name: 'Jirau de Provisões e Ervas',
    category: 'resource',
    actionLabel: 'Coletar alimentos e ervas',
    description: 'Farinha de mandioca, frutas frescas da várzea e ervas para socorrer a comunidade.',
    position: [-17.8, 5.5],
    radius: 3.1,
    repeatable: false,
    rewards: [
      { itemId: 'farinha_mandioca', quantity: 2 },
      { itemId: 'frutas_varzea', quantity: 2 },
      { itemId: 'ervas_medicinais', quantity: 2 },
    ],
  },
  {
    id: 'alforje_ribeirinho',
    name: 'Barraca Abandonada do Trapiche',
    category: 'resource',
    actionLabel: 'Recolher corda e suprimentos',
    description: 'Corda trançada de piaçava, peixe seco e óleo de querosene deixados às pressas.',
    position: [-14.2, 12.2],
    radius: 3.0,
    repeatable: false,
    rewards: [
      { itemId: 'corda', quantity: 2 },
      { itemId: 'peixe_seco', quantity: 2 },
      { itemId: 'oleo_querosene', quantity: 1 },
    ],
  },
  {
    id: 'pertences_igarape',
    name: 'Igarapé dos Esquecidos · Pertences',
    category: 'clue',
    actionLabel: 'Examinar pertences abandonados',
    description:
      'Uma lanterna quebrada, flechas intactas e um antigo Amuleto das Águas balançam entre os aguapés.',
    position: [11.5, -18.5],
    radius: 4.0,
    repeatable: false,
    rewards: [
      { itemId: 'amuletos_aguas', quantity: 1 },
      { itemId: 'flecha_taquara', quantity: 5 },
      { itemId: 'copaiba', quantity: 1 },
    ],
  },
  {
    id: 'desembarque_seringal_leste',
    name: 'Barranca do Acampamento',
    category: 'water',
    actionLabel: 'Beber água limpa da nascente lateral',
    description: 'Nascente lateral livre do óleo das barricas, próxima à trilha dos seringueiros.',
    position: [15.5, -3.5],
    radius: 3.3,
    repeatable: true,
  },
  {
    id: 'trabalhadores_cativos',
    name: 'Trabalhadores Cativos',
    category: 'rescue',
    actionLabel: 'Libertar trabalhadores',
    description: 'Seringueiros amarrados sob guarda de capatazes em uma clareira de barracas.',
    position: [22.2, 6.4],
    radius: 3.6,
    repeatable: false,
  },
  {
    id: 'acampamento_firmino_docs',
    name: 'Mesa de Documentos e Explosivos',
    category: 'mission',
    actionLabel: 'Apreender documentos e desarmar cargas',
    description:
      'Documentos de Coronel Firmino sobre o Coração do Encante e caixas de pólvora prontas para implodir o leito.',
    position: [24.0, 12.8],
    radius: 3.4,
    repeatable: false,
    rewards: [
      { itemId: 'documentos_seringal', quantity: 1 },
      { itemId: 'oleo_querosene', quantity: 1 },
    ],
  },
  {
    id: 'coronel_firmino_npc',
    name: 'Coronel Firmino',
    category: 'npc',
    actionLabel: 'Enfrentar Coronel Firmino',
    description: 'Senhor do seringal, cercado por barricas e contratos de dívida.',
    position: [20.5, 14.5],
    radius: 3.3,
    repeatable: true,
  },
  {
    id: 'ruinas_submersas',
    name: 'Ruínas e Símbolos Submersos',
    category: 'submerged',
    actionLabel: 'Recolher Fragmentos de Símbolos',
    description:
      'Monólitos antigos mergulhados na bacia funda carregam espirais idênticas às do Marco do Encante.',
    position: [6.8, 17.5],
    radius: 4.4,
    repeatable: false,
    rewards: [
      { itemId: 'fragmentos_simbolos', quantity: 2 },
      { itemId: 'jambu', quantity: 1 },
    ],
  },
  {
    id: 'altar_aguas_ritual',
    name: 'Encontro com a Cobra Grande',
    category: 'shrine',
    actionLabel: 'Sintonizar o Encante das Águas',
    description:
      'Ponto de correnteza profunda onde a Cobra Grande emerge diante da comunidade para o desfecho.',
    position: [1.5, 6.0],
    radius: 4.5,
    repeatable: true,
  },
  {
    id: 'barco_fuga_rio',
    name: 'Barco de Madeira · Fuga pelo Rio',
    category: 'canoe',
    actionLabel: 'Embarcar os sobreviventes e iniciar fuga pelo rio',
    description:
      'Barco de tábuas largas atracado próximo ao canal leste para levar Iara, Tainá e os trabalhadores libertados rumo ao Coração da Mata.',
    position: [14.2, 16.5],
    radius: 3.8,
    repeatable: true,
  },
  {
    id: 'passagem_volta_seringal',
    name: 'Passagem · Retorno ao Seringal Velho',
    category: 'passage',
    actionLabel: 'Voltar para a Fase 1 (Seringal Velho)',
    description:
      'Trilha oeste sinalizada por lanternas ribeirinhas que regressa à Clareira do Seringal Velho.',
    position: [-20.5, -2.0],
    radius: 3.4,
    repeatable: true,
    passageTo: 1,
  },
  {
    id: 'passagem_coracao_mata',
    name: 'Passagem · Portal do Coração da Mata',
    category: 'passage',
    actionLabel: 'Avançar para a Fase 3 (Coração da Mata)',
    description:
      'Arco ancestral de pedra coberto de musgo brilhante após o acampamento de Firmino. Leva ao Santuário Primordial.',
    position: [25.0, 16.2],
    radius: 3.8,
    repeatable: true,
    passageTo: 3,
  },
];

export function createInitialChapter2Progress(): Chapter2Progress {
  return {
    activeMissionId: 'm1_vozes_rio',
    completedMissions: [],
    completedObjectives: [],
    sideObjectives: [],
    choices: {
      helpedVillagers: false,
      freedWorkers: false,
      campApproach: 'undecided',
      cobraApproach: 'undecided',
      usedMairaLore: false,
      rescuedWorkersCount: 0,
      sabotageStopped: false,
    },
    inCanoe: false,
    canoePosition: [-5.6, -1.2],
    cobraDisposition: 'observando',
    riverEscapeCompleted: false,
    chapter2Completed: false,
  };
}

export const CHAPTER2_DIALOGUES: Record<string, DialogueNode> = {
  anselmo_intro: {
    id: 'anselmo_intro',
    speakerName: 'Anselmo',
    speakerRole: 'Canoeiro de São Miguel das Águas',
    speakerAccent: '#c89b4b',
    paragraphs: [
      '“Se vieram fugindo do Seringal Velho, chegaram numa hora amarga. Há três luas a água escureceu, os peixes morreram na beira e duas crianças sumiram perto do igarapé.”',
      '“Os homens do Coronel Firmino andam abrindo picada na margem leste com pólvora e correntes. Pegue meu Remo de Itaúba e o Mapa Fluvial — só a canoa leva vocês além dos remansos fundos.”',
    ],
    choices: [
      {
        id: 'anselmo_help',
        label: 'Ajudaremos o vilarejo e procuraremos as crianças no igarapé.',
        hint: 'Ganha Remo de Itaúba + Mapa Fluvial e fortalece confiança da aldeia',
        nextNodeId: 'anselmo_canoe_tip',
        effectTag: 'anselmo_accept_help',
      },
      {
        id: 'anselmo_direct',
        label: 'Dê o remo. Precisamos apenas atravessar para o acampamento de Firmino.',
        hint: 'Ganha Remo de Itaúba + Mapa Fluvial',
        nextNodeId: 'anselmo_canoe_tip',
        effectTag: 'anselmo_accept_direct',
      },
    ],
  },
  anselmo_canoe_tip: {
    id: 'anselmo_canoe_tip',
    speakerName: 'Anselmo',
    speakerRole: 'Canoeiro de São Miguel das Águas',
    speakerAccent: '#c89b4b',
    paragraphs: [
      '“Para navegar, aproxime-se da canoa aqui no trapiche e aperte [E]. Reme devagar no Igarapé dos Esquecidos, ao nordeste: há algo imenso espreitando por baixo da água turva.”',
      '“Antes de seguir longe demais, fale também com Maíra na palafita mais alta ao sul-oeste. Ela guarda a memória antiga destas águas.”',
    ],
    choices: [
      {
        id: 'anselmo_close',
        label: 'Entendido, Anselmo. Vamos vigiar o rio.',
        nextNodeId: null,
      },
    ],
  },
  maira_intro: {
    id: 'maira_intro',
    speakerName: 'Maíra',
    speakerRole: 'Guardiã da Memória',
    speakerAccent: '#5ea87b',
    paragraphs: [
      '“Nosso povo sempre soube distinguir o silêncio da paz do silêncio do medo. As águas não estão amaldiçoadas — estão feridas e em alerta.”',
      '“A Cobra Grande não é um monstro nascido do ódio. Ela é guardiã do leito e dos encantados submersos. Quando Firmino despeja veneno, barricas e explosivos no fundo, o rio inteiro se ergue para se defender.”',
    ],
    choices: [
      {
        id: 'maira_ask_symbols',
        label: 'Encontramos símbolos na bacia funda — o que significam? (Usar Fragmentos)',
        hint: 'Requer Fragmentos de Símbolos Antigos',
        requiresItemId: 'fragmentos_simbolos',
        nextNodeId: 'maira_decode_success',
        effectTag: 'maira_decode_symbols',
      },
      {
        id: 'maira_ask_link',
        label: 'Como a Cobra Grande e o Mapinguari se ligam?',
        nextNodeId: 'maira_lore_warning',
        effectTag: 'maira_lore_heard',
      },
      {
        id: 'maira_leave',
        label: 'Voltaremos assim que reunirmos mais sinais.',
        nextNodeId: null,
      },
    ],
  },
  maira_lore_warning: {
    id: 'maira_lore_warning',
    speakerName: 'Maíra',
    speakerRole: 'Guardiã da Memória',
    speakerAccent: '#5ea87b',
    paragraphs: [
      '“A terra e a água respiram juntas. Se o Mapinguari rugiu no Seringal Velho e a Cobra Grande se agita no Rio das Almas, alguém está tentando quebrar o equilíbrio que sustenta toda a mata.”',
      '“Procure as pedras submersas ao sudeste e detenha o acampamento de Firmino. Leve também este conselho: ao encarar a Cobra Grande, observe antes de ferir.”',
    ],
    choices: [
      {
        id: 'maira_lore_close',
        label: 'Guardarei suas palavras, Maíra.',
        nextNodeId: null,
      },
    ],
  },
  maira_decode_success: {
    id: 'maira_decode_success',
    speakerName: 'Maíra',
    speakerRole: 'Guardiã da Memória',
    speakerAccent: '#5ea87b',
    paragraphs: [
      '“Essas espirais são as mesmas do Marco Ancestral que você viu na terra firme... É a marca do Coração do Encante. Há séculos, meu povo e os ribeirinhos selaram um pacto de respeito mútuo aqui.”',
      '“Com estes fragmentos e a copaíba, prepare ou use o Amuleto das Águas diante da Cobra Grande depois de impedir as bombas de Firmino. Ela reconhecerá que vocês vieram restaurar a calma.”',
    ],
    choices: [
      {
        id: 'maira_decode_done',
        label: 'Receber o Amuleto das Águas e seguir para o desfecho.',
        nextNodeId: null,
      },
    ],
  },
  firmino_confront: {
    id: 'firmino_confront',
    speakerName: 'Coronel Firmino',
    speakerRole: 'Barão do Seringal',
    speakerAccent: '#d66e3a',
    paragraphs: [
      '“Quem deixou vocês entrarem no meu corte? Este rio vale mais em borracha do que todas essas palafitas apodrecidas juntas!”',
      '“Se aquela serpente velha espanta meus barqueiros, abro o canal na marra com pólvora. E quanto ao tal Coração do Encante nos papéis... isso já tem comprador em Belém.”',
    ],
    choices: [
      {
        id: 'firmino_stealth_expose',
        label: 'Seus documentos e cargas já estão expostos. Recue seus capatazes agora!',
        hint: 'Postura firme que pressiona Firmino a recuar',
        nextNodeId: null,
        effectTag: 'firmino_confronted',
      },
      {
        id: 'firmino_intimidate',
        label: 'A floresta já cobrou o preço no Seringal Velho. Não haverá explosão hoje.',
        hint: 'Impede o plano e altera o desfecho do acampamento',
        nextNodeId: null,
        effectTag: 'firmino_intimidated',
      },
    ],
  },
  cobra_finale_choice: {
    id: 'cobra_finale_choice',
    speakerName: 'Cobra Grande',
    speakerRole: 'Guardiã do Rio das Almas',
    speakerAccent: '#4e91a8',
    paragraphs: [
      'A superfície inteira do Rio das Almas se ergue em ondas concêntricas. O corpo colossal da Cobra Grande desliza ao redor da canoa e das palafitas, os olhos verde-âmbar fitando você através da chuva.',
      'Ela sente o cheiro de pólvora no acampamento e o medo dos moradores, mas também percebe quem caminha em sua margem.',
    ],
    choices: [
      {
        id: 'cobra_pacify_ritual',
        label: 'Erguer o Amuleto das Águas e entoar o pacto ensinado por Maíra.',
        hint: 'Requer Amuleto das Águas · Desfecho de entendimento e equilíbrio',
        requiresItemId: 'amuletos_aguas',
        nextNodeId: null,
        effectTag: 'cobra_pacify',
      },
      {
        id: 'cobra_calm_observe',
        label: 'Abaixar as armas, apagar a chama e demonstrar respeito às águas.',
        hint: 'Apazigua a entidade através da calma e proteção da comunidade',
        nextNodeId: null,
        effectTag: 'cobra_observe_calm',
      },
      {
        id: 'cobra_defend_strike',
        label: 'Atacar para afastar a criatura da vila à força.',
        hint: 'Confronto direto — salva a vila mas deixa o rio agitado',
        nextNodeId: null,
        effectTag: 'cobra_attack_repel',
      },
    ],
  },
  trabalhadores_resgatados_dialogo: {
    id: 'trabalhadores_resgatados_dialogo',
    speakerName: 'Mateus e Trabalhadores Resgatados',
    speakerRole: 'Seringueiros Libertados do Cativeiro',
    speakerAccent: '#e89b4b',
    paragraphs: [
      '“Deus e a mata abençoem vocês duas! Os capatazes de Firmino tomaram nossos remos e prenderam quem se recusava a carregar pólvora para dentro do igarapé.”',
      '“Escondemos um barco de madeira firme na margem sudeste (X: 14, Z: 16). Quando a Cobra Grande se erguer ou os capatazes fecharem o cerco, embarquem conosco para fugir rumo ao Coração da Mata!”',
    ],
    choices: [
      {
        id: 'workers_rescued_ok',
        label: 'Sigam juntos para a margem — ninguém fica para trás.',
        nextNodeId: null,
      },
    ],
  },
};

export function getChapter2Epilogue(choices: ChoiceFlags): {
  title: string;
  summary: string;
  consequences: string[];
} {
  const consequences: string[] = [];

  if (choices.helpedVillagers) {
    consequences.push(
      'Os moradores de São Miguel das Águas acolhem Iara e Tainá como aliadas após o auxílio com alimento e vestígios das crianças.'
    );
  } else {
    consequences.push(
      'São Miguel das Águas sobrevive, mas a desconfiança permanece entre as palafitas pela pressa da travessia.'
    );
  }

  if (choices.freedWorkers) {
    consequences.push(
      `Os ${Math.max(2, choices.rescuedWorkersCount)} trabalhadores libertados testemunham contra os crimes de Coronel Firmino no seringal.`
    );
  } else {
    consequences.push(
      'Alguns trabalhadores ainda aguardam socorro nas colocações rio acima após a fuga de Firmino.'
    );
  }

  if (choices.campApproach === 'stealth') {
    consequences.push(
      'A infiltração silenciosa pelo acampamento poupou vidas e pegou os capatazes de surpresa.'
    );
  } else if (choices.campApproach === 'confront') {
    consequences.push(
      'O embate direto contra os capatazes de Firmino quebrou o medo que dominava o acampamento.'
    );
  }

  if (choices.cobraApproach === 'pacify') {
    consequences.push(
      'Com o saber de Maíra e o respeito ao Encante, a Cobra Grande recuou em paz para o leito profundo e devolveu a calma ao rio.'
    );
  } else if (choices.cobraApproach === 'defend_attack') {
    consequences.push(
      'Repelida à força, a Cobra Grande mergulhou nas profundezas ferida e vigilante — o rio ainda guarda ressentimento.'
    );
  }

  return {
    title:
      choices.cobraApproach === 'pacify'
        ? 'O Pacto das Águas Restaurado'
        : 'Águas Revoltas, Comunidade Salva',
    summary:
      'Nos documentos apreendidos de Coronel Firmino, um mapa selado menciona repetidamente o "Coração do Encante". Iara reconhece o mesmo emblema gravado no Marco Ancestral do Seringal Velho. Maíra confirma o temor mais profundo: o Mapinguari não foi o único aviso da floresta — algo ainda mais antigo está sendo despertado.',
    consequences,
  };
}
