import React, { useEffect, useState } from 'react';
import { CHAPTER2_LOADING_TIPS } from '../data/chapter2Data';
import { CHAPTER3_LOADING_TIPS } from '../data/chapter3Data';
import { CHAPTER4_LOADING_TIPS } from '../data/chapter4Data';
import { CHAPTER5_LOADING_TIPS } from '../data/chapter5Data';
import { CHAPTER6_LOADING_TIPS } from '../data/chapter6Data';
import { CHARACTERS, GAME_ASSETS, LOADING_TIPS } from '../data/gameData';
import { ChapterId, CharacterId } from '../types/game';
import { GameLogo } from './GameLogo';

interface LoadingScreenProps {
  characterId: CharacterId;
  chapter?: ChapterId;
  locationName: string;
  onFinished: () => void;
}

const LOADING_STEPS_CH1 = [
  'Preparando terreno e leito do igarapé...',
  'Gerando copas de samaúmas e seringueiras...',
  'Condensando neblina e chuva tropical...',
  'Sincronizando sons da mata e lamparina...',
  'Abrindo trilha na Clareira do Seringal Velho...',
];

const LOADING_STEPS_CH2 = [
  'Traçando correntezas do Rio das Almas...',
  'Erguendo palafitas de São Miguel das Águas...',
  'Atracando canoa de itaúba no trapiche...',
  'Despertando o silêncio sobre o igarapé...',
  'Chegando a São Miguel das Águas...',
];

const LOADING_STEPS_CH3 = [
  'Abrindo raízes antigas da Sumaúma-Mãe...',
  'Acendendo os três Selos do Encante...',
  'Despertando esporos luminosos e espelhos d’água...',
  'Posicionando patrulhas de Coronel Firmino...',
  'Adentrando o Coração da Mata...',
];

const LOADING_STEPS_CH4 = [
  'Erguendo casas comerciais e armazéns de madeira...',
  'Carregando peles de borracha e trapiches do porto...',
  'Posicionando patrulhas de guardas e moradores...',
  'Atracando o Barco de Transporte da Resistência...',
  'Chegando à Cidade da Borracha...',
];

const LOADING_STEPS_CH5 = [
  'Iluminando raízes antigas e águas fosforescentes...',
  'Esculpindo cavernas naturais e o Rio Subterrâneo...',
  'Erguendo ruínas, cachoeira e as três Pedras da Memória...',
  'Despertando Aruã, Sombras da Floresta e o Guardião Antigo...',
  'Chegando à Terra dos Encantados...',
];

const LOADING_STEPS_CH6 = [
  'Erguendo raízes monumentais e o Santuário Central...',
  'Acendendo águas luminosas e a Lagoa da Cobra Grande...',
  'Posicionando os três Sítios de Proteção e a Ponte Natural...',
  'Reunindo Anselmo, Maíra, Aruã e os guardiões antigos...',
  'Adentrando O Último Encante...',
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  characterId,
  chapter = 1,
  locationName,
  onFinished,
}) => {
  const tips =
    chapter === 6
      ? CHAPTER6_LOADING_TIPS
      : chapter === 5
      ? CHAPTER5_LOADING_TIPS
      : chapter === 4
      ? CHAPTER4_LOADING_TIPS
      : chapter === 3
      ? CHAPTER3_LOADING_TIPS
      : chapter === 2
      ? CHAPTER2_LOADING_TIPS
      : LOADING_TIPS;
  const steps =
    chapter === 6
      ? LOADING_STEPS_CH6
      : chapter === 5
      ? LOADING_STEPS_CH5
      : chapter === 4
      ? LOADING_STEPS_CH4
      : chapter === 3
      ? LOADING_STEPS_CH3
      : chapter === 2
      ? LOADING_STEPS_CH2
      : LOADING_STEPS_CH1;

  const [progress, setProgress] = useState(8);
  const [tipIndex] = useState(() => Math.floor(Math.random() * tips.length));
  const [imgFailed, setImgFailed] = useState(false);

  const character = CHARACTERS[characterId];

  useEffect(() => {
    let current = 8;
    const interval = window.setInterval(() => {
      current = Math.min(100, current + 14 + Math.floor(Math.random() * 16));
      setProgress(current);
      if (current >= 100) {
        window.clearInterval(interval);
        window.setTimeout(onFinished, 220);
      }
    }, 160);

    return () => window.clearInterval(interval);
  }, [onFinished]);

  const stepIndex = Math.min(
    steps.length - 1,
    Math.floor((progress / 100) * steps.length)
  );

  return (
    <div className="relative min-h-screen w-full bg-[#070b09] text-[#e7e2d4] flex flex-col justify-between overflow-hidden p-6 sm:p-10">
      <div className="absolute inset-0">
        {!imgFailed ? (
          <img
            src={GAME_ASSETS.titleBackdrop}
            alt="Carregando cenário da Amazônia"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover opacity-25"
          />
        ) : (
          <div className="w-full h-full bg-[#080f0b]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#070b09] via-[#070b09]/80 to-[#070b09]/90" />
      </div>

      <div className="relative z-10 flex items-center justify-between">
        <GameLogo size="compact" />
        <div className="text-right text-xs text-[#9c9684]">
          <div>{character.name}</div>
          <div>{locationName}</div>
        </div>
      </div>

      <div className="relative z-10 max-w-2xl w-full mx-auto space-y-6">
        <div className="rounded-xl border border-white/10 bg-[#0d1410]/90 p-6 space-y-3">
          <p className="text-xs font-semibold text-[#c89b4b]">Conselho de Sobrevivência</p>
          <p className="text-sm sm:text-base text-[#e7e2d4] leading-relaxed">
            {tips[tipIndex]}
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="text-[#b9ab8a]">{steps[stepIndex]}</span>
            <span className="font-mono-tabular text-[#f4efe2] font-semibold">
              {progress}%
            </span>
          </div>
          <div
            className="h-2 w-full rounded-full bg-white/10 overflow-hidden"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-[#b58938] transition-all duration-150 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <div className="relative z-10 text-center text-xs text-[#757165]">
        Preparando ambiente 3D explorável...
      </div>
    </div>
  );
};
