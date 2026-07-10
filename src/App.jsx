import { useState, useEffect, useRef } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';
import VideoConverter from './components/VideoConverter';
import StandaloneAudioEditor from './components/StandaloneAudioEditor';

const CORE_BASE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';

function App() {
  const [activeTab, setActiveTab] = useState('converter'); // 'converter' or 'editor'
  const [engineReady, setEngineReady] = useState(false);
  const [engineLoading, setEngineLoading] = useState(false);
  
  const ffmpegRef = useRef(null);

  useEffect(() => {
    // Automatically load FFmpeg on mount so it's ready for whichever mode
    loadFFmpeg();
  }, []);

  const loadFFmpeg = async () => {
    if (engineReady || engineLoading) return;
    setEngineLoading(true);
    try {
      const ffmpeg = new FFmpeg();
      ffmpegRef.current = ffmpeg;
      
      const coreURL = await toBlobURL(`${CORE_BASE}/ffmpeg-core.js`, 'text/javascript');
      const wasmURL = await toBlobURL(`${CORE_BASE}/ffmpeg-core.wasm`, 'application/wasm');
      
      await ffmpeg.load({ coreURL, wasmURL });
      setEngineReady(true);
    } catch (err) {
      console.error(err);
    } finally {
      setEngineLoading(false);
    }
  };

  return (
    <div className="max-w-[640px] mx-auto pt-12 px-5 pb-20">
      <div className="font-mono text-[11px] tracking-[0.22em] text-amber uppercase flex items-center gap-2.5 mb-3.5">
        <span className="w-1.5 h-1.5 rounded-full bg-amber shadow-[0_0_8px_var(--amber)]"></span>
        Client-side Toolkit
      </div>
      <h1 className="text-[clamp(32px,6vw,44px)] font-bold tracking-tight leading-[1.05] mb-8">
        Media<span className="text-amber px-1.5 font-medium">→</span>Lab
      </h1>
      
      {/* Tabs */}
      <div className="flex bg-bg-2 border border-border rounded-full p-1 mb-8">
        <button
          onClick={() => setActiveTab('converter')}
          className={`flex-1 py-2.5 px-4 rounded-full text-sm font-semibold transition-all ${
            activeTab === 'converter' 
              ? 'bg-amber text-[#1a1509] shadow-sm' 
              : 'text-text-muted hover:text-text hover:bg-border-soft'
          }`}
        >
          Video to Audio
        </button>
        <button
          onClick={() => setActiveTab('editor')}
          className={`flex-1 py-2.5 px-4 rounded-full text-sm font-semibold transition-all ${
            activeTab === 'editor' 
              ? 'bg-amber text-[#1a1509] shadow-sm' 
              : 'text-text-muted hover:text-text hover:bg-border-soft'
          }`}
        >
          Audio Editor
        </button>
      </div>

      <div className="min-h-[500px]">
        {activeTab === 'converter' && (
          <VideoConverter 
            ffmpeg={ffmpegRef.current} 
            engineReady={engineReady} 
            engineLoading={engineLoading} 
          />
        )}
        
        {activeTab === 'editor' && (
          <StandaloneAudioEditor 
            ffmpeg={ffmpegRef.current} 
            engineReady={engineReady} 
            engineLoading={engineLoading} 
          />
        )}
      </div>

      <footer className="text-center font-mono text-[11px] text-text-dim leading-[1.8] mt-10">
        <b className="text-text-muted">100% local.</b> Your files never leave this browser tab.
      </footer>
    </div>
  );
}

export default App;
