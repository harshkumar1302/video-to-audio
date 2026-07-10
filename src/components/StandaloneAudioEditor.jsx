import { useState, useEffect } from 'react';
import Dropzone from './Dropzone';
import AudioEditor from './AudioEditor';
import OutputPanel from './OutputPanel';

const MAX_BYTES = 1024 * 1024 * 1024; // 1 GB for audio

function StandaloneAudioEditor({ ffmpeg, engineReady, engineLoading }) {
  const [step, setStep] = useState(1);
  const [file, setFile] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [audioUrl, setAudioUrl] = useState(null);
  const [outputUrl, setOutputUrl] = useState(null);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (outputUrl && outputUrl !== audioUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [audioUrl, outputUrl]);

  const handleFileSelect = (selectedFile) => {
    setErrorMsg('');
    if (!selectedFile.type.startsWith('audio/') && !/\.(mp3|wav|ogg|aac|m4a|flac)$/i.test(selectedFile.name)) {
      setErrorMsg("That doesn't look like an audio file. Try mp3, wav, ogg, etc.");
      return;
    }
    if (selectedFile.size > MAX_BYTES) {
      setErrorMsg('File is too large (over 1 GB limit).');
      return;
    }
    setFile(selectedFile);
  };

  const handleProceedToEdit = () => {
    const url = URL.createObjectURL(file);
    setAudioUrl(url);
    setStep(2);
  };

  const reset = () => {
    setFile(null);
    setStep(1);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    if (outputUrl && outputUrl !== audioUrl) URL.revokeObjectURL(outputUrl);
    setAudioUrl(null);
    setOutputUrl(null);
    setErrorMsg('');
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">Edit Audio File</h2>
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
            mode="audio"
            onFileSelect={handleFileSelect} 
            errorMsg={errorMsg} 
            file={file}
            engineReady={engineReady}
            engineLoading={engineLoading}
            onConvert={handleProceedToEdit}
          />
        )}
      </div>

      {/* STEP 2 */}
      <StepLabel num="02" label="Edit" active={step === 2} />
      {step >= 2 && (
        <div className="glass-panel p-6 mb-9">
          {step === 2 && (
            <AudioEditor 
              ffmpeg={ffmpeg}
              url={audioUrl}
              fileName={file?.name}
              onComplete={(trimmedUrl) => {
                setOutputUrl(trimmedUrl);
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
            meta="Trimmed Audio"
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

export default StandaloneAudioEditor;
