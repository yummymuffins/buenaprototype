import type { Exercise } from '../types';
import library from './exercise-library.json';

// The bundled exercise library. Shipped with the app so it can be updated via
// EAS OTA updates without an App Store review. The server keeps a parallel copy
// at supabase/functions/_shared/exercise-library.json for plan generation —
// keep the two in sync.
export const EXERCISES: Exercise[] = library as Exercise[];

export function getExercise(id: string): Exercise | undefined {
  return EXERCISES.find((e) => e.id === id);
}
