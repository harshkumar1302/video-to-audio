import { useState } from 'react';
import Dropzone from './Dropzone';
import ConversionPanel from './ConversionPanel';
import OutputPanel from './OutputPanel';

const MAX_BYTES = 3 * 1024 * 1024 * 1024; // 3 GB

function VideoConverter({ ffmpeg, engineReady, engineLoading }) {
  const [step, setStep] = useState(1);
  const [file, setFile] = useState(null);
  const [bitrate, setBitrate] = useState(192);
  const [errorMsg, setErrorMsg] = useState('');
  const [outputUrl, setOutputUrl] = useState(null);
  const [outputMeta, setOutputMeta] = useState(null);

  const handleFileSelect = (selectedFile) => {
    setErrorMsg('');
    if (!selectedFile.type.startsWith('video/') && !/\.(mp4|mov|mkv|webm|avi|m4v|flv|wmv|mpg|mpeg|3gp|ts)$/i.test(selectedFile.name)) {
      setErrorMsg("That doesn't look like a video file. Try mp4, mov, mkv, webm or avi.");
      return;
    }
    if (selectedFile.size > MAX_BYTES) {
      setErrorMsg('File is too large (over 3 GB limit).');
      return;
    }
    setFile(selectedFile);
  };

  const reset = () => {
    setFile(null);
    setStep(1);
    setOutputUrl(null);
    setOutputMeta(null);
    setErrorMsg('');
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">Convert Video to Audio</h2>
        {file && (
          <button 
            onClick={reset} 
            className="text-xs font-mono text-text-muted hover:text-red hover:border-[rgba(225,82,82,0.4)] transition-colors border border-border px-3 py-1.5 rounded"
          >
            Start Over
          </button>
        )}
      </div>
      
      {/* STEP 1 */}
      <StepLabel num="01" label="Intake" active={step === 1} />
      <div className="glass-panel p-6 mb-9">
        {step === 1 && (
          <Dropzone 
            mode="video"
            onFileSelect={handleFileSelect} 
            errorMsg={errorMsg} 
            file={file}
            bitrate={bitrate}
            setBitrate={setBitrate}
            engineReady={engineReady}
            engineLoading={engineLoading}
            onConvert={() => setStep(2)}
          />
        )}
      </div>

      {/* STEP 2 */}
      <StepLabel num="02" label="Encode" active={step === 2} />
      {step >= 2 && (
        <div className="glass-panel p-6 mb-9">
          {step === 2 && (
            <ConversionPanel 
              ffmpeg={ffmpeg}
              file={file}
              bitrate={bitrate}
              onComplete={(url, meta) => {
                setOutputUrl(url);
                setOutputMeta(meta);
                setStep(3);
              }}
              onError={(msg) => {
                setErrorMsg(msg);
                setStep(1);
              }}
            />
          )}
        </div>
      )}

      {/* STEP 3 */}
      <StepLabel num="03" label="Output" active={step === 3} />
      {step === 3 && (
        <div className="glass-panel p-6 mb-9">
          <OutputPanel 
            url={outputUrl} 
            meta={outputMeta} 
            onReset={reset} 
            fileName={file?.name}
          />
        </div>
      )}
    </div>
  );
}

function StepLabel({ num, label, active }) {
  return (
    <div className="flex items-baseline gap-2.5 mb-3.5">
      <span className={`font-mono text-xs tracking-[0.1em] ${active ? 'text-amber' : 'text-text-dim'}`}>
        {num}
      </span>
      <span className={`font-mono text-xs tracking-[0.15em] uppercase ${active ? 'text-amber' : 'text-text-muted'}`}>
        {label}
      </span>
    </div>
  );
}

export default VideoConverter;
