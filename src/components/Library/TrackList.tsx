'use client';

import TrackArtwork from '@/components/TrackArtwork';
import { useEffect, useState } from 'react';
import { useLibraryStore } from '@/stores/libraryStore';
import { usePlayerStore } from '@/stores/playerStore';
import { usePlaylistStore } from '@/stores/playlistStore';
import { useUIStore } from '@/stores/uiStore';
import type { Track } from '@/types';
import { Pause, Play, Plus, Trash2, X, Search, ArrowUpDown, GripVertical } from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

type SortBy = 'title' | 'artist' | 'album' | 'duration' | 'dateAdded';

export default function TrackList() {
  const { tracks, isLoading, loadTracks, deleteTrack } = useLibraryStore();
  const { currentTrack, isPlaying, setQueue, setIsPlaying } = usePlayerStore();
  const { currentPlaylist, addTrackToPlaylist, removeTrackFromPlaylist, setCurrentPlaylist, reorderTracks } = usePlaylistStore();
  const requestConfirm = useUIStore((state) => state.requestConfirm);
  const showToast = useUIStore((state) => state.showToast);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('dateAdded');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    loadTracks();
  }, [loadTracks]);

  const playlistTrackIds = new Set(currentPlaylist?.trackIds ?? []);
  const trackMap = new Map(tracks.map((track) => [track.id, track]));

  const filterTracks = (tracksToProcess: Track[]) =>
    tracksToProcess.filter((track) => {
      if (!searchQuery) return true;
      const query = searchQuery.toLowerCase();
      return (
        track.title.toLowerCase().includes(query) ||
        track.artist.toLowerCase().includes(query) ||
        track.album.toLowerCase().includes(query)
      );
    });

  const sortTracks = (tracksToProcess: Track[]) =>
    [...tracksToProcess].sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'title':
          comparison = a.title.localeCompare(b.title);
          break;
        case 'artist':
          comparison = a.artist.localeCompare(b.artist);
          break;
        case 'album':
          comparison = a.album.localeCompare(b.album);
          break;
        case 'duration':
          comparison = a.duration - b.duration;
          break;
        case 'dateAdded':
          comparison = a.addedAt - b.addedAt;
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const filterAndSort = (tracksToProcess: Track[]) => sortTracks(filterTracks(tracksToProcess));

  const playlistBaseTracks = currentPlaylist
    ? currentPlaylist.trackIds
        .map((trackId) => trackMap.get(trackId))
        .filter((track): track is Track => track !== undefined)
    : [];

  const canDragAndDrop = Boolean(currentPlaylist) && !searchQuery && sortBy === 'dateAdded' && sortOrder === 'desc';

  const playlistTracks = currentPlaylist
    ? canDragAndDrop
      ? playlistBaseTracks
      : filterAndSort(playlistBaseTracks)
    : filterAndSort(tracks);

  const availableTracks = currentPlaylist
    ? filterAndSort(tracks.filter((track) => !playlistTrackIds.has(track.id)))
    : [];

  const displayedTracks = currentPlaylist ? playlistTracks : filterAndSort(tracks);

  const handlePlay = (queueTracks: Track[], index: number) => {
    setQueue(queueTracks, index);
    setIsPlaying(true);
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();

    const shouldDelete = await requestConfirm({
      title: 'Delete track?',
      message: 'This removes the track from your library, playlists, queue, and saved lyrics.',
      confirmLabel: 'Delete track',
      tone: 'danger',
    });

    if (!shouldDelete) {
      return;
    }

    try {
      await deleteTrack(id);
    } catch (error) {
      console.error('Failed to delete track', error);
      showToast({
        title: 'Delete failed',
        message: 'Could not delete the track.',
        tone: 'error',
      });
    }
  };

  const handleAddToPlaylist = async (trackId: string, e: React.MouseEvent) => {
    e.stopPropagation();

    if (!currentPlaylist) {
      return;
    }

    await addTrackToPlaylist(currentPlaylist.id, trackId);
  };

  const handleRemoveFromPlaylist = async (trackId: string, e: React.MouseEvent) => {
    e.stopPropagation();

    if (!currentPlaylist) {
      return;
    }

    await removeTrackFromPlaylist(currentPlaylist.id, trackId);
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || !currentPlaylist || active.id === over.id) return;

    const oldIndex = displayedTracks.findIndex((track) => track.id === active.id);
    const newIndex = displayedTracks.findIndex((track) => track.id === over.id);

    if (oldIndex !== -1 && newIndex !== -1) {
      reorderTracks(currentPlaylist.id, oldIndex, newIndex);
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center text-[#737373]">Loading...</div>;
  }

  if (!currentPlaylist && tracks.length === 0) {
    return (
      <div className="p-8 text-center text-[#737373]">
        No tracks yet. Upload some music to get started.
      </div>
    );
  }

  return (
    <div className="space-y-6 p-8">
      {/* Search and Sort Bar */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" size={18} />
          <input
            type="text"
            placeholder="Search tracks, artists, albums..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-[#2a2a2a] bg-[#0a0a0a]/60 py-2.5 pl-10 pr-10 text-sm text-white placeholder-[#4a4a4a] focus:border-[#3a3a3a] focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#737373] hover:text-white transition-colors"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Sort Controls */}
        <div className="flex gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortBy)}
            className="rounded-lg border border-[#2a2a2a] bg-[#0a0a0a]/60 px-3 py-2.5 text-sm text-white focus:border-[#3a3a3a] focus:outline-none transition-colors"
          >
            <option value="dateAdded">Date Added</option>
            <option value="title">Title</option>
            <option value="artist">Artist</option>
            <option value="album">Album</option>
            <option value="duration">Duration</option>
          </select>
          <button
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            className="rounded-lg border border-[#2a2a2a] bg-[#0a0a0a]/60 px-3 py-2.5 text-white hover:bg-[#1a1a1a] focus:outline-none transition-colors"
            title={sortOrder === 'asc' ? 'Ascending' : 'Descending'}
          >
            <ArrowUpDown size={18} />
          </button>
        </div>
      </div>

      {currentPlaylist && (
        <div className="flex items-center justify-between rounded-lg border border-[#2a2a2a] bg-[#0a0a0a]/60 p-5">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-[#737373] font-medium">Playlist</div>
            <div className="mt-1.5 text-lg font-medium text-white">{currentPlaylist.name}</div>
            <div className="mt-1 text-sm text-[#737373] font-mono">{displayedTracks.length} tracks</div>
          </div>
          <button
            onClick={() => setCurrentPlaylist(null)}
            className="rounded-lg border border-[#2a2a2a] px-4 py-2 text-sm text-white transition-all hover:border-[#3a3a3a] hover:bg-[#1a1a1a]"
          >
            Show Library
          </button>
        </div>
      )}

      {displayedTracks.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#2a2a2a] p-12 text-center text-[#737373]">
          {searchQuery
            ? `No tracks found for "${searchQuery}"`
            : currentPlaylist
              ? 'This playlist is empty. Add tracks from your library below.'
              : 'No tracks yet. Upload some music to get started.'}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#2a2a2a] divide-y divide-[#2a2a2a]">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={displayedTracks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
              {displayedTracks.map((track, index) => (
                <SortableTrackItem
                  key={track.id}
                  track={track}
                  index={index}
                  isCurrentTrack={currentTrack?.id === track.id}
                  isPlaying={currentTrack?.id === track.id && isPlaying}
                  canDrag={canDragAndDrop}
                  onPlay={() => handlePlay(displayedTracks, index)}
                  onDelete={(e) => handleDelete(track.id, e)}
                  onRemoveFromPlaylist={currentPlaylist ? (e) => handleRemoveFromPlaylist(track.id, e) : undefined}
                  formatDuration={formatDuration}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      )}

      {currentPlaylist && availableTracks.length > 0 && (
        <div>
          <div className="mb-3 text-xs uppercase tracking-[0.2em] text-[#737373] font-medium">Add From Library</div>
          <div className="overflow-hidden rounded-lg border border-[#2a2a2a] divide-y divide-[#2a2a2a]">
            {availableTracks.map((track) => (
              <div key={track.id} className="flex items-center gap-4 p-4 hover:bg-[#0a0a0a]/60 transition-colors group">
                <TrackArtwork
                  track={track}
                  size={48}
                  className="border-[#1f1f1f] bg-[#0a0a0a]"
                />

                <div className="flex-1 min-w-0">
                  <div className="font-medium text-white truncate text-sm">{track.title}</div>
                  <div className="text-xs text-[#737373] truncate mt-0.5">{track.artist}</div>
                </div>

                <div className="hidden text-xs text-[#737373] md:block font-mono">{track.album}</div>
                <div className="text-xs text-[#737373] font-mono">{formatDuration(track.duration)}</div>

                <button
                  onClick={(e) => handleAddToPlaylist(track.id, e)}
                  className="p-2 text-[#737373] transition-colors hover:text-blue-500 opacity-0 group-hover:opacity-100"
                  title="Add to playlist"
                >
                  <Plus size={18} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface SortableTrackItemProps {
  track: Track;
  index: number;
  isCurrentTrack: boolean;
  isPlaying: boolean;
  canDrag?: boolean;
  onPlay: () => void;
  onDelete: (e: React.MouseEvent) => void;
  onRemoveFromPlaylist?: (e: React.MouseEvent) => void;
  formatDuration: (seconds: number) => string;
}

function SortableTrackItem({
  track,
  isCurrentTrack,
  isPlaying,
  canDrag,
  onPlay,
  onDelete,
  onRemoveFromPlaylist,
  formatDuration,
}: SortableTrackItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: track.id, disabled: !canDrag });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex cursor-pointer items-center gap-4 p-4 group transition-colors ${
        isCurrentTrack
          ? 'bg-white/[0.04]'
          : 'hover:bg-[#0a0a0a]/60'
      }`}
      onClick={onPlay}
    >
      {canDrag && (
        <button
          {...attributes}
          {...listeners}
          className="p-2 cursor-grab active:cursor-grabbing text-[#737373] hover:text-white transition-colors"
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical size={18} />
        </button>
      )}

      <button className={`p-2 transition-opacity ${isCurrentTrack ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
        {isCurrentTrack && isPlaying ? (
          <Pause size={18} className="text-white" />
        ) : (
          <Play size={18} className="text-white" />
        )}
      </button>

      <TrackArtwork
        track={track}
        size={52}
        className={isCurrentTrack ? 'border-[#3a3a3a] bg-[#101010]' : 'border-[#1f1f1f] bg-[#0a0a0a]'}
      />

      <div className="flex-1 min-w-0">
        <div className={`font-medium truncate text-sm ${isCurrentTrack ? 'text-white' : 'text-white'}`}>
          {track.title}
        </div>
        <div className={`truncate mt-0.5 text-xs ${isCurrentTrack ? 'text-[#a1a1a1]' : 'text-[#737373]'}`}>
          {track.artist}
        </div>
      </div>

      <div className={`hidden font-mono text-xs md:block ${isCurrentTrack ? 'text-[#a1a1a1]' : 'text-[#737373]'}`}>
        {track.album}
      </div>
      <div className={`font-mono text-xs ${isCurrentTrack ? 'text-[#a1a1a1]' : 'text-[#737373]'}`}>
        {formatDuration(track.duration)}
      </div>

      {onRemoveFromPlaylist && (
        <button
          onClick={onRemoveFromPlaylist}
          className="p-2 opacity-0 group-hover:opacity-100 hover:text-amber-400 transition-all"
          title="Remove from playlist"
        >
          <X size={16} />
        </button>
      )}

      <button
        onClick={onDelete}
        className="p-2 opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all"
        title="Delete from library"
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
}
