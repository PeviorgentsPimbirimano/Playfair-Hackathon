import React, { useState, useEffect } from 'react';
import { Search, Filter, RefreshCw, ChevronLeft, ChevronRight, Music2 } from 'lucide-react';
import { apiService, Play, PlayFilters } from '../services/api';
import { format } from 'date-fns';

interface DashboardProps {
  showToast: (message: string, type: 'success' | 'error') => void;
}

const Dashboard: React.FC<DashboardProps> = ({ showToast }) => {
  const [plays, setPlays] = useState<Play[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PlayFilters>({
    page: 1,
    limit: 10,
    sortBy: 'timestamp',
    sortOrder: 'desc'
  });
  const [totalPages, setTotalPages] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [methodFilter, setMethodFilter] = useState('');

  useEffect(() => {
    fetchPlays();
  }, [filters]);

  const fetchPlays = async () => {
    setLoading(true);
    try {
      const response = await apiService.getPlays(filters);
      setPlays(response.plays);
      setTotalPages(response.totalPages);
    } catch (error) {
      showToast('Failed to fetch plays', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setFilters(prev => ({
      ...prev,
      song: searchTerm || undefined,
      method: methodFilter || undefined,
      page: 1
    }));
  };

  const handleSort = (field: 'timestamp' | 'score' | 'song') => {
    setFilters(prev => ({
      ...prev,
      sortBy: field,
      sortOrder: prev.sortBy === field && prev.sortOrder === 'desc' ? 'asc' : 'desc',
      page: 1
    }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  const formatTimestamp = (timestamp: string) => {
    return format(new Date(timestamp), 'MMM dd, yyyy HH:mm');
  };

  const getMethodBadgeColor = (method: string) => {
    return method === 'fingerprinting' ? 'bg-green-500' : 'bg-blue-500';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-3xl font-bold text-white">Dashboard</h2>
        <button
          onClick={fetchPlays}
          disabled={loading}
          className="flex items-center space-x-2 px-4 py-2 bg-green-500 text-black rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Search and Filters */}
      <div className="bg-gray-800 rounded-lg p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search songs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-green-500"
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>

          {/* Method Filter */}
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-500"
          >
            <option value="">All Methods</option>
            <option value="fingerprinting">Fingerprinting</option>
            <option value="humming">Humming</option>
          </select>

          {/* Search Button */}
          <button
            onClick={handleSearch}
            className="px-6 py-2 bg-green-500 text-black rounded-lg hover:bg-green-600 transition-colors"
          >
            Search
          </button>

          {/* Filter Toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
          >
            <Filter className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Plays Table */}
      <div className="bg-gray-800 rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
            <p className="text-gray-400">Loading plays...</p>
          </div>
        ) : plays.length === 0 ? (
          <div className="p-8 text-center">
            <Music2 className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">No plays found</p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-700">
                  <tr>
                    <th
                      className="px-6 py-3 text-left cursor-pointer hover:bg-gray-600 transition-colors"
                      onClick={() => handleSort('song')}
                    >
                      <span className="text-xs font-medium text-gray-300 uppercase tracking-wider">
                        Song {filters.sortBy === 'song' && (filters.sortOrder === 'desc' ? '↓' : '↑')}
                      </span>
                    </th>
                    <th
                      className="px-6 py-3 text-left cursor-pointer hover:bg-gray-600 transition-colors"
                      onClick={() => handleSort('score')}
                    >
                      <span className="text-xs font-medium text-gray-300 uppercase tracking-wider">
                        Score {filters.sortBy === 'score' && (filters.sortOrder === 'desc' ? '↓' : '↑')}
                      </span>
                    </th>
                    <th className="px-6 py-3 text-left">
                      <span className="text-xs font-medium text-gray-300 uppercase tracking-wider">Method</span>
                    </th>
                    <th
                      className="px-6 py-3 text-left cursor-pointer hover:bg-gray-600 transition-colors"
                      onClick={() => handleSort('timestamp')}
                    >
                      <span className="text-xs font-medium text-gray-300 uppercase tracking-wider">
                        Timestamp {filters.sortBy === 'timestamp' && (filters.sortOrder === 'desc' ? '↓' : '↑')}
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {plays.map((play) => (
                    <tr key={play.id} className="hover:bg-gray-700 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-white">{play.song}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-green-400">{play.score.toFixed(1)}%</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full text-white ${getMethodBadgeColor(play.method)}`}>
                          {play.method}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {formatTimestamp(play.timestamp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-4 p-4">
              {plays.map((play) => (
                <div key={play.id} className="bg-gray-700 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg font-medium text-white">{play.song}</h3>
                    <span className="text-green-400 font-semibold">{play.score.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full text-white ${getMethodBadgeColor(play.method)}`}>
                      {play.method}
                    </span>
                    <span className="text-sm text-gray-300">{formatTimestamp(play.timestamp)}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-gray-700 px-6 py-3 flex items-center justify-between">
            <div className="text-sm text-gray-300">
              Page {filters.page} of {totalPages}
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => handlePageChange(filters.page! - 1)}
                disabled={filters.page === 1}
                className="p-2 rounded-lg bg-gray-600 text-white hover:bg-gray-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => handlePageChange(filters.page! + 1)}
                disabled={filters.page === totalPages}
                className="p-2 rounded-lg bg-gray-600 text-white hover:bg-gray-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;