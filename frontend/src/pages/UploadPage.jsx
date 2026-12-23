import React, { useRef, useState } from 'react';
import { CheckCircle2, FileArchive, Play, ShieldCheck, UploadCloud } from 'lucide-react';
import { api } from '../services/api';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

export default function UploadPage({ onProjectUploaded, onNavigate }) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [uploadedProject, setUploadedProject] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const validateAndSetFile = (selected) => {
    setError('');
    setSuccess('');
    setUploadedProject(null);
    if (!selected) return;
    if (!selected.name.toLowerCase().endsWith('.zip')) {
      setError('Invalid file type. Please select a .zip project archive.');
      return;
    }
    if (selected.size > 25 * 1024 * 1024) {
      setError('Archive exceeds the 25 MB upload limit.');
      return;
    }
    setFile(selected);
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a ZIP file first.');
      return;
    }
    if (!authorized) {
      setError('Please confirm you own or are authorized to assess this project.');
      return;
    }

    setUploading(true);
    setProgress(0);
    setError('');
    setSuccess('');

    try {
      const res = await api.uploadProject(file, authorized, setProgress);
      setUploadedProject(res.project);
      onProjectUploaded(res.project);
      setSuccess(`Uploaded "${res.project.filename}" (${res.project.file_count} files safely extracted).`);
    } catch (err) {
      setError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleScanNow = async () => {
    if (!uploadedProject) return;
    setScanning(true);
    setError('');
    try {
      await api.scanProject(uploadedProject.id);
      const list = await api.listProjects();
      const updated = list.projects.find((p) => p.id === uploadedProject.id) || uploadedProject;
      onProjectUploaded(updated);
      onNavigate('scanner');
    } catch (err) {
      setError(err.message || 'Scan failed.');
    } finally {
      setScanning(false);
    }
  };

  return (
    <div>
      <div className="topbar">
        <div>
          <h1 className="page-title">Upload Project Archive</h1>
          <p className="page-subtitle">
            Safe ZIP extraction with zip-slip protection, file limits, and zero code execution
          </p>
        </div>
      </div>

      <div className="glass-card" style={{ maxWidth: 760 }}>
        {error && <div className="alert alert-error">{error}</div>}
        {success && (
          <div className="alert alert-success">
            <CheckCircle2 size={18} />
            <span>{success}</span>
          </div>
        )}

        <div
          className={`dropzone ${dragging ? 'dragging' : ''}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            validateAndSetFile(e.dataTransfer.files?.[0]);
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".zip"
            style={{ display: 'none' }}
            onChange={(e) => validateAndSetFile(e.target.files?.[0])}
          />
          <UploadCloud size={44} color="#00E5FF" style={{ marginBottom: 12 }} />
          <div style={{ fontSize: 16, fontWeight: 700 }}>
            Drag & drop your project <span style={{ color: '#00E5FF' }}>.zip</span> archive here
          </div>
          <p style={{ color: '#94A3B8', fontSize: 13, marginTop: 6 }}>
            Or click to browse from your computer (Max 25 MB, 1,500 files)
          </p>
        </div>

        {file && (
          <div
            style={{
              marginTop: 18,
              padding: '14px 16px',
              borderRadius: 12,
              background: 'rgba(8, 13, 28, 0.65)',
              border: '1px solid rgba(0, 229, 255, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <FileArchive size={22} color="#00E5FF" />
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{file.name}</div>
                <div style={{ fontSize: 12, color: '#94A3B8' }}>{formatBytes(file.size)}</div>
              </div>
            </div>
            <span className="badge badge-low">Validated ZIP</span>
          </div>
        )}

        {uploading && (
          <div style={{ marginTop: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
              <span>Uploading & safely extracting...</span>
              <span>{progress}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        <label
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            marginTop: 18,
            fontSize: 13,
            color: '#CBD5E1',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={authorized}
            onChange={(e) => setAuthorized(e.target.checked)}
            style={{ marginTop: 3 }}
          />
          <span>
            I confirm that I own this project or have explicit authorization to perform security assessment. Uploaded code is never executed.
          </span>
        </label>

        <div style={{ display: 'flex', gap: 12, marginTop: 22, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={handleUpload} disabled={uploading || !file}>
            <ShieldCheck size={16} />
            {uploading ? 'Uploading...' : 'Upload Project'}
          </button>

          {uploadedProject && (
            <button className="btn btn-success" onClick={handleScanNow} disabled={scanning}>
              <Play size={16} />
              {scanning ? 'Running AI Agents...' : 'Scan Project Now'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
