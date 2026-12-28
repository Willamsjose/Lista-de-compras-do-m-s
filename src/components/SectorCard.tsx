import { useState, type FormEvent } from 'react';
import { Check, Pencil, Plus } from 'lucide-react';
import type { SectorConfig, ShoppingItem } from '../types';

interface SectorCardProps {
  sector: SectorConfig;
  items: ShoppingItem[];
  onToggleItem: (item: ShoppingItem) => void;
  onQuickAdd: (sectorId: SectorConfig['id'], name: string, quantity: string) => void;
  onEditItem: (item: ShoppingItem) => void;
  onToggleSectorAll: (sectorId: SectorConfig['id'], shouldSelectAll: boolean) => void;
}

export function SectorCard({
  sector,
  items,
  onToggleItem,
  onQuickAdd,
  onEditItem,
  onToggleSectorAll,
}: SectorCardProps) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');

  const selectedCount = items.filter((item) => item.selected).length;
  const allSelected = items.length > 0 && selectedCount === items.length;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    onQuickAdd(sector.id, trimmedName, quantity.trim());
    setName('');
    setQuantity('');
  };

  return (
    <section
      aria-labelledby={`sector-heading-${sector.id}`}
      className={`rounded-2xl border ${sector.cardBg} ${sector.cardBorder} p-4 sm:p-5 flex flex-col gap-3`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            id={`sector-heading-${sector.id}`}
            className="text-lg font-bold tracking-tight text-[#1F2421] flex items-center gap-2 leading-snug"
          >
            <span aria-hidden="true" className="text-xl leading-none">
              {sector.emoji}
            </span>
            <span className="truncate">{sector.name}</span>
          </h2>
          <p className={`text-xs font-medium mt-0.5 tabular-nums ${sector.accentText}`}>
            {selectedCount} selecionado{selectedCount === 1 ? '' : 's'}
            <span aria-hidden="true" className="mx-1.5 opacity-60">
              ·
            </span>
            {items.length} {items.length === 1 ? 'item' : 'itens'}
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={() => onToggleSectorAll(sector.id, !allSelected)}
            className={`min-h-[40px] px-2.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${sector.accentText} hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2421]/40`}
          >
            {allSelected ? 'Desmarcar' : 'Marcar todos'}
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          maxLength={40}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          placeholder="Qtd."
          aria-label={`Quantidade do novo item em ${sector.name}`}
          className={`w-[72px] sm:w-[78px] shrink-0 h-11 px-2.5 rounded-xl border border-black/10 ${sector.inputBg} text-sm text-[#1F2421] placeholder:text-[#5F6660] focus:outline-none focus:ring-2 focus:ring-[#1F2421]/25 tabular-nums`}
        />
        <input
          type="text"
          maxLength={120}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={`Adicionar em ${sector.shortName.toLowerCase()}...`}
          aria-label={`Nome do novo item em ${sector.name}`}
          className={`flex-1 min-w-0 h-11 px-3 rounded-xl border border-black/10 ${sector.inputBg} text-sm text-[#1F2421] placeholder:text-[#5F6660] focus:outline-none focus:ring-2 focus:ring-[#1F2421]/25`}
        />
        <button
          type="submit"
          disabled={!name.trim()}
          aria-label={`Adicionar item em ${sector.name}`}
          className={`h-11 w-11 shrink-0 rounded-xl text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[#1F2421] ${sector.buttonBg} ${sector.buttonHover}`}
        >
          <Plus className="w-5 h-5" strokeWidth={2.25} />
        </button>
      </form>

      {items.length === 0 ? (
        <div className={`py-6 text-center text-sm ${sector.accentText} opacity-80`}>
          Nenhum item encontrado neste setor.
        </div>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {items.map((item) => {
            const inputId = `item-check-${item.id}`;
            return (
              <li
                key={item.id}
                className={`group flex items-center rounded-xl transition-colors duration-150 ${
                  item.selected && item.missing && !item.bought
                    ? 'bg-[#FFFBF2] ring-1 ring-inset ring-amber-600/30'
                    : item.selected
                    ? `${sector.selectedBg} ring-1 ring-inset ring-black/10`
                    : 'bg-white/45 hover:bg-white/75'
                }`}
              >
                <label
                  htmlFor={inputId}
                  className="flex-1 min-w-0 flex items-center gap-3 min-h-[48px] pl-3 pr-2 py-2 cursor-pointer select-none"
                >
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={item.selected}
                    onChange={() => onToggleItem(item)}
                    className="sr-only peer"
                  />
                  <span
                    aria-hidden="true"
                    className={`w-6 h-6 shrink-0 rounded-lg border-2 flex items-center justify-center transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-offset-1 peer-focus-visible:ring-[#1F2421] ${
                      item.selected
                        ? item.missing && !item.bought
                          ? 'bg-[#B45309] border-[#B45309] text-white'
                          : `${sector.checkboxFill} text-white`
                        : `bg-white/90 ${sector.checkboxBorder}`
                    }`}
                  >
                    {item.selected && <Check className="w-4 h-4" strokeWidth={3} />}
                  </span>

                  <span className="flex-1 min-w-0 flex flex-col">
                    <span
                      className={`text-[15px] leading-snug text-[#1F2421] break-words ${
                        item.selected ? 'font-semibold' : 'font-normal'
                      }`}
                    >
                      {item.quantity && (
                        <span
                          className={`tabular-nums mr-1.5 ${
                            item.selected ? sector.accentText : 'font-semibold text-[#3C423D]'
                          }`}
                        >
                          {item.quantity}
                        </span>
                      )}
                      <span>{item.name}</span>
                    </span>
                    {item.selected && item.bought && (
                      <span className="text-[11px] font-medium text-[#15803D] leading-tight mt-0.5">
                        Já colocado no carrinho
                      </span>
                    )}
                    {item.selected && item.missing && !item.bought && (
                      <span className="text-[11px] font-semibold text-[#8A5305] leading-tight mt-0.5">
                        Falta comprar
                      </span>
                    )}
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => onEditItem(item)}
                  aria-label={`Editar ${item.name}`}
                  className="min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center rounded-xl text-[#5A625B] hover:text-[#1F2421] hover:bg-black/5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2421]/40"
                >
                  <Pencil className="w-4 h-4" strokeWidth={1.85} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
