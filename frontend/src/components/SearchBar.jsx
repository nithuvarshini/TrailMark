import { useState, useEffect } from 'react';

export default function SearchBar({ value, onSearch, placeholder }) {
  const [text, setText] = useState(value || '');

  useEffect(() => {
    setText(value || '');
  }, [value]);

  function handleSubmit(e) {
    e.preventDefault();
    onSearch(text);
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-8" style={{ marginBottom: 16 }}>
      <input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder || 'Search...'}
        aria-label="Search"
      />
      <button type="submit" className="btn btn-secondary">
        Search
      </button>
    </form>
  );
}
