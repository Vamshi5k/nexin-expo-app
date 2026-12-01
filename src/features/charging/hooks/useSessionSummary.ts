import { useCallback, useEffect } from 'react';
import { Linking } from 'react-native';

import { router } from 'expo-router';

import { useInvoiceDownload } from '@/features/history';

import { getErrorMessage } from '@/core/api';
import { useRequest } from '@/core/request';
import { toast } from '@/shared/utils/toast';

import { useRunningSessions } from './useRunningSessions';
import { chargingApi } from '../api/charging.api';
import { CHARGING_HREF, SUMMARY_COPY } from '../constants/charging.constants';
import { removeSessionLimit } from '../utils/sessionLimit';

export const useSessionSummary = (sessionId: string) => {
  const load = useCallback(() => chargingApi.getSession(sessionId), [sessionId]);
  const request = useRequest(load, { enabled: !!sessionId });
  const pdf = useInvoiceDownload();
  const { markEnded } = useRunningSessions();
  const session = request.data ?? null;
  const running = session?.state === 'active';

  useEffect(() => {
    if (!session || running) return;

    removeSessionLimit(sessionId);
    markEnded(sessionId);
  }, [session, running, sessionId, markEnded]);

  return {
    session,
    running,
    loading: !session && request.loading,
    failed: !session && !request.loading && !!request.error,
    errorMessage: getErrorMessage(request.error),
    retry: () => void request.refetch(),
    canDownload: !!session?.id && session.state === 'completed',
    downloading: pdf.downloading,
    download: () => {
      if (session?.id) pdf.download(session.id, session.transactionId);
    },
    call: () => {
      if (!session?.helpNumber) return;
      Linking.openURL(`tel:${session.helpNumber}`).catch(() => toast.error(SUMMARY_COPY.callError));
    },
    viewLive: () => router.replace({ pathname: CHARGING_HREF.session, params: { sessionId } }),
    // Home, never back: the screen under this one is the one that started the charge.
    goHome: () => router.dismissTo(CHARGING_HREF.map),
  };
};
