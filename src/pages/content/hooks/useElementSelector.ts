import { useEffect, useRef, useState, useCallback } from 'react';
import { ElementSelector } from '../services/ElementSelector';
import type { SelectedBlock, ElementSelectorOptions } from '../types/content.types';

export function useElementSelector(options?: ElementSelectorOptions) {
  const selectorRef = useRef<ElementSelector | null>(null);
  const [selectedBlock, setSelectedBlock] = useState<SelectedBlock | null>(null);

  useEffect(() => {
    selectorRef.current = new ElementSelector(options);

    const selector = selectorRef.current;
    selector.start((block) => {
      setSelectedBlock(block);
    });

    return () => {
      selector.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedBlock(null);
  }, []);

  return {
    selectedBlock,
    clearSelection,
  };
}
