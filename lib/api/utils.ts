import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Utility to calculate days remaining until next birthday
export function getDaysRemaining(birthDateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const birthDate = new Date(birthDateStr);
  const nextBDay = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate());
  
  if (nextBDay.getTime() < today.getTime()) {
    nextBDay.setFullYear(today.getFullYear() + 1);
  }
  
  const diffTime = nextBDay.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays === 365 ? 0 : diffDays;
}

// Utility to calculate age
export function getAge(birthDateStr: string): number {
  const today = new Date();
  const birthDate = new Date(birthDateStr);
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
}
