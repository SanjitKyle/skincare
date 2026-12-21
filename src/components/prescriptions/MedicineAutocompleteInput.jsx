import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Package, Pill, Plus, Search } from 'lucide-react';
import {
  getStockStatus,
  searchInventoryMedicines,
} from '../../services/inventory';

const STOCK_PILL = {
  IN_STOCK: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  LOW: 'bg-amber-50 text-amber-700 border-amber-200',
  OUT: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const MedicineAutocompleteInput = ({
  value,
  onChange,
  onSelectMedicine,
  onQuickAddToInventory,
  inventory = [],
  placeholder = 'Type medicine or brand name (e.g. Paracetamol, Dolo)...',
  required = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef(null);

  const matches = useMemo(() => {
    return searchInventoryMedicines(value, inventory).slice(0, 12);
  }, [value, inventory]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (item) => {
    onSelectMedicine(item);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < matches.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : matches.length - 1));
    } else if (e.key === 'Enter' && isOpen && activeIndex >= 0 && matches[activeIndex]) {
      e.preventDefault();
      handleSelect(matches[activeIndex]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  const trimmedValue = String(value || '').trim();
  const hasExactBrandMatch = useMemo(() => {
    if (!trimmedValue) return true;
    const lower = trimmedValue.toLowerCase();
    return inventory.some((i) => (i.brandName || '').toLowerCase() === lower);
  }, [trimmedValue, inventory]);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          required={required}
          autoComplete="off"
          className="w-full pl-8.5 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-500/15 outline-none transition-all"
        />
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white border border-slate-200 rounded-2xl shadow-xl shadow-slate-900/10 overflow-hidden max-h-72 flex flex-col">
          <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500 shrink-0">
            <span className="flex items-center gap-1">
              <Package className="w-3 h-3 text-cyan-600" />
              {trimmedValue ? `Inventory Matches (${matches.length})` : `Clinic Medicine Inventory (${inventory.length})`}
            </span>
            <span className="font-semibold lowercase text-slate-400">↑↓ enter to pick</span>
          </div>

          <div className="overflow-y-auto divide-y divide-slate-100">
            {matches.length > 0 ? (
              matches.map((item, idx) => {
                const status = getStockStatus(item);
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseDown={(e) => {
                      // Prevent input blur before selection runs
                      e.preventDefault();
                      handleSelect(item);
                    }}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isActive ? 'bg-cyan-50/90' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Pill className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                        <span className="text-sm font-extrabold text-slate-900 truncate">
                          {item.brandName}
                        </span>
                        {item.strength && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                            {item.strength}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-medium truncate mt-0.5 pl-5">
                        <span className="text-cyan-700 font-semibold">{item.genericName}</span>
                        {' • '}
                        <span>{item.dosageForm}</span>
                        {item.manufacturer ? ` • ${item.manufacturer}` : ''}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-0.5 shrink-0">
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${STOCK_PILL[status]}`}
                      >
                        {status === 'OUT'
                          ? 'Out of stock'
                          : `${item.stockQty} ${item.unit || 'units'}`}
                      </span>
                      {item.price !== '' && item.price !== undefined && (
                        <span className="text-[10px] font-semibold text-slate-400">
                          ₹{item.price}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-4 text-center text-xs text-slate-500">
                No matching brand found in inventory for <strong className="text-slate-700">"{trimmedValue}"</strong>.
              </div>
            )}
          </div>

          {trimmedValue && !hasExactBrandMatch && onQuickAddToInventory && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onQuickAddToInventory(trimmedValue);
                setIsOpen(false);
              }}
              className="px-3 py-2 bg-cyan-50/80 hover:bg-cyan-100/80 border-t border-cyan-100 text-cyan-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Save &ldquo;{trimmedValue}&rdquo; to Medicine Inventory
            </button>
          )}
        </div>
      )}
    </div>
  );
};
