import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const UploadPage = () => {
  const [file, setFile] = useState(null);
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async () => {
    if (!file) {
      setStatus("Please select a valid CSV or Excel file");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    if (!user && email) {
      formData.append("email", email);
    } else if (user && user.email) {
      formData.append("email", user.email);
    }

    try {
      setStatus("Analyzing dataset via LLM...");
      setLoading(true);

      const headers = {};
      if (user && user.token) {
        headers['Authorization'] = `Bearer ${user.token}`;
      }

      const response = await fetch('http://localhost:8000/api/upload', {
        method: 'POST',
        headers,
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Upload failed");
      }

      setStatus("");
      // Successfully generated, go to detail page
      // Because we returned the summary object
      if (data.summary && data.summary._id) {
        navigate(`/summary/${data.summary._id}`, { state: { summary: data.summary, file: data.file } });
      } else {
        setStatus("Success! Check your email.");
      }

    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: '800px' }}>
      <h1 className="mb-2">New Analysis</h1>
      <p className="mb-8" style={{ color: 'var(--text-secondary)' }}>Upload your spreadsheet to generate instant insights.</p>

      <div 
        className="dropzone-container mb-6"
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => document.getElementById('file-upload').click()}
      >
        <svg className="dropzone-icon" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="17 8 12 3 7 8"></polyline>
          <line x1="12" y1="3" x2="12" y2="15"></line>
        </svg>
        <div className="dropzone-text">
          {file ? file.name : 'Click or drag file to this area to upload'}
        </div>
        <div className="dropzone-subtext">
          {file ? `${(file.size / 1024).toFixed(2)} KB` : 'Support for a single or bulk upload. CSV, XLSX.'}
        </div>
        <input 
          id="file-upload" 
          type="file" 
          style={{ display: 'none' }} 
          accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
          onChange={handleFileChange}
        />
      </div>

      {!user && (
        <div className="form-group mb-6">
          <label>Email Address (Guest mode)</label>
          <input 
            type="email" 
            placeholder="Where should we send the report?" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      )}

      {status && (
        <div className="mb-4" style={{ 
          color: status.includes('LLM') ? 'var(--text-primary)' : (status.includes('valid') ? 'var(--error)' : 'var(--success)')
        }}>
          {status}
        </div>
      )}

      <button 
        className="btn-primary" 
        style={{ width: '100%', padding: '1rem', fontSize: '1rem' }}
        onClick={handleSubmit}
        disabled={loading || !file}
      >
        {loading ? 'Processing...' : 'Generate Insights'}
      </button>

    </div>
  );
};

export default UploadPage;
