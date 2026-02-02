import { API_BASE_URL } from '../constants';
import { Record } from '../types';

// Helper to handle HTTP errors
const handleResponse = async (response: Response) => {
  if (!response.ok) {
    // If 404, it might be that the API route doesn't exist (yet)
    if (response.status === 404) {
      throw new Error("API endpoint not found (404)");
    }
    const error = await response.text();
    throw new Error(error || response.statusText);
  }
  return response.json();
};

export const fetchRecords = async (): Promise<Record[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/records`);
    return handleResponse(response);
  } catch (error) {
    console.warn("Failed to fetch records from VPS API:", error);
    // Return empty array to allow UI to render even if backend is not connected
    return [];
  }
};

export const createRecord = async (record: Record): Promise<Record> => {
  try {
    const response = await fetch(`${API_BASE_URL}/records`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    });
    return handleResponse(response);
  } catch (error) {
    console.error("Create failed:", error);
    throw error;
  }
};

export const updateRecord = async (record: Record): Promise<Record> => {
  try {
    const response = await fetch(`${API_BASE_URL}/records/${record.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    });
    return handleResponse(response);
  } catch (error) {
    console.error("Update failed:", error);
    throw error;
  }
};

export const deleteRecord = async (id: string): Promise<void> => {
  try {
    const response = await fetch(`${API_BASE_URL}/records/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
       throw new Error("Failed to delete record");
    }
  } catch (error) {
    console.error("Delete failed:", error);
    throw error;
  }
};

export const bulkImportRecords = async (records: Record[]): Promise<void> => {
  try {
    const response = await fetch(`${API_BASE_URL}/records/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(records),
    });
    if (!response.ok) {
      throw new Error("Failed to import records");
    }
  } catch (error) {
    console.error("Import failed:", error);
    throw error;
  }
};