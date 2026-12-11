import {
  INVENTORY_ITEMS,
  MAX_CARRY_WEIGHT,
  MAX_INVENTORY_SLOTS,
} from '../data/gameData';
import { CraftingRecipe, InventorySlot } from '../types/game';

export function getInventoryWeight(inventory: InventorySlot[]): number {
  return inventory.reduce((sum, slot) => {
    const def = INVENTORY_ITEMS[slot.itemId];
    return sum + (def ? def.weight * slot.quantity : 0);
  }, 0);
}

export function getItemCount(inventory: InventorySlot[], itemId: string): number {
  return inventory.reduce(
    (sum, s) => (s.itemId === itemId ? sum + s.quantity : sum),
    0
  );
}

export function canAddItem(
  inventory: InventorySlot[],
  itemId: string,
  quantity: number
): { ok: boolean; reason?: string } {
  const def = INVENTORY_ITEMS[itemId];
  if (!def || quantity <= 0) return { ok: false, reason: 'Item inválido.' };

  const isMissionItem = def.category === 'missao';

  // Prevent duplicate non-stackable items (e.g., weapons/mission items)
  const existing = inventory.find((s) => s.itemId === itemId);
  if (def.maxStack === 1 && existing && existing.quantity >= 1) {
    return { ok: false, reason: `${def.name} já está em sua posse.` };
  }

  if (!isMissionItem) {
    const currentWeight = getInventoryWeight(inventory);
    if (currentWeight + def.weight * quantity > MAX_CARRY_WEIGHT + 0.001) {
      return {
        ok: false,
        reason: 'Capacidade de carga máxima atingida. Use ou descarte itens.',
      };
    }

    if (!existing && inventory.length >= MAX_INVENTORY_SLOTS) {
      return { ok: false, reason: 'Mochila cheia (limite de espaços atingido).' };
    }
  }

  return { ok: true };
}

export function addItemToInventory(
  inventory: InventorySlot[],
  itemId: string,
  quantity: number
): { nextInventory: InventorySlot[]; added: number; reason?: string } {
  const def = INVENTORY_ITEMS[itemId];
  if (!def || quantity <= 0) {
    return { nextInventory: inventory, added: 0, reason: 'Item inválido.' };
  }

  const isMissionItem = def.category === 'missao';
  const check = canAddItem(inventory, itemId, 1);
  if (!check.ok) {
    return { nextInventory: inventory, added: 0, reason: check.reason };
  }

  const cloned = inventory.map((s) => ({ ...s }));
  let remaining = quantity;
  let added = 0;
  let currentWeight = getInventoryWeight(cloned);

  // Fill existing stack up to maxStack & weight limit (mission items bypass weight/slot limits)
  const existing = cloned.find((s) => s.itemId === itemId);
  if (existing) {
    while (
      remaining > 0 &&
      existing.quantity < def.maxStack &&
      (isMissionItem || currentWeight + def.weight <= MAX_CARRY_WEIGHT + 0.001)
    ) {
      existing.quantity += 1;
      currentWeight += def.weight;
      remaining -= 1;
      added += 1;
    }
  } else if (isMissionItem || cloned.length < MAX_INVENTORY_SLOTS) {
    const newSlot: InventorySlot = { itemId, quantity: 0 };
    while (
      remaining > 0 &&
      newSlot.quantity < def.maxStack &&
      (isMissionItem || currentWeight + def.weight <= MAX_CARRY_WEIGHT + 0.001)
    ) {
      newSlot.quantity += 1;
      currentWeight += def.weight;
      remaining -= 1;
      added += 1;
    }
    if (newSlot.quantity > 0) {
      cloned.push(newSlot);
    }
  }

  return {
    nextInventory: cloned,
    added,
    reason:
      added < quantity
        ? 'Peso máximo atingido; parte dos itens não coube.'
        : undefined,
  };
}

export function removeItemFromInventory(
  inventory: InventorySlot[],
  itemId: string,
  quantity: number
): { nextInventory: InventorySlot[]; removed: boolean } {
  if (quantity <= 0) return { nextInventory: inventory, removed: false };
  const total = getItemCount(inventory, itemId);
  if (total < quantity) {
    return { nextInventory: inventory, removed: false };
  }

  let toRemove = quantity;
  const next: InventorySlot[] = [];
  for (const slot of inventory) {
    if (slot.itemId === itemId && toRemove > 0) {
      const take = Math.min(slot.quantity, toRemove);
      toRemove -= take;
      const left = slot.quantity - take;
      if (left > 0) {
        next.push({ itemId: slot.itemId, quantity: left });
      }
    } else {
      next.push({ ...slot });
    }
  }

  return { nextInventory: next, removed: true };
}

export function canCraftRecipe(
  inventory: InventorySlot[],
  recipe: CraftingRecipe
): boolean {
  return recipe.ingredients.every(
    (ing) => getItemCount(inventory, ing.itemId) >= ing.quantity
  );
}

export function craftRecipeInInventory(
  inventory: InventorySlot[],
  recipe: CraftingRecipe
): { nextInventory: InventorySlot[]; ok: boolean; reason?: string } {
  if (!canCraftRecipe(inventory, recipe)) {
    return {
      nextInventory: inventory,
      ok: false,
      reason: 'Ingredientes insuficientes.',
    };
  }

  let working = inventory.map((s) => ({ ...s }));
  for (const ing of recipe.ingredients) {
    const res = removeItemFromInventory(working, ing.itemId, ing.quantity);
    if (!res.removed) {
      return {
        nextInventory: inventory,
        ok: false,
        reason: 'Ingredientes insuficientes.',
      };
    }
    working = res.nextInventory;
  }

  const addRes = addItemToInventory(
    working,
    recipe.outputItemId,
    recipe.outputQty
  );
  if (addRes.added <= 0) {
    return {
      nextInventory: inventory,
      ok: false,
      reason: addRes.reason ?? 'Sem espaço na mochila.',
    };
  }

  return { nextInventory: addRes.nextInventory, ok: true };
}
