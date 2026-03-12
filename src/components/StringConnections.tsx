import { useMoodboard } from '@/context/MoodboardContext';

export default function StringConnections() {
  const { activeBoard, deleteConnection } = useMoodboard();
  const { cards, connections } = activeBoard;

  const getCardCenter = (cardId: string) => {
    const card = cards.find(c => c.id === cardId);
    if (!card) return null;
    return { x: card.x + card.width / 2, y: card.y + card.height / 2 };
  };

  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
      {connections.map(conn => {
        const from = getCardCenter(conn.fromId);
        const to = getCardCenter(conn.toId);
        if (!from || !to) return null;

        return (
          <line
            key={conn.id}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke="hsl(var(--string-color))"
            strokeWidth={2}
            strokeDasharray="6 4"
            className="pointer-events-auto cursor-pointer hover:stroke-[3px] transition-all"
            style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))' }}
            onClick={() => deleteConnection(conn.id)}
          />
        );
      })}
    </svg>
  );
}
