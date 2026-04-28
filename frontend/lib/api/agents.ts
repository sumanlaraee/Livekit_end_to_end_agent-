const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export interface AgentConfig {
  name: string;
  identity: {
    name: string;
    system_prompt: string;
    language: string;
  };
  llm: {
    provider: string;
    model: string;
    temperature?: number;
  };
  stt: {
    provider: string;
    model: string;
  };
  tts: {
    provider: string;
    voice_id: string;
    speed?: number;
  };
  configuration?: any; // To store UI specific state (e.g., prompt builder tabs)
  [key: string]: any;
}

export async function getAllAgents(limit = 50, offset = 0) {
  const response = await fetch(`${API_URL}/agents?limit=${limit}&offset=${offset}`, {
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error('Failed to fetch agents');
  }
  return response.json();
}

export async function getAgentById(id: string) {
  const response = await fetch(`${API_URL}/agents/${id}`, {
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch agent ${id}`);
  }
  return response.json();
}

export async function createAgent(payload: { id?: string; config: AgentConfig }) {
  const response = await fetch(`${API_URL}/agents`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to create agent');
  }
  return response.json();
}

export async function updateAgent(id: string, config: AgentConfig) {
  const response = await fetch(`${API_URL}/agents/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ config }),
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to update agent');
  }
  return response.json();
}

export async function deleteAgent(id: string) {
  const response = await fetch(`${API_URL}/agents/${id}`, {
    method: 'DELETE',
  });
  
  if (!response.ok) {
    throw new Error('Failed to delete agent');
  }
  return response.json();
}
