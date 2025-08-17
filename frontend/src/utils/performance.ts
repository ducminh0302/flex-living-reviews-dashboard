// Performance utilities and optimization helpers

import { useMemo, useCallback, useRef, useEffect } from 'react';

// Debounce hook for search inputs and API calls
export const useDebounce = <T>(value: T, delay: number): T => {
  const [debouncedValue, setDebouncedValue] = React.useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
};

// Throttle hook for scroll events and frequent updates
export const useThrottle = <T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T => {
  const throttleTimer = useRef<NodeJS.Timeout | null>(null);
  const lastCallTime = useRef<number>(0);

  return useCallback(
    ((...args: Parameters<T>) => {
      const now = Date.now();
      
      if (now - lastCallTime.current >= delay) {
        lastCallTime.current = now;
        return callback(...args);
      }
      
      if (throttleTimer.current) {
        clearTimeout(throttleTimer.current);
      }
      
      throttleTimer.current = setTimeout(() => {
        lastCallTime.current = Date.now();
        callback(...args);
      }, delay - (now - lastCallTime.current));
    }) as T,
    [callback, delay]
  );
};

// Virtual scrolling hook for large lists
export const useVirtualScroll = (
  containerRef: React.RefObject<HTMLElement>,
  itemHeight: number,
  items: any[],
  overscan: number = 5
) => {
  const [scrollTop, setScrollTop] = React.useState(0);
  const [containerHeight, setContainerHeight] = React.useState(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateScrollTop = () => setScrollTop(container.scrollTop);
    const updateHeight = () => setContainerHeight(container.clientHeight);

    container.addEventListener('scroll', updateScrollTop);
    window.addEventListener('resize', updateHeight);
    updateHeight();

    return () => {
      container.removeEventListener('scroll', updateScrollTop);
      window.removeEventListener('resize', updateHeight);
    };
  }, [containerRef]);

  const visibleRange = useMemo(() => {
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const endIndex = Math.min(
      items.length - 1,
      Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
    );
    
    return { startIndex, endIndex };
  }, [scrollTop, containerHeight, itemHeight, items.length, overscan]);

  const totalHeight = items.length * itemHeight;
  const offsetY = visibleRange.startIndex * itemHeight;
  const visibleItems = items.slice(visibleRange.startIndex, visibleRange.endIndex + 1);

  return {
    visibleItems,
    totalHeight,
    offsetY,
    startIndex: visibleRange.startIndex,
  };
};

// Intersection Observer hook for lazy loading
export const useIntersectionObserver = (
  target: React.RefObject<Element>,
  onIntersect: () => void,
  threshold: number = 0.1,
  rootMargin: string = '0px'
) => {
  useEffect(() => {
    const element = target.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            onIntersect();
          }
        });
      },
      { threshold, rootMargin }
    );

    observer.observe(element);

    return () => {
      observer.unobserve(element);
      observer.disconnect();
    };
  }, [target, onIntersect, threshold, rootMargin]);
};

// Image lazy loading hook
export const useLazyImage = (src: string, placeholder?: string) => {
  const [imageSrc, setImageSrc] = React.useState(placeholder || '');
  const [imageRef, setImageRef] = React.useState<HTMLImageElement | null>(null);

  useEffect(() => {
    let observer: IntersectionObserver;
    
    if (imageRef && imageSrc !== src) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setImageSrc(src);
              observer.unobserve(imageRef);
            }
          });
        },
        { threshold: 0.1 }
      );
      
      observer.observe(imageRef);
    }
    
    return () => {
      if (observer && imageRef) {
        observer.unobserve(imageRef);
      }
    };
  }, [imageRef, src, imageSrc]);

  return [imageSrc, setImageRef] as const;
};

// Memory cache for expensive computations
class MemoryCache {
  private cache = new Map<string, { value: any; timestamp: number; ttl: number }>();

  set(key: string, value: any, ttl: number = 300000): void { // 5 minutes default
    this.cache.set(key, {
      value,
      timestamp: Date.now(),
      ttl,
    });
  }

  get(key: string): any | null {
    const item = this.cache.get(key);
    if (!item) return null;

    if (Date.now() - item.timestamp > item.ttl) {
      this.cache.delete(key);
      return null;
    }

    return item.value;
  }

  clear(): void {
    this.cache.clear();
  }

  size(): number {
    return this.cache.size;
  }
}

export const memoryCache = new MemoryCache();

// Memoized calculation hook
export const useMemoizedCalc = <T>(
  calculation: () => T,
  dependencies: React.DependencyList,
  cacheKey?: string
): T => {
  return useMemo(() => {
    if (cacheKey) {
      const cached = memoryCache.get(cacheKey);
      if (cached !== null) {
        return cached;
      }
    }

    const result = calculation();
    
    if (cacheKey) {
      memoryCache.set(cacheKey, result);
    }

    return result;
  }, dependencies);
};

// Local storage cache with expiration
export const localStorageCache = {
  set(key: string, value: any, expirationMs: number = 3600000): void { // 1 hour default
    const item = {
      value,
      expiration: Date.now() + expirationMs,
    };
    localStorage.setItem(key, JSON.stringify(item));
  },

  get(key: string): any | null {
    try {
      const itemStr = localStorage.getItem(key);
      if (!itemStr) return null;

      const item = JSON.parse(itemStr);
      if (Date.now() > item.expiration) {
        localStorage.removeItem(key);
        return null;
      }

      return item.value;
    } catch {
      localStorage.removeItem(key);
      return null;
    }
  },

  remove(key: string): void {
    localStorage.removeItem(key);
  },

  clear(): void {
    localStorage.clear();
  },
};

// Performance monitoring utilities
export const performanceMonitor = {
  startTiming(label: string): void {
    performance.mark(`${label}-start`);
  },

  endTiming(label: string): number {
    performance.mark(`${label}-end`);
    performance.measure(label, `${label}-start`, `${label}-end`);
    
    const measure = performance.getEntriesByName(label)[0];
    const duration = measure.duration;
    
    if (import.meta.env.DEV) {
      console.log(`⏱️ ${label}: ${duration.toFixed(2)}ms`);
    }
    
    // Clean up
    performance.clearMarks(`${label}-start`);
    performance.clearMarks(`${label}-end`);
    performance.clearMeasures(label);
    
    return duration;
  },

  measureAsync<T>(label: string, fn: () => Promise<T>): Promise<T> {
    this.startTiming(label);
    return fn().finally(() => this.endTiming(label));
  },
};

// React import wrapper for lazy loading
import React from 'react';
