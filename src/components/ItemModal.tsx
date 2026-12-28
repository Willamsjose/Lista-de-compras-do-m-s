import { useEffect, useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import { SECTORS } from '../data/initialData';
import type { SectorId, ShoppingItem } from '../types';

interface ItemModalProps {
  isOpen: boolean;
  editingItem: ShoppingItem | null;
  defaultSectorId: SectorId;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    name: string;
    quantity: string;
    sectorId: SectorId;
    selected: boolean;
    bought: boolean;
    missing: boolean;
  }) => void;
  onDelete: (id: string) => void;
}

export function ItemModal({
  isOpen,
  editingItem,
  defaultSectorId,
  onClose,
  onSave,
  onDelete,
}: ItemModalProps) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [sectorId, setSectorId] = useState<SectorId>(defaultSectorId);
  const [selected, setSelected] = useState(true);
  const [bought, setBought] = useState(false);
  const [missing, setMissing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      setName(editingItem.name);
      setQuantity(editingItem.quantity);
      setSectorId(editingItem.sectorId);
      setSelected(editingItem.selected);
      setBought(editingItem.bought);
      setMissing(editingItem.missing);
    } else {
      setName('');
      setQuantity('');
      setSectorId(defaultSectorId);
      setSelected(true);
      setBought(false);
      setMissing(false);
    }
    setConfirmingDelete(false);
  }, [isOpen, editingItem, defaultSectorId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    onSave({
      id: editingItem?.id,
      name: trimmedName,
      quantity: quantity.trim(),
      sectorId,
      selected,
      bought: selected ? bought : false,
      missing: selected && !bought ? missing : false,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden animate-sheet-up pb-safe sm:pb-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-[#D5D8D1] mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[#ECEEE9]">
          <h2 id="item-modal-title" className="text-lg font-bold text-[#1F2421]">
            {editingItem ? 'Editar item' : 'Novo item na lista'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#5A625B] hover:bg-[#F3F4F0] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="modal-item-name" className="text-sm font-semibold text-[#1F2421]">
              Nome do item
            </label>
            <input
              id="modal-item-name"
              type="text"
              required
              maxLength={120}
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: café em pó, maçã gala..."
              className="h-12 px-3.5 rounded-xl border border-[#D4D8D0] bg-[#FAFBF9] text-[15px] text-[#1F2421] placeholder:text-[#7B827C] focus:outline-none focus:ring-2 focus:ring-[#1F2421]/25"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="modal-item-qty" className="text-sm font-semibold text-[#1F2421]">
              Quantidade <span className="font-normal text-[#6C746D]">(opcional)</span>
            </label>
            <input
              id="modal-item-qty"
              type="text"
              maxLength={40}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="Ex.: 2, 1 cx., 500g..."
              className="h-12 px-3.5 rounded-xl border border-[#D4D8D0] bg-[#FAFBF9] text-[15px] text-[#1F2421] placeholder:text-[#7B827C] focus:outline-none focus:ring-2 focus:ring-[#1F2421]/25 tabular-nums"
            />
          </div>

          <div className="flex flex-col gap-1.5" role="group" aria-labelledby="modal-item-sector-label">
            <span id="modal-item-sector-label" className="text-sm font-semibold text-[#1F2421]">
              Setor
            </span>
            <div className="grid grid-cols-2 gap-2">
              {SECTORS.map((sector) => {
                const active = sectorId === sector.id;
                return (
                  <button
                    key={sector.id}
                    type="button"
                    onClick={() => setSectorId(sector.id)}
                    className={`min-h-[46px] px-3 py-2 rounded-xl border text-left text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                      active
                        ? `${sector.cardBg} ${sector.cardBorder} ${sector.accentText} ring-2 ring-[#1F2421]/25`
                        : 'bg-white border-[#DDE0D9] text-[#454D46] hover:bg-[#F7F8F5]'
                    }`}
                  >
                    <span aria-hidden="true">{sector.emoji}</span>
                    <span className="truncate">{sector.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-3 min-h-[44px] px-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={selected}
              onChange={(e) => {
                const nextSelected = e.target.checked;
                setSelected(nextSelected);
                if (!nextSelected) {
                  setBought(false);
                  setMissing(false);
                }
              }}
              className="w-5 h-5 accent-[#15803D] rounded cursor-pointer"
            />
            <span className="text-sm font-medium text-[#1F2421]">
              Marcar para comprar neste mês
            </span>
          </label>

          {editingItem && selected && (
            <label className="flex items-center gap-3 min-h-[40px] px-1 -mt-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={bought}
                onChange={(e) => {
                  const nextBought = e.target.checked;
                  setBought(nextBought);
                  if (nextBought) {
                    setMissing(false);
                  }
                }}
                className="w-5 h-5 accent-[#1D66B2] rounded cursor-pointer"
              />
              <span className="text-sm font-medium text-[#424A43]">
                Já foi colocado no carrinho (comprado)
              </span>
            </label>
          )}

          {selected && !bought && (
            <label className="flex items-center gap-3 min-h-[40px] px-1 -mt-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={missing}
                onChange={(e) => setMissing(e.target.checked)}
                className="w-5 h-5 accent-[#B45309] rounded cursor-pointer"
              />
              <span className="text-sm font-medium text-[#6E490D]">
                Marcar como &ldquo;Falta comprar&rdquo;
              </span>
            </label>
          )}

          <div className="flex flex-col gap-2 pt-2">
            <button
              type="submit"
              disabled={!name.trim()}
              className="w-full min-h-[48px] rounded-xl bg-[#1F2421] hover:bg-[#313834] text-white text-[15px] font-semibold transition-colors disabled:opacity-40 cursor-pointer"
            >
              {editingItem ? 'Salvar alterações' : 'Adicionar à lista'}
            </button>

            {editingItem && !confirmingDelete && (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="w-full min-h-[44px] rounded-xl text-[#9B2C20] hover:bg-[#FDEEEB] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Excluir item da lista</span>
              </button>
            )}

            {editingItem && confirmingDelete && (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="flex-1 min-h-[44px] rounded-xl border border-[#D4D8D0] text-sm font-semibold text-[#1F2421] hover:bg-[#F3F4F0] cursor-pointer"
                >
                  Manter
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(editingItem.id);
                    onClose();
                  }}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#B93A2B] hover:bg-[#9B2C20] text-white text-sm font-semibold cursor-pointer"
                >
                  Confirmar exclusão
                </button>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
