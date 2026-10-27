import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from './AuthContext.jsx';

const ItemsContext = createContext(null);

export function ItemsProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [mine, setMine] = useState([]);
  const [matches, setMatches] = useState([]);
  const [previewDraft, setPreviewDraft] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [all, own, ranked] = await Promise.all([
        api('/items'), api('/items/mine'), api('/items/matches/all')
      ]);
      setItems(all.items || []);
      setMine(own.items || []);
      setMatches(ranked.matches || []);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    if (!previewDraft || !previewDraft.type) { setSuggestions([]); setPreviewLoading(false); return undefined; }
    const enoughToSuggest = previewDraft.category || previewDraft.color || previewDraft.zone || previewDraft.title || previewDraft.description;
    if (!enoughToSuggest) { setSuggestions([]); setPreviewLoading(false); return undefined; }
    const controller = new AbortController();
    setPreviewLoading(true);
    const timer = setTimeout(() => {
      api('/items/matches/preview', { method: 'POST', body: previewDraft, signal: controller.signal })
        .then(data => setSuggestions(data.matches || []))
        .catch(err => { if (err.name !== 'AbortError') setSuggestions([]); })
        .finally(() => { if (!controller.signal.aborted) setPreviewLoading(false); });
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [previewDraft]);

  useEffect(() => {
    setItems([]); setMine([]); setMatches([]); setSuggestions([]); setPreviewDraft(null);
  }, [user?.id]);

  const value = useMemo(() => ({
    items, mine, matches, loading, error, refresh,
    previewDraft, setPreviewDraft, suggestions, previewLoading
  }), [items, mine, matches, loading, error, refresh, previewDraft, suggestions, previewLoading]);
  return <ItemsContext.Provider value={value}>{children}</ItemsContext.Provider>;
}

export function useItems() {
  const value = useContext(ItemsContext);
  if (!value) throw new Error('useItems must be used inside ItemsProvider.');
  return value;
}
