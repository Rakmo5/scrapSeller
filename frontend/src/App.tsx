import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  DoorOpen,
  Download,
  FileCode2,
  FileText,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  fetchJobStatus,
  fetchProviders,
  getDownloadUrl,
  startExtractionJob,
  type BYOKConfig,
  type JobStatus,
  type ProviderMeta,
} from './api';
import { TiltCard3D } from './components/TiltCard3D';
import { WizardWorld3D, type WizardStage } from './components/WizardWorld3D';

const PRESET_PROMPTS = [
  'Extract the OCR module and its PDF/image helpers',
  'Extract the LLM model fallback & router logic',
  'Extract the authentication & middleware module',
  'Extract the speech-to-text & diarization pipeline',
];

const INITIAL_BYOK: BYOKConfig = {
  provider: 'openai',
  api_key: '',
  model: 'gpt-4o-mini',
  base_url: '',
  endpoint: '',
  api_version: '2024-02-15-preview',
  aws_region: 'us-east-1',
  aws_access_key_id: '',
  aws_secret_access_key: '',
  aws_session_token: '',
};

export default function App() {
  const [stage, setStage] = useState<WizardStage>('exterior');
  const [providers, setProviders] = useState<ProviderMeta[]>([]);
  const [sourceType, setSourceType] = useState<'github' | 'local' | 'pasted'>('github');
  const [sourceLocation, setSourceLocation] = useState('');
  const [pastedPath, setPastedPath] = useState('app/ocr_service.py');
  const [pastedContent, setPastedContent] = useState('');
  const [targetRepo, setTargetRepo] = useState('');
  const [modulePrompt, setModulePrompt] = useState('');
  const [outputFolderName, setOutputFolderName] = useState('');
  const [byok, setByok] = useState<BYOKConfig>(INITIAL_BYOK);

  const [job, setJob] = useState<JobStatus | null>(null);
  const [liveElapsed, setLiveElapsed] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<string>('README.md');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchProviders()
      .then((list) => setProviders(list))
      .catch(() => {});
  }, []);

  const activeProviderMeta = useMemo(
    () => providers.find((p) => p.id === byok.provider),
    [providers, byok.provider],
  );

  // Poll running job every 600ms
  useEffect(() => {
    if (!job || (job.status !== 'queued' && job.status !== 'running')) return;
    const poll = setInterval(async () => {
      try {
        const updated = await fetchJobStatus(job.job_id);
        setJob(updated);
        setLiveElapsed(Math.round(updated.elapsed_seconds));
        if (updated.status === 'completed' && updated.result) {
          setSelectedFile('README.md');
          setStage('complete');
        }
      } catch {
        // transient poll retry
      }
    }, 600);
    return () => clearInterval(poll);
  }, [job]);

  useEffect(() => {
    if (!job || (job.status !== 'queued' && job.status !== 'running')) return;
    const ticker = setInterval(() => {
      setLiveElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(ticker);
  }, [job?.job_id, job?.status]);

  const handleProviderChange = (providerId: BYOKConfig['provider']) => {
    const meta = providers.find((p) => p.id === providerId);
    setByok((prev) => ({
      ...prev,
      provider: providerId,
      model: meta?.default_model ?? prev.model,
    }));
  };

  const handleEnterHouse = () => {
    setError(null);
    setStage('hall_request');
  };

  const handleProceedToByok = () => {
    if (sourceType !== 'pasted' && !sourceLocation.trim()) {
      setError('Tell Doctor Strange which repository or local folder holds the code!');
      return;
    }
    if (sourceType === 'pasted' && !pastedContent.trim()) {
      setError('Paste at least one source code snippet for Doctor Strange.');
      return;
    }
    if (!modulePrompt.trim() || modulePrompt.trim().length < 3) {
      setError('Describe which module you want Strange to pull out.');
      return;
    }
    setError(null);
    setStage('hall_byok');
  };

  const handleCastSpell = async () => {
    setError(null);
    setSubmitting(true);
    setLiveElapsed(0);
    try {
      const started = await startExtractionJob({
        source_type: sourceType,
        source_location: sourceLocation.trim(),
        pasted_files:
          sourceType === 'pasted' && pastedContent.trim()
            ? [{ path: pastedPath.trim() || 'module.py', content: pastedContent }]
            : [],
        target_repo: targetRepo.trim() || null,
        module_prompt: modulePrompt.trim(),
        byok,
        output_folder_name: outputFolderName.trim() || null,
      });
      setJob(started);
      setStage('casting');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to cast extraction spell');
    } finally {
      setSubmitting(false);
    }
  };

  const allPreviewFiles = useMemo(() => {
    if (!job?.result) return [];
    return [{ path: 'README.md', content: job.result.readme_md }, ...job.result.files];
  }, [job]);

  const activeFileObj =
    allPreviewFiles.find((f) => f.path === selectedFile) ?? allPreviewFiles[0] ?? null;

  const handleCopyCode = () => {
    if (!activeFileObj) return;
    navigator.clipboard.writeText(activeFileObj.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const needsField = (field: string) =>
    activeProviderMeta ? activeProviderMeta.fields.includes(field) : field === 'api_key' || field === 'model';

  const isRunning = job?.status === 'queued' || job?.status === 'running';
  const estTotal = job?.estimated_total_seconds ?? null;
  const remainingEst =
    estTotal != null && isRunning ? Math.max(0, estTotal - liveElapsed) : job?.remaining_seconds_estimate ?? null;

  return (
    <div className="story-shell">
      {/* Interactive 3D Sanctum Sanctorum, Spider-Man & Doctor Strange World */}
      <WizardWorld3D
        stage={stage}
        progressPct={job?.progress_pct ?? 0}
        onDoorClick={handleEnterHouse}
      />

      {/* Top Navigation HUD */}
      <header className="hud-topbar">
        <div className="brand">
          <img src="/assets/strange-avatar.svg" alt="Doctor Strange Sanctum Forge" className="brand-cube-img" />
          <div>
            <h1>scrapSellerAI</h1>
            <p>177A Bleecker St · Multiverse Module Forge</p>
          </div>
        </div>

        <nav className="hud-breadcrumbs" aria-label="Story stages">
          <button type="button" className={`crumb ${stage === 'exterior' ? 'active' : ''}`} onClick={() => setStage('exterior')}>
            1. Sanctum Door
          </button>
          <button type="button" className={`crumb ${stage === 'hall_request' ? 'active' : ''}`} onClick={() => setStage('hall_request')}>
            2. Request
          </button>
          <button type="button" className={`crumb ${stage === 'hall_byok' ? 'active' : ''}`} onClick={() => setStage('hall_byok')}>
            3. Relic Key
          </button>
          <button
            type="button"
            className={`crumb ${stage === 'casting' ? 'active' : ''}`}
            disabled={!job}
            onClick={() => job && setStage('casting')}
          >
            4. Runes
          </button>
          <button
            type="button"
            className={`crumb ${stage === 'complete' ? 'active' : ''}`}
            disabled={!job?.result}
            onClick={() => job?.result && setStage('complete')}
          >
            5. Artifact
          </button>
        </nav>

        <div className="pill">
          <ShieldCheck size={14} color="#22c55e" />
          BYOK stays in memory · never inscribed
        </div>
      </header>

      {/* Story Stage Overlays */}
      <main className="stage-overlay">
        {/* STAGE 1: Outside the Sanctum Sanctorum */}
        {stage === 'exterior' && (
          <div className="exterior-hud">
            <div className="comic-header" style={{ width: '100%' }}>
              <img src="/assets/spiderman-avatar.svg" alt="Spider-Man" className="comic-avatar" style={{ borderColor: '#ef4444' }} />
              <div style={{ textAlign: 'left' }}>
                <div className="comic-speaker" style={{ color: '#f87171' }}>Spider-Man (Peter)</div>
                <p className="comic-quote" style={{ fontSize: 13.5 }}>
                  &ldquo;177A Bleecker Street! Okay, Strange — sorry to drop by unannounced, I just need one clean module out of a giant codebase without breaking my repo!&rdquo;
                </p>
              </div>
            </div>
            <button type="button" className="btn btn-amber" onClick={handleEnterHouse}>
              <DoorOpen size={16} /> Click 177A Doors / Knock to Enter Sanctum
            </button>
          </div>
        )}

        {/* STAGE 2: Inside Sanctum Rotunda — Doctor Strange + Spider-Man Request Popup */}
        {stage === 'hall_request' && (
          <div className="comic-stage">
            <div className="comic-bubble wizard">
              <img src="/assets/strange-avatar.svg" alt="Doctor Strange" className="comic-avatar" />
              <div>
                <div className="comic-speaker">Doctor Strange</div>
                <p className="comic-quote">
                  &ldquo;Parker… you&apos;re tracking winter slush onto the Sanctum rug. Let me guess—you want me to bend reality and isolate a single clean module? Specify the Source, optional Target reality, and what you need.&rdquo;
                </p>
              </div>
            </div>

            <div className="comic-bubble human">
              <div className="comic-header">
                <img src="/assets/spiderman-avatar.svg" alt="Spider-Man" className="comic-avatar" />
                <div>
                  <div className="comic-speaker">Spider-Man (Your Spec)</div>
                  <p className="comic-quote" style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                    &ldquo;Wait—don&apos;t change the whole spell mid-cast this time! Here&apos;s what I want extracted:&rdquo;
                  </p>
                </div>
              </div>

              <div className="tabs">
                {(['github', 'local', 'pasted'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`tab-btn ${sourceType === t ? 'active' : ''}`}
                    onClick={() => setSourceType(t)}
                  >
                    {t === 'github' ? 'GitHub URL' : t === 'local' ? 'Local Path' : 'Paste Code'}
                  </button>
                ))}
              </div>

              {sourceType !== 'pasted' ? (
                <div className="field">
                  <label>
                    <span>{sourceType === 'github' ? 'Source GitHub Repository' : 'Source Local Directory'}</span>
                  </label>
                  <input
                    className="input"
                    value={sourceLocation}
                    onChange={(e) => setSourceLocation(e.target.value)}
                    placeholder={
                      sourceType === 'github'
                        ? 'https://github.com/owner/source-repo'
                        : 'C:\\path\\to\\source-project'
                    }
                  />
                </div>
              ) : (
                <div className="field">
                  <input
                    className="input"
                    value={pastedPath}
                    onChange={(e) => setPastedPath(e.target.value)}
                    placeholder="app/services/ocr.py"
                  />
                  <textarea
                    className="textarea"
                    value={pastedContent}
                    onChange={(e) => setPastedContent(e.target.value)}
                    placeholder="Paste source file content here..."
                  />
                </div>
              )}

              <div className="grid-2">
                <div className="field">
                  <label>
                    <span>Target Repository (Optional)</span>
                    <span>Tailors fit</span>
                  </label>
                  <input
                    className="input"
                    value={targetRepo}
                    onChange={(e) => setTargetRepo(e.target.value)}
                    placeholder="https://github.com/owner/target-app"
                  />
                </div>
                <div className="field">
                  <label>
                    <span>Output Folder Name (Optional)</span>
                  </label>
                  <input
                    className="input"
                    value={outputFolderName}
                    onChange={(e) => setOutputFolderName(e.target.value)}
                    placeholder="auto-generated"
                  />
                </div>
              </div>

              <div className="field">
                <label>What module should Strange extract from this project?</label>
                <textarea
                  className="textarea"
                  value={modulePrompt}
                  onChange={(e) => setModulePrompt(e.target.value)}
                  placeholder="e.g., I want the OCR module of this project along with its PDF and image helpers."
                />
                <div className="chips">
                  {PRESET_PROMPTS.map((p) => (
                    <button key={p} type="button" className="chip" onClick={() => setModulePrompt(p)}>
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {error && <div className="alert-error">{error}</div>}

              <div className="btn-row">
                <button type="button" className="btn" onClick={() => setStage('exterior')}>
                  <ArrowLeft size={14} /> Step Outside
                </button>
                <button type="button" className="btn btn-primary" onClick={handleProceedToByok}>
                  Next: Hand Over LLM Key <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STAGE 3: Doctor Strange asks for BYOK */}
        {stage === 'hall_byok' && (
          <div className="comic-stage">
            <div className="comic-bubble wizard">
              <img src="/assets/strange-avatar.svg" alt="Doctor Strange" className="comic-avatar" />
              <div>
                <div className="comic-speaker">Doctor Strange</div>
                <p className="comic-quote">
                  &ldquo;Fine—as you wish. Bending code across branches drains cosmic energy, so bring your own LLM relic key. Don&apos;t worry, I won&apos;t write it down in the Book of Vishanti.&rdquo;
                </p>
              </div>
            </div>

            <div className="comic-bubble human">
              <div className="comic-header">
                <img src="/assets/spiderman-avatar.svg" alt="Spider-Man" className="comic-avatar" />
                <div>
                  <div className="comic-speaker">Spider-Man · BYOK LLM Config</div>
                  <p className="comic-quote" style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                    &ldquo;Got it, sir! Choose your model &amp; paste your key—kept strictly in memory:&rdquo;
                  </p>
                </div>
              </div>

              <div className="grid-2">
                <div className="field">
                  <label>Provider</label>
                  <select
                    className="select"
                    value={byok.provider}
                    onChange={(e) => handleProviderChange(e.target.value as BYOKConfig['provider'])}
                  >
                    {(providers.length ? providers : [{ id: 'openai', label: 'OpenAI' } as ProviderMeta]).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Model / Deployment</label>
                  <input
                    className="input"
                    value={byok.model}
                    onChange={(e) => setByok({ ...byok, model: e.target.value })}
                    placeholder="gpt-4o-mini"
                  />
                </div>
              </div>

              {needsField('api_key') && (
                <div className="field">
                  <label>API Key</label>
                  <input
                    type="password"
                    className="input"
                    value={byok.api_key}
                    onChange={(e) => setByok({ ...byok, api_key: e.target.value })}
                    placeholder="sk-..."
                  />
                </div>
              )}

              {needsField('endpoint') && (
                <div className="grid-2">
                  <div className="field">
                    <label>Azure Endpoint</label>
                    <input
                      className="input"
                      value={byok.endpoint}
                      onChange={(e) => setByok({ ...byok, endpoint: e.target.value })}
                      placeholder="https://my-resource.openai.azure.com"
                    />
                  </div>
                  <div className="field">
                    <label>API Version</label>
                    <input
                      className="input"
                      value={byok.api_version}
                      onChange={(e) => setByok({ ...byok, api_version: e.target.value })}
                    />
                  </div>
                </div>
              )}

              {needsField('base_url') && (
                <div className="field">
                  <label>Base URL (Optional)</label>
                  <input
                    className="input"
                    value={byok.base_url}
                    onChange={(e) => setByok({ ...byok, base_url: e.target.value })}
                    placeholder={byok.provider === 'ollama' ? 'http://localhost:11434/v1' : 'Default provider URL'}
                  />
                </div>
              )}

              {needsField('aws_access_key_id') && (
                <div className="grid-2">
                  <div className="field">
                    <label>AWS Access Key ID</label>
                    <input
                      type="password"
                      className="input"
                      value={byok.aws_access_key_id}
                      onChange={(e) => setByok({ ...byok, aws_access_key_id: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>AWS Secret Key</label>
                    <input
                      type="password"
                      className="input"
                      value={byok.aws_secret_access_key}
                      onChange={(e) => setByok({ ...byok, aws_secret_access_key: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>AWS Region</label>
                    <input
                      className="input"
                      value={byok.aws_region}
                      onChange={(e) => setByok({ ...byok, aws_region: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Session Token (Optional)</label>
                    <input
                      type="password"
                      className="input"
                      value={byok.aws_session_token}
                      onChange={(e) => setByok({ ...byok, aws_session_token: e.target.value })}
                    />
                  </div>
                </div>
              )}

              {error && <div className="alert-error">{error}</div>}

              <div className="btn-row">
                <button type="button" className="btn" onClick={() => setStage('hall_request')}>
                  <ArrowLeft size={14} /> Edit Request
                </button>
                <button type="button" className="btn btn-amber" onClick={handleCastSpell} disabled={submitting}>
                  {submitting ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
                  Cast Eldritch Spell &amp; Extract
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STAGE 4: Clean, concise live progress bar + Step-1 ETA (no comic framing to save tokens) */}
        {stage === 'casting' && job && (
          <div className="orb-progress-panel" aria-live="polite">
            <div className="progress-meta">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
                {isRunning && <Loader2 size={15} color="#38bdf8" className="spin" />}
                {job.current_stage}
              </span>
              <span style={{ color: 'var(--accent)', fontWeight: 700 }}>{job.progress_pct}%</span>
            </div>

            <div className="progress-track">
              <div
                className={`progress-fill ${
                  job.status === 'completed'
                    ? 'done'
                    : job.status === 'failed'
                      ? 'error'
                      : 'active'
                }`}
                style={{ width: `${Math.max(4, job.progress_pct)}%` }}
              />
            </div>

            <div className="progress-meta" style={{ color: 'var(--muted)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Clock size={12} />
                {estTotal != null ? `Est. total: ~${estTotal}s` : 'Calculating estimated time...'}
              </span>
              <span>
                {isRunning
                  ? `Elapsed: ${liveElapsed}s${remainingEst != null ? ` · ~${remainingEst}s remaining` : ''}`
                  : `Elapsed: ${job.elapsed_seconds.toFixed(1)}s`}
              </span>
            </div>

            <div className="steps-list">
              {job.steps.map((s, idx) => (
                <div key={`${s.stage}-${idx}`} className="step-item">
                  {s.status === 'error' ? (
                    <span style={{ color: 'var(--danger)' }}>✕</span>
                  ) : (
                    <CheckCircle2 size={14} color="#22c55e" />
                  )}
                  <span style={{ color: 'var(--accent)', fontWeight: 600, minWidth: 92 }}>{s.stage}</span>
                  <span>{s.message}</span>
                </div>
              ))}
            </div>

            {job.status === 'failed' && (
              <div className="btn-row">
                <button type="button" className="btn" onClick={() => setStage('hall_byok')}>
                  <RotateCcw size={14} /> Adjust Key / Retry
                </button>
              </div>
            )}
          </div>
        )}

        {/* STAGE 5: Complete — Strange delivers forged artifact + On-the-Fly Suggestions */}
        {stage === 'complete' && job?.result && (
          <div className="gallery-reveal">
            <div className="comic-bubble wizard" style={{ maxWidth: '100%', justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <img src="/assets/strange-avatar.svg" alt="Doctor Strange" className="comic-avatar" />
                <div>
                  <div className="comic-speaker">Doctor Strange</div>
                  <p className="comic-quote">
                    &ldquo;Done, Parker. Here is your decoupled artifact: <strong>{job.result.module_name}</strong>! {job.result.summary}&rdquo;
                  </p>
                </div>
              </div>

              <div className="btn-row">
                <button type="button" className="btn" onClick={() => setStage('hall_request')}>
                  <RotateCcw size={14} /> New Spell Request
                </button>
                <a className="btn btn-success" href={getDownloadUrl(job.job_id)} download>
                  <Download size={15} /> Export / Download .zip
                </a>
              </div>
            </div>

            <div className="gallery-panel">
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                Source files used: {job.result.source_files_used.join(', ')}
                {job.result.target_adapted && ' · Adapted for your target repository'}
              </div>

              <div className="explorer">
                <div className="file-tree">
                  {allPreviewFiles.map((f) => (
                    <button
                      key={f.path}
                      type="button"
                      className={`file-item ${activeFileObj?.path === f.path ? 'active' : ''}`}
                      onClick={() => setSelectedFile(f.path)}
                    >
                      {f.path === 'README.md' ? <FileText size={14} /> : <FileCode2 size={14} />}
                      <span>{f.path}</span>
                    </button>
                  ))}
                </div>

                {activeFileObj && (
                  <div className="code-viewer">
                    <div className="code-header">
                      <span>{activeFileObj.path}</span>
                      <button type="button" className="chip" onClick={handleCopyCode}>
                        <Copy size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                        {copied ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <pre className="code-pre">{activeFileObj.content}</pre>
                  </div>
                )}
              </div>

              {job.result.suggested_modules.length > 0 && (
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7,
                      fontSize: 12,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                      color: 'var(--amber)',
                      marginBottom: 8,
                    }}
                  >
                    <Compass size={14} />
                    {job.result.suggestion_mode === 'target_fit'
                      ? 'While scanning the timeline, Strange also spotted modules fitting your target repo:'
                      : 'While scanning the timeline, Strange also spotted modules you can scrape:'}
                  </div>
                  <div className="suggestions-grid">
                    {job.result.suggested_modules.map((m) => (
                      <TiltCard3D key={m.name} maxTilt={6} className="suggestion-card-3d">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <strong style={{ fontSize: 13 }}>{m.name}</strong>
                          <button
                            type="button"
                            className="chip"
                            onClick={() => {
                              setModulePrompt(m.recommended_prompt || `Extract the ${m.name} module`);
                              setStage('hall_request');
                            }}
                          >
                            Scrape This
                          </button>
                        </div>
                        <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)' }}>{m.description}</p>
                        {m.reason && <div style={{ fontSize: 11, color: 'var(--accent)' }}>{m.reason}</div>}
                        {m.files.length > 0 && (
                          <div style={{ fontSize: 11, color: 'var(--muted)' }}>Files: {m.files.join(', ')}</div>
                        )}
                      </TiltCard3D>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
