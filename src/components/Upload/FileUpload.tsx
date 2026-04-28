'use client';

import { useRef, useState } from 'react';
import { useLibraryStore } from '@/stores/libraryStore';
import { useUIStore } from '@/stores/uiStore';
import { Upload } from 'lucide-react';

export default function FileUpload() {
  const { addTrack } = useLibraryStore();
  const showToast = useUIStore((state) => state.showToast);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const processFiles = async (files: FileList) => {
    for (let i = 0; i < files.length; i++) {
      try {
        await addTrack(files[i]);
      } catch (error) {
        console.error('Failed to add track:', error);
        showToast({
          title: 'Upload failed',
          message: `Could not add ${files[i].name}.`,
          tone: 'error',
        });
      }
    }

    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    await processFiles(files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      await processFiles(files);
    }
  };

  return (
    <div className="px-8 pt-8 pb-4">
      <label
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`group relative flex flex-col items-center justify-center w-full h-56 border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-300 ${
          isDragging
            ? 'border-blue-500 bg-blue-500/5 scale-[1.02]'
            : 'border-[#2a2a2a] hover:border-[#3a3a3a] hover:bg-[#121212]'
        }`}
      >
        <div className="flex flex-col items-center justify-center">
          <div className={`p-4 rounded-full mb-4 transition-all duration-300 ${
            isDragging
              ? 'bg-blue-500/20 scale-110'
              : 'bg-[#1a1a1a] group-hover:bg-[#2a2a2a]'
          }`}>
            <Upload className={`w-8 h-8 transition-colors ${isDragging ? 'text-blue-400' : 'text-[#737373] group-hover:text-[#a1a1a1]'}`} />
          </div>
          <p className="mb-2 text-sm text-[#a1a1a1] font-medium">
            <span className="text-white">Click to upload</span> or drag and drop
          </p>
          <p className="text-xs text-[#737373] tracking-wide">MP3 · WAV · OGG · M4A</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept="audio/*"
          multiple
          onChange={handleFileChange}
        />
      </label>
    </div>
  );
}
