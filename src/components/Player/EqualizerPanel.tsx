'use client';

import { usePlayerStore } from '@/stores/playerStore';
import { audioService, EQ_BANDS } from '@/services/AudioService';
import { useEffect, useState } from 'react';
import { RotateCcw, Sliders } from 'lucide-react';

const EQ_PRESETS = {
  Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  'Bass Boost': [8, 6, 4, 2, 0, 0, 0, 0, 0, 0],
  'Treble Boost': [0, 0, 0, 0, 0, 0, 2, 4, 6, 8],
  Vocal: [-2, -1, 0, 2, 4, 4, 3, 1, 0, -1],
  'Rock': [6, 4, 2, 0, -2, -1, 0, 2, 4, 5],
  'Pop': [2, 4, 3, 0, -1, -1, 0, 2, 3, 4],
  'Classical': [4, 3, 2, 0, 0, 0, -1, -2, -2, -3],
  'Jazz': [4, 3, 1, 1, -1, -1, 0, 1, 3, 4],
  'Electronic': [6, 4, 2, 0, -2, 2, 0, 2, 4, 6],
} as const;

export default function EqualizerPanel() {
  const { equalizerBands, setEqualizerBand, setEqualizerBands, resetEqualizer } = usePlayerStore();
  const [selectedPreset, setSelectedPreset] = useState<string>('Flat');

  useEffect(() => {
    audioService.setEqualizerBands(equalizerBands);
  }, [equalizerBands]);

  const handleBandChange = (index: number, value: number) => {
    setEqualizerBand(index, value);
    setSelectedPreset('Custom');
  };

  const applyPreset = (presetName: string) => {
    const preset = EQ_PRESETS[presetName as keyof typeof EQ_PRESETS];
    if (preset) {
      setEqualizerBands(preset);
      setSelectedPreset(presetName);
    }
  };

  const handleReset = () => {
    resetEqualizer();
    setSelectedPreset('Flat');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sliders size={18} className="text-[#737373]" />
          <h3 className="text-sm font-medium text-white">Equalizer</h3>
        </div>
        <button
          onClick={handleReset}
          className="rounded-lg p-2 text-[#737373] transition-colors hover:bg-[#1a1a1a] hover:text-white"
          title="Reset equalizer"
        >
          <RotateCcw size={16} />
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {Object.keys(EQ_PRESETS).map((presetName) => (
          <button
            key={presetName}
            onClick={() => applyPreset(presetName)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              selectedPreset === presetName
                ? 'bg-white text-black'
                : 'border border-[#2a2a2a] bg-[#0a0a0a]/60 text-[#a1a1a1] hover:border-[#3a3a3a] hover:text-white'
            }`}
          >
            {presetName}
          </button>
        ))}
      </div>

      <div className="flex items-end justify-between gap-3 px-2">
        {EQ_BANDS.map((band, index) => (
          <div key={band.frequency} className="flex flex-col items-center gap-2">
            <div className="text-[10px] font-mono text-[#5f5f5f]">
              {equalizerBands[index] > 0 ? '+' : ''}
              {equalizerBands[index].toFixed(0)}
            </div>
            <input
              type="range"
              min="-12"
              max="12"
              step="0.5"
              value={equalizerBands[index]}
              onChange={(e) => handleBandChange(index, parseFloat(e.target.value))}
              className="h-32 w-6 cursor-pointer appearance-none rounded-full bg-[#2a2a2a] [writing-mode:vertical-lr] [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:shadow-md [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md"
              style={{
                background: `linear-gradient(to top, #2a2a2a 0%, #2a2a2a ${((equalizerBands[index] + 12) / 24) * 100}%, #737373 ${((equalizerBands[index] + 12) / 24) * 100}%, #737373 100%)`
              }}
            />
            <div className="text-[10px] font-mono text-[#737373]">{band.label}</div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-[#2a2a2a] bg-[#0a0a0a]/60 p-3 text-xs text-[#737373]">
        <div className="font-medium text-[#a1a1a1]">Tip:</div>
        <div className="mt-1">Adjust frequency bands from -12dB to +12dB. Use presets for quick tuning.</div>
      </div>
    </div>
  );
}
