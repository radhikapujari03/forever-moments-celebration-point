import { useContext } from 'react';
import { BookingContext } from '../context/bookingContext';

export function useAppContext() {
  const context = useContext(BookingContext);
  if (!context) {
    throw new Error('useAppContext must be used inside AppProvider');
  }
  return context;
}
