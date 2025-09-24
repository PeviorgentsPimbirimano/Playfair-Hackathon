const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

export interface Play {
  id: string;
  song: string;
  score: number;
  method: 'fingerprinting' | 'humming';
  timestamp: string;
}

export interface PlayFilters {
  song?: string;
  method?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: 'timestamp' | 'score' | 'song';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface PlaysResponse {
  plays: Play[];
  total: number;
  page: number;
  totalPages: number;
}

export interface UploadPlayData {
  song: string;
  score: number;
  method: 'fingerprinting' | 'humming';
  timestamp?: string;
}

class ApiService {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE}${endpoint}`;
    
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  async getPlays(filters: PlayFilters = {}): Promise<PlaysResponse> {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined) {
        params.append(key, value.toString());
      }
    });

    const queryString = params.toString();
    const endpoint = `/api/plays${queryString ? `?${queryString}` : ''}`;

    try {
      return await this.request<PlaysResponse>(endpoint);
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  async uploadPlay(data: UploadPlayData, apiKey: string): Promise<Play> {
    try {
      return await this.request<Play>('/api/plays/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          ...data,
          timestamp: data.timestamp || new Date().toISOString(),
        }),
      });
    } catch (error) {
      console.error('Upload failed:', error);
      throw error;
    }
  }









}

export const apiService = new ApiService();