import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookingContext } from './bookingContext';
import { fetchPublicSettings } from '../services/publicService';

const DEFAULT_SITE_SETTINGS = {
  businessName: 'Forever Moments Celebration Point',
  businessDescription:
    'Celebrate birthdays, anniversaries and special moments in a beautiful private celebration space.',
  whatsappNumber: '',
  contactNumber: '',
  contactEmail: '',
  businessAddress: '',
  googleMapsUrl: '',
  instagramUrl: '',
  facebookUrl: '',
  openTime: '',
  closeTime: '',
  slotIntervalMinutes: 60,
  bufferMinutes: 0,
  pendingHoldMinutes: 30,
  bookingHorizonDays: 90,
  minNoticeMinutes: 0,
  weeklyClosedDays: [],
  holidays: [],
  isAcceptingBookings: true,
  timezone: 'Asia/Kolkata',
  cancellationPolicy: '',
  logoUrl: '',
  heroImageUrl: '',
  aboutContent: '',
  showGallery: true,
};

export function AppProvider({ children }) {
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bookingSelection, setBookingSelection] = useState(null);
  const [siteSettings, setSiteSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const refreshSiteSettings = useCallback(async () => {
    try {
      const response = await fetchPublicSettings({ force: true });
      if (response?.data?.settings) {
        setSiteSettings((prev) => ({ ...prev, ...response.data.settings }));
      }
    } catch {
      // Keep safe defaults when backend is temporarily unreachable.
    } finally {
      setSettingsLoaded(true);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchPublicSettings()
      .then((response) => {
        if (!cancelled && response?.data?.settings) {
          setSiteSettings((prev) => ({ ...prev, ...response.data.settings }));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setSettingsLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const openBookingModal = useCallback((selection = null) => {
    setBookingSelection(selection);
    setBookingModalOpen(true);
  }, []);

  const closeBookingModal = useCallback(() => {
    setBookingModalOpen(false);
  }, []);

  const value = useMemo(
    () => ({
      bookingModalOpen,
      bookingSelection,
      openBookingModal,
      closeBookingModal,
      siteSettings,
      settingsLoaded,
      refreshSiteSettings,
    }),
    [
      bookingModalOpen,
      bookingSelection,
      openBookingModal,
      closeBookingModal,
      siteSettings,
      settingsLoaded,
      refreshSiteSettings,
    ]
  );

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
}
