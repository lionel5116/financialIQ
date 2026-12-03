import { api } from './api';
import type { Travel, TravelInput } from '../types';

export async function fetchTravels(): Promise<Travel[]> {
  const { data } = await api.get<Travel[]>('/travels');
  return data;
}

export async function createTravel(input: TravelInput): Promise<Travel> {
  const { data } = await api.post<Travel>('/travels', input);
  return data;
}

export async function updateTravel(id: number, input: TravelInput): Promise<Travel> {
  const { data } = await api.put<Travel>(`/travels/${id}`, input);
  return data;
}

export async function deleteTravel(id: number): Promise<void> {
  await api.delete(`/travels/${id}`);
}
