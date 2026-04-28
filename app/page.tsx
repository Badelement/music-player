import PlayerControls from '@/components/Player/PlayerControls';
import TrackList from '@/components/Library/TrackList';
import FileUpload from '@/components/Upload/FileUpload';
import PlaylistPanel from '@/components/Playlist/PlaylistPanel';

export default function Home() {
  return (
    <div className="flex flex-col h-screen bg-[#0a0a0a] text-white">
      <header className="px-8 py-6 border-b border-[#2a2a2a] backdrop-blur-xl bg-[#0a0a0a]/80 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-light tracking-tight">
            <span className="font-semibold">Sonic</span>
            <span className="text-[#a1a1a1] ml-2">Player</span>
          </h1>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <span className="text-xs text-[#737373] font-medium tracking-wide">READY</span>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <PlaylistPanel />

        <main className="flex-1 overflow-y-auto pb-40">
          <FileUpload />
          <TrackList />
        </main>
      </div>

      <PlayerControls />
    </div>
  );
}
