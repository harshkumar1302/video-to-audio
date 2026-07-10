import { useEffect, useRef, useState } from 'react';
import WaveSurfer from 'wavesurfer.js';
import RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.esm.js';
import { fetchFile } from '@ffmpeg/util';

function AudioEditor({ ffmpeg, url, fileName, onComplete, onError }) {
  const containerRef = useRef(null);
  const wavesurferRef = useRef(null);
  const regionsRef = useRef(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [regionStart, setRegionStart] = useState(0);
  const [regionEnd, setRegionEnd] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (!containerRef.current) return;

    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor: 'rgba(232, 163, 61, 0.4)', // amber with opacity
      progressColor: '#e8a33d', // var(--amber)
      cursorColor: '#6fbf9e', // var(--teal)
      barWidth: 2,
      barGap: 1,
      barRadius: 2,
      height: 120,
      normalize: true,
    });

    const regions = ws.registerPlugin(RegionsPlugin.create());
    wavesurferRef.current = ws;
    regionsRef.current = regions;

    ws.load(url);

    ws.on('ready', () => {
      setIsReady(true);
      const totalDuration = ws.getDuration();
      setDuration(totalDuration);
      
      // Default selection is the middle 50% or full if short
      const start = totalDuration > 10 ? totalDuration * 0.25 : 0;
      const end = totalDuration > 10 ? totalDuration * 0.75 : totalDuration;
      
      setRegionStart(start);
      setRegionEnd(end);

      regions.addRegion({
        start: start,
        end: end,
        color: 'rgba(111, 191, 158, 0.2)', // teal with opacity
        drag: true, // Allow dragging the entire region
        resize: true,
      });
    });

    ws.on('play', () => setIsPlaying(true));
    ws.on('pause', () => setIsPlaying(false));

    regions.on('region-updated', (region) => {
      setRegionStart(region.start);
      setRegionEnd(region.end);
    });

    regions.on('region-out', (region) => {
      // When playing region finishes, pause it
      ws.pause();
    });

    return () => {
      ws.destroy();
    };
  }, [url]);

  const togglePlay = () => {
    if (wavesurferRef.current) {
      if (isPlaying) {
        wavesurferRef.current.pause();
      } else {
        const regions = regionsRef.current.getRegions();
        if (regions.length > 0) {
          // Force play from the start of the exact region
          regions[0].play();
        } else {
          wavesurferRef.current.play();
        }
      }
    }
  };

  const handleManualTimeChange = (type, val) => {
    const num = Number(val);
    if (isNaN(num)) return;
    
    const region = regionsRef.current.getRegions()[0];
    if (!region) return;

    let newStart = regionStart;
    let newEnd = regionEnd;

    if (type === 'start') newStart = num;
    if (type === 'end') newEnd = num;

    if (newStart < 0) newStart = 0;
    if (newEnd > duration) newEnd = duration;
    
    // Prevent overlap
    if (newStart >= newEnd) {
      if (type === 'start') newStart = newEnd - 0.1;
      else newEnd = newStart + 0.1;
    }

    region.setOptions({ start: newStart, end: newEnd });
    setRegionStart(newStart);
    setRegionEnd(newEnd);
  };

  const handleProceed = async () => {
    setIsProcessing(true);
    const inputName = `input_${Date.now()}.mp3`;
    const outputName = `trimmed_${Date.now()}.mp3`;

    try {
      const fileData = await fetchFile(url);
      await ffmpeg.writeFile(inputName, fileData);

      // Extract accurate start and duration for ffmpeg trimming
      const startTrim = regionStart.toFixed(3);
      const endTrim = regionEnd.toFixed(3);

      await ffmpeg.exec([
        '-i', inputName,
        '-ss', startTrim,
        '-to', endTrim,
        '-c', 'copy',
        outputName
      ]);

      const outData = await ffmpeg.readFile(outputName);
      const blob = new Blob([outData.buffer], { type: 'audio/mpeg' });
      const newUrl = URL.createObjectURL(blob);

      await ffmpeg.deleteFile(inputName);
      await ffmpeg.deleteFile(outputName);

      onComplete(newUrl);
    } catch (err) {
      console.error(err);
      onError('Trimming failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const fmtTime = (sec) => {
    if (!isFinite(sec) || sec < 0) return '0:00.00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 100);
    return `${m}:${String(s).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div className="text-[14px] font-semibold">Fine-tune Selection</div>
        <div className="font-mono text-xs text-text-muted">
          Total Duration: <span className="text-text">{fmtTime(duration)}</span>
        </div>
      </div>

      <div className="bg-bg-2 border border-border-soft rounded p-4 mb-5">
        <div ref={containerRef} className="w-full"></div>
        {!isReady && (
          <div className="h-[120px] flex items-center justify-center font-mono text-xs text-text-dim mt-[-120px]">
            Rendering waveform...
          </div>
        )}
      </div>

      {isReady && (
        <div className="flex gap-4 mb-6">
          <div className="flex-1 bg-bg-2 p-3 border border-border-soft rounded relative">
            <label className="block text-[10px] font-bold uppercase tracking-[0.1em] text-text-dim mb-2">Start Time (sec)</label>
            <input 
              type="number" 
              step="0.01" 
              min="0" 
              max={duration} 
              value={regionStart.toFixed(2)} 
              onChange={(e) => handleManualTimeChange('start', e.target.value)}
              className="w-full bg-panel-2 border border-border focus:border-amber focus:outline-none p-2 rounded text-amber font-mono text-sm transition-colors"
            />
          </div>
          <div className="flex-1 bg-bg-2 p-3 border border-border-soft rounded relative">
            <label className="block text-[10px] font-bold uppercase tracking-[0.1em] text-text-dim mb-2">End Time (sec)</label>
            <input 
              type="number" 
              step="0.01" 
              min="0" 
              max={duration} 
              value={regionEnd.toFixed(2)} 
              onChange={(e) => handleManualTimeChange('end', e.target.value)}
              className="w-full bg-panel-2 border border-border focus:border-amber focus:outline-none p-2 rounded text-amber font-mono text-sm transition-colors"
            />
          </div>
        </div>
      )}

      <div className="flex gap-2.5 flex-wrap">
        <button 
          onClick={togglePlay}
          disabled={!isReady || isProcessing}
          className="flex-1 min-w-[140px] flex justify-center items-center gap-2 py-3 px-5 rounded bg-transparent border border-border text-text font-sans font-semibold text-[14px] hover:border-amber-dim hover:text-amber transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isPlaying ? '⏸ Pause Preview' : '▶️ Play Selected Region'}
        </button>
        <button 
          onClick={handleProceed}
          disabled={!isReady || isProcessing}
          className="flex-1 min-w-[140px] flex justify-center items-center gap-2 py-3 px-5 rounded bg-amber border border-amber text-[#1a1509] font-sans font-semibold text-[14px] hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isProcessing ? 'Processing...' : 'Trim & Download'}
        </button>
      </div>
    </div>
  );
}

export default AudioEditor;
