import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  Cpu,
  Download,
  FileCode2,
  FileText,
  FolderGit2,
  KeyRound,
  Layers,
  Loader2,
  ShieldCheck,
  Sparkles,
  Target,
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
import { ForgeScene3D } from './components/ForgeScene3D';
import { TiltCard3D } from './components/TiltCard3D';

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
  const [providers, setProviders] = useState<ProviderMeta[]>([]);
  const [sourceType, setSourceType] = useState<'github' | 'local' | 'pasted'>('github');
  const [sourceLocation, setSourceLocation] = useState('');
  const [pastedPath, setPastedPath] = useState('app/ocr_service.py');
  const [pastedContent, setPastedContent] = useState('');
  const [targetRepo, setTargetRepo] = useState('');
  const [modulePrompt, setModulePrompt] = useState('');
  const [outputFolderName, setOutputFolderName] = useState('');
  const [byok, setByok] = useState<BYOKConfig>(INITIAL_BYOK);
  const [heroVisualMode, setHeroVisualMode] = useState<'webgl' | 'nano'>('webgl');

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

  // Poll running jobs every 600ms for live progress bar & ETA updates
  useEffect(() => {
    if (!job || (job.status !== 'queued' && job.status !== 'running')) return;
    const poll = setInterval(async () => {
      try {
        const updated = await fetchJobStatus(job.job_id);
        setJob(updated);
        setLiveElapsed(Math.round(updated.elapsed_seconds));
        if (updated.status === 'completed' && updated.result) {
          setSelectedFile('README.md');
        }
      } catch {
        // transient poll retry
      }
    }, 600);
    return () => clearInterval(poll);
  }, [job]);

  // Smooth 1s elapsed counter while running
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

  const handleExtract = async () => {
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start extraction');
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
  const hasSource = sourceType === 'pasted' ? Boolean(pastedContent.trim()) : Boolean(sourceLocation.trim());
  const hasTarget = Boolean(targetRepo.trim());
  const estTotal = job?.estimated_total_seconds ?? null;
  const remainingEst =
    estTotal != null && isRunning ? Math.max(0, estTotal - liveElapsed) : job?.remaining_seconds_estimate ?? null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <img src="/assets/module-core.png" alt="scrapSellerAI 3D Core" className="brand-cube-img" />
          <div>
            <h1>scrapSellerAI</h1>
            <p>3D Spatial Code Extraction &amp; Target-Adaptation Studio</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {hasTarget && (
            <div className="pill" style={{ borderColor: 'rgba(245, 158, 11, 0.45)', color: '#fcd34d' }}>
              <Target size={13} /> Target Adaptation Active
            </div>
          )}
          <div className="pill">
            <ShieldCheck size={14} color="#22c55e" />
            BYOK in-memory only · never persisted
          </div>
        </div>
      </header>

      {/* Top Interactive 3D Forge Stage */}
      <section className="hero-stage">
        <div className="hero-frame">
          <div className="hero-copy">
            <span className="hero-kicker">
              <Layers size={12} /> Modular Code Forge
            </span>
            <div>
              <h2>Turn any repository into clean, plug-and-play modules.</h2>
              <p style={{ marginTop: 6 }}>
                Point to a source repo, optionally attach your target repo, and describe the module you need. The agent traces dependencies, estimates time on step 1, customizes integration, and spots other reusable modules on the fly.
              </p>
            </div>
            <div className="pipeline-rail">
              <span className={`rail-node ${hasSource ? 'lit' : ''}`}>
                <FolderGit2 size={13} color="#38bdf8" /> 1. Source Repo
              </span>
              <span className={`rail-node ${hasTarget ? 'lit' : ''}`}>
                <Target size={13} color="#f59e0b" /> 2. Target {hasTarget ? '(Linked)' : '(Optional)'}
              </span>
              <span className={`rail-node ${byok.api_key || byok.aws_access_key_id || byok.provider === 'ollama' ? 'lit' : ''}`}>
                <Cpu size={13} color="#818cf8" /> 3. BYOK Core
              </span>
              <span className={`rail-node ${job?.status === 'completed' ? 'lit' : ''}`}>
                <CheckCircle2 size={13} color="#22c55e" /> 4. Isolated Module
              </span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-mode-toggle">
              <button
                type="button"
                className={`hero-mode-btn ${heroVisualMode === 'webgl' ? 'active' : ''}`}
                onClick={() => setHeroVisualMode('webgl')}
              >
                3D Live Reactor
              </button>
              <button
                type="button"
                className={`hero-mode-btn ${heroVisualMode === 'nano' ? 'active' : ''}`}
                onClick={() => setHeroVisualMode('nano')}
              >
                Nano 3D Concept
              </button>
            </div>

            {heroVisualMode === 'webgl' ? (
              <ForgeScene3D
                status={job?.status ?? 'idle'}
                progressPct={job?.progress_pct ?? 0}
                hasSource={hasSource}
                hasTarget={hasTarget}
                outputFileCount={job?.result?.files.length ?? 0}
              />
            ) : (
              <img src="/assets/hero-forge.png" alt="Nano Banana 3D Isometric Forge" className="nano-hero-img" />
            )}

            <div className="forge-legend">
              <span>Source Sphere</span>
              <span>Drag to Orbit 3D</span>
              <span>Extracted Module</span>
            </div>
          </div>
        </div>
      </section>

      <main className="workspace">
        {/* LEFT: Extraction Console */}
        <section className="panel">
          <div>
            <h2 className="section-title">1. Source Code</h2>
            <div className="tabs" style={{ marginBottom: 10 }}>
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
                  <span>{sourceType === 'github' ? 'Source GitHub Repository' : 'Local Directory Path'}</span>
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
              <div className="field" style={{ gap: 8 }}>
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
          </div>

          <div className="field">
            <label>
              <span>2. Target Repository (Optional)</span>
              <span>Customizes module + README</span>
            </label>
            <input
              className="input"
              value={targetRepo}
              onChange={(e) => setTargetRepo(e.target.value)}
              placeholder="https://github.com/owner/target-app (or local path)"
            />
          </div>

          <div className="field">
            <label>
              <span>3. Module Specification (Natural Language)</span>
            </label>
            <textarea
              className="textarea"
              value={modulePrompt}
              onChange={(e) => setModulePrompt(e.target.value)}
              placeholder="e.g., I want the OCR module of this project along with PDF/image handling."
            />
            <div className="chips">
              {PRESET_PROMPTS.map((p) => (
                <button key={p} type="button" className="chip" onClick={() => setModulePrompt(p)}>
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>
              <span>Output Folder Name (Optional)</span>
            </label>
            <input
              className="input"
              value={outputFolderName}
              onChange={(e) => setOutputFolderName(e.target.value)}
              placeholder="auto-generated (e.g. extracted-ocr-module)"
            />
          </div>

          <div>
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <KeyRound size={13} /> 4. Bring Your Own Key (BYOK)
            </h2>
            <div className="grid-2" style={{ marginBottom: 8 }}>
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
              <div className="field" style={{ marginBottom: 8 }}>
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
              <div className="grid-2" style={{ marginBottom: 8 }}>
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
              <div className="field" style={{ marginBottom: 8 }}>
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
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
                </div>
                <div className="grid-2">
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
              </div>
            )}
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <div className="btn-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleExtract}
              disabled={submitting || isRunning || !modulePrompt.trim()}
            >
              {submitting || isRunning ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
              {isRunning ? 'Forging Module...' : 'Extract Module'}
            </button>
          </div>
        </section>

        {/* RIGHT: Live 3D Output Explorer + Progress + On-the-Fly Suggestions */}
        <section className="panel">
          {!job && (
            <div className="idle-3d-showcase">
              <img src="/assets/module-core.png" alt="3D Module Core" className="idle-cube-float" />
              <h3 style={{ margin: 0, fontSize: 18 }}>Awaiting Extraction Blueprint</h3>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)', lineHeight: 1.6 }}>
                Watch the 3D Forge above react live as the agent scans your source repository, calculates step-1 time estimates, synthesizes an isolated module + tailored README, and recommends other modules on the fly.
              </p>
            </div>
          )}

          {job && (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div>
                  <h2 className="section-title" style={{ marginBottom: 2 }}>
                    Forge Run · {job.job_id}
                  </h2>
                  <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                    Status: <strong style={{ color: 'var(--text)' }}>{job.status}</strong>
                    {job.result?.target_adapted && ' · Adapted for target repository'}
                  </div>
                </div>

                {job.download_ready && job.result && (
                  <div className="btn-row">
                    <a className="btn btn-success" href={getDownloadUrl(job.job_id)} download>
                      <Download size={14} /> Download .zip
                    </a>
                  </div>
                )}
              </div>

              <div className="progress-card" aria-live="polite">
                <div className="progress-meta">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                    {isRunning && <Loader2 size={14} color="#38bdf8" className="spin" />}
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
                    {estTotal != null ? `Est. total: ~${estTotal}s` : 'Estimating duration...'}
                  </span>
                  <span>
                    {isRunning
                      ? `Elapsed: ${liveElapsed}s${remainingEst != null ? ` · ~${remainingEst}s remaining` : ''}`
                      : `Elapsed: ${job.elapsed_seconds.toFixed(1)}s`}
                  </span>
                </div>
              </div>

              <div className="steps-list">
                {job.steps.map((s, idx) => (
                  <div key={`${s.stage}-${idx}`} className="step-item">
                    {s.status === 'error' ? (
                      <span style={{ color: 'var(--danger)' }}>✕</span>
                    ) : (
                      <CheckCircle2 size={15} color="#22c55e" />
                    )}
                    <span style={{ color: 'var(--accent)', fontWeight: 600, minWidth: 96 }}>{s.stage}</span>
                    <span>{s.message}</span>
                  </div>
                ))}
              </div>

              {job.result && (
                <>
                  <TiltCard3D maxTilt={3}>
                    <div className="alert" style={{ borderColor: 'var(--border-glow)' }}>
                      <strong>{job.result.module_name}</strong> — {job.result.summary}
                      <div style={{ marginTop: 6, color: 'var(--muted)' }}>
                        Source files traced: {job.result.source_files_used.join(', ')}
                      </div>
                    </div>
                  </TiltCard3D>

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
                      <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Compass size={13} />
                        {job.result.suggestion_mode === 'target_fit'
                          ? 'Recommended Modules for Your Target Repo'
                          : 'You Can Also Scrape These Modules'}
                      </h2>
                      <div className="suggestions-grid">
                        {job.result.suggested_modules.map((m) => (
                          <TiltCard3D key={m.name} maxTilt={6} className="suggestion-card-3d">
                            <div className="suggestion-head">
                              <img src="/assets/module-core.png" alt="" className="suggestion-thumb" />
                              <strong style={{ fontSize: 13, flex: 1 }}>{m.name}</strong>
                              <button
                                type="button"
                                className="chip"
                                onClick={() => setModulePrompt(m.recommended_prompt || `Extract the ${m.name} module`)}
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
                </>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
