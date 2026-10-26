import { useState } from 'react';

function SearchBar({ onSearch }) {
  const [search, setSearch] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    onSearch(search.trim());
  };

  const handleClear = () => {
    setSearch('');
    onSearch('');
  };

  return (
    <form
      onSubmit={handleSearch}
      className="mx-auto flex w-full max-w-2xl items-center gap-2 rounded-full border border-pink-100 bg-white p-2 shadow-sm focus-within:border-[#D97991]"
    >
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search baby essentials..."
        aria-label="Search baby essentials"
        className="min-w-0 flex-1 bg-transparent px-4 py-2 text-sm text-[#65545D] outline-none placeholder:text-[#B5A3AC]"
      />

      {search && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="rounded-full px-2 py-1 text-lg text-[#B5A3AC] transition hover:text-[#D97991]"
        >
          ×
        </button>
      )}

      <button
        type="submit"
        className="rounded-full bg-[#D97991] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#C76580]"
      >
        Search
      </button>
    </form>
  );
}

export default SearchBar;