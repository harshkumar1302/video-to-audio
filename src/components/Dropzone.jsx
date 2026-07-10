import { useRef } from 'react';

function Dropzone({ 
  onFileSelect, 
  errorMsg, 
  file, 
  bitrate, 
  setBitrate, 
  engineReady, 
  engineLoading, 
  onConvert,
  mode = 'video' // 'video' or 'audio'
}) {
  const fileInputRef = useRef(null);

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  const fmtBytes = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    const units = ['KB', 'MB', 'GB'];
    let val = bytes / 1024, i = 0;
    while (val >= 1024 && i < units.length - 1) { val /= 1024; i++; }
    return val.toFixed(val >= 10 ? 0 : 1) + ' ' + units[i];
  };

  const isVideoMode = mode === 'video';
  const acceptType = isVideoMode ? 'video/*' : 'audio/*';
  const dropTitle = isVideoMode ? 'Drop your video here' : 'Drop your audio file here';
  const dropSubtitle = isVideoMode 
    ? 'or click to browse · up to 3 GB' 
    : 'or click to browse · mp3, wav, etc.';
  const btnText = isVideoMode ? 'Convert to MP3' : 'Start Editing';

  return (
    <div>
      {!file ? (
        <div 
          className="border border-dashed border-border rounded p-11 text-center cursor-pointer transition-colors hover:border-amber-dim focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber focus-visible:outline-offset-2"
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          tabIndex={0}
          onKeyDown={(e) => { if(e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click() }}
        >
          <div className="w-14 h-14 mx-auto mb-4 rounded-full border-2 border-border relative flex items-center justify-center before:content-[''] before:w-4 before:h-4 before:rounded-full before:border-2 before:border-text-dim after:content-[''] after:absolute after:inset-1.5 after:rounded-full after:border after:border-dotted after:border-border-soft"></div>
          <p className="text-[17px] font-semibold mb-1.5">{dropTitle}</p>
          <p className="text-[13px] text-text-muted m-0">{dropSubtitle}</p>
          <input type="file" ref={fileInputRef} onChange={handleChange} className="hidden" accept={acceptType} />
        </div>
      ) : (
        <div>
          <div className="grid grid-cols-2 gap-[1px] bg-border-soft border border-border-soft rounded overflow-hidden font-mono mt-2">
            <div className="bg-bg-2 py-3 px-3.5">
              <div className="text-[10px] tracking-[0.12em] text-text-dim uppercase mb-1">File</div>
              <div className="text-[13px] text-text break-words truncate">{file.name}</div>
            </div>
            <div className="bg-bg-2 py-3 px-3.5">
              <div className="text-[10px] tracking-[0.12em] text-text-dim uppercase mb-1">Size</div>
              <div className="text-[13px] text-text break-words">{fmtBytes(file.size)}</div>
            </div>
          </div>

          {isVideoMode && (
            <div className="flex gap-2 mt-5 flex-wrap">
              {[128, 192, 320].map(br => (
                <button
                  key={br}
                  onClick={() => setBitrate(br)}
                  className={`font-mono text-xs tracking-[0.04em] py-2 px-4 rounded-full border transition-all ${bitrate === br ? 'bg-amber border-amber text-[#1a1509] font-semibold' : 'border-border text-text-muted hover:border-amber-dim hover:text-text'}`}
                >
                  {br} kbps
                </button>
              ))}
            </div>
          )}

          <button
            disabled={!engineReady && engineLoading}
            onClick={onConvert}
            className="w-full mt-5 p-4 rounded border border-amber bg-amber text-[#1a1509] font-sans font-bold text-[15px] tracking-[0.02em] cursor-pointer flex items-center justify-center gap-2.5 transition-all hover:not(:disabled):brightness-110 active:not(:disabled):scale-[0.995] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {engineReady ? (
              <>
                <span className="w-0 h-0 border-t-[6px] border-t-transparent border-b-[6px] border-b-transparent border-l-[9px] border-l-[#1a1509]"></span>
                {btnText}
              </>
            ) : (
              'Loading engine…'
            )}
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="mt-4 font-mono text-xs text-red border border-[rgba(225,82,82,0.35)] bg-[rgba(225,82,82,0.07)] py-2.5 px-3 rounded">
          {errorMsg}
        </div>
      )}
    </div>
  );
}

export default Dropzone;
