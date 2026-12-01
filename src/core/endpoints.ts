export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/app/login',
    VERIFY: '/auth/app/verify',
    REFRESH: '/auth/refresh',
    USER: '/auth/user-by-token',
    FCM: '/auth/fcm',
    LOGOUT: '/auth/logout',
  },
  FLEET: {
    LOGIN: '/fleet/login',
    VERIFY_OTP: '/fleet/verify-otp',
    RESEND_OTP: '/fleet/resend-otp',
    DRIVER: '/fleet/get-by-token',
    LOGOUT: '/fleet/logout',
  },
  CLIENT: {
    INFO: '/client/info',
  },
  STATIONS: {
    LOCATIONS: '/station/locations',
    LIST: '/station',
    DETAILS: (stationId: string) => `/station/${stationId}`,
    FAVOURITES: '/station/favourites/all',
    FAVOURITE: (stationId: string) => `/station/favourites/${stationId}`,
    CHARGER: (chargerId: string) => `/station/charger/${encodeURIComponent(chargerId)}`,
  },
  PROFILE: {
    GET: '/profile',
    UPDATE: '/profile',
    SEND_OTP: '/profile/send-otp',
    VERIFY_OTP: '/profile/verify-otp',
    // TODO(backend): unconfirmed, not called yet (OPEN_QUESTIONS #19).
    DELETE: '/profile',
  },
  WALLET: {
    TRANSACTIONS: '/transactions',
    COUPONS: '/coupon',
    ORDER: '/payment',
    VERIFY: '/payment/verify',
  },
  NOTIFICATIONS: {
    LIST: '/notification',
  },
  CHARGING: {
    HISTORY: '/device-transactions',
    // `chargerId` is the charger's display id (Kalpa_60KW_01), as the old app sent it.
    START: (chargerId: string) => `/ocpp/start/${encodeURIComponent(chargerId)}`,
    // `chargerId` as the running session names it (transaction.chargerId), as the old app sent it.
    STOP: (chargerId: string) => `/ocpp/stop/${encodeURIComponent(chargerId)}`,
    RUNNING: '/device-transactions/running-transaction',
    SESSION: (sessionId: string) => `/device-transactions/running/${encodeURIComponent(sessionId)}`,
  },
  INVOICE: {
    SUMMARY: (transactionId: string) => `/invoice/summary/${transactionId}`,
    PDF: (transactionId: string) => `/invoice/${transactionId}`,
  },
  VEHICLES: {
    LIST: '/vehicle',
    ADD: '/vehicle',
    // PUT edits the vehicle, PATCH { autoCharge } toggles auto-charge, DELETE removes it.
    ITEM: (vehicleId: string) => `/vehicle/${vehicleId}`,
    PRIMARY: (vehicleId: string) => `/vehicle/primary/${vehicleId}`,
    BRANDS: '/vehicle/brand',
    MODELS: (brandId: string) => `/vehicle/model/${brandId}`,
    CAPACITIES: (modelId: string) => `/vehicle/capacity/${modelId}`,
  },
  STORE: {
    // The update prompt's fallback when Google Play's in-app update can't start.
    PLAY: (packageName: string) => `market://details?id=${packageName}`,
  },
} as const;
