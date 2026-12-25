export type ProviderId =
  | 'openai'
  | 'azure_openai'
  | 'anthropic'
  | 'gemini'
  | 'groq'
  | 'bedrock'
  | 'ollama';

export interface ProviderMeta {
  id: ProviderId;
  label: string;
  default_model: string;
  fields: string[];
}

export interface BYOKConfig {
  provider: ProviderId;
  api_key: string;
  model: string;
  base_url: string;
  endpoint: string;
  api_version: string;
  aws_region: string;
  aws_access_key_id: string;
  aws_secret_access_key: string;
  aws_session_token: string;
}

export interface ExtractionRequestPayload {
  source_type: 'github' | 'local' | 'pasted';
  source_location: string;
  pasted_files: Array<{ path: string; content: string }>;
  target_repo: string | null;
  module_prompt: string;
  byok: BYOKConfig;
  output_folder_name?: string | null;
}

export interface JobStep {
  stage: string;
  message: string;
  status: 'pending' | 'running' | 'done' | 'error';
}

export interface GeneratedFile {
  path: string;
  content: string;
}

export interface SuggestedModule {
  name: string;
  description: string;
  files: string[];
  reason: string;
  recommended_prompt: string;
}

export interface ExtractionResult {
  module_name: string;
  summary: string;
  source_files_used: string[];
  target_adapted: boolean;
  integration_notes: string[];
  readme_md: string;
  files: GeneratedFile[];
  keywords: string[];
  stack: string[];
  suggestion_mode: 'target_fit' | 'source_discover';
  suggested_modules: SuggestedModule[];
}

export interface JobStatus {
  job_id: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  progress_pct: number;
  current_stage: string;
  estimated_total_seconds?: number | null;
  elapsed_seconds: number;
  remaining_seconds_estimate?: number | null;
  steps: JobStep[];
  error?: string | null;
  result?: ExtractionResult | null;
  download_ready: boolean;
}

const API_BASE = import.meta.env.VITE_API_BASE ?? '/api';

export async function fetchProviders(): Promise<ProviderMeta[]> {
  const res = await fetch(`${API_BASE}/providers`);
  if (!res.ok) throw new Error('Failed to load providers');
  const data = await res.json();
  return data.providers;
}

export async function startExtractionJob(payload: ExtractionRequestPayload): Promise<JobStatus> {
  const res = await fetch(`${API_BASE}/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || 'Failed to start extraction');
  }
  return data;
}

export async function fetchJobStatus(jobId: string): Promise<JobStatus> {
  const res = await fetch(`${API_BASE}/jobs/${jobId}`);
  if (!res.ok) throw new Error('Failed to fetch job status');
  return res.json();
}

export function getDownloadUrl(jobId: string): string {
  return `${API_BASE}/jobs/${jobId}/download`;
}
