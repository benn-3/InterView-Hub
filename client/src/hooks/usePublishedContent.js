import { useState, useEffect, useCallback } from 'react';
import { publishedContentApi } from '../services/api';

/**
 * Fetches published, non-deleted CMS content for a student module at runtime.
 * Never caches removed/unpublished content across reloads so admin edits reflect immediately.
 */
export function usePublishedContent(
  entityType,
  { subject = 'all', difficulty = 'all', search = '', page = 1, limit = 500, enabled = true } = {}
) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(Boolean(enabled));
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const reload = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!enabled || !entityType) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    publishedContentApi
      .list(entityType, { subject, difficulty, search, page, limit })
      .then((res) => {
        if (cancelled) return;
        const nextItems = Array.isArray(res?.items) ? res.items : [];
        setItems(nextItems);
        setTotal(typeof res?.total === 'number' ? res.total : nextItems.length);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || `Failed to load published ${entityType}.`);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [entityType, subject, difficulty, search, page, limit, enabled, reloadTick]);

  return {
    items,
    total,
    page,
    limit,
    loading,
    error,
    reload,
  };
}

/**
 * Fetches a single published item by entityType and itemId at runtime.
 */
export function usePublishedContentItem(entityType, itemId, { enabled = true } = {}) {
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(Boolean(enabled && itemId));
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const reload = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!enabled || !entityType || !itemId) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError('');
    setNotFound(false);

    publishedContentApi
      .getById(entityType, itemId)
      .then((res) => {
        if (cancelled) return;
        setItem(res?.item || null);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err?.status === 404) {
          setItem(null);
          setNotFound(true);
        } else {
          setError(err?.message || `Failed to load ${entityType} item.`);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [entityType, itemId, enabled, reloadTick]);

  return {
    item,
    loading,
    error,
    notFound,
    reload,
  };
}
