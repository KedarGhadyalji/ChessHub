// ============================================================
// useSearch.js
// Debounced search hook. Fires API call 350ms after the user
// stops typing to avoid hammering the backend.
// ============================================================

import { useState, useEffect, useCallback, useRef } from "react";
import { search } from "@services/searchService";

const DEBOUNCE_MS = 350;

/**
 * @param {string} initialQuery
 * @returns {{ query, setQuery, results, meta, isLoading, error, clear }}
 */
const useSearch = (initialQuery = "") => {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState([]);
  const [meta, setMeta] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const timer = useRef(null);

  const doSearch = useCallback(async (q) => {
    if (!q.trim()) {
      setResults([]);
      setMeta(null);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const res = await search(q);
      setResults(res.data.results ?? []);
      setMeta(res.meta ?? null);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => doSearch(query), DEBOUNCE_MS);
    return () => clearTimeout(timer.current);
  }, [query, doSearch]);

  const clear = () => {
    setQuery("");
    setResults([]);
    setMeta(null);
    setError(null);
  };

  return { query, setQuery, results, meta, isLoading, error, clear };
};

export default useSearch;
