import React, { createContext, useContext, useState, useCallback } from 'react';
import { Board, CanvasCard, CanvasViewport, StringConnection, PostitColor } from '@/types/moodboard';

function generateId() {
  return Math.random().toString(36).slice(2, 10);
}

function randomRotation() {
  return (Math.random() - 0.5) * 12; // -6 to +6
}

interface MoodboardState {
  boards: Board[];
  activeBoardId: string;
  viewports: Record<string, CanvasViewport>;
  selectedCardId: string | null;
  connectingFromId: string | null;
  searchTrayOpen: boolean;
}

interface MoodboardContextType extends MoodboardState {
  activeBoard: Board;
  viewport: CanvasViewport;
  addBoard: () => void;
  removeBoard: (id: string) => void;
  renameBoard: (id: string, name: string) => void;
  setActiveBoard: (id: string) => void;
  addImageCard: (src: string, sourceDomain?: string) => void;
  addPostitCard: () => void;
  updateCard: (boardId: string, cardId: string, updates: Partial<CanvasCard>) => void;
  deleteCard: (cardId: string) => void;
  duplicateCard: (cardId: string) => void;
  bringToFront: (cardId: string) => void;
  selectCard: (cardId: string | null) => void;
  setViewport: (viewport: Partial<CanvasViewport>) => void;
  startConnecting: (cardId: string) => void;
  completeConnecting: (cardId: string) => void;
  cancelConnecting: () => void;
  deleteConnection: (connectionId: string) => void;
  setSearchTrayOpen: (open: boolean) => void;
}

const MoodboardContext = createContext<MoodboardContextType | null>(null);

const createBoard = (name: string): Board => ({
  id: generateId(),
  name,
  cards: [],
  connections: [],
  nextZIndex: 1,
});

export function MoodboardProvider({ children }: { children: React.ReactNode }) {
  const initialBoard = createBoard('Board 1');
  const [state, setState] = useState<MoodboardState>({
    boards: [initialBoard],
    activeBoardId: initialBoard.id,
    viewports: { [initialBoard.id]: { x: 0, y: 0, zoom: 1 } },
    selectedCardId: null,
    connectingFromId: null,
    searchTrayOpen: true,
  });

  const activeBoard = state.boards.find(b => b.id === state.activeBoardId)!;
  const viewport = state.viewports[state.activeBoardId] || { x: 0, y: 0, zoom: 1 };

  const updateBoard = useCallback((boardId: string, updater: (board: Board) => Board) => {
    setState(prev => ({
      ...prev,
      boards: prev.boards.map(b => b.id === boardId ? updater(b) : b),
    }));
  }, []);

  const addBoard = useCallback(() => {
    const board = createBoard(`Board ${state.boards.length + 1}`);
    setState(prev => ({
      ...prev,
      boards: [...prev.boards, board],
      activeBoardId: board.id,
      viewports: { ...prev.viewports, [board.id]: { x: 0, y: 0, zoom: 1 } },
      selectedCardId: null,
      connectingFromId: null,
    }));
  }, [state.boards.length]);

  const removeBoard = useCallback((id: string) => {
    setState(prev => {
      if (prev.boards.length <= 1) return prev;
      const newBoards = prev.boards.filter(b => b.id !== id);
      const newActive = prev.activeBoardId === id ? newBoards[0].id : prev.activeBoardId;
      const { [id]: _, ...newViewports } = prev.viewports;
      return { ...prev, boards: newBoards, activeBoardId: newActive, viewports: newViewports, selectedCardId: null };
    });
  }, []);

  const renameBoard = useCallback((id: string, name: string) => {
    updateBoard(id, b => ({ ...b, name }));
  }, [updateBoard]);

  const setActiveBoard = useCallback((id: string) => {
    setState(prev => ({ ...prev, activeBoardId: id, selectedCardId: null, connectingFromId: null }));
  }, []);

  const addImageCard = useCallback((src: string, sourceDomain?: string) => {
    const boardId = state.activeBoardId;
    updateBoard(boardId, b => ({
      ...b,
      nextZIndex: b.nextZIndex + 1,
      cards: [...b.cards, {
        id: generateId(),
        type: 'image' as const,
        src,
        sourceDomain,
        x: 400 + (Math.random() - 0.5) * 200,
        y: 300 + (Math.random() - 0.5) * 200,
        width: 240,
        height: 180,
        rotation: randomRotation(),
        zIndex: b.nextZIndex,
      }],
    }));
  }, [state.activeBoardId, updateBoard]);

  const addPostitCard = useCallback(() => {
    const boardId = state.activeBoardId;
    updateBoard(boardId, b => ({
      ...b,
      nextZIndex: b.nextZIndex + 1,
      cards: [...b.cards, {
        id: generateId(),
        type: 'postit' as const,
        text: '',
        color: 'yellow' as PostitColor,
        x: 400 + (Math.random() - 0.5) * 200,
        y: 300 + (Math.random() - 0.5) * 200,
        width: 160,
        height: 160,
        rotation: randomRotation(),
        zIndex: b.nextZIndex,
      }],
    }));
  }, [state.activeBoardId, updateBoard]);

  const updateCard = useCallback((boardId: string, cardId: string, updates: Partial<CanvasCard>) => {
    updateBoard(boardId, b => ({
      ...b,
      cards: b.cards.map(c => c.id === cardId ? { ...c, ...updates } as CanvasCard : c),
    }));
  }, [updateBoard]);

  const deleteCard = useCallback((cardId: string) => {
    const boardId = state.activeBoardId;
    updateBoard(boardId, b => ({
      ...b,
      cards: b.cards.filter(c => c.id !== cardId),
      connections: b.connections.filter(conn => conn.fromId !== cardId && conn.toId !== cardId),
    }));
    setState(prev => ({ ...prev, selectedCardId: prev.selectedCardId === cardId ? null : prev.selectedCardId }));
  }, [state.activeBoardId, updateBoard]);

  const duplicateCard = useCallback((cardId: string) => {
    const boardId = state.activeBoardId;
    updateBoard(boardId, b => {
      const card = b.cards.find(c => c.id === cardId);
      if (!card) return b;
      return {
        ...b,
        nextZIndex: b.nextZIndex + 1,
        cards: [...b.cards, {
          ...card,
          id: generateId(),
          x: card.x + 30,
          y: card.y + 30,
          rotation: randomRotation(),
          zIndex: b.nextZIndex,
        }],
      };
    });
  }, [state.activeBoardId, updateBoard]);

  const bringToFront = useCallback((cardId: string) => {
    const boardId = state.activeBoardId;
    updateBoard(boardId, b => ({
      ...b,
      nextZIndex: b.nextZIndex + 1,
      cards: b.cards.map(c => c.id === cardId ? { ...c, zIndex: b.nextZIndex } : c),
    }));
  }, [state.activeBoardId, updateBoard]);

  const selectCard = useCallback((cardId: string | null) => {
    setState(prev => ({ ...prev, selectedCardId: cardId }));
  }, []);

  const setViewport = useCallback((vp: Partial<CanvasViewport>) => {
    setState(prev => ({
      ...prev,
      viewports: {
        ...prev.viewports,
        [prev.activeBoardId]: { ...prev.viewports[prev.activeBoardId], ...vp },
      },
    }));
  }, []);

  const startConnecting = useCallback((cardId: string) => {
    setState(prev => ({ ...prev, connectingFromId: cardId }));
  }, []);

  const completeConnecting = useCallback((cardId: string) => {
    setState(prev => {
      if (!prev.connectingFromId || prev.connectingFromId === cardId) {
        return { ...prev, connectingFromId: null };
      }
      const boardId = prev.activeBoardId;
      return {
        ...prev,
        connectingFromId: null,
        boards: prev.boards.map(b =>
          b.id === boardId
            ? {
              ...b,
              connections: [...b.connections, {
                id: generateId(),
                fromId: prev.connectingFromId!,
                toId: cardId,
              }],
            }
            : b
        ),
      };
    });
  }, []);

  const cancelConnecting = useCallback(() => {
    setState(prev => ({ ...prev, connectingFromId: null }));
  }, []);

  const deleteConnection = useCallback((connectionId: string) => {
    const boardId = state.activeBoardId;
    updateBoard(boardId, b => ({
      ...b,
      connections: b.connections.filter(c => c.id !== connectionId),
    }));
  }, [state.activeBoardId, updateBoard]);

  const setSearchTrayOpen = useCallback((open: boolean) => {
    setState(prev => ({ ...prev, searchTrayOpen: open }));
  }, []);

  return (
    <MoodboardContext.Provider value={{
      ...state,
      activeBoard,
      viewport,
      addBoard,
      removeBoard,
      renameBoard,
      setActiveBoard,
      addImageCard,
      addPostitCard,
      updateCard,
      deleteCard,
      duplicateCard,
      bringToFront,
      selectCard,
      setViewport,
      startConnecting,
      completeConnecting,
      cancelConnecting,
      deleteConnection,
      setSearchTrayOpen,
    }}>
      {children}
    </MoodboardContext.Provider>
  );
}

export function useMoodboard() {
  const ctx = useContext(MoodboardContext);
  if (!ctx) throw new Error('useMoodboard must be used within MoodboardProvider');
  return ctx;
}
