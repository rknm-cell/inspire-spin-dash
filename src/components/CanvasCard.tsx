import { useRef, useState, useEffect, useCallback } from 'react';
import { useMoodboard } from '@/context/MoodboardContext';
import { CanvasCard as CanvasCardType, PostitColor } from '@/types/moodboard';
import { X, Copy, Scissors } from 'lucide-react';

const POSTIT_COLORS: Record<PostitColor, string> = {
  yellow: 'hsl(var(--postit-yellow))',
  pink: 'hsl(var(--postit-pink))',
  mint: 'hsl(var(--postit-mint))',
  lavender: 'hsl(var(--postit-lavender))',
  peach: 'hsl(var(--postit-peach))',
  white: 'hsl(var(--postit-white))',
};

interface Props {
  card: CanvasCardType;
  isSelected: boolean;
  zoom: number;
}

export default function CanvasCardComponent({ card, isSelected, zoom }: Props) {
  const {
    activeBoardId, updateCard, deleteCard, duplicateCard, bringToFront,
    selectCard, startConnecting, completeConnecting, connectingFromId,
  } = useMoodboard();

  const cardRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [showContextMenu, setShowContextMenu] = useState(false);
  const [contextPos, setContextPos] = useState({ x: 0, y: 0 });
  const dragStart = useRef({ x: 0, y: 0, cardX: 0, cardY: 0 });
  const resizeStart = useRef({ x: 0, y: 0, w: 0, h: 0 });

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (resizing || editing) return;
    e.stopPropagation();

    if (connectingFromId) {
      completeConnecting(card.id);
      return;
    }

    selectCard(card.id);
    bringToFront(card.id);
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, cardX: card.x, cardY: card.y };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, [card.id, card.x, card.y, connectingFromId, completeConnecting, selectCard, bringToFront, resizing, editing]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragging) return;
    const zoom = 1; // zoom is handled by canvas transform
    const dx = (e.clientX - dragStart.current.x) / zoom;
    const dy = (e.clientY - dragStart.current.y) / zoom;
    updateCard(activeBoardId, card.id, {
      x: dragStart.current.cardX + dx,
      y: dragStart.current.cardY + dy,
    });
  }, [dragging, activeBoardId, card.id, updateCard]);

  const handlePointerUp = useCallback(() => {
    setDragging(false);
  }, []);

  const handleResizeStart = useCallback((e: React.PointerEvent) => {
    e.stopPropagation();
    setResizing(true);
    resizeStart.current = { x: e.clientX, y: e.clientY, w: card.width, h: card.height };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, [card.width, card.height]);

  const handleResizeMove = useCallback((e: React.PointerEvent) => {
    if (!resizing) return;
    const dx = e.clientX - resizeStart.current.x;
    const dy = e.clientY - resizeStart.current.y;
    updateCard(activeBoardId, card.id, {
      width: Math.max(80, resizeStart.current.w + dx),
      height: Math.max(80, resizeStart.current.h + dy),
    });
  }, [resizing, activeBoardId, card.id, updateCard]);

  const handleResizeEnd = useCallback(() => {
    setResizing(false);
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowContextMenu(true);
    setContextPos({ x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY });
  }, []);

  useEffect(() => {
    if (!showContextMenu) return;
    const close = () => setShowContextMenu(false);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [showContextMenu]);

  const isPostit = card.type === 'postit';

  return (
    <div
      ref={cardRef}
      className={`absolute group animate-card-drop ${connectingFromId ? 'cursor-crosshair' : ''}`}
      style={{
        left: card.x,
        top: card.y,
        width: card.width,
        height: card.height,
        zIndex: card.zIndex,
        transform: `rotate(${card.rotation}deg)`,
        cursor: dragging ? 'grabbing' : 'grab',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onContextMenu={handleContextMenu}
    >
      {/* Card content */}
      <div
        className={`w-full h-full relative overflow-hidden ${
          isPostit ? 'postit-card rounded-sm' : 'photo-card'
        } ${isSelected ? 'ring-2 ring-primary' : ''}`}
        style={isPostit ? { backgroundColor: POSTIT_COLORS[(card as any).color] } : undefined}
      >
        {card.type === 'image' ? (
          <img
            src={card.src}
            alt=""
            className="w-full h-full object-cover pointer-events-none select-none"
            draggable={false}
          />
        ) : (
          <div
            className="w-full h-full p-3 font-handwriting text-lg leading-tight overflow-hidden"
            style={{ color: 'hsl(30 10% 15%)' }}
            onDoubleClick={(e) => { e.stopPropagation(); setEditing(true); }}
          >
            {editing ? (
              <textarea
                autoFocus
                value={(card as any).text}
                onChange={e => updateCard(activeBoardId, card.id, { text: e.target.value } as any)}
                onBlur={() => setEditing(false)}
                className="w-full h-full bg-transparent outline-none resize-none font-handwriting text-lg leading-tight"
                style={{ color: 'inherit' }}
                onPointerDown={e => e.stopPropagation()}
              />
            ) : (
              <p className="whitespace-pre-wrap">{(card as any).text || 'Double-click to edit...'}</p>
            )}
          </div>
        )}

        {/* Hover toolbar */}
        <div className="absolute top-1 right-1 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={e => { e.stopPropagation(); deleteCard(card.id); }}
            className="p-1 rounded bg-background/80 text-foreground hover:bg-destructive hover:text-destructive-foreground transition-colors"
          >
            <X size={12} />
          </button>
          <button
            onClick={e => { e.stopPropagation(); duplicateCard(card.id); }}
            className="p-1 rounded bg-background/80 text-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
          >
            <Copy size={12} />
          </button>
          <button
            className="p-1 rounded bg-background/80 text-muted-foreground cursor-not-allowed"
            title="Cutout — coming in Phase 2"
          >
            <Scissors size={12} />
          </button>
        </div>

        {/* Postit color picker */}
        {isPostit && isSelected && (
          <div className="absolute bottom-1 left-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {(Object.keys(POSTIT_COLORS) as PostitColor[]).map(color => (
              <button
                key={color}
                onClick={e => { e.stopPropagation(); updateCard(activeBoardId, card.id, { color } as any); }}
                className="w-4 h-4 rounded-full border border-black/20 hover:scale-125 transition-transform"
                style={{ backgroundColor: POSTIT_COLORS[color] }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Resize handle */}
      {isSelected && (
        <div
          className="absolute -bottom-1.5 -right-1.5 w-4 h-4 bg-primary rounded-full cursor-se-resize border-2 border-background"
          onPointerDown={handleResizeStart}
          onPointerMove={handleResizeMove}
          onPointerUp={handleResizeEnd}
        />
      )}

      {/* Context menu */}
      {showContextMenu && (
        <div
          className="absolute bg-popover border border-border rounded-md shadow-lg py-1 z-50 min-w-[160px]"
          style={{ left: contextPos.x, top: contextPos.y }}
          onClick={e => e.stopPropagation()}
        >
          <button
            className="w-full text-left px-3 py-1.5 text-xs font-mono text-foreground hover:bg-accent transition-colors"
            onClick={() => { startConnecting(card.id); setShowContextMenu(false); }}
          >
            Connect with string
          </button>
          <button
            className="w-full text-left px-3 py-1.5 text-xs font-mono text-foreground hover:bg-accent transition-colors"
            onClick={() => { duplicateCard(card.id); setShowContextMenu(false); }}
          >
            Duplicate
          </button>
          <button
            className="w-full text-left px-3 py-1.5 text-xs font-mono text-destructive hover:bg-accent transition-colors"
            onClick={() => { deleteCard(card.id); setShowContextMenu(false); }}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
