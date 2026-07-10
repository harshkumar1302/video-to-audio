function OutputPanel({ url, meta, onReset, fileName }) {
  const downloadName = fileName ? fileName.replace(/\.[^/.]+$/, '') + '.mp3' : 'extracted_audio.mp3';

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-full bg-[rgba(111,191,158,0.12)] border border-[rgba(111,191,158,0.4)] flex items-center justify-center text-teal shrink-0">
          ✓
        </div>
        <div>
          <div className="text-[16px] font-semibold">Audio extracted</div>
          <div className="text-[12.5px] text-text-muted font-mono mt-0.5">{meta}</div>
        </div>
      </div>
      
      <audio controls src={url} className="w-full mb-4 accent-amber"></audio>
      
      <div className="flex gap-2.5 flex-wrap">
        <a 
          href={url} 
          download={downloadName}
          className="flex-1 min-w-[140px] flex justify-center items-center gap-2 py-3 px-5 rounded bg-teal border border-teal text-[#0e1a15] font-sans font-semibold text-[14px] hover:brightness-110 transition-all no-underline"
        >
          Download MP3
        </a>
        <button 
          onClick={onReset}
          className="flex-1 min-w-[140px] flex justify-center items-center gap-2 py-3 px-5 rounded bg-transparent border border-border text-text-muted font-sans font-semibold text-[14px] hover:brightness-110 transition-all"
        >
          Convert another
        </button>
      </div>
    </div>
  );
}

export default OutputPanel;
