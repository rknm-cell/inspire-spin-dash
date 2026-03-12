import { useMoodboard } from '@/context/MoodboardContext';
import { Plus, X, StickyNote, Settings } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

export default function TopBar() {
  const { boards, activeBoardId, setActiveBoard, addBoard, removeBoard, renameBoard, addPostitCard } = useMoodboard();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingId]);

  const handleDoubleClick = (id: string, name: string) => {
    setEditingId(id);
    setEditName(name);
  };

  const commitRename = () => {
    if (editingId && editName.trim()) {
      renameBoard(editingId, editName.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="h-12 bg-card border-b border-border flex items-center px-4 shrink-0 z-50 relative">
      {/* App name */}
      <h1 className="font-display font-bold text-lg text-primary tracking-wide mr-6 select-none">
        Moodboard
      </h1>

      {/* Tabs */}
      <div className="flex items-center gap-1 flex-1 min-w-0 overflow-x-auto scrollbar-none">
        {boards.map(board => (
          <button
            key={board.id}
            onClick={() => setActiveBoard(board.id)}
            onDoubleClick={() => handleDoubleClick(board.id, board.name)}
            className={`
              group flex items-center gap-1.5 px-3 py-1.5 rounded-t-md text-xs font-mono
              transition-all duration-150 min-w-0 shrink-0
              ${board.id === activeBoardId
                ? 'bg-background text-foreground tactile-button'
                : 'bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary'
              }
            `}
          >
            {editingId === board.id ? (
              <input
                ref={inputRef}
                value={editName}
                onChange={e => setEditName(e.target.value)}
                onBlur={commitRename}
                onKeyDown={e => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setEditingId(null); }}
                className="bg-transparent outline-none w-20 text-xs"
                onClick={e => e.stopPropagation()}
              />
            ) : (
              <span className="truncate max-w-[100px]">{board.name}</span>
            )}
            {boards.length > 1 && (
              <X
                size={12}
                className="opacity-0 group-hover:opacity-60 hover:!opacity-100 transition-opacity shrink-0"
                onClick={e => { e.stopPropagation(); removeBoard(board.id); }}
              />
            )}
          </button>
        ))}
        <button
          onClick={addBoard}
          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors shrink-0"
          title="New board"
        >
          <Plus size={14} />
        </button>
      </div>

      {/* Right side actions */}
      <div className="flex items-center gap-2 ml-4">
        <button
          onClick={addPostitCard}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground transition-colors tactile-button"
          title="Add post-it note"
        >
          <StickyNote size={14} />
          <span className="hidden sm:inline">Post-it</span>
        </button>
        <button className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
          <Settings size={16} />
        </button>
      </div>
    </div>
  );
}
