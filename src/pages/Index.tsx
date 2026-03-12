import { MoodboardProvider, useMoodboard } from '@/context/MoodboardContext';
import TopBar from '@/components/TopBar';
import SearchTray from '@/components/SearchTray';
import CanvasArea from '@/components/Canvas';

function MoodboardApp() {
  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background">
      <TopBar />
      <div className="flex flex-1 min-h-0">
        <SearchTray />
        <CanvasArea />
      </div>
    </div>
  );
}

const Index = () => (
  <MoodboardProvider>
    <MoodboardApp />
  </MoodboardProvider>
);

export default Index;
