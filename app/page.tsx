import PlayerControls from '@/components/Player/PlayerControls';
import TrackList from '@/components/Library/TrackList';
import FileUpload from '@/components/Upload/FileUpload';
import PlaylistPanel from '@/components/Playlist/PlaylistPanel';

export default function Home() {
  return (
    <div className="flex flex-col h-screen bg-black text-white">
      <header className="p-6 border-b border-gray-800">
        <h1 className="text-2xl font-bold">Music Player</h1>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <PlaylistPanel />

        <main className="flex-1 overflow-y-auto pb-32">
          <FileUpload />
          <TrackList />
        </main>
      </div>

      <PlayerControls />
    </div>
  );
}
