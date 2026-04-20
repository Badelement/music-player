'use client';

import { useRef, useState } from 'react';
import { useLibraryStore } from '@/stores/libraryStore';
import { Upload } from 'lucide-react';

export default function FileUpload() {
  const { addTrack } = useLibraryStore();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const processFiles = async (files: FileList) => {
    for (let i = 0; i < files.length; i++) {
      try {
        await addTrack(files[i]);
      } catch (error) {
        console.error('Failed to add track:', error);
        alert(`Failed to add ${files[i].name}`);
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
    <div className="p-8">
      <label
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
          isDragging
            ? 'border-blue-500 bg-blue-500/10'
            : 'border-gray-700 hover:bg-gray-800'
        }`}
      >
        <div className="flex flex-col items-center justify-center pt-5 pb-6">
          <Upload className={`w-12 h-12 mb-4 ${isDragging ? 'text-blue-400' : 'text-gray-400'}`} />
          <p className="mb-2 text-sm text-gray-400">
            <span className="font-semibold">Click to upload</span> or drag and drop
          </p>
          <p className="text-xs text-gray-500">MP3, WAV, OGG, M4A</p>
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
