import { useRef, useState, useCallback, useEffect } from 'react';
import { useMoodboard } from '@/context/MoodboardContext';
import CanvasCardComponent from './CanvasCard';
import StringConnections from './StringConnections';

export default function Canvas() {
  const { activeBoard, viewport, setViewport, selectCard, cancelConnecting, connectingFromId, selectedCardId } = useMoodboard();
  const containerRef = useRef<HTMLDivElement>(null);
  const [panning, setPanning] = useState(false);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const panStart = useRef({ x: 0, y: 0, vx: 0, vy: 0 });

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        const target = e.target as HTMLElement;
        const isTyping = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
        if (!isTyping) {
          e.preventDefault();
          setSpaceHeld(true);
        }
      }
      if (e.code === 'Escape') {
        cancelConnecting();
        selectCard(null);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceHeld(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [cancelConnecting, selectCard]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = -e.deltaY * 0.001;
      const newZoom = Math.min(3, Math.max(0.2, viewport.zoom + delta));
      setViewport({ zoom: newZoom });
    } else {
      setViewport({
        x: viewport.x - e.deltaX,
        y: viewport.y - e.deltaY,
      });
    }
  }, [viewport, setViewport]);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (connectingFromId) {
      cancelConnecting();
      return;
    }

    if (spaceHeld || e.button === 1) {
      setPanning(true);
      panStart.current = { x: e.clientX, y: e.clientY, vx: viewport.x, vy: viewport.y };
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }

    // Click on background
    selectCard(null);
  }, [spaceHeld, viewport, selectCard, connectingFromId, cancelConnecting]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!panning) return;
    const dx = e.clientX - panStart.current.x;
    const dy = e.clientY - panStart.current.y;
    setViewport({ x: panStart.current.vx + dx, y: panStart.current.vy + dy });
  }, [panning, setViewport]);

  const handlePointerUp = useCallback(() => {
    setPanning(false);
  }, []);

  return (
    <div
      ref={containerRef}
      className={`flex-1 relative overflow-hidden cork-bg ${
        spaceHeld ? (panning ? 'canvas-grabbing' : 'canvas-grab') : ''
      } ${connectingFromId ? 'cursor-crosshair' : ''}`}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      {/* Connecting indicator */}
      {connectingFromId && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-card/90 backdrop-blur-sm border border-primary rounded-full px-4 py-1.5 font-mono text-xs text-primary animate-fade-in">
          Click another card to connect • Esc to cancel
        </div>
      )}

      <div
        className="absolute"
        style={{
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
          transformOrigin: '0 0',
        }}
      >
        <StringConnections />
        {activeBoard.cards.map(card => (
          <CanvasCardComponent
            key={card.id}
            card={card}
            isSelected={card.id === selectedCardId}
            zoom={viewport.zoom}
          />
        ))}
      </div>
    </div>
  );
}
