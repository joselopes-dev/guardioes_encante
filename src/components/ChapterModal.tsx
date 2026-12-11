import React from 'react';
import { Anchor, ArrowRight, Compass, FileText, RotateCcw, Waves, X } from 'lucide-react';
import { getChapter2Epilogue } from '../data/chapter2Data';
import { ChoiceFlags } from '../types/game';

interface Chapter1CompleteModalProps {
  onStartBoatEscape: () => void;
  onStayInChapter1: () => void;
}

export const Chapter1CompleteModal: React.FC<Chapter1CompleteModalProps> = ({
  onStartBoatEscape,
  onStayInChapter1,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ch1-complete-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#c89b4b]/45 bg-[#0d1410] p-6 sm:p-7 space-y-5 shadow-2xl">
        <div className="space-y-1.5 border-b border-white/10 pb-3">
          <p className="text-xs font-semibold text-[#5ea87b] uppercase tracking-wider">
            Fim do Capítulo I · Seringal Velho
          </p>
          <h2 id="ch1-complete-title" className="font-display text-2xl text-[#f4efe2]">
            A Última Travessia pelo Igarapé
          </h2>
        </div>

        <p className="text-sm text-[#d6cfbd] leading-relaxed">
          Você reuniu os vestígios do seringal e sobreviveu ao rugido do Mapinguari. Agora o cais do igarapé está ao alcance — embarque na canoa para atravessar as correntezas rumo a São Miguel das Águas!
        </p>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={onStayInChapter1}
            className="min-h-[44px] px-4 py-2.5 rounded-lg border border-white/15 bg-[#141d18] hover:bg-[#1c2821] text-sm font-medium text-[#e7e2d4] cursor-pointer"
          >
            Continuar na Clareira
          </button>
          <button
            type="button"
            onClick={onStartBoatEscape}
            className="flex-1 min-h-[46px] px-5 py-2.5 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Iniciar Fuga de Canoa (Fase 2)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface Chapter2FinaleModalProps {
  choices: ChoiceFlags;
  onStartBoatEscape: () => void;
  onContinueChapter3: () => void;
  onSaveAndReturn: () => void;
  onKeepExploring: () => void;
  escapeAlreadyDone?: boolean;
}

export const Chapter2FinaleModal: React.FC<Chapter2FinaleModalProps> = ({
  choices,
  onStartBoatEscape,
  onContinueChapter3,
  onSaveAndReturn,
  onKeepExploring,
  escapeAlreadyDone = false,
}) => {
  const epilogue = getChapter2Epilogue(choices);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/86 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ch2-finale-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-[#c89b4b]/45 bg-[#0b120e] p-6 sm:p-8 space-y-5 shadow-2xl my-auto">
        <div className="space-y-1.5 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#62d9b8]">
            <Waves className="w-4 h-4" />
            <span>Capítulo II · São Miguel das Águas</span>
          </div>
          <h2 id="ch2-finale-title" className="font-display text-2xl sm:text-3xl text-[#f4efe2]">
            {epilogue.title}
          </h2>
        </div>

        <p className="text-sm sm:text-base text-[#ddd6c4] leading-relaxed">
          {epilogue.summary}
        </p>

        <div className="rounded-lg border border-white/10 bg-[#101914] p-4 space-y-2">
          <h3 className="text-xs font-semibold text-[#c89b4b]">
            Consequências de suas Escolhas
          </h3>
          <ul className="space-y-1.5 text-xs sm:text-sm text-[#cfc8b6]">
            {epilogue.consequences.map((item, i) => (
              <li key={i} className="leading-relaxed">
                • {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-[#c89b4b]/30 bg-[#151811] p-4 space-y-1.5 text-xs sm:text-sm text-[#e6dec8]">
          <p className="font-semibold text-[#c89b4b]">
            Missão 4 · A Fuga pelo Rio das Almas
          </p>
          <p className="leading-relaxed">
            {escapeAlreadyDone
              ? 'PASSAGEM DESBLOQUEADA — O Portal Ancestral (X: 25, Z: 16) conduz agora ao Capítulo III · O Coração da Mata.'
              : 'Os trabalhadores resgatados aguardam no barco de madeira (X: 14, Z: 16) para a fuga decisiva pelo rio até a passagem para O Coração da Mata!'}
          </p>
        </div>

        <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={onSaveAndReturn}
            className="min-h-[42px] px-3 py-2 text-xs text-[#9c9684] hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Salvar e Voltar ao Menu</span>
          </button>
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onKeepExploring}
              className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 rounded-lg border border-white/15 bg-[#141d18] hover:bg-[#1c2821] text-xs sm:text-sm font-medium text-[#e7e2d4] cursor-pointer"
            >
              Explorar o Rio
            </button>
            <button
              type="button"
              onClick={escapeAlreadyDone ? onContinueChapter3 : onStartBoatEscape}
              className="flex-1 sm:flex-initial min-h-[44px] px-5 py-2 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>
                {escapeAlreadyDone
                  ? 'Seguir para a Fase 3: Coração da Mata'
                  : 'Embarcar na Fuga pelo Rio'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface Chapter3FinaleModalProps {
  outcome: 'harmony' | 'guardian';
  onContinueChapter4: () => void;
  onKeepExploring: () => void;
  onSaveAndReturn: () => void;
}

export const Chapter3FinaleModal: React.FC<Chapter3FinaleModalProps> = ({
  outcome,
  onContinueChapter4,
  onKeepExploring,
  onSaveAndReturn,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ch3-finale-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-[#62e6b8]/45 bg-[#0a130f] p-6 sm:p-8 space-y-5 shadow-2xl my-auto">
        <div className="space-y-1.5 border-b border-white/10 pb-4">
          <p className="text-xs font-semibold text-[#62e6b8]">
            Capítulo III Concluído · Passagem Oculta Desbloqueada
          </p>
          <h2 id="ch3-finale-title" className="font-display text-2xl sm:text-3xl text-[#f4efe2]">
            {outcome === 'harmony'
              ? 'A Memória da Mata Restaurada'
              : 'O Juramento do Santuário'}
          </h2>
        </div>

        <p className="text-sm sm:text-base text-[#ddd6c4] leading-relaxed">
          {outcome === 'harmony'
            ? 'Com os três Selos do Encante despertos e as cargas de Firmino desarmadas, a Sumaúma-Mãe derrama luz dourada sobre todo o vale. O Mapinguari e a Cobra Grande reconhecem a trégua — mas os papéis capturados mostram que Coronel Firmino organiza uma expedição maior na Cidade da Borracha para invadir este território.'
            : 'Você ergue o Coração do Encante sob a copa ancestral da Sumaúma-Mãe. A patrulha de Coronel Firmino recua em debandada, revelando a passagem oculta (X: 20, Z: 12) rumo à base principal do coronel na Cidade da Borracha.'}
        </p>

        <div className="rounded-lg border border-[#62d6f0]/35 bg-[#101c1c] p-4 text-xs sm:text-sm text-[#d8f4fa]">
          PASSAGEM DESBLOQUEADA — PREPARE-SE PARA A PRÓXIMA REGIÃO: Capítulo IV · A Cidade da Borracha.
        </div>

        <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={onSaveAndReturn}
            className="min-h-[42px] px-3 py-2 text-xs text-[#9c9684] hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Salvar e Voltar ao Menu</span>
          </button>
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onKeepExploring}
              className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 rounded-lg border border-white/15 bg-[#141d18] hover:bg-[#1c2821] text-xs sm:text-sm font-medium text-[#e7e2d4] cursor-pointer"
            >
              Continuar Explorando
            </button>
            <button
              type="button"
              onClick={onContinueChapter4}
              className="flex-1 sm:flex-initial min-h-[44px] px-5 py-2 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Avançar para Fase 4: A Cidade da Borracha</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface Chapter4FinaleModalProps {
  rescuedCount: number;
  sideCompletedCount: number;
  onContinueChapter5: () => void;
  onKeepExploring: () => void;
  onSaveAndReturn: () => void;
}

export const Chapter4FinaleModal: React.FC<Chapter4FinaleModalProps> = ({
  rescuedCount,
  sideCompletedCount,
  onContinueChapter5,
  onKeepExploring,
  onSaveAndReturn,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ch4-finale-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-[#c89b4b]/50 bg-[#0a130f] p-6 sm:p-8 space-y-5 shadow-2xl my-auto">
        <div className="space-y-1.5 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#62e6b8]">
            <Anchor className="w-4 h-4" />
            <span>Capítulo IV Concluído · Passagem para Fase 5 Desbloqueada</span>
          </div>
          <h2 id="ch4-finale-title" className="font-display text-2xl sm:text-3xl text-[#f4efe2]">
            Rumo à Terra dos Encantados
          </h2>
        </div>

        <p className="text-sm sm:text-base text-[#ddd6c4] leading-relaxed">
          Sob o comando de Iara, Tainá e Bento, o Barco de Transporte rompe o bloqueio do Porto de Vila Esperança! Os planos de exploração de Coronel Firmino foram expostos, os trabalhadores navegaram para a liberdade e a rota fluvial secreta agora conduz ao território protegido da Terra dos Encantados.
        </p>

        <div className="rounded-lg border border-white/10 bg-[#101914] p-4 space-y-1.5 text-xs sm:text-sm text-[#cfc8b6]">
          <div>• Regiões atravessadas e desbloqueadas: Seringal Velho, Rio das Almas, Coração da Mata e Cidade da Borracha</div>
          <div>• Sobreviventes e trabalhadores resgatados: {Math.max(4, rescuedCount)}</div>
          <div>• Missões secundárias da jornada concluídas: {sideCompletedCount}</div>
        </div>

        <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={onSaveAndReturn}
            className="min-h-[42px] px-3 py-2 text-xs text-[#9c9684] hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Salvar e Voltar ao Menu</span>
          </button>
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onKeepExploring}
              className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 rounded-lg border border-white/15 bg-[#141d18] hover:bg-[#1c2821] text-xs sm:text-sm font-medium text-[#e7e2d4] cursor-pointer"
            >
              Explorar a Cidade
            </button>
            <button
              type="button"
              onClick={onContinueChapter5}
              className="flex-1 sm:flex-initial min-h-[44px] px-5 py-2 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Seguir para Fase 5: A Terra dos Encantados</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface Chapter5FinaleModalProps {
  memoryStonesCount: number;
  shadowsObserved: number;
  sideCompletedCount: number;
  onContinueChapter6: () => void;
  onKeepExploring: () => void;
  onSaveAndReturn: () => void;
}

export const Chapter5FinaleModal: React.FC<Chapter5FinaleModalProps> = ({
  memoryStonesCount,
  shadowsObserved,
  sideCompletedCount,
  onContinueChapter6,
  onKeepExploring,
  onSaveAndReturn,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ch5-finale-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-[#62d9b8]/55 bg-[#081312] p-6 sm:p-8 space-y-5 shadow-2xl my-auto">
        <div className="space-y-1.5 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#62d6f0]">
            <Waves className="w-4 h-4" />
            <span>Capítulo V Concluído · Passagem para O Último Encante Desbloqueada</span>
          </div>
          <h2 id="ch5-finale-title" className="font-display text-2xl sm:text-3xl text-[#f4efe2]">
            O Segredo do Último Encante
          </h2>
        </div>

        <p className="text-sm sm:text-base text-[#ddd6c4] leading-relaxed">
          Após navegar pelo Rio Subterrâneo, decifrar as Pedras da Memória com Maíra e Aruã, e alcançar a paz diante do Guardião Antigo, Iara e Tainá rompem as corredeiras da caverna levando os Registros Antigos. O plano de Coronel Firmino para aprisionar a nascente que une o Mapinguari à Cobra Grande foi descoberto — e o portal monumental do Último Encante aguarda além do vale.
        </p>

        <div className="rounded-lg border border-white/10 bg-[#0d1c1a] p-4 space-y-1.5 text-xs sm:text-sm text-[#cfc8b6]">
          <div>• Pedras da Memória investigadas: {Math.max(3, memoryStonesCount)} / 3</div>
          <div>• Sombras da Floresta observadas com lucidez: {shadowsObserved}</div>
          <div>• Missões secundárias da campanha concluídas: {sideCompletedCount}</div>
        </div>

        <div className="rounded-lg border border-[#5ea87b]/50 bg-[#0f2218] p-3.5 text-xs sm:text-sm font-semibold text-[#9de6b8]">
          PASSAGEM DESBLOQUEADA — PREPARE-SE PARA O CAPÍTULO FINAL: O ÚLTIMO ENCANTE.
        </div>

        <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={onSaveAndReturn}
            className="min-h-[42px] px-3 py-2 text-xs text-[#9c9684] hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Salvar e Voltar ao Menu</span>
          </button>
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onKeepExploring}
              className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 rounded-lg border border-white/15 bg-[#141d18] hover:bg-[#1c2821] text-xs sm:text-sm font-medium text-[#e7e2d4] cursor-pointer"
            >
              Continuar Explorando
            </button>
            <button
              type="button"
              onClick={onContinueChapter6}
              className="flex-1 sm:flex-initial min-h-[44px] px-5 py-2 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Avançar para Fase 6: O Último Encante</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface IntelReaderModalProps {
  kind:
    | 'mapa_fluvial'
    | 'documentos_seringal'
    | 'planos_firmino_cidade'
    | 'manifesto_porto'
    | 'registros_encante'
    | 'planos_finais_firmino'
    | 'selo_ultimo_encante';
  onClose: () => void;
}

export const IntelReaderModal: React.FC<IntelReaderModalProps> = ({ kind, onClose }) => {
  const isMap = kind === 'mapa_fluvial';
  const titleMap: Record<IntelReaderModalProps['kind'], string> = {
    mapa_fluvial: 'Mapa Fluvial do Rio das Almas',
    documentos_seringal: 'Documentos de Coronel Firmino',
    planos_firmino_cidade: 'Planos da Operação · Coração do Encante',
    manifesto_porto: 'Manifesto do Porto Fluvial (1894)',
    registros_encante: 'Registros Antigos · O Último Encante',
    planos_finais_firmino: 'Ordens Finais de Coronel Firmino',
    selo_ultimo_encante: 'Selo Vivo do Último Encante',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#b58938]/40 bg-[#101713] p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            {isMap ? (
              <Compass className="w-5 h-5 text-[#c89b4b]" />
            ) : (
              <FileText className="w-5 h-5 text-[#c89b4b]" />
            )}
            <h2 className="font-display text-xl text-[#f4efe2]">{titleMap[kind]}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar leitura"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#a6a293] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {kind === 'mapa_fluvial' ? (
          <div className="space-y-2.5 text-xs sm:text-sm text-[#cfc8b6]">
            <p>Carta ribeirinha traçada a carvão por Anselmo:</p>
            <ul className="space-y-1.5 bg-[#0b110e] rounded-lg p-3.5 border border-white/10 font-mono-tabular">
              <li>• Oeste (X -16 a -6): Vila e Palafitas de São Miguel das Águas</li>
              <li>• Nordeste (X +11, Z -18): Igarapé dos Esquecidos (acesso de canoa)</li>
              <li>• Leste (X +15 a +25): Barranca e Acampamento de Coronel Firmino</li>
              <li>• Sudeste (X +7, Z +17): Bacia Funda e Ruínas Submersas</li>
            </ul>
          </div>
        ) : kind === 'planos_firmino_cidade' ? (
          <div className="space-y-3 text-xs sm:text-sm text-[#cfc8b6] leading-relaxed">
            <p className="italic text-[#e5dcc6] bg-[#0b110e] rounded-lg p-3.5 border border-white/10">
              “Memorando Confidencial — Partida autorizada da Cidade da Borracha com 40 homens e barcaças de carga para abrir picada definitiva até o território protegido conhecido como{' '}
              <strong className="text-[#c89b4b]">Coração do Encante</strong>. Usar mão de obra retida no pátio para corte rápido de seringa e abertura da rota.”
            </p>
            <p>
              Leve este dossiê a Bento nos trapiches do porto para organizar a fuga e bloquear a expedição.
            </p>
          </div>
        ) : kind === 'manifesto_porto' ? (
          <div className="space-y-3 text-xs sm:text-sm text-[#cfc8b6] leading-relaxed">
            <p className="bg-[#0b110e] rounded-lg p-3.5 border border-white/10 font-mono-tabular">
              Carga registrada no Cais Principal: 120 peles de borracha, 18 caixas de pólvora negra e lista de 24 seringueiros impedidos de deixar o Pátio Sudoeste por dívidas forjadas no barracão.
            </p>
          </div>
        ) : kind === 'registros_encante' ? (
          <div className="space-y-3 text-xs sm:text-sm text-[#cfc8b6] leading-relaxed">
            <p className="italic text-[#e5dcc6] bg-[#0b110e] rounded-lg p-3.5 border border-white/10">
              “Diário da Frente Subterrânea — As estelas sob o Rio Subterrâneo confirmam que o mesmo veio espiritual sustenta o Mapinguari na terra firme e a Cobra Grande nos rios. Se cravarmos estacas de ferro além da galeria leste, poderemos aprisionar a nascente do{' '}
              <strong className="text-[#62d9b8]">Último Encante</strong> e submeter toda a bacia.”
            </p>
            <p>
              As inscrições finais apontam que a única saída segura durante a cheia subterrânea fica na embocadura leste da caverna (X: 19, Z: -17), rumo ao portal do Último Encante.
            </p>
          </div>
        ) : kind === 'planos_finais_firmino' ? (
          <div className="space-y-3 text-xs sm:text-sm text-[#cfc8b6] leading-relaxed">
            <p className="italic text-[#e5dcc6] bg-[#0b110e] rounded-lg p-3.5 border border-white/10">
              “Ordem Máxima de Ocupação — Romper a Ponte Sagrada do Santuário ao cair da neblina, cravar estacas de drenagem na Gruta Norte e aprisionar o núcleo do{' '}
              <strong className="text-[#c89b4b]">Coração do Encante</strong> antes que os dois guardiões da mata despertem juntos.”
            </p>
            <p>
              Use estas provas diante de Coronel Firmino (X: 11, Z: 2) durante o confronto decisivo para expor sua ambição aos guardiões.
            </p>
          </div>
        ) : kind === 'selo_ultimo_encante' ? (
          <div className="space-y-3 text-xs sm:text-sm text-[#cfc8b6] leading-relaxed">
            <p className="italic text-[#e5dcc6] bg-[#0b110e] rounded-lg p-3.5 border border-white/10">
              “Selo Vivo de Aruã e Maíra — Relíquia entrelaçada com seiva antiga e raízes da Sumaúma-Mãe. Pulsa em sintonia com os três Sítios de Proteção e permite selar o Pacto Vivo no Coração do Encante.”
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-xs sm:text-sm text-[#cfc8b6] leading-relaxed">
            <p className="italic text-[#e5dcc6] bg-[#0b110e] rounded-lg p-3.5 border border-white/10">
              “Ordem de serviço — Represar o igarapé norte e detonar as pedras da bacia sul na
              próxima cheia. Compradores em Belém exigem a localização exata do símbolo chamado{' '}
              <strong className="text-[#c89b4b]">Coração do Encante</strong> antes que os
              seringueiros fujam.”
            </p>
            <p>
              No verso da folha há o desenho de uma espiral envolta por raízes — o mesmo selo
              encontrado por Iara e Tainá no Seringal Velho.
            </p>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] text-xs font-semibold cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
