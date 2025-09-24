import React, { useState } from 'react';
import { Upload, Key, Music, Award, Clock } from 'lucide-react';
import { apiService, UploadPlayData } from '../services/api';

interface UploadFormProps {
  showToast: (message: string, type: 'success' | 'error') => void;
}

const UploadForm: React.FC<UploadFormProps> = ({ showToast }) => {
  const [formData, setFormData] = useState<UploadPlayData & { apiKey: string }>({
    song: '',
    score: 0,
    method: 'fingerprinting',
    timestamp: '',
    apiKey: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.song || !formData.apiKey || formData.score <= 0) {
      showToast('Please fill in all required fields', 'error');
      return;
    }

    setLoading(true);
    try {
      await apiService.uploadPlay(
        {
          song: formData.song,
          score: formData.score,
          method: formData.method,
          timestamp: formData.timestamp || new Date().toISOString()
        },
        formData.apiKey
      );
      
      showToast('Play uploaded successfully!', 'success');
      
      // Reset form
      setFormData({
        song: '',
        score: 0,
        method: 'fingerprinting',
        timestamp: '',
        apiKey: formData.apiKey // Keep API key for convenience
      });
    } catch (error) {
      showToast('Failed to upload play', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: keyof typeof formData, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const formatDateTimeLocal = (date: Date) => {
    return date.toISOString().slice(0, 16);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-3xl font-bold text-white mb-2">Manual Upload</h2>
        <p className="text-gray-400">Submit a play record manually for testing or corrections</p>
      </div>

      {/* Upload Form */}
      <div className="max-w-2xl mx-auto">
        <form onSubmit={handleSubmit} className="bg-gray-800 rounded-lg p-8 space-y-6">
          {/* API Key */}
          <div>
            <label htmlFor="apiKey" className="block text-sm font-medium text-gray-300 mb-2">
              <Key className="w-4 h-4 inline mr-2" />
              API Key *
            </label>
            <input
              type="password"
              id="apiKey"
              value={formData.apiKey}
              onChange={(e) => handleChange('apiKey', e.target.value)}
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-green-500"
              placeholder="Enter your API key"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Required for authentication</p>
          </div>

          {/* Song Title */}
          <div>
            <label htmlFor="song" className="block text-sm font-medium text-gray-300 mb-2">
              <Music className="w-4 h-4 inline mr-2" />
              Song Title *
            </label>
            <input
              type="text"
              id="song"
              value={formData.song}
              onChange={(e) => handleChange('song', e.target.value)}
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-green-500"
              placeholder="e.g. Bohemian Rhapsody"
              required
            />
          </div>

          {/* Score */}
          <div>
            <label htmlFor="score" className="block text-sm font-medium text-gray-300 mb-2">
              <Award className="w-4 h-4 inline mr-2" />
              Recognition Score *
            </label>
            <div className="relative">
              <input
                type="number"
                id="score"
                min="0"
                max="100"
                step="0.1"
                value={formData.score}
                onChange={(e) => handleChange('score', parseFloat(e.target.value) || 0)}
                className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-green-500"
                placeholder="0.0"
                required
              />
              <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">%</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">Confidence score (0-100)</p>
          </div>

          {/* Recognition Method */}
          <div>
            <label htmlFor="method" className="block text-sm font-medium text-gray-300 mb-2">
              Recognition Method
            </label>
            <select
              id="method"
              value={formData.method}
              onChange={(e) => handleChange('method', e.target.value as 'fingerprinting' | 'humming')}
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-500"
            >
              <option value="fingerprinting">Fingerprinting</option>
              <option value="humming">Humming</option>
            </select>
          </div>

          {/* Timestamp */}
          <div>
            <label htmlFor="timestamp" className="block text-sm font-medium text-gray-300 mb-2">
              <Clock className="w-4 h-4 inline mr-2" />
              Timestamp
            </label>
            <input
              type="datetime-local"
              id="timestamp"
              value={formData.timestamp ? new Date(formData.timestamp).toISOString().slice(0, 16) : ''}
              onChange={(e) => handleChange('timestamp', e.target.value ? new Date(e.target.value).toISOString() : '')}
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-500"
            />
            <p className="text-xs text-gray-500 mt-1">Leave empty to use current time</p>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-green-500 text-black font-medium rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-black"></div>
                <span>Uploading...</span>
              </>
            ) : (
              <>
                <Upload className="w-5 h-5" />
                <span>Upload Play</span>
              </>
            )}
          </button>
        </form>

        {/* Info Section */}
        <div className="mt-8 bg-gray-800 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Upload Guidelines</h3>
          <div className="space-y-3 text-sm text-gray-400">
            <div className="flex items-start space-x-2">
              <span className="text-green-500">•</span>
              <span>API key is required for authentication and validation</span>
            </div>
            <div className="flex items-start space-x-2">
              <span className="text-green-500">•</span>
              <span>Recognition score should be between 0-100 representing confidence percentage</span>
            </div>
            <div className="flex items-start space-x-2">
              <span className="text-green-500">•</span>
              <span>Choose the appropriate recognition method based on how the song was identified</span>
            </div>
            <div className="flex items-start space-x-2">
              <span className="text-green-500">•</span>
              <span>Timestamp is optional - current time will be used if not specified</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadForm;