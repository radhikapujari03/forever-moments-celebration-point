export const MESSAGES = {
  en: {
    brandName: 'Forever Moments Celebration Point',
    brandShort: 'Forever Moments',
    brandSub: 'Celebration Point',
    nav: {
      home: 'Home',
      about: 'About Us',
      packages: 'Packages',
      gallery: 'Gallery',
      facilities: 'Facilities',
      availability: 'Check Availability',
      contact: 'Contact',
      bookNow: 'Book Now',
    },
    status: {
      Pending: 'Pending',
      Confirmed: 'Confirmed',
      Rejected: 'Rejected',
      Cancelled: 'Cancelled',
      Completed: 'Completed',
      Unpaid: 'Unpaid',
      Paid: 'Paid',
      Refunded: 'Refunded',
    },
    occasions: {
      Birthday: 'Birthday',
      Anniversary: 'Anniversary',
      'Couple Surprise': 'Couple Surprise',
      'Group Celebration': 'Group Celebration',
      Other: 'Other',
    },
    adminNav: {
      Dashboard: 'Dashboard',
      Bookings: 'Bookings',
      Calendar: 'Calendar',
      Customers: 'Customers',
      Packages: 'Packages',
      Gallery: 'Gallery',
      Enquiries: 'Enquiries',
      Payments: 'Payments',
      Reviews: 'Reviews',
      Analytics: 'Analytics',
      Settings: 'Settings',
      logout: 'Logout',
      portal: 'Admin Portal',
      console: 'Admin Console',
      authBadge: 'Authenticated Admin',
    },
    common: {
      loading: 'Loading...',
      refresh: 'Refresh',
      retry: 'Retry',
      save: 'Save',
      cancel: 'Cancel',
      close: 'Close',
      delete: 'Delete',
      edit: 'Edit',
      search: 'Search',
      all: 'All',
      required: 'Required',
    },
  },
  mr: {
    brandName: 'फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंट',
    brandShort: 'फॉरेव्हर मोमेंट्स',
    brandSub: 'सेलिब्रेशन पॉईंट',
    nav: {
      home: 'मुख्यपृष्ठ',
      about: 'आमच्याबद्दल',
      packages: 'पॅकेजेस',
      gallery: 'गॅलरी',
      facilities: 'सुविधा',
      availability: 'उपलब्धता तपासा',
      contact: 'संपर्क',
      bookNow: 'आत्ता बुक करा',
    },
    status: {
      Pending: 'प्रलंबित',
      Confirmed: 'निश्चित',
      Rejected: 'नाकारले',
      Cancelled: 'रद्द',
      Completed: 'पूर्ण',
      Unpaid: 'थकीत',
      Paid: 'भरलेले',
      Refunded: 'परतावा',
    },
    occasions: {
      Birthday: 'वाढदिवस',
      Anniversary: 'वाढदिवस / अ‍ॅनिव्हर्सरी',
      'Couple Surprise': 'कपल सरप्राइज',
      'Group Celebration': 'ग्रुप सेलिब्रेशन',
      Other: 'इतर',
    },
    adminNav: {
      Dashboard: 'डॅशबोर्ड',
      Bookings: 'बुकिंग्ज',
      Calendar: 'कॅलेंडर',
      Customers: 'ग्राहक',
      Packages: 'पॅकेजेस',
      Gallery: 'गॅलरी',
      Enquiries: 'चौकशी',
      Payments: 'पेमेंट्स',
      Reviews: 'अभिप्राय',
      Analytics: 'विश्लेषण',
      Settings: 'सेटिंग्ज',
      logout: 'लॉगआउट',
      portal: 'अ‍ॅडमिन पोर्टल',
      console: 'अ‍ॅडमिन कन्सोल',
      authBadge: 'अधिकृत अ‍ॅडमिन',
    },
    common: {
      loading: 'लोड होत आहे...',
      refresh: 'रिफ्रेश करा',
      retry: 'पुन्हा प्रयत्न करा',
      save: 'जतन करा',
      cancel: 'रद्द करा',
      close: 'बंद करा',
      delete: 'हटवा',
      edit: 'संपादित करा',
      search: 'शोधा',
      all: 'सर्व',
      required: 'आवश्यक',
    },
  },
};

export function resolveMessage(language, path) {
  const dict = MESSAGES[language] || MESSAGES.en;
  const parts = String(path || '').split('.');
  let current = dict;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      current = null;
      break;
    }
  }
  if (typeof current === 'string') return current;

  if (language !== 'en') {
    let fallback = MESSAGES.en;
    for (const part of parts) {
      if (fallback && typeof fallback === 'object' && part in fallback) {
        fallback = fallback[part];
      } else {
        fallback = null;
        break;
      }
    }
    if (typeof fallback === 'string') return fallback;
  }

  return path;
}
