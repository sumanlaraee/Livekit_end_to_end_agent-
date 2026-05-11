const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export interface CallLogSummary {
  id: string;
  caller: string;
  agent: string;
  direction: string;
  duration: string;
  outcome: string;
  sentiment: string;
  dateTime: string;
  hasTranscript: boolean;
}

export async function getCallLogs(limit = 50, offset = 0): Promise<CallLogSummary[]> {
  const response = await fetch(`${API_URL}/call-logs?limit=${limit}&offset=${offset}`, {
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error('Failed to fetch call logs');
  }

  return response.json();
}

export async function getCallLogTranscript(callLogId: string) {
  const response = await fetch(`${API_URL}/call-logs/${callLogId}/transcript`, {
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error('Failed to fetch transcript');
  }

  return response.json();
}

export function getCallLogTranscriptDownloadUrl(callLogId: string) {
  return `${API_URL}/call-logs/${callLogId}/transcript?download=true`;
}
