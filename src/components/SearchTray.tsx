import { useState } from 'react';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMoodboard } from '@/context/MoodboardContext';

interface TavilyImage {
  url: string;
  domain: string;
}

export default function SearchTray() {
  const { searchTrayOpen, setSearchTrayOpen, addImageCard } = useMoodboard();
  const [query, setQuery] = useState('');
  const [images, setImages] = useState<TavilyImage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastQuery, setLastQuery] = useState('');

  const handleSearch = async () => {
    if (!query.trim()) return;

    const apiKey = import.meta.env.VITE_TAVILY_API_KEY;
    if (!apiKey) {
      setError('Tavily API key not configured. Set VITE_TAVILY_API_KEY in your environment.');
      return;
    }

    setLoading(true);
    setError(null);
    setLastQuery(query.trim());

    try {
      const response = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: apiKey,
          query: query.trim(),
          search_depth: 'basic',
          include_images: true,
          max_results: 16,
        }),
      });

      if (!response.ok) throw new Error(`Search failed (${response.status})`);

      const data = await response.json();
      const results: TavilyImage[] = (data.images || []).map((url: string) => {
        let domain = '';
        try { domain = new URL(url).hostname.replace('www.', ''); } catch {}
        return { url, domain };
      });

      setImages(results);
      if (results.length === 0) setError('No images found. Try a different search.');
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleAddImage = (img: TavilyImage) => {
    addImageCard(img.url, img.domain);
  };

  if (!searchTrayOpen) {
    return (
      <button
        onClick={() => setSearchTrayOpen(true)}
        className="absolute left-0 top-1/2 -translate-y-1/2 z-40 bg-card border border-border rounded-r-lg p-2 hover:bg-secondary transition-colors"
      >
        <ChevronRight size={16} />
      </button>
    );
  }

  return (
    <div className="w-[280px] bg-card border-r border-border flex flex-col shrink-0 relative z-40">
      {/* Header */}
      <div className="p-3 border-b border-border flex items-center justify-between">
        <span className="font-display font-semibold text-sm text-foreground">Search</span>
        <button
          onClick={() => setSearchTrayOpen(false)}
          className="p-1 rounded hover:bg-secondary transition-colors text-muted-foreground"
        >
          <ChevronLeft size={16} />
        </button>
      </div>

      {/* Search bar */}
      <div className="p-3">
        <div className="search-underline">
          <div className="flex items-center gap-2 bg-input rounded-md px-3 py-2">
            <Search size={14} className="text-muted-foreground shrink-0" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSearch(); }}
              placeholder="Search for images..."
              className="bg-transparent outline-none text-sm font-mono text-foreground placeholder:text-muted-foreground w-full"
            />
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto p-3 pt-0">
        {lastQuery && !loading && (
          <p className="text-[10px] font-mono text-muted-foreground mb-2 uppercase tracking-wider">
            "{lastQuery}"
          </p>
        )}

        {loading && (
          <div className="grid grid-cols-2 gap-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="aspect-square rounded-md bg-muted animate-shimmer"
                style={{
                  backgroundImage: 'linear-gradient(90deg, hsl(var(--muted)) 0%, hsl(var(--secondary)) 50%, hsl(var(--muted)) 100%)',
                  backgroundSize: '200% 100%',
                }}
              />
            ))}
          </div>
        )}

        {error && (
          <p className="text-sm text-destructive font-mono text-center py-4">{error}</p>
        )}

        {!loading && images.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            {images.map((img, i) => (
              <button
                key={i}
                onClick={() => handleAddImage(img)}
                className="group relative aspect-square rounded-md overflow-hidden bg-muted hover:ring-2 hover:ring-primary transition-all"
              >
                <img
                  src={img.url}
                  alt=""
                  className="w-full h-full object-cover"
                  loading="lazy"
                  onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
                <div className="absolute inset-x-0 bottom-0 bg-background/80 backdrop-blur-sm px-1.5 py-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <p className="text-[9px] font-mono text-muted-foreground truncate">{img.domain}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {!loading && !error && images.length === 0 && !lastQuery && (
          <div className="text-center py-8">
            <Search size={32} className="text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-xs font-mono text-muted-foreground">Search for images to add to your board</p>
          </div>
        )}
      </div>
    </div>
  );
}
