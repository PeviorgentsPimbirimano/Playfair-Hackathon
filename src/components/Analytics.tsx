import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, BarChart, Bar, ResponsiveContainer } from 'recharts';
import { TrendingUp, Award, Activity } from 'lucide-react';
import { apiService, Play } from '../services/api';
import { format, startOfDay, parseISO } from 'date-fns';

interface AnalyticsProps {
  showToast: (message: string, type: 'success' | 'error') => void;
}

const Analytics: React.FC<AnalyticsProps> = ({ showToast }) => {
  const [plays, setPlays] = useState<Play[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllPlays();
  }, []);

  const fetchAllPlays = async () => {
    setLoading(true);
    try {
      const response = await apiService.getPlays({ limit: 1000 });
      setPlays(response.plays);
    } catch (error) {
      showToast('Failed to fetch analytics data', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Process data for charts
  const processPlaysPerDay = () => {
    const dailyPlays: { [key: string]: number } = {};
    
    plays.forEach(play => {
      const date = format(startOfDay(parseISO(play.timestamp)), 'MMM dd');
      dailyPlays[date] = (dailyPlays[date] || 0) + 1;
    });

    return Object.entries(dailyPlays).map(([date, count]) => ({ date, plays: count }));
  };

  const processTopSongs = () => {
    const songCounts: { [key: string]: number } = {};
    
    plays.forEach(play => {
      songCounts[play.song] = (songCounts[play.song] || 0) + 1;
    });

    return Object.entries(songCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([song, count]) => ({ song, plays: count }));
  };

  const processMethodBreakdown = () => {
    const methodCounts: { [key: string]: number } = {};
    
    plays.forEach(play => {
      methodCounts[play.method] = (methodCounts[play.method] || 0) + 1;
    });

    return Object.entries(methodCounts).map(([method, count]) => ({
      method: method === 'fingerprinting' ? 'Fingerprinting' : 'Humming',
      count,
    }));
  };

  const dailyPlaysData = processPlaysPerDay();
  const topSongsData = processTopSongs();
  const methodBreakdownData = processMethodBreakdown();

  const COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6'];

  const totalPlays = plays.length;
  const avgScore = plays.length > 0 ? plays.reduce((sum, play) => sum + play.score, 0) / plays.length : 0;
  const topMethod = methodBreakdownData.length > 0 ? methodBreakdownData.reduce((prev, current) => prev.count > current.count ? prev : current).method : 'N/A';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <h2 className="text-3xl font-bold text-white">Analytics</h2>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Plays</p>
              <p className="text-3xl font-bold text-white">{totalPlays.toLocaleString()}</p>
            </div>
            <Activity className="w-10 h-10 text-green-500" />
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Average Score</p>
              <p className="text-3xl font-bold text-white">{avgScore.toFixed(1)}%</p>
            </div>
            <TrendingUp className="w-10 h-10 text-blue-500" />
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Top Method</p>
              <p className="text-3xl font-bold text-white">{topMethod}</p>
            </div>
            <Award className="w-10 h-10 text-yellow-500" />
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Plays Over Time */}
        <div className="bg-gray-800 rounded-lg p-6">
          <h3 className="text-xl font-semibold text-white mb-4">Plays Over Time</h3>
          {dailyPlaysData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={dailyPlaysData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="date" stroke="#9CA3AF" />
                <YAxis stroke="#9CA3AF" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1F2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#FFFFFF'
                  }} 
                />
                <Line 
                  type="monotone" 
                  dataKey="plays" 
                  stroke="#10B981" 
                  strokeWidth={2}
                  dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-300 flex items-center justify-center text-gray-400">
              No data available
            </div>
          )}
        </div>

        {/* Method Breakdown */}
        <div className="bg-gray-800 rounded-lg p-6">
          <h3 className="text-xl font-semibold text-white mb-4">Recognition Method Breakdown</h3>
          {methodBreakdownData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={methodBreakdownData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ method, count, percent }) => `${method}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {methodBreakdownData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1F2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#FFFFFF'
                  }} 
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-300 flex items-center justify-center text-gray-400">
              No data available
            </div>
          )}
        </div>
      </div>

      {/* Top Songs */}
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold text-white mb-4">Top 5 Most Played Songs</h3>
        {topSongsData.length > 0 ? (
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={topSongsData} layout="horizontal">
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis type="number" stroke="#9CA3AF" />
              <YAxis dataKey="song" type="category" stroke="#9CA3AF" width={150} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1F2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#FFFFFF'
                }} 
              />
              <Bar dataKey="plays" fill="#10B981" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-96 flex items-center justify-center text-gray-400">
            No data available
          </div>
        )}
      </div>

      {/* Leaderboard */}
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold text-white mb-4">Song Leaderboard</h3>
        <div className="space-y-4">
          {topSongsData.slice(0, 10).map((song, index) => (
            <div key={song.song} className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
              <div className="flex items-center space-x-4">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  index === 0 ? 'bg-yellow-500 text-black' :
                  index === 1 ? 'bg-gray-400 text-black' :
                  index === 2 ? 'bg-yellow-600 text-black' :
                  'bg-gray-600 text-white'
                }`}>
                  {index + 1}
                </div>
                <span className="text-white font-medium">{song.song}</span>
              </div>
              <div className="text-green-400 font-semibold">{song.plays} plays</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Analytics;