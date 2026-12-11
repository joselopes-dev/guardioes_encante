import React, { useState } from 'react';
import { Hammer, Package, Trash2, X } from 'lucide-react';
import {
  CRAFTING_RECIPES,
  INVENTORY_ITEMS,
  MAX_CARRY_WEIGHT,
  MAX_INVENTORY_SLOTS,
} from '../data/gameData';
import {
  canCraftRecipe,
  getInventoryWeight,
  getItemCount,
} from '../storage/inventoryLogic';
import { InventorySlot, ItemCategory } from '../types/game';

interface InventoryModalProps {
  inventory: InventorySlot[];
  onUseItem: (itemId: string) => void;
  onDiscardItem: (itemId: string) => void;
  onCraftRecipe: (recipeId: string) => void;
  onClose: () => void;
}

type FilterTab = 'todos' | ItemCategory | 'fabricar';

export const InventoryModal: React.FC<InventoryModalProps> = ({
  inventory,
  onUseItem,
  onDiscardItem,
  onCraftRecipe,
  onClose,
}) => {
  const [tab, setTab] = useState<FilterTab>('todos');
  const totalWeight = getInventoryWeight(inventory);

  const tabs: { id: FilterTab; label: string }[] = [
    { id: 'todos', label: 'Todos' },
    { id: 'arma', label: 'Armas' },
    { id: 'municao', label: 'Flechas' },
    { id: 'planta_medicinal', label: 'Plantas' },
    { id: 'alimento', label: 'Alimentos' },
    { id: 'material', label: 'Materiais' },
    { id: 'missao', label: 'Missão' },
    { id: 'fabricar', label: 'Fabricar' },
  ];

  const categoryLabels: Record<ItemCategory, string> = {
    arma: 'Arma / Ferramenta',
    municao: 'Munição',
    planta_medicinal: 'Planta Medicinal',
    alimento: 'Alimento',
    material: 'Material',
    missao: 'Item de Missão',
  };

  const filteredSlots = inventory.filter((slot) => {
    const def = INVENTORY_ITEMS[slot.itemId];
    if (!def) return false;
    if (tab === 'todos') return true;
    return def.category === tab;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inventory-title"
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-xl border border-[#b58938]/35 bg-[#0f1612] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-[#0b110e]">
          <div className="flex items-center gap-3">
            <Package className="w-5 h-5 text-[#c89b4b]" />
            <div>
              <h2 id="inventory-title" className="font-display text-xl text-[#f4efe2]">
                Alforje e Inventário
              </h2>
              <p className="text-xs text-[#a6a293] font-mono-tabular">
                Peso {totalWeight.toFixed(2)} / {MAX_CARRY_WEIGHT.toFixed(1)} kg · Espaços{' '}
                {inventory.length} / {MAX_INVENTORY_SLOTS}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar inventário"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#a6a293] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="px-5 py-3 border-b border-white/10 flex flex-wrap gap-1.5 bg-[#0d1410]">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'bg-[#b58938] text-[#090d0b] font-semibold'
                  : 'bg-[#151e19] text-[#cfc8b6] hover:bg-[#1c2821]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {tab === 'fabricar' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {CRAFTING_RECIPES.map((recipe) => {
                const craftable = canCraftRecipe(inventory, recipe);
                const outputDef = INVENTORY_ITEMS[recipe.outputItemId];
                return (
                  <div
                    key={recipe.id}
                    className="rounded-xl border border-white/10 bg-[#131c17] p-4 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold text-sm text-[#f4efe2]">
                          {recipe.title}
                        </h3>
                        <span className="font-mono-tabular text-xs text-[#c89b4b]">
                          +{recipe.outputQty} {outputDef?.name}
                        </span>
                      </div>
                      <p className="text-xs text-[#a6a293] leading-relaxed">
                        {recipe.description}
                      </p>
                      <div className="pt-1 space-y-1 text-xs">
                        {recipe.ingredients.map((ing) => {
                          const have = getItemCount(inventory, ing.itemId);
                          const ingDef = INVENTORY_ITEMS[ing.itemId];
                          const ok = have >= ing.quantity;
                          return (
                            <div
                              key={ing.itemId}
                              className={`flex justify-between font-mono-tabular ${
                                ok ? 'text-[#7fd19e]' : 'text-[#d9847b]'
                              }`}
                            >
                              <span>{ingDef?.name ?? ing.itemId}</span>
                              <span>
                                {have}/{ing.quantity}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!craftable}
                      onClick={() => onCraftRecipe(recipe.id)}
                      className={`min-h-[42px] px-4 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap ${
                        craftable
                          ? 'bg-[#5ea87b] hover:bg-[#6ebf8d] text-[#090d0b] cursor-pointer'
                          : 'bg-[#1a221d] text-[#6d6a5f] cursor-not-allowed'
                      }`}
                    >
                      <Hammer className="w-3.5 h-3.5" />
                      <span>Fabricar</span>
                    </button>
                  </div>
                );
              })}
            </div>
          ) : filteredSlots.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#9c9684]">
              Nenhum item encontrado nesta categoria.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredSlots.map((slot) => {
                const def = INVENTORY_ITEMS[slot.itemId];
                if (!def) return null;
                return (
                  <div
                    key={slot.itemId}
                    className="rounded-xl border border-white/10 bg-[#131c17] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs text-[#9c9684]">
                            {categoryLabels[def.category]}
                          </div>
                          <h3 className="text-sm font-semibold text-[#f4efe2]">
                            {def.name}
                          </h3>
                        </div>
                        <div className="text-right font-mono-tabular">
                          <div className="text-sm font-semibold text-[#c89b4b]">
                            x{slot.quantity}
                          </div>
                          <div className="text-[11px] text-[#888374]">
                            {(def.weight * slot.quantity).toFixed(2)} kg
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-[#b5b0a1] leading-relaxed">
                        {def.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1 border-t border-white/5">
                      {def.usable && (
                        <button
                          type="button"
                          onClick={() => onUseItem(slot.itemId)}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-md bg-[#5ea87b] hover:bg-[#6ebf8d] text-[#090d0b] text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Usar
                        </button>
                      )}
                      {def.discardable && (
                        <button
                          type="button"
                          onClick={() => onDiscardItem(slot.itemId)}
                          className="min-h-[36px] px-3 py-1.5 rounded-md border border-[#c45147]/40 bg-[#1e1211] hover:bg-[#2c1917] text-[#eab4ae] text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Descartar</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-white/10 bg-[#0b110e] flex items-center justify-between text-xs text-[#9c9684]">
          <span>Atalho: tecla I para abrir ou fechar</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-1.5 rounded-lg bg-[#b58938] hover:bg-[#c89b4b] text-[#090d0b] font-semibold cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
