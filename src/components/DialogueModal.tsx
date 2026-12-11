import React from 'react';
import { MessageSquare, Lock, X } from 'lucide-react';
import { getItemCount } from '../storage/inventoryLogic';
import { DialogueChoice, DialogueNode, InventorySlot } from '../types/game';

interface DialogueModalProps {
  node: DialogueNode;
  inventory: InventorySlot[];
  onSelectChoice: (choice: DialogueChoice) => void;
  onClose: () => void;
}

export const DialogueModal: React.FC<DialogueModalProps> = ({
  node,
  inventory,
  onSelectChoice,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/78 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialogue-speaker-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-[#b58938]/40 bg-[#0d1410] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 bg-[#090e0b] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-lg border border-white/15 flex items-center justify-center shrink-0 font-display text-lg font-semibold text-[#090d0b]"
              style={{ backgroundColor: node.speakerAccent }}
            >
              {node.speakerName[0]}
            </div>
            <div className="min-w-0">
              <h2
                id="dialogue-speaker-title"
                className="font-display text-lg sm:text-xl text-[#f4efe2] truncate"
              >
                {node.speakerName}
              </h2>
              <p className="text-xs text-[#a6a293] truncate">{node.speakerRole}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar diálogo"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#a6a293] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="space-y-3 text-sm sm:text-base text-[#e3dcc9] leading-relaxed">
            {node.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>

          <div className="pt-3 border-t border-white/10 space-y-2.5">
            {node.choices.map((ch) => {
              const missingReq = ch.requiresItemId
                ? getItemCount(inventory, ch.requiresItemId) <= 0
                : false;

              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled={missingReq}
                  onClick={() => onSelectChoice(ch)}
                  className={`w-full text-left rounded-lg border px-4 py-3 transition-colors flex items-start justify-between gap-3 ${
                    missingReq
                      ? 'border-white/10 bg-[#121815] text-[#6d6a5f] cursor-not-allowed'
                      : 'border-[#b58938]/40 bg-[#131d17] hover:bg-[#1a2820] hover:border-[#c89b4b] text-[#f4efe2] cursor-pointer'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="text-sm font-medium">{ch.label}</div>
                    {ch.hint && (
                      <div className="text-xs text-[#9c9684]">{ch.hint}</div>
                    )}
                  </div>
                  <div className="shrink-0 mt-0.5">
                    {missingReq ? (
                      <Lock className="w-4 h-4 text-[#777368]" />
                    ) : (
                      <MessageSquare className="w-4 h-4 text-[#c89b4b]" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
