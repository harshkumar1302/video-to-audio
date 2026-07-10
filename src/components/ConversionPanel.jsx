import { useState, useEffect, useRef } from 'react';
import { fetchFile } from '@ffmpeg/util';

const BAR_COUNT = 40;

function ConversionPanel({ ffmpeg, file, bitrate, onComplete, onError }) {
  const [status, setStatus] = useState('Initializing…');
  const [progress, setProgress] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [eta, setEta] = useState(null);
  const [logs, setLogs] = useState([]);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  
  const startTimeRef = useRef(Date.now());
  const timerRef = useRef(null);

  useEffect(() => {
    if (!ffmpeg || !file) return;

    const runConversion = async () => {
      setStatus('Loading file to memory…');
      setIsLoadingFile(true);
      startTimeRef.current = Date.now();
      
      const inputName = `input_${Date.now()}`;
      const outputName = `output_${Date.now()}.mp3`;

      try {
        const fileData = await fetchFile(file);
        await ffmpeg.writeFile(inputName, fileData);
        
        setIsLoadingFile(false);
        setStatus('Converting…');
        
        timerRef.current = setInterval(() => {
          setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
        }, 500);

        const logHandler = ({ message }) => {
          setLogs(prev => [...prev.slice(-199), message]);
        };
        ffmpeg.on('log', logHandler);

        const progressHandler = ({ progress: prog }) => {
          const p = Math.max(0, Math.min(1, prog || 0));
          setProgress(p);
          
          const secs = (Date.now() - startTimeRef.current) / 1000;
          if (p > 0.02) {
            const total = secs / p;
            setEta(Math.max(0, total - secs));
          }
        };
        ffmpeg.on('progress', progressHandler);

        await ffmpeg.exec([
          '-i', inputName,
          '-vn',
          '-ar', '44100',
          '-ac', '2',
          '-b:a', `${bitrate}k`,
          outputName,
        ]);

        ffmpeg.off('log', logHandler);
        ffmpeg.off('progress', progressHandler);
        clearInterval(timerRef.current);
        
        setProgress(1);
        setStatus('Finalizing…');

        const outData = await ffmpeg.readFile(outputName);
        const blob = new Blob([outData.buffer], { type: 'audio/mpeg' });
        const url = URL.createObjectURL(blob);
        
        const fmtBytes = (bytes) => {
          if (bytes < 1024) return bytes + ' B';
          const units = ['KB', 'MB', 'GB'];
          let val = bytes / 1024, i = 0;
          while (val >= 1024 && i < units.length - 1) { val /= 1024; i++; }
          return val.toFixed(val >= 10 ? 0 : 1) + ' ' + units[i];
        };
        
        const baseName = file.name.replace(/\.[^/.]+$/, '');
        const outFileName = `${baseName}.mp3`;
        
        const metaInfo = `${outFileName} · ${bitrate} kbps · ${fmtBytes(blob.size)}`;

        await ffmpeg.deleteFile(inputName);
        await ffmpeg.deleteFile(outputName);
        
        onComplete(url, metaInfo);
      } catch (err) {
        console.error(err);
        if (timerRef.current) clearInterval(timerRef.current);
        onError('Conversion failed. The file might be too large for available memory or uses an unsupported codec.');
      }
    };

    runConversion();

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      ffmpeg.off('log', () => {});
      ffmpeg.off('progress', () => {});
    };
  }, [ffmpeg, file, bitrate]);

  const fmtTime = (sec) => {
    if (!isFinite(sec) || sec < 0) return '—';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div>
      <div className="flex justify-between items-baseline mb-4">
        <div className="flex items-center gap-2">
          {isLoadingFile && (
            <div className="w-4 h-4 border-2 border-border border-t-amber rounded-full animate-spin"></div>
          )}
          <span className="text-[14px] font-semibold">{status}</span>
        </div>
        <span className="font-mono text-xl text-amber">{Math.round(progress * 100)}%</span>
      </div>
      
      <div className="flex items-end gap-[3px] h-16 p-2.5 bg-bg-2 border border-border-soft rounded">
        {Array.from({ length: BAR_COUNT }).map((_, i) => {
          const lit = Math.round(progress * BAR_COUNT);
          const isLit = i < lit;
          const zonePos = i / BAR_COUNT;
          const color = !isLit ? 'var(--border-soft)' : zonePos < 0.6 ? 'var(--teal)' : zonePos < 0.85 ? 'var(--amber)' : 'var(--red)';
          const height = isLit ? Math.min(100, 30 + Math.random() * 70) + '%' : isLoadingFile ? (4 + Math.random() * 14) + '%' : '8%';
          const bgColor = isLoadingFile && !isLit ? 'var(--amber-dim)' : color;
          
          return (
            <div 
              key={i} 
              className="flex-1 rounded-[1px] transition-all duration-150 ease-out" 
              style={{ height, background: bgColor }}
            ></div>
          );
        })}
      </div>
      
      <div className="flex justify-between font-mono text-[11px] text-text-dim mt-2.5">
        <span>{fmtTime(elapsed)} elapsed</span>
        <span>{eta !== null ? `${fmtTime(eta)} left` : 'estimating…'}</span>
      </div>
      
      {logs.length > 0 && (
        <div className="mt-4 bg-bg-2 border border-border-soft rounded font-mono text-[11px] text-text-dim max-h-[120px] overflow-y-auto p-2.5 leading-[1.6]">
          {logs.map((log, i) => (
            <div key={i} className="whitespace-pre-wrap break-all">{log}</div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ConversionPanel;
