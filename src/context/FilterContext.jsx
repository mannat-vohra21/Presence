import { createContext, useContext } from 'react';
import { STATUS, STATUS_NAME } from '../utils/attendance';

/* ============================================================
   FILTER CONTEXTS — search boxes and status filters.
   TopSearchContext : the page's topbar search (whole main area)
   CardFilterContext: a card's own search box / status <select>
   Every filterable item (table row, activity item, leave card)
   asks useHidden() whether it should be hidden.
   ============================================================ */
export const TopSearchContext = createContext('');
export const CardFilterContext = createContext(null);

/**
 * text   : the item's visible text
 * badge  : text of the item's status badge (for status filters)
 * typed  : text typed into inputs inside the item (register remarks)
 * status : register row status code (p / a / d / m / l)
 */
/* Pure check used by useHidden() and by "Showing x of y" counters. */
export function itemHidden(top, card, { text = '', badge = '', typed = '', status = '' }) {
  const hay = text.toLowerCase();

  // topbar search
  if (top && hay.indexOf(top) < 0) return true;

  if (card) {
    if (card.q && hay.indexOf(card.q) < 0 && typed.toLowerCase().indexOf(card.q) < 0) return true;
    if (card.f && !card.isMonthPicker) {
      if (card.isRegister) {
        const code = STATUS.filter((s) => STATUS_NAME[s].toLowerCase() === card.f)[0];
        if (code && status !== code) return true;
      } else if (!badge || badge.trim().toLowerCase() !== card.f) {
        return true;
      }
    }
  }
  return false;
}

export function useHidden(item) {
  const top = useContext(TopSearchContext);
  const card = useContext(CardFilterContext);
  return itemHidden(top, card, item);
}

/* Builds the value for CardFilterContext from raw search / select values. */
export function cardFilter(search, filterText, opts = {}) {
  return {
    q: (search || '').trim().toLowerCase(),
    f: (filterText || '').trim().toLowerCase(),
    isRegister: !!opts.isRegister,
    isMonthPicker: !!opts.isMonthPicker,
  };
}

/* hide via inline style, exactly like the original script did */
export function hideStyle(hidden, base) {
  if (!hidden) return base;
  return { ...(base || {}), display: 'none' };
}
