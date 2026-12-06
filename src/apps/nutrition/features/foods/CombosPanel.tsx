import { useEffect, useState } from 'react';
import { Button, Sheet, NumberInput, EmptyState, SwipeAction } from '@nutrition/components/ui';
import { Plus, Trash2 } from 'lucide-react';
import { useFoodsStore } from '@nutrition/store/foodsStore';
import { useUIStore } from '@nutrition/store/uiStore';
import { FoodSearchSheet } from '@nutrition/features/nutrition/FoodSearchSheet';
import type { Combo, Food } from '@nutrition/types';
import { macrosForItem, sumMacros } from '@nutrition/lib/nutrition';
import { fmtG, fmtKcal } from '@nutrition/lib/format';

export function CombosPanel() {
  const combos = useFoodsStore((s) => s.combos);
  const upsertCombo = useFoodsStore((s) => s.upsertCombo);
  const deleteCombo = useFoodsStore((s) => s.deleteCombo);
  const restoreCombo = useFoodsStore((s) => s.restoreCombo);
  const byId = useFoodsStore((s) => s.byId);
  const toast = useUIStore((s) => s.toast);
  const [editor, setEditor] = useState<Combo | 'new' | null>(null);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h2 className="section-label">Repas favoris / combos</h2>
        <Button size="sm" variant="secondary" leadingIcon={<Plus size={16} />} onClick={() => setEditor('new')}>Nouveau</Button>
      </div>

      {combos.length === 0 ? (
        <EmptyState title="Aucun combo" description="Crée un combo pour réutiliser un repas en 1 tap (ex: 'Petit-déj type')." />
      ) : (
        <ul className="space-y-2">
          {combos.map((c) => {
            const totals = sumMacros(c.items.map((it) => macrosForItem(byId(it.foodId), { foodId: it.foodId, grams: it.grams, cooked: !!it.cooked })));
            return (
              <li key={c.id}>
                <SwipeAction onDelete={async () => {
                  const removed = await deleteCombo(c.id);
                  toast('Combo supprimé', 'success', {
                    action: { label: 'Annuler', onPress: () => removed && restoreCombo(removed) }
                  });
                }}>
                  <button className="w-full text-left px-3 py-3" onClick={() => setEditor(c)}>
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{c.name}</span>
                      <span className="text-xs text-text-muted">{c.items.length} aliments</span>
                    </div>
                    <div className="text-xs text-text-muted mt-0.5">
                      {fmtKcal(totals.kcal)} • P {fmtG(totals.protein)} • G {fmtG(totals.carbs)} • L {fmtG(totals.fat)}
                    </div>
                  </button>
                </SwipeAction>
              </li>
            );
          })}
        </ul>
      )}

      <ComboEditor
        combo={editor}
        onClose={() => setEditor(null)}
        onSave={async (name, items) => {
          await upsertCombo({ id: editor !== 'new' && editor ? editor.id : undefined, name, items });
          setEditor(null);
        }}
      />
    </div>
  );
}

function ComboEditor({
  combo,
  onClose,
  onSave
}: {
  combo: Combo | 'new' | null;
  onClose: () => void;
  onSave: (name: string, items: Combo['items']) => Promise<void>;
}) {
  const open = combo !== null;
  const editing = combo !== 'new' && combo !== null ? combo : null;
  const [name, setName] = useState(editing?.name ?? '');
  const [items, setItems] = useState<Combo['items']>(editing?.items ?? []);
  const [pickerOpen, setPickerOpen] = useState(false);
  const byId = useFoodsStore((s) => s.byId);

  useEffect(() => {
    if (open) {
      setName(editing?.name ?? '');
      setItems(editing?.items ?? []);
    }
  }, [open, editing]);

  const onPick = (f: Food) => {
    setItems((arr) => [...arr, { foodId: f.id, grams: 100, cooked: false }]);
    setPickerOpen(false);
  };

  return (
    <>
      <Sheet open={open} onClose={onClose} title={editing ? 'Modifier le combo' : 'Nouveau combo'}>
        <div className="space-y-4">
          {/* Nom en grand dans une carte, comme a la creation de seance. */}
          <div className="rounded-2xl border border-border bg-surface transition-shadow focus-within:ring-2 focus-within:ring-brand">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nom (ex. Petit-déj type)"
              aria-label="Nom du combo"
              className="w-full bg-transparent px-4 py-3.5 font-display text-[20px] font-extrabold tracking-[-0.4px] text-text placeholder:text-text-faint focus:outline-none"
            />
          </div>

          <div>
            {items.length === 0 ? (
              /* Combo vide : la seule chose a faire, en grand. */
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="pressable pressable-wide flex w-full flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-brand/40 bg-brand-soft px-6 py-10 text-brand"
              >
                <span className="grid h-14 w-14 place-items-center rounded-full bg-brand text-white shadow-[0_6px_16px_-6px_rgba(10,132,255,0.7)]">
                  <Plus size={28} strokeWidth={2.6} />
                </span>
                <span className="font-display text-[18px] font-extrabold">Ajouter des aliments</span>
              </button>
            ) : (
              <Button block variant="secondary" leadingIcon={<Plus size={16} />} onClick={() => setPickerOpen(true)} className="mb-3">
                Ajouter un aliment
              </Button>
            )}
            <ul className="space-y-2">
              {items.map((it, idx) => (
                <li key={idx} className="bg-surface-hi rounded-xl p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{byId(it.foodId)?.name ?? it.foodId}</span>
                    <button onClick={() => setItems(items.filter((_, i) => i !== idx))} aria-label="Supprimer">
                      <Trash2 size={16} className="text-danger" />
                    </button>
                  </div>
                  <NumberInput
                    value={it.grams}
                    onChange={(v) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], grams: typeof v === 'number' ? v : 0 };
                      setItems(next);
                    }}
                    suffix="g"
                  />
                </li>
              ))}
            </ul>
          </div>

          {/* Enregistrer : épinglé en bas de la feuille, toujours visible. */}
          <div className="sticky bottom-0 -mx-4 bg-surface px-4 pt-2 pb-1">
            <Button
              block
              onClick={() => onSave(name.trim(), items)}
              disabled={!name.trim() || items.length === 0}
              className="min-h-[52px] text-[16px] shadow-[0_8px_20px_-8px_rgba(10,132,255,0.8)]"
            >
              {editing ? 'Enregistrer' : 'Créer le combo'}
            </Button>
          </div>
        </div>
      </Sheet>

      <FoodSearchSheet open={pickerOpen} onClose={() => setPickerOpen(false)} onPick={onPick} />
    </>
  );
}
