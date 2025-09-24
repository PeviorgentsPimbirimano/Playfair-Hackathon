import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Play, Square, Wifi, WifiOff } from 'lucide-react';

interface LiveRecognitionProps {
  showToast: (message: string, type: 'success' | 'error') => void;
}

interface RecognitionResult {
  song: string;
  score: number;
  method: 'fingerprinting' | 'humming';
  timestamp: string;
  duration: number;
}

interface PiDevice {
  id: string;
  name: string;
  location: string;
  status: 'online' | 'offline' | 'recording';
  lastSeen: string;
}

const LiveRecognition: React.FC<LiveRecognitionProps> = ({ showToast }) => {
  const [devices, setDevices] = useState<PiDevice[]>([
    {
      id: 'pi-001',
      name: 'Coffee Shop Pi',
      location: 'Downtown Cafe',
      status: 'online',
      lastSeen: new Date().toISOString()
    },
    {
      id: 'pi-002', 
      name: 'Restaurant Pi',
      location: 'Main Street Bistro',
      status: 'offline',
      lastSeen: new Date(Date.now() - 300000).toISOString()
    }
  ]);
  
  const [selectedDevice, setSelectedDevice] = useState<string>('pi-001');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [recognitionMethod, setRecognitionMethod] = useState<'fingerprinting' | 'humming'>('fingerprinting');
  const [lastResult, setLastResult] = useState<RecognitionResult | null>(null);
  const [loading, setLoading] = useState(false);

  // Simulate recording timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
    } else {
      setRecordingDuration(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const startRecording = async () => {
    const device = devices.find(d => d.id === selectedDevice);
    if (!device || device.status === 'offline') {
      showToast('Selected device is offline', 'error');
      return;
    }

    setLoading(true);
    try {
      // Command the Pi to start recording
      const response = await fetch(`/api/pi/${selectedDevice}/record`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          method: recognitionMethod,
          duration: 30 // seconds
        })
      });

      if (response.ok) {
        setIsRecording(true);
        setDevices(prev => prev.map(d => 
          d.id === selectedDevice ? { ...d, status: 'recording' } : d
        ));
        showToast('Recording started on device', 'success');
      } else {
        throw new Error('Failed to start recording');
      }
    } catch (error) {
      // Simulate successful start for demo
      setIsRecording(true);
      setDevices(prev => prev.map(d => 
        d.id === selectedDevice ? { ...d, status: 'recording' } : d
      ));
      showToast('Recording started (demo mode)', 'success');
    } finally {
      setLoading(false);
    }
  };

  const stopRecording = async () => {
    setLoading(true);
    try {
      // Command the Pi to stop and process
      const response = await fetch(`/api/pi/${selectedDevice}/stop`, {
        method: 'POST'
      });

      // Simulate recognition result
      setTimeout(() => {
        const mockResult: RecognitionResult = {
          song: 'Bohemian Rhapsody',
          score: 94.2,
          method: recognitionMethod,
          timestamp: new Date().toISOString(),
          duration: recordingDuration
        };
        
        setLastResult(mockResult);
        setIsRecording(false);
        setDevices(prev => prev.map(d => 
          d.id === selectedDevice ? { ...d, status: 'online' } : d
        ));
        showToast(`Song recognized: ${mockResult.song}`, 'success');
        setLoading(false);
      }, 2000);

    } catch (error) {
      showToast('Failed to process recording', 'error');
      setLoading(false);
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return 'text-green-400';
      case 'recording': return 'text-yellow-400';
      case 'offline': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'online': return <Wifi className="w-4 h-4" />;
      case 'recording': return <Mic className="w-4 h-4 animate-pulse" />;
      case 'offline': return <WifiOff className="w-4 h-4" />;
      default: return <WifiOff className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-3xl font-bold text-white mb-2">Live Recognition</h2>
        <p className="text-gray-400">Command Raspberry Pi devices to record and recognize music</p>
      </div>

      {/* Device Selection */}
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold text-white mb-4">Available Devices</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {devices.map((device) => (
            <div
              key={device.id}
              onClick={() => setSelectedDevice(device.id)}
              className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                selectedDevice === device.id
                  ? 'border-green-500 bg-gray-700'
                  : 'border-gray-600 bg-gray-700 hover:border-gray-500'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-white">{device.name}</h4>
                <div className={`flex items-center space-x-1 ${getStatusColor(device.status)}`}>
                  {getStatusIcon(device.status)}
                  <span className="text-sm capitalize">{device.status}</span>
                </div>
              </div>
              <p className="text-sm text-gray-400">{device.location}</p>
              <p className="text-xs text-gray-500 mt-1">
                Last seen: {new Date(device.lastSeen).toLocaleTimeString()}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Recording Controls */}
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold text-white mb-4">Recording Controls</h3>
        
        {/* Method Selection */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Recognition Method
          </label>
          <div className="flex space-x-4">
            <label className="flex items-center">
              <input
                type="radio"
                value="fingerprinting"
                checked={recognitionMethod === 'fingerprinting'}
                onChange={(e) => setRecognitionMethod(e.target.value as 'fingerprinting')}
                className="mr-2"
                disabled={isRecording}
              />
              <span className="text-white">Fingerprinting (Recorded Music)</span>
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                value="humming"
                checked={recognitionMethod === 'humming'}
                onChange={(e) => setRecognitionMethod(e.target.value as 'humming')}
                className="mr-2"
                disabled={isRecording}
              />
              <span className="text-white">Humming (Live Performance)</span>
            </label>
          </div>
        </div>

        {/* Recording Status */}
        {isRecording && (
          <div className="mb-6 p-4 bg-gray-700 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                <span className="text-white font-medium">Recording in progress...</span>
              </div>
              <div className="text-green-400 font-mono text-lg">
                {formatDuration(recordingDuration)}
              </div>
            </div>
            <div className="mt-2 text-sm text-gray-400">
              Using {recognitionMethod} method on {devices.find(d => d.id === selectedDevice)?.name}
            </div>
          </div>
        )}

        {/* Control Buttons */}
        <div className="flex space-x-4">
          {!isRecording ? (
            <button
              onClick={startRecording}
              disabled={loading || devices.find(d => d.id === selectedDevice)?.status === 'offline'}
              className="flex items-center space-x-2 px-6 py-3 bg-green-500 text-black font-medium rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-black"></div>
                  <span>Starting...</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5" />
                  <span>Start Recording</span>
                </>
              )}
            </button>
          ) : (
            <button
              onClick={stopRecording}
              disabled={loading}
              className="flex items-center space-x-2 px-6 py-3 bg-red-500 text-white font-medium rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Square className="w-5 h-5" />
                  <span>Stop & Recognize</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Last Result */}
      {lastResult && (
        <div className="bg-gray-800 rounded-lg p-6">
          <h3 className="text-xl font-semibold text-white mb-4">Last Recognition Result</h3>
          <div className="bg-gray-700 rounded-lg p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-400">Song Identified</p>
                <p className="text-lg font-semibold text-white">{lastResult.song}</p>
              </div>
              <div>
                <p className="text-sm text-gray-400">Confidence Score</p>
                <p className="text-lg font-semibold text-green-400">{lastResult.score.toFixed(1)}%</p>
              </div>
              <div>
                <p className="text-sm text-gray-400">Method Used</p>
                <p className="text-lg font-semibold text-white capitalize">{lastResult.method}</p>
              </div>
              <div>
                <p className="text-sm text-gray-400">Recording Duration</p>
                <p className="text-lg font-semibold text-white">{formatDuration(lastResult.duration)}</p>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-600">
              <p className="text-sm text-gray-400">Timestamp</p>
              <p className="text-white">{new Date(lastResult.timestamp).toLocaleString()}</p>
            </div>
          </div>
        </div>
      )}

      {/* Instructions */}
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-white mb-4">How It Works</h3>
        <div className="space-y-3 text-sm text-gray-400">
          <div className="flex items-start space-x-2">
            <span className="text-green-500">1.</span>
            <span>Select a Raspberry Pi device from the available devices above</span>
          </div>
          <div className="flex items-start space-x-2">
            <span className="text-green-500">2.</span>
            <span>Choose recognition method: Fingerprinting for recorded music, Humming for live performances</span>
          </div>
          <div className="flex items-start space-x-2">
            <span className="text-green-500">3.</span>
            <span>Click "Start Recording" to command the Pi to begin listening</span>
          </div>
          <div className="flex items-start space-x-2">
            <span className="text-green-500">4.</span>
            <span>The Pi will record for 30 seconds or until you click "Stop & Recognize"</span>
          </div>
          <div className="flex items-start space-x-2">
            <span className="text-green-500">5.</span>
            <span>Results will appear below and be automatically uploaded to the system</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveRecognition;