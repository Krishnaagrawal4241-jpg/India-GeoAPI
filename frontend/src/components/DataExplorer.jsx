import React, { useState, useEffect } from 'react';
import { Search, Database, ChevronRight, Loader2 } from 'lucide-react';

const DataExplorer = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Debounce the search input
  useEffect(() => {
    if (query.length < 3) {
      setResults([]);
      setError('');
      return;
    }
    
    const timeoutId = setTimeout(() => {
      searchVillages();
    }, 400); // 400ms delay for debouncing
    
    return () => clearTimeout(timeoutId);
  }, [query]);

  const searchVillages = async () => {
    if (!query || query.length < 3) return;
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`http://localhost:3000/api/geo/villages/search?q=${encodeURIComponent(query)}`);
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch');
      }
      
      setResults(data);
    } catch (err) {
      setError(err.message);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="explorer-container">
      <header className="header">
        <div>
          <h1>Data Explorer</h1>
          <p style={{ color: 'var(--text-main)', marginTop: '0.5rem' }}>
            Query the hierarchy of the synchronized live Neon Database.
          </p>
        </div>
      </header>

      <div className="search-section">
        <div className="search-box">
          <Search size={20} className="search-icon" />
          <input
            type="text"
            placeholder="Search for a village by name (e.g. Manibeli)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="search-input"
          />
          {loading && <Loader2 size={18} className="spinner search-spinner" />}
        </div>
        {error && <p className="error-text">{error}</p>}
      </div>

      <div className="results-section">
        {results.length > 0 && (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>MDDS PLCN</th>
                  <th>Village Name</th>
                  <th>Hierarchical Path (Village ▸ Sub-District ▸ District ▸ State)</th>
                </tr>
              </thead>
              <tbody>
                {results.map((item) => (
                  <tr key={item.id}>
                    <td><code>{item.code}</code></td>
                    <td style={{ fontWeight: 600, color: 'var(--text-light)' }}>{item.name}</td>
                    <td className="hierarchy-cell">
                      {item.hierarchy.split(', ').reverse().join(' ▸ ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        
        {results.length === 0 && query.length >= 3 && !loading && (
          <div className="empty-state">
            <Database size={48} opacity={0.2} />
            <p>No villages found for "{query}".</p>
            <span>Note that the search requires 3+ characters.</span>
          </div>
        )}
        
        {query.length < 3 && results.length === 0 && (
          <div className="empty-state">
            <Database size={48} opacity={0.2} />
            <p>Type at least 3 letters to begin searching.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DataExplorer;
